import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { getRecipe } from './art.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'collection','previews');
await mkdir(out,{recursive:true});
const ids=[1,37,777,2026,3700];
for(const id of ids){
 const r=getRecipe(id);
 const bg=await sharp(path.join(root,'assets','kit','backgrounds',`${r.background}.webp`)).resize(768,768).png().toBuffer();
 const character=await sharp(path.join(root,'assets','kit','characters',`${r.character}.png`)).resize({width:480,height:610,fit:'inside'}).png().toBuffer();
 const metadata=await sharp(character).metadata();
 const topLayer=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768"><rect x="0" y="662" width="768" height="106" fill="#130a32" fill-opacity=".84"/><text x="384" y="715" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="16" letter-spacing="3">HUSHVALE 37 · ${r.rarity.toUpperCase()} · #${id}</text></svg>`);
 await sharp(bg).composite([{input:character,left:Math.floor((768-(metadata.width||480))/2),top:25},{input:topLayer}]).jpeg({quality:82,mozjpeg:true}).toFile(path.join(out,`${id}.jpg`));
 console.log(id,r);
}
