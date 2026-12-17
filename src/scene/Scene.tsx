import { useEffect, useState } from 'react';
import type { Scene as SceneT } from './axes';
import { RiveScene } from './RiveScene';
import { loadArtManifest, pixelArtWanted, PixelScene, type ArtManifest } from './pixel/PixelScene';

/**
 * A cena do app. Usa a pixel art (public/art/) quando as 16 bases estão prontas, ou com ?arte=pixel
 * para conferir um conjunto incompleto; senão, a arte vetorial (Rive com SVG por baixo).
 */
export function Scene({ scene, label }: { scene: SceneT; label?: string }) {
  const [art, setArt] = useState<ArtManifest | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    loadArtManifest().then((m) => alive && setArt(pixelArtWanted(m) ? m : null));
    return () => {
      alive = false;
    };
  }, []);

  if (art === undefined) return <div className="pixel-scene" aria-hidden="true" />;
  if (art) return <PixelScene scene={scene} art={art} label={label} />;
  return <RiveScene scene={scene} label={label} />;
}
