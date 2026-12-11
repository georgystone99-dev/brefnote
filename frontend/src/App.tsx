import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import type { SummaryResponse, SummaryLanguage, UploadResponse } from './api';
import { exportPdf, generateSummary, listAudios, transcribeAudio, uploadAudio } from './api';
import { formatFileSize, formatTime } from './utils';
import './App.css';

type View = 'dashboard' | 'meetings' | 'settings';
type Modal = 'terms' | 'privacy' | null;

const I18N = {
  fr: {
    dashboard: 'Tableau de bord',
    meetings: 'Mes réunions',
    settings: 'Paramètres',
    heroTitle: 'BrefNote',
    heroSubtitle: "Transformez vos réunions en comptes-rendus clairs, en un instant.",
    badge1: 'Résumé IA instantané',
    badge2: 'Décisions & tâches',
    badge3: 'Partage facile',
    recordTitle: 'Enregistrer une réunion',
    recordDesc: "Capturez l'audio directement depuis votre micro.",
    recordStart: "Démarrer l'enregistrement",
    recordStop: "Arrêter",
    recordHint: "Le navigateur vous demandera l'accès au micro.",
    recording: 'Enregistrement en cours…',
    uploadTitle: 'Importer un fichier',
    uploadDesc: 'Déposez un fichier audio ou vidéo pour le transcrire.',
    uploadBtn: 'Choisir un fichier',
    uploadDrop: 'ou glissez-déposez ici',
    uploadFormats: 'MP3, WAV, MP4, M4A, OGG, WEBM',
    recent: 'Mes réunions récentes',
    recentEmpty: 'Aucune réunion pour le moment. Enregistrez ou importez un audio pour commencer.',
    viewSummary: 'Voir le résumé',
    preview: 'Aperçu du résumé express',
    previewEmpty: "Sélectionnez une réunion puis cliquez sur « Voir le résumé » pour générer un aperçu.",
    keyPoints: 'Points clés',
    decisions: 'Décisions importantes',
    actions: 'Tâches à suivre',
    exportPdf: 'Exporter en PDF',
    exporting: 'Export en cours…',
    generating: 'Génération du résumé…',
    transcribing: 'Transcription en cours…',
    uploading: 'Envoi en cours…',
    footer: '© 2026 BrefNote. Tous droits réservés.',
    terms: "Conditions d'utilisation",
    privacy: 'Politique de confidentialité',
    close: 'Fermer',
    settingsTitle: 'Paramètres',
    settingsDesc: "BrefNote fonctionne avec l'API locale configurée. Les transcriptions et résumés sont générés via les services connectés au backend.",
    settingsLang: "Langue de l'interface",
    settingsApi: 'Connexion API',
    settingsApiOk: 'Proxy /api configuré (Vite).',
    meetingsTitle: 'Toutes mes réunions',
    meetingsDesc: 'Retrouvez ici vos enregistrements stockés dans la base locale.',
    statusReady: 'Prêt',
    statusUploading: 'Envoi…',
    statusTranscribing: 'Transcription…',
    statusDone: 'Résumé prêt',
    statusError: 'Erreur',
    noTranscript: 'Aucune transcription disponible.',
    summaryFor: 'Résumé pour',
    micError: "Impossible d'accéder au micro. Vérifiez les permissions du navigateur.",
    untitled: 'Réunion',
    size: 'Taille',
    date: 'Date',
  },
  en: {
    dashboard: 'Dashboard',
    meetings: 'My meetings',
    settings: 'Settings',
    heroTitle: 'BrefNote',
    heroSubtitle: 'Turn your meetings into clear, actionable summaries in seconds.',
    badge1: 'Instant AI summary',
    badge2: 'Decisions & tasks',
    badge3: 'Easy sharing',
    recordTitle: 'Record a meeting',
    recordDesc: 'Capture audio directly from your microphone.',
    recordStart: 'Start recording',
    recordStop: 'Stop',
    recordHint: 'Your browser will ask for microphone access.',
    recording: 'Recording in progress…',
    uploadTitle: 'Import a file',
    uploadDesc: 'Drop an audio or video file to transcribe it.',
    uploadBtn: 'Choose a file',
    uploadDrop: 'or drag and drop here',
    uploadFormats: 'MP3, WAV, MP4, M4A, OGG, WEBM',
    recent: 'Recent meetings',
    recentEmpty: 'No meetings yet. Record or import an audio file to get started.',
    viewSummary: 'View summary',
    preview: 'Quick summary preview',
    previewEmpty: 'Select a meeting and click "View summary" to generate a preview.',
    keyPoints: 'Key points',
    decisions: 'Key decisions',
    actions: 'Action items',
    exportPdf: 'Export as PDF',
    exporting: 'Exporting…',
    generating: 'Generating summary…',
    transcribing: 'Transcribing…',
    uploading: 'Uploading…',
    footer: '© 2026 BrefNote. All rights reserved.',
    terms: 'Terms of use',
    privacy: 'Privacy policy',
    close: 'Close',
    settingsTitle: 'Settings',
    settingsDesc: 'BrefNote works with the configured local API. Transcriptions and summaries are generated via the services connected to the backend.',
    settingsLang: 'Interface language',
    settingsApi: 'API connection',
    settingsApiOk: '/api proxy configured (Vite).',
    meetingsTitle: 'All my meetings',
    meetingsDesc: 'Find your recordings stored in the local database.',
    statusReady: 'Ready',
    statusUploading: 'Uploading…',
    statusTranscribing: 'Transcribing…',
    statusDone: 'Summary ready',
    statusError: 'Error',
    noTranscript: 'No transcript available.',
    summaryFor: 'Summary for',
    micError: 'Unable to access the microphone. Check your browser permissions.',
    untitled: 'Meeting',
    size: 'Size',
    date: 'Date',
  },
} as const;

