import type { Scene } from '../scene/axes';
import type { TastePayload } from './taste';

export interface Curated {
  title: string;
  description: string;
  tracks: { title: string; artist: string }[];
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Erro ${res.status}`);
  return data as T;
}

export const parseScene = (text: string) => post<{ scene: Scene; extras: string }>('/api/parse', { text });
export const curate = (scene: Scene, extras: string, taste: TastePayload | null) =>
  post<Curated>('/api/curate', { scene, extras, taste });

export async function transcribe(audio: Blob): Promise<string> {
  const res = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': audio.type || 'audio/webm' },
    body: audio,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Erro ${res.status}`);
  return (data as { text?: string }).text || '';
}
