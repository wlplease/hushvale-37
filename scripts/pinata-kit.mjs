import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
await import('./prepare-public-assets.mjs');

const root = path.resolve(import.meta.dirname, '..');
try { process.loadEnvFile(path.join(root, '.env.local')); }
catch (error) { if (error?.code !== 'ENOENT') throw error; }
const token = process.env.PINATA_JWT;
const checkOnly = process.argv.includes('--check');
if (!token && !checkOnly) throw new Error('Set PINATA_JWT in your local environment first. Never put it in Vite variables or source files.');

async function filesUnder(folder, prefix) {
  const output = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const absolute = path.join(folder, entry.name);
    const relative = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) output.push(...await filesUnder(absolute, relative));
    else if (/\.(webp|json)$/.test(entry.name)) output.push({ absolute, relative: relative.replaceAll('\\', '/') });
  }
  return output;
}

const included = [
  ...await filesUnder(path.join(root, 'public', 'art-kit', 'backgrounds'), 'art-kit/backgrounds'),
  ...await filesUnder(path.join(root, 'public', 'art-kit', 'characters', 'full'), 'art-kit/characters/full'),
  { absolute: path.join(root, 'collection', 'manifest-v1.json'), relative: 'art-kit/manifest-v1.json' },
];
if (included.length !== 10) throw new Error(`Expected 5 background layers, 4 character layers, and 1 manifest. Found ${included.length} files.`);
const totalBytes = (await Promise.all(included.map(file => readFile(file.absolute)))).reduce((sum, bytes) => sum + bytes.length, 0);
if (totalBytes > 1_000_000_000) throw new Error('The art kit exceeds the listed 1 GB free storage allowance.');
if (checkOnly) {
  console.log(`Art kit upload check passed. ${included.length} files, ${totalBytes} bytes, no upload performed.`);
  process.exit(0);
}

const body = new FormData();
for (const file of included) {
  const bytes = await readFile(file.absolute);
  body.append('file', new Blob([bytes]), file.relative);
}
body.append('pinataMetadata', JSON.stringify({ name: 'Hushvale 37 Art Kit v1' }));
const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
  method: 'POST', headers: { Authorization: `Bearer ${token}` }, body,
});
if (!response.ok) throw new Error(`Pinata folder upload failed with HTTP ${response.status}: ${(await response.text()).slice(0, 500)}`);
const result = await response.json();
const cid = result?.IpfsHash;
if (!cid) throw new Error('Pinata folder upload did not return a CID');
const gatewayUrl = process.env.PINATA_GATEWAY_URL?.replace(/\/$/, '');
const saved = {
  name: 'Hushvale 37 Art Kit v1', cid, uri: `ipfs://${cid}`,
  gatewayUrl: gatewayUrl ? `${gatewayUrl}/ipfs/${cid}/art-kit` : '',
  fileCount: included.length, size: totalBytes, uploadedAt: new Date().toISOString(),
};
await writeFile(path.join(root, 'pinata-art-kit.json'), JSON.stringify(saved, null, 2));
console.log(`Pinned ${included.length} art-kit files (${totalBytes} bytes). CID ${cid}. CID recorded in ignored pinata-art-kit.json`);
