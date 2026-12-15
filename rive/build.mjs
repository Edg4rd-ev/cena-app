// Gera rive/cena/scene.rml a partir do desenho do app (src/scene/SceneArt.tsx).
//
//   npm run rive            -> gera o .rml e confere (rive --verify + inspect)
//   npm run rive -- --shot  -> também tira capturas em rive/cena/build/*.png
//
// O .rml é gerado: mude a arte no SceneArt.tsx (ou as regras aqui) e rode de novo.
// O cena.riv final sai com `rive rive/cena --publish` (precisa de `rive login`) e vai para public/.
//
// Contrato com o app (View Model "Cena", números):
//   hora  0 nenhuma | 1 madrugada | 2 pôr do sol | 3 tarde | 4 noite
//   ceu   0 nenhum  | 1 chuva     | 2 limpo      | 3 nublado | 4 tempestade
//   ar    0 nenhum  | 1 neblina   | 2 brisa      | 3 abafado | 4 ventania
//   lugar 0 nenhum  | 1 quarto    | 2 estrada    | 3 praia   | 4 cidade
//   humor 0 nenhum  | 1 melancolia| 2 esperança  | 3 saudade | 4 euforia
// (mesma ordem de src/scene/axes.ts)

import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const project = join(here, 'cena');
const artDir = join(here, 'art');
const RIVE = process.env.RIVE_BIN || join(homedir(), '.rive', 'bin', process.platform === 'win32' ? 'rive.exe' : 'rive');
const FPS = 60;

// ---------- 1. a arte, renderizada pelo próprio componente ----------
mkdirSync(artDir, { recursive: true });
const bundle = join(artDir, 'render.mjs');
await build({
  stdin: {
    contents: `
      import { createElement } from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      import * as A from './src/scene/SceneArt.tsx';
      export const svg = renderToStaticMarkup(createElement(A.SceneArt, { scene: {}, exportMode: true }));
      export { AXES } from './src/scene/axes.ts';
      export const { PAL, PH, ORB_X, DROPS, RAIN_LIGHT, ORBS, LEAVES, WAVES, FOGS, HEATS, POPS, GUSTS } = A;
    `,
    resolveDir: root,
    loader: 'tsx',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
  external: ['react', 'react-dom', 'react/*', 'react-dom/*'],
  outfile: bundle,
  logLevel: 'error',
});
const A = await import(pathToFileURL(bundle).href + `?t=${Date.now()}`);
const svgPath = join(artDir, 'scene.svg');
writeFileSync(svgPath, A.svg);

const rawPath = join(artDir, 'scene.raw.rml');
execFileSync(RIVE, ['svg', svgPath, `--out=${rawPath}`, '--artboard=Cena', '--force', '--quiet'], { stdio: 'inherit' });
let rml = readFileSync(rawPath, 'utf8');

// ---------- 2. ids em tudo ----------
let next = 100;
const newId = () => `0:${next++}`;
rml = rml.replace(/<([A-Z][A-Za-z0-9]*)(\s[^<>]*?)?(\/?)>/g, (m, tag, attrs = '', close) => {
  if (tag === 'Rive' || /\sid="/.test(attrs)) return m;
  return `<${tag}${attrs} id="${newId()}"${close}>`;
});
const ART_ID = /<Artboard[^>]*\sid="([^"]+)"/.exec(rml)[1];

const byName = new Map();
for (const m of rml.matchAll(/<(Node|Shape)\s[^>]*?name="([^"]+)"[^>]*?id="([^"]+)"/g)) {
  if (!byName.has(m[2])) byName.set(m[2], m[3]);
}
const N = (name) => {
  const id = byName.get(name);
  if (!id) throw new Error(`grupo "${name}" não apareceu no SVG convertido`);
  return id;
};

// rajadas: no app são um risco curto correndo pelo caminho (tracejado CSS); aqui um TrimPath
const trims = [];
rml = rml.replace(/(<Node name="gust-(\d+)"[\s\S]*?<Stroke[^>]*>[\s\S]*?)(<\/Stroke>)/g, (m, head, i, close) => {
  const tid = newId();
  trims[+i] = tid;
  return `${head}<TrimPath start="0" end="0.3" offset="0" modeValue="1" name="Rajada" id="${tid}"/>${close}`;
});

