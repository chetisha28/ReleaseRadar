import OpenAI from 'openai';

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';
const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';
const EXPECTED_TITLE_COUNT = 5;
const MIN_HASHTAG_COUNT = 8;
const MAX_HASHTAG_COUNT = 12;
const MAX_TITLE_CHARS = 55;
const MIN_TITLE_WORDS = 2;
const MAX_TITLE_WORDS = 8;
const TARGET_DESC_MIN_WORDS = 120;
const TARGET_DESC_MAX_WORDS = 180;
// Dedicated output token budget (~1500 tokens) with thinking disabled so reasoning does not exhaust tokens
const MAX_COMPLETION_TOKENS = 1500;

const FORBIDDEN_TITLE_PATTERNS = [
  /^this (song|track|film|video) is about\b/i,
  /^a beautiful story of\b/i,
  /^this will remind you of\b/i,
  /^a (song|track|film) that makes you feel\b/i,
];

const LENGTH_OVERRIDE_PATTERN =
  /\b(short(er)?|brief|concise|compact|long(er)?|expand|words?|characters?|lines?|sentences?|paragraphs?)\b/i;

export class ServiceError extends Error {
  constructor(publicMessage, statusCode = 500) {
    super(publicMessage);
    this.name = 'ServiceError';
    this.statusCode = statusCode;
    this.publicMessage = publicMessage;
  }
}

class QualityValidationError extends Error {
  constructor(issues) {
    super(issues.join(' '));
    this.name = 'QualityValidationError';
    this.issues = issues;
  }
}

const TITLE_ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    text: { type: 'string' },
    angle: { type: 'string' },
  },
  required: ['text', 'angle'],
};

// Keep schemas free of minItems/maxItems/minimum/maximum so NVIDIA NIM guided decoding stays fast;
// exact counts, bounds, and quality checks are enforced in backend validation.
const RELEASE_METADATA_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    titles: { type: 'array', items: TITLE_ITEM_SCHEMA },
    description: { type: 'string' },
    hashtags: { type: 'array', items: { type: 'string' } },
    recommendedTitleIndex: { type: 'integer' },
    recommendationReason: { type: 'string' },
  },
  required: [
    'titles',
    'description',
    'hashtags',
    'recommendedTitleIndex',
    'recommendationReason',
  ],
};

const REFINE_SCHEMAS = {
  title: {
    name: 'refine_single_title',
    schema: TITLE_ITEM_SCHEMA,
  },
  titles: {
    name: 'refine_all_titles',
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        titles: { type: 'array', items: TITLE_ITEM_SCHEMA },
      },
      required: ['titles'],
    },
  },
  description: {
    name: 'refine_description',
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        description: { type: 'string' },
      },
      required: ['description'],
    },
  },
  hashtags: {
    name: 'refine_hashtags',
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        hashtags: { type: 'array', items: { type: 'string' } },
      },
      required: ['hashtags'],
    },
  },
};

const SYSTEM_INSTRUCTION = [
  'You are ReleaseKit, a YouTube release strategist for an independent music and film studio.',
  'Return ONLY valid JSON matching the schema.',
  '',
  'Titles (5 items):',
  '- Short, catchy YouTube headlines in natural English: 3 to 7 words, max 55 characters each.',
  '- Use crisp phrases or evocative hooks in natural Title Case—never complete explanatory sentences or summaries.',
  '- Never use "This song is about...", "A beautiful story of...", "This will remind you of...", trailing periods, ALL CAPS, or emojis.',
  '- Make all 5 meaningfully distinct across these angles: emotional, curiosity-driven, story-inspired, minimalist, and search-friendly.',
  '',
  'Description (aim for 145 to 165 words; strictly between 125 and 175 words):',
  '- Write 3 cohesive English paragraphs separated by blank lines (no numbered headings):',
  '  * Paragraph 1 (3-4 full sentences, ~60 words): An engaging opening hook followed by the creative theme, concept, or story behind the release.',
  '  * Paragraph 2 (3-4 full sentences, ~55 words): Why this piece resonates emotionally with listeners or viewers.',
  '  * Paragraph 3 (2 full sentences, ~35 words): A natural, conversational call to action inviting viewers to share their thoughts or interpretation.',
  '- Sound like a real music and film studio—avoid generic AI intros, excessive hype, or title repetition.',
  '- NEVER invent unstated facts (no fabricated character counts, artist names, cast, crew, instruments, dates, or links).',
  '- For short films, preserve suspense and do not spoil unstated twists.',
  '',
  'Tags & Recommendation:',
  '- Provide 10 relevant English hashtags (8 to 12 items, starting with #, no spaces).',
  '- Pick recommendedTitleIndex (0-4) and explain briefly in natural English in recommendationReason.',
].join('\n');

