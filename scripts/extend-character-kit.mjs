import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'assets', 'kit', 'characters');
await mkdir(out, { recursive: true });
for (const name of ['fox-courier', 'owl-astronomer', 'evergreen-spirit', 'reindeer-bellkeeper']) {
  await sharp(path.join(root, 'assets', 'characters', `${name}.png`))
    .resize({ width: 520, height: 700, fit: 'inside', withoutEnlargement: true })
    .png({ palette: true, quality: 82, effort: 8 })
    .toFile(path.join(out, `${name}.png`));
}
console.log('Optimized four transparent character assets');