const TERMS = {
  fr: `Conditions d'utilisation

BrefNote est un outil d'aide à la prise de notes de réunion. En utilisant cette application, vous acceptez les règles suivantes :

• Vous êtes responsable du contenu audio que vous importez ou enregistrez.
• Vous devez disposer des autorisations nécessaires avant d'enregistrer une réunion.
• Les transcriptions et résumés générés par IA sont fournis à titre indicatif et peuvent contenir des erreurs ; veuillez les relire avant tout usage officiel.
• Le service est fourni "tel quel", sans garantie de disponibilité ou d'exactitude.
• Vous vous engagez à ne pas utiliser BrefNote pour traiter des contenus illégaux ou portant atteinte aux droits d'autrui.

Pour toute question, contactez l'administrateur de votre instance.`,
  en: `Terms of Use

BrefNote is a meeting note-taking assistant. By using this application, you agree to the following:

• You are responsible for the audio content you import or record.
• You must have the necessary permissions before recording a meeting.
• AI-generated transcripts and summaries are provided for convenience and may contain errors; please review them before any official use.
• The service is provided "as is", without warranty of availability or accuracy.
• You agree not to use BrefNote to process illegal content or content that infringes others' rights.

For any questions, contact your instance administrator.`,
};

const PRIVACY = {
  fr: `Politique de confidentialité

BrefNote respecte la confidentialité de vos données :

• Fichiers audio : les fichiers que vous importez ou enregistrez sont stockés localement sur l'instance BrefNote que vous utilisez.
• Transcription & résumé : le texte audio peut être envoyé aux services configurés (transcription/résumé) pour produire le compte-rendu.
• Données stockées : métadonnées des fichiers (nom, taille, date, langue détectée) dans une base locale SQLite.
• Aucun suivi publicitaire : BrefNote n'intègre pas de traceur publicitaire.
• Contrôle : vous pouvez demander la suppression de vos fichiers à l'administrateur de l'instance.

Cette politique peut être adaptée par l'administrateur de votre déploiement.`,
  en: `Privacy Policy

BrefNote respects your data privacy:

• Audio files: files you import or record are stored locally on the BrefNote instance you use.
• Transcription & summary: audio/text may be sent to configured services (transcription/summary) to generate the report.
• Stored data: file metadata (name, size, date, detected language) in a local SQLite database.
• No ad tracking: BrefNote does not include advertising trackers.
• Control: you can request deletion of your files from your instance administrator.

This policy may be adapted by your deployment administrator.`,
};