function buildPrompt({ mediaType, topic, mood, style }) {
  const mediaLabel = mediaType === 'shortFilm' ? 'Short Film' : 'Song';

  return [
    `Media: ${mediaLabel}`,
    `Mood: ${mood}`,
    `Style: ${style}`,
    `Topic: ${topic}`,
    '',
    'Generate 5 distinct short English titles (3-7 words, <=55 chars), a rich 3-paragraph English description of ~150 words (strictly 125-175 words), 10 hashtags, and recommendedTitleIndex.',
  ].join('\n');
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizeWordSet(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 1)
  );
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function validateSingleTitleQuality(title, label = 'Title') {
  const issues = [];
  const words = countWords(title.text);

  if (title.text.length > MAX_TITLE_CHARS) {
    issues.push(`${label} ("${title.text}") is ${title.text.length} chars (max ${MAX_TITLE_CHARS}).`);
  }
  if (words < MIN_TITLE_WORDS || words > MAX_TITLE_WORDS) {
    issues.push(`${label} ("${title.text}") has ${words} words (target 3-7 words, max ${MAX_TITLE_WORDS}).`);
  }
  if (FORBIDDEN_TITLE_PATTERNS.some((pattern) => pattern.test(title.text))) {
    issues.push(`${label} ("${title.text}") uses a forbidden explanatory sentence starter.`);
  }
  if (/\p{Extended_Pictographic}/u.test(title.text)) {
    issues.push(`${label} contains an emoji.`);
  }

  return issues;
}

function validateTitleQuality(titles) {
  const issues = [];
  const wordSets = [];

  titles.forEach((item, index) => {
    const num = index + 1;
    issues.push(...validateSingleTitleQuality(item, `Title ${num}`));

    const currentSet = normalizeWordSet(item.text);
    for (let prev = 0; prev < wordSets.length; prev += 1) {
      if (
        item.text.toLowerCase() === titles[prev].text.toLowerCase() ||
        jaccardSimilarity(currentSet, wordSets[prev]) >= 0.75
      ) {
        issues.push(`Title ${num} is too similar to Title ${prev + 1}.`);
        break;
      }
    }
    wordSets.push(currentSet);
  });

  return issues;
}

function validateDescriptionQuality(description) {
  const issues = [];
  const words = countWords(description);
  if (words < TARGET_DESC_MIN_WORDS || words > TARGET_DESC_MAX_WORDS) {
    issues.push(
      `Description has ${words} words; it must be between ${TARGET_DESC_MIN_WORDS} and ${TARGET_DESC_MAX_WORDS} words.`
    );
  }
  return issues;
}

function normalizeTitleEntry(item) {
  const raw = typeof item?.text === 'string' ? item.text.trim() : '';
  const text = raw.replace(/\.+$/u, '').trim();
  const angle = typeof item?.angle === 'string' ? item.angle.trim() : '';
  if (!text || !angle) {
    throw new ServiceError('AI service returned an incomplete title entry.', 502);
  }
  return { text, angle };
}

function normalizeHashtagList(hashtags) {
  if (!Array.isArray(hashtags)) {
    throw new ServiceError('AI service did not return a valid hashtags array.', 502);
  }

  const seen = new Set();
  const normalized = [];
  for (const rawTag of hashtags) {
    const cleaned = typeof rawTag === 'string' ? rawTag.trim().replace(/\s+/g, '') : '';
    if (!cleaned) continue;
    const tag = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(tag);
    }
  }

  if (normalized.length < MIN_HASHTAG_COUNT || normalized.length > MAX_HASHTAG_COUNT) {
    throw new ServiceError('AI service did not return 8 to 12 unique hashtags.', 502);
  }

  return normalized;
}

