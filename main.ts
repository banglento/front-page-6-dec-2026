// THE SUNDAY GLOBE — front page of Sunday 6 December 2026, drawn procedurally.
// Node 22, standard library only: an RGB pixel buffer, a built-in 5x7 bitmap font,
// flat vector helpers and a zlib PNG encoder. Running it twice writes byte-identical
// output (no dates, no randomness, fixed zlib level).
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Stories, as reported on 6 December 2026 (see README.md for sources):
//   LEAD  Iran says five oil tankers exploded and caught fire in the Strait of
//         Hormuz; the US is probing whether friendly fire downed its F-16 there.
//   Houthis hit a pier at Saudi Arabia's Farasan port; the Saudi-led coalition
//         struck back in Yemen and the Houthis threatened Riyadh.
//   Nidal Hasan executed by a 14-soldier firing squad at Fort Hood, Texas.
//   26 killed in a truck fire inside the Jikeng tunnel, Fujian, China.
//   MI6 chief: more than 600,000 Russian troops killed in Ukraine.
//   Nigeria: toll rises to 62 in the Plateau State village attacks.
//   Also: Australia faces high bushfire risk in a heatwave; Trump names
//         Mike Waltz White House press secretary from 1 January.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const PAPER: RGB = [248, 244, 233];
const INK: RGB = [24, 24, 24];
const RED: RGB = [168, 30, 34];
const BLUE: RGB = [43, 74, 111];
const ORANGE: RGB = [232, 110, 24];
const YELLOW: RGB = [245, 190, 40];
const GREY: RGB = [122, 118, 108];
const RULE: RGB = [186, 180, 164];
const SKY: RGB = [214, 228, 238];

type RGB = [number, number, number];

const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}

/** Filled circle. */
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) set(cx + x, cy + y, c);
  }
}

