// Friday 27 November 2026 in one picture.
// A Node 22 program (standard library only) that draws, from scratch, one
// 1024x1024 PNG summing up the world's news of Friday 27 November 2026:
// a masthead, a timeline strip, three large illustrated hero stories, ten
// smaller illustrated stories, a world map with numbered dots, the full
// numbered list of 35 stories across 7 regions, and a date-check footer.
// Hand-written raster canvas, 5x7 pixel font, pictograms and PNG encoder.
// No network, no external assets, fully deterministic output.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// ---------- PNG encoder (hand-written, CRC32 + zlib) ----------
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w: number, h: number, rgb: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = RGB
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter none
    rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- 5x7 pixel font ----------
// Each glyph is 35 characters ('0'/'1'), row-major, 7 rows of 5 columns.
const FONT: Record<string, string> = {
  A: '01110100011000111111100011000110001',
  B: '11110100011000111110100011000111110',
  C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110',
  E: '11111100001000011110100001000011111',
  F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111',
  H: '10001100011000111111100011000110001',
  I: '01110001000010000100001000010001110',
  J: '00111000100001000010000101001001100',
  K: '10001100101010011000101001001010001',
  L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001',
  N: '10001110011010110011100011000110001',
  O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000',
  Q: '01110100011000110001101011001001101',
  R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110',
  T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100',
  W: '10001100011000110101101011101110001',
  X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100',
  Z: '11111000010001000100010001000011111',
  a: '00000000000111000001011111000101111',
  b: '10000100001111010001100011000111110',
  c: '00000000000111010001100001000101110',
  d: '00001000010111110001100011000101111',
  e: '00000000000111010001111111000001110',
  f: '00110010010100011110010000100001000',
  g: '00000011111000110001101110000101110',
  h: '10000100001111010001100011000110001',
  i: '00100000000110000100001000010001110',
  j: '00010000000011000010000101001001100',
  k: '10000100001001010100110001010010010',
  l: '01100001000010000100001000010001110',
  m: '00000000001101010101101011010110101',
  n: '00000000001111010001100011000110001',
  o: '00000000000111010001100011000101110',
  p: '00000111101000110001111101000010000',
  q: '00000000000111110001100010111100001',
  r: '00000000001011011001100001000010000',
  s: '00000000000111110000011100000111110',
  t: '01000010001110001000010000100000110',
  u: '00000000001000110001100011001101101',
  v: '00000000001000110001100010101000100',
  w: '00000000001000110101101011010101010',
  x: '00000000001000101010001000101010001',
  y: '00000000001000110001011110000101110',
  z: '00000000001111100010001000100011111',
  '0': '01110100011001110101110011000101110',
  '1': '00100011000010000100001000010001110',
  '2': '01110100010000100110010001000011111',
  '3': '11110000010000101110000010000111110',
  '4': '00010001100101010010111110001000010',
  '5': '11111100001111000001000011000101110',
  '6': '00110010001000011110100011000101110',
  '7': '11111000010001000100010001000010000',
  '8': '01110100011000101110100011000101110',
  '9': '01110100011000101111000010001001100',
  ' ': '00000000000000000000000000000000000',
  '.': '00000000000000000000000000110001100',
  ',': '00000000000000000000001100001000100',
  ':': '00000011000110000000011000110000000',
  ';': '00000011000110000000011000010001000',
  '!': '00100001000010000100001000000000100',
  '?': '01110100010000100110001000000000100',
  '-': '00000000000000001110000000000000000',
  "'": '00100001000100000000000000000000000',
  '"': '01010010100101000000000000000000000',
  '(': '00010001000100001000010000100000010',
  ')': '01000001000001000010000100010001000',
  '/': '00001000100001000100010001000100001',
  '&': '01100100101010001000101011001001101',
  '%': '11001110100001000100010001011100110',
  '+': '00000001000010001110001000010000000',
  '=': '00000000001111100000111110000000000',
  '*': '00000001001010101110101010010000000',
  _: '00000000000000000000000000000111111',
  '#': '01010010101111101010111110101001010',
  $: '00100011111010001110001011111000100',
  '@': '01110100011011110101101101000001110',
  '[': '01110010000100001000010000100001110',
  ']': '01110000100001000010000100010001110',
  '<': '00010001000100010000010000010000010',
  '>': '01000001000001000001000100001000100',
  '|': '00100001000010000100001000010000100',
  '~': '00000000000100110110000000000000000',
  '^': '00100010101000100000000000000000000',
  '`': '01000001000000000000000000000000000',
  '{': '00110010000100011110010000100000110',
  '}': '01100000100001001111000100001001100',
  '\\': '10000010000100000100001000010000001',
};