function sanitizeErrorForLog(error) {
  const rawMessage = error?.message || String(error);
  return rawMessage
    .replace(/nvapi-[0-9A-Za-z_-]+/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, 'Bearer [REDACTED]');
}

function parseRawJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new ServiceError('AI service returned an empty response.', 502);
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new ServiceError('AI service returned malformed JSON.', 502);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ServiceError('AI service returned an unexpected response structure.', 502);
  }

  return parsed;
}

function parseAndValidateAiResponse(rawText, { enforceQuality = true } = {}) {
  const parsed = parseRawJson(rawText);
  const {
    titles,
    description,
    hashtags,
    recommendedTitleIndex,
    recommendationReason,
  } = parsed;

  if (!Array.isArray(titles) || titles.length !== EXPECTED_TITLE_COUNT) {
    throw new ServiceError('AI service did not return exactly 5 titles.', 502);
  }

  const normalizedTitles = titles.map(normalizeTitleEntry);

  const normalizedDescription =
    typeof description === 'string' ? description.trim() : '';
  if (!normalizedDescription) {
    throw new ServiceError('AI service returned an empty description.', 502);
  }

  const normalizedHashtags = normalizeHashtagList(hashtags);

  if (
    !Number.isInteger(recommendedTitleIndex) ||
    recommendedTitleIndex < 0 ||
    recommendedTitleIndex >= EXPECTED_TITLE_COUNT
  ) {
    throw new ServiceError('AI service returned an invalid recommendedTitleIndex.', 502);
  }

  const normalizedReason =
    typeof recommendationReason === 'string' ? recommendationReason.trim() : '';
  if (!normalizedReason) {
    throw new ServiceError('AI service returned an empty recommendationReason.', 502);
  }

  const qualityIssues = [
    ...validateTitleQuality(normalizedTitles),
    ...validateDescriptionQuality(normalizedDescription),
  ];

  if (enforceQuality && qualityIssues.length > 0) {
    throw new QualityValidationError(qualityIssues);
  }

  return {
    titles: normalizedTitles,
    description: normalizedDescription,
    hashtags: normalizedHashtags,
    recommendedTitleIndex,
    recommendationReason: normalizedReason,
  };
}

function mapNvidiaError(error) {
  if (error instanceof ServiceError) {
    return error;
  }

  const status = error?.status;
  if (status === 401 || status === 403) {
    return new ServiceError(
      'AI service authentication failed. Please check server API key configuration.',
      502
    );
  }

  if (status === 402) {
    return new ServiceError(
      'AI service credits exhausted. Please check your NVIDIA NIM account credits.',
      502
    );
  }

  if (status === 429) {
    return new ServiceError(
      'AI service rate limit exceeded. Please wait a moment and try again.',
      429
    );
  }

  if (status === 400 || status === 404 || status === 422) {
    return new ServiceError(
      'AI service rejected the generation request or model configuration.',
      502
    );
  }

  if (
    error instanceof OpenAI.APIConnectionTimeoutError ||
    error?.name === 'APIConnectionTimeoutError' ||
    error?.name === 'TimeoutError' ||
    /timed out/i.test(error?.message || '')
  ) {
    return new ServiceError(
      'AI service request timed out. Please try again.',
      504
    );
  }

  return new ServiceError(
    'Failed to generate release metadata from the AI service.',
    502
  );
}

function createNvidiaClient() {
  const apiKey = process.env.NVIDIA_API_KEY?.trim();
  if (!apiKey) {
    console.error('[NvidiaService] Request blocked because NVIDIA_API_KEY is missing.');
    throw new ServiceError(
      'AI service is not configured. Missing NVIDIA_API_KEY on the server.',
      503
    );
  }

  const model = process.env.NVIDIA_MODEL?.trim() || DEFAULT_NVIDIA_MODEL;
  const client = new OpenAI({
    apiKey,
    baseURL: NVIDIA_BASE_URL,
    timeout: 120000,
    maxRetries: 1,
  });

  return { client, model };
}

