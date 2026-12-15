import { useId, type CSSProperties, type ReactNode } from 'react';
import type { Scene } from './axes';

// A imagem do lugar, em estilo chapado (formas arredondadas, sem contorno, poucas cores).
//
// Dois usos:
// - no app (fallback do Rive): todas as camadas ficam montadas e ligam/desligam com transição de
//   opacidade; as cores vêm de variáveis CSS da paleta da hora, então trocar a hora faz tudo mudar
//   de cor suavemente.
// - exportMode (rive/build.mjs): desenha TODAS as camadas, cada grupo com um id que vira nome de
//   Node no Rive, e as cores da paleta viram marcadores (PH) que o gerador troca por cores animadas.
//   Ao mexer na arte, rode `npm run rive` para regenerar o cena.riv.

const W = 390;
const H = 420;

type Pal = Record<string, string>;

export const PAL: Record<string, Pal> = {
  madrugada: { s1: '#171a3d', s2: '#33366e', s3: '#6b5f97', glow: '#9a82b8', far: '#3b3a72', mid: '#2b2b5a', near: '#1d1d42', rim: '#6461a3', sea: '#2a3a72', sea2: '#1d2a58', sand: '#5d5480', road: '#34346a', wall: '#262648', wall2: '#1b1b38', win: '#ffd98a', cloud: '#4a4a80', shade: '#3a3a6a', star: '#fff6d6', curtain: '#5a4a8a', blanket: '#6a7fd0' },
  por: { s1: '#2f2a62', s2: '#a2567a', s3: '#f5a46a', glow: '#ffd29a', far: '#8a4c79', mid: '#5d3766', near: '#3a2550', rim: '#f29a7a', sea: '#6a4a86', sea2: '#4b3570', sand: '#d99a7a', road: '#4a3058', wall: '#4a2f4f', wall2: '#3a2440', win: '#ffe2a8', cloud: '#e98f8a', shade: '#b86a84', star: '#fff3d0', curtain: '#b0607a', blanket: '#f0a080' },
  tarde: { s1: '#3d86d6', s2: '#79b8ec', s3: '#cfeaff', glow: '#ffffff', far: '#8fc0dd', mid: '#5aa592', near: '#3a8572', rim: '#a6e6bf', sea: '#3aa0c8', sea2: '#2a84b0', sand: '#f3d7a2', road: '#6b7080', wall: '#eadfce', wall2: '#d3c1aa', win: '#cfe8f7', cloud: '#ffffff', shade: '#d9ecf8', star: '#ffffff', curtain: '#e08a6a', blanket: '#86c9e8' },
  noite: { s1: '#070920', s2: '#141842', s3: '#2a2d63', glow: '#3d4290', far: '#20224d', mid: '#171939', near: '#0e1028', rim: '#383d80', sea: '#18204e', sea2: '#10163a', sand: '#3a3760', road: '#1f2147', wall: '#1c1c36', wall2: '#121226', win: '#ffd27a', cloud: '#2a2d5a', shade: '#1f2248', star: '#ffffff', curtain: '#3a3470', blanket: '#4a5aa8' },
  none: { s1: '#23252c', s2: '#2c2f38', s3: '#3b3e4a', glow: '#5a5e6e', far: '#3a3d48', mid: '#30333d', near: '#262830', rim: '#4a4e5c', sea: '#343846', sea2: '#2a2d38', sand: '#4a4a52', road: '#3a3d48', wall: '#2a2c32', wall2: '#222429', win: '#f7d774', cloud: '#4a4e5c', shade: '#3d4150', star: '#9a9ca6', curtain: '#44475a', blanket: '#555a6a' },
};

/** Cor-marcador de cada chave da paleta, usada só no exportMode. */
export const PH: Record<string, string> = Object.fromEntries(
  Object.keys(PAL.none).map((k, i) => [k, `#01${(i + 1).toString(16).padStart(2, '0')}01`]),
);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function mix(a: string, b: string, t: number): string {
  const [x, y] = [hex(a), hex(b)];
  return '#' + x.map((n, i) => Math.round(n + (y[i] - n) * t).toString(16).padStart(2, '0')).join('');
}

