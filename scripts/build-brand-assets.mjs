import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const publicDir = path.join(root, 'public');
const iconSvg = await readFile(path.join(publicDir, 'hushvale-icon.svg'));
await sharp(iconSvg).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.join(publicDir, 'hushvale-icon.png'));

const width = 1200;
const height = 630;
const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="wash"><stop stop-color="#12091e" stop-opacity=".02"/><stop offset=".43" stop-color="#160b29" stop-opacity=".12"/><stop offset=".58" stop-color="#160b29" stop-opacity=".96"/><stop offset="1" stop-color="#160b29"/></linearGradient>
    <linearGradient id="type" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff5d9"/><stop offset=".55" stop-color="#eed8ff"/><stop offset="1" stop-color="#d8b2ff"/></linearGradient>
    <radialGradient id="flare"><stop stop-color="#c893ff" stop-opacity=".24"/><stop offset="1" stop-color="#c893ff" stop-opacity="0"/></radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
  </defs>
  <ellipse cx="282" cy="327" rx="270" ry="310" fill="url(#flare)" filter="url(#soft)"/>
  <rect width="1200" height="630" fill="url(#wash)"/>
  <g fill="#fff0cb" opacity=".75"><circle cx="487" cy="83" r="2"/><circle cx="535" cy="183" r="1.5"/><circle cx="1143" cy="90" r="2"/><circle cx="1085" cy="472" r="1.5"/><circle cx="690" cy="551" r="1.5"/><circle cx="1014" cy="153" r="1"/></g>
  <path d="M512 0v630" stroke="#e8ccff" stroke-opacity=".12"/>
  <circle cx="592" cy="216" r="30" fill="#fff1c7" fill-opacity=".08" stroke="#efdaff" stroke-opacity=".52"/>
  <path d="M592 190c4 16 9 21 26 26-17 4-22 9-26 26-4-17-9-22-26-26 17-5 22-10 26-26Z" fill="#fff0c5"/>
  <text x="650" y="209" fill="#eddbfa" font-family="system-ui,sans-serif" font-size="15" font-weight="800" letter-spacing="4">A WISH-LIT WINTER WORLD</text>
  <text x="555" y="334" fill="url(#type)" font-family="Georgia,serif" font-size="80" font-weight="700" letter-spacing="-3">Hushvale</text>
  <text x="997" y="334" fill="#f3dfad" font-family="Georgia,serif" font-size="80" font-weight="700">37</text>
  <text x="560" y="394" fill="#fff" font-family="system-ui,sans-serif" font-size="26" font-weight="600">Leave a wish. Find your star.</text>
  <text x="560" y="438" fill="#d3c2e2" font-family="system-ui,sans-serif" font-size="17">Meet the keepers of a quiet, snow-lit valley.</text>
  <rect x="560" y="492" width="254" height="48" rx="24" fill="#f1e4ff"/>
  <text x="687" y="522" text-anchor="middle" fill="#291443" font-family="system-ui,sans-serif" font-size="12" font-weight="800" letter-spacing="2">STEP INTO HUSHVALE</text>
  <text x="560" y="584" fill="#b9a6ca" font-family="system-ui,sans-serif" font-size="10" font-weight="700" letter-spacing="2">AN INDEPENDENT COMMUNITY PROJECT</text>
</svg>`);
const image = path.join(publicDir, 'winter-globe.webp');
const metadata = await sharp(image).metadata();
const fitHeight = height;
const artWidth = Math.round(metadata.width * fitHeight / metadata.height);
const art = await sharp(image).resize({ height: fitHeight, fit: 'inside' }).webp({ quality: 88, effort: 5 }).toBuffer();
const left = Math.max(0, Math.floor((512 - artWidth) / 2));
await sharp({ create: { width, height, channels: 3, background: '#160b29' } })
  .composite([{ input: art, left, top: 0 }, { input: overlay, left: 0, top: 0 }])
  .webp({ quality: 88, effort: 6 })
  .toFile(path.join(publicDir, 'hushvale-social.webp'));

console.log('Built Hushvale 37 icon and social preview.');