// cores-marcador da paleta -> quem pinta com elas
const PH_KEY = Object.fromEntries(Object.entries(A.PH).map(([k, c]) => [c.slice(1).toUpperCase(), k]));
const paints = [];
for (const m of rml.matchAll(/<(SolidColor|GradientStop)\s[^>]*?colorValue="([0-9A-F]{8})"[^>]*?id="([^"]+)"/g)) {
  const key = PH_KEY[m[2].slice(2)];
  if (key) paints.push({ id: m[3], alpha: m[2].slice(0, 2), key });
}
if (!paints.length) throw new Error('nenhuma cor da paleta encontrada');

// ---------- 3. animações ----------
const anims = [];
const fmt = (n) => +(+n).toFixed(4);

/** keys: [{ f, v, t? ('linear'|'hold'), color? }] */
function animation(name, frames, loop, tracks) {
  const id = newId();
  const objs = [...tracks.entries()].map(([obj, props]) => {
    const ps = [...props.entries()].map(([prop, keys]) => {
      const kf = keys
        .sort((a, b) => a.f - b.f)
        .filter((k, i, arr) => i === 0 || k.f !== arr[i - 1].f)
        .map((k) =>
          k.color
            ? `<KeyFrameColor value="${k.v}" frame="${k.f}" interpolationType="${k.t || 'linear'}"/>`
            : `<KeyFrameDouble value="${fmt(k.v)}" frame="${k.f}" interpolationType="${k.t || 'linear'}"/>`,
        )
        .join('');
      return `<KeyedProperty property="${prop}">${kf}</KeyedProperty>`;
    });
    return `<KeyedObject objectId="${obj}">${ps.join('')}</KeyedObject>`;
  });
  anims.push(`<LinearAnimation name="${name}" fps="${FPS}" duration="${frames}" loopValue="${loop}" id="${id}">${objs.join('')}</LinearAnimation>`);
  return id;
}

class Tracks extends Map {
  set1(obj, prop, keys) {
    if (!this.has(obj)) this.set(obj, new Map());
    this.get(obj).set(prop, keys);
    return this;
  }
  hold(obj, prop, v) {
    return this.set1(obj, prop, [{ f: 0, v }]);
  }
}

/**
 * Chaves de um movimento periódico. points: [[t, v]] com t de 0 a 1 (linear entre eles).
 * period em frames, phase de 0 a 1, cycles repetições dentro da animação.
 * Se v(1) != v(0) há um salto na virada do ciclo: vira uma chave hold.
 */
function periodic(points, period, phase = 0, cycles = 1) {
  const f = (t) => {
    for (let i = 1; i < points.length; i++) {
      const [t0, v0] = points[i - 1];
      const [t1, v1] = points[i];
      if (t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0 || 1);
    }
    return points[points.length - 1][1];
  };
  const p = ((phase % 1) + 1) % 1;
  const keys = [];
  for (let c = 0; c < cycles; c++) {
    const off = c * period;
    keys.push({ f: Math.round(off), v: f(p) });
    for (const [t, v] of points) {
      if (t <= 0 || t >= 1) continue;
      const at = (((t - p) % 1) + 1) % 1;
      if (at > 0) keys.push({ f: Math.round(off + at * period), v });
    }
    if (p > 0) {
      const w = Math.round(off + (1 - p) * period);
      keys.push({ f: w, v: f(1), t: 'hold' });
      keys.push({ f: w + 1, v: f(0) });
    }
  }
  keys.push({ f: Math.round(cycles * period), v: p > 0 ? f(p) : f(1) });
  return keys;
}
const tri = (a, b) => [[0, a], [0.5, b], [1, a]];