function palette(hora?: string, ceu?: string): Pal {
  const base = { ...(PAL[hora || 'none'] || PAL.none) };
  const dark = hora !== 'tarde' && hora !== 'por';
  const target = ceu === 'tempestade' ? '#1c1e30' : dark ? '#2c2f42' : '#8d94a6';
  const t = ceu === 'chuva' ? 0.35 : ceu === 'nublado' ? 0.45 : ceu === 'tempestade' ? 0.6 : 0;
  if (t) {
    for (const k of ['s1', 's2', 's3', 'glow', 'cloud', 'shade']) base[k] = mix(base[k], target, t);
    for (const k of ['far', 'sea', 'rim']) base[k] = mix(base[k], target, t * 0.4);
  }
  if (ceu === 'tempestade') {
    base.cloud = mix(base.cloud, '#2a2c44', 0.5);
    base.shade = mix(base.shade, '#1a1b2e', 0.5);
  }
  return base;
}

type V = (k: string) => string;

/** Uma camada. No app liga/desliga com transição; na exportação vira um grupo nomeado. */
function L({ ex, name, on, up, children }: { ex?: boolean; name: string; on: boolean; up?: boolean; children: ReactNode }) {
  if (ex) return <g id={name} opacity={on ? 1 : 0}>{children}</g>;
  return <g className={`lay${up ? ' up' : ''}${on ? ' on' : ''}`} aria-hidden="true">{children}</g>;
}

/** Grupo que só existe como alvo de animação no Rive (no app é um <g> neutro). */
function N({ ex, name, children, ...rest }: { ex?: boolean; name: string; children: ReactNode; className?: string; transform?: string; style?: CSSProperties }) {
  return <g id={ex ? name : undefined} {...rest}>{children}</g>;
}

function Cloud({ ex, v, name, x, y, s = 1, d = 14 }: { ex?: boolean; v: V; name: string; x: number; y: number; s?: number; d?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <N ex={ex} name={name} className="cloud-drift" style={{ animationDuration: `${d}s` }}>
        <circle cx="-24" cy="2" r="18" style={{ fill: v('cloud') }} />
        <circle cx="4" cy="-9" r="26" style={{ fill: v('cloud') }} />
        <circle cx="32" cy="4" r="16" style={{ fill: v('cloud') }} />
        <rect x="-48" y="2" width="98" height="20" rx="10" style={{ fill: v('cloud') }} />
        <rect x="-44" y="13" width="90" height="9" rx="4.5" style={{ fill: v('shade') }} />
      </N>
    </g>
  );
}

const STARS = Array.from({ length: 30 }, (_, i) => ({ x: (i * 73 + 17) % W, y: 30 + ((i * 41 + 11) % 200), r: i % 4 === 0 ? 1.8 : 1.1 }));
const SPARKS = [[60, 70], [150, 50], [310, 64], [116, 150], [276, 178]];
const SPARK = 'M0 -7 L1.6 -1.6 L7 0 L1.6 1.6 L0 7 L-1.6 1.6 L-7 0 L-1.6 -1.6Z';
export const DROPS = Array.from({ length: 44 }, (_, i) => ({ x: (i * 37 + 9) % 420, d: 0.7 + (i % 5) * 0.08, delay: -((i * 0.13) % 1.1) }));
export const RAIN_LIGHT = 28;
export const ORBS = Array.from({ length: 8 }, (_, i) => ({ x: 30 + ((i * 47) % 300), y: 140 + ((i * 53) % 220), r: 3 + (i % 4) * 2, delay: -i * 0.9 }));
export const LEAVES = Array.from({ length: 7 }, (_, i) => ({ y: 120 + ((i * 61) % 220), delay: -i * 0.85, s: 0.7 + (i % 3) * 0.25 }));
export const LEAVES_LIGHT = 3;
const LEAF = 'M0 0 C4 -6 12 -6 16 0 C12 6 4 6 0 0Z';
/** Lua crescente como forma (máscara vira recorte no Rive e estragaria o desenho). */
const CRESCENT = 'M27.12 12.84 A30 30 0 1 1 -2.46 -29.9 A26 26 0 0 0 27.12 12.84Z';
const WINDOW = 'M80 300 V160 A105 84 0 0 1 290 160 V300Z';
export const GUSTS = [
  'M10 190 C80 172 140 204 200 188 C232 180 240 160 222 156 C206 153 202 172 216 176',
  'M40 250 C110 232 170 262 240 244 C270 236 276 218 260 214 C246 212 244 228 256 232',
  'M-10 140 C60 124 120 150 190 136',
];
export const POPS: [number, number, string][] = [[40, 110, '#fff3a8'], [128, 64, '#ffd0e6'], [214, 140, '#fff3a8'], [290, 60, '#ffd0e6'], [86, 210, '#ffd0e6'], [250, 222, '#fff3a8']];
export const WAVES = [[40, 276, 50], [250, 292, 70], [120, 306, 44]];
export const FOGS = [[-40, 232, 300, 26, 0.24], [120, 272, 320, 30, 0.2], [-20, 318, 260, 22, 0.18]];
export const HEATS = [90, 190, 290];

