import { useState } from 'react';

export function NameReleaseDialog({
  title,
  subtitle,
  initialName = '',
  confirmLabel = 'Save',
  error = '',
  onConfirm,
  onCancel,
}) {
  const [name, setName] = useState(initialName);
  const [localError, setLocalError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setLocalError('Please enter a release name.');
      return;
    }
    setLocalError('');
    onConfirm(trimmed);
  };

  const displayError = localError || error;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/85 p-4"
    >
      <div className="w-full max-w-md border border-[#373631] bg-[#242321] p-6 sm:p-7 space-y-5">
        <div className="space-y-1.5 border-b border-[#373631] pb-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D6A45D]">
            ReleaseKit Archive
          </p>
          <h2 id="release-dialog-title" className="font-serif text-2xl text-[#F2EFE8]">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-[#A5A198] leading-relaxed">{subtitle}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="release-name-input"
              className="block font-mono text-[11px] uppercase tracking-[0.18em] text-[#A5A198]"
            >
              Release Name
            </label>
            <input
              id="release-name-input"
              type="text"
              autoFocus
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (localError) setLocalError('');
              }}
              placeholder="e.g. Golden Hour Indie Single"
              className="w-full bg-[#141414] border border-[#373631] focus:border-[#D6A45D] focus:outline-none px-3.5 py-2.5 text-sm text-[#F2EFE8] placeholder:text-[#A5A198]/45 transition-colors"
            />
          </div>

          {displayError && (
            <div
              role="alert"
              className="border border-[#8F5347] bg-[#141414]/80 px-3.5 py-2.5 text-xs text-[#E8C5BD]"
            >
              {displayError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-[#373631] text-xs text-[#A5A198] hover:text-[#F2EFE8] hover:border-[#A5A198]/60 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414] text-xs font-medium tracking-wide transition-colors cursor-pointer"
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  eyebrow = 'Confirm Action',
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/85 p-4"
    >
      <div className="w-full max-w-md border border-[#373631] bg-[#242321] p-6 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <p
            className={`font-mono text-[10px] uppercase tracking-[0.2em] ${
              destructive ? 'text-[#C87D6B]' : 'text-[#D6A45D]'
            }`}
          >
            {eyebrow}
          </p>
          <h2 id="confirm-dialog-title" className="font-serif text-2xl text-[#F2EFE8]">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[#A5A198] leading-relaxed">{message}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#373631]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-[#373631] text-xs text-[#A5A198] hover:text-[#F2EFE8] hover:border-[#A5A198]/60 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-5 py-2 text-xs font-medium tracking-wide transition-colors cursor-pointer ${
              destructive
                ? 'bg-[#8F5347] hover:bg-[#A36154] text-[#F2EFE8]'
                : 'bg-[#D6A45D] hover:bg-[#DFB270] text-[#141414]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
