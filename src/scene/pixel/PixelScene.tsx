import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Scene } from '../axes';
import { MOOD_GRADE, PixelFx, type Hotspots } from './fx';

// Cena em pixel art: a base (lugar + hora) é uma imagem de public/art/, gerada por `npm run art`;
// o resto (céu, ar, humor, luzes) é desenhado em código por cima, na mesma grade de pixels.

export interface ArtManifest {
  size: [number, number];
  complete: boolean;
  images: Record<string, string>;
  hotspots: Record<string, Hotspots>;
}

let manifest: Promise<ArtManifest | null> | null = null;
export function loadArtManifest(): Promise<ArtManifest | null> {
  manifest ??= fetch('/art/manifest.json')
    .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null))
    .catch(() => null);
  return manifest;
}

/** ?arte=pixel liga a pixel art mesmo incompleta (para conferir as imagens); ?arte=vetor desliga. */
export function pixelArtWanted(m: ArtManifest | null): boolean {
  try {
    const q = new URLSearchParams(location.search).get('arte');
    if (q) sessionStorage.setItem('cena.arte', q);
    const pref = sessionStorage.getItem('cena.arte');
    if (pref === 'vetor') return false;
    return Boolean(m && Object.keys(m.images).length && (m.complete || pref === 'pixel'));
  } catch {
    return Boolean(m?.complete);
  }
}

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function baseKey(scene: Scene): string | null {
  return scene.lugar ? `${scene.lugar}-${scene.hora || 'tarde'}` : null;
}

export function PixelScene({ scene, art, label }: { scene: Scene; art: ArtManifest; label?: string }) {
  const [w, h] = art.size;
  const key = baseKey(scene);
  const src = key ? art.images[key] : undefined;
  const fxRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<PixelFx | null>(null);

  // troca de base com fade: a anterior fica por baixo até a nova aparecer
  const [layers, setLayers] = useState<{ cur?: string; prev?: string }>({ cur: src });
  useEffect(() => {
    setLayers((l) => (l.cur === src ? l : { cur: src, prev: l.cur }));
  }, [src]);

  useEffect(() => {
    if (!fxRef.current || !glowRef.current) return;
    engine.current ??= new PixelFx(fxRef.current, glowRef.current);
    engine.current.set(scene, (key && art.hotspots[key]) || {}, !src);
    if (reduceMotion()) engine.current.frame(performance.now());
  }, [scene.hora, scene.ceu, scene.ar, scene.lugar, scene.humor, src]);

  useEffect(() => {
    if (reduceMotion()) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || t - last < 80) return; // ~12 quadros por segundo, ritmo de pixel art
      last = t;
      engine.current?.frame(t);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const mood = MOOD_GRADE[scene.humor || ''];
  return (
    <div className="pixel-scene" role="img" aria-label={label || 'Cena'} style={{ '--sat': mood?.saturate ?? 1 } as CSSProperties}>
      {layers.prev && <img key={layers.prev} className="px-base" src={layers.prev} alt="" />}
      {layers.cur && <img key={layers.cur} className="px-base px-in" src={layers.cur} alt="" onAnimationEnd={() => setLayers((l) => ({ cur: l.cur }))} />}
      <div className="px-grade" style={{ background: mood?.color ?? 'transparent', opacity: mood?.opacity ?? 0 }} />
      <canvas ref={fxRef} className="px-fx" width={w} height={h} />
      <canvas ref={glowRef} className="px-glow" width={w} height={h} />
    </div>
  );
}
