import { useCallback, useEffect, useRef, useState } from 'react';
import { AXES, LABEL, rollPair, type AxisKey, type Scene } from '../scene/axes';
import { Scene as SceneView } from '../scene/Scene';
import { ICON, OPTION_COLORS } from '../scene/palette';
import { parseScene, transcribe } from '../lib/api';
import { useRecorder } from '../lib/useRecorder';
import { I, Icon } from '../ui';

export type BuildMode = 'escolher' | 'descrever';

interface Props {
  initialScene?: Scene;
  initialExtras?: string;
  initialMode: BuildMode;
  onBack: () => void;
  onDone: (scene: Scene, extras: string) => void;
  onError: (msg: string | null) => void;
}

const SUB: Record<AxisKey, string> = {
  hora: 'Quando essa cena acontece',
  ceu: 'Olhe pela janela',
  ar: 'Sinta o vento no rosto',
  lugar: 'O lugar da cena',
  humor: 'O que você está sentindo',
};

const freshPairs = () => Object.fromEntries(AXES.map((a) => [a.key, rollPair(a.pool.length, [-1, -1])])) as Record<AxisKey, [number, number]>;

export function Build({ initialScene, initialExtras = '', initialMode, onBack, onDone, onError }: Props) {
  const editing = Boolean(initialScene && Object.keys(initialScene).length);
  const [picks, setPicks] = useState<Scene>(initialScene || {});
  const [extras, setExtras] = useState(initialExtras);
  const [step, setStep] = useState(editing ? AXES.length : 0);
  const [mode, setMode] = useState<BuildMode>(initialMode);
  const [pairs, setPairs] = useState(freshPairs);
  const [sel, setSel] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const mic = useRecorder(
    useCallback(async (audio: Blob) => {
      onError(null);
      const said = await transcribe(audio);
      if (said) setText((t) => (t.trim() ? `${t.trim()} ${said}` : said).slice(0, 600));
    }, [onError]),
    useCallback((msg: string) => onError(msg), [onError]),
  );

  const asking = mode === 'escolher' && step < AXES.length;
  const done = step >= AXES.length;
  const axis = AXES[Math.min(step, AXES.length - 1)];
  const pair = pairs[axis.key];

  const answer = (id: string | null) => {
    setPicks((p) => {
      const next = { ...p };
      if (id) next[axis.key] = id;
      else delete next[axis.key];
      return next;
    });
    setSel(null);
    setStep((s) => s + 1);
  };

  const pick = (id: string) => {
    if (sel) return;
    setSel(id);
    timer.current = window.setTimeout(() => answer(id), 460);
  };

  const fromText = async () => {
    if (!text.trim() || busy) return;
    onError(null);
    setBusy(true);
    try {
      const r = await parseScene(text);
      setPicks(r.scene);
      setExtras(r.extras || text.trim().slice(0, 200));
      setStep(AXES.length);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    window.clearTimeout(timer.current);
    setPicks({});
    setExtras('');
    setSel(null);
    setPairs(freshPairs());
    setStep(0);
    setMode('escolher');
  };

  const summary = AXES.map((a) => picks[a.key] && LABEL[picks[a.key]!]).filter(Boolean).join(' · ') || 'cena livre';

  return (
    <div className="screen build">
      <div className="build-stage"><SceneView scene={picks} /></div>
      <button className="float-btn build-back" aria-label="Voltar para suas trilhas" onClick={onBack}><Icon d={I.back} size={18} stroke={2.6} /></button>

      <div className="build-side" aria-hidden="true" />
      <div className="build-fillet" aria-hidden="true" />
      <nav className="build-steps" aria-label="Etapas da cena">
        {AXES.map((a, i) => {
          const chosen = picks[a.key];
          const cur = mode === 'escolher' && i === step;
          const cls = cur ? 'step-btn cur' : i < step || chosen ? 'step-btn done' : 'step-btn';
          return (
            <button
              key={a.key}
              className={cls}
              aria-label={`${a.key}${chosen ? ': ' + LABEL[chosen] : ''}`}
              aria-current={cur ? 'step' : undefined}
              onClick={() => { window.clearTimeout(timer.current); setSel(null); setMode('escolher'); setStep(i); }}
            >
              <Icon d={ICON[a.key]} size={22} />
              <i style={{ background: chosen ? OPTION_COLORS[chosen]?.dot : 'transparent', transform: chosen ? 'scale(1)' : 'scale(0)' }} />
            </button>
          );
        })}
      </nav>

      <div className="build-panel">
        {asking && (
          <>
            <div className="q-head">
              <span className="eyebrow">Pergunta {step + 1} de {AXES.length}</span>
              <h1 className="display" key={axis.key}>{axis.question}</h1>
              <span className="q-sub">{SUB[axis.key]}</span>
            </div>
            <div className="q-opts">
              {pair.map((i) => axis.pool[i]).map((o) => {
                const c = OPTION_COLORS[o.id];
                const on = sel === o.id;
                return (
                  <button key={`${axis.key}-${o.id}`} className={on ? 'q-opt on enter' : 'q-opt enter'} aria-pressed={on} onClick={() => pick(o.id)}>
                    <span className="q-art" style={{ background: `linear-gradient(160deg, ${c.a} 0%, ${c.b} 100%)` }}><Icon d={ICON[o.id as keyof typeof ICON]} size={44} stroke={1.7} /></span>
                    <span className="q-label">{o.label}</span>
                    <span className="q-hint">{o.hint}</span>
                  </button>
                );
              })}
            </div>
            <div className="q-foot">
              <button className="ghost-btn" aria-label="Outras duas opções" onClick={() => setPairs((p) => ({ ...p, [axis.key]: rollPair(axis.pool.length, pair) }))}><Icon d={I.dice} size={18} /></button>
              <button className="outline-btn" onClick={() => answer(null)}>tanto faz</button>
              <button className="ghost-btn" aria-label="Descrever a cena em vez de escolher" onClick={() => setMode('descrever')}><Icon d={I.pen} size={18} /></button>
            </div>
          </>
        )}

        {mode === 'descrever' && !done && (
          <div className="describe enter">
            <div className="q-head">
              <span className="eyebrow">Do seu jeito</span>
              <label className="display" htmlFor="cena-texto">Conta a cena</label>
              <span className="q-sub">A imagem e a trilha saem do que você disser</span>
            </div>
            <textarea
              id="cena-texto"
              className="field"
              value={text}
              maxLength={600}
              onChange={(e) => setText(e.target.value)}
              placeholder="4h40 da manhã, chuvosa, na cama com a janela aberta, brisa entrando e neblina lá fora…"
            />
            <div className="describe-row">
              <button
                className={mic.state === 'recording' ? 'mic-btn rec' : 'mic-btn'}
                aria-label={mic.state === 'recording' ? 'Parar e transcrever' : 'Falar a cena'}
                aria-pressed={mic.state === 'recording'}
                disabled={mic.state === 'processing' || busy}
                onClick={mic.state === 'recording' ? mic.stop : mic.start}
              >
                <Icon d={I.mic} size={22} />
              </button>
              <button className="pill-btn grow" disabled={!text.trim() || busy || mic.state !== 'idle'} onClick={fromText}>
                {busy ? 'Lendo a sua cena…' : mic.state === 'recording' ? 'Gravando… toque no mic' : mic.state === 'processing' ? 'Transcrevendo…' : 'Montar a cena'}
              </button>
            </div>
            <button className="text-btn" onClick={() => { setMode('escolher'); setStep(0); }}>prefiro escolher</button>
          </div>
        )}

        {done && (
          <div className="ready">
            <div className="q-head">
              <h1 className="display">Pronta pra tocar</h1>
              <span className="q-sub">{summary}</span>
            </div>
            <div className="ready-card enter">
              <span className="ready-count"><Icon d={I.note} size={18} />25 faixas</span>
              <span className="ready-title">A trilha nasce daqui</span>
              <span className="ready-sub">A IA lê a cena e o seu gosto e escolhe as músicas.</span>
              <button className="white-pill" onClick={() => onDone(picks, extras)}><Icon d={I.play} size={16} fill="currentColor" stroke={0} />Ouvir a cena</button>
              <svg className="ready-ledge" viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 30 L60 22 L120 28 L180 18 L250 26 L320 16 L390 24 V70 H0Z" fill="#f2b06b" />
                <path d="M0 40 L70 34 L110 52 L170 38 L230 50 L300 36 L390 44 V70 H0Z" fill="#e0894f" />
                <path d="M40 70 L60 48 L120 56 L140 70Z M200 70 L230 52 L290 58 L300 70Z" fill="#b85d35" />
              </svg>
            </div>
            <button className="text-btn" onClick={restart}>Montar de novo</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Uma cena inteira sorteada, para o botão de surpresa. */
export function randomScene(): Scene {
  return Object.fromEntries(AXES.map((a) => [a.key, a.pool[Math.floor(Math.random() * a.pool.length)].id]));
}
