import { useEffect, useMemo, useState } from 'react';
import BriefForm from './components/BriefForm';
import MyReleasesView from './components/MyReleasesView';
import { ConfirmDialog, NameReleaseDialog } from './components/ReleaseDialogs';
import ReleaseDossier from './components/ReleaseDossier';
import StudioHeader from './components/StudioHeader';
import { MAX_TOPIC_LENGTH } from './constants/releaseOptions';
import {
  checkBackendHealth,
  generateReleaseKit,
  refineReleaseSection,
} from './services/api';
import {
  deleteSavedRelease,
  getSavedReleaseById,
  getSavedReleases,
  hasUnsavedReleaseChanges,
  renameSavedRelease,
  saveNewRelease,
  suggestReleaseName,
  updateSavedRelease,
} from './services/releaseStorage';

const INITIAL_FORM = {
  mediaType: 'song',
  topic: '',
  mood: 'Nostalgic',
  style: 'creative',
};

function getSectionContent(result, section, titleIndex) {
  if (section === 'title') return result.titles[titleIndex];
  if (section === 'titles') return result.titles;
  if (section === 'description') return result.description;
  if (section === 'hashtags') return result.hashtags;
  return null;
}

function App() {
  const [activeView, setActiveView] = useState('studio');
  const [form, setForm] = useState(INITIAL_FORM);
  const [lastBrief, setLastBrief] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const [backendOnline, setBackendOnline] = useState(null);

  const [activeRefinement, setActiveRefinement] = useState(null);
  const [pendingRefinement, setPendingRefinement] = useState(null);
  const [refining, setRefining] = useState(false);
  const [refineError, setRefineError] = useState('');

  const [savedReleases, setSavedReleases] = useState(() => getSavedReleases());
  const [activeSavedRelease, setActiveSavedRelease] = useState(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [renameTarget, setRenameTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [pendingNavTarget, setPendingNavTarget] = useState(null);
  const [statusNotice, setStatusNotice] = useState(null);

  const hasUnsavedChanges = useMemo(
    () => hasUnsavedReleaseChanges(activeSavedRelease, form, result),
    [activeSavedRelease, form, result]
  );

  useEffect(() => {
    const controller = new AbortController();
    checkBackendHealth(controller.signal).then((online) => {
      if (!controller.signal.aborted) {
        setBackendOnline(online);
      }
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!statusNotice) return undefined;
    const timer = setTimeout(() => setStatusNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  const showNotice = (message, tone = 'success') => {
    setStatusNotice({ message, tone });
  };

  const handleNavigate = (view) => {
    if (view === activeView) return;
    if (activeView === 'studio' && hasUnsavedChanges) {
      setPendingNavTarget(view);
      return;
    }
    setActiveView(view);
  };

  const handleConfirmDiscardNavigation = () => {
    const target = pendingNavTarget;
    setPendingNavTarget(null);
    if (activeSavedRelease) {
      const restored = getSavedReleaseById(activeSavedRelease.id);
      if (restored) {
        setActiveSavedRelease(restored);
        setForm({
          mediaType: restored.brief.mediaType,
          topic: restored.brief.topic,
          mood: restored.brief.mood,
          style: restored.brief.style,
        });
        setLastBrief({
          mediaType: restored.brief.mediaType,
          topic: restored.brief.topic,
          mood: restored.brief.mood,
          style: restored.brief.style,
        });
        setResult(restored.content);
      }
    }
    setActiveRefinement(null);
    setPendingRefinement(null);
    setRefineError('');
    if (target) setActiveView(target);
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError('');
  };

  const handleApplySample = (sample) => {
    setForm({
      mediaType: sample.mediaType,
      topic: sample.topic,
      mood: sample.mood,
      style: sample.style,
    });
    setValidationError('');
    setApiError('');
  };

  const submitGeneration = async () => {
    if (loading || refining) return;

    const trimmedTopic = form.topic.trim();
    if (!trimmedTopic) {
      setValidationError('Please enter a brief concept or description before generating.');
      return;
    }
    if (trimmedTopic.length > MAX_TOPIC_LENGTH) {
      setValidationError(`Concept must not exceed ${MAX_TOPIC_LENGTH} characters.`);
      return;
    }

    const payload = {
      mediaType: form.mediaType,
      topic: trimmedTopic,
      mood: form.mood,
      style: form.style,
    };

    setValidationError('');
    setApiError('');
    setActiveRefinement(null);
    setPendingRefinement(null);
    setRefineError('');
    setLastBrief(payload);
    setLoading(true);

    try {
      const data = await generateReleaseKit(payload);
      setActiveSavedRelease(null);
      setResult(data);
      setBackendOnline(true);
    } catch (err) {
      setApiError(err.message || 'Unable to generate release metadata.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitGeneration();
  };

  const handleStartRefine = (target) => {
    if (refining || loading) return;
    setRefineError('');
    setPendingRefinement(null);
    setActiveRefinement(target);
  };

  const handleCancelRefine = () => {
    if (refining) return;
    setActiveRefinement(null);
    setRefineError('');
  };

  const handleApplyRefine = async (instruction) => {
    if (!activeRefinement || !result || refining || loading) return;

    const { section, titleIndex, label } = activeRefinement;
    const originalContent = getSectionContent(result, section, titleIndex);
    const mode = section === 'title' ? 'single' : section === 'titles' ? 'all' : section;

    setRefineError('');
    setRefining(true);

    try {
      const response = await refineReleaseSection({
        section,
        mode,
        currentContent: originalContent,
        instruction,
        context: {
          ...lastBrief,
          language: 'English',
        },
      });

      setPendingRefinement({
        section,
        titleIndex,
        label,
        instruction,
        originalContent,
        refinedContent: response.content,
      });
      setActiveRefinement(null);
    } catch (err) {
      setRefineError(err.message || 'Unable to refine this section.');
    } finally {
      setRefining(false);
    }
  };

  const handleAcceptRefinement = () => {
    if (!pendingRefinement || !result) return;

    const { section, titleIndex, refinedContent } = pendingRefinement;

    setResult((prev) => {
      if (!prev) return prev;
      if (section === 'title') {
        const updatedTitles = prev.titles.map((item, idx) =>
          idx === titleIndex ? refinedContent : item
        );
        return { ...prev, titles: updatedTitles };
      }
      if (section === 'titles') {
        return { ...prev, titles: refinedContent };
      }
      if (section === 'description') {
        return { ...prev, description: refinedContent };
      }
      if (section === 'hashtags') {
        return { ...prev, hashtags: refinedContent };
      }
      return prev;
    });

    setPendingRefinement(null);
    setActiveRefinement(null);
    setRefineError('');
  };

  const handleKeepOriginal = () => {
    setPendingRefinement(null);
    setActiveRefinement(null);
    setRefineError('');
  };

  const handleTryAnotherRefinement = () => {
    if (!pendingRefinement || refining) return;
    const { section, titleIndex, label, instruction } = pendingRefinement;
    setPendingRefinement(null);
    setRefineError('');
    setActiveRefinement({
      section,
      titleIndex,
      label,
      initialInstruction: instruction,
    });
  };

  const buildCurrentBriefSnapshot = () => ({
    mediaType: form.mediaType,
    topic: form.topic.trim() || lastBrief.topic,
    mood: form.mood,
    language: 'English',
    style: form.style,
  });

  const handleOpenSaveDialog = () => {
    if (!result) return;
    setStorageError('');
    setSaveDialogOpen(true);
  };

  const handleConfirmSaveNew = (name) => {
    if (!result) return;
    try {
      const saved = saveNewRelease({
        name,
        brief: buildCurrentBriefSnapshot(),
        content: result,
      });
      setSavedReleases(getSavedReleases());
      setActiveSavedRelease(saved);
      setSaveDialogOpen(false);
      setStorageError('');
      showNotice(`Saved "${saved.name}" to My Releases.`);
    } catch (err) {
      setStorageError(err.message || 'Could not save release.');
    }
  };

  const handleSaveChanges = () => {
    if (!activeSavedRelease || !result) return;
    try {
      const updated = updateSavedRelease(activeSavedRelease.id, {
        brief: buildCurrentBriefSnapshot(),
        content: result,
      });
      setSavedReleases(getSavedReleases());
      setActiveSavedRelease(updated);
      showNotice(`Saved changes to "${updated.name}".`);
    } catch (err) {
      showNotice(err.message || 'Could not update saved release.', 'error');
    }
  };

  const handleOpenSavedRelease = (release) => {
    const fresh = getSavedReleaseById(release.id) || release;
    const restoredBrief = {
      mediaType: fresh.brief.mediaType,
      topic: fresh.brief.topic,
      mood: fresh.brief.mood,
      style: fresh.brief.style,
    };
    setForm(restoredBrief);
    setLastBrief(restoredBrief);
    setResult(fresh.content);
    setActiveSavedRelease(fresh);
    setValidationError('');
    setApiError('');
    setActiveRefinement(null);
    setPendingRefinement(null);
    setRefineError('');
    setActiveView('studio');
  };

  const handleConfirmRename = (newName) => {
    if (!renameTarget) return;
    try {
      const updated = renameSavedRelease(renameTarget.id, newName);
      setSavedReleases(getSavedReleases());
      if (activeSavedRelease?.id === updated.id) {
        setActiveSavedRelease(updated);
      }
      setRenameTarget(null);
      setStorageError('');
      showNotice(`Renamed release to "${updated.name}".`);
    } catch (err) {
      setStorageError(err.message || 'Could not rename release.');
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    try {
      const deletedName = deleteTarget.name;
      const deletedId = deleteTarget.id;
      const next = deleteSavedRelease(deletedId);
      setSavedReleases(next);
      if (activeSavedRelease?.id === deletedId) {
        setActiveSavedRelease(null);
      }
      setDeleteTarget(null);
      showNotice(`Deleted "${deletedName}".`);
    } catch (err) {
      setDeleteTarget(null);
      showNotice(err.message || 'Could not delete release.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#141414] text-[#F2EFE8]">
      <StudioHeader
        backendOnline={backendOnline}
        activeView={activeView}
        savedCount={savedReleases.length}
        onNavigate={handleNavigate}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 sm:px-10 py-10 sm:py-12 space-y-6">
        {statusNotice && (
          <div
            role="status"
            className={`border px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm ${
              statusNotice.tone === 'error'
                ? 'border-[#8F5347] bg-[#242321] text-[#E8C5BD]'
                : 'border-[#D6A45D]/70 bg-[#242321] text-[#F2EFE8]'
            }`}
          >
            <span>{statusNotice.message}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="font-mono text-[11px] text-[#A5A198] hover:text-[#F2EFE8] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeView === 'studio' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,430px)_1fr] gap-8 lg:gap-10 items-start">
            <div className="lg:sticky lg:top-8">
              <BriefForm
                form={form}
                onChange={handleFieldChange}
                onApplySample={handleApplySample}
                onSubmit={handleSubmit}
                loading={loading || refining}
                validationError={validationError}
              />
            </div>

            <ReleaseDossier
              result={result}
              lastBrief={lastBrief}
              loading={loading}
              error={apiError}
              onRetry={submitGeneration}
              savedRelease={activeSavedRelease}
              hasUnsavedChanges={hasUnsavedChanges}
              onOpenSaveDialog={handleOpenSaveDialog}
              onSaveChanges={handleSaveChanges}
              activeRefinement={activeRefinement}
              pendingRefinement={pendingRefinement}
              refining={refining}
              refineError={refineError}
              onStartRefine={handleStartRefine}
              onCancelRefine={handleCancelRefine}
              onApplyRefine={handleApplyRefine}
              onAcceptRefinement={handleAcceptRefinement}
              onKeepOriginal={handleKeepOriginal}
              onTryAnotherRefinement={handleTryAnotherRefinement}
            />
          </div>
        ) : (
          <MyReleasesView
            releases={savedReleases}
            activeReleaseId={activeSavedRelease?.id || null}
            onOpenRelease={handleOpenSavedRelease}
            onRequestRename={(release) => {
              setStorageError('');
              setRenameTarget(release);
            }}
            onRequestDelete={(release) => setDeleteTarget(release)}
            onGoToStudio={() => setActiveView('studio')}
          />
        )}
      </main>

      <footer className="border-t border-[#373631]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A5A198]">
          <span className="font-mono uppercase tracking-[0.16em] text-[11px]">
            ReleaseKit · Creative Studio Release Assistant
          </span>
          <span>Titles, liner notes &amp; tags grounded strictly in your brief.</span>
        </div>
      </footer>

      {saveDialogOpen && (
        <NameReleaseDialog
          title="Save Release"
          subtitle="Save the full release brief, titles, description, and hashtags locally in this browser."
          initialName={suggestReleaseName(
            form.topic || lastBrief.topic,
            form.mediaType || lastBrief.mediaType
          )}
          confirmLabel="Save"
          error={storageError}
          onConfirm={handleConfirmSaveNew}
          onCancel={() => {
            setSaveDialogOpen(false);
            setStorageError('');
          }}
        />
      )}

      {renameTarget && (
        <NameReleaseDialog
          title="Rename Release"
          subtitle="Update how this release appears in My Releases."
          initialName={renameTarget.name}
          confirmLabel="Save Name"
          error={storageError}
          onConfirm={handleConfirmRename}
          onCancel={() => {
            setRenameTarget(null);
            setStorageError('');
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          eyebrow="Confirm Deletion"
          title={`Delete "${deleteTarget.name}"?`}
          message="This will permanently remove this saved release from your browser archive."
          confirmLabel="Delete Release"
          cancelLabel="Cancel"
          destructive
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {pendingNavTarget && (
        <ConfirmDialog
          eyebrow="Unsaved Changes"
          title="Leave without saving changes?"
          message={`You have unsaved edits to "${activeSavedRelease?.name}". Leave the studio and discard them, or stay to click Save Changes?`}
          confirmLabel="Discard Changes"
          cancelLabel="Stay in Studio"
          destructive
          onConfirm={handleConfirmDiscardNavigation}
          onCancel={() => setPendingNavTarget(null)}
        />
      )}
    </div>
  );
}

export default App;
