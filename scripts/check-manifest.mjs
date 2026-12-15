import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { AbiCoder, concat, getBytes, keccak256 } from 'ethers';

const root = path.resolve(import.meta.dirname, '..');
const manifestPath = path.join(root, 'collection', 'manifest-v1.json');
const payload = JSON.parse(await readFile(manifestPath, 'utf8'));
const recorded = (await readFile(path.join(root, 'collection', 'manifest-v1.sha256'), 'utf8')).trim().split(/\s+/)[1];
assert.equal(payload.schema, 'hushvale-37/manifest-v1');
assert.equal(payload.count, 3700);
assert.equal(payload.entries.length, 3700);
assert.deepEqual(payload.rarityCounts, { Common: 2413, Uncommon: 900, Rare: 350, Legendary: 37 });
assert.equal(new Set(payload.entries.map(({ character, background, trim, charm, starfield }) => `${character}/${background}/${trim}/${charm}/${starfield}`)).size, 3700, 'Trait combinations must be unique');
for (const [rarity, expected] of Object.entries(payload.rarityCounts)) assert.equal(payload.entries.filter(entry => entry.rarity === rarity).length, expected, `${rarity} count`);
for (const [index, entry] of payload.entries.entries()) assert.equal(entry.index, index, 'Recipe indexes must be contiguous and canonical');
const rarityCodes = { Common: 0, Uncommon: 1, Rare: 2, Legendary: 3 };
const coder = AbiCoder.defaultAbiCoder();
let tree = [payload.entries.map(entry => keccak256(coder.encode(['uint16', 'uint8', 'uint8', 'uint8', 'uint8', 'uint8', 'uint8'], [entry.index, rarityCodes[entry.rarity], entry.character, entry.background, entry.trim, entry.charm, entry.starfield])))];
while (tree.at(-1).length > 1) {
  const current = tree.at(-1); const next = [];
  for (let i = 0; i < current.length; i += 2) {
    const left = current[i]; const right = current[i + 1] ?? left;
    const [a, b] = BigInt(left) < BigInt(right) ? [left, right] : [right, left];
    next.push(keccak256(concat([getBytes(a), getBytes(b)])));
  }
  tree.push(next);
}
assert.equal(payload.merkleRoot, tree.at(-1)[0], 'Merkle root must commit to every indexed recipe');
const { commitment, ...committedPayload } = payload;
const actual = createHash('sha256').update(JSON.stringify(committedPayload)).digest('hex');
assert.equal(actual, recorded, 'Manifest commitment must match the canonical JSON payload');
assert.equal(commitment, `sha256:${actual}`, 'Embedded manifest commitment must match');
console.log(`Manifest verified. ${payload.count} unique recipes. SHA-256 ${actual}`);
