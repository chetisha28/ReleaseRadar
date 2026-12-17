export const ALLOWED_MEDIA_TYPES = ['song', 'shortFilm'];

export const ALLOWED_MOODS = [
  'Nostalgic',
  'Cinematic',
  'Dark',
  'Romantic',
  'Inspirational',
  'Experimental',
];

export const ALLOWED_LANGUAGES = ['English', 'Hindi', 'Hinglish', 'Other'];

export const ALLOWED_STYLES = ['seo', 'creative', 'cinematic'];

const MAX_TOPIC_LENGTH = 600;

/**
 * Validates the request payload for POST /api/generate.
 * Returns normalized fields when valid, or a list of validation errors.
 */
export function validateGenerateRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      errors: ['Request body must be a JSON object.'],
    };
  }

  const errors = [];
  const { mediaType, topic, mood, language, style } = body;

  if (!ALLOWED_MEDIA_TYPES.includes(mediaType)) {
    errors.push(`mediaType must be one of: ${ALLOWED_MEDIA_TYPES.join(', ')}.`);
  }

  const trimmedTopic = typeof topic === 'string' ? topic.trim() : '';
  if (typeof topic !== 'string' || trimmedTopic.length === 0) {
    errors.push('topic is required and cannot be empty.');
  } else if (trimmedTopic.length > MAX_TOPIC_LENGTH) {
    errors.push(`topic must not exceed ${MAX_TOPIC_LENGTH} characters.`);
  }

  if (!ALLOWED_MOODS.includes(mood)) {
    errors.push(`mood must be one of: ${ALLOWED_MOODS.join(', ')}.`);
  }

  if (!ALLOWED_LANGUAGES.includes(language)) {
    errors.push(`language must be one of: ${ALLOWED_LANGUAGES.join(', ')}.`);
  }

  if (!ALLOWED_STYLES.includes(style)) {
    errors.push(`style must be one of: ${ALLOWED_STYLES.join(', ')}.`);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      mediaType,
      topic: trimmedTopic,
      mood,
      language,
      style,
    },
  };
}