function formatDate(iso: string, lang: SummaryLanguage) {
  const d = new Date(iso);
  return d.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function Mascot() {
  return (
    <svg className="mascot" viewBox="0 0 220 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bodyG" x1="60" y1="70" x2="170" y2="200" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7DD3FC" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id="screenG" x1="80" y1="85" x2="150" y2="135" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1E293B" />
          <stop offset="1" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="glow" x1="110" y1="60" x2="110" y2="210" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A5F3FC" stopOpacity="0.9" />
          <stop offset="1" stopColor="#818CF8" stopOpacity="0.2" />
        </linearGradient>
        <filter id="shadow" x="20" y="20" width="180" height="210" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="10" stdDeviation="6" floodColor="#6366F1" floodOpacity="0.25" />
        </filter>
      </defs>
      <g filter="url(#shadow)">
        <ellipse cx="110" cy="215" rx="52" ry="10" fill="#6366F1" fillOpacity="0.18" />
        <line x1="110" y1="38" x2="110" y2="60" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="110" cy="32" r="7" fill="#A78BFA" />
        <circle cx="110" cy="32" r="4" fill="#EDE9FE" />
        <rect x="55" y="60" width="110" height="85" rx="28" fill="url(#bodyG)" />
        <rect x="62" y="67" width="96" height="71" rx="22" fill="white" fillOpacity="0.18" />
        <rect x="72" y="78" width="76" height="50" rx="14" fill="url(#screenG)" />
        <circle cx="95" cy="100" r="6" fill="#7DD3FC" />
        <circle cx="125" cy="100" r="6" fill="#7DD3FC" />
        <circle cx="97" cy="98" r="2" fill="white" />
        <circle cx="127" cy="98" r="2" fill="white" />
        <path d="M98 114 Q110 122 122 114" stroke="#7DD3FC" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="48" y="150" width="124" height="55" rx="24" fill="url(#bodyG)" />
        <rect x="56" y="156" width="108" height="43" rx="18" fill="white" fillOpacity="0.15" />
        <circle cx="110" cy="177" r="10" fill="white" fillOpacity="0.25" />
        <path d="M106 177 L109 180 L115 173" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="28" y="152" width="20" height="40" rx="10" fill="#818CF8" />
        <rect x="172" y="152" width="20" height="40" rx="10" fill="#818CF8" />
        <circle cx="38" cy="196" r="8" fill="#A5B4FC" />
        <circle cx="182" cy="196" r="8" fill="#A5B4FC" />
        <rect x="85" y="205" width="18" height="16" rx="6" fill="#818CF8" />
        <rect x="117" y="205" width="18" height="16" rx="6" fill="#818CF8" />
        <rect x="78" y="218" width="32" height="10" rx="5" fill="#6366F1" />
        <rect x="110" y="218" width="32" height="10" rx="5" fill="#6366F1" />
      </g>
    </svg>
  );
}

export default function App() {
  const [lang, setLang] = useState<SummaryLanguage>('fr');
  const [view, setView] = useState<View>('dashboard');
  const [modal, setModal] = useState<Modal>(null);
  const [audios, setAudios] = useState<UploadResponse[]>([]);
  const [selected, setSelected] = useState<UploadResponse | null>(null);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'transcribing' | 'generating' | 'exporting'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [dragging, setDragging] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = I18N[lang];

  async function refreshAudios() {
    try {
      const items = await listAudios();
      setAudios(items);
    } catch {
      // keep silent on initial load failure
    }
  }

  useEffect(() => { void refreshAudios(); }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      const mr = mediaRecorderRef.current;
      if (mr && mr.state !== 'inactive') mr.stop();
    };
  }, []);

  const statusLabel = useMemo(() => {
    if (status === 'uploading') return t.statusUploading;
    if (status === 'transcribing') return t.statusTranscribing;
    if (status === 'generating') return t.generating;
    if (status === 'exporting') return t.exporting;
    if (error) return t.statusError;
    if (summary) return t.statusDone;
    return t.statusReady;
  }, [status, error, summary, t]);

  async function processAudio(file: File, targetLang: SummaryLanguage) {
    setError(null);
    setSummary(null);
    setStatus('uploading');
    try {
      const up = await uploadAudio(file);
      setSelected(up);
      setAudios((prev) => [up, ...prev.filter((a) => a.id !== up.id)]);
      setStatus('transcribing');
      const tr = await transcribeAudio(up.id, targetLang);
      const detected = (tr.language === 'fr' ? 'fr' : 'en') as SummaryLanguage;
      setSelected((s) => (s && s.id === up.id ? { ...s, language: detected } : s));
      setAudios((prev) => prev.map((a) => (a.id === up.id ? { ...a, language: detected } : a)));
      setStatus('generating');
      const sum = await generateSummary(up.id, tr.transcript, targetLang);
      setSummary(sum);
      setStatus('idle');
      void refreshAudios();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
      setStatus('idle');
    }
  }

  async function handleFile(file: File) {
    await processAudio(file, lang);
  }

  async function handleViewSummary(audio: UploadResponse) {
    setSelected(audio);
    setError(null);
    setSummary(null);
    setStatus('transcribing');
    try {
      const tr = await transcribeAudio(audio.id, lang);
      const detected = (tr.language === 'fr' ? 'fr' : 'en') as SummaryLanguage;
      setSelected((s) => (s && s.id === audio.id ? { ...s, language: detected } : s));
      setStatus('generating');
      const sum = await generateSummary(audio.id, tr.transcript, lang);
      setSummary(sum);
      setStatus('idle');
      void refreshAudios();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
      setStatus('idle');
    }
  }

  async function handleExport() {
    if (!selected) return;
    setError(null);
    setStatus('exporting');
    try {
      // ensure we have a transcript by reusing the summary flow: fetch via transcribe then export
      const tr = await transcribeAudio(selected.id, lang);
      const blob = await exportPdf(selected.id, tr.transcript, lang);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `brefnote_${selected.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatus('idle');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
      setStatus('idle');
    }
  }

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data); };
      mr.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const ext = (mr.mimeType || '').includes('mp4') ? 'm4a' : 'webm';
        const file = new File([blob], `recording-${Date.now()}.${ext}`, { type: blob.type || 'audio/webm' });
        setIsRecording(false);
        setRecordSeconds(0);
        void processAudio(file, lang);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      setError(t.micError);
    }
  }

  function stopRecording() {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') mr.stop();
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void handleFile(f);
  }

  const navItems: { id: View; label: string; icon: ReactElement }[] = [
    { id: 'dashboard', label: t.dashboard, icon: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg> },
    { id: 'meetings', label: t.meetings, icon: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round"/></svg> },
    { id: 'settings', label: t.settings, icon: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2.1-1.6-1.5-2.6-2.4 1a7 7 0 0 0-1.7-1l-.3-2.6h-3l-.3 2.6a7 7 0 0 0-1.7 1l-2.4-1-1.5 2.6L5.1 11a7 7 0 0 0 0 2l-2.1 1.6 1.5 2.6 2.4-1a7 7 0 0 0 1.7 1l.3 2.6h3l.3-2.6a7 7 0 0 0 1.7-1l2.4 1 1.5-2.6L18.9 13a7 7 0 0 0 .1-1Z"/></svg> },
  ];

  const recent = audios.slice(0, 6);
  const busy = status !== 'idle';

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand__logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none"><path d="M12 3v10" stroke="white" strokeWidth="2" strokeLinecap="round"/><path d="M8 9a4 4 0 1 0 8 0" stroke="white" strokeWidth="2" strokeLinecap="round"/><path d="M7 19h10" stroke="rgba(255,255,255,.7)" strokeWidth="2" strokeLinecap="round"/></svg>
          </div>
          <span className="brand__name">BrefNote</span>
        </div>
        <nav className="nav">
          {navItems.map((item) => (
            <button key={item.id} className={`nav__item ${view === item.id ? 'nav__item--active' : ''}`} onClick={() => setView(item.id)}>
              <span className="nav__icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar__foot">
          <div className="sidebar__pill"><span className="dot" /> {statusLabel}</div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar__left">
            <span className="topbar__page">{navItems.find((n) => n.id === view)?.label}</span>
          </div>
          <div className="topbar__right">
            <div className="lang-switch" aria-label="Language">
              <button className={`lang-switch__btn ${lang === 'fr' ? 'lang-switch__btn--active' : ''}`} onClick={() => setLang('fr')}>FR</button>
              <button className={`lang-switch__btn ${lang === 'en' ? 'lang-switch__btn--active' : ''}`} onClick={() => setLang('en')}>EN</button>
            </div>
          </div>
        </header>

        <div className="content">
          {error ? <div className="banner banner--error" role="alert">{error}</div> : null}

          {view === 'settings' ? (
            <section className="panel">
              <h2 className="panel__title">{t.settingsTitle}</h2>
              <p className="panel__muted">{t.settingsDesc}</p>
              <div className="settings-grid">
                <div className="setting-card">
                  <div className="setting-card__label">{t.settingsLang}</div>
                  <div className="lang-switch lang-switch--inline">
                    <button className={`lang-switch__btn ${lang === 'fr' ? 'lang-switch__btn--active' : ''}`} onClick={() => setLang('fr')}>Français</button>
                    <button className={`lang-switch__btn ${lang === 'en' ? 'lang-switch__btn--active' : ''}`} onClick={() => setLang('en')}>English</button>
                  </div>
                </div>
                <div className="setting-card">
                  <div className="setting-card__label">{t.settingsApi}</div>
                  <div className="setting-card__value"><span className="dot dot--ok" />{t.settingsApiOk}</div>
                </div>
              </div>
            </section>
          ) : (
            <>
              {view === 'dashboard' && (
                <section className="hero">
                  <div className="hero__text">
                    <p className="hero__eyebrow">BrefNote</p>
                    <h1 className="hero__title">{t.heroTitle}</h1>
                    <p className="hero__subtitle">{t.heroSubtitle}</p>
                    <div className="hero__badges">
                      <span className="pill pill--green"><CheckIcon />{t.badge1}</span>
                      <span className="pill pill--green"><CheckIcon />{t.badge2}</span>
                      <span className="pill pill--green"><CheckIcon />{t.badge3}</span>
                    </div>
                  </div>
                  <div className="hero__art">
                    <Mascot />
                  </div>
                </section>
              )}

              {view === 'meetings' && (
                <section className="panel panel--header">
                  <div>
                    <h2 className="panel__title">{t.meetingsTitle}</h2>
                    <p className="panel__muted">{t.meetingsDesc}</p>
                  </div>
                </section>
              )}

              {view === 'dashboard' && (
                <section className="actions">
                  <div className="action-card action-card--violet">
                    <div className="action-card__icon">
                      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M19 11v1a7 7 0 0 1-14 0v-1" strokeLinecap="round"/><path d="M12 19v3" strokeLinecap="round"/></svg>
                    </div>
                    <h3 className="action-card__title">{t.recordTitle}</h3>
                    <p className="action-card__desc">{t.recordDesc}</p>
                    <div className="action-card__spacer" />
                    {isRecording ? (
                      <div className="recording">
                        <span className="recording__dot" />
                        <span className="recording__label">{t.recording}</span>
                        <span className="recording__time">{formatTime(recordSeconds)}</span>
                      </div>
                    ) : null}
                    {!isRecording ? (
                      <button className="btn btn--white" onClick={() => void startRecording()} disabled={busy}>
                        <MicIcon /> {t.recordStart}
                      </button>
                    ) : (
                      <button className="btn btn--white btn--stop" onClick={stopRecording}>
                        <StopIcon /> {t.recordStop}
                      </button>
                    )}
                    <p className="action-card__hint">{t.recordHint}</p>
                  </div>

                  <div className={`action-card action-card--blue ${dragging ? 'action-card--drag' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}>
                    <div className="action-card__icon action-card__icon--blue">
                      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0 4 4m-4-4-4 4" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 20h16" strokeLinecap="round"/></svg>
                    </div>
                    <h3 className="action-card__title action-card__title--dark">{t.uploadTitle}</h3>
                    <p className="action-card__desc action-card__desc--dark">{t.uploadDesc}</p>
                    <div className="action-card__spacer" />
                    <input ref={fileInputRef} type="file" accept="audio/*,video/mp4,video/webm,.mp3,.wav,.mp4,.m4a,.ogg,.webm" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ''; }} />
                    <button className="btn btn--primary" onClick={() => fileInputRef.current?.click()} disabled={busy}>
                      {status === 'uploading' ? t.uploading : t.uploadBtn}
                    </button>
                    <p className="action-card__hint action-card__hint--dark">{t.uploadDrop}</p>
                    <p className="action-card__formats">{t.uploadFormats}</p>
                  </div>
                </section>
              )}

              <section className="bottom-grid">
                <div className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">{view === 'meetings' ? t.meetingsTitle : t.recent}</h2>
                    <span className="panel__count">{audios.length}</span>
                  </div>
                  {(view === 'meetings' ? audios : recent).length === 0 ? (
                    <p className="empty">{t.recentEmpty}</p>
                  ) : (
                    <ul className="meeting-list">
                      {(view === 'meetings' ? audios : recent).map((a) => {
                        const badge = (a.language || '').toUpperCase();
                        const active = selected?.id === a.id;
                        return (
                          <li key={a.id} className={`meeting ${active ? 'meeting--active' : ''}`}>
                            <div className="meeting__icon" aria-hidden="true">
                              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M19 11v1a7 7 0 0 1-14 0v-1"/><path d="M12 19v2" strokeLinecap="round"/></svg>
                            </div>
                            <div className="meeting__body">
                              <div className="meeting__top">
                                <span className="meeting__name" title={a.original_name}>{a.original_name || t.untitled}</span>
                                {badge === 'FR' || badge === 'EN' ? <span className={`lang-badge ${badge === 'FR' ? 'lang-badge--fr' : 'lang-badge--en'}`}>{badge}</span> : null}
                              </div>
                              <div className="meeting__meta">
                                <span>{formatDate(a.created_at, lang)}</span>
                                <span className="sep">•</span>
                                <span>{formatFileSize(a.size)}</span>
                              </div>
                            </div>
                            <button className="btn btn--ghost" onClick={() => void handleViewSummary(a)} disabled={busy}>
                              {t.viewSummary}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="panel">
                  <div className="panel__head">
                    <h2 className="panel__title">{t.preview}</h2>
                    {selected ? <span className="panel__tag">{selected.original_name}</span> : null}
                  </div>
                  {status === 'transcribing' || status === 'generating' ? (
                    <div className="loading">
                      <span className="spinner" />
                      <span>{status === 'transcribing' ? t.transcribing : t.generating}</span>
                    </div>
                  ) : null}
                  {!summary && status !== 'transcribing' && status !== 'generating' ? (
                    <p className="empty">{t.previewEmpty}</p>
                  ) : null}
                  {summary ? (
                    <div className="summary">
                      <p className="summary__lead">{summary.summary}</p>
                      <div className="summary__block">
                        <h3 className="summary__h"><span className="summary__dot summary__dot--violet" />{t.keyPoints}</h3>
                        {summary.key_points.length ? (
                          <ul className="summary__list">{summary.key_points.map((p, i) => <li key={i}>{p}</li>)}</ul>
                        ) : <p className="summary__none">—</p>}
                      </div>
                      <div className="summary__block">
                        <h3 className="summary__h"><span className="summary__dot summary__dot--blue" />{t.decisions}</h3>
                        {summary.decisions.length ? (
                          <ul className="summary__list">{summary.decisions.map((p, i) => <li key={i}>{p}</li>)}</ul>
                        ) : <p className="summary__none">—</p>}
                      </div>
                      <div className="summary__block">
                        <h3 className="summary__h"><span className="summary__dot summary__dot--green" />{t.actions}</h3>
                        {summary.action_items.length ? (
                          <ul className="summary__list summary__list--tasks">
                            {summary.action_items.map((it, i) => {
                              const task = it.task || it.description || '';
                              const meta = [it.owner ? `Owner: ${it.owner}` : null, it.deadline ? `Deadline: ${it.deadline}` : null].filter(Boolean).join(' · ');
                              return <li key={i}><span className="task">{task}</span>{meta ? <span className="task__meta">{meta}</span> : null}</li>;
                            })}
                          </ul>
                        ) : <p className="summary__none">—</p>}
                      </div>
                      <button className="btn btn--primary btn--full" onClick={() => void handleExport()} disabled={busy}>
                        <PdfIcon /> {status === 'exporting' ? t.exporting : t.exportPdf}
                      </button>
                    </div>
                  ) : null}
                </div>
              </section>
            </>
          )}

          <footer className="footer">
            <span>{t.footer}</span>
            <div className="footer__links">
              <button className="footer__link" onClick={() => setModal('terms')}>{t.terms}</button>
              <span className="footer__sep">·</span>
              <button className="footer__link" onClick={() => setModal('privacy')}>{t.privacy}</button>
            </div>
          </footer>
        </div>
      </div>

      {modal ? (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={modal === 'terms' ? t.terms : t.privacy} onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__head">
              <h2 className="modal__title">{modal === 'terms' ? t.terms : t.privacy}</h2>
              <button className="modal__close" onClick={() => setModal(null)} aria-label={t.close}>×</button>
            </div>
            <div className="modal__body">
              {(modal === 'terms' ? TERMS[lang] : PRIVACY[lang]).split('\n').map((line, i) => {
                if (!line.trim()) return <div key={i} className="modal__spacer" />;
                if (line.startsWith('•')) return <p key={i} className="modal__li">{line}</p>;
                if (i === 0) return <p key={i} className="modal__lead">{line}</p>;
                return <p key={i} className="modal__p">{line}</p>;
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CheckIcon() {
  return <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2"/><path d="M5.2 8.2 7.1 10l3.8-4.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function MicIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M19 11v1a7 7 0 0 1-14 0v-1" strokeLinecap="round"/><path d="M12 19v3" strokeLinecap="round"/></svg>;
}
function StopIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>;
}
function PdfIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5Z"/><path d="M14 2v5h5"/><path d="M9 13h6M9 17h4" strokeLinecap="round"/></svg>;
}
