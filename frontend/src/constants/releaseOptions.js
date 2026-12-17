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
    topic: 'An indie song about childhood friendships, summer afternoons and the feeling of growing up.',
    mood: 'Nostalgic',
    style: 'creative',
  },
  {
    label: 'Midnight Film',
    mediaType: 'shortFilm',
    topic: 'A late-night radio host starts receiving live calls from someone predicting events inside the studio five minutes before they happen.',
    mood: 'Dark',
    style: 'cinematic',
  },
  {
    label: 'Rainy Walk',
    mediaType: 'song',
    topic: 'A quiet romantic song about walking through rain-soaked city streets after an unexpected late-night reunion',
    mood: 'Romantic',
    style: 'creative',
  },
];
