// Draws the app icon set: a tissue packet with a car on it, tilted as if just put
// down to "chope" (reserve) a parking lot.
// The design story is in docs/app-icon.md.
// Usage: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { Resvg } from '@resvg/resvg-js';

const SIZE = 1024;
const BLUE = '#2563EB';
const NAVY = '#0B1F4D';

const X0 = 160;
const X1 = 864;
const Y0 = 318;
const Y1 = 826;

// Packet outline with zigzag sealed ends.
function packetPath() {
  const teeth = 7;
  const step = (Y1 - Y0) / teeth;
  const right = [];
  const left = [];
  for (let i = 0; i < teeth; i++) {
    right.push(`L${X1 + 28},${Y0 + step * (i + 0.5)} L${X1},${Y0 + step * (i + 1)}`);
    left.unshift(`L${X0 - 28},${Y0 + step * (i + 0.5)} L${X0},${Y0 + step * i}`);
  }
  return `M${X0},${Y0} H${X1} ${right.join(' ')} H${X0} ${left.join(' ')} Z`;
}

const PACKET = packetPath();
const SEALS = `M${X0 + 58},${Y0 + 8} V${Y1 - 8} M${X1 - 58},${Y0 + 8} V${Y1 - 8}`;
const SLIT = 'M282,404 Q512,352 742,404 Q512,456 282,404 Z';
const TISSUE =
  'M-150,6 C-140,-60 -170,-100 -205,-160 C-140,-150 -80,-166 -28,-222 C30,-172 118,-156 198,-190 C176,-110 142,-60 150,6 C80,34 -80,34 -150,6 Z';
const TISSUE_PLACE = 'translate(512 400) scale(0.9)';
const FOLD = 'M-34,-18 C-30,-74 -50,-104 -34,-152';
const CAR = [
  'M-120,-172 H120 C154,-172 176,-154 187,-124 L214,-46 C238,-34 250,-12 250,16 V128 C250,142 242,150 228,150 H214 V168 C214,188 200,202 180,202 H158 C138,202 124,188 124,168 V150 H-124 V168 C-124,188 -138,202 -158,202 H-180 C-200,202 -214,188 -214,168 V150 H-228 C-242,150 -250,142 -250,128 V16 C-250,-12 -238,-34 -214,-46 L-187,-124 C-176,-154 -154,-172 -120,-172 Z',
  'M-106,-108 C-116,-108 -124,-102 -127,-93 L-143,-44 H143 L127,-93 C124,-102 116,-108 106,-108 Z',
  'M-194,50 a40,40 0 1,0 80,0 a40,40 0 1,0 -80,0 Z',
  'M114,50 a40,40 0 1,0 80,0 a40,40 0 1,0 -80,0 Z',
].join(' ');
const CAR_PLACE = 'translate(512 636) scale(0.8)';

function colourPacket({ packet, line, tissue, fold, car }) {
  return (
    `<path fill="${packet}" stroke="${packet}" stroke-width="16" stroke-linejoin="round" d="${PACKET}"/>` +
    `<path fill="none" stroke="${line}" stroke-width="16" stroke-linecap="round" d="${SEALS}"/>` +
    `<path fill="${line}" d="${SLIT}"/>` +
    `<g transform="${TISSUE_PLACE}"><path fill="${tissue}" stroke="${tissue}" stroke-width="16" stroke-linejoin="round" d="${TISSUE}"/>` +
    `<path fill="none" stroke="${fold}" stroke-width="20" stroke-linecap="round" d="${FOLD}"/></g>` +
    `<path fill="${car}" fill-rule="evenodd" transform="${CAR_PLACE}" d="${CAR}"/>`
  );
}

// One flat colour: the details are cut out so the system can recolour the icon.
function cutOutPacket(colour) {
  return (
    `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${SIZE}" height="${SIZE}">` +
    `<path fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round" d="${PACKET}"/>` +
    `<path fill="none" stroke="#000" stroke-width="18" d="${SEALS}"/>` +
    `<g transform="${TISSUE_PLACE}"><path fill="#000" stroke="#000" stroke-width="72" stroke-linejoin="round" d="${TISSUE}"/>` +
    `<path fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round" d="${TISSUE}"/></g>` +
    `<path fill="#000" fill-rule="evenodd" transform="${CAR_PLACE}" d="${CAR}"/></mask>` +
    `<rect width="${SIZE}" height="${SIZE}" fill="${colour}" mask="url(#m)"/>`
  );
}

function iconSvg(art, { background, scale = 1 } = {}) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">` +
    (background ? `<rect width="${SIZE}" height="${SIZE}" fill="${background}"/>` : '') +
    `<g transform="translate(512 512) scale(${scale}) rotate(-8) translate(-516 -540)">${art}</g></svg>`
  );
}

function draw(file, art, options) {
  writeFileSync(`assets/${file}`, new Resvg(iconSvg(art, options)).render().asPng());
}

const COLOUR = { packet: '#FFC233', line: '#E29A0B', tissue: '#FFFFFF', fold: '#A9C1F5', car: NAVY };
const GREY = { packet: '#BDBDBD', line: '#7A7A7A', tissue: '#FFFFFF', fold: '#BDBDBD', car: '#000000' };

// The adaptive layers are scaled to stay inside Android's 66 of 108 safe circle.
const SAFE = 0.66;
draw('icon.png', colourPacket(COLOUR), { background: BLUE });
draw('icon-dark.png', colourPacket(COLOUR), { background: NAVY });
draw('icon-tinted.png', colourPacket(GREY), { background: '#000000' });
draw('adaptive-icon-foreground.png', colourPacket(COLOUR), { scale: SAFE });
draw('adaptive-icon-monochrome.png', cutOutPacket('#000000'), { scale: SAFE });
draw('splash-icon.png', colourPacket(COLOUR));

// Store icons: the same art as icon.png, not redrawn or recoloured (F-STORE-14).
// Play takes a 512 px PNG. The App Store takes 1024 px with no alpha channel, so it is written as RGB.
mkdirSync('store/icons', { recursive: true });
const storeIcon = iconSvg(colourPacket(COLOUR), { background: BLUE });
writeFileSync('store/icons/play-512.png', new Resvg(storeIcon, { fitTo: { mode: 'width', value: 512 } }).render().asPng());
const full = PNG.sync.read(Buffer.from(new Resvg(storeIcon).render().asPng()));
const RGB = { colorType: 2, inputColorType: 6, inputHasAlpha: true };
writeFileSync('store/icons/appstore-1024.png', PNG.sync.write(full, RGB));

// Play feature graphic, 1024 x 500 with no alpha: the same packet on the same blue, with no text.
const feature =
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500"><rect width="1024" height="500" fill="${BLUE}"/>` +
  `<g transform="translate(512 250) scale(0.52) rotate(-8) translate(-516 -540)">${colourPacket(COLOUR)}</g></svg>`;
writeFileSync('store/icons/play-feature-1024x500.png', PNG.sync.write(PNG.sync.read(Buffer.from(new Resvg(feature).render().asPng())), RGB));
