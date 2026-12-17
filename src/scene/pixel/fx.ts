// Efeitos da cena em pixel art, desenhados na grade da arte (200x216) e ampliados sem suavizar.
// Duas camadas: `fx` (normal: escurecer, nuvens, chuva, neblina, partículas) e `glow`
// (misturada com "screen" por CSS: luzes, relâmpago, brilhos).
import type { Scene } from '../axes';

export interface Light { x: number; y: number; r: number; color: string; flicker?: boolean }
export interface Hotspots { horizon?: number; sky?: [number, number][]; lights?: Light[] }

type Pt = { x: number; y: number; vx: number; vy: number; s: number; p: number };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** Céu de fundo quando ainda não há lugar escolhido. */
const SKIES: Record<string, string[]> = {
  madrugada: ['#1b2147', '#252d5c', '#34407a', '#4a5590', '#6a6fa3', '#8f8bb5', '#b3a6c4'],
  por: ['#2f3768', '#56467e', '#8c5486', '#c9687c', '#ef946e', '#fdc97c'],
  tarde: ['#3f6fa6', '#5585b8', '#6f9cc8', '#8bb3d6', '#a9c9e3', '#c6dceb'],
  noite: ['#0b0f24', '#11162f', '#171d3b', '#1f2648', '#283057', '#323a66'],
};
const CLOUD: Record<string, [string, string]> = {
  madrugada: ['#3a4270', '#5d6292'],
  por: ['#8d5a8a', '#e79a86'],
  tarde: ['#9aa9be', '#dfe7ef'],
  noite: ['#1c2140', '#2e3558'],
};

