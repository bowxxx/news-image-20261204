// Friday 4 December 2026 — The World in One Day.
// A newspaper front page drawn from scratch in code: no network, no image
// assets, standard library only. Every run writes the same bytes to
// $MAKEFUN_OUTPUT_DIR/entry.png (or /output/entry.png in the grader).

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const W = 1024;
const H = 1024;
type RGB = [number, number, number];

const INK: RGB = [20, 18, 16];
const PAPER: RGB = [247, 241, 227];
const RED: RGB = [178, 34, 27];
const NAVY: RGB = [24, 52, 92];
const TEAL: RGB = [16, 105, 104];
const OCHRE: RGB = [196, 122, 18];
const PLUM: RGB = [104, 44, 92];
const GREEN: RGB = [46, 110, 52];
const SKY: RGB = [126, 184, 216];
const SEA: RGB = [26, 92, 140];
const SUN: RGB = [240, 160, 32];
const WHITE: RGB = [255, 252, 244];
const GREY: RGB = [96, 90, 80];

const px = new Uint8Array(W * H * 3);

function put(x: number, y: number, c: RGB): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = Math.max(0, Math.round(y)); j < Math.min(H, Math.round(y + h)); j++) {
    for (let i = Math.max(0, Math.round(x)); i < Math.min(W, Math.round(x + w)); i++) put(i, j, c);
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let j = Math.floor(cy - r); j <= cy + r; j++) {
    for (let i = Math.floor(cx - r); i <= cx + r; i++) {
      if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) put(i, j, c);
    }
  }
}

function ring(cx: number, cy: number, r: number, thick: number, c: RGB): void {
  for (let j = Math.floor(cy - r - thick); j <= cy + r + thick; j++) {
    for (let i = Math.floor(cx - r - thick); i <= cx + r + thick; i++) {
      const d = Math.sqrt((i - cx) * (i - cx) + (j - cy) * (j - cy));
      if (Math.abs(d - r) <= thick / 2) put(i, j, c);
    }
  }
}

function line(x1: number, y1: number, x2: number, y2: number, thick: number, c: RGB): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2));
  for (let s = 0; s <= steps; s++) {
    disc(x1 + ((x2 - x1) * s) / steps, y1 + ((y2 - y1) * s) / steps, thick / 2, c);
  }
}

function poly(points: [number, number][], c: RGB): void {
  let minY = H;
  let maxY = 0;
  for (const p of points) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const hits: number[] = [];
    for (let k = 0; k < points.length; k++) {
      const a = points[k]!;
      const b = points[(k + 1) % points.length]!;
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        hits.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    hits.sort((m, n) => m - n);
    for (let k = 0; k + 1 < hits.length; k += 2) rect(hits[k]!, y, hits[k + 1]! - hits[k]!, 1, c);
  }
}

function outline(points: [number, number][], thick: number, c: RGB): void {
  for (let k = 0; k < points.length; k++) {
    const a = points[k]!;
    const b = points[(k + 1) % points.length]!;
    line(a[0], a[1], b[0], b[1], thick, c);
  }
}