// ---------- 3a. estados de cada eixo ----------
// mesma ordem que o app usa (src/scene/axes.ts); 0 = sem resposta
const AXES = Object.fromEntries(A.AXES.map((a) => [a.key, ['none', ...a.pool.map((o) => o.id)]]));
const expect = { hora: 'madrugada,por,tarde,noite', ceu: 'chuva,limpo,nublado,tempestade', ar: 'neblina,brisa,abafado,ventania', lugar: 'quarto,estrada,praia,cidade', humor: 'melancolia,esperanca,saudade,euforia' };
for (const [k, ids] of Object.entries(expect)) {
  if (AXES[k]?.slice(1).join(',') !== ids) throw new Error(`as opções de "${k}" mudaram em axes.ts: ajuste os estados em build.mjs (${AXES[k]})`);
}

const axisAnims = {};
const on = (b) => (b ? 1 : 0);

axisAnims.hora = AXES.hora.map((h) => {
  const t = new Tracks();
  const pal = A.PAL[h];
  for (const p of paints) t.set1(p.id, 'colorValue', [{ f: 0, v: p.alpha + pal[p.key].slice(1).toUpperCase(), color: true, t: 'hold' }]);
  for (const x of ['madrugada', 'por', 'tarde', 'noite']) t.hold(N(`hora-${x}`), 'opacity', on(h === x));
  const day = h === 'por' || h === 'tarde';
  t.hold(N('stars-hora'), 'opacity', on(!day));
  t.hold(N('fair-hora'), 'opacity', on(day));
  t.hold(N('reflex-x'), 'x', A.ORB_X[h]);
  t.hold(N('lamp-estrada'), 'opacity', on(h !== 'tarde'));
  t.hold(N('lamp-quarto'), 'opacity', on(h !== 'tarde'));
  return animation(`hora · ${h}`, 1, 'oneShot', t);
});

axisAnims.ceu = AXES.ceu.map((c) => {
  const t = new Tracks();
  const dim = { tempestade: 0, nublado: 0.25, chuva: 0.35 }[c] ?? 1;
  t.hold(N('ceu-overlay'), 'opacity', { chuva: 0.35, nublado: 0.45, tempestade: 0.7 }[c] ?? 0);
  t.hold(N('stars-ceu'), 'opacity', c === 'limpo' ? 1 : c === 'none' ? 0.45 : 0);
  t.hold(N('orbs-ceu'), 'opacity', dim);
  t.hold(N('reflex-ceu'), 'opacity', dim);
  t.hold(N('fair-ceu'), 'opacity', on(c === 'limpo'));
  t.hold(N('ceu-bank'), 'opacity', on(c === 'nublado' || c === 'tempestade'));
  t.hold(N('ceu-clouds'), 'opacity', on(c === 'chuva' || c === 'nublado' || c === 'tempestade'));
  t.hold(N('ceu-storm'), 'opacity', on(c === 'tempestade'));
  t.hold(N('ceu-rain'), 'opacity', on(c === 'chuva' || c === 'tempestade'));
  t.hold(N('ceu-rain-extra'), 'opacity', on(c === 'tempestade'));
  return animation(`céu · ${c}`, 1, 'oneShot', t);
});

axisAnims.ar = AXES.ar.map((a) => {
  const t = new Tracks();
  t.hold(N('ar-neblina'), 'opacity', on(a === 'neblina'));
  t.hold(N('ar-vento'), 'opacity', on(a === 'brisa' || a === 'ventania'));
  t.hold(N('ar-vento-extra'), 'opacity', on(a === 'ventania'));
  t.hold(N('ar-abafado'), 'opacity', on(a === 'abafado'));
  // vento balança coqueiro e cortinas mais forte (por cima do balanço de fundo)
  const amp = { brisa: 0.035, ventania: 0.09 }[a] || 0;
  const frames = a === 'ventania' ? 66 : a === 'brisa' ? 156 : 1;
  for (const [name, sign] of [['wind-palm', 1], ['wind-curtL', 1], ['wind-curtR', -1]]) {
    t.set1(N(name), 'rotation', amp ? [{ f: 0, v: -amp * sign }, { f: frames, v: amp * sign }] : [{ f: 0, v: 0 }]);
  }
  return animation(`ar · ${a}`, frames, amp ? 'pingPong' : 'oneShot', t);
});

