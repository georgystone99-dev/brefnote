import type { TranscriptionResponse } from '../api';
import { formatTime } from '../utils';

interface TranscriptionViewProps {
  transcription: TranscriptionResponse;
}

export default function TranscriptionView({ transcription }: TranscriptionViewProps) {
  const { language, language_probability, duration, transcript, segments } = transcription;
  const isFrench = language === 'fr';

  return (
    <section className="card">
      <h2 className="card-title">Transcription</h2>
      <div className="transcript-meta">
        <span className="badge">{isFrench ? 'Français' : 'English'}</span>
        {duration > 0 ? <span className="badge badge--neutral">Durée : {formatTime(duration)}</span> : null}
        {language_probability > 0 ? <span className="badge badge--neutral">Confiance : {Math.round(language_probability * 100)} %</span> : null}
      </div>
      <p className="transcript">{transcript}</p>
      {segments.length > 0 ? (
        <ul className="segment-list">
          {segments.map((segment, index) => (
            <li className="segment" key={index}>
              <span className="segment-time">{formatTime(segment.start)}</span>
              <span className="segment-text">{segment.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
