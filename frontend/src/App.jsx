import { useEffect, useState } from 'react';
import BriefForm from './components/BriefForm';
import ReleaseDossier from './components/ReleaseDossier';
import StudioHeader from './components/StudioHeader';
import { MAX_TOPIC_LENGTH } from './constants/releaseOptions';
import { checkBackendHealth, generateReleaseKit } from './services/api';

const INITIAL_FORM = {
  mediaType: 'song',
  topic: '',
  mood: 'Nostalgic',
  language: 'English',
  style: 'creative',
};

function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [lastBrief, setLastBrief] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const [backendOnline, setBackendOnline] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    checkBackendHealth(controller.signal).then((online) => {
      if (!controller.signal.aborted) {
        setBackendOnline(online);
      }
    });
    return () => controller.abort();
  }, []);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError('');
  };

  const handleApplySample = (sample) => {
    setForm({
      mediaType: sample.mediaType,
      topic: sample.topic,
      mood: sample.mood,
      language: sample.language,
      style: sample.style,
    });
    setValidationError('');
    setApiError('');
  };

  const submitGeneration = async () => {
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
      language: form.language,
      style: form.style,
    };

    setValidationError('');
    setApiError('');
    setLastBrief(payload);
    setLoading(true);

    try {
      const data = await generateReleaseKit(payload);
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

  return (
    <div className="min-h-screen flex flex-col bg-[#141414] text-[#F2EFE8]">
      <StudioHeader backendOnline={backendOnline} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 sm:px-10 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,430px)_1fr] gap-8 lg:gap-10 items-start">
          <div className="lg:sticky lg:top-8">
            <BriefForm
              form={form}
              onChange={handleFieldChange}
              onApplySample={handleApplySample}
              onSubmit={handleSubmit}
              loading={loading}
              validationError={validationError}
            />
          </div>

          <ReleaseDossier
            result={result}
            lastBrief={lastBrief}
            loading={loading}
            error={apiError}
            onRetry={submitGeneration}
          />
        </div>
      </main>

      <footer className="border-t border-[#373631]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A5A198]">
          <span className="font-mono uppercase tracking-[0.16em] text-[11px]">
            ReleaseKit · Creative Studio Release Assistant
          </span>
          <span>Titles, liner notes &amp; tags grounded strictly in your brief.</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
