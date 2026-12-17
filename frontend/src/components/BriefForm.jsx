import {
  LANGUAGES,
  MAX_TOPIC_LENGTH,
  MEDIA_TYPES,
  MOODS,
  SAMPLE_BRIEFS,
  STYLES,
} from '../constants/releaseOptions';
import { ArrowRightIcon, FilmFrameIcon, MusicNoteIcon } from './Icons';

export default function BriefForm({
  form,
  onChange,
  onApplySample,
  onSubmit,
  loading,
  validationError,
}) {
  const trimmedLength = form.topic.trim().length;
  const rawLength = form.topic.length;
  const isOverLimit = trimmedLength > MAX_TOPIC_LENGTH;

  return (
    <section aria-label="Production Brief" className="bg-[#242321] border border-[#373631] p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#373631]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A5A198]">
            Slate 01 // Brief
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#F2EFE8] mt-1">
            Production Notes
          </h2>
        </div>

        <div className="flex flex-wrap justify-end gap-1.5">
          {SAMPLE_BRIEFS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              disabled={loading}
              onClick={() => onApplySample(sample)}
              className="px-2.5 py-1 text-[11px] font-mono text-[#A5A198] border border-[#373631] hover:border-[#A5A198]/60 hover:text-[#F2EFE8] transition-colors duration-200 disabled:opacity-40 cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-7 pt-6">
        {/* 01. Media Type */}
        <div className="space-y-2.5">
          <label className="block font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]">
            01 · Release Format
          </label>
          <div className="grid grid-cols-2 gap-3">
            {MEDIA_TYPES.map((item) => {
              const selected = form.mediaType === item.value;
              const Icon = item.value === 'song' ? MusicNoteIcon : FilmFrameIcon;
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={loading}
                  onClick={() => onChange('mediaType', item.value)}
                  className={`text-left p-3.5 border transition-colors duration-200 cursor-pointer ${
                    selected
                      ? 'border-[#D6A45D] bg-[#141414]/70 text-[#F2EFE8]'
                      : 'border-[#373631] bg-[#141414]/30 text-[#A5A198] hover:border-[#A5A198]/50 hover:text-[#F2EFE8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{item.label}</span>
                    <Icon
                      className={`w-4 h-4 ${
                        selected ? 'text-[#D6A45D]' : 'text-[#A5A198]'
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-[#A5A198] mt-1 leading-snug">
                    {item.caption}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 02. Concept / Topic */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="topic-input"
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]"
            >
              02 · Concept &amp; Context
            </label>
            <span
              className={`font-mono text-[11px] ${
                isOverLimit ? 'text-[#C87D6B]' : 'text-[#A5A198]'
              }`}
            >
              {trimmedLength}/{MAX_TOPIC_LENGTH}
            </span>
          </div>
          <textarea
            id="topic-input"
            rows={4}
            disabled={loading}
            value={form.topic}
            onChange={(e) => onChange('topic', e.target.value)}
            placeholder="Describe the song or short film—its theme, setting, emotional arc, or visual world..."
            className="w-full bg-[#141414] border border-[#373631] focus:border-[#D6A45D] focus:outline-none px-4 py-3 text-sm text-[#F2EFE8] placeholder:text-[#A5A198]/45 leading-relaxed resize-y transition-colors duration-200"
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-[#A5A198]/80">
              Only details provided here are used—no invented credits or facts.
            </p>
            {rawLength > 0 && (
              <button
                type="button"
                disabled={loading}
                onClick={() => onChange('topic', '')}
                className="font-mono text-[11px] text-[#A5A198] hover:text-[#F2EFE8] transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* 03. Mood */}
        <div className="space-y-2.5">
          <label className="block font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]">
            03 · Mood
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {MOODS.map((mood) => {
              const selected = form.mood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  disabled={loading}
                  onClick={() => onChange('mood', mood)}
                  className={`px-3 py-2 text-xs font-medium border transition-colors duration-200 cursor-pointer ${
                    selected
                      ? 'border-[#D6A45D] text-[#D6A45D] bg-[#141414]/65'
                      : 'border-[#373631] text-[#A5A198] bg-[#141414]/25 hover:border-[#A5A198]/50 hover:text-[#F2EFE8]'
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>
        </div>

        {/* 04. Language & Packaging Style */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2.5">
            <label
              htmlFor="language-select"
              className="block font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]"
            >
              04 · Language
            </label>
            <select
              id="language-select"
              disabled={loading}
              value={form.language}
              onChange={(e) => onChange('language', e.target.value)}
              className="w-full bg-[#141414] border border-[#373631] focus:border-[#D6A45D] focus:outline-none px-3.5 py-2.5 text-sm text-[#F2EFE8] transition-colors duration-200 cursor-pointer"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang} className="bg-[#141414] text-[#F2EFE8]">
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <label className="block font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]">
              05 · Editorial Style
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {STYLES.map((item) => {
                const selected = form.style === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={loading}
                    title={item.hint}
                    onClick={() => onChange('style', item.value)}
                    className={`px-2 py-2.5 text-xs font-medium border transition-colors duration-200 cursor-pointer ${
                      selected
                        ? 'border-[#D6A45D] text-[#D6A45D] bg-[#141414]/65'
                        : 'border-[#373631] text-[#A5A198] bg-[#141414]/25 hover:border-[#A5A198]/50 hover:text-[#F2EFE8]'
                    }`}
                  >
                    {item.value === 'seo' ? 'SEO' : item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {validationError && (
          <div
            role="alert"
            className="border border-[#8F5347] bg-[#141414]/70 px-4 py-3 text-xs text-[#E8C5BD]"
          >
            {validationError}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#D6A45D] hover:bg-[#DFB270] active:bg-[#C9954E] disabled:opacity-60 disabled:cursor-not-allowed text-[#141414] font-medium text-sm tracking-wide py-3.5 px-5 flex items-center justify-center gap-2.5 transition-colors duration-200 cursor-pointer"
        >
          <span>{loading ? 'Composing Release Kit...' : 'Generate Release Package'}</span>
          {!loading && <ArrowRightIcon className="w-4 h-4" />}
        </button>
      </form>
    </section>
  );
}
