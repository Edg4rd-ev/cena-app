// Prepara as artes das cenas: art/src/<lugar>-<hora>.(png|jpg|webp) -> public/art/<nome>.png
// Recorta pelo centro no formato da cena, reduz para a grade de 200x216 pixels de arte e limita a paleta
// (deixa a "pixel art" gerada por IA com pixels de verdade). Grava public/art/manifest.json.
// Uso: npm run art
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = join(ROOT, 'art', 'src');
const OUT = join(ROOT, 'public', 'art');
const W = 200;
const H = 216;
const COLORS = 64;
const LUGARES = ['quarto', 'estrada', 'praia', 'cidade'];
const HORAS = ['madrugada', 'por', 'tarde', 'noite'];
const NAMES = LUGARES.flatMap((l) => HORAS.map((h) => `${l}-${h}`));

mkdirSync(OUT, { recursive: true });
const files = existsSync(SRC) ? readdirSync(SRC).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];
const hotspots = existsSync(join(ROOT, 'art', 'hotspots.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'art', 'hotspots.json'), 'utf8'))
  : {};

const images = {};
for (const f of files) {
  const name = parse(f).name.toLowerCase();
  if (!NAMES.includes(name)) {
    console.warn(`  ignorado: ${f} (o nome tem que ser <lugar>-<hora>, ex.: estrada-por.png)`);
    continue;
  }
  const img = sharp(join(SRC, f)).rotate();
  const { width, height } = await img.metadata();
  // recorte central no formato W:H
  let cw = width;
  let ch = Math.round((width * H) / W);
  if (ch > height) {
    ch = height;
    cw = Math.round((height * W) / H);
  }
  const left = Math.floor((width - cw) / 2);
  const top = Math.floor((height - ch) / 2);
  const buf = await img
    .extract({ left, top, width: cw, height: ch })
    .resize(W, H, { kernel: cw === W && ch === H ? 'nearest' : 'cubic' })
    .removeAlpha()
    .png({ palette: true, colors: COLORS, dither: 0, compressionLevel: 9 })
    .toBuffer();
  writeFileSync(join(OUT, `${name}.png`), buf);
  const v = createHash('sha1').update(buf).digest('hex').slice(0, 8);
  images[name] = `/art/${name}.png?v=${v}`;
  console.log(`  ${name}: ${width}x${height} -> ${W}x${H} (${(buf.length / 1024).toFixed(1)} KB)`);
}

const missing = NAMES.filter((n) => !images[n]);
const manifest = {
  size: [W, H],
  complete: missing.length === 0,
  images,
  hotspots: Object.fromEntries(Object.entries(hotspots).filter(([k]) => images[k])),
};
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`\n${Object.keys(images).length} de ${NAMES.length} prontas.`);
if (missing.length) console.log(`Faltam: ${missing.join(', ')}\n(até completar, o app só usa a pixel art com ?arte=pixel no endereço)`);
