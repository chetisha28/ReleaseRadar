import {
  ALLOWED_MEDIA_TYPES,
  ALLOWED_MOODS,
  ALLOWED_STYLES,
} from './validateGenerateRequest.js';

export const ALLOWED_REFINE_SECTIONS = ['title', 'titles', 'description', 'hashtags'];
const MAX_TOPIC_LENGTH = 600;
const MAX_INSTRUCTION_LENGTH = 400;

function validateContext(context) {
  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    return ['context must be a JSON object.'];
  }

  const errors = [];
  const { mediaType, topic, mood, style, language } = context;

  if (!ALLOWED_MEDIA_TYPES.includes(mediaType)) {
    errors.push(`context.mediaType must be one of: ${ALLOWED_MEDIA_TYPES.join(', ')}.`);
  }

  const trimmedTopic = typeof topic === 'string' ? topic.trim() : '';
  if (typeof topic !== 'string' || trimmedTopic.length === 0) {
    errors.push('context.topic is required and cannot be empty.');
  } else if (trimmedTopic.length > MAX_TOPIC_LENGTH) {
    errors.push(`context.topic must not exceed ${MAX_TOPIC_LENGTH} characters.`);
  }

  if (!ALLOWED_MOODS.includes(mood)) {
    errors.push(`context.mood must be one of: ${ALLOWED_MOODS.join(', ')}.`);
  }

  if (!ALLOWED_STYLES.includes(style)) {
    errors.push(`context.style must be one of: ${ALLOWED_STYLES.join(', ')}.`);
  }

  if (language !== undefined && (typeof language !== 'string' || !language.trim())) {
    errors.push('context.language must be a non-empty string when provided.');
  }

  return errors;
}

function validateCurrentContent(section, currentContent) {
  if (section === 'title') {
    if (!currentContent || typeof currentContent !== 'object' || Array.isArray(currentContent)) {
      return { error: 'currentContent for section "title" must be an object with text.' };
    }
    const text = typeof currentContent.text === 'string' ? currentContent.text.trim() : '';
    const angle = typeof currentContent.angle === 'string' ? currentContent.angle.trim() : '';
    if (!text) {
      return { error: 'currentContent.text is required and cannot be empty.' };
    }
    return { normalized: { text, angle } };
  }

  if (section === 'titles') {
    if (!Array.isArray(currentContent) || currentContent.length !== 5) {
      return { error: 'currentContent for section "titles" must be an array of 5 title objects.' };
    }
    const normalized = [];
    for (let i = 0; i < currentContent.length; i += 1) {
      const item = currentContent[i];
      const text = typeof item?.text === 'string' ? item.text.trim() : '';
      const angle = typeof item?.angle === 'string' ? item.angle.trim() : '';
      if (!text) {
        return { error: `currentContent[${i}].text is required and cannot be empty.` };
      }
      normalized.push({ text, angle });
    }
    return { normalized };
  }

  if (section === 'description') {
    const text = typeof currentContent === 'string' ? currentContent.trim() : '';
    if (!text) {
      return { error: 'currentContent for section "description" must be a non-empty string.' };
    }
    return { normalized: text };
  }

  if (section === 'hashtags') {
    if (!Array.isArray(currentContent) || currentContent.length === 0 || currentContent.length > 20) {
      return { error: 'currentContent for section "hashtags" must be a non-empty array of hashtags.' };
    }
    const normalized = currentContent
      .map((tag) => (typeof tag === 'string' ? tag.trim() : ''))
      .filter(Boolean);
    if (normalized.length !== currentContent.length) {
      return { error: 'currentContent for section "hashtags" must contain only non-empty strings.' };
    }
    return { normalized };
  }

  return { error: 'Unsupported section.' };
}

/**
 * Validates the request payload for POST /api/refine.
 */
export function validateRefineRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      errors: ['Request body must be a JSON object.'],
    };
  }

  const errors = [];
  const { section, mode, currentContent, instruction, context } = body;

  if (!ALLOWED_REFINE_SECTIONS.includes(section)) {
    errors.push(`section must be one of: ${ALLOWED_REFINE_SECTIONS.join(', ')}.`);
  }

  if (mode !== undefined) {
    if (section === 'title' && mode !== 'single') {
      errors.push('mode must be "single" when section is "title".');
    } else if (section === 'titles' && mode !== 'all') {
      errors.push('mode must be "all" when section is "titles".');
    } else if (typeof mode !== 'string' || !mode.trim()) {
      errors.push('mode must be a non-empty string when provided.');
    }
  }

  const trimmedInstruction = typeof instruction === 'string' ? instruction.trim() : '';
  if (typeof instruction !== 'string' || trimmedInstruction.length === 0) {
    errors.push('instruction is required and cannot be empty.');
  } else if (trimmedInstruction.length > MAX_INSTRUCTION_LENGTH) {
    errors.push(`instruction must not exceed ${MAX_INSTRUCTION_LENGTH} characters.`);
  }

  let normalizedContent;
  if (ALLOWED_REFINE_SECTIONS.includes(section)) {
    const contentCheck = validateCurrentContent(section, currentContent);
    if (contentCheck.error) {
      errors.push(contentCheck.error);
    } else {
      normalizedContent = contentCheck.normalized;
    }
  }

  errors.push(...validateContext(context));

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      section,
      mode: mode || (section === 'title' ? 'single' : section === 'titles' ? 'all' : section),
      currentContent: normalizedContent,
      instruction: trimmedInstruction,
      context: {
        mediaType: context.mediaType,
        topic: context.topic.trim(),
        mood: context.mood,
        style: context.style,
        language: context.language?.trim() || 'English',
      },
    },
  };
}