// ---------- Raster canvas ----------
type RGB = [number, number, number];
const PAPER: RGB = [247, 243, 233];
const INK: RGB = [24, 24, 24];
const RED: RGB = [179, 38, 30];
const NAVY: RGB = [31, 58, 95];
const TEAL: RGB = [15, 118, 110];
const GOLD: RGB = [166, 124, 0];
const GREY: RGB = [110, 108, 100];
const LIGHT: RGB = [233, 227, 214];
const SKY: RGB = [168, 205, 227];
const SEA: RGB = [38, 90, 130];
const SAND: RGB = [226, 205, 160];

class Canvas {
  w: number; h: number; buf: Buffer;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w; this.h = h;
    this.buf = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.buf[i * 3] = bg[0]; this.buf[i * 3 + 1] = bg[1]; this.buf[i * 3 + 2] = bg[2];
    }
  }
  px(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c);
  }
  frame(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (;;) {
      for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) this.px(x + a, y + b, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (a * a + b * b <= r * r) this.px(cx + a, cy + b, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) {
      const d = Math.sqrt(a * a + b * b);
      if (d <= r && d > r - t) this.px(cx + a, cy + b, c);
    }
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
    const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (d === 0) return;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) this.px(x, y, c);
    }
  }
  // Text: scale s pixels per font pixel; bold draws a second column.
  text(x: number, y: number, s: string, scale: number, c: RGB, bold = false): number {
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch] ?? FONT['?'];
      for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
        if (g[r * 5 + col] === '1') {
          this.rect(cx + col * scale, y + r * scale, scale, scale, c);
          if (bold) this.rect(cx + col * scale + 1, y + r * scale, scale, scale, c);
        }
      }
      cx += 6 * scale + (bold ? 1 : 0);
    }
    return cx;
  }
  textW(s: string, scale: number, bold = false): number {
    return s.length * (6 * scale + (bold ? 1 : 0)) - scale;
  }
  textC(cx: number, y: number, s: string, scale: number, c: RGB, bold = false): void {
    this.text(cx - Math.floor(this.textW(s, scale, bold) / 2), y, s, scale, c, bold);
  }
  // Word-wrap into lines of at most maxChars characters.
  wrap(s: string, maxChars: number): string[] {
    const words = s.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      if (!cur) { cur = w; continue; }
      if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  para(x: number, y: number, s: string, maxChars: number, scale: number, c: RGB, lh: number, bold = false): number {
    const lines = this.wrap(s, maxChars);
    lines.forEach((ln, i) => this.text(x, y + i * lh, ln, scale, c, bold));
    return y + lines.length * lh;
  }
}

// ---------- Sections ----------
function drawMasthead(cv: Canvas): void {
  cv.rect(0, 0, 1024, 6, RED);
  cv.textC(512, 16, 'THE WORLD IN ONE PICTURE', 2, RED, true);
  cv.textC(512, 40, 'FRIDAY 27 NOVEMBER 2026', 5, INK, true);
  cv.textC(512, 84, 'ONE DAY OF WORLD NEWS, ONE PICTURE', 2, NAVY, true);
  cv.textC(512, 106, '35 STORIES  |  7 REGIONS  |  ALL FROM THIS FRIDAY', 2, INK);
  cv.rect(16, 126, 992, 2, INK);
  cv.rect(16, 130, 992, 1, INK);
}

