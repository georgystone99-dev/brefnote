export interface UploadResponse {
  id: number;
  filename: string;
  original_name: string;
  content_type: string;
  size: number;
  language?: string | null;
  created_at: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface TranscriptionResponse {
  id: number;
  filename: string;
  language: string;
  language_probability: number;
  duration: number;
  transcript: string;
  segments: TranscriptSegment[];
}

export interface ActionItem {
  task?: string;
  description?: string;
  owner?: string | null;
  deadline?: string | null;
}

export interface SummaryResponse {
  id: number;
  audio_id: number;
  filename: string;
  language: string;
  summary: string;
  key_points: string[];
  decisions: string[];
  action_items: ActionItem[];
}

export type SummaryLanguage = 'fr' | 'en';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = (await response.json().catch(() => null)) as
    | { detail?: string }
    | null;
  if (!response.ok) {
    throw new Error(data?.detail ?? `La requête a échoué (code ${response.status}).`);
  }
  return data as T;
}

export function listAudios(): Promise<UploadResponse[]> {
  return request<UploadResponse[]>(`${API_BASE_URL}/audios`);
}

export function uploadAudio(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  return request<UploadResponse>(`${API_BASE_URL}/audio/upload`, {
    method: 'POST',
    body: formData,
  });
}

export function transcribeAudio(
  audioId: number,
  language?: string,
): Promise<TranscriptionResponse> {
  const query = language ? `?language=${encodeURIComponent(language)}` : '';
  return request<TranscriptionResponse>(
    `${API_BASE_URL}/audio/${audioId}/transcribe${query}`,
    { method: 'POST' },
  );
}

export function generateSummary(
  audioId: number,
  transcript: string,
  language: SummaryLanguage,
): Promise<SummaryResponse> {
  return request<SummaryResponse>(
    `${API_BASE_URL}/audio/${audioId}/summary`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language }),
    },
  );
}

export async function exportPdf(
  audioId: number,
  transcript: string,
  language?: SummaryLanguage,
): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/audio/${audioId}/export-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript, language }),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { detail?: string } | null;
    throw new Error(data?.detail ?? `L'export PDF a échoué (code ${response.status}).`);
  }
  return response.blob();
}
