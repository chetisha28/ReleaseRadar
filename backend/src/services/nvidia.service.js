import OpenAI from 'openai';

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';
const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';
const EXPECTED_TITLE_COUNT = 5;
const MIN_HASHTAG_COUNT = 8;
const MAX_HASHTAG_COUNT = 12;

export class ServiceError extends Error {
  constructor(publicMessage, statusCode = 500) {
    super(publicMessage);
    this.name = 'ServiceError';
    this.statusCode = statusCode;
    this.publicMessage = publicMessage;
  }
}

// Keep schema free of minItems/maxItems/minimum/maximum so NVIDIA NIM guided decoding stays fast;
// exact counts and index bounds are enforced in parseAndValidateAiResponse.
const RELEASE_METADATA_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    titles: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          text: { type: 'string' },
          angle: { type: 'string' },
        },
        required: ['text', 'angle'],
      },
    },
    description: { type: 'string' },
    hashtags: {
      type: 'array',
      items: { type: 'string' },
    },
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

const SYSTEM_INSTRUCTION = [
  'You are ReleaseKit, a seasoned YouTube release strategist for an independent music and film studio.',
  'Generate creator-ready YouTube release metadata strictly following the JSON schema.',
  'Rules:',
  '- Return ONLY valid JSON matching the schema.',
  '- Generate exactly 5 distinct YouTube title suggestions, each with a concise angle explaining why it works.',
  '- Generate 1 engaging, ready-to-publish YouTube description tailored to the media type, mood, language, and style.',
  '- Generate 10 relevant YouTube hashtags (strictly between 8 and 12 items, each starting with # and containing no spaces).',
  '- Set recommendedTitleIndex to an integer from 0 to 4 identifying the strongest title, and explain why in recommendationReason.',
  '- NEVER invent facts, production details, instruments, cast members, crew, artist names, filming locations, release dates, or links that the user did not provide.',
  '- Avoid generic AI cliches; write authentic copy suited for a real music or film studio.',
].join('\n');

function buildPrompt({ mediaType, topic, mood, language, style }) {
  const mediaLabel = mediaType === 'shortFilm' ? 'Short Film' : 'Song / Music Release';

  return [
    `Create YouTube release packaging for the following ${mediaLabel}:`,
    `- Media Type: ${mediaLabel}`,
    `- Topic / Concept: ${topic}`,
    `- Mood: ${mood}`,
    `- Language: ${language}`,
    `- Style: ${style}`,
    '',
    'Requirements:',
    '- Exactly 5 items in titles.',
    '- Between 8 and 12 items in hashtags.',
    '- Write titles, description, and hashtags appropriate for the requested language and style.',
    '- If language is Hindi, write natural Hindi (Devanagari or natural Hindi phrasing appropriate for YouTube audiences) matching the mood and topic.',
    '- If language is Hinglish, blend natural conversational Hindi (Roman script) and English.',
    '- Stay strictly grounded in the provided topic without inventing unstated credits or production details.',
  ].join('\n');
}

function sanitizeErrorForLog(error) {
  const rawMessage = error?.message || String(error);
  return rawMessage
    .replace(/nvapi-[0-9A-Za-z_-]+/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, 'Bearer [REDACTED]');
}

function parseAndValidateAiResponse(rawText) {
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

  const normalizedTitles = titles.map((item) => {
    const text = typeof item?.text === 'string' ? item.text.trim() : '';
    const angle = typeof item?.angle === 'string' ? item.angle.trim() : '';
    if (!text || !angle) {
      throw new ServiceError('AI service returned an incomplete title entry.', 502);
    }
    return { text, angle };
  });

  const normalizedDescription =
    typeof description === 'string' ? description.trim() : '';
  if (!normalizedDescription) {
    throw new ServiceError('AI service returned an empty description.', 502);
  }

  if (
    !Array.isArray(hashtags) ||
    hashtags.length < MIN_HASHTAG_COUNT ||
    hashtags.length > MAX_HASHTAG_COUNT
  ) {
    throw new ServiceError('AI service did not return 8 to 12 hashtags.', 502);
  }

  const normalizedHashtags = hashtags.map((tag) => {
    const trimmed = typeof tag === 'string' ? tag.trim().replace(/\s+/g, '') : '';
    if (!trimmed) {
      throw new ServiceError('AI service returned an empty hashtag.', 502);
    }
    return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  });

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

/**
 * Calls NVIDIA NIM Chat Completions to generate structured YouTube release metadata.
 */
export async function generateReleaseMetadata(params) {
  const apiKey = process.env.NVIDIA_API_KEY?.trim();
  if (!apiKey) {
    console.error('[NvidiaService] Generation requested but NVIDIA_API_KEY is missing.');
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

  try {
    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        { role: 'user', content: buildPrompt(params) },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'release_metadata',
          strict: true,
          schema: RELEASE_METADATA_SCHEMA,
        },
      },
      stream: false,
    });

    const choice = completion?.choices?.[0];
    if (!choice || choice.finish_reason === 'length') {
      throw new ServiceError('AI service returned an incomplete generation.', 502);
    }

    const rawText = choice.message?.content;
    return parseAndValidateAiResponse(rawText);
  } catch (error) {
    const status = error?.status ?? 'unknown';
    console.error(
      `[NvidiaService] Error during completion (model=${model}, status=${status}): ${sanitizeErrorForLog(error)}`
    );
    throw mapNvidiaError(error);
  }
}
