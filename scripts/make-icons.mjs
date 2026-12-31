// Generates the app icon, adaptive icon and splash PNGs: a plain "P" glyph.
// Usage: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const SIZE = 1024;
const BLUE = [0x1f, 0x4e, 0x9c, 255];
const WHITE = [255, 255, 255, 255];
const BLACK = [0, 0, 0, 255];
const CLEAR = [0, 0, 0, 0];

function crc32(buf) {
  let c;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

// Glyph height is 0.6 * scale of the canvas; keep scale small for the adaptive safe zone.
function inP(x, y, scale) {
  const u = (x / SIZE - 0.5) / scale - 0.02;
  const v = (y / SIZE - 0.5) / scale;
  const stem = u >= -0.17 && u <= -0.07 && v >= -0.3 && v <= 0.3;
  const cx = -0.07;
  const cy = -0.1;
  const d = Math.hypot(u - cx, v - cy);
  const ring = u >= cx && d <= 0.2 && d >= 0.1;
  const topBar = u >= -0.17 && u <= cx && v >= cy - 0.2 && v <= cy - 0.1;
  const midBar = u >= -0.17 && u <= cx && v >= cy + 0.1 && v <= cy + 0.2;
  return stem || ring || topBar || midBar;
}

function png(path, bg, fg, scale) {
  const rows = [];
  for (let y = 0; y < SIZE; y++) {
    const row = Buffer.alloc(1 + SIZE * 4);
    for (let x = 0; x < SIZE; x++) {
      const px = inP(x, y, scale) ? fg : bg;
      row.set(px, 1 + x * 4);
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const out = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(path, out);
}

mkdirSync('assets', { recursive: true });
png('assets/icon.png', BLUE, WHITE, 1.2);
png('assets/adaptive-icon-foreground.png', CLEAR, WHITE, 0.8);
png('assets/adaptive-icon-monochrome.png', CLEAR, BLACK, 0.8);
png('assets/splash-icon.png', CLEAR, WHITE, 1.0);
