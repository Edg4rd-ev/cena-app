import { useCallback, useEffect, useRef, useState } from 'react';

export type RecState = 'idle' | 'recording' | 'processing';

const MAX_MS = 60_000;

/** Grava do microfone e entrega o Blob em onDone ao parar. */
export function useRecorder(onDone: (audio: Blob) => Promise<void>, onError: (msg: string) => void) {
  const [state, setState] = useState<RecState>('idle');
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number>();

  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    if (rec.current?.state === 'recording') rec.current.stop();
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('Este navegador não grava áudio.');
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onError('Sem acesso ao microfone. Libere a permissão no navegador.');
      return;
    }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const audio = new Blob(chunks, { type: r.mimeType || 'audio/webm' });
      if (!audio.size) return setState('idle');
      setState('processing');
      try {
        await onDone(audio);
      } catch (e) {
        onError((e as Error).message);
      } finally {
        setState('idle');
      }
    };
    rec.current = r;
    r.start();
    setState('recording');
    timer.current = window.setTimeout(stop, MAX_MS);
  }, [onDone, onError, stop]);

  useEffect(() => () => stop(), [stop]);

  return { state, start, stop };
}
