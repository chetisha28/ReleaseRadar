import { StudioMarkIcon } from './Icons';

export default function StudioHeader({
  backendOnline,
  activeView,
  savedCount,
  onNavigate,
}) {
  return (
    <header className="border-b border-[#373631]">
      <div className="max-w-7xl mx-auto px-6 sm:px-10 pt-6 pb-0 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-8 h-8 border border-[#373631] bg-[#242321] text-[#D6A45D]">
                <StudioMarkIcon className="w-4 h-4" />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A5A198]">
                Studio Release Suite
              </span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-[#F2EFE8] leading-none">
              ReleaseKit
            </h1>
          </div>

          <div className="flex items-center gap-6 justify-between sm:justify-end">
            <p className="text-xs sm:text-sm text-[#A5A198] max-w-xs sm:text-right leading-relaxed">
              Editorial YouTube packaging for independent music &amp; film releases.
            </p>

            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#373631] bg-[#242321]/70 shrink-0"
              title="Backend API status"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                  backendOnline === true
                    ? 'bg-[#D6A45D]'
                    : backendOnline === false
                      ? 'bg-[#8F5347]'
                      : 'bg-[#A5A198]/50'
                }`}
              />
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#A5A198]">
                {backendOnline === true
                  ? 'Studio API Ready'
                  : backendOnline === false
                    ? 'API Offline'
                    : 'Checking API'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Bar */}
        <nav aria-label="Main navigation" className="flex items-center gap-6 border-t border-[#373631]/70 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className={`py-3 text-xs font-mono uppercase tracking-[0.18em] border-b-2 transition-colors duration-200 cursor-pointer ${
              activeView === 'studio'
                ? 'border-[#D6A45D] text-[#F2EFE8]'
                : 'border-transparent text-[#A5A198] hover:text-[#F2EFE8]'
            }`}
          >
            Studio
          </button>

          <button
            type="button"
            onClick={() => onNavigate('releases')}
            className={`py-3 text-xs font-mono uppercase tracking-[0.18em] border-b-2 transition-colors duration-200 cursor-pointer inline-flex items-center gap-2 ${
              activeView === 'releases'
                ? 'border-[#D6A45D] text-[#F2EFE8]'
                : 'border-transparent text-[#A5A198] hover:text-[#F2EFE8]'
            }`}
          >
            <span>My Releases</span>
            <span
              className={`text-[11px] ${
                activeView === 'releases' ? 'text-[#D6A45D]' : 'text-[#A5A198]'
              }`}
            >
              ({savedCount})
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
