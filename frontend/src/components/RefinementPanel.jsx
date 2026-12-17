import { useState } from 'react';
import {
  MAX_REFINEMENT_INSTRUCTION_LENGTH,
  REFINEMENT_PRESETS,
} from '../constants/releaseOptions';
import { ArrowRightIcon } from './Icons';

export default function RefinementPanel({
  targetLabel,
  section,
  initialInstruction = '',
  loading,
  error,
  onApply,
  onCancel,
}) {
  const [instruction, setInstruction] = useState(initialInstruction);
  const presets = REFINEMENT_PRESETS[section] || [];
  const trimmed = instruction.trim();
  const isOverLimit = trimmed.length > MAX_REFINEMENT_INSTRUCTION_LENGTH;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!trimmed || isOverLimit || loading) return;
    onApply(trimmed);
  };

  return (
    <div className="border border-[#D6A45D]/60 bg-[#1B1A18] p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-[#373631] pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D6A45D]">
            Section Refinement
          </p>
          <p className="text-sm font-medium text-[#F2EFE8] mt-0.5">
            Refining {targetLabel}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onCancel}
          className="font-mono text-[11px] text-[#A5A198] hover:text-[#F2EFE8] disabled:opacity-40 transition-colors cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A198]">
          Quick Directions
        </p>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const active = trimmed.toLowerCase() === preset.toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                disabled={loading}
                onClick={() => setInstruction(preset)}
                className={`px-2.5 py-1 border text-[11px] transition-colors duration-150 cursor-pointer disabled:opacity-40 ${
                  active
                    ? 'border-[#D6A45D] text-[#D6A45D] bg-[#242321]'
                    : 'border-[#373631] text-[#A5A198] bg-[#141414]/60 hover:border-[#A5A198]/60 hover:text-[#F2EFE8]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="refinement-instruction"
              className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A198]"
            >
              Custom Instruction
            </label>
            <span
              className={`font-mono text-[10px] ${
                isOverLimit ? 'text-[#C87D6B]' : 'text-[#A5A198]'
              }`}
            >
              {trimmed.length}/{MAX_REFINEMENT_INSTRUCTION_LENGTH}
            </span>
          </div>
          <textarea
            id="refinement-instruction"
            rows={2}
            disabled={loading}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Select a preset above or write custom instructions for this section..."
            className="w-full bg-[#141414] border border-[#373631] focus:border-[#D6A45D] focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm text-[#F2EFE8] placeholder:text-[#A5A198]/45 leading-relaxed resize-y transition-colors"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="border border-[#8F5347] bg-[#141414]/80 px-3.5 py-2.5 text-xs text-[#E8C5BD]"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-3.5 py-2 border border-[#373631] text-xs text-[#A5A198] hover:text-[#F2EFE8] hover:border-[#A5A198]/60 disabled:opacity-40 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!trimmed || isOverLimit || loading}
            className="px-4 py-2 bg-[#D6A45D] hover:bg-[#DFB270] disabled:opacity-50 disabled:cursor-not-allowed text-[#141414] text-xs font-medium tracking-wide inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>{loading ? 'Refining...' : 'Apply Refinement'}</span>
            {!loading && <ArrowRightIcon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </form>
    </div>
  );
}
