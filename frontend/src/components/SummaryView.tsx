import type { SummaryResponse, SummaryLanguage } from '../api';

interface SummaryViewProps {
  language: SummaryLanguage;
  onLanguageChange: (language: SummaryLanguage) => void;
  summary: SummaryResponse | null;
  isGenerating: boolean;
  onGenerate: () => void;
  onExport: () => void;
  isExporting: boolean;
}

const SECTION_LABELS: Record<SummaryLanguage, { keyPoints: string; decisions: string; actionItems: string }> = {
  fr: {
    keyPoints: 'Points clés',
    decisions: 'Décisions',
    actionItems: 'Action items',
  },
  en: {
    keyPoints: 'Key points',
    decisions: 'Decisions',
    actionItems: 'Action items',
  },
};

export default function SummaryView({
  language,
  onLanguageChange,
  summary,
  isGenerating,
  onGenerate,
  onExport,
  isExporting,
}: SummaryViewProps) {
  const isFrench = language === 'fr';
  const title = isFrench ? 'Résumé (Français)' : 'Summary (English)';
  const labels = SECTION_LABELS[language];

  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <div className="language-switch" role="tablist" aria-label="Langue du résumé">
        <button
          type="button"
          role="tab"
          aria-selected={language === 'fr'}
          className={language === 'fr' ? 'language-switch__button language-switch__button--active' : 'language-switch__button'}
          onClick={() => onLanguageChange('fr')}
        >
          Français
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={language === 'en'}
          className={language === 'en' ? 'language-switch__button language-switch__button--active' : 'language-switch__button'}
          onClick={() => onLanguageChange('en')}
        >
          English
        </button>
      </div>
      <button
        type="button"
        className="btn btn--primary"
        onClick={onGenerate}
        disabled={isGenerating}
      >
        {isGenerating ? 'Génération…' : summary ? 'Régénérer le résumé' : 'Générer le résumé'}
      </button>
      {isGenerating ? <p className="summary-status">Génération du résumé en cours…</p> : null}
      <button
        type="button"
        className="btn btn--secondary"
        onClick={onExport}
        disabled={isExporting}
      >
        {isExporting ? 'Export en cours…' : 'Exporter en PDF'}
      </button>
      {isExporting ? <p className="summary-status">Export du compte-rendu PDF en cours…</p> : null}
      {summary ? (
        <div className="summary-content">
          <p className="summary-text">{summary.summary}</p>
          {summary.key_points.length > 0 ? (
            <div className="summary-section">
              <h3>{labels.keyPoints}</h3>
              <ul>
                {summary.key_points.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {summary.decisions.length > 0 ? (
            <div className="summary-section">
              <h3>{labels.decisions}</h3>
              <ul>
                {summary.decisions.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {summary.action_items.length > 0 ? (
            <div className="summary-section">
              <h3>{labels.actionItems}</h3>
              <ul className="summary-action-list">
                {summary.action_items.map((item, index) => {
                  const task = item.task ?? item.description ?? '';
                  const metaParts: string[] = [];
                  if (item.owner) {
                    metaParts.push(`Owner : ${item.owner}`);
                  }
                  if (item.deadline) {
                    metaParts.push(`Deadline : ${item.deadline}`);
                  }
                  return (
                    <li key={index}>
                      <span className="summary-action-task">{task}</span>
                      {metaParts.length > 0 ? <span className="action-item__meta">{metaParts.join(' · ')}</span> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
