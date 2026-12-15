import { createHash } from 'node:crypto';
const backgrounds = ['aurora-forest', 'alpine-village', 'winter-garden'];
const ornaments = ['heirloom', 'lantern', 'icicle', 'locket', 'bell'];
const colors = ['amethyst', 'rose-quartz', 'midnight', 'frost', 'champagne'];
const charms = ['star', 'snowflake', 'crescent', 'spark', 'heart'];
const seed = 'wish-upon-37-art-v1';
const hash = value => createHash('sha256').update(value).digest();

const combos = [];
for (let bg = 0; bg < 3; bg++) for (let shape = 0; shape < 5; shape++)
  for (let color = 0; color < 5; color++) for (let charm = 0; charm < 5; charm++)
    for (let sky = 0; sky < 10; sky++) combos.push({ bg, shape, color, charm, sky });
combos.sort((a, b) => Buffer.compare(hash(seed + JSON.stringify(a)), hash(seed + JSON.stringify(b))));
export const MAX_SUPPLY = 3700;
export const recipeCommitment = createHash('sha256').update(JSON.stringify(combos.slice(0, MAX_SUPPLY))).digest('hex');

export function getRecipe(tokenId) {
  if (!Number.isInteger(tokenId) || tokenId < 1 || tokenId > MAX_SUPPLY) throw new RangeError('Invalid token ID');
  return combos[tokenId - 1];
}

export function tokenMetadata(tokenId, imageURL) {
  const r = getRecipe(tokenId);
  if (!imageURL.startsWith('https://') && !imageURL.startsWith('ipfs://')) throw new Error('Expected IPFS or HTTPS image URL');
  return {
    name: `Wish Upon 37 #${tokenId}`,
    description: 'A winter keepsake from an independent community art project. No promised utility or financial return.',
    image: imageURL,
    attributes: [
      { trait_type: 'Winter World', value: backgrounds[r.bg].replaceAll('-', ' ') },
      { trait_type: 'Ornament', value: ornaments[r.shape] },
      { trait_type: 'Glow', value: colors[r.color].replaceAll('-', ' ') },
      { trait_type: 'Charm', value: charms[r.charm] },
      { trait_type: 'Starfield', value: `Sky ${r.sky + 1}` },
    ],
  };
}