// A small stroke font of my own: each glyph is polylines on a 4-by-6 grid,
// strokes separated by |. Drawn thick, it stays clean at poster sizes.
const GLYPHS: Record<string, string> = {
  A: '0,6 2,0 4,6|0.9,4 3.1,4',
  B: '0,0 0,6|0,0 2.5,0 3.5,0.8 3.5,2.2 2.5,3 0,3|0,3 2.7,3 3.8,3.9 3.8,5.1 2.7,6 0,6',
  C: '3.8,1.2 2.8,0.2 1.4,0.2 0.4,1.2 0.4,4.8 1.4,5.8 2.8,5.8 3.8,4.8',
  D: '0,0 0,6|0,0 2.2,0 3.8,1.5 3.8,4.5 2.2,6 0,6',
  E: '3.8,0 0,0 0,6 3.8,6|0,3 3,3',
  F: '3.8,0 0,0 0,6|0,3 3,3',
  G: '3.8,1.2 2.8,0.2 1.4,0.2 0.4,1.2 0.4,4.8 1.4,5.8 3,5.8 3.9,4.9 3.9,3.4 2.4,3.4',
  H: '0,0 0,6|4,0 4,6|0,3 4,3',
  I: '2,0 2,6|0.8,0 3.2,0|0.8,6 3.2,6',
  J: '3.8,0 3.8,4.8 2.8,5.9 1.2,5.9 0.3,4.9',
  K: '0,0 0,6|3.8,0 0.4,3.2|1.2,2.6 3.9,6',
  L: '0,0 0,6 3.8,6',
  M: '0,6 0,0 2,3 4,0 4,6',
  N: '0,6 0,0 4,6 4,0',
  'Ñ': '0,6 0,0 4,6 4,0|0.5,-0.55 1.4,-1.05 2.6,-0.45 3.5,-0.95',
  O: '2,0 3.4,0.5 4,2 4,4 3.4,5.5 2,6 0.6,5.5 0,4 0,2 0.6,0.5 2,0',
  P: '0,6 0,0 2.7,0 3.8,1 3.8,2.4 2.7,3.3 0,3.3',
  Q: '2,0 3.4,0.5 4,2 4,4 3.4,5.5 2,6 0.6,5.5 0,4 0,2 0.6,0.5 2,0|2.6,4.2 4.2,6.2',
  R: '0,6 0,0 2.7,0 3.8,1 3.8,2.4 2.7,3.3 0,3.3|2.2,3.3 4,6',
  S: '3.8,1 2.8,0.1 1.2,0.2 0.4,1.1 0.6,2.4 3.4,3.6 3.8,4.9 2.8,5.9 1.1,5.8 0.2,5',
  T: '0,0 4,0|2,0 2,6',
  U: '0,0 0,4.6 0.8,5.7 3.2,5.7 4,4.6 4,0',
  V: '0,0 2,6 4,0',
  W: '0,0 0.9,6 2,2.4 3.1,6 4,0',
  X: '0,0 4,6|4,0 0,6',
  Y: '0,0 2,2.8 4,0|2,2.8 2,6',
  Z: '0,0 4,0 0,6 4,6',
  '0': '2,0 3.4,0.5 4,2 4,4 3.4,5.5 2,6 0.6,5.5 0,4 0,2 0.6,0.5 2,0',
  '1': '1.2,1 2.4,0 2.4,6|1,6 3.6,6',
  '2': '0.4,1.2 1.2,0.2 2.9,0.2 3.8,1.2 3.6,2.6 0,6 4,6',
  '3': '0.4,0.8 1.4,0 2.8,0 3.7,1 3,2.6 1.8,3|1.8,3 3.1,3.4 3.8,4.6 2.9,5.9 1.2,5.9 0.3,5',
  '4': '2.8,6 2.8,0 0,4.2 4,4.2',
  '5': '3.8,0 0.6,0 0.5,2.6 2.8,2.4 3.8,3.4 3.6,5 2.6,6 0.8,5.8 0.2,4.9',
  '6': '3.6,0.9 2.4,0.1 1,0.8 0.3,2.6 0.3,4.7 1.2,5.9 2.9,5.9 3.8,4.9 3.6,3.6 2.6,2.9 0.5,3.2',
  '7': '0,0 4,0 1.8,6',
  '8': '2,3 0.8,2.6 0.5,1.2 1.3,0.1 2.8,0.1 3.6,1.2 3.2,2.6 2,3 3.4,3.6 3.8,5 2.9,6 1.2,6 0.3,5 0.7,3.6 2,3',
  '9': '0.4,5.1 1.6,5.9 3,5.2 3.7,3.4 3.7,1.3 2.8,0.1 1.1,0.1 0.2,1.1 0.4,2.4 1.4,3.1 3.5,2.8',
  '.': '2,5.8 2,6',
  ',': '2.2,5.2 1.8,6.4',
  ':': '2,1.6 2,1.9|2,4.6 2,4.9',
  ';': '2,1.6 2,1.9|2.2,4.4 1.8,5.8',
  "'": '2.4,0 2,1.2',
  '-': '0.6,3 3.4,3',
  '/': '0.4,6 3.6,0',
  '%': '0.2,1 1,0.2 1.8,1 1,1.8 0.2,1|3.6,0 0.4,6|2.2,5 3,4.2 3.8,5 3,5.8 2.2,5',
  '+': '2,1 2,5|0.5,3 3.5,3',
  $: '3.8,1 2.8,0.1 1.2,0.2 0.4,1.1 0.6,2.4 3.4,3.6 3.8,4.9 2.8,5.9 1.1,5.8 0.2,5|2,-0.4 2,6.4',
  '&': '3.6,5.6 1,3.4 0.6,1.6 1.4,0.2 2.6,0.6 2.4,2 0.4,4.4 0.8,5.8 2.4,5.8 4,4',
  '(': '3,0 1.6,1 1.2,3 1.6,5 3,6',
  ')': '1,0 2.4,1 2.8,3 2.4,5 1,6',
  '!': '2,0 2,4.2|2,5.8 2,6',
  '?': '0.4,1.1 1.2,0.1 2.9,0.1 3.7,1.1 3.4,2.4 2,3.2 2,4.2|2,5.8 2,6',
  '°': '2,0.2 2.9,0.6 2.9,1.5 2,1.9 1.1,1.5 1.1,0.6 2,0.2',
  '•': '2,2.4 2,3.6',
  '·': '2,2.4 2,3.6',
};