/** Gerador pseudoaleatório com semente: a mesma cena sempre começa igual. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export class PixelFx {
  private w: number;
  private h: number;
  private fx: CanvasRenderingContext2D;
  private glow: CanvasRenderingContext2D;
  private scene: Scene = {};
  private hs: Hotspots = {};
  private skyOnly = false;
  private skyPath = new Path2D();
  private horizon = 108;
  private base: HTMLCanvasElement | null = null;
  private clouds: { c: HTMLCanvasElement; x: number; y: number; v: number }[] = [];
  private fog: HTMLCanvasElement | null = null;
  private drops: Pt[] = [];
  private bits: Pt[] = [];
  private stars: Pt[] = [];
  private nextBolt = 0;
  private bolt: { until: number; path: [number, number][] } | null = null;

  constructor(fx: HTMLCanvasElement, glow: HTMLCanvasElement) {
    this.w = fx.width;
    this.h = fx.height;
    this.fx = fx.getContext('2d')!;
    this.glow = glow.getContext('2d')!;
  }

  set(scene: Scene, hs: Hotspots, skyOnly: boolean) {
    this.scene = scene;
    this.hs = hs;
    this.skyOnly = skyOnly;
    const { w, h } = this;
    this.horizon = skyOnly ? h : hs.horizon ?? Math.round(h * 0.5);
    const poly = skyOnly ? [[0, 0], [w, 0], [w, h], [0, h]] : hs.sky ?? [[0, 0], [w, 0], [w, this.horizon], [0, this.horizon]];
    this.skyPath = new Path2D();
    poly.forEach(([x, y], i) => (i ? this.skyPath.lineTo(x, y) : this.skyPath.moveTo(x, y)));
    this.skyPath.closePath();

    const hora = scene.hora || 'tarde';
    const r = rng([...JSON.stringify(scene)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    this.base = skyOnly ? this.paintSky(SKIES[hora] || SKIES.tarde) : null;

    const nClouds = { nublado: 5, chuva: 6, tempestade: 7 }[scene.ceu || ''] ?? (skyOnly ? 2 : 0);
    const [shade, lit] = CLOUD[hora] || CLOUD.tarde;
    const dark = scene.ceu === 'tempestade' || scene.ceu === 'chuva';
    this.clouds = Array.from({ length: nClouds }, () => {
      const c = this.paintCloud(r, dark ? '#2a2d44' : shade, dark ? '#4a4e6a' : lit);
      return { c, x: r() * (w + c.width) - c.width, y: Math.floor(r() * Math.max(10, this.horizon * 0.55)), v: 0.08 + r() * 0.12 };
    });

    const nDrops = { chuva: 90, tempestade: 170 }[scene.ceu || ''] ?? 0;
    this.drops = Array.from({ length: nDrops }, () => ({ x: r() * w, y: r() * h, vx: -0.7, vy: 4 + r() * 3, s: 3 + Math.floor(r() * 3), p: 0 }));

    const night = hora === 'noite' || hora === 'madrugada';
    this.stars = night && (scene.ceu === 'limpo' || !scene.ceu)
      ? Array.from({ length: 16 }, () => ({ x: Math.floor(r() * w), y: Math.floor(r() * this.horizon * 0.7), vx: 0, vy: 0, s: 1, p: r() * 6.28 }))
      : [];

    const ar = scene.ar;
    const nBits = (ar === 'ventania' ? 32 : ar === 'brisa' ? 12 : ar === 'abafado' ? 14 : 0)
      + ({ esperanca: 10, saudade: 10, euforia: 12 }[scene.humor || ''] ?? 0);
    this.bits = Array.from({ length: nBits }, (_, i) => ({ x: r() * w, y: r() * h, vx: 0, vy: 0, s: i, p: r() * 6.28 }));

    this.fog = ar === 'neblina' ? this.paintFog(r) : null;
    this.nextBolt = performance.now() + 1500;
    this.bolt = null;
  }

  private paintSky(cols: string[]) {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const g = c.getContext('2d')!;
    for (let y = 0; y < this.h; y++) {
      const p = (y / this.h) * (cols.length - 1);
      const i = Math.floor(p);
      for (let x = 0; x < this.w; x++) {
        g.fillStyle = p - i > bay(x, y) && i < cols.length - 1 ? cols[i + 1] : cols[i];
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  private paintCloud(r: () => number, shade: string, lit: string) {
    const cw = 30 + Math.floor(r() * 34);
    const ch = 10 + Math.floor(r() * 8);
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d')!;
    const blobs = Array.from({ length: 4 + Math.floor(r() * 3) }, () => [4 + r() * (cw - 8), ch * 0.45 + r() * ch * 0.3, 3 + r() * (ch * 0.45)]);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (y > ch - 2) continue;
        const inside = blobs.some(([bx, by, br]) => (x - bx) ** 2 + ((y - by) * 1.3) ** 2 <= br * br);
        if (!inside) continue;
        g.fillStyle = y < ch * 0.55 ? shade : lit;
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  private paintFog(r: () => number) {
    const c = document.createElement('canvas');
    c.width = this.w * 2;
    c.height = 56;
    const g = c.getContext('2d')!;
    const waves = Array.from({ length: 5 }, () => [r() * 6.28, 0.01 + r() * 0.03]);
    g.fillStyle = '#d4d7e3';
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        const d = 1 - Math.abs(y - 28) / 28;
        const n = waves.reduce((a, [ph, f]) => a + Math.sin(x * f * 6.28 / 2 + ph), 0) / waves.length;
        if (d * (0.55 + n * 0.35) > bay(x, y) + 0.1) g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  frame(t: number) {
    const { fx, glow, w, h, scene } = this;
    fx.clearRect(0, 0, w, h);
    glow.clearRect(0, 0, w, h);
    const hora = scene.hora || 'tarde';
    const ceu = scene.ceu;

    if (this.base) fx.drawImage(this.base, 0, 0);

    // céu: estrelas, escurecer, nuvens
    fx.save();
    fx.clip(this.skyPath);
    for (const s of this.stars) {
      const a = 0.5 + 0.5 * Math.sin(t / 700 + s.p);
      if (a > 0.35) {
        glow.fillStyle = `rgba(255,244,220,${(a * 0.9).toFixed(2)})`;
        glow.fillRect(s.x, s.y, 1, 1);
      }
    }
    const dim = { nublado: 0.25, chuva: 0.38, tempestade: 0.52 }[ceu || ''] ?? 0;
    if (dim) {
      fx.fillStyle = `rgba(22,25,42,${dim})`;
      fx.fillRect(0, 0, w, h);
    }
    for (const c of this.clouds) {
      c.x += c.v;
      if (c.x > w) c.x = -c.c.width;
      fx.drawImage(c.c, Math.round(c.x), c.y);
    }
    fx.restore();

    // tempo fechado escurece a cena toda um pouco
    const shade = { chuva: 0.12, tempestade: 0.22 }[ceu || ''] ?? 0;
    if (shade && !this.skyOnly) {
      fx.fillStyle = `rgba(14,16,30,${shade})`;
      fx.fillRect(0, 0, w, h);
    }

    // neblina
    if (this.fog) {
      const off = Math.floor((t / 120) % w);
      fx.globalAlpha = 0.32;
      fx.drawImage(this.fog, -off, this.horizon - 34);
      fx.globalAlpha = 0.2;
      fx.drawImage(this.fog, -((off * 2) % w), this.horizon - 4);
      fx.globalAlpha = 1;
    }

    // luzes (mais fortes de noite; piscam quando marcadas)
    const power = hora === 'noite' ? 1 : hora === 'madrugada' ? 0.85 : hora === 'por' ? 0.55 : 0.25;
    for (const [i, l] of (this.hs.lights || []).entries()) {
      let a = power * (0.85 + 0.15 * Math.sin(t / 900 + i));
      if (l.flicker && Math.sin(t / 97 + i * 13) > 0.93) a *= 0.3;
      for (const [k, al] of [[1, 0.16], [0.66, 0.22], [0.33, 0.35]] as const) {
        glow.globalAlpha = a * al;
        glow.fillStyle = l.color;
        glow.beginPath();
        glow.arc(l.x, l.y, Math.max(1, l.r * k), 0, 6.283);
        glow.fill();
      }
    }
    glow.globalAlpha = 1;

    // chuva
    if (this.drops.length) {
      const inside = scene.lugar === 'quarto';
      if (inside) {
        fx.save();
        fx.clip(this.skyPath);
      }
      fx.fillStyle = 'rgba(196,212,255,0.55)';
      for (const d of this.drops) {
        d.y += d.vy;
        d.x += d.vx;
        if (d.y > h) {
          d.y = -d.s;
          d.x = Math.random() * (w + 20);
        }
        for (let k = 0; k < d.s; k++) fx.fillRect(Math.round(d.x - (k * d.vx) / d.vy), Math.round(d.y - k), 1, 1);
      }
      if (!inside && !this.skyOnly) {
        fx.fillStyle = 'rgba(220,230,255,0.6)';
        for (let k = 0; k < 8; k++) fx.fillRect(Math.floor(Math.random() * w), this.horizon + 6 + Math.floor(Math.random() * (h - this.horizon - 6)), 2, 1);
      }
      if (inside) fx.restore();
    }

    // relâmpago
    if (ceu === 'tempestade') {
      if (t > this.nextBolt) {
        const path: [number, number][] = [];
        let x = 30 + Math.random() * (w - 60);
        for (let y = 0; y < this.horizon * 0.8; y += 5) {
          x += Math.round((Math.random() - 0.5) * 8);
          path.push([x, y]);
        }
        this.bolt = { until: t + 180, path };
        this.nextBolt = t + 3500 + Math.random() * 5000;
      }
      if (this.bolt && t < this.bolt.until) {
        const k = (this.bolt.until - t) / 180;
        glow.fillStyle = `rgba(235,240,255,${(0.45 * k).toFixed(2)})`;
        glow.fillRect(0, 0, w, h);
        glow.save();
        glow.clip(this.skyPath);
        glow.fillStyle = '#ffffff';
        for (let i = 1; i < this.bolt.path.length; i++) {
          const [x0, y0] = this.bolt.path[i - 1];
          const [x1, y1] = this.bolt.path[i];
          for (let s = 0; s <= 5; s++) glow.fillRect(Math.round(x0 + ((x1 - x0) * s) / 5), Math.round(y0 + ((y1 - y0) * s) / 5), 1, 1);
        }
        glow.restore();
      }
    }

    // partículas: vento, calor e humor
    const ar = scene.ar;
    const windN = ar === 'ventania' ? 32 : ar === 'brisa' ? 12 : ar === 'abafado' ? 14 : 0;
    this.bits.forEach((b, i) => {
      if (i < windN) {
        if (ar === 'abafado') {
          b.y -= 0.25;
          b.x += Math.sin(t / 600 + b.p) * 0.15;
          if (b.y < 0) b.y = h;
          glow.fillStyle = 'rgba(255,200,140,0.35)';
          glow.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
          return;
        }
        const fast = ar === 'ventania';
        b.x += fast ? 2.4 : 0.6;
        b.y += Math.sin(t / (fast ? 200 : 500) + b.p) * (fast ? 0.6 : 0.3);
        if (b.x > w + 14) {
          b.x = -14;
          b.y = Math.random() * h;
        }
        if (fast && i % 5 === 0) {
          fx.fillStyle = 'rgba(235,240,250,0.35)';
          fx.fillRect(Math.round(b.x) - 12, Math.round(b.y), 12, 1);
        } else {
          fx.fillStyle = hora === 'noite' || hora === 'madrugada' ? '#6c5a48' : '#c98a4a';
          fx.fillRect(Math.round(b.x), Math.round(b.y), 2, 1);
          fx.fillRect(Math.round(b.x) + (Math.sin(t / 150 + b.p) > 0 ? 1 : 0), Math.round(b.y) + 1, 1, 1);
        }
        return;
      }
      const humor = scene.humor;
      if (humor === 'esperanca') {
        b.y -= 0.35;
        if (b.y < 0) b.y = h;
        if (Math.sin(t / 300 + b.p) > 0) {
          glow.fillStyle = 'rgba(255,236,180,0.8)';
          glow.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
        }
      } else if (humor === 'saudade') {
        b.x += Math.sin(t / 1400 + b.p) * 0.2;
        b.y += Math.cos(t / 1700 + b.p) * 0.12;
        glow.fillStyle = 'rgba(210,190,255,0.45)';
        glow.fillRect(Math.round(b.x), Math.round(b.y), 2, 2);
      } else if (humor === 'euforia') {
        const on = Math.sin(t / 220 + b.p);
        if (on > 0.4) {
          const cols = ['#ff7ab0', '#ffd36e', '#86efc6', '#b7aef0'];
          glow.fillStyle = cols[i % cols.length];
          const x = Math.round(b.x);
          const y = Math.round(b.y);
          glow.fillRect(x - 1, y, 3, 1);
          glow.fillRect(x, y - 1, 1, 3);
        } else if (on < -0.95) {
          b.x = Math.random() * w;
          b.y = Math.random() * h;
        }
      }
    });
  }
}

/** Cor e opacidade da "gradação" do humor (aplicada por CSS com mix-blend-mode: soft-light). */
export const MOOD_GRADE: Record<string, { color: string; opacity: number; saturate: number }> = {
  melancolia: { color: '#3f5ab0', opacity: 0.45, saturate: 0.7 },
  esperanca: { color: '#f2b66d', opacity: 0.4, saturate: 1.05 },
  saudade: { color: '#8a56c4', opacity: 0.4, saturate: 0.9 },
  euforia: { color: '#ff5aa0', opacity: 0.35, saturate: 1.2 },
};
