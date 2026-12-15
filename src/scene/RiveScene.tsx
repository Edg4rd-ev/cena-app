import { useEffect, useState } from 'react';
import { useRive, Layout, Fit, Alignment, RuntimeLoader } from '@rive-app/react-canvas';
import riveWasm from '@rive-app/canvas/rive.wasm?url';
import { AXES, type Scene } from './axes';
import { SceneArt } from './SceneArt';

// A cena animada em Rive (public/cena.riv, gerado por rive/build.mjs a partir do SceneArt).
// Enquanto o arquivo carrega, se ele não existir ou se der erro, aparece o SceneArt em SVG,
// que é o mesmo desenho. O Rive entra por cima com um fade quando fica pronto.

const SRC = '/cena.riv';

// wasm servido pelo próprio app (o padrão do runtime é buscar num CDN; o PWA tem que funcionar offline)
RuntimeLoader.setWasmUrl(riveWasm);

// confere uma vez se o .riv existe (o dev server devolve o index.html para caminhos que não existem)
let available: Promise<boolean> | null = null;
function riveAvailable(): Promise<boolean> {
  available ??= fetch(SRC, { method: 'HEAD' })
    .then((r) => r.ok && !(r.headers.get('content-type') || '').includes('text/html'))
    .catch(() => false);
  return available;
}

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Índice que o View Model "Cena" espera: 0 = sem resposta, depois a ordem de axes.ts. */
function indexOf(scene: Scene, key: (typeof AXES)[number]['key']): number {
  const axis = AXES.find((a) => a.key === key)!;
  return axis.pool.findIndex((o) => o.id === scene[key]) + 1;
}

function RiveCanvas({ scene, onReady, onFail }: { scene: Scene; onReady: () => void; onFail: () => void }) {
  const { rive, RiveComponent } = useRive({
    src: SRC,
    stateMachine: 'Cena',
    autoplay: !reduceMotion(),
    autoBind: true,
    layout: new Layout({ fit: Fit.Cover, alignment: Alignment.Center }),
    onLoadError: onFail,
  });

  useEffect(() => {
    const vm = rive?.viewModelInstance;
    if (!vm) return;
    for (const a of AXES) {
      const prop = vm.number(a.key);
      if (prop) prop.value = indexOf(scene, a.key);
    }
    if (reduceMotion()) rive.drawFrame?.();
  }, [rive, scene.hora, scene.ceu, scene.ar, scene.lugar, scene.humor]);

  // O arquivo do plano gratuito do Rive abre com a vinheta do Rive; ela aparece normalmente.
  useEffect(() => {
    if (!rive) return;
    if (rive.viewModelInstance) onReady();
    else onFail(); // arquivo sem o View Model esperado
  }, [rive]);

  return <RiveComponent className="rive-canvas" aria-hidden="true" />;
}

export function RiveScene({ scene, label }: { scene: Scene; label?: string }) {
  const [state, setState] = useState<'checking' | 'loading' | 'ready' | 'off'>('checking');

  useEffect(() => {
    let alive = true;
    riveAvailable().then((ok) => alive && setState((s) => (s === 'checking' ? (ok ? 'loading' : 'off') : s)));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className={`rive-scene${state === 'ready' ? ' ready' : ''}`}>
      <SceneArt scene={scene} label={label} />
      {(state === 'loading' || state === 'ready') && (
        <RiveCanvas scene={scene} onReady={() => setState('ready')} onFail={() => setState('off')} />
      )}
    </div>
  );
}