function textWidth(s: string, size: number): number {
  return s.length === 0 ? 0 : s.length * size * 0.74 - size * 0.08;
}

// Draws one line of uppercase text; (x, y) is the top-left of the cap height.
function text(s: string, x: number, y: number, size: number, c: RGB, bold = false): void {
  const unit = size / 6;
  const thick = Math.max(1.6, size * (bold ? 0.13 : 0.095));
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const glyph = GLYPHS[ch];
    if (glyph) {
      for (const stroke of glyph.split('|')) {
        const pts = stroke.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
        for (let k = 0; k + 1 < pts.length; k++) {
          line(cx + pts[k]![0] * unit, y + pts[k]![1] * unit, cx + pts[k + 1]![0] * unit, y + pts[k + 1]![1] * unit, thick, c);
        }
        if (pts.length === 1) disc(cx + pts[0]![0] * unit, y + pts[0]![1] * unit, thick / 2, c);
      }
    }
    cx += size * 0.74;
  }
}

function textCentered(s: string, cx: number, y: number, size: number, c: RGB, bold = false): void {
  text(s, cx - textWidth(s, size) / 2, y, size, c, bold);
}

function wrap(s: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of s.split(' ')) {
    const trial = cur === '' ? word : `${cur} ${word}`;
    if (textWidth(trial, size) <= maxWidth || cur === '') cur = trial;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// Returns the y just below the last line drawn.
function paragraph(s: string, x: number, y: number, size: number, maxWidth: number, c: RGB, leading = 1.32): number {
  let cy = y;
  for (const ln of wrap(s, size, maxWidth)) {
    text(ln, x, cy, size, c);
    cy += size * leading;
  }
  return cy;
}

// ---- PNG encoding (RGB, filter 0 rows, zlib from the standard library) ----

const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let v = n;
  for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
  CRC_TABLE[n] = v;
}

function crc32(buf: Buffer): number {
  let v = 0xffffffff;
  for (const byte of buf) v = CRC_TABLE[(v ^ byte) & 0xff]! ^ (v >>> 8);
  return (v ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}

function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- small original spot illustrations, one per story ----

function iconParliament(x: number, y: number, c: RGB): void {
  poly([[x, y + 16], [x + 34, y], [x + 68, y + 16]], c);
  for (let k = 0; k < 4; k++) rect(x + 6 + k * 17, y + 22, 7, 30, c);
  rect(x - 2, y + 56, 72, 6, c);
  ring(x + 34, y + 9, 4, 3, PAPER);
}

function iconBurningBlock(x: number, y: number, c: RGB): void {
  rect(x + 8, y + 18, 52, 44, c);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) rect(x + 15 + k * 16, y + 26 + r * 13, 8, 8, PAPER);
  poly([[x + 34, y - 6], [x + 46, y + 12], [x + 38, y + 20], [x + 30, y + 12], [x + 24, y + 18]], SUN);
  poly([[x + 34, y + 2], [x + 41, y + 14], [x + 34, y + 19], [x + 28, y + 14]], RED);
}

