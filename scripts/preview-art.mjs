import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { renderArtSvg, recipeForToken } from '../src/art.ts';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'collection', 'previews');
await mkdir(out, { recursive: true });
for (const id of [1, 37, 777, 2026, 3700]) {
  const svg = renderArtSvg(id);
  await sharp(Buffer.from(svg)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(out, `${id}.jpg`));
  console.log(id, recipeForToken(id));
}
