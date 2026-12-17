import { useState } from 'react';
import { CheckIcon, CopyIcon } from './Icons';
import RefinementComparison from './RefinementComparison';
import RefinementPanel from './RefinementPanel';

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function CopyButton({ label = 'Copy', copied, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[11px] font-mono transition-colors duration-200 cursor-pointer ${
        copied
          ? 'border-[#D6A45D] text-[#D6A45D] bg-[#141414]/60'
          : 'border-[#373631] text-[#A5A198] hover:border-[#A5A198]/60 hover:text-[#F2EFE8]'
      }`}
    >
      {copied ? <CheckIcon className="w-3 h-3" /> : <CopyIcon className="w-3 h-3" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

function RefineButton({ label = 'Refine', active, disabled, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center px-2.5 py-1 border text-[11px] font-mono transition-colors duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? 'border-[#D6A45D] text-[#D6A45D] bg-[#141414]/60'
          : 'border-[#373631] text-[#A5A198] hover:border-[#D6A45D]/70 hover:text-[#F2EFE8]'
      }`}
    >
      {label}
    </button>
  );
}

function EmptyDossier() {
  return (
    <div className="border border-[#373631] bg-[#242321]/50 p-8 sm:p-12 flex flex-col justify-between min-h-[540px]">
      <div className="space-y-4 max-w-lg">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A5A198]">
          Slate 02 // Release Dossier
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl text-[#F2EFE8] leading-tight">
          Awaiting your production brief.
        </h2>
        <p className="text-sm text-[#A5A198] leading-relaxed">
          Complete the release notes on the left to generate five editorial YouTube
          title takes, a studio-pick recommendation, a ready-to-publish description,
          and curated discovery hashtags.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 mt-10 border-t border-[#373631]">
        {[
          { code: '01', title: 'Five Title Takes', note: 'With creative angles & studio pick' },
          { code: '02', title: 'Release Copy', note: 'Grounded, ready-to-paste description' },
          { code: '03', title: '8–12 Hashtags', note: 'Tuned to mood, format & style' },
        ].map((slot) => (
          <div key={slot.code} className="space-y-1.5">
            <span className="font-mono text-[11px] text-[#D6A45D]">{slot.code}</span>
            <p className="text-sm font-medium text-[#F2EFE8]">{slot.title}</p>
            <p className="text-xs text-[#A5A198]">{slot.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LoadingDossier({ brief }) {
  return (
    <div className="border border-[#373631] bg-[#242321] p-8 sm:p-12 space-y-8 min-h-[540px]">
      <div className="flex items-center justify-between border-b border-[#373631] pb-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#D6A45D] studio-pulse">
            In Session // Drafting Packaging
          </p>
          <h2 className="font-serif text-3xl text-[#F2EFE8]">
            Composing {brief.mediaType === 'shortFilm' ? 'Short Film' : 'Song'} Dossier
          </h2>
        </div>
        <span className="font-mono text-xs text-[#A5A198] uppercase">
          {brief.mood} · {brief.style}
        </span>
      </div>

      <p className="text-sm text-[#A5A198] leading-relaxed max-w-lg">
        Crafting five title directions, weighing the strongest hook, and writing copy
        grounded strictly in your brief.
      </p>

      <div className="space-y-3 pt-2">
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="border border-[#373631] bg-[#141414]/45 p-4 flex items-center gap-4 studio-pulse"
            style={{ animationDelay: `${row * 180}ms` }}
          >
            <span className="font-mono text-xs text-[#A5A198]/60">0{row + 1}</span>
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-3/4 bg-[#373631]/65" />
              <div className="h-2.5 w-1/2 bg-[#373631]/40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReleaseDossier({
  result,
  lastBrief,
  loading,
  error,
  onRetry,
  savedRelease,
  hasUnsavedChanges,
  onOpenSaveDialog,
  onSaveChanges,
  activeRefinement,
  pendingRefinement,
  refining,
  refineError,
  onStartRefine,
  onCancelRefine,
  onApplyRefine,
  onAcceptRefinement,
  onKeepOriginal,
  onTryAnotherRefinement,
}) {
  const [copiedKey, setCopiedKey] = useState(null);

  const handleCopy = async (key, text) => {
    try {
      await copyText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked; ignore silently
    }
  };

  if (loading) {
    return <LoadingDossier brief={lastBrief} />;
  }

  if (error) {
    return (
      <div className="border border-[#8F5347] bg-[#242321] p-8 sm:p-10 space-y-5">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C87D6B]">
            Session Interrupted
          </p>
          <h2 className="font-serif text-3xl text-[#F2EFE8]">
            Could not generate release package
          </h2>
          <p className="text-sm text-[#A5A198] leading-relaxed">{error}</p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          className="px-5 py-2.5 bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414] text-xs font-medium tracking-wide transition-colors duration-200 cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!result) {
    return <EmptyDossier />;
  }

  const recommendedTitle = result.titles[result.recommendedTitleIndex]?.text || '';
  const fullPackageText = [
    recommendedTitle,
    '',
    result.description,
    '',
    result.hashtags.join(' '),
  ].join('\n');

  const isTarget = (section, titleIndex = undefined) =>
    activeRefinement?.section === section && activeRefinement?.titleIndex === titleIndex;

  const isPendingTarget = (section, titleIndex = undefined) =>
    pendingRefinement?.section === section && pendingRefinement?.titleIndex === titleIndex;

  return (
    <div className="space-y-8">
      {/* Dossier Header */}
      <div className="border border-[#373631] bg-[#242321] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A5A198]">
            Slate 02 // {lastBrief?.mediaType === 'shortFilm' ? 'Short Film' : 'Song'} ·{' '}
            {lastBrief?.mood} · {lastBrief?.style}
          </p>
          <h2 className="font-serif text-3xl text-[#F2EFE8]">
            {savedRelease ? savedRelease.name : 'Release Dossier'}
          </h2>
          {savedRelease && (
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#A5A198]">
              Saved Release
              {hasUnsavedChanges && (
                <span className="text-[#D6A45D]"> · Unsaved edits</span>
              )}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CopyButton
            label="Copy Full Kit"
            copied={copiedKey === 'full-kit'}
            onClick={() => handleCopy('full-kit', fullPackageText)}
          />

          {savedRelease ? (
            <button
              type="button"
              disabled={refining}
              onClick={onSaveChanges}
              className={`px-4 py-1.5 text-xs font-medium tracking-wide transition-colors duration-200 cursor-pointer disabled:opacity-40 ${
                hasUnsavedChanges
                  ? 'bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414]'
                  : 'border border-[#D6A45D]/70 text-[#D6A45D] hover:bg-[#D6A45D] hover:text-[#141414]'
              }`}
            >
              Save Changes
            </button>
          ) : (
            <button
              type="button"
              disabled={refining}
              onClick={onOpenSaveDialog}
              className="px-4 py-1.5 bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414] text-xs font-medium tracking-wide transition-colors duration-200 cursor-pointer disabled:opacity-40"
            >
              Save Release
            </button>
          )}
        </div>
      </div>

      {/* 01. Title Suggestions */}
      <section className="border border-[#373631] bg-[#242321] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#373631] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]">
              01 · Title Takes
            </p>
            <h3 className="font-serif text-2xl text-[#F2EFE8] mt-0.5">
              Five Editorial Directions
            </h3>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] text-[#A5A198]">05 / 05</span>
            <RefineButton
              label="Refine All 5"
              active={isTarget('titles')}
              disabled={refining}
              onClick={() =>
                onStartRefine({
                  section: 'titles',
                  label: 'All 5 Titles',
                })
              }
            />
          </div>
        </div>

        {isTarget('titles') && (
          <RefinementPanel
            key="panel-titles"
            targetLabel={activeRefinement.label}
            section="titles"
            initialInstruction={activeRefinement.initialInstruction || ''}
            loading={refining}
            error={refineError}
            onApply={onApplyRefine}
            onCancel={onCancelRefine}
          />
        )}

        {isPendingTarget('titles') && (
          <RefinementComparison
            pending={pendingRefinement}
            disabled={refining}
            onAccept={onAcceptRefinement}
            onKeepOriginal={onKeepOriginal}
            onTryAnother={onTryAnotherRefinement}
          />
        )}

        <div className="divide-y divide-[#373631] border border-[#373631]">
          {result.titles.map((item, index) => {
            const isRecommended = index === result.recommendedTitleIndex;
            const takeNumber = String(index + 1).padStart(2, '0');

            return (
              <article
                key={`${takeNumber}-${item.text}`}
                className={`p-5 transition-colors duration-200 space-y-4 ${
                  isRecommended
                    ? 'bg-[#2A2824] border-l-2 border-l-[#D6A45D]'
                    : 'bg-[#141414]/35 hover:bg-[#141414]/55'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono text-[11px] tracking-[0.18em] uppercase ${
                          isRecommended ? 'text-[#D6A45D]' : 'text-[#A5A198]'
                        }`}
                      >
                        {isRecommended
                          ? `Take ${takeNumber} · Recommended Selection`
                          : `Take ${takeNumber}`}
                      </span>
                    </div>

                    <h4
                      className={`leading-snug text-[#F2EFE8] ${
                        isRecommended
                          ? 'font-serif text-2xl sm:text-[26px]'
                          : 'text-base sm:text-lg font-medium'
                      }`}
                    >
                      {item.text}
                    </h4>

                    <p className="text-xs sm:text-sm text-[#A5A198] leading-relaxed">
                      {item.angle}
                    </p>

                    {isRecommended && result.recommendationReason && (
                      <div className="pt-3 mt-3 border-t border-[#373631]">
                        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6A45D] mb-1">
                          Editorial Rationale
                        </p>
                        <p className="text-xs sm:text-sm text-[#F2EFE8]/90 leading-relaxed">
                          {result.recommendationReason}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center gap-1.5">
                    <RefineButton
                      label="Refine"
                      active={isTarget('title', index)}
                      disabled={refining}
                      onClick={() =>
                        onStartRefine({
                          section: 'title',
                          titleIndex: index,
                          label: `Take ${takeNumber}`,
                        })
                      }
                    />
                    <CopyButton
                      label="Copy"
                      copied={copiedKey === `title-${index}`}
                      onClick={() => handleCopy(`title-${index}`, item.text)}
                    />
                  </div>
                </div>

                {isTarget('title', index) && (
                  <RefinementPanel
                    key={`panel-title-${index}`}
                    targetLabel={activeRefinement.label}
                    section="title"
                    initialInstruction={activeRefinement.initialInstruction || ''}
                    loading={refining}
                    error={refineError}
                    onApply={onApplyRefine}
                    onCancel={onCancelRefine}
                  />
                )}

                {isPendingTarget('title', index) && (
                  <RefinementComparison
                    pending={pendingRefinement}
                    disabled={refining}
                    onAccept={onAcceptRefinement}
                    onKeepOriginal={onKeepOriginal}
                    onTryAnother={onTryAnotherRefinement}
                  />
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* 02. YouTube Description */}
      <section className="border border-[#373631] bg-[#242321] p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#373631] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]">
              02 · Liner Notes
            </p>
            <h3 className="font-serif text-2xl text-[#F2EFE8] mt-0.5">
              YouTube Description
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <RefineButton
              label="Refine Description"
              active={isTarget('description')}
              disabled={refining}
              onClick={() =>
                onStartRefine({
                  section: 'description',
                  label: 'YouTube Description',
                })
              }
            />
            <CopyButton
              label="Copy Description"
              copied={copiedKey === 'description'}
              onClick={() => handleCopy('description', result.description)}
            />
          </div>
        </div>

        {isTarget('description') && (
          <RefinementPanel
            key="panel-description"
            targetLabel={activeRefinement.label}
            section="description"
            initialInstruction={activeRefinement.initialInstruction || ''}
            loading={refining}
            error={refineError}
            onApply={onApplyRefine}
            onCancel={onCancelRefine}
          />
        )}

        {isPendingTarget('description') && (
          <RefinementComparison
            pending={pendingRefinement}
            disabled={refining}
            onAccept={onAcceptRefinement}
            onKeepOriginal={onKeepOriginal}
            onTryAnother={onTryAnotherRefinement}
          />
        )}

        <div className="bg-[#141414]/45 border border-[#373631] p-5">
          <p className="text-sm sm:text-[15px] text-[#F2EFE8] leading-relaxed whitespace-pre-line">
            {result.description}
          </p>
        </div>
      </section>

      {/* 03. Hashtags */}
      <section className="border border-[#373631] bg-[#242321] p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#373631] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]">
              03 · Discovery Tags ({result.hashtags.length})
            </p>
            <h3 className="font-serif text-2xl text-[#F2EFE8] mt-0.5">
              Hashtags
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <RefineButton
              label="Refine Hashtags"
              active={isTarget('hashtags')}
              disabled={refining}
              onClick={() =>
                onStartRefine({
                  section: 'hashtags',
                  label: 'Hashtags',
                })
              }
            />
            <CopyButton
              label="Copy All"
              copied={copiedKey === 'hashtags'}
              onClick={() => handleCopy('hashtags', result.hashtags.join(' '))}
            />
          </div>
        </div>

        {isTarget('hashtags') && (
          <RefinementPanel
            key="panel-hashtags"
            targetLabel={activeRefinement.label}
            section="hashtags"
            initialInstruction={activeRefinement.initialInstruction || ''}
            loading={refining}
            error={refineError}
            onApply={onApplyRefine}
            onCancel={onCancelRefine}
          />
        )}

        {isPendingTarget('hashtags') && (
          <RefinementComparison
            pending={pendingRefinement}
            disabled={refining}
            onAccept={onAcceptRefinement}
            onKeepOriginal={onKeepOriginal}
            onTryAnother={onTryAnotherRefinement}
          />
        )}

        <div className="flex flex-wrap gap-2">
          {result.hashtags.map((tag, index) => {
            const key = `tag-${index}`;
            const isCopied = copiedKey === key;
            return (
              <button
                key={`${tag}-${index}`}
                type="button"
                onClick={() => handleCopy(key, tag)}
                title="Click to copy hashtag"
                className={`px-3 py-1.5 border font-mono text-xs transition-colors duration-200 cursor-pointer ${
                  isCopied
                    ? 'border-[#D6A45D] text-[#D6A45D] bg-[#141414]'
                    : 'border-[#373631] text-[#F2EFE8]/90 bg-[#141414]/45 hover:border-[#A5A198]/60'
                }`}
              >
                {isCopied ? `${tag} ✓` : tag}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