function drawTimeline(cv: Canvas): void {
  cv.text(16, 140, 'THE DAY IN TIME (GMT)', 1, INK, true);
  const y = 156;
  cv.line(16, y, 1008, y, INK, 2);
  const events: [number, string, string][] = [
    [200, '02:11', 'Depardieu trial ordered'],
    [330, '03:31', 'Tanker capsizes'],
    [500, 'MORNING', 'UK migration figures'],
    [690, 'AFTERNOON', 'Bangkok refinery fire'],
    [900, 'EVENING', 'Zelenskyy grid warning'],
  ];
  for (const [x, t, label] of events) {
    cv.circle(x, y, 4, RED);
    cv.textC(x, y - 13, t, 1, RED, true);
    cv.textC(x, y + 8, label, 1, INK);
  }
}

// ----- Hero illustrations (original vector-style scenes) -----
function heroTanker(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, 58, SKY);
  cv.circle(x + 262, y + 22, 14, GOLD);
  cv.rect(x, y + 58, w, h - 58, SEA);
  // capsized hull, keel up
  cv.rect(x + 34, y + 66, 150, 12, INK);
  cv.tri(x + 184, y + 66, x + 214, y + 66, x + 184, y + 78, INK);
  cv.tri(x + 34, y + 66, x + 14, y + 78, x + 34, y + 78, INK);
  cv.rect(x + 90, y + 78, 40, 8, [90, 90, 90]); // submerged deck edge
  // oil slick
  cv.circle(x + 90, y + 96, 26, [40, 30, 20]);
  cv.circle(x + 150, y + 100, 18, [40, 30, 20]);
  cv.circle(x + 60, y + 102, 12, [40, 30, 20]);
  // rescue boat
  cv.rect(x + 232, y + 84, 58, 10, [220, 90, 30]);
  cv.tri(x + 290, y + 84, x + 300, y + 84, x + 290, y + 94, [220, 90, 30]);
  cv.rect(x + 254, y + 72, 4, 12, INK);
  cv.rect(x + 258, y + 72, 14, 8, [255, 255, 255]);
  // waves
  cv.line(x + 8, y + 108, x + 60, y + 104, [255, 255, 255], 2);
  cv.line(x + 200, y + 110, x + 260, y + 106, [255, 255, 255], 2);
}
function heroMigration(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, [232, 238, 244]);
  cv.text(x + 16, y + 6, 'NET MIGRATION, 1997 - 2026', 1, NAVY, true);
  cv.text(x + 206, y + 6, 'LOWEST', 1, RED, true);
  cv.text(x + 196, y + 16, 'SINCE 1997', 1, RED, true);
  // dashed line at the 1997 level
  for (let dx = x + 14; dx < x + w - 14; dx += 12) cv.rect(dx, y + 70, 7, 2, GREY);
  const bars: [string, number, RGB][] = [
    ['1997', 28, NAVY], ['2005', 36, NAVY], ['2015', 48, NAVY],
    ['2022', 60, NAVY], ['2026', 16, RED],
  ];
  const bw = 36, gap = 16, base = y + 100;
  bars.forEach(([yr, bh, c], i) => {
    const bx = x + 20 + i * (bw + gap);
    cv.rect(bx, base - bh, bw, bh, c);
    cv.textC(bx + bw / 2, base + 4, yr, 1, INK);
  });
  // red down arrow pointing at the short 2026 bar
  cv.line(x + 246, y + 32, x + 246, y + 76, RED, 3);
  cv.tri(x + 238, y + 74, x + 254, y + 74, x + 246, y + 86, RED);
}
function heroCourt(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, [238, 232, 220]);
  // pediment + columns
  cv.tri(x + 60, y + 44, x + 260, y + 44, x + 160, y + 10, NAVY);
  cv.circle(x + 160, y + 30, 7, GOLD);
  for (let i = 0; i < 4; i++) {
    const cx = x + 78 + i * 56;
    cv.rect(cx, y + 46, 18, 52, [255, 255, 255]);
    cv.rect(cx, y + 46, 18, 4, NAVY);
    cv.rect(cx, y + 94, 18, 4, NAVY);
  }
  cv.rect(x + 40, y + 98, 240, 6, NAVY);
  cv.rect(x + 30, y + 104, 260, 6, [180, 172, 155]);
  // gavel
  cv.rect(x + 238, y + 76, 8, 34, [120, 72, 20]);
  cv.rect(x + 228, y + 66, 28, 12, [120, 72, 20]);
  cv.text(x + 20, y + 8, 'PARIS', 1, GREY, true);
}

