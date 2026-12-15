import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(path.join(root, 'collection', 'manifest-v1.json'), 'utf8'));
export const MAX_SUPPLY = manifest.count;
const recipeFromEntry = entry => ({
  character: manifest.characters[entry.character],
  background: manifest.backgrounds[entry.background],
  trim: entry.trim,
  charm: entry.charm,
  starfield: entry.starfield,
  rarity: entry.rarity,
  serial: entry.index,
});
export const getRecipe = id => {
  if (!Number.isInteger(id) || id < 1 || id > MAX_SUPPLY) throw new RangeError('Invalid recipe index');
  return recipeFromEntry(manifest.entries[id - 1]);
};
export const rarityCounts = () => ({ ...manifest.rarityCounts });
export const manifestCommitment = manifest.commitment;

export function renderCardSvg(id) {
  const recipe = getRecipe(id);
  const colors = ['#d29fff', '#ffcaeb', '#9991f8', '#e0f6ff', '#ffe0a1'];
  const light = colors[recipe.trim];
  const charms = ['✦', '❄', '☾', '✧', '♥'];
  const dots = Array.from({ length: 8 + recipe.starfield * 2 }, (_, i) => {
    const x = 35 + ((i * 157 + recipe.starfield * 73) % 698);
    const y = 25 + ((i * 97 + recipe.starfield * 41) % 440);
    return `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff5d7" opacity=".48"/>`;
  }).join('');
  const rim = recipe.rarity === 'Legendary' ? '#ffe5a7' : recipe.rarity === 'Rare' ? '#e8c2ff' : light;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768"><rect width="768" height="768" fill="#201039"/><circle cx="384" cy="340" r="250" fill="${light}" fill-opacity=".13"/>${dots}<circle cx="384" cy="340" r="240" fill="none" stroke="${rim}" stroke-opacity=".6" stroke-width="${recipe.rarity === 'Legendary' ? 7 : 2}"/><text x="384" y="645" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="23">${recipe.character.replaceAll('-', ' ').toUpperCase()}</text><text x="384" y="695" text-anchor="middle" fill="#e9d7f8" font-family="sans-serif" font-size="16">${recipe.rarity.toUpperCase()} · ${charms[recipe.charm]} · #${id}</text></svg>`;
}
