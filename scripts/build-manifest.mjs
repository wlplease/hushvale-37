import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AbiCoder, concat, getBytes, keccak256 } from 'ethers';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'collection');
const outFile = path.join(outDir, 'manifest-v1.json');
const commitmentFile = path.join(outDir, 'manifest-v1.sha256');
const rarityCounts = { Common: 2413, Uncommon: 900, Rare: 350, Legendary: 37 };
const characters = ['fox-courier', 'owl-astronomer', 'evergreen-spirit', 'reindeer-bellkeeper'];
const backgrounds = ['aurora-forest', 'alpine-village', 'winter-garden', 'frozen-lake', 'observatory-terrace'];
const trims = ['violet-velvet', 'rose-frost', 'midnight-indigo', 'glacier-blue', 'gilded-amber'];
const charms = ['north-star', 'snowflake', 'crescent-moon', 'wish-spark', 'kindness-heart'];
const starfields = Array.from({ length: 10 }, (_, i) => `constellation-${String(i + 1).padStart(2, '0')}`);
const seed = 'hushvale-37-manifest-v1';

function hash32(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function seededRandom(seedValue) {
  let state = seedValue >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

const possibilities = [];
for (let character = 0; character < characters.length; character++)
  for (let background = 0; background < backgrounds.length; background++)
    for (let trim = 0; trim < trims.length; trim++)
      for (let charm = 0; charm < charms.length; charm++)
        for (let starfield = 0; starfield < starfields.length; starfield++)
          possibilities.push({ character, background, trim, charm, starfield });

const random = seededRandom(hash32(seed));
shuffle(possibilities, random);
const selected = possibilities.slice(0, 3700);
const raritySlots = Object.entries(rarityCounts).flatMap(([rarity, count]) => Array(count).fill(rarity));
shuffle(raritySlots, random);
shuffle(selected, random);
const entries = selected.map((traits, index) => ({ index, ...traits, rarity: raritySlots[index] }));
const rarityCodes = { Common: 0, Uncommon: 1, Rare: 2, Legendary: 3 };
const coder = AbiCoder.defaultAbiCoder();
const leaves = entries.map(entry => keccak256(coder.encode(
  ['uint16', 'uint8', 'uint8', 'uint8', 'uint8', 'uint8', 'uint8'],
  [entry.index, rarityCodes[entry.rarity], entry.character, entry.background, entry.trim, entry.charm, entry.starfield],
)));
let tree = [leaves];
while (tree.at(-1).length > 1) {
  const current = tree.at(-1);
  const next = [];
  for (let i = 0; i < current.length; i += 2) {
    const left = current[i];
    const right = current[i + 1] ?? left;
    const [a, b] = BigInt(left) < BigInt(right) ? [left, right] : [right, left];
    next.push(keccak256(concat([getBytes(a), getBytes(b)])));
  }
  tree.push(next);
}
const merkleRoot = tree.at(-1)[0];
const payload = { schema: 'hushvale-37/manifest-v1', seed, count: entries.length, rarityCounts, characters, backgrounds, trims, charms, starfields, merkleEncoding: 'keccak256(abi.encode(uint16 index,uint8 rarity,uint8 character,uint8 background,uint8 trim,uint8 charm,uint8 starfield)); sorted-pair tree; duplicate odd leaf', merkleRoot, entries };
const canonical = JSON.stringify(payload);
const commitment = createHash('sha256').update(canonical).digest('hex');
payload.commitment = `sha256:${commitment}`;

await mkdir(outDir, { recursive: true });
await writeFile(outFile, `${JSON.stringify(payload, null, 2)}\n`);
await writeFile(commitmentFile, `sha256 ${commitment}\n`);
console.log(`Wrote ${entries.length} unique recipes. SHA-256 ${commitment}`);