/** Folha de coqueiro saindo da origem no ângulo a (graus), caída na ponta. */
function Frond({ v, a, len }: { v: V; a: number; len: number }) {
  const left = a > 90 || a < -90;
  return (
    <path
      transform={`rotate(${a}) ${left ? 'scale(1 -1)' : ''}`}
      d={`M0 0 C${len * 0.3} -16 ${len * 0.75} -14 ${len} 8 C${len * 0.7} 0 ${len * 0.35} 4 0 6Z`}
      style={{ fill: v('near') }}
    />
  );
}

/** x da lua/sol de cada hora (também usado no reflexo do mar). */
export const ORB_X: Record<string, number> = { madrugada: 232, noite: 236, por: 195, tarde: 262, none: 220 };

const BUILDINGS_FAR = [[0, 210, 40], [36, 190, 30], [62, 226, 36], [96, 176, 28], [120, 214, 42], [160, 196, 30], [186, 230, 40], [222, 186, 34], [252, 220, 38], [286, 200, 30], [312, 228, 40], [348, 194, 42]];
const BUILDINGS = [[0, 236, 64], [70, 186, 58], [134, 254, 50], [190, 206, 64], [258, 244, 52], [316, 196, 60]];

export function SceneArt({ scene, label, exportMode }: { scene: Scene; label?: string; exportMode?: boolean }) {
  const rid = useId().replace(/:/g, '');
  const ex = Boolean(exportMode);
  const uid = ex ? 'x' : rid;
  const { hora, ceu, ar, lugar, humor } = scene;
  const pal = palette(hora, ceu);
  const v: V = (k) => (ex ? PH[k] : `var(--${k})`);
  const day = hora === 'tarde' || hora === 'por';
  const lights = hora !== 'tarde';
  const rain = ceu === 'chuva' || ceu === 'tempestade';
  const orbDim = ceu === 'tempestade' ? 0 : ceu === 'nublado' ? 0.25 : ceu === 'chuva' ? 0.35 : 1;
  const ox = ORB_X[hora || 'none'];
  const id = (n: string) => `${n}-${uid}`;
  const url = (n: string) => `url(#${id(n)})`;
  const quarto = lugar === 'quarto';
  const windy = ar === 'brisa' || ar === 'ventania';

  const style = ex ? undefined : (Object.fromEntries(Object.entries(pal).map(([k, c]) => [`--${k}`, c])) as CSSProperties);
  const wind = ar === 'ventania' ? ' windy' : ar === 'brisa' ? ' breezy' : '';

  return (
    <svg
      className={ex ? undefined : `scene-art${wind}${lights ? ' lit' : ''}`}
      xmlns={ex ? 'http://www.w3.org/2000/svg' : undefined}
      style={style}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      role={ex ? undefined : 'img'}
      aria-label={ex ? undefined : label || 'A imagem da sua cena'}
    >
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: v('s1') }} />
          <stop offset="0.55" style={{ stopColor: v('s2') }} />
          <stop offset="1" style={{ stopColor: v('s3') }} />
        </linearGradient>
        <radialGradient id={id('glow')} cx="0.5" cy="0.62" r="0.6">
          <stop offset="0" style={{ stopColor: v('glow'), stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: v('glow'), stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={id('sea')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: v('sea') }} />
          <stop offset="1" style={{ stopColor: v('sea2') }} />
        </linearGradient>
        <radialGradient id={id('vig')} cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#05060f" stopOpacity="0" />
          <stop offset="1" stopColor="#05060f" stopOpacity="0.45" />
        </radialGradient>
        <linearGradient id={id('heat')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.3" stopColor="#ff9650" stopOpacity="0" />
          <stop offset="1" stopColor="#ff9650" stopOpacity="0.32" />
        </linearGradient>
      </defs>

      {/* ---------- céu ---------- */}
      <rect id={ex ? 'sky' : undefined} width={W} height={H} fill={url('sky')} />
      <rect id={ex ? 'glow' : undefined} width={W} height={H} fill={url('glow')} />
      {ex && (
        <L ex name="ceu-overlay" on={false}>
          <rect width={W} height={H} fill="#262a3e" />
        </L>
      )}

      {/* estrelas: só de noite (hora) e mais fortes com céu limpo (céu) */}
      <L ex={ex} name="stars-hora" on={ex ? true : !day && (ceu === 'limpo' || !ceu)}>
        <N ex={ex} name="stars-ceu" style={ex ? undefined : { opacity: ceu === 'limpo' ? 1 : 0.45, transition: 'opacity .8s' }}>
          {STARS.map((s, i) => (
            <N ex={ex} key={i} name={`tw-${i}`}>
              <circle className="tw" style={{ fill: v('star'), animationDelay: `${-(i % 7) * 0.45}s` }} cx={s.x} cy={s.y} r={s.r} />
            </N>
          ))}
          {SPARKS.map(([x, y], i) => (
            <N ex={ex} key={i} name={`tws-${i}`} transform={`translate(${x} ${y})`}>
              <path className="tw" d={SPARK} style={{ fill: v('star'), animationDelay: `${-i * 0.7}s` }} />
            </N>
          ))}
        </N>
      </L>

      {/* sol e lua (o céu fechado apaga) */}
      <N ex={ex} name="orbs-ceu" style={ex ? undefined : { opacity: orbDim, transition: 'opacity .9s ease' }}>
        <L ex={ex} name="hora-madrugada" on={hora === 'madrugada'}>
          <g transform="translate(232 150)">
            <N ex={ex} name="halo-madrugada-0" className="halo"><circle r="80" fill="#fff4d0" opacity="0.06" /></N>
            <N ex={ex} name="halo-madrugada-1" className="halo" style={{ animationDelay: '-1.5s' }}><circle r="56" fill="#fff4d0" opacity="0.1" /></N>
            <circle r="34" fill="#f8e7a8" />
            <path d="M-34 0 A34 34 0 0 1 0 -34 A30 30 0 0 0 -34 0Z" fill="#fff6d0" />
            <circle cx="-10" cy="-6" r="7" fill="#e8d48c" />
            <circle cx="12" cy="12" r="9" fill="#e8d48c" />
            <circle cx="11" cy="-14" r="4" fill="#e8d48c" />
          </g>
        </L>
        <L ex={ex} name="hora-noite" on={hora === 'noite'}>
          <g transform="translate(236 110)">
            <N ex={ex} name="halo-noite-0" className="halo"><circle r="62" fill="#e8e6ff" opacity="0.06" /></N>
            <N ex={ex} name="halo-noite-1" className="halo" style={{ animationDelay: '-1.5s' }}><circle r="44" fill="#e8e6ff" opacity="0.08" /></N>
            <path d={CRESCENT} fill="#f6efd6" />
          </g>
        </L>
        <L ex={ex} name="hora-por" on={hora === 'por'}>
          <g transform="translate(195 236)">
            <N ex={ex} name="halo-por-0" className="halo"><circle r="96" fill="#ffd9a0" opacity="0.14" /></N>
            <N ex={ex} name="halo-por-1" className="halo" style={{ animationDelay: '-1.5s' }}><circle r="68" fill="#ffd9a0" opacity="0.2" /></N>
            <circle r="44" fill="#ffe2b0" />
            <circle r="30" fill="#fff0cf" />
          </g>
        </L>
        <L ex={ex} name="hora-tarde" on={hora === 'tarde'}>
          <g transform="translate(262 92)">
            <N ex={ex} name="halo-tarde-0" className="halo"><circle r="72" fill="#ffffff" opacity="0.12" /></N>
            <N ex={ex} name="halo-tarde-1" className="halo" style={{ animationDelay: '-1.5s' }}><circle r="48" fill="#ffffff" opacity="0.22" /></N>
            <circle r="26" fill="#fffbe6" />
          </g>
        </L>
      </N>

      {/* nuvens e tempo */}
      <L ex={ex} name="fair-ceu" on={ex ? false : ceu === 'limpo' && day}>
        <N ex={ex} name="fair-hora">
          <Cloud ex={ex} v={v} name="drift-0" x={80} y={118} s={0.8} d={16} />
          <Cloud ex={ex} v={v} name="drift-1" x={318} y={72} s={0.55} d={20} />
          <N ex={ex} name="birds" className="birds">
            {[[120, 120], [146, 104], [168, 126]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <path className="flap" d="M-8 0 Q-4 -6 0 0 Q4 -6 8 0" fill="none" style={{ stroke: v('near'), animationDelay: `${-i * 0.2}s` }} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ))}
          </N>
        </N>
      </L>
      <L ex={ex} name="ceu-bank" on={ceu === 'nublado' || ceu === 'tempestade'}>
        <rect x="-10" y="-10" width={W + 20} height="78" style={{ fill: v('shade') }} />
        {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={i * 48} cy={64 + (i % 2) * 8} r={30 + (i % 3) * 6} style={{ fill: v('shade') }} />)}
        {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={24 + i * 50} cy={40 + (i % 2) * 6} r={24 + (i % 3) * 5} style={{ fill: v('cloud') }} />)}
      </L>
      <L ex={ex} name="ceu-clouds" on={rain || ceu === 'nublado'}>
        <Cloud ex={ex} v={v} name="drift-2" x={70} y={100} s={1.05} d={15} />
        <Cloud ex={ex} v={v} name="drift-3" x={238} y={78} s={1.25} d={19} />
        <Cloud ex={ex} v={v} name="drift-4" x={352} y={124} s={0.9} d={13} />
      </L>
      <L ex={ex} name="ceu-storm" on={ceu === 'tempestade'}>
        <N ex={ex} name="flash-sky" className="flash"><rect width={W} height={H} fill="#eef0ff" /></N>
        <N ex={ex} name="flash-bolt" className="flash"><path transform="translate(262 96)" d="M0 0 L-18 44 H-2 L-14 92 L24 32 H6 L18 0Z" fill="#fff1a8" /></N>
      </L>
      <L ex={ex} name="ceu-rain" on={rain}>
        {DROPS.slice(0, RAIN_LIGHT).map((d, i) => (
          <N ex={ex} key={i} name={`drop-${i}`}>
            <line className="drop" x1={d.x} y1="-30" x2={d.x - 5} y2="-12" stroke="#dfe6ff" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" style={{ animationDuration: `${d.d}s`, animationDelay: `${d.delay}s` }} />
          </N>
        ))}
      </L>
      <L ex={ex} name="ceu-rain-extra" on={ceu === 'tempestade'}>
        {DROPS.slice(RAIN_LIGHT).map((d, j) => {
          const i = j + RAIN_LIGHT;
          return (
            <N ex={ex} key={i} name={`drop-${i}`}>
              <line className="drop" x1={d.x} y1="-30" x2={d.x - 5} y2="-12" stroke="#dfe6ff" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" style={{ animationDuration: `${d.d}s`, animationDelay: `${d.delay}s` }} />
            </N>
          );
        })}
      </L>

      {/* ---------- lugar ---------- */}
      <L ex={ex} name="lugar-base" on={!lugar || quarto}>
        <path d="M0 250 C60 225 120 232 180 220 C240 208 300 222 390 212 V420 H0Z" style={{ fill: v('far') }} />
        <path d="M0 285 C80 262 150 278 230 262 C300 250 350 262 390 256 V420 H0Z" style={{ fill: v('mid') }} />
        <path d="M0 285 C80 262 150 278 230 262 C300 250 350 262 390 256" fill="none" style={{ stroke: v('rim') }} strokeOpacity="0.55" strokeWidth="3" />
        {[[70, 268, 12], [100, 274, 8], [262, 258, 14], [290, 262, 9]].map(([x, y, r], i) => (
          <g key={i}><rect x={x - 1.5} y={y} width="3" height={r * 1.2} style={{ fill: v('near') }} /><circle cx={x} cy={y - r * 0.3} r={r} style={{ fill: v('near') }} /></g>
        ))}
        <path d="M0 330 C100 310 200 326 390 300 V420 H0Z" style={{ fill: v('near') }} />
      </L>

      <L ex={ex} name="lugar-praia" on={lugar === 'praia'} up>
        <path d="M0 246 C30 222 72 216 112 238 L124 246Z" style={{ fill: v('far') }} />
        <rect x="0" y="244" width={W} height="120" fill={url('sea')} />
        <rect x="0" y="244" width={W} height="2" style={{ fill: v('rim') }} opacity="0.6" />
        <N ex={ex} name="reflex-ceu" style={ex ? undefined : { opacity: orbDim * 0.55, transition: 'opacity .9s' }}>
          <g opacity={ex ? 0.55 : undefined}>
            <N ex={ex} name="reflex-x" transform={`translate(${ox} 0)`} style={ex ? undefined : { transition: 'transform 1s' }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <N ex={ex} key={i} name={`shimmer-${i}`}>
                  <rect className="shimmer" x={-(26 - i * 4)} y={254 + i * 13} width={(26 - i * 4) * 2} height="4" rx="2" fill="#fff3cc" style={{ animationDelay: `${-i * 0.4}s` }} />
                </N>
              ))}
            </N>
          </g>
        </N>
        {WAVES.map(([x, y, w], i) => (
          <N ex={ex} key={i} name={`wave-${i}`}>
            <rect className="wave" x={x} y={y} width={w} height="3" rx="1.5" fill="#ffffff" opacity="0.25" style={{ animationDelay: `${-i * 1.3}s` }} />
          </N>
        ))}
        <path d="M0 332 C90 314 200 320 280 308 C330 302 370 306 390 302 V420 H0Z" style={{ fill: v('sand') }} />
        <N ex={ex} name="foam">
          <path className="foam" d="M0 332 C90 314 200 320 280 308 C330 302 370 306 390 302" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
        </N>
        <path d="M268 330 C272 312 300 306 316 318 C330 314 344 322 342 334Z" style={{ fill: v('mid') }} />
        <path d="M276 318 C284 310 298 308 308 316" fill="none" style={{ stroke: v('rim') }} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <path d="M54 420 C56 372 70 322 98 286 L106 290 C84 326 72 374 72 420Z" style={{ fill: v('near') }} />
        <g transform="translate(102 288)">
          <N ex={ex} name="wind-palm">
            <N ex={ex} name="sway-palm" className="sway">
              {[-165, -128, -62, -22, 18, 150].map((a, i) => <Frond key={i} v={v} a={a} len={i % 2 ? 66 : 56} />)}
              <circle cx="-4" cy="6" r="5" style={{ fill: v('mid') }} />
              <circle cx="5" cy="8" r="5" style={{ fill: v('mid') }} />
            </N>
          </N>
        </g>
      </L>

      <L ex={ex} name="lugar-estrada" on={lugar === 'estrada'} up>
        <path d="M0 250 L60 202 L110 236 L170 180 L240 240 L300 196 L390 246 V420 H0Z" style={{ fill: v('far') }} />
        <path d="M170 180 L190 204 L178 212 L162 192Z M300 196 L318 214 L306 220 L292 206Z" style={{ fill: v('rim') }} opacity="0.35" />
        <path d="M0 280 C70 258 140 270 200 262 C270 252 330 266 390 258 V420 H0Z" style={{ fill: v('mid') }} />
        <path d="M0 280 C70 258 140 270 200 262 C270 252 330 266 390 258" fill="none" style={{ stroke: v('rim') }} strokeOpacity="0.55" strokeWidth="3" />
        <path d="M196 262 L206 262 C220 300 262 360 340 420 L60 420 C146 360 188 300 196 262Z" style={{ fill: v('road') }} />
        <path className="lane" d="M201 264 C205 302 218 352 200 420" fill="none" stroke="#f7d774" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="10 14" />
        {[[40, 300, 12], [70, 296, 10], [96, 293, 8], [118, 290, 6]].map(([x, y, h], i) => (
          <rect key={i} x={x} y={y} width={h / 3 + 1.5} height={h} rx="1" style={{ fill: v('near') }} />
        ))}
        <path d="M36 304 L120 292" style={{ stroke: v('near') }} strokeWidth="2" />
        {[[52, 262, 13], [312, 256, 15], [340, 264, 10]].map(([x, y, r], i) => (
          <g key={i}><rect x={x - 2} y={y} width="4" height={r * 1.3} style={{ fill: v('near') }} /><circle cx={x} cy={y - r * 0.3} r={r} style={{ fill: v('near') }} /><circle cx={x - r * 0.35} cy={y - r * 0.6} r={r * 0.35} style={{ fill: v('rim') }} opacity="0.35" /></g>
        ))}
        <rect x="268" y="232" width="5" height="102" rx="2" style={{ fill: v('near') }} />
        <path d="M270 236 C262 228 250 228 244 234" fill="none" style={{ stroke: v('near') }} strokeWidth="4" strokeLinecap="round" />
        <rect x="236" y="232" width="16" height="7" rx="3" style={{ fill: v('near') }} />
        <N ex={ex} name="lamp-estrada" className="lamp">
          <path d="M238 240 L250 240 L282 334 L206 334Z" fill="#ffe6a0" opacity="0.12" />
          <circle cx="244" cy="240" r="26" fill="#ffe6a0" opacity="0.25" />
          <circle cx="244" cy="240" r="4" fill="#fff3c8" />
        </N>
      </L>

      <L ex={ex} name="lugar-cidade" on={lugar === 'cidade'} up>
        {BUILDINGS_FAR.map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height={320 - y} rx="3" style={{ fill: v('far') }} />)}
        <rect x="0" y="300" width={W} height="120" style={{ fill: v('near') }} />
        {BUILDINGS.map(([x, y, w], b) => (
          <g key={b}>
            <rect x={x} y={y} width={w} height={H - y} rx="4" style={{ fill: v('near') }} />
            {Array.from({ length: Math.floor((300 - y) / 22) + 3 }, (_, r) =>
              Array.from({ length: Math.floor((w - 12) / 16) }, (_, c) => {
                const k = b * 31 + r * 7 + c * 3;
                if (k % 5 === 0) return null;
                const win = <rect className={k % 9 === 0 ? 'win blink' : 'win'} x={x + 9 + c * 16} y={y + 14 + r * 22} width="8" height="11" rx="1.5" style={{ fill: v('win'), animationDelay: `${-(k % 6)}s` }} />;
                return k % 9 === 0 ? <N ex={ex} key={`${r}-${c}`} name={`blink-${b}-${r}-${c}`}>{win}</N> : <g key={`${r}-${c}`}>{win}</g>;
              }),
            )}
          </g>
        ))}
        <rect x="96" y="150" width="3" height="36" style={{ fill: v('near') }} />
        <N ex={ex} name="beacon"><circle className="beacon" cx="97.5" cy="148" r="3.5" fill="#ff6b6b" /></N>
        <rect x="206" y="186" width="22" height="16" rx="3" style={{ fill: v('near') }} />
        <rect x="208" y="202" width="3" height="6" style={{ fill: v('near') }} />
        <rect x="223" y="202" width="3" height="6" style={{ fill: v('near') }} />
      </L>

      {/* ---------- ar (antes do quarto: a parede tapa o que não está na janela) ---------- */}
      <L ex={ex} name="ar-neblina" on={ar === 'neblina'}>
        <rect x="0" y="210" width={W} height="210" fill="#e6e9f8" opacity="0.1" />
        {FOGS.map(([x, y, w, h, o], i) => (
          <N ex={ex} key={i} name={`fog-${i}`}>
            <rect className={i === 1 ? 'fog rev' : 'fog'} x={x} y={y} width={w} height={h} rx={h / 2} fill="#eef0ff" opacity={o} style={i === 2 ? { animationDuration: '13s' } : undefined} />
          </N>
        ))}
      </L>
      <L ex={ex} name="ar-vento" on={windy}>
        {GUSTS.map((d, i) => (
          <N ex={ex} key={i} name={`gust-${i}`}>
            <path className={ar === 'ventania' ? 'gust fast' : 'gust'} d={d} pathLength={100} fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" style={{ animationDelay: `${[0, -1.6, -0.8][i]}s` }} />
          </N>
        ))}
        {LEAVES.slice(0, LEAVES_LIGHT).map((l, i) => (
          <g key={i} transform={`translate(0 ${l.y}) scale(${l.s})`}>
            <N ex={ex} name={`leaf-${i}`}><path className={ar === 'ventania' ? 'leaf fast' : 'leaf'} d={LEAF} fill="#9fd88a" style={{ animationDelay: `${l.delay}s` }} /></N>
          </g>
        ))}
      </L>
      <L ex={ex} name="ar-vento-extra" on={ar === 'ventania'}>
        {LEAVES.slice(LEAVES_LIGHT).map((l, j) => {
          const i = j + LEAVES_LIGHT;
          return (
            <g key={i} transform={`translate(0 ${l.y}) scale(${l.s})`}>
              <N ex={ex} name={`leaf-${i}`}><path className="leaf fast" d={LEAF} fill="#9fd88a" style={{ animationDelay: `${l.delay}s` }} /></N>
            </g>
          );
        })}
      </L>
      <L ex={ex} name="ar-abafado" on={ar === 'abafado'}>
        <rect width={W} height={H} fill={url('heat')} />
        {HEATS.map((x, i) => (
          <g key={x} transform={`translate(${x} 330)`}>
            <N ex={ex} name={`heat-${i}`}><path className="heat" d="M0 0 c6 -10 -6 -20 0 -30 s-6 -20 0 -30" fill="none" stroke="#ffd6a8" strokeWidth="3" strokeLinecap="round" style={{ animationDelay: `${-i * 0.9}s` }} /></N>
          </g>
        ))}
      </L>

      <L ex={ex} name="lugar-quarto" on={quarto} up>
        <path fillRule="evenodd" d={`M-10 -10 H${W + 10} V${H + 10} H-10Z ${WINDOW}`} style={{ fill: v('wall') }} />
        <path d={WINDOW} fill="none" style={{ stroke: v('wall2') }} strokeWidth="12" />
        <path d="M185 76 V300 M80 206 H290" style={{ stroke: v('wall2') }} strokeWidth="8" />
        <rect x="62" y="296" width="246" height="16" rx="6" style={{ fill: v('wall2') }} />
        <g transform="translate(110 296)">
          <ellipse cx="-8" cy="-26" rx="7" ry="16" transform="rotate(-24 -8 -26)" fill="#4f9a6a" />
          <ellipse cx="8" cy="-28" rx="7" ry="17" transform="rotate(20 8 -28)" fill="#5fb07a" />
          <ellipse cx="0" cy="-34" rx="6" ry="16" fill="#4f9a6a" />
          <path d="M-14 -12 H14 L10 0 H-10Z" fill="#c9744f" />
        </g>
        <rect x="14" y="32" width="362" height="8" rx="4" style={{ fill: v('wall2') }} />
        <g transform="translate(50 36)">
          <N ex={ex} name="wind-curtL">
            <N ex={ex} name="sway-curtL" className="sway">
              <g transform="translate(-50 -36)">
                <path d="M18 36 H86 C80 130 92 240 70 340 H18Z" style={{ fill: v('curtain') }} />
                <path d="M40 36 C36 140 46 250 40 340 M62 36 C58 140 66 250 58 340" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="6" />
              </g>
            </N>
          </N>
        </g>
        <g transform="translate(336 36)">
          <N ex={ex} name="wind-curtR">
            <N ex={ex} name="sway-curtR" className="sway rev">
              <g transform="translate(-336 -36)">
                <path d="M372 36 H302 C310 130 296 240 318 340 H372Z" style={{ fill: v('curtain') }} />
                <path d="M348 36 C352 140 342 250 348 340" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="6" />
              </g>
            </N>
          </N>
        </g>
        <path d="M0 362 C60 342 120 358 180 348 C240 338 300 354 390 342 V420 H0Z" style={{ fill: v('blanket') }} />
        <path d="M0 384 C70 368 140 382 210 372 C270 364 330 376 390 366" fill="none" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="8" />
        <rect x="10" y="330" width="120" height="42" rx="20" fill="#f4efe6" opacity="0.92" />
        <path d="M24 344 C50 338 90 338 116 344" fill="none" stroke="#000" strokeOpacity="0.07" strokeWidth="5" strokeLinecap="round" />
        <rect x="276" y="318" width="44" height="30" rx="6" style={{ fill: v('wall2') }} />
        <rect x="296" y="292" width="4" height="26" style={{ fill: v('wall2') }} />
        <path d="M284 274 H312 L318 294 H278Z" fill="#f2c27a" />
        <N ex={ex} name="lamp-quarto" className="lamp"><circle cx="298" cy="290" r="40" fill="#ffd98a" opacity="0.18" /></N>
      </L>

      {/* ---------- humor ---------- */}
      <L ex={ex} name="humor-melancolia" on={humor === 'melancolia'}>
        <rect width={W} height={H} fill="#3a56c0" opacity="0.18" />
        <rect width={W} height={H} fill={url('vig')} />
      </L>
      <L ex={ex} name="humor-esperanca" on={humor === 'esperanca'}>
        <rect width={W} height={H} fill="#ffbf73" opacity="0.1" />
        <N ex={ex} name="rays" className="rays">
          <path d="M-20 -20 L80 -20 L240 320 L170 340Z" fill="#fff1c4" opacity="0.1" />
          <path d="M100 -20 L170 -20 L330 300 L280 316Z" fill="#fff1c4" opacity="0.07" />
        </N>
      </L>
      <L ex={ex} name="humor-saudade" on={humor === 'saudade'}>
        <rect width={W} height={H} fill="#6a5fd1" opacity="0.16" />
        {ORBS.map((o, i) => (
          <N ex={ex} key={i} name={`orb-${i}`}><circle className="orb" cx={o.x} cy={o.y} r={o.r} fill="#e9defe" style={{ animationDelay: `${o.delay}s` }} /></N>
        ))}
      </L>
      <L ex={ex} name="humor-euforia" on={humor === 'euforia'}>
        <rect width={W} height={H} fill="#ff6fa0" opacity="0.13" />
        {POPS.map(([x, y, c], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <N ex={ex} name={`pop-${i}`}><path className="pop" d={SPARK} fill={c} style={{ animationDelay: `${-i * 0.35}s` }} /></N>
          </g>
        ))}
      </L>
      <rect width={W} height={H} fill={url('vig')} opacity="0.5" />
    </svg>
  );
}