function iconChip(x: number, y: number, c: RGB): void {
  rect(x + 14, y + 10, 42, 42, c);
  rect(x + 25, y + 21, 20, 20, PAPER);
  for (let k = 0; k < 4; k++) {
    rect(x + 19 + k * 11, y, 4, 10, c);
    rect(x + 19 + k * 11, y + 52, 4, 10, c);
    rect(x + 2, y + 15 + k * 11, 12, 4, c);
    rect(x + 56, y + 15 + k * 11, 12, 4, c);
  }
}

function iconTentFlood(x: number, y: number, c: RGB): void {
  poly([[x + 4, y + 42], [x + 34, y + 6], [x + 64, y + 42]], c);
  poly([[x + 26, y + 42], [x + 34, y + 24], [x + 42, y + 42]], PAPER);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 68; i++) {
      const wy = y + 48 + r * 10 + Math.sin((i / 68) * Math.PI * 4 + r) * 3;
      disc(x + i, wy, 2.6, SEA);
    }
  }
}

function iconChurch(x: number, y: number, c: RGB): void {
  poly([[x + 8, y + 62], [x + 8, y + 34], [x + 34, y + 18], [x + 60, y + 34], [x + 60, y + 62]], c);
  rect(x + 31, y - 2, 6, 20, c);
  rect(x + 24, y + 4, 20, 6, c);
  poly([[x + 27, y + 62], [x + 27, y + 44], [x + 34, y + 38], [x + 41, y + 44], [x + 41, y + 62]], PAPER);
}

function iconKnight(x: number, y: number, c: RGB): void {
  poly(
    [
      [x + 14, y + 62], [x + 14, y + 34], [x + 6, y + 22], [x + 18, y + 12], [x + 26, y + 2],
      [x + 34, y + 10], [x + 48, y + 16], [x + 54, y + 34], [x + 54, y + 62],
    ],
    c,
  );
  disc(x + 30, y + 16, 3.4, PAPER);
  rect(x + 6, y + 62, 58, 6, c);
}

function heroArt(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  // sun with rays
  const sx = x + w - 78;
  const sy = y + 72;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    line(sx + Math.cos(a) * 52, sy + Math.sin(a) * 52, sx + Math.cos(a) * 72, sy + Math.sin(a) * 72, 7, SUN);
  }
  disc(sx, sy, 46, SUN);
  disc(sx, sy, 46, SUN);
  ring(sx, sy, 46, 4, OCHRE);
  // a hot Pacific: layered waves
  for (let r = 0; r < 5; r++) {
    const baseY = y + h - 96 + r * 20;
    for (let i = 0; i < w; i += 2) {
      const wy = baseY + Math.sin((i / w) * Math.PI * 6 + r * 1.3) * 7;
      rect(x + i, wy, 2, y + h - wy, r % 2 === 0 ? SEA : TEAL);
    }
  }
  // thermometer, mercury near the top
  const tx = x + 52;
  rect(tx - 11, y + 34, 22, 168, WHITE);
  outline([[tx - 11, y + 34], [tx + 11, y + 34], [tx + 11, y + 202], [tx - 11, y + 202]], 4, INK);
  rect(tx - 5, y + 52, 10, 150, RED);
  disc(tx, y + 216, 26, WHITE);
  ring(tx, y + 216, 26, 4, INK);
  disc(tx, y + 216, 18, RED);
  for (let k = 0; k < 5; k++) rect(tx + 16, y + 44 + k * 36, 16, 4, INK);
  text('+3.7°C', x + 96, y + 40, 34, RED, true);
  text('PACIFIC', x + 96, y + 84, 22, NAVY, true);
  outline([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 3, INK);
}

interface Story {
  kicker: string;
  headline: string;
  body: string;
  colour: RGB;
  icon: (x: number, y: number, c: RGB) => void;
}

