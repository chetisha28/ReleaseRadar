function SectionContentPreview({ section, content }) {
  if (section === 'title') {
    return (
      <div className="space-y-1.5">
        <p className="text-sm sm:text-base font-medium text-[#F2EFE8] leading-snug">
          {content.text}
        </p>
        <p className="text-xs text-[#A5A198] leading-relaxed">{content.angle}</p>
      </div>
    );
  }

  if (section === 'titles') {
    return (
      <ol className="space-y-2.5">
        {content.map((item, idx) => (
          <li key={`${idx}-${item.text}`} className="border-b border-[#373631]/60 pb-2 last:border-b-0 last:pb-0">
            <p className="text-xs sm:text-sm font-medium text-[#F2EFE8]">
              <span className="font-mono text-[11px] text-[#A5A198] mr-2">
                {String(idx + 1).padStart(2, '0')}
              </span>
              {item.text}
            </p>
            <p className="text-[11px] text-[#A5A198] mt-0.5">{item.angle}</p>
          </li>
        ))}
      </ol>
    );
  }

  if (section === 'description') {
    return (
      <p className="text-xs sm:text-sm text-[#F2EFE8] leading-relaxed whitespace-pre-line">
        {content}
      </p>
    );
  }

  if (section === 'hashtags') {
    return (
      <div className="flex flex-wrap gap-1.5">
        {content.map((tag, idx) => (
          <span
            key={`${tag}-${idx}`}
            className="px-2.5 py-1 border border-[#373631] bg-[#141414]/60 font-mono text-[11px] text-[#F2EFE8]/90"
          >
            {tag}
          </span>
        ))}
      </div>
    );
  }

  return null;
}

export default function RefinementComparison({
  pending,
  disabled,
  onAccept,
  onKeepOriginal,
  onTryAnother,
}) {
  return (
    <div className="border border-[#373631] border-l-2 border-l-[#D6A45D] bg-[#1B1A18] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#373631] pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D6A45D]">
            Refinement Review // {pending.label}
          </p>
          <p className="text-xs text-[#A5A198] mt-0.5">
            Direction: <span className="text-[#F2EFE8]">{pending.instruction}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-[#373631] bg-[#141414]/55 p-4 space-y-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A198]">
            Original
          </p>
          <SectionContentPreview
            section={pending.section}
            content={pending.originalContent}
          />
        </div>

        <div className="border border-[#D6A45D]/50 bg-[#2A2824] p-4 space-y-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6A45D]">
            Refined Proposal
          </p>
          <SectionContentPreview
            section={pending.section}
            content={pending.refinedContent}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          disabled={disabled}
          onClick={onKeepOriginal}
          className="px-3.5 py-2 border border-[#373631] text-xs text-[#A5A198] hover:text-[#F2EFE8] hover:border-[#A5A198]/60 disabled:opacity-40 transition-colors cursor-pointer"
        >
          Keep Original
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onTryAnother}
          className="px-3.5 py-2 border border-[#373631] text-xs text-[#F2EFE8] hover:border-[#D6A45D]/70 disabled:opacity-40 transition-colors cursor-pointer"
        >
          Try Another Refinement
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onAccept}
          className="px-4 py-2 bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414] text-xs font-medium tracking-wide disabled:opacity-40 transition-colors cursor-pointer"
        >
          Accept Refinement
        </button>
      </div>
    </div>
  );
}
