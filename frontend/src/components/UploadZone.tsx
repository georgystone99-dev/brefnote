import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  isUploading: boolean;
}

function isAudioFile(file: File): boolean {
  return file.type.startsWith('audio/') || /\.(mp3|wav|mp4|m4a|mov|ogg|webm|flac)$/i.test(file.name);
}

export default function UploadZone({ onFileSelected, isUploading }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file && isAudioFile(file)) {
      onFileSelected(file);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file && isAudioFile(file)) {
      onFileSelected(file);
    }
    event.target.value = '';
  }

  return (
    <div
      className={isDragging ? 'upload-zone upload-zone--dragging' : 'upload-zone'}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          inputRef.current?.click();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label="Zone d'import audio"
    >
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.mp4,.m4a,.mov,.ogg,.webm,.flac"
        className="upload-zone__input"
        onChange={handleChange}
      />
      <svg
        className="upload-zone__icon"
        viewBox="0 0 24 24"
        width="44"
        height="44"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" x2="12" y1="19" y2="23" />
      </svg>
      <p className="upload-zone__title">Glissez votre fichier audio ici</p>
      <p className="upload-zone__subtitle">ou cliquez pour parcourir vos fichiers</p>
      <p className="upload-zone__formats">MP3, WAV, MP4, M4A, MOV, OGG, WEBM, FLAC</p>
      {isUploading ? <p className="upload-zone__status">Upload en cours…</p> : null}
    </div>
  );
}
