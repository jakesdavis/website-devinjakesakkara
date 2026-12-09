// Generates QR codes and web-optimised slideshow photos.
// Usage: npm run build   (re-run after adding photos to /assets)
import { mkdir, readdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = path.join(root, 'assets');
const photosDir = path.join(root, 'photos');
const qrDir = path.join(root, 'qr');

const COLORS = { cream: '#FBEBD2', caramel: '#8A5A3C' };

const venues = {
  baptism: 'https://maps.app.goo.gl/4YcLHLcktxQ6UL699',
  reception: 'https://maps.app.goo.gl/6bnJjxB5uYzCySj98',
};

await mkdir(qrDir, { recursive: true });
for (const [name, url] of Object.entries(venues)) {
  const svg = await QRCode.toString(url, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 2,
    color: { dark: COLORS.caramel, light: COLORS.cream },
  });
  await writeFile(path.join(qrDir, `${name}.svg`), svg);
  console.log(`QR  qr/${name}.svg`);
}

await rm(photosDir, { recursive: true, force: true });
await mkdir(photosDir, { recursive: true });

const files = (await readdir(assetsDir))
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const photos = [];
for (const file of files) {
  const out = `${path.parse(file).name.replace(/[^\w-]+/g, '_')}.jpg`;
  await sharp(path.join(assetsDir, file))
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(path.join(photosDir, out));
  photos.push(`photos/${out}`);
  console.log(`IMG photos/${out}`);
}

// A .js manifest (not .json) so the site also works when opened via file://
await writeFile(
  path.join(photosDir, 'photos.js'),
  `window.PHOTOS = ${JSON.stringify(photos, null, 2)};\n`,
);
