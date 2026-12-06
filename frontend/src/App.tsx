import { useState } from 'react';
import type { UploadResponse, TranscriptionResponse, SummaryResponse, SummaryLanguage } from './api';
import { exportPdf, generateSummary, transcribeAudio, uploadAudio } from './api';
import UploadZone from './components/UploadZone';
import TranscriptionView from './components/TranscriptionView';
import SummaryView from './components/SummaryView';
import { formatFileSize } from './utils';

export default function App() {
  const [audio, setAudio] = useState<UploadResponse | null>(null);
  const [transcription, setTranscription] = useState<TranscriptionResponse | null>(null);
  const [summaries, setSummaries] = useState<Record<string, SummaryResponse>>({});
  const [language, setLanguage] = useState<SummaryLanguage>('fr');
  const [isUploading, setIsUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelected(file: File) {
    setError(null);
    setIsUploading(true);
    try {
      const result = await uploadAudio(file);
      setAudio(result);
      setTranscription(null);
      setSummaries({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'L\'upload du fichier audio a échoué.');
    } finally {
      setIsUploading(false);
    }
  }

  async function handleTranscribe() {
    if (!audio) {
      return;
    }
    setIsTranscribing(true);
    setError(null);
    try {
      const result = await transcribeAudio(audio.id);
      setTranscription(result);
      setSummaries({});
      setLanguage(result.language === 'fr' ? 'fr' : 'en');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La transcription a échoué.');
    } finally {
      setIsTranscribing(false);
    }
  }

  function handleLanguageChange(next: SummaryLanguage) {
    setLanguage(next);
  }

  async function handleGenerateSummary() {
    if (!audio || !transcription) {
      return;
    }
    setIsGenerating(true);
    setError(null);
    try {
      const result = await generateSummary(audio.id, transcription.transcript, language);
      setSummaries((prev) => ({ ...prev, [result.language]: result }));
      setLanguage(result.language === 'fr' ? 'fr' : 'en');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La génération du résumé a échoué.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleExportPdf() {
    if (!audio || !transcription) {
      return;
    }
    setIsExporting(true);
    setError(null);
    try {
      const blob = await exportPdf(audio.id, transcription.transcript, language);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `compte-rendu_${audio.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'L\'export PDF a échoué.');
    } finally {
      setIsExporting(false);
    }
  }

  const summary = summaries[language] ?? null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Brefnote</h1>
        <p>Transcription et résumés bilingues de vos réunions</p>
      </header>
      <main className="app-main">
        {error ? <div className="error-banner" role="alert">{error}</div> : null}
        <section className="card">
          <h2 className="card-title">1. Importer un audio</h2>
          <UploadZone onFileSelected={handleFileSelected} isUploading={isUploading} />
          {audio && !transcription ? (
            <div className="audio-file">
              <div className="audio-file__info">
                <span className="audio-file__name">{audio.original_name}</span>
                <span className="audio-file__meta">
                  {formatFileSize(audio.size)} · {new Date(audio.created_at).toLocaleString('fr-FR')}
                </span>
              </div>
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleTranscribe}
                disabled={isTranscribing}
              >
                {isTranscribing ? 'Transcription en cours…' : 'Transcrire'}
              </button>
            </div>
          ) : null}
        </section>
        {transcription ? (
          <>
            <TranscriptionView transcription={transcription} />
            <SummaryView
              language={language}
              onLanguageChange={handleLanguageChange}
              summary={summary}
              isGenerating={isGenerating}
              onGenerate={handleGenerateSummary}
              onExport={handleExportPdf}
              isExporting={isExporting}
            />
          </>
        ) : null}
      </main>
      <footer className="app-footer">
        Brefnote — transcription et résumés intelligents de vos réunions.
      </footer>
    </div>
  );
}
