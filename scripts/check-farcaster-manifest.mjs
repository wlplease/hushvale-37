import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { domainManifestSchema, safeParseMiniAppEmbed } from '@farcaster/miniapp-core';
import sharp from 'sharp';

const origin = 'https://hushvale37.vercel.app';
const manifest = JSON.parse(await readFile(new URL('../public/.well-known/farcaster.json', import.meta.url), 'utf8'));
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
domainManifestSchema.parse(manifest);

for (const key of ['iconUrl', 'homeUrl', 'imageUrl', 'splashImageUrl', 'heroImageUrl', 'ogImageUrl']) {
  assert.equal(new URL(manifest.miniapp[key]).origin, origin, `${key} must use the production origin`);
}
assert.equal(manifest.miniapp.canonicalDomain, 'hushvale37.vercel.app');
const launchImage = await sharp(fileURLToPath(new URL('../public/hushvale-launch-card.webp', import.meta.url))).metadata();
assert.equal(launchImage.width / launchImage.height, 1.5, 'Farcaster launch card should use a 3:2 aspect ratio');
assert.equal(launchImage.format, 'webp');
const splashImage = await sharp(fileURLToPath(new URL('../public/hushvale-splash.png', import.meta.url))).metadata();
assert.equal(splashImage.width, 200, 'Splash icon should be 200 pixels wide');
assert.equal(splashImage.height, 200, 'Splash icon should be 200 pixels high');
const embedMatch = html.match(/<meta name="fc:miniapp" content='([^']+)'\s*\/>/);
assert(embedMatch, 'Static page should include the fc:miniapp embed tag');
const embed = JSON.parse(embedMatch[1]);
assert.equal(safeParseMiniAppEmbed(embed).success, true, 'Farcaster share embed must match its schema');
assert.equal(new URL(embed.imageUrl).origin, origin, 'Share card must use the production origin');
assert.equal(
  Object.values(manifest.accountAssociation).every(value => value === ''),
  true,
  'Association values remain blank until signed for the production domain',
);

console.log(`Farcaster manifest schema and assets pass for ${origin}. Account association still needs the domain signature.`);