/** Filled triangle (scanline fill, integer coords). */
function tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
  const minY = Math.min(ay, by, cy);
  const maxY = Math.max(ay, by, cy);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]];
    for (const [x1, y1, x2, y2] of edges) {
      if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
        xs.push(Math.round(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      for (let x = lo; x <= hi; x++) set(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits (bit 4 = leftmost column). Uppercase only; input is
// uppercased before drawing. Lowercase letters map to their uppercase glyph.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x1f, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '•': [0, 0, 0x0e, 0x0e, 0x0e, 0, 0],
};

function textWidth(s: string, scale: number): number {
  return s.length === 0 ? 0 : s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB, align: 'left' | 'center' = 'left'): void {
  const up = s.toUpperCase();
  let ox = x;
  if (align === 'center') ox = x - Math.floor(textWidth(up, scale) / 2);
  for (let ci = 0; ci < up.length; ci++) {
    const g = FONT[up[ci]!] ?? FONT[' ']!;
    for (let row = 0; row < 7; row++) {
      const bits = g[row]!;
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          rect(ox + ci * 6 * scale + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }
}

function wrap(text: string, maxW: number, scale: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : cur + ' ' + w;
    if (textWidth(next, scale) <= maxW || cur === '') cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

function para(x: number, y: number, text: string, scale: number, c: RGB, maxW: number, lh: number): number {
  const lines = wrap(text, maxW, scale);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, scale, c));
  return y + lines.length * lh;
}

// ---------------------------------------------------------------- icons
function flame(x: number, y: number, s: number): void {
  // A small flame: outer orange, inner yellow.
  tri(x, y + 5 * s, x + 2 * s, y, x + 4 * s, y + 5 * s, ORANGE);
  tri(x + 1 * s, y + 5 * s, x + 2 * s, y + 2 * s, x + 3 * s, y + 5 * s, YELLOW);
}

function tanker(x: number, y: number, w: number, h: number): void {
  // Sea
  rect(x, y + h - 26, w, 26, BLUE);
  hline(x + 10, y + h - 18, w - 20, PAPER, 2);
  hline(x + 30, y + h - 10, w - 60, PAPER, 2);
  // Hull
  rect(x + 12, y + h - 62, w - 24, 36, INK);
  tri(x + 12, y + h - 62, x + 12, y + h - 26, x + 44, y + h - 26, INK);
  // Deck containers
  rect(x + 52, y + h - 96, 44, 34, RED);
  rect(x + 102, y + h - 88, 44, 26, BLUE);
  rect(x + 152, y + h - 96, 44, 34, [90, 110, 60]);
  rect(x + 202, y + h - 84, 40, 22, YELLOW);
  // Bridge tower, standing on the deck
  rect(x + w - 66, y + h - 118, 34, 56, PAPER);
  vline(x + w - 66, y + h - 118, 56, INK, 2);
  hline(x + w - 66, y + h - 118, 34, INK, 2);
  rect(x + w - 66, y + h - 118, 34, 8, RED);
  rect(x + w - 58, y + h - 104, 18, 8, INK);
  rect(x + w - 58, y + h - 90, 18, 8, INK);
  // Flames and smoke above the deck
  flame(x + 62, y + h - 132, 5);
  flame(x + 112, y + h - 124, 4);
  flame(x + 162, y + h - 132, 5);
  disc(x + 84, y + h - 150, 12, GREY);
  disc(x + 130, y + h - 162, 15, GREY);
  disc(x + 178, y + h - 148, 11, GREY);
}

function missile(x: number, y: number, s: number): void {
  // Horizontal missile, nose right, flame trail left.
  const by = y + 34;
  rect(x, by, 66, 12, INK);
  tri(x + 66, by - 4, x + 88, by + 6, x + 66, by + 16, RED);
  tri(x + 8, by + 12, x + 20, by + 12, x + 14, by + 24, INK);
  tri(x + 48, by - 12, x + 58, by, x + 44, by, INK);
  flame(x - 16, by - 2, 3);
  disc(x - 24, by - 12, 7, GREY);
}

function target(x: number, y: number, r: number): void {
  disc(x, y, r, PAPER);
  disc(x, y, r, RED);
  disc(x, y, Math.floor(r * 0.66), PAPER);
  disc(x, y, Math.floor(r * 0.66), INK);
  disc(x, y, Math.floor(r * 0.33), PAPER);
  disc(x, y, Math.floor(r * 0.33), RED);
  disc(x, y, Math.floor(r * 0.16), INK);
  hline(x - r - 6, y, 2 * r + 12, INK, 2);
  vline(x, y - r - 6, 2 * r + 12, INK, 2);
}

function tunnel(x: number, y: number, w: number, h: number): void {
  // Tunnel mouth: a dark half-disc arch cut into a hillside, flame inside.
  rect(x, y, w, h, [120, 118, 100]);
  const cx = x + Math.floor(w / 2);
  const base = y + h - 8;
  const r = Math.floor(w * 0.42);
  for (let dy = -r; dy <= 0; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    hline(cx - half, base + dy, half * 2, INK);
  }
  flame(cx - 12, base - 46, 5);
  disc(cx - 20, base - 62, 9, GREY);
  disc(cx + 16, base - 70, 11, GREY);
  // Road dashes
  hline(x + 8, y + h - 4, 18, YELLOW, 3);
  hline(x + w - 26, y + h - 4, 18, YELLOW, 3);
}

function bars(x: number, y: number, w: number, h: number): void {
  // Rising bars, tallest in red: a toll that keeps climbing.
  const bw = Math.floor(w / 5);
  const hs = [0.35, 0.55, 0.75, 1.0];
  for (let i = 0; i < 4; i++) {
    const bh = Math.floor(h * hs[i]!);
    rect(x + i * (bw + 6), y + h - bh, bw, bh, i === 3 ? RED : BLUE);
  }
  hline(x, y + h, w, INK, 2);
}

function houses(x: number, y: number, w: number, h: number): void {
  // Two village houses, one burning.
  rect(x + 6, y + h - 34, 52, 34, BLUE);
  tri(x + 2, y + h - 34, x + 32, y + h - 58, x + 62, y + h - 34, RED);
  rect(x + 24, y + h - 18, 14, 18, PAPER);
  rect(x + w - 62, y + h - 30, 48, 30, [90, 110, 60]);
  tri(x + w - 66, y + h - 30, x + w - 38, y + h - 52, x + w - 10, y + h - 30, INK);
  flame(x + w - 46, y + h - 66, 4);
  disc(x + w - 60, y + h - 78, 8, GREY);
}

// ---------------------------------------------------------------- layout
const MX = 40; // margin
const CW = W - 2 * MX; // 944

// Top line
drawText(W / 2, 28, 'WORLD EDITION - THE NEWS IN ONE PAGE', 2, GREY, 'center');
hline(MX, 52, CW, RULE, 2);

// Masthead
drawText(W / 2, 62, 'THE SUNDAY GLOBE', 7, INK, 'center');
hline(MX, 122, CW, INK, 5);
hline(MX, 132, CW, INK, 2);

// Dateline
drawText(W / 2, 142, 'SUNDAY 6 DECEMBER 2026', 2, RED, 'center');

// ---- Lead story: Hormuz tankers
const LY = 176;
drawText(MX, LY, 'LEAD STORY - THE STRAIT OF HORMUZ', 2, RED);
drawText(MX, LY + 26, 'FIVE TANKERS', 5, INK);
drawText(MX, LY + 66, 'BURN IN HORMUZ', 5, INK);
const deckEnd = para(
  MX,
  LY + 116,
  'Iran says five oil tankers exploded and caught fire in the Strait of Hormuz. The US is probing whether friendly fire brought down its F-16 there.',
  2,
  INK,
  560,
  18,
);
para(MX, deckEnd + 6, 'Tehran claims the ships broke its rules. The claims are unverified.', 2, GREY, 560, 18);
tanker(640, LY + 6, 344, 210);
hline(MX, LY + 226, CW, INK, 3);

// ---- Two-column grid, row B
function story(
  x: number,
  y: number,
  w: number,
  kicker: string,
  head: string[],
  body: string,
  icon: (ix: number, iy: number) => void,
): void {
  drawText(x, y, kicker, 2, RED);
  const iw = 118;
  const tw = w - iw - 14;
  let hy = y + 24;
  for (const ln of head) {
    drawText(x, hy, ln, 3, INK);
    hy += 26;
  }
  para(x, hy + 4, body, 2, INK, tw, 17);
  icon(x + w - iw, y + 22);
}

const B1Y = 428;
story(
  MX,
  B1Y,
  456,
  'YEMEN - SAUDI ARABIA',
  ['HOUTHIS HIT', 'SAUDI PORT'],
  "A missile struck a pier at Farasan port. The Saudi-led coalition hit back in Yemen, and the Houthis threatened Riyadh.",
  (ix, iy) => missile(ix + 10, iy + 46, 6),
);
story(
  MX + 488,
  B1Y,
  456,
  'UNITED STATES',
  ['FIRING SQUAD', 'AT FORT HOOD'],
  "Nidal Hasan, who killed 13 people in 2009, was executed by a 14-soldier firing squad - the US military's first since the Second World War.",
  (ix, iy) => target(ix + 56, iy + 44, 34),
);
hline(MX, B1Y + 168, CW, RULE, 2);

// ---- Row C
const C1Y = 616;
story(
  MX,
  C1Y,
  456,
  'CHINA',
  ['26 DIE IN CHINA', 'TUNNEL FIRE'],
  'A truck caught fire in the Jikeng tunnel in Fujian. Smoke trapped a bus behind it, and most of the dead were its passengers.',
  (ix, iy) => tunnel(ix, iy + 6, 118, 84),
);
story(
  MX + 488,
  C1Y,
  456,
  'UKRAINE - RUSSIA',
  ['MI6: 600,000', 'RUSSIANS KILLED'],
  "Britain's spy chief says more than 600,000 Russian troops have died in Ukraine, with 1.6 million casualties in all.",
  (ix, iy) => bars(ix + 6, iy + 10, 106, 76),
);
hline(MX, C1Y + 168, CW, INK, 3);

// ---- Nigeria strip
const NY = 804;
drawText(MX, NY, 'NIGERIA', 2, RED);
drawText(MX, NY + 26, 'TOLL RISES TO 62 IN PLATEAU ATTACKS', 3, INK);
para(
  MX,
  NY + 58,
  'Gunmen attacked villages in Barkin Ladi. Community groups count 62 dead, with thousands displaced, weeks before Nigeria votes on 16 January.',
  2,
  INK,
  800,
  17,
);
houses(856, NY + 8, 128, 92);
hline(MX, NY + 100, CW, RULE, 2);

// ---- Also strip
const AY = 922;
drawText(
  MX,
  AY,
  'ALSO: AUSTRALIA FACES BUSHFIRE RISK IN HEATWAVE  •  WALTZ NAMED PRESS SECRETARY',
  2,
  INK,
);
hline(MX, AY + 22, CW, INK, 2);

// ---- Footer
drawText(W / 2, 962, 'THE SUNDAY GLOBE - SUNDAY 6 DECEMBER 2026', 2, GREY, 'center');

// ---------------------------------------------------------------- PNG out
function crc32(buf: Buffer): number {
  let table = (crc32 as unknown as { t?: Int32Array }).t;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    (crc32 as unknown as { t?: Int32Array }).t = table;
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePNG());