const STORIES: Story[] = [
  {
    kicker: 'POLITICS',
    headline: "WOMEN'S QUOTA 33%",
    body: "India's Parliament passes bills 177-65. States must ratify.",
    colour: OCHRE,
    icon: iconParliament,
  },
  {
    kicker: 'WAR',
    headline: 'KYIV MALL: 4 DEAD',
    body: 'Russian strike torches Obolon shopping centre amid capital attacks.',
    colour: RED,
    icon: iconBurningBlock,
  },
  {
    kicker: 'USA-CHINA',
    headline: "'CHIPS SMUGGLED'",
    body: 'Nvidia CEO Huang tells Senate computers with its chips reach China.',
    colour: GREEN,
    icon: iconChip,
  },
  {
    kicker: 'FLOODS',
    headline: 'GAZA TENTS FLOOD',
    body: 'Storms flood 2,800+ shelters; boy, 5, drowns. UN urges aid access.',
    colour: SEA,
    icon: iconTentFlood,
  },
  {
    kicker: 'REPORT',
    headline: '24,000 ABUSE CASES',
    body: 'Vatican: many nuns, friars abused by superiors.',
    colour: PLUM,
    icon: iconChurch,
  },
  {
    kicker: 'GENEVA',
    headline: 'SINDAROV LEADS 5-3',
    body: 'Challenger draws game 8 vs champion Gukesh; six games remain.',
    colour: NAVY,
    icon: iconKnight,
  },
];

function card(story: Story, x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, WHITE);
  rect(x, y, 10, h, story.colour);
  outline([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 2.5, INK);
  text(story.headline, x + 24, y + 14, 25, INK, true);
  const tagW = textWidth(story.kicker, 15) + 18;
  rect(x + w - tagW - 12, y + 12, tagW, 26, story.colour);
  text(story.kicker, x + w - tagW - 3, y + 17, 15, WHITE, true);
  story.icon(x + w - 88, y + 46, story.colour);
  paragraph(story.body, x + 24, y + 50, 18, w - 128, [52, 48, 42], 1.22);
}

function drawFrontPage(): void {
  rect(0, 0, W, H, PAPER);
  const M = 28;
  const inner = W - M * 2;

  // masthead: paper name, then the day it sums up, as large as it fits
  rect(M, 24, inner, 5, INK);
  textCentered('THE WORLD IN ONE DAY', W / 2, 40, 54, INK, true);
  textCentered('FRIDAY 4 DECEMBER 2026', W / 2, 106, 42, RED, true);
  rect(M, 158, inner, 2.5, INK);
  textCentered("ONE DAY'S WORLD NEWS, SUMMED UP IN ONE PICTURE", W / 2, 167, 18, GREY, true);

  // hero story, text left and the hot-Pacific picture right
  const heroY = 202;
  text('CLIMATE · GENEVA', M, heroY, 20, RED, true);
  let hy = heroY + 32;
  for (const ln of ['STRONGEST', 'EL NIÑO ON', 'RECORD']) {
    text(ln, M, hy, 60, INK, true);
    hy += 76;
  }
  paragraph(
    'UN weather agency: strongest since 1950, peaking Dec-Jan. 2027 could be hotter still.',
    M, hy + 2, 21, 545, [52, 48, 42], 1.3,
  );
  heroArt(612, heroY, 384, 330);
  rect(M, 546, inner, 2.5, INK);

  // six story cards, two across and three down
  const gap = 10;
  const cardW = (inner - gap) / 2;
  const cardH = 118;
  STORIES.forEach((story, i) => {
    const cx = M + (i % 2) * (cardW + gap);
    const cy = 560 + Math.floor(i / 2) * (cardH + gap);
    card(story, cx, cy, cardW, cardH);
  });

  // ticker and sources
  const tickY = 560 + cardH * 3 + gap * 2 + 12;
  rect(M, tickY, inner, 38, INK);
  textCentered('ALSO: NEPAL FLOOD TOLL 5,366 · TURKEY 5.5 QUAKE · $2.8BN FAMINE GAP', W / 2, tickY + 10, 18.5, WHITE, true);
  textCentered('SOURCES: UN/WMO · REUTERS · AP · AFP · HINDU BUSINESSLINE · CHESS.COM', W / 2, tickY + 47, 15, GREY, true);
}

// ---- entrypoint: draw, check the gate's limits, write the picture ----

drawFrontPage();
const png = encodePng();
if (W > 1024 || H > 1024) throw new Error(`picture is ${W}x${H}, past the 1024x1024 cap`);
if (png.length > 1048576) throw new Error(`picture is ${png.length} bytes, past the 1 MiB cap`);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`entry.png written: ${W}x${H}, ${png.length} bytes`);
