import { copyFile, mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const publicDir = path.join(root, 'public');
const target = path.resolve(publicDir, 'art-kit');
if (path.dirname(target) !== publicDir) throw new Error('Refusing to write art outside public/art-kit');
await rm(target, { recursive: true, force: true });
await mkdir(path.join(target, 'backgrounds'), { recursive: true });
await mkdir(path.join(target, 'characters', 'full'), { recursive: true });
await mkdir(path.join(target, 'characters', 'preview'), { recursive: true });

const sourceBackgrounds = path.join(root, 'assets', 'kit', 'backgrounds');
for (const name of ['aurora-forest', 'alpine-village', 'winter-garden', 'frozen-lake', 'observatory-terrace']) {
  await copyFile(path.join(sourceBackgrounds, `${name}.webp`), path.join(target, 'backgrounds', `${name}.webp`));
}

const sourceCharacters = path.join(root, 'assets', 'kit', 'characters');
for (const name of ['fox-courier', 'owl-astronomer', 'evergreen-spirit', 'reindeer-bellkeeper']) {
  const input = path.join(sourceCharacters, `${name}.png`);
  await sharp(input).webp({ quality: 89, alphaQuality: 100, effort: 6 }).toFile(path.join(target, 'characters', 'full', `${name}.webp`));
  await sharp(input).resize({ width: 164, height: 246, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 95, effort: 6 }).toFile(path.join(target, 'characters', 'preview', `${name}.webp`));
}

const sourceArchive = path.join(root, 'assets', 'source');
const archivedHero = path.join(sourceArchive, 'winter-globe.png');
const publicHero = path.join(publicDir, 'winter-globe.png');
await mkdir(sourceArchive, { recursive: true });
let sourceHero = archivedHero;
try { await stat(sourceHero); } catch { sourceHero = publicHero; await copyFile(sourceHero, archivedHero); }
await sharp(sourceHero).webp({ quality: 82, effort: 6 }).toFile(path.join(publicDir, 'winter-globe.webp'));
try { await rm(publicHero); } catch {}

console.log('Prepared optimized public art. Original hero source is preserved in assets/source.');