function drawHero(cv: Canvas, x: number, y: number, kicker: string, title: string, summary: string, art: (cv: Canvas, x: number, y: number, w: number, h: number) => void): void {
  const W = 320, H = 208;
  cv.frame(x, y, W, H, INK, 1);
  cv.rect(x + 1, y + 1, W - 2, H - 2, PAPER);
  art(cv, x + 1, y + 1, W - 2, 118);
  cv.text(x + 10, y + 126, kicker, 1, RED, true);
  cv.text(x + 10, y + 138, title, 2, INK, true);
  cv.para(x + 10, y + 158, summary, 50, 1, INK, 10);
}

// ----- Mid-panel icons (56x56, original pictograms) -----
function iconStorm(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [226, 234, 240]);
  cv.circle(x + 20, y + 20, 11, [120, 125, 130]);
  cv.circle(x + 34, y + 18, 13, [120, 125, 130]);
  cv.circle(x + 40, y + 28, 9, [120, 125, 130]);
  cv.line(x + 16, y + 38, x + 12, y + 48, NAVY, 2);
  cv.line(x + 28, y + 38, x + 24, y + 48, NAVY, 2);
  cv.line(x + 40, y + 38, x + 36, y + 48, NAVY, 2);
  cv.circle(x + 44, y + 12, 7, [220, 90, 30]); // parade balloon
  cv.line(x + 44, y + 19, x + 44, y + 26, INK, 1);
}
function iconFire(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [250, 232, 220]);
  cv.rect(x + 10, y + 30, 8, 20, [90, 90, 90]);
  cv.rect(x + 24, y + 22, 8, 28, [90, 90, 90]);
  cv.rect(x + 38, y + 34, 8, 16, [90, 90, 90]);
  cv.tri(x + 28, y + 8, x + 18, y + 30, x + 38, y + 30, [230, 120, 20]);
  cv.tri(x + 28, y + 18, x + 22, y + 32, x + 34, y + 32, GOLD);
  cv.circle(x + 14, y + 12, 5, [80, 80, 80]);
  cv.circle(x + 44, y + 10, 4, [80, 80, 80]);
}
function iconScales(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [232, 238, 244]);
  cv.line(x + 28, y + 8, x + 28, y + 46, INK, 2);
  cv.line(x + 10, y + 14, x + 46, y + 14, INK, 2);
  cv.line(x + 10, y + 14, x + 6, y + 26, INK, 1);
  cv.line(x + 10, y + 14, x + 14, y + 26, INK, 1);
  cv.line(x + 46, y + 14, x + 42, y + 26, INK, 1);
  cv.line(x + 46, y + 14, x + 50, y + 26, INK, 1);
  cv.tri(x + 4, y + 26, x + 16, y + 26, x + 10, y + 32, GOLD);
  cv.tri(x + 40, y + 26, x + 52, y + 26, x + 46, y + 32, GOLD);
  cv.rect(x + 20, y + 46, 16, 4, INK);
}
function iconMissile(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [232, 238, 244]);
  cv.tri(x + 28, y + 6, x + 20, y + 20, x + 36, y + 20, [150, 150, 150]);
  cv.rect(x + 20, y + 20, 16, 20, [150, 150, 150]);
  cv.tri(x + 20, y + 40, x + 12, y + 48, x + 20, y + 44, RED);
  cv.tri(x + 36, y + 40, x + 44, y + 48, x + 36, y + 44, RED);
  cv.tri(x + 28, y + 40, x + 22, y + 50, x + 34, y + 50, GOLD);
  cv.circle(x + 28, y + 28, 3, RED);
}
function iconTennis(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [238, 244, 224]);
  cv.circle(x + 28, y + 28, 18, [170, 200, 60]);
  cv.line(x + 14, y + 18, x + 20, y + 28, [255, 255, 255], 2);
  cv.line(x + 20, y + 28, x + 14, y + 38, [255, 255, 255], 2);
  cv.line(x + 42, y + 18, x + 36, y + 28, [255, 255, 255], 2);
  cv.line(x + 36, y + 28, x + 42, y + 38, [255, 255, 255], 2);
}
function iconChess(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [238, 232, 220]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    if ((r + c) % 2 === 0) cv.rect(x + 8 + c * 10, y + 8 + r * 10, 10, 10, INK);
  }
  cv.circle(x + 18, y + 18, 6, [255, 255, 255]);
  cv.circle(x + 38, y + 38, 6, RED);
  cv.ring(x + 18, y + 18, 6, INK, 1);
}
function iconGrid(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [250, 240, 200]);
  cv.line(x + 14, y + 50, x + 20, y + 12, INK, 2);
  cv.line(x + 42, y + 50, x + 36, y + 12, INK, 2);
  cv.line(x + 17, y + 30, x + 39, y + 30, INK, 2);
  cv.line(x + 20, y + 12, x + 36, y + 12, INK, 2);
  cv.line(x + 12, y + 18, x + 20, y + 12, INK, 1);
  cv.line(x + 44, y + 18, x + 36, y + 12, INK, 1);
  // lightning bolt
  cv.tri(x + 30, y + 8, x + 22, y + 26, x + 28, y + 26, GOLD);
  cv.tri(x + 28, y + 24, x + 34, y + 24, x + 24, y + 46, GOLD);
}
function iconVirus(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [250, 232, 232]);
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    cv.line(x + 28, y + 28, x + 28 + Math.round(Math.cos(ang) * 20), y + 28 + Math.round(Math.sin(ang) * 20), RED, 2);
  }
  cv.circle(x + 28, y + 28, 13, RED);
  cv.circle(x + 23, y + 24, 3, [255, 255, 255]);
  cv.circle(x + 33, y + 32, 2, [255, 255, 255]);
}
function iconMountain(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [238, 232, 220]);
  cv.tri(x + 6, y + 48, x + 28, y + 10, x + 50, y + 48, [120, 95, 70]);
  cv.tri(x + 28, y + 10, x + 22, y + 22, x + 34, y + 22, [255, 255, 255]);
  cv.rect(x + 36, y + 30, 4, 4, INK);
  cv.rect(x + 42, y + 38, 4, 4, INK);
  cv.rect(x + 30, y + 40, 4, 4, INK);
  cv.line(x + 6, y + 50, x + 50, y + 50, INK, 2);
}
function iconSatellite(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 56, 56, [226, 234, 240]);
  cv.rect(x + 8, y + 24, 12, 8, NAVY);
  cv.rect(x + 36, y + 24, 12, 8, NAVY);
  cv.rect(x + 22, y + 22, 12, 12, [150, 150, 150]);
  cv.line(x + 28, y + 22, x + 28, y + 14, INK, 1);
  cv.circle(x + 28, y + 12, 3, RED);
  cv.line(x + 40, y + 12, x + 48, y + 6, TEAL, 1);
  cv.line(x + 40, y + 16, x + 50, y + 12, TEAL, 1);
  cv.line(x + 14, y + 40, x + 42, y + 40, GREY, 1);
}

