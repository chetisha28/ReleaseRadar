import { GoogleGenAI } from '@google/genai';

const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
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

const RELEASE_METADATA_SCHEMA = {
  type: 'object',
  properties: {
    titles: {
      type: 'array',
      minItems: EXPECTED_TITLE_COUNT,
      maxItems: EXPECTED_TITLE_COUNT,
      items: {
        type: 'object',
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
      minItems: MIN_HASHTAG_COUNT,
      maxItems: MAX_HASHTAG_COUNT,
      items: { type: 'string' },
    },
    recommendedTitleIndex: {
      type: 'integer',
      minimum: 0,
      maximum: EXPECTED_TITLE_COUNT - 1,
    },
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
  'You are ReleaseRadar, a seasoned YouTube release strategist for an independent music and film studio.',
  'Generate creator-ready YouTube metadata tailored to the release details.',
  'Rules:',
  '- Return valid JSON matching the requested schema.',
  '- Generate exactly 5 distinct YouTube title suggestions with a brief creative angle for each.',
  '- Generate 1 engaging, ready-to-publish YouTube description appropriate for the media type, mood, language, and style.',
  '- Generate between 8 and 12 relevant YouTube hashtags (each starting with # with no spaces).',
  '- Choose recommendedTitleIndex (0 to 4) for the strongest title and explain briefly why it works in recommendationReason.',
  '- NEVER invent unprovided facts such as artist names, cast or crew names, record labels, filming locations, release dates, or external links.',
  '- Avoid generic AI cliches; write like a real music and film studio marketing team.',
].join('\n');

function buildPrompt({ mediaType, topic, mood, language, style }) {
  const mediaLabel = mediaType === 'shortFilm' ? 'Short Film' : 'Song / Music Release';

  return [
    `Create YouTube release packaging for the following ${mediaLabel}:`,
    `- Media Type: ${mediaLabel}`,
    `- Concept / Topic: ${topic}`,
    `- Mood: ${mood}`,
    `- Language: ${language}`,
    `- Packaging Style: ${style}`,
    '',
    'Guidance:',
    '- Match the title tone, description copy, and hashtags to the requested language and style.',
    '- For Hinglish, blend natural conversational Hindi (Roman script) and English.',
    '- Keep all details strictly grounded in the provided concept without fabricating credits or facts.',
  ].join('\n');
}

function sanitizeErrorForLog(error) {
  const rawMessage = error?.message || String(error);
  return rawMessage.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]');
}

function extractJsonText(interaction) {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }

  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      const text = step.content
        .filter((block) => block?.type === 'text' && typeof block.text === 'string')
        .map((block) => block.text)
        .join('')
        .trim();
      if (text) return text;
    }
  }

  return '';
}

function parseAndValidateAiResponse(rawText) {
  if (!rawText) {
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

function getErrorStatus(error) {
  return (
    error?.status ??
    error?.statusCode ??
    error?.cause?.statusCode ??
    error?.cause?.status
  );
}

function mapGeminiError(error) {
  if (error instanceof ServiceError) {
    return error;
  }

  const status = getErrorStatus(error);
  if (status === 429) {
    return new ServiceError(
      'Gemini API rate limit reached. Please wait a moment and try again.',
      429
    );
  }

  if (status === 503) {
    return new ServiceError(
      'AI service is temporarily unavailable due to high demand. Please try again shortly.',
      503
    );
  }

  if (status === 401 || status === 403) {
    return new ServiceError(
      'AI service authentication failed. Please verify server API key configuration.',
      502
    );
  }

  if (status === 400 || status === 404) {
    return new ServiceError(
      'AI service rejected the generation request or model configuration.',
      502
    );
  }

  if (error?.name === 'APIConnectionTimeoutError' || error?.name === 'TimeoutError') {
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
 * Calls the Gemini Interactions API to generate structured YouTube release metadata.
 */
export async function generateReleaseMetadata(params) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error('[GeminiService] Generation requested but GEMINI_API_KEY is missing.');
    throw new ServiceError(
      'AI service is not configured. Missing GEMINI_API_KEY on the server.',
      503
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  try {
    const interaction = await ai.interactions.create(
      {
        model,
        system_instruction: SYSTEM_INSTRUCTION,
        input: buildPrompt(params),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RELEASE_METADATA_SCHEMA,
        },
        store: false,
      },
      {
        timeout_ms: 30000,
        retries: { strategy: 'none' },
      }
    );

    const rawText = extractJsonText(interaction);
    return parseAndValidateAiResponse(rawText);
  } catch (error) {
    const status = getErrorStatus(error) ?? 'unknown';
    console.error(
      `[GeminiService] Error during interaction (model=${model}, status=${status}): ${sanitizeErrorForLog(error)}`
    );
    throw mapGeminiError(error);
  }
}
