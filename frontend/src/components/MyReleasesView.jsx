import { useState } from 'react';
import { ArrowRightIcon, FilmFrameIcon, MusicNoteIcon } from './Icons';

function formatTimestamp(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function MyReleasesView({
  releases,
  activeReleaseId,
  onOpenRelease,
  onRequestRename,
  onRequestDelete,
  onGoToStudio,
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const filteredReleases = trimmedQuery
    ? releases.filter((item) => {
        const inName = item.name.toLowerCase().includes(trimmedQuery);
        const inTopic = item.brief?.topic?.toLowerCase().includes(trimmedQuery);
        return inName || inTopic;
      })
    : releases;

  return (
    <section aria-label="My Releases" className="space-y-8">
      {/* View Header & Search */}
      <div className="border border-[#373631] bg-[#242321] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A5A198]">
            Studio Archive // {releases.length}{' '}
            {releases.length === 1 ? 'Release' : 'Releases'}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#F2EFE8]">
            My Releases
          </h2>
          <p className="text-xs sm:text-sm text-[#A5A198] max-w-lg leading-relaxed">
            Revisit saved release packages, reopen them in the studio without calling
            the AI again, or refine individual sections.
          </p>
        </div>

        <div className="w-full md:w-80 space-y-1.5">
          <label
            htmlFor="releases-search"
            className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A198]"
          >
            Search Archive
          </label>
          <div className="relative flex items-center">
            <input
              id="releases-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by release name or topic..."
              className="w-full bg-[#141414] border border-[#373631] focus:border-[#D6A45D] focus:outline-none px-3.5 py-2.5 pr-14 text-sm text-[#F2EFE8] placeholder:text-[#A5A198]/45 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 font-mono text-[11px] text-[#A5A198] hover:text-[#F2EFE8] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty Archive State */}
      {releases.length === 0 && (
        <div className="border border-[#373631] bg-[#242321]/60 p-10 sm:p-14 text-center space-y-5">
          <div className="space-y-2 max-w-md mx-auto">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D6A45D]">
              Archive Empty
            </p>
            <h3 className="font-serif text-3xl text-[#F2EFE8]">
              No saved releases yet
            </h3>
            <p className="text-sm text-[#A5A198] leading-relaxed">
              Generate a release package in the Studio and click Save Release to keep
              your titles, description, and hashtags here.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToStudio}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414] text-xs font-medium tracking-wide transition-colors cursor-pointer"
          >
            <span>Return to Studio</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search Empty State */}
      {releases.length > 0 && filteredReleases.length === 0 && (
        <div className="border border-[#373631] bg-[#242321]/60 p-10 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A5A198]">
              No Matches
            </p>
            <h3 className="font-serif text-2xl text-[#F2EFE8]">
              No saved releases match &ldquo;{searchQuery.trim()}&rdquo;
            </h3>
            <p className="text-xs sm:text-sm text-[#A5A198]">
              Try a different keyword from the release name or concept brief.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="px-4 py-2 border border-[#373631] text-xs text-[#F2EFE8] hover:border-[#D6A45D] transition-colors cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Release Cards Grid */}
      {filteredReleases.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredReleases.map((release) => {
            const isShortFilm = release.mediaType === 'shortFilm';
            const MediaIcon = isShortFilm ? FilmFrameIcon : MusicNoteIcon;
            const recIndex = Number.isInteger(release.content?.recommendedTitleIndex)
              ? release.content.recommendedTitleIndex
              : 0;
            const recommendedTitle =
              release.content?.titles?.[recIndex]?.text ||
              release.content?.titles?.[0]?.text ||
              'Untitled';
            const isCurrentlyOpen = release.id === activeReleaseId;

            return (
              <article
                key={release.id}
                className={`border bg-[#242321] p-6 flex flex-col justify-between gap-5 transition-colors duration-200 ${
                  isCurrentlyOpen
                    ? 'border-[#D6A45D]/70 border-l-2 border-l-[#D6A45D]'
                    : 'border-[#373631] hover:border-[#A5A198]/50'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 border-b border-[#373631] pb-3">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#D6A45D]">
                      <MediaIcon className="w-3.5 h-3.5" />
                      <span>{isShortFilm ? 'Short Film' : 'Song / Audio'}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#A5A198]">
                      {isCurrentlyOpen ? 'Open in Studio' : formatTimestamp(release.lastUpdatedAt)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-serif text-2xl sm:text-[26px] text-[#F2EFE8] leading-snug">
                      {release.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#A5A198] leading-relaxed line-clamp-2">
                      {release.brief?.topic}
                    </p>
                  </div>

                  <div className="border border-[#373631] bg-[#141414]/50 p-3.5 space-y-1">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A198]">
                      Recommended Title
                    </p>
                    <p className="text-sm font-medium text-[#F2EFE8]">
                      {recommendedTitle}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#373631]">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#A5A198]">
                    Updated {formatTimestamp(release.lastUpdatedAt)}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRequestRename(release)}
                      className="px-3 py-1.5 border border-[#373631] text-xs text-[#A5A198] hover:text-[#F2EFE8] hover:border-[#A5A198]/60 transition-colors cursor-pointer"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(release)}
                      className="px-3 py-1.5 border border-[#373631] text-xs text-[#A5A198] hover:text-[#E8C5BD] hover:border-[#8F5347] transition-colors cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRelease(release)}
                      className="px-4 py-1.5 bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414] text-xs font-medium tracking-wide transition-colors cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
