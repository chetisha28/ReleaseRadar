export const MEDIA_TYPES = [
  {
    value: 'song',
    label: 'Song / Audio',
    caption: 'Single, acoustic session, or music video',
  },
  {
    value: 'shortFilm',
    label: 'Short Film',
    caption: 'Narrative film, visual essay, or reel',
  },
];

export const MOODS = [
  'Nostalgic',
  'Cinematic',
  'Dark',
  'Romantic',
  'Inspirational',
  'Experimental',
];

export const LANGUAGES = ['English', 'Hindi', 'Hinglish', 'Other'];

export const STYLES = [
  {
    value: 'creative',
    label: 'Creative',
    hint: 'Poetic & evocative',
  },
  {
    value: 'cinematic',
    label: 'Cinematic',
    hint: 'Widescreen & atmospheric',
  },
  {
    value: 'seo',
    label: 'Search / SEO',
    hint: 'Discovery-focused',
  },
];

export const MAX_TOPIC_LENGTH = 600;

export const SAMPLE_BRIEFS = [
  {
    label: 'Indie Track',
    mediaType: 'song',
    topic: 'A nostalgic indie song about childhood memories, late summer bike rides, and growing up',
    mood: 'Nostalgic',
    language: 'English',
    style: 'creative',
  },
  {
    label: 'Midnight Film',
    mediaType: 'shortFilm',
    topic: 'A midnight train journey where two strangers realize they share the same recurring dream',
    mood: 'Cinematic',
    language: 'English',
    style: 'cinematic',
  },
  {
    label: 'Monsoon Song',
    mediaType: 'song',
    topic: 'Monsoon rain in Mumbai bringing back quiet feelings of first love',
    mood: 'Romantic',
    language: 'Hindi',
    style: 'creative',
  },
];