async function requestCompletion(client, model, messages, schemaConfig) {
  const completion = await client.chat.completions.create({
    model,
    max_tokens: MAX_COMPLETION_TOKENS,
    chat_template_kwargs: { enable_thinking: false },
    messages,
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: schemaConfig.name,
        strict: true,
        schema: schemaConfig.schema,
      },
    },
    stream: false,
  });

  const choice = completion?.choices?.[0];
  if (!choice || choice.finish_reason === 'length') {
    throw new ServiceError('AI service returned an incomplete generation.', 502);
  }

  return choice.message?.content;
}

async function executeWithQualityRetries({
  client,
  model,
  baseMessages,
  schemaConfig,
  parseAndValidate,
  retryGuidance,
}) {
  const maxQualityAttempts = 3;
  let conversation = [...baseMessages];

  try {
    for (let attempt = 1; attempt <= maxQualityAttempts; attempt += 1) {
      const rawText = await requestCompletion(client, model, conversation, schemaConfig);
      const isFinalAttempt = attempt === maxQualityAttempts;

      try {
        return parseAndValidate(rawText, !isFinalAttempt);
      } catch (qualityErr) {
        if (!(qualityErr instanceof QualityValidationError) || isFinalAttempt) {
          throw qualityErr;
        }

        console.warn(
          `[NvidiaService] Retry ${attempt}/${maxQualityAttempts - 1} due to quality constraints: ${qualityErr.issues.join(' | ')}`
        );

        conversation = [
          ...baseMessages,
          { role: 'assistant', content: rawText },
          {
            role: 'user',
            content: [
              'Revise your JSON response to fix these specific issues while keeping the exact same JSON schema:',
              ...qualityErr.issues.map((issue) => `- ${issue}`),
              retryGuidance,
            ].join('\n'),
          },
        ];
      }
    }
  } catch (error) {
    const status = error?.status ?? 'unknown';
    console.error(
      `[NvidiaService] Error during completion (model=${model}, status=${status}): ${sanitizeErrorForLog(error)}`
    );
    throw mapNvidiaError(error);
  }
}

/**
 * Calls NVIDIA NIM Chat Completions to generate structured YouTube release metadata.
 */
export async function generateReleaseMetadata(params) {
  const { client, model } = createNvidiaClient();
  const baseMessages = [
    { role: 'system', content: SYSTEM_INSTRUCTION },
    { role: 'user', content: buildPrompt(params) },
  ];

  return executeWithQualityRetries({
    client,
    model,
    baseMessages,
    schemaConfig: { name: 'release_metadata', schema: RELEASE_METADATA_SCHEMA },
    parseAndValidate: (rawText, enforceQuality) =>
      parseAndValidateAiResponse(rawText, { enforceQuality }),
    retryGuidance:
      'Keep all 4 narrative beats across 3 full paragraphs (3-4 sentences in Paragraph 1, 3-4 sentences in Paragraph 2, 2 sentences in Paragraph 3) totaling 140-165 words (strictly >= 125 and <= 175 words).',
  });
}