type Mid = { kicker: string; title: string; summary: string; icon: (cv: Canvas, x: number, y: number) => void };
const MIDS: Mid[] = [
  { kicker: 'USA - WEATHER', title: 'Thanksgiving storm hits East Coast', summary: 'Storm delays Macy\'s 100th parade; it moves to Saturday.', icon: iconStorm },
  { kicker: 'THAILAND', title: 'Huge fire at Bangkok oil refinery', summary: 'Several injured; Bangchak shuts all units.', icon: iconFire },
  { kicker: 'SOUTH AFRICA', title: 'Ramaphosa wins court bid', summary: 'Court overturns the impeachment report.', icon: iconScales },
  { kicker: 'NORTH KOREA', title: 'Kim vows more nuclear weapons', summary: 'Pledge follows snub of Trump\'s overture.', icon: iconMissile },
  { kicker: 'TENNIS', title: 'Sinner out of Australian Open', summary: 'Knee injury rules him out of 2027 event.', icon: iconTennis },
  { kicker: 'CHESS', title: 'Gukesh, Sindarov draw Game 3', summary: 'Marathon draw in the title match.', icon: iconChess },
  { kicker: 'UKRAINE', title: 'Zelenskyy warns of grid attack', summary: 'Major Russian attack on power "imminent".', icon: iconGrid },
  { kicker: 'CONGO', title: 'Ebola passes 12,000 cases', summary: 'Unrest forces responders to leave.', icon: iconVirus },
  { kicker: 'NEPAL', title: '4,000 landslide missing to be declared dead', summary: 'Government begins the formal process.', icon: iconMountain },
  { kicker: 'BELGIUM', title: 'Europe\'s biggest satellite factory opens', summary: 'Capacity: 500 satellites a year.', icon: iconSatellite },
];

