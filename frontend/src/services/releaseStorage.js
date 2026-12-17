export const STORAGE_KEY = 'releasekit_saved_releases_v1';

function getStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

function generateReleaseId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function cloneBrief(brief) {
  return {
    mediaType: brief?.mediaType === 'shortFilm' ? 'shortFilm' : 'song',
    topic: typeof brief?.topic === 'string' ? brief.topic : '',
    mood: typeof brief?.mood === 'string' ? brief.mood : 'Nostalgic',
    language: typeof brief?.language === 'string' && brief.language.trim() ? brief.language.trim() : 'English',
    style: typeof brief?.style === 'string' ? brief.style : 'creative',
  };
}

function cloneContent(content) {
  return {
    titles: Array.isArray(content?.titles)
      ? content.titles.map((item) => ({
          text: typeof item?.text === 'string' ? item.text : '',
          angle: typeof item?.angle === 'string' ? item.angle : '',
        }))
      : [],
    description: typeof content?.description === 'string' ? content.description : '',
    hashtags: Array.isArray(content?.hashtags)
      ? content.hashtags.filter((tag) => typeof tag === 'string')
      : [],
    recommendedTitleIndex: Number.isInteger(content?.recommendedTitleIndex)
      ? content.recommendedTitleIndex
      : 0,
    recommendationReason:
      typeof content?.recommendationReason === 'string' ? content.recommendationReason : '',
  };
}

function isValidReleaseRecord(item) {
  return (
    Boolean(item) &&
    typeof item === 'object' &&
    !Array.isArray(item) &&
    typeof item.id === 'string' &&
    item.id.trim().length > 0 &&
    typeof item.name === 'string' &&
    item.name.trim().length > 0 &&
    typeof item.createdAt === 'string' &&
    typeof item.lastUpdatedAt === 'string' &&
    item.brief &&
    typeof item.brief === 'object' &&
    item.content &&
    typeof item.content === 'object' &&
    Array.isArray(item.content.titles)
  );
}

function sortReleases(releases) {
  return [...releases].sort((a, b) => {
    const timeA = Date.parse(a.lastUpdatedAt) || 0;
    const timeB = Date.parse(b.lastUpdatedAt) || 0;
    return timeB - timeA;
  });
}

function writeSavedReleases(releases) {
  const storage = getStorage();
  if (!storage) {
    throw new Error('Browser storage is unavailable. Unable to save releases.');
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(releases));
  } catch (error) {
    const isQuotaError =
      error?.name === 'QuotaExceededError' ||
      error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error?.code === 22;

    if (isQuotaError) {
      throw new Error(
        'Browser storage is full. Please delete older saved releases and try again.',
        { cause: error }
      );
    }
    throw new Error('Could not write to browser storage.', { cause: error });
  }
}

export function suggestReleaseName(topic, mediaType) {
  const trimmed = typeof topic === 'string' ? topic.trim() : '';
  if (!trimmed) {
    return mediaType === 'shortFilm' ? 'Untitled Short Film' : 'Untitled Song Release';
  }

  const words = trimmed
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);

  if (words.length === 0) {
    return mediaType === 'shortFilm' ? 'Untitled Short Film' : 'Untitled Song Release';
  }

  const titleCase = words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return titleCase.length > 48 ? `${titleCase.slice(0, 45).trim()}...` : titleCase;
}

export function getSavedReleases() {
  const storage = getStorage();
  if (!storage) return [];

  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }

  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed
      .filter(isValidReleaseRecord)
      .map((item) => ({
        id: item.id,
        name: item.name.trim(),
        createdAt: item.createdAt,
        lastUpdatedAt: item.lastUpdatedAt,
        mediaType: item.mediaType === 'shortFilm' ? 'shortFilm' : item.brief.mediaType === 'shortFilm' ? 'shortFilm' : 'song',
        brief: cloneBrief(item.brief),
        content: cloneContent(item.content),
      }));
    return sortReleases(valid);
  } catch {
    return [];
  }
}

export function getSavedReleaseById(id) {
  if (!id) return null;
  const releases = getSavedReleases();
  const match = releases.find((item) => item.id === id);
  if (!match) return null;
  return {
    ...match,
    brief: cloneBrief(match.brief),
    content: cloneContent(match.content),
  };
}

export function saveNewRelease({ name, brief, content }) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName) {
    throw new Error('Release name is required.');
  }

  const now = new Date().toISOString();
  const clonedBrief = cloneBrief(brief);
  const newRecord = {
    id: generateReleaseId(),
    name: trimmedName,
    createdAt: now,
    lastUpdatedAt: now,
    mediaType: clonedBrief.mediaType,
    brief: clonedBrief,
    content: cloneContent(content),
  };

  const existing = getSavedReleases();
  const next = sortReleases([newRecord, ...existing]);
  writeSavedReleases(next);
  return newRecord;
}

export function updateSavedRelease(id, { name, brief, content }) {
  if (!id) {
    throw new Error('Release ID is required to update.');
  }

  const existing = getSavedReleases();
  const target = existing.find((item) => item.id === id);
  if (!target) {
    throw new Error('This saved release could not be found.');
  }

  const nextName =
    typeof name === 'string' && name.trim() ? name.trim() : target.name;
  const clonedBrief = brief ? cloneBrief(brief) : cloneBrief(target.brief);
  const clonedContent = content ? cloneContent(content) : cloneContent(target.content);

  const updatedRecord = {
    id: target.id,
    name: nextName,
    createdAt: target.createdAt,
    lastUpdatedAt: new Date().toISOString(),
    mediaType: clonedBrief.mediaType,
    brief: clonedBrief,
    content: clonedContent,
  };

  const deduplicated = existing.filter((item) => item.id !== id);
  const next = sortReleases([updatedRecord, ...deduplicated]);
  writeSavedReleases(next);
  return updatedRecord;
}

export function renameSavedRelease(id, newName) {
  const trimmedName = typeof newName === 'string' ? newName.trim() : '';
  if (!trimmedName) {
    throw new Error('Release name cannot be empty.');
  }

  return updateSavedRelease(id, { name: trimmedName });
}

export function deleteSavedRelease(id) {
  const existing = getSavedReleases();
  const next = existing.filter((item) => item.id !== id);
  writeSavedReleases(next);
  return next;
}

export function hasUnsavedReleaseChanges(savedRelease, currentForm, currentResult) {
  if (!savedRelease || !currentResult) return false;

  const normalizedSavedBrief = cloneBrief(savedRelease.brief);
  const normalizedCurrentBrief = cloneBrief({
    ...currentForm,
    topic: typeof currentForm?.topic === 'string' ? currentForm.topic.trim() : '',
  });
  normalizedSavedBrief.topic = normalizedSavedBrief.topic.trim();

  if (JSON.stringify(normalizedSavedBrief) !== JSON.stringify(normalizedCurrentBrief)) {
    return true;
  }

  const normalizedSavedContent = cloneContent(savedRelease.content);
  const normalizedCurrentContent = cloneContent(currentResult);

  return JSON.stringify(normalizedSavedContent) !== JSON.stringify(normalizedCurrentContent);
}