function buildRefinementMessages({ section, currentContent, instruction, context }) {
  const mediaLabel = context.mediaType === 'shortFilm' ? 'Short Film' : 'Song';
  const language = context.language || 'English';

  const sectionRules = {
    title: [
      'Refine the single YouTube title according to the user instruction while preserving the original creative concept.',
      '- Keep it short and memorable: ideally 3 to 7 words, max 55 characters.',
      '- Write a punchy phrase or headline, NOT an explanatory sentence. Avoid trailing periods, ALL CAPS, emojis, and generic clickbait.',
      `- Keep the output in ${language}. Return { "text": "...", "angle": "..." }.`,
    ],
    titles: [
      'Refine all 5 YouTube titles according to the user instruction while preserving the original creative concept.',
      '- Return exactly 5 distinct titles, each ideally 3 to 7 words and max 55 characters.',
      '- Use varied creative angles, never explanatory sentences or clickbait, no trailing periods or emojis.',
      `- Keep all output in ${language}. Return { "titles": [ { "text": "...", "angle": "..." }, ... ] }.`,
    ],
    description: [
      'Refine the YouTube description according to the user instruction while preserving the original meaning.',
      '- Target 120-180 words across natural paragraphs unless the user instruction explicitly asks for a shorter or longer length.',
      '- Avoid repetitive sentences. NEVER invent artists, cast, crew, instruments, dates, or links.',
      `- Keep the entire output in ${language}. Return { "description": "..." }.`,
    ],
    hashtags: [
      'Refine the YouTube hashtags according to the user instruction.',
      '- Return 8 to 12 unique, relevant hashtags starting with # and containing no spaces.',
      '- Keep every hashtag connected to the actual creative content and avoid irrelevant spam tags.',
      'Return { "hashtags": ["#Example", ...] }.',
    ],
  };

  const systemContent = [
    'You are ReleaseKit, a YouTube release strategist for an independent music and film studio.',
    'Return ONLY valid JSON matching the schema for the requested section refinement.',
    '',
    ...sectionRules[section],
  ].join('\n');

  const userContent = [
    `Context (${mediaLabel} | Mood: ${context.mood} | Style: ${context.style} | Language: ${language}):`,
    `Topic: ${context.topic}`,
    '',
    `Current ${section}:`,
    JSON.stringify(currentContent, null, 2),
    '',
    `Refinement instruction: ${instruction}`,
  ].join('\n');

  return [
    { role: 'system', content: systemContent },
    { role: 'user', content: userContent },
  ];
}

function parseAndValidateRefinement(section, rawText, instruction, enforceQuality) {
  const parsed = parseRawJson(rawText);

  if (section === 'title') {
    const normalized = normalizeTitleEntry(parsed);
    const issues = validateSingleTitleQuality(normalized, 'Refined title');
    if (enforceQuality && issues.length > 0) {
      throw new QualityValidationError(issues);
    }
    return normalized;
  }

  if (section === 'titles') {
    if (!Array.isArray(parsed.titles) || parsed.titles.length !== EXPECTED_TITLE_COUNT) {
      throw new ServiceError('AI service did not return exactly 5 refined titles.', 502);
    }
    const normalized = parsed.titles.map(normalizeTitleEntry);
    const issues = validateTitleQuality(normalized);
    if (enforceQuality && issues.length > 0) {
      throw new QualityValidationError(issues);
    }
    return normalized;
  }

  if (section === 'description') {
    const text = typeof parsed.description === 'string' ? parsed.description.trim() : '';
    if (!text) {
      throw new ServiceError('AI service returned an empty refined description.', 502);
    }
    if (enforceQuality && !LENGTH_OVERRIDE_PATTERN.test(instruction)) {
      const issues = validateDescriptionQuality(text);
      if (issues.length > 0) {
        throw new QualityValidationError(issues);
      }
    }
    return text;
  }

  if (section === 'hashtags') {
    return normalizeHashtagList(parsed.hashtags);
  }

  throw new ServiceError('Unsupported refinement section.', 400);
}

/**
 * Refines a single section of previously generated ReleaseKit metadata.
 */
export async function refineReleaseSection({ section, currentContent, instruction, context }) {
  const { client, model } = createNvidiaClient();
  const baseMessages = buildRefinementMessages({
    section,
    currentContent,
    instruction,
    context,
  });

  const retryGuidanceBySection = {
    title: 'Ensure the title is 3-7 words, <= 55 characters, and not a full sentence.',
    titles: 'Ensure all 5 titles are distinct, 3-7 words, <= 55 characters, and not full sentences.',
    description:
      'Keep the refined description natural and strictly between 125 and 175 words (unless the instruction requested another length).',
    hashtags: 'Return 8 to 12 unique, content-relevant hashtags starting with #.',
  };

  const content = await executeWithQualityRetries({
    client,
    model,
    baseMessages,
    schemaConfig: REFINE_SCHEMAS[section],
    parseAndValidate: (rawText, enforceQuality) =>
      parseAndValidateRefinement(section, rawText, instruction, enforceQuality),
    retryGuidance: retryGuidanceBySection[section],
  });

  return { section, content };
}