function drawMids(cv: Canvas): void {
  MIDS.forEach((m, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 16 + col * 199, y = 390 + row * 96;
    cv.frame(x, y, 193, 92, INK, 1);
    cv.rect(x + 1, y + 1, 191, 90, PAPER);
    m.icon(cv, x + 7, y + 7);
    cv.text(x + 70, y + 8, m.kicker, 1, RED, true);
    cv.para(x + 70, y + 19, m.title, 16, 1, INK, 9, true);
    cv.para(x + 70, y + 48, m.summary, 19, 1, GREY, 9);
  });
}

// ---------- World map ----------
const LAND: RGB = [176, 190, 158];
function project(lon: number, lat: number): [number, number] {
  const x = 16 + ((lon + 180) / 360) * 992;
  const y = 614 + ((72 - lat) / 127) * 84;
  return [Math.round(x), Math.round(y)];
}
function poly(cv: Canvas, pts: [number, number][]): void {
  const xy = pts.map(([lo, la]) => project(lo, la));
  const minX = Math.min(...xy.map(p => p[0])), maxX = Math.max(...xy.map(p => p[0]));
  const minY = Math.min(...xy.map(p => p[1])), maxY = Math.max(...xy.map(p => p[1]));
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    let inside = false;
    for (let i = 0, j = xy.length - 1; i < xy.length; j = i++) {
      const [xi, yi] = xy[i], [xj, yj] = xy[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) cv.px(x, y, LAND);
  }
}
const CONTINENTS: [number, number][][] = [
  [[-168, 66], [-140, 70], [-120, 72], [-95, 80], [-80, 73], [-60, 60], [-55, 47], [-70, 42], [-75, 35], [-80, 26], [-90, 21], [-97, 16], [-105, 20], [-117, 33], [-125, 40], [-124, 48], [-140, 60], [-155, 58], [-165, 60]],
  [[-55, 60], [-45, 60], [-40, 70], [-50, 76], [-60, 74]],
  [[-78, 7], [-72, 12], [-60, 8], [-50, 0], [-35, -8], [-40, -20], [-48, -28], [-58, -38], [-65, -45], [-70, -55], [-73, -40], [-70, -20], [-77, -12], [-80, -3]],
  [[-10, 36], [-9, 43], [-2, 48], [0, 50], [5, 53], [8, 57], [10, 59], [18, 56], [21, 55], [28, 60], [30, 62], [25, 65], [20, 70], [12, 71], [5, 60], [0, 55], [-5, 50]],
  [[-17, 15], [-10, 30], [0, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 11], [48, 0], [40, -10], [35, -18], [32, -26], [26, -34], [19, -35], [15, -27], [12, -18], [9, 4], [-8, 5], [-13, 8]],
  [[30, 62], [40, 68], [60, 70], [80, 73], [100, 76], [120, 73], [140, 72], [160, 69], [178, 66], [162, 60], [158, 52], [142, 50], [140, 40], [130, 35], [127, 40], [122, 32], [120, 25], [110, 20], [108, 10], [105, 2], [100, 8], [95, 15], [90, 22], [80, 15], [77, 8], [72, 20], [66, 25], [60, 25], [52, 27], [48, 30], [44, 30], [40, 36], [35, 36]],
  [[113, -22], [114, -30], [115, -35], [124, -33], [130, -32], [137, -35], [140, -38], [147, -39], [150, -37], [153, -27], [146, -19], [142, -11], [135, -12], [130, -13], [122, -17], [114, -21]],
];
const DOTS: [number, number, number, number, number][] = [
  // lon, lat, story no., label dx, label dy
  [1.5, 36, 1, -22, -4], [-4, 55, 2, -10, -14], [2, 47, 3, 6, 10], [-74, 40.7, 4, 8, -4],
  [100.5, 13.75, 5, 8, -4], [28, -26, 6, 8, -4], [127, 39, 7, 8, -4], [145, -37.8, 8, 8, -4],
  [78, 21, 9, -16, -4], [31, 50, 10, 8, -4], [23, -2, 11, 8, -4], [84, 28, 12, -6, -14],
  [6, 52, 13, 10, -12],
];
function drawMap(cv: Canvas): void {
  cv.text(16, 586, 'WHERE IT HAPPENED - 7 REGIONS', 2, INK, true);
  cv.text(700, 588, 'RED DOTS = THE 13 PICTURED STORIES', 1, RED, true);
  cv.rect(16, 606, 992, 96, [232, 240, 246]);
  cv.frame(16, 606, 992, 96, INK, 1);
  for (const c of CONTINENTS) poly(cv, c);
  for (const [lo, la, n, dx, dy] of DOTS) {
    const [x, y] = project(lo, la);
    cv.circle(x, y, 5, RED);
    cv.circle(x, y, 2, [255, 255, 255]);
    const lx = x + dx, ly = y + dy;
    if (dx !== 8 || dy !== -4) cv.line(x, y, lx + 3, ly + 3, RED, 1);
    cv.text(lx, ly, String(n), 1, RED, true);
  }
}