axisAnims.lugar = AXES.lugar.map((l) => {
  const t = new Tracks();
  t.hold(N('lugar-base'), 'opacity', on(l === 'none' || l === 'quarto'));
  for (const x of ['quarto', 'estrada', 'praia', 'cidade']) {
    t.hold(N(`lugar-${x}`), 'opacity', on(l === x));
    t.hold(N(`lugar-${x}`), 'y', l === x ? 0 : 34);
  }
  return animation(`lugar · ${l}`, 1, 'oneShot', t);
});

axisAnims.humor = AXES.humor.map((h) => {
  const t = new Tracks();
  for (const x of ['melancolia', 'esperanca', 'saudade', 'euforia']) t.hold(N(`humor-${x}`), 'opacity', on(h === x));
  return animation(`humor · ${h}`, 1, 'oneShot', t);
});

// ---------- 3b. movimento contínuo ----------
const ambient = [];
const loopAnim = (name, frames, fill, loop = 'loop') => {
  const t = new Tracks();
  fill(t);
  ambient.push({ name, anim: animation(name, frames, loop, t) });
};

loopAnim('estrelas', 312, (t) => {
  for (let i = 0; i < 30; i++) t.set1(N(`tw-${i}`), 'opacity', periodic(tri(1, 0.25), 312, ((i % 7) * 0.45) / 5.2));
  for (let i = 0; i < 5; i++) t.set1(N(`tws-${i}`), 'opacity', periodic(tri(1, 0.25), 312, (i * 0.7) / 5.2));
});
loopAnim('halos', 600, (t) => {
  for (const h of ['madrugada', 'noite', 'por', 'tarde'])
    for (const j of [0, 1]) for (const p of ['scaleX', 'scaleY']) t.set1(N(`halo-${h}-${j}`), p, periodic(tri(1, 1.08), 600, j * 0.15));
});
loopAnim('nuvens', 1800, (t) => {
  for (let i = 0; i < 5; i++) t.set1(N(`drift-${i}`), 'x', periodic(tri(-12, 12), 1800, i * 0.23));
});
loopAnim('pássaros', 1080, (t) => t.set1(N('birds'), 'x', [{ f: 0, v: -200 }, { f: 1080, v: 320 }]));
loopAnim('chuva', 48, (t) => {
  A.DROPS.forEach((d, i) => {
    const ph = ((-d.delay / d.d) % 1 + 1) % 1;
    t.set1(N(`drop-${i}`), 'y', periodic([[0, 0], [1, 470]], 48, ph));
    t.set1(N(`drop-${i}`), 'x', periodic([[0, 0], [1, -26]], 48, ph));
  });
});
loopAnim('raio', 420, (t) => {
  const flash = (peak1, peak2) => [
    { f: 0, v: 0 }, { f: 361, v: 0 }, { f: 365, v: peak1 }, { f: 374, v: 0 }, { f: 378, v: peak2 }, { f: 386, v: 0 }, { f: 420, v: 0 },
  ];
  t.set1(N('flash-sky'), 'opacity', flash(0.55, 0.35));
  t.set1(N('flash-bolt'), 'opacity', flash(1, 0.7));
});
loopAnim('mar', 480, (t) => {
  for (let i = 0; i < 5; i++) t.set1(N(`shimmer-${i}`), 'opacity', periodic(tri(1, 0.5), 240, (i * 0.4) / 4.8, 2));
  A.WAVES.forEach((_, i) => t.set1(N(`wave-${i}`), 'x', periodic(tri(0, 18), 480, (i * 1.3) / 10)));
  t.set1(N('foam'), 'opacity', periodic(tri(1, 0.5), 480, 0));
  t.set1(N('foam'), 'y', periodic(tri(0, 3), 480, 0));
});
loopAnim('balanço', 300, (t) => {
  t.set1(N('sway-palm'), 'rotation', [{ f: 0, v: -0.021 }, { f: 300, v: 0.021 }]);
  t.set1(N('sway-curtL'), 'rotation', [{ f: 0, v: -0.021 }, { f: 300, v: 0.021 }]);
  t.set1(N('sway-curtR'), 'rotation', [{ f: 0, v: 0.021 }, { f: 300, v: -0.021 }]);
}, 'pingPong');
loopAnim('cidade', 480, (t) => {
  for (const name of byName.keys()) {
    const m = /^blink-(\d+)-(\d+)-(\d+)$/.exec(name);
    if (!m) continue;
    const k = +m[1] * 31 + +m[2] * 7 + +m[3] * 3;
    const ph = (k % 6) / 6;
    t.set1(N(name), 'opacity', periodic([[0, 1], [0.6, 1], [0.61, 0.15], [1, 0.15]], 480, ph).map((key) => ({ ...key, t: 'hold' })));
  }
  t.set1(N('beacon'), 'opacity', periodic(tri(1, 0.2), 96, 0, 5));
});
loopAnim('neblina', 1440, (t) => {
  A.FOGS.forEach((_, i) => t.set1(N(`fog-${i}`), 'x', periodic(tri(-22, 22), 1440, i === 1 ? 0.5 : i * 0.2)));
});
loopAnim('rajadas', 204, (t) => {
  A.GUSTS.forEach((_, i) => {
    const ph = [0, 1.6, 0.8][i] / 3.4;
    t.set1(N(`gust-${i}`), 'opacity', periodic([[0, 0], [0.15, 0.7], [0.75, 0.7], [1, 0]], 204, ph));
    t.set1(trims[i], 'offset', periodic([[0, 0], [1, 0.7]], 204, ph));
  });
});
loopAnim('folhas', 420, (t) => {
  A.LEAVES.forEach((l, i) => {
    const ph = (-l.delay / 7) % 1;
    t.set1(N(`leaf-${i}`), 'x', periodic([[0, -40], [1, 560]], 420, ph));
    t.set1(N(`leaf-${i}`), 'y', periodic([[0, 0], [0.5, -24], [1, -60]], 420, ph));
    t.set1(N(`leaf-${i}`), 'rotation', periodic([[0, 0], [1, 6.98]], 420, ph));
  });
});
loopAnim('calor', 180, (t) => {
  A.HEATS.forEach((_, i) => {
    const ph = (i * 0.9) / 3;
    t.set1(N(`heat-${i}`), 'y', periodic([[0, 0], [1, -60]], 180, ph));
    t.set1(N(`heat-${i}`), 'opacity', periodic([[0, 0], [0.3, 0.4], [1, 0]], 180, ph));
  });
});
loopAnim('luz', 720, (t) => t.set1(N('rays'), 'opacity', [{ f: 0, v: 1 }, { f: 720, v: 0.5 }]), 'pingPong');
loopAnim('bolhas', 420, (t) => {
  A.ORBS.forEach((o, i) => {
    const ph = (-o.delay / 7) % 1;
    t.set1(N(`orb-${i}`), 'y', periodic([[0, 0], [1, -80]], 420, ph));
    t.set1(N(`orb-${i}`), 'opacity', periodic([[0, 0], [0.3, 0.4], [1, 0]], 420, ph));
  });
});
loopAnim('brilhos', 132, (t) => {
  A.POPS.forEach((_, i) => {
    const ph = (i * 0.35) / 2.2;
    for (const p of ['scaleX', 'scaleY']) t.set1(N(`pop-${i}`), p, periodic(tri(0.3, 1.1), 132, ph));
    t.set1(N(`pop-${i}`), 'opacity', periodic(tri(0, 1), 132, ph));
  });
});

