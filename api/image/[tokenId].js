import sharp from 'sharp';
import { charmGlyph, paletteHex, tokenRecipe } from '../_lib/collection.js';

const xml = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const backgroundName = value => value.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join(' ');
const characterName = value => value.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join(' ');

function overlaySvg(recipe, tokenId) {
  const color = recipe.rarity === 'Legendary' ? '#ffe0a1' : recipe.rarity === 'Rare' ? '#e5c2ff' : paletteHex[recipe.trim];
  const stars = Array.from({ length: 8 + recipe.starfield * 2 }, (_, i) => {
    const x = 76 + ((i * 157 + recipe.starfield * 73) % 872);
    const y = 215 + ((i * 97 + recipe.starfield * 41) % 670);
    const radius = i % 4 === 0 ? 2.4 : 1.2;
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="#fff3d9" opacity="${i % 3 === 0 ? '.72' : '.43'}"/>`;
  }).join('');
  const charm = charmGlyph[recipe.charm];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1280" viewBox="0 0 1024 1280"><defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0f071f" stop-opacity=".42"/><stop offset=".47" stop-color="#10071f" stop-opacity=".05"/><stop offset="1" stop-color="#0d061c" stop-opacity=".92"/></linearGradient><radialGradient id="glow"><stop stop-color="${paletteHex[recipe.trim]}" stop-opacity=".3"/><stop offset="1" stop-color="${paletteHex[recipe.trim]}" stop-opacity="0"/></radialGradient></defs><rect width="1024" height="1280" fill="url(#shade)"/><ellipse cx="512" cy="610" rx="480" ry="510" fill="url(#glow)"/>${stars}<rect x="30" y="30" width="964" height="1220" rx="44" fill="none" stroke="${color}" stroke-width="${recipe.rarity === 'Legendary' ? 8 : recipe.rarity === 'Rare' ? 5 : 3}"/><text x="76" y="106" fill="#fff" font-family="sans-serif" font-size="25" font-weight="800" letter-spacing="3">✳ HUSHVALE 37</text><rect x="72" y="132" width="210" height="44" rx="22" fill="#150a28" fill-opacity=".84" stroke="${color}" stroke-width="2"/><text x="91" y="161" fill="${color}" font-family="sans-serif" font-size="18" font-weight="800">${xml(recipe.rarity.toUpperCase())}</text><circle cx="887" cy="164" r="56" fill="#170b2b" fill-opacity=".92" stroke="${color}" stroke-width="3"/><text x="887" y="184" text-anchor="middle" fill="#fff0c7" font-family="sans-serif" font-size="58">${xml(charm)}</text><rect x="30" y="960" width="964" height="292" fill="#0d061c" fill-opacity=".9"/><text x="512" y="1046" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="42" font-weight="800">${xml(characterName(recipe.character).toUpperCase())}</text><text x="512" y="1085" text-anchor="middle" fill="#e4d3f4" font-family="sans-serif" font-size="18" letter-spacing="2">HUSHVALE 37 · #${String(tokenId).padStart(5, '0')} · ${xml(recipe.rarity.toUpperCase())}</text><text x="512" y="1190" text-anchor="middle" fill="#d8b9f2" font-family="sans-serif" font-size="20">${xml(backgroundName(recipe.background))} · ${xml(`Constellation ${String(recipe.starfield + 1).padStart(2, '0')}`)}</text></svg>`;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    const token = await tokenRecipe(req.query.tokenId);
    const kitRoot = process.env.ART_KIT_GATEWAY_URL?.replace(/\/$/, '');
    if (!kitRoot || !/^https:\/\//.test(kitRoot)) return res.status(503).json({ error: 'art_kit_not_configured' });
    const backgroundUrl = `${kitRoot}/backgrounds/${token.recipe.background}.webp`;
    const characterUrl = `${kitRoot}/characters/full/${token.recipe.character}.webp`;
    const [backgroundResponse, characterResponse] = await Promise.all([
      fetch(backgroundUrl, { signal: AbortSignal.timeout(8000) }),
      fetch(characterUrl, { signal: AbortSignal.timeout(8000) }),
    ]);
    if (!backgroundResponse.ok || !characterResponse.ok) throw new Error('ipfs_art_unavailable');
    const [background, character] = await Promise.all([backgroundResponse.arrayBuffer(), characterResponse.arrayBuffer()]);
    const characterImage = sharp(Buffer.from(character)).resize({ width: 700, height: 810, fit: 'inside', withoutEnlargement: true }).png();
    const characterBuffer = await characterImage.toBuffer();
    const dimensions = await sharp(characterBuffer).metadata();
    const rendered = await sharp(Buffer.from(background))
      .resize(1024, 1280, { fit: 'cover' })
      .composite([
        { input: characterBuffer, left: Math.floor((1024 - dimensions.width) / 2), top: 200 },
        { input: Buffer.from(overlaySvg(token.recipe, token.tokenId)) },
      ])
      .webp({ quality: 91, alphaQuality: 100, effort: 6 })
      .toBuffer();
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Content-Disposition', `inline; filename="hushvale-37-${String(token.tokenId).padStart(5, '0')}.webp"`);
    res.setHeader('Cache-Control', 'public, s-maxage=31536000, immutable');
    return res.status(200).send(rendered);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'invalid_token_id' || message === 'token_not_minted') return res.status(404).json({ error: 'token_not_found' });
    console.error('Token image unavailable', message);
    return res.status(503).json({ error: 'image_unavailable' });
  }
}
