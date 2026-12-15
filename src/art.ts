import manifest from '../collection/manifest-v1.json';

export const MAX_SUPPLY = 3700;
export const RARITIES = ['Common', 'Uncommon', 'Rare', 'Legendary'] as const;
export type Rarity = typeof RARITIES[number];
export type Recipe = { character: string; background: string; trim: number; charm: number; starfield: number; rarity: Rarity; serial: number };
type Manifest = { commitment: string; merkleRoot: `0x${string}`; entries: Array<{ index: number; character: number; background: number; trim: number; charm: number; starfield: number; rarity: Rarity }>; characters: string[]; backgrounds: string[] };
const collection = manifest as Manifest;
export const recipeCommitment = collection.commitment;
export const recipeMerkleRoot = collection.merkleRoot;

export function recipeForToken(id: number): Recipe {
  if (!Number.isInteger(id) || id < 1 || id > MAX_SUPPLY) throw new RangeError('Invalid token ID');
  const row = collection.entries[id - 1];
  return { character: collection.characters[row.character], background: collection.backgrounds[row.background], trim: row.trim, charm: row.charm, starfield: row.starfield, rarity: row.rarity, serial: row.index };
}

export function renderArtSvg(id: number) {
  const recipe = recipeForToken(id);
  const palette = ['#d29fff', '#ffcaeb', '#9991f8', '#e0f6ff', '#ffe0a1'][recipe.trim];
  const charm = ['✦', '❄', '☾', '✧', '♥'][recipe.charm];
  const dots = Array.from({ length: 8 + recipe.starfield * 2 }, (_, i) => {
    const x = 35 + ((i * 157 + recipe.starfield * 73) % 698);
    const y = 25 + ((i * 97 + recipe.starfield * 41) % 440);
    return `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff5d7" opacity=".48"/>`;
  }).join('');
  const rim = recipe.rarity === 'Legendary' ? '#ffe5a7' : recipe.rarity === 'Rare' ? '#e8c2ff' : palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768"><defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#130a32"/><stop offset="1" stop-color="#422b69"/></linearGradient><radialGradient id="halo"><stop stop-color="${palette}" stop-opacity=".38"/><stop offset="1" stop-color="${palette}" stop-opacity="0"/></radialGradient></defs><rect width="768" height="768" fill="url(#bg)"/><circle cx="384" cy="305" r="330" fill="url(#halo)"/>${dots}<circle cx="384" cy="300" r="300" fill="none" stroke="${rim}" stroke-opacity=".7" stroke-width="${recipe.rarity === 'Legendary' ? 5 : 2}"/><text x="384" y="645" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="23">${recipe.character.replace(/-/g, ' ').toUpperCase()}</text><text x="384" y="695" text-anchor="middle" fill="#e9d7f8" font-family="sans-serif" font-size="16">${recipe.rarity.toUpperCase()} · ${charm} · #${String(id).padStart(5, '0')}</text></svg>`;
}
