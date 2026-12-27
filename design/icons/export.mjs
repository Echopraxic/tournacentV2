// Renders svg/ to the image files the app and website use.
// sharp is borrowed from web/ (run `npm install` there first).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const sharp = createRequire(join(root, 'web', 'package.json'))('sharp');

async function render(name, size, opaque = false) {
  const svg = readFileSync(join(here, 'svg', `${name}.svg`));
  const viewBox = Number(/viewBox="0 0 (\d+)/.exec(svg)[1]);
  // Draw at 2x or more, then shrink, for clean edges
  const density = Math.max(72, (72 * Math.max(size * 2, 1024)) / viewBox);
  const big = await sharp(svg, { density }).png().toBuffer();
  let img = sharp(big).resize(size, size);
  if (opaque) img = img.flatten({ background: '#1b5535' }).removeAlpha();
  return img.png({ compressionLevel: 9 }).toBuffer();
}

const targets = [
  ['app-icon', 1024, 'assets/images/icon.png', true], // App Store rejects alpha
  ['adaptive-foreground', 1024, 'assets/images/adaptive-foreground.png'],
  ['adaptive-monochrome', 1024, 'assets/images/adaptive-monochrome.png'],
  ['splash-icon', 1024, 'assets/images/splash-icon.png'],
  ['notification-icon', 96, 'assets/images/notification-icon.png'],
  ['favicon', 48, 'assets/images/favicon.png'],
  ['app-icon', 180, 'web/app/apple-icon.png', true],
  ['app-icon', 512, 'web/app/icon.png', true],
];
for (const [name, size, out, opaque] of targets) {
  writeFileSync(join(root, out), await render(name, size, opaque));
}

// favicon.ico: PNG images behind a small directory header
const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map((s) => render('favicon', s)));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
pngs.forEach((png, i) => {
  const e = 6 + 16 * i;
  head[e] = head[e + 1] = sizes[i];
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(png.length, e + 8);
  head.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
writeFileSync(join(root, 'web/app/favicon.ico'), Buffer.concat([head, ...pngs]));
