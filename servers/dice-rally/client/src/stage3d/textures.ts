import * as THREE from 'three';
import type { Tile } from '../types';

/** 게임판에 쓰는 재질 그림을 모두 코드로 그립니다(외부 이미지 없음). */

const FONT = '"Jua", "Noto Sans KR", sans-serif';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D];
}

export function toTexture(c: HTMLCanvasElement, srgb = true, repeat?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// ---- 잡음 ----

function makeNoise(seed: number) {
  const size = 256;
  const g = new Float32Array(size * size);
  let s = seed;
  for (let i = 0; i < g.length; i++) {
    s = (s * 16807) % 2147483647;
    g[i] = s / 2147483647;
  }
  const at = (x: number, y: number) => g[((y % size) + size) % size * size + (((x % size) + size) % size)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const n = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = smooth(x - xi);
    const v = smooth(y - yi);
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
  };
  return (x: number, y: number, oct = 3) => {
    let sum = 0;
    let amp = 0.5;
    let tot = 0;
    for (let i = 0; i < oct; i++) {
      sum += n(x, y) * amp;
      tot += amp;
      amp *= 0.5;
      x *= 2.03;
      y *= 2.03;
    }
    return sum / tot;
  };
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** 나뭇결: 색과 요철을 함께 만듭니다. planks가 있으면 널빤지로 나눕니다. */
export function woodTextures(opts: { size?: number; dark: RGB; light: RGB; planks?: number; seed?: number; repeat?: [number, number] }) {
  const size = opts.size ?? 1024;
  const noise = makeNoise(opts.seed ?? 7);
  const [c, x] = canvas(size, size);
  const [b, bx] = canvas(size, size);
  const img = x.createImageData(size, size);
  const bump = bx.createImageData(size, size);
  const planks = opts.planks ?? 0;
  const plankH = planks ? size / planks : size;
  for (let j = 0; j < size; j++) {
    const p = Math.floor(j / plankH);
    const inPlank = (j % plankH) / plankH;
    const tone = planks ? 0.82 + noise(p * 13.7 + 3, 5, 1) * 0.36 : 1;
    const shift = p * 41.3;
    for (let i = 0; i < size; i++) {
      const u = i / size;
      const v = j / size;
      const warp = noise(u * 3 + shift, v * 7 + shift, 3);
      const rings = Math.sin((v * 34 + warp * 15 + shift) * 1.7);
      const fine = noise(u * 9 + shift, v * 190, 2);
      const pore = noise(u * 26, v * 420 + shift, 1);
      let t = 0.5 + rings * 0.2 + (fine - 0.5) * 0.62;
      if (pore > 0.8) t -= (pore - 0.8) * 1.5;
      let edge = 0;
      if (planks) {
        const d = Math.min(inPlank, 1 - inPlank) * plankH;
        if (d < 3.2) edge = 1 - d / 3.2;
      }
      const col = mix(opts.dark, opts.light, Math.max(0, Math.min(1, t)));
      const k = (j * size + i) * 4;
      const m = tone * (1 - edge * 0.75);
      img.data[k] = col[0] * m;
      img.data[k + 1] = col[1] * m;
      img.data[k + 2] = col[2] * m;
      img.data[k + 3] = 255;
      const h = Math.max(0, 130 + (t - 0.5) * 120 - edge * 130);
      bump.data[k] = bump.data[k + 1] = bump.data[k + 2] = h;
      bump.data[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  bx.putImageData(bump, 0, 0);
  return { map: toTexture(c, true, opts.repeat ?? [1, 1]), bump: toTexture(b, false, opts.repeat ?? [1, 1]) };
}

/** 펠트(모직 천) */
export function feltTextures(color: RGB) {
  const size = 512;
  const noise = makeNoise(31);
  const [c, x] = canvas(size, size);
  const [b, bx] = canvas(size, size);
  const img = x.createImageData(size, size);
  const bump = bx.createImageData(size, size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const f = noise(i * 0.55, j * 0.55, 2) * 0.55 + noise(i * 0.05, j * 0.05, 2) * 0.45;
      const m = 0.72 + f * 0.56;
      const k = (j * size + i) * 4;
      img.data[k] = color[0] * m;
      img.data[k + 1] = color[1] * m;
      img.data[k + 2] = color[2] * m;
      img.data[k + 3] = 255;
      bump.data[k] = bump.data[k + 1] = bump.data[k + 2] = f * 255;
      bump.data[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  bx.putImageData(bump, 0, 0);
  return { map: toTexture(c, true, [3, 2]), bump: toTexture(b, false, [3, 2]) };
}

/** 종이 결을 덧입힙니다. */
function paperGrain(x: CanvasRenderingContext2D, w: number, h: number, strength = 12, seed = 3) {
  const img = x.getImageData(0, 0, w, h);
  let s = seed * 7919;
  for (let k = 0; k < img.data.length; k += 4) {
    s = (s * 16807) % 2147483647;
    const linen = ((((k / 4) % w) % 4 < 2 ? 1 : -1) + (Math.floor(k / 4 / w) % 4 < 2 ? 1 : -1)) * strength * 0.12;
    const n = (s / 2147483647 - 0.5) * strength + linen;
    img.data[k] += n;
    img.data[k + 1] += n;
    img.data[k + 2] += n;
  }
  x.putImageData(img, 0, 0);
}

function roundRect(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) {
  x.beginPath();
  x.roundRect(l, t, w, h, r);
}

function shade(hex: string, amt: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl, THREE.SRGBColorSpace);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)), THREE.SRGBColorSpace);
  return `#${c.getHexString(THREE.SRGBColorSpace)}`;
}

export type IconMap = Partial<Record<Tile['type'], HTMLImageElement>>;

/** 칸 윗면 인쇄 */
export function tileTexture(tile: Tile, icons: IconMap, w = 512, h = 424): THREE.CanvasTexture {
  const [c, x] = canvas(w, h);
  const start = tile.type === 'start';
  const base = tile.color;
  const g = x.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.5, w * 0.62);
  g.addColorStop(0, shade(base, 0.17));
  g.addColorStop(0.62, base);
  g.addColorStop(1, shade(base, -0.13));
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);

  // 햇살 무늬
  x.save();
  x.translate(w / 2, h * 0.42);
  x.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 14; i++) {
    x.rotate((Math.PI * 2) / 14);
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(w, -w * 0.11);
    x.lineTo(w, w * 0.11);
    x.fill();
  }
  x.restore();

  // 금박 테두리
  const gold = x.createLinearGradient(0, 0, w, h);
  gold.addColorStop(0, '#fff1b8');
  gold.addColorStop(0.35, '#d9a441');
  gold.addColorStop(0.6, '#fff0b0');
  gold.addColorStop(1, '#b97a1e');
  x.strokeStyle = gold;
  x.lineWidth = 9;
  roundRect(x, 17, 17, w - 34, h - 34, 26);
  x.stroke();
  x.strokeStyle = 'rgba(40,20,10,0.35)';
  x.lineWidth = 2;
  roundRect(x, 24, 24, w - 48, h - 48, 20);
  x.stroke();

  // 크림색 원판 + 그림
  const cy = h * 0.4;
  const r = h * 0.275;
  x.save();
  x.shadowColor = 'rgba(30,10,0,0.45)';
  x.shadowBlur = 18;
  x.shadowOffsetY = 7;
  x.fillStyle = '#fff8e6';
  x.beginPath();
  x.arc(w / 2, cy, r, 0, Math.PI * 2);
  x.fill();
  x.restore();
  x.strokeStyle = gold;
  x.lineWidth = 7;
  x.beginPath();
  x.arc(w / 2, cy, r, 0, Math.PI * 2);
  x.stroke();
  const icon = icons[tile.type];
  if (icon) x.drawImage(icon, w / 2 - r * 0.76, cy - r * 0.76, r * 1.52, r * 1.52);

  // 이름표
  const label = start ? '출발 · 완주' : tile.shortTitle;
  const ly = h * 0.835;
  x.fillStyle = '#1f0f26';
  roundRect(x, 36, ly - 44, w - 72, 86, 22);
  x.fill();
  x.strokeStyle = gold;
  x.lineWidth = 3;
  x.stroke();
  x.fillStyle = '#fffaf0';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let fs = 70;
  do {
    x.font = `${fs}px ${FONT}`;
    fs -= 2;
  } while (x.measureText(label).width > w - 110 && fs > 20);
  x.fillText(label, w / 2, ly + 1);

  // 번호
  x.fillStyle = '#fff8e6';
  x.strokeStyle = gold;
  x.lineWidth = 4;
  x.beginPath();
  x.arc(70, 68, 40, 0, Math.PI * 2);
  x.fill();
  x.stroke();
  x.fillStyle = '#3b2440';
  x.font = `${start ? 36 : 52}px ${FONT}`;
  x.fillText(start ? 'GO' : String(tile.index), 70, 72);

  paperGrain(x, w, h, 11, tile.index + 2);
  return toTexture(c);
}

