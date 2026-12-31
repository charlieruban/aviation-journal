import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const source = 'public/logo.svg';
const mask = Buffer.from(
  '<svg width="512" height="512"><rect width="512" height="512" rx="115" fill="#fff"/></svg>'
);
const rounded = await sharp(source)
  .resize(512, 512)
  .composite([{ input: mask, blend: 'dest-in' }])
  .png()
  .toBuffer();

const sizes = {
  'favicon-16x16.png': 16,
  'favicon-32x32.png': 32,
  'favicon-48x48.png': 48,
  'apple-touch-icon.png': 180,
  'android-chrome-192x192.png': 192,
  'android-chrome-512x512.png': 512
};
const pngs = {};
for (const [name, size] of Object.entries(sizes)) {
  pngs[size] = await sharp(rounded).resize(size, size).png().toBuffer();
  await writeFile(`public/${name}`, pngs[size]);
}

// ICO container embedding PNG images (16, 32, 48) for Google/browser support.
const entries = [16, 32, 48];
const header = Buffer.alloc(6 + entries.length * 16);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(entries.length, 4);
let offset = header.length;
entries.forEach((size, i) => {
  const at = 6 + i * 16;
  header[at] = size;
  header[at + 1] = size;
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(pngs[size].length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += pngs[size].length;
});
await writeFile('public/favicon.ico', Buffer.concat([header, ...entries.map((s) => pngs[s])]));
console.log('Generated favicon and app icons from public/logo.svg');
