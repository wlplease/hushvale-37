import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const input = path.join(root, 'assets', 'character-direction-sheet.png');
const output = path.join(root, 'assets', 'character-trait-kit');
await mkdir(output, { recursive: true });

// The source is a four-character holiday concept sheet. Extract each complete
// figure consistently as a reference/base variant. It is not yet a set of
// independently illustrated garment overlays, so the inventory says so.
const source = sharp(input);
const meta = await source.metadata();
const cells = [
  ['fox-courier', 0, 0], ['owl-astronomer', 1, 0],
  ['evergreen-spirit', 0, 1], ['reindeer-bellkeeper', 1, 1],
];
const width = meta.width ?? 1024;
const height = meta.height ?? 1536;
const cellWidth = Math.floor(width / 2);
const cellHeight = Math.floor(height / 2);
const entries = [];
for (const [name, col, row] of cells) {
  const file = `bases/${name}.webp`;
  const target = path.join(output, file);
  await mkdir(path.dirname(target), { recursive: true });
  await sharp(input)
    .extract({ left: col * cellWidth, top: row * cellHeight, width: cellWidth, height: cellHeight })
    .resize({ width: 640, height: 900, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, effort: 6 })
    .toFile(target);
  entries.push({ file, layer: 'base-reference', family: name, composable: false, source: 'character-direction-sheet.png' });
}

const layerPlan = {
  schema: 'hushvale-37/character-layer-plan-v1',
  purpose: 'Production plan for independently composable character artwork. Do not use as the mint manifest.',
  canvas: { width: 1024, height: 1280, alignment: 'center-front, feet baseline y=1110, common body bounds x=150..874 y=220..1110' },
  visualDirection: 'classic storybook winter naturalism, tactile fur and woven fabric, restrained Base purple accents, warm candlelight, elegant ornament, no chibi proportions or noisy effects',
  layers: [
    { id: 'scene', variants: ['aurora-forest','alpine-village','winter-garden','frozen-lake','observatory-terrace'], z: 0, source: 'assets/kit/backgrounds', status: 'existing' },
    { id: 'base', variants: ['fox-courier','owl-astronomer','evergreen-spirit','reindeer-bellkeeper'], z: 10, source: 'bases', status: 'reference-only, needs clean transparent standalone art' },
    { id: 'coat-pattern', variants: ['russet','winter-silver','smoke','moon-cream','copper-speckle','frost-tipped'], z: 20, status: 'needs four family-compatible transparent variants per species' },
    { id: 'eyes', variants: ['amber','ice-blue','violet','moss-green','star-fleck'], z: 30, status: 'needs transparent face-aligned overlays per species' },
    { id: 'headwear', variants: ['plum-trapper-cap','stargazer-hood','holly-circlet','snow-beret','bellkeeper-crown','bare'], z: 40, status: 'needs transparent aligned variants per species' },
    { id: 'outerwear', variants: ['velvet-courier-coat','embroidered-cape','cable-knit-wrap','winter-waistcoat','moonlit-cloak','none'], z: 50, status: 'needs transparent torso/arm overlays per species' },
    { id: 'held-item', variants: ['wish-letter','brass-lantern','celestial-globe','silver-bell','evergreen-wand','glass-ornament','none'], z: 60, status: 'needs hand-aligned variants per species' },
    { id: 'neckwear', variants: ['violet-scarf','gold-bell-ribbon','snowflake-medallion','star-chart-pendant','none'], z: 70, status: 'needs transparent aligned variants per species' },
    { id: 'aura', variants: ['soft-snow','violet-starlight','aurora-ribbon','ember-glow'], z: 80, status: 'needs subtle transparent overlays' },
    { id: 'rarity-frame', variants: ['common-violet','uncommon-frost','rare-amethyst','legendary-gilded'], z: 90, status: 'needs designed transparent frame overlays; rarity assigned by canonical recipe' },
  ],
  composition: 'scene → base → coat-pattern → eyes → headwear → outerwear → held-item → neckwear → aura → rarity-frame',
  compatibility: 'Use species-specific overlay variants or explicit compatibility maps. Never compose arbitrary bounding boxes. Every token image must be rendered from its exact layer IDs, and metadata attributes must report those exact values.',
  target: '3,700 unique combinations; rarity percentages must be counted from final compatible recipes before publishing a new commitment.',
};
await writeFile(path.join(output, 'layer-plan-v1.json'), `${JSON.stringify(layerPlan, null, 2)}\n`);
const inventory = {
  schema: 'hushvale-37/character-trait-inventory-v1',
  note: 'This is a design-stage upload. The four base references are cropped from a composited direction sheet and are not production-transparent mint layers. Additional compatible trait illustrations listed in the plan must be created before mint launch.',
  files: entries,
  plannedLayerTypes: layerPlan.layers.map(({ id, variants, status }) => ({ id, variants, status })),
};
await writeFile(path.join(output, 'inventory.json'), `${JSON.stringify(inventory, null, 2)}\n`);

const upload = path.join(root, 'pinata-upload', 'art-kit', 'character-trait-kit');
await mkdir(upload, { recursive: true });
for (const entry of entries) {
  const bytes = await readFile(path.join(output, entry.file));
  const target = path.join(upload, entry.file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}
await writeFile(path.join(upload, 'layer-plan-v1.json'), `${JSON.stringify(layerPlan, null, 2)}\n`);
await writeFile(path.join(upload, 'inventory.json'), `${JSON.stringify(inventory, null, 2)}\n`);
console.log(`Prepared ${entries.length} compact character base references and a ${layerPlan.layers.length}-layer production plan at ${path.relative(root, output)}.`);
