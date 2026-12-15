import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'assets', 'kit');
const backgrounds = ['aurora-forest', 'alpine-village', 'winter-garden'];
const colors = [
  ['amethyst', '#5a248b', '#d29fff'], ['rose-quartz', '#9f4f97', '#ffcaeb'],
  ['midnight', '#1d1a59', '#9991f8'], ['frost', '#4f92b1', '#e0f6ff'],
  ['champagne', '#9e7137', '#ffe0a1'],
];
const paths = [
  ['heirloom', 'M384 216 C494 216 554 297 550 397 C546 497 474 570 384 570 C294 570 222 497 218 397 C214 297 274 216 384 216 Z'],
  ['lantern', 'M384 224 C461 252 534 320 526 410 C518 493 463 558 384 574 C305 558 250 493 242 410 C234 320 307 252 384 224 Z'],
  ['icicle', 'M384 224 C423 283 476 344 472 417 C468 495 433 556 384 580 C335 556 300 495 296 417 C292 344 345 283 384 224 Z'],
  ['locket', 'M384 220 C495 221 543 317 524 420 C507 513 452 562 384 562 C316 562 261 513 244 420 C225 317 273 221 384 220 Z'],
  ['bell', 'M384 218 C467 218 529 274 528 355 C528 413 490 439 484 497 C475 560 441 582 384 582 C327 582 293 560 284 497 C278 439 240 413 240 355 C239 274 301 218 384 218 Z'],
];
const symbols = [['star','✦'],['snowflake','❄'],['crescent','☾'],['spark','✧'],['heart','♥']];
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768">${body}</svg>`;
await mkdir(out, { recursive: true });
for (const name of backgrounds) {
  await sharp(path.join(root, 'assets', 'backgrounds', `${name}.png`)).resize(768, 768).webp({ quality: 83, effort: 6 }).toFile(path.join(out, `background-${name}.webp`));
}
for (const [shapeName, d] of paths) for (const [colorName, dark, light] of colors) {
  const body = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${light}"/><stop offset=".45" stop-color="${dark}"/><stop offset="1" stop-color="#130c34"/></linearGradient><radialGradient id="shine" cx=".3" cy=".2" r=".7"><stop stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><path d="${d}" fill="url(#g)" stroke="#f8e5ff" stroke-width="4"/><path d="${d}" fill="url(#shine)"/><rect x="352" y="205" width="64" height="30" rx="7" fill="#dfc88f" stroke="#fff4cf" stroke-width="3"/><path d="M365 207 V187 A19 19 0 0 1 403 187 V207" fill="none" stroke="#f9e5ae" stroke-width="7"/>`;
  await writeFile(path.join(out, `ornament-${shapeName}-${colorName}.svg`), svg(body));
}
for (const [name, symbol] of symbols) {
  await writeFile(path.join(out, `charm-${name}.svg`), svg(`<text x="384" y="447" text-anchor="middle" font-size="137" font-family="Georgia,serif" fill="#fff7db">${symbol}</text>`));
}
const hash = (await import('node:crypto')).createHash;
for (let sky = 0; sky < 10; sky++) {
  const dots = Array.from({ length: 11 }, (_, i) => {
    const b = hash('sha256').update(`wish-upon-37-art-v1:sky:${sky}:${i}`).digest();
    return `<circle cx="${55+b[0]/255*658}" cy="${55+b[1]/255*440}" r="${1.3+b[2]/255*3.5}" fill="#fff5d7" opacity="${.3+b[3]/255*.5}"/>`;
  }).join('');
  await writeFile(path.join(out, `starfield-${String(sky+1).padStart(2,'0')}.svg`), svg(dots));
}
console.log('Created 43 reusable art layers in assets/kit');