// ---------- Numbered list of all 35 ----------
const LIST: string[] = [
  '1. Spain: diesel tanker capsizes off Ibiza; 1 dead, 16 rescued.',
  '2. UK: net migration falls to lowest since 1997 (excl. pandemic).',
  '3. France: Depardieu ordered to stand trial over 2018 rape claim.',
  '4. USA: Thanksgiving storm delays Macy\'s 100th parade to Saturday.',
  '5. Thailand: huge fire at Bangkok oil refinery; Bangchak shuts units.',
  '6. South Africa: Ramaphosa wins court bid to overturn impeachment report.',
  '7. North Korea: Kim vows more nuclear weapons, snubs Trump overture.',
  '8. Tennis: Sinner out of Australian Open 2027 with knee injury.',
  '9. Chess: Gukesh, Sindarov draw marathon Game 3 of title match.',
  '10. Ukraine: Zelenskyy warns of imminent major Russian grid attack.',
  '11. Congo: Ebola passes 12,000 cases; unrest drives responders out.',
  '12. Nepal: 4,000 missing landslide victims to be declared dead.',
  '13. Belgium: Europe\'s largest satellite factory opens (500 a year).',
  '14. Germany: Merz rejects EU budget plan, demands deeper cuts.',
  '15. Germany: two Iraqis held over synagogue attack plot.',
  '16. Hong Kong: deadly fire anniversary marked with flowers, prayers.',
  '17. USA: Musk says every US child will get two SpaceX shares.',
  '18. USA: Washington DCA flights grounded by severe weather.',
  '19. India: top court: judicial member must confirm PMLA attachment.',
  '20. India: top court quashes early release of ex-MP Anand Mohan.',
  '21. India: cabinet backs Rs 11,000-crore factory-equipment scheme.',
  '22. India: GST registration cancellations go automatic from 1 Dec.',
  '23. Asia: China\'s drones are reshaping Asia\'s militaries.',
  '24. China: border areas with India "generally stable", Beijing says.',
  '25. USA: army destroys lead-based explosives stockpile in Iowa.',
  '26. UK: man guilty of attempted murder of 14, incl. 10 on a train.',
  '27. France: Macron hits Le Pen "arrogance" for acting in charge.',
  '28. France: pro-monarchist Iran activists disrupt Paris event.',
  '29. UK: Tommy Robinson charged over phone PIN refusal at Heathrow.',
  '30. UK: Duran Duran guitarist Andy Taylor dies aged 65.',
  '31. UK: ex-England scrum-half Nigel Starmer-Smith dies aged 81.',
  '32. UK: NHS boss warns of "horrible spike" in flu admissions.',
  '33. UK: just under 1m young people not in work or education.',
  '34. UK: Princess of Wales visits arts project in Scottish Borders.',
  '35. Sport: Calvert-Lewin signs new Leeds deal until 2029.',
];
function drawList(cv: Canvas): void {
  cv.text(16, 712, 'ALL 35 STORIES', 2, INK, true);
  cv.text(640, 714, '1-13 PICTURED ABOVE - 14-35 BELOW', 1, GREY);
  const lh = 11;
  LIST.forEach((line, i) => {
    const col = i < 18 ? 0 : 1;
    const row = i < 18 ? i : i - 18;
    cv.text(16 + col * 504, 732 + row * lh, line, 1, INK);
  });
}

