import path from 'node:path';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'assets','kit','backgrounds');
await mkdir(out,{recursive:true});
for(const name of ['aurora-forest','alpine-village','winter-garden','frozen-lake','observatory-terrace']){
 await sharp(path.join(root,'assets','backgrounds',`${name}.png`)).resize(768,768).webp({quality:80,effort:6}).toFile(path.join(out,`${name}.webp`));
}
console.log('Created five compressed background layers');