// ---------- 4. view model e state machine ----------
const VM = newId();
const VMI = newId();
const props = Object.fromEntries(Object.keys(AXES).map((k) => [k, newId()]));
const viewModel = `
    <ViewModel defaultInstanceId="${VMI}" name="Cena" id="${VM}">
${Object.entries(props).map(([k, id]) => `        <ViewModelPropertyNumber name="${k}" id="${id}"/>`).join('\n')}
        <ViewModelInstance exports="true" name="Default" id="${VMI}">
${Object.values(props).map((id) => `            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="${id}"/>`).join('\n')}
        </ViewModelInstance>
    </ViewModel>`;

const cond = (axis, k) =>
  `<TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyNumber><DataBindContext sourcePathIds="${VM}-${props[axis]}" propertyKey="636"/></BindablePropertyNumber></TransitionPropertyViewModelComparator><TransitionValueNumberComparator value="${k}"/></TransitionViewModelCondition>`;
const EASE = '<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>';

const layers = [];
let row = 0;
for (const [axis, ids] of Object.entries(axisAnims)) {
  const states = ids.map(() => newId());
  const y = row++ * 220;
  const st = ids.map((anim, k) => {
    const out = states
      .map((to, j) => (j === k ? '' : `<StateTransition stateToId="${to}" duration="${axis === 'hora' ? 900 : 700}" interpolationType="cubic" enableEarlyExit="true">${EASE}${cond(axis, j)}</StateTransition>`))
      .join('');
    return `<AnimationState animationId="${anim}" x="${160 + k * 180}" y="${y}" id="${states[k]}">${out}</AnimationState>`;
  });
  const entry = states.map((to, k) => `<StateTransition stateToId="${to}">${cond(axis, k)}</StateTransition>`).join('');
  layers.push(
    `<StateMachineLayer name="${axis}" id="${newId()}"><AnyState x="1100" y="${y}"/><ExitState x="1280" y="${y}"/><EntryState x="0" y="${y}">${entry}</EntryState>${st.join('')}</StateMachineLayer>`,
  );
}
for (const a of ambient) {
  const s = newId();
  const y = row++ * 220;
  layers.push(
    `<StateMachineLayer name="${a.name}" id="${newId()}"><AnyState x="520" y="${y}"/><ExitState x="700" y="${y}"/><EntryState x="0" y="${y}"><StateTransition stateToId="${s}"/></EntryState><AnimationState animationId="${a.anim}" x="260" y="${y}" id="${s}"/></StateMachineLayer>`,
  );
}
const SM = newId();
const stateMachine = `<StateMachine name="Cena" id="${SM}">${layers.join('')}</StateMachine>`;