// ---------- Date-check footer ----------
function drawFooter(cv: Canvas): void {
  const y = 938;
  cv.frame(16, y, 992, 72, RED, 2);
  cv.rect(18, y + 2, 988, 68, [253, 240, 238]);
  cv.text(26, y + 9, 'DATE CHECK - LEFT OUT ON PURPOSE', 1, RED, true);
  cv.text(26, y + 22, 'These big stories were first reported BEFORE Friday 27 November, so they are NOT today\'s news: Kuwait drone strike kills 2 Italian', 1, INK);
  cv.text(26, y + 33, 'technicians (26 Nov); Israeli strikes kill 10 in Gaza (26 Nov); two tankers hit near Dubai/Oman (25-26 Nov); Trump tariffs on 14 partners (26 Nov);', 1, INK);
  cv.text(26, y + 44, 'FCC clears SpaceX to deploy 1m satellites (26 Nov); Cairo fuel-truck fire kills at least 31 (26 Nov); Poundland into administration (26 Nov);', 1, INK);
  cv.text(26, y + 55, 'Norse Atlantic suspends all flights (26 Nov).', 1, INK);
}

// ---------- Main ----------
function main(): void {
  const cv = new Canvas(1024, 1024, PAPER);
  drawMasthead(cv);
  drawTimeline(cv);
  drawHero(cv, 16, 178, 'SPAIN - IBIZA', 'TANKER CAPSIZES OFF IBIZA',
    'A 7,000-tonne diesel tanker capsized near Ibiza. One crew member died, 16 were rescued; Spain raced to contain the oil.', heroTanker);
  drawHero(cv, 352, 178, 'UNITED KINGDOM', 'UK MIGRATION AT 29-YR LOW',
    'Net migration fell to its lowest since 1997, outside the pandemic years, as arrivals dropped sharply.', heroMigration);
  drawHero(cv, 688, 178, 'FRANCE - CULTURE', 'DEPARDIEU TO STAND TRIAL',
    'A Paris judge ordered the actor to stand trial over an alleged rape in 2018. He denies the claim.', heroCourt);
  drawMids(cv);
  drawMap(cv);
  drawList(cv);
  drawFooter(cv);
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(out, { recursive: true });
  const png = encodePNG(1024, 1024, cv.buf);
  writeFileSync(join(out, 'entry.png'), png);
}
main();