/** 게임판 바탕 인쇄: 낡은 모험 지도 */
export function boardTexture(w: number, h: number): THREE.CanvasTexture {
  const px = 1536;
  const py = Math.round((px * h) / w);
  const [c, x] = canvas(px, py);
  const noise = makeNoise(77);
  // 바다빛 종이
  const img = x.createImageData(px, py);
  for (let j = 0; j < py; j++) {
    for (let i = 0; i < px; i++) {
      const u = i / px - 0.5;
      const v = j / py - 0.5;
      const n = noise(i / 90, j / 90, 4);
      const vig = 1 - (u * u + v * v) * 0.9;
      const land = noise(i / 210 + 9, j / 210 + 4, 4);
      const isLand = land > 0.545;
      const coast = Math.abs(land - 0.545) < 0.008;
      const col: RGB = coast ? [120, 92, 48] : isLand ? [214 + n * 30, 190 + n * 30, 128 + n * 30] : [46 + n * 44, 118 + n * 40, 124 + n * 34];
      const ripple = !isLand && Math.sin(land * 170) > 0.93 ? 14 : 0;
      const k = (j * px + i) * 4;
      img.data[k] = (col[0] + ripple) * vig;
      img.data[k + 1] = (col[1] + ripple) * vig;
      img.data[k + 2] = (col[2] + ripple) * vig;
      img.data[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);

  const cx = px / 2;
  const cyy = py / 2;
  // 나침반
  const compass = (ox: number, oy: number, R: number) => {
    x.save();
    x.translate(ox, oy);
    x.globalAlpha = 0.85;
    x.strokeStyle = '#4a2f16';
    x.lineWidth = 3;
    [R, R * 0.86, R * 0.4].forEach((r) => {
      x.beginPath();
      x.arc(0, 0, r, 0, Math.PI * 2);
      x.stroke();
    });
    for (let i = 0; i < 8; i++) {
      const L = i % 2 ? R * 0.6 : R * 1.12;
      x.save();
      x.rotate((i * Math.PI) / 4);
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(0, -L);
        x.lineTo(s * R * 0.14, -R * 0.16);
        x.lineTo(0, 0);
        x.closePath();
        x.fillStyle = s < 0 ? '#7a2e1d' : '#f3dfae';
        x.fill();
        x.stroke();
      }
      x.restore();
    }
    x.restore();
  };
  compass(px * 0.232, py * 0.32, py * 0.062);
  compass(px * 0.768, py * 0.68, py * 0.062);

  // 점선 항로
  x.strokeStyle = 'rgba(122,46,29,0.75)';
  x.lineWidth = 7;
  x.setLineDash([22, 18]);
  x.beginPath();
  x.moveTo(px * 0.2, py * 0.7);
  x.bezierCurveTo(px * 0.3, py * 0.86, px * 0.6, py * 0.83, px * 0.81, py * 0.3);
  x.stroke();
  x.setLineDash([]);

  // 제목
  const title = (ty: number, size: number) => {
    x.font = `${size}px ${FONT}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.strokeStyle = '#33190c';
    x.lineWidth = size * 0.26;
    x.strokeText('주사위 랠리', cx, ty + size * 0.07);
    x.strokeText('주사위 랠리', cx, ty);
    const g = x.createLinearGradient(0, ty - size / 2, 0, ty + size / 2);
    g.addColorStop(0, '#fff6c9');
    g.addColorStop(0.5, '#ffd24a');
    g.addColorStop(0.52, '#f2ab25');
    g.addColorStop(1, '#ffe48a');
    x.fillStyle = g;
    x.fillText('주사위 랠리', cx, ty);
  };
  title(py * 0.213, py * 0.074);

  // 가운데 트레이 둘레 장식
  x.strokeStyle = 'rgba(255,226,150,0.8)';
  x.lineWidth = 5;
  roundRect(x, px * 0.152, py * 0.152, px * 0.696, py * 0.696, 26);
  x.stroke();
  x.lineWidth = 2;
  roundRect(x, px * 0.159, py * 0.161, px * 0.682, py * 0.678, 22);
  x.stroke();
  void cyy;
  paperGrain(x, px, py, 14, 9);
  return toTexture(c);
}

const PIPS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
  6: [[0.29, 0.24], [0.71, 0.24], [0.29, 0.5], [0.71, 0.5], [0.29, 0.76], [0.71, 0.76]],
};

/** 주사위 한 면(색 + 파인 눈 요철) */
export function dieFace(value: number, golden: boolean) {
  const s = 256;
  const [c, x] = canvas(s, s);
  const [b, bx] = canvas(s, s);
  x.fillStyle = golden ? '#f3c14b' : '#fbf6ea';
  x.fillRect(0, 0, s, s);
  bx.fillStyle = '#fff';
  bx.fillRect(0, 0, s, s);
  const r = value === 1 ? 37 : 24;
  for (const [u, v] of PIPS[value]) {
    const px = u * s;
    const py = v * s;
    const col = value === 1 ? ['#8d0f1f', '#d8233a'] : golden ? ['#3a1d05', '#6b3a10'] : ['#120d1c', '#3a3050'];
    const g = x.createRadialGradient(px, py + r * 0.4, 2, px, py, r);
    g.addColorStop(0, col[1]);
    g.addColorStop(1, col[0]);
    x.fillStyle = g;
    x.beginPath();
    x.arc(px, py, r, 0, Math.PI * 2);
    x.fill();
    const h = bx.createRadialGradient(px, py, r * 0.2, px, py, r * 1.1);
    h.addColorStop(0, '#000');
    h.addColorStop(0.75, '#333');
    h.addColorStop(1, '#fff');
    bx.fillStyle = h;
    bx.beginPath();
    bx.arc(px, py, r * 1.1, 0, Math.PI * 2);
    bx.fill();
  }
  return { map: toTexture(c), bump: toTexture(b, false) };
}

/** 카드 더미 뒷면 */
export function cardBack(color: string, icon: HTMLImageElement | undefined, label: string): THREE.CanvasTexture {
  const [w, h] = [256, 352];
  const [c, x] = canvas(w, h);
  x.fillStyle = '#fff8e6';
  x.fillRect(0, 0, w, h);
  x.fillStyle = color;
  roundRect(x, 14, 14, w - 28, h - 28, 18);
  x.fill();
  x.save();
  x.clip();
  x.strokeStyle = 'rgba(255,255,255,0.22)';
  x.lineWidth = 3;
  for (let i = -h; i < w + h; i += 22) {
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i + h, h);
    x.moveTo(i + h, 0);
    x.lineTo(i, h);
    x.stroke();
  }
  x.restore();
  x.fillStyle = '#fff8e6';
  x.beginPath();
  x.arc(w / 2, h * 0.43, 70, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = '#d9a441';
  x.lineWidth = 6;
  x.stroke();
  if (icon) x.drawImage(icon, w / 2 - 50, h * 0.43 - 50, 100, 100);
  x.fillStyle = '#fffaf0';
  x.font = `44px ${FONT}`;
  x.textAlign = 'center';
  x.fillText(label, w / 2, h * 0.84);
  paperGrain(x, w, h, 10);
  return toTexture(c);
}

export function rouletteTexture(colors: string[]): THREE.CanvasTexture {
  const s = 256;
  const [c, x] = canvas(s, s);
  colors.forEach((col, i) => {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(s / 2, s / 2);
    x.arc(s / 2, s / 2, s / 2, (i * Math.PI * 2) / colors.length, ((i + 1) * Math.PI * 2) / colors.length);
    x.fill();
    x.strokeStyle = '#fff3c4';
    x.lineWidth = 3;
    x.stroke();
  });
  return toTexture(c);
}

/** 둥근 빛(발광·먼지 입자) */
export function glowTexture(): THREE.CanvasTexture {
  const s = 128;
  const [c, x] = canvas(s, s);
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  return toTexture(c);
}

/** 빛나는 고리 */
export function ringTexture(): THREE.CanvasTexture {
  const s = 256;
  const [c, x] = canvas(s, s);
  const g = x.createRadialGradient(s / 2, s / 2, s * 0.28, s / 2, s / 2, s * 0.5);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  return toTexture(c);
}

/** 칸 둘레에 번지는 빛(안쪽이 빈 네모) */
export function frameGlowTexture(): THREE.CanvasTexture {
  const s = 256;
  const [c, x] = canvas(s, s);
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = `rgba(255,255,255,${0.09 * (1 - i / 26)})`;
    x.lineWidth = 6 + i * 1.7;
    roundRect(x, 34, 34, s - 68, s - 68, 24);
    x.stroke();
  }
  return toTexture(c);
}

/** 위로 뜨는 점수 글씨 */
export function textSprite(text: string, color: string, stroke = '#2a1420'): THREE.Sprite {
  const [c, x] = canvas(512, 192);
  x.font = `118px ${FONT}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.strokeStyle = stroke;
  x.lineWidth = 30;
  x.strokeText(text, 256, 100);
  x.strokeStyle = '#fff';
  x.lineWidth = 12;
  x.strokeText(text, 256, 100);
  x.fillStyle = color;
  x.fillText(text, 256, 100);
  const m = new THREE.SpriteMaterial({ map: toTexture(c), transparent: true, depthTest: false, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.scale.set(2, 0.75, 1);
  s.renderOrder = 20;
  return s;
}