// ---------- 5. junta tudo ----------
rml = rml.replace(/<Artboard\s/, `<Artboard viewModelId="${VM}" viewModelInstanceId="${VMI}" defaultStateMachineId="${SM}" `);
rml = rml.replace('</Artboard>', `${stateMachine}\n${anims.join('\n')}\n</Artboard>`);
rml = rml.replace('</Rive>', `${viewModel}\n</Rive>`);
writeFileSync(join(project, 'scene.rml'), `<!-- GERADO por rive/build.mjs a partir de src/scene/SceneArt.tsx. Não edite à mão. -->\n${rml}`);
console.log(`scene.rml: ${paints.length} cores da paleta, ${byName.size} grupos nomeados, ${anims.length} animações, ${layers.length} camadas.`);

// ---------- 6. confere ----------
execFileSync(RIVE, [project, '--verify'], { stdio: 'inherit' });
const insp = JSON.parse(execFileSync(RIVE, ['inspect', project, '--json'], { maxBuffer: 1 << 28 }).toString());
const probs = (insp.problems || []).filter((p) => !['artboard-without-style', 'states-overlap', 'interpolated-step', 'dense-keys'].includes(p.kind));
for (const p of probs) console.log(`${p.severity} ${p.kind} (linha ${p.line}): ${p.message}`);
if (probs.some((p) => p.severity === 'error')) process.exit(1);

if (process.argv.includes('--shot')) {
  const shots = {
    vazio: [],
    praia: ['hora=1', 'ceu=1', 'ar=4', 'lugar=3', 'humor=2'],
    estrada: ['hora=2', 'ceu=2', 'ar=2', 'lugar=2', 'humor=4'],
    cidade: ['hora=4', 'ceu=4', 'ar=1', 'lugar=4', 'humor=1'],
    quarto: ['hora=3', 'ceu=3', 'ar=3', 'lugar=1', 'humor=3'],
  };
  mkdirSync(join(project, 'build'), { recursive: true });
  for (const [name, data] of Object.entries(shots)) {
    const args = [project, `--screenshot=${join(project, 'build', `${name}.png`)}`, ...data.map((d) => `--data=${d}`), '--advance=90'];
    execFileSync(RIVE, args, { stdio: 'inherit' });
  }
}
if (!existsSync(join(project, 'rive.yaml'))) console.warn('rive.yaml sumiu?');
