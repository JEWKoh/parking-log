import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { PNG } from 'pngjs';

import appJson from '../../app.json';

const root = join(__dirname, '..', '..');
const FILES = [
  'icon.png',
  'icon-dark.png',
  'icon-tinted.png',
  'adaptive-icon-foreground.png',
  'adaptive-icon-monochrome.png',
  'splash-icon.png',
];
const SIZE = 1024;
const SAFE_RADIUS = 313;
/** The adaptive layers are drawn at 0.66 of the full size. */
const SAFE_SCALE = 0.66;

type Image = { width: number; height: number; data: Buffer };

const decoded = new Map<string, Image>();

/** Decodes each PNG once. Several tests read the same files, and decoding a 1024 px image is slow. */
function read(file: string): Image {
  let image = decoded.get(file);
  if (!image) {
    image = PNG.sync.read(readFileSync(join(root, 'assets', file)));
    decoded.set(file, image);
  }
  return image;
}

function pixel(image: Image, x: number, y: number): [number, number, number, number] {
  const at = (Math.round(y) * image.width + Math.round(x)) * 4;
  return [image.data[at]!, image.data[at + 1]!, image.data[at + 2]!, image.data[at + 3]!];
}

function each(image: Image, visit: (x: number, y: number, r: number, g: number, b: number, a: number) => void) {
  const { data, width, height } = image;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4;
      visit(x, y, data[at]!, data[at + 1]!, data[at + 2]!, data[at + 3]!);
    }
  }
}

/** Where a point of the drawing lands in the image: the script scales the art and turns it by 8 degrees. */
function placed(x: number, y: number, scale: number): [number, number] {
  const angle = (-8 * Math.PI) / 180;
  const dx = (x - 516) * scale;
  const dy = (y - 540) * scale;
  return [512 + dx * Math.cos(angle) - dy * Math.sin(angle), 512 + dx * Math.sin(angle) + dy * Math.cos(angle)];
}

describe('app icon', () => {
  it('T-ICON-001: the six icon files are 1024 by 1024 px', () => {
    for (const file of FILES) {
      const image = read(file);
      expect([file, image.width, image.height]).toEqual([file, SIZE, SIZE]);
    }
  });

  it('T-ICON-002: the three iPhone icons are fully opaque', () => {
    for (const file of ['icon.png', 'icon-dark.png', 'icon-tinted.png']) {
      const image = read(file);
      let lowest = 255;
      each(image, (_x, _y, _r, _g, _b, a) => {
        if (a < lowest) lowest = a;
      });
      expect([file, lowest]).toEqual([file, 255]);
      for (const [x, y] of [[0, 0], [SIZE - 1, 0], [0, SIZE - 1], [SIZE - 1, SIZE - 1]] as const) {
        expect(pixel(image, x, y)[3]).toBe(255);
      }
    }
  });

  it('T-ICON-003: icon-tinted.png is greyscale', () => {
    let coloured = 0;
    each(read('icon-tinted.png'), (_x, _y, r, g, b) => {
      if (r !== g || g !== b) coloured += 1;
    });
    expect(coloured).toBe(0);
  });

  it('T-ICON-004: the Android layers stay inside the safe circle and the monochrome layer is one colour with the car cut out', () => {
    for (const file of ['adaptive-icon-foreground.png', 'adaptive-icon-monochrome.png']) {
      let outside = 0;
      let visible = 0;
      each(read(file), (x, y, _r, _g, _b, a) => {
        if (a <= 8) return;
        visible += 1;
        if (Math.hypot(x - 512, y - 512) > SAFE_RADIUS) outside += 1;
      });
      expect([file, visible > 0, outside]).toEqual([file, true, 0]);
    }

    const mono = read('adaptive-icon-monochrome.png');
    const colours = new Set<string>();
    each(mono, (_x, _y, r, g, b, a) => {
      if (a > 8) colours.add(`${r},${g},${b}`);
    });
    expect(colours.size).toBe(1);

    // The car body is a hole in the pack. Pack pixels next to the car stay solid.
    const [carX, carY] = placed(512, 690, SAFE_SCALE);
    expect(pixel(mono, carX, carY)[3]).toBeLessThanOrEqual(8);
    const [packX, packY] = placed(260, 570, SAFE_SCALE);
    expect(pixel(mono, packX, packY)[3]).toBe(255);
  });

  it('T-ICON-005: app.json names the six files and the blue backgrounds, and the documents and their images exist', () => {
    const expo = appJson.expo as Record<string, any>;
    expect(expo.icon).toBe('./assets/icon.png');
    expect(expo.ios.icon).toEqual({
      light: './assets/icon.png',
      dark: './assets/icon-dark.png',
      tinted: './assets/icon-tinted.png',
    });
    expect(expo.android.adaptiveIcon).toEqual({
      backgroundColor: '#2563EB',
      foregroundImage: './assets/adaptive-icon-foreground.png',
      monochromeImage: './assets/adaptive-icon-monochrome.png',
    });
    const splash = expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-splash-screen');
    expect(splash[1]).toEqual({ backgroundColor: '#2563EB', image: './assets/splash-icon.png', imageWidth: 160 });
    for (const path of [expo.icon, ...Object.values(expo.ios.icon), expo.android.adaptiveIcon.foregroundImage,
      expo.android.adaptiveIcon.monochromeImage,
      splash[1].image,
    ]) {
      expect(existsSync(join(root, path as string))).toBe(true);
    }

    expect(existsSync(join(root, 'docs', 'app-icon.md'))).toBe(true);
    const readme = readFileSync(join(root, 'README.md'), 'utf8');
    expect(readme).toContain('docs/app-icon.md');
    for (const file of ['README.md', join('docs', 'app-icon.md')]) {
      const text = existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '';
      for (const match of text.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) {
        expect([file, match[1], existsSync(join(root, dirname(file), match[1]!))]).toEqual([file, match[1], true]);
      }
    }
  });
});
