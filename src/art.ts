export const MAX_SUPPLY = 3700;
const backgrounds = ['aurora-forest', 'alpine-village', 'winter-garden'];
const ornaments = ['heirloom', 'lantern', 'icicle', 'locket', 'bell'];
const colors = ['amethyst', 'rose-quartz', 'midnight', 'frost', 'champagne'];
const charms = ['star', 'snowflake', 'crescent', 'spark', 'heart'];
const symbols: Record<string,string> = { star: '✦', snowflake: '❄', crescent: '☾', spark: '✧', heart: '♥' };
const paths = [
  'M384 216 C494 216 554 297 550 397 C546 497 474 570 384 570 C294 570 222 497 218 397 C214 297 274 216 384 216 Z',
  'M384 224 C461 252 534 320 526 410 C518 493 463 558 384 574 C305 558 250 493 242 410 C234 320 307 252 384 224 Z',
  'M384 224 C423 283 476 344 472 417 C468 495 433 556 384 580 C335 556 300 495 296 417 C292 344 345 283 384 224 Z',
  'M384 220 C495 221 543 317 524 420 C507 513 452 562 384 562 C316 562 261 513 244 420 C225 317 273 221 384 220 Z',
  'M384 218 C467 218 529 274 528 355 C528 413 490 439 484 497 C475 560 441 582 384 582 C327 582 293 560 284 497 C278 439 240 413 240 355 C239 274 301 218 384 218 Z',
];
const palette = [['#5a248b','#d29fff'],['#9f4f97','#ffcaeb'],['#1d1a59','#9991f8'],['#4f92b1','#e0f6ff'],['#9e7137','#ffe0a1']];
const hash = (text: string) => { let h=2166136261; for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)} return h>>>0; };
const artSeed = 'wish-upon-37-art-v1';
const combos = Array.from({length:3*5*5*5*10},(_,n)=>({bg:Math.floor(n/1250),shape:Math.floor(n/250)%5,color:Math.floor(n/50)%5,charm:Math.floor(n/10)%5,sky:n%10,rank:hash(`${artSeed}:${n}`)})).sort((a,b)=>a.rank-b.rank);
export const recipeCommitment = 'b966794954d6808e2713fd90b749245b9138e53b6c7b531597ec0f852df6ac1f';
export function recipeForToken(id: number){ if(!Number.isInteger(id)||id<1||id>MAX_SUPPLY) throw new RangeError('Invalid token ID'); const {bg,shape,color,charm,sky}=combos[id-1]; return {bg:backgrounds[bg],shape:ornaments[shape],color:colors[color],charm:charms[charm],sky}; }
export function renderArtSvg(id: number){
 const r=recipeForToken(id); const colorIndex=colors.indexOf(r.color); const [dark,light]=palette[colorIndex]; const ornament=paths[ornaments.indexOf(r.shape)];
 let seed=hash(`${artSeed}:stars:${r.sky}`); const dots=Array.from({length:13},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=35+seed%698;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=25+seed%480;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const radius=1+(seed%22)/10;return `<circle cx="${x}" cy="${y}" r="${radius}" fill="#fff5d7" opacity=".35"/>`}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768"><defs><linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${light}" stop-opacity=".84"/><stop offset=".5" stop-color="${dark}" stop-opacity=".88"/><stop offset="1" stop-color="#130c34" stop-opacity=".92"/></linearGradient><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#130a32"/><stop offset="1" stop-color="#422b69"/></linearGradient><radialGradient id="glow"><stop stop-color="${light}" stop-opacity=".6"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient></defs><rect width="768" height="768" fill="url(#bg)"/><circle cx="384" cy="300" r="325" fill="url(#glow)"/>${dots}<path d="M0 550 Q140 500 265 554 T520 540 T768 555 V768 H0Z" fill="#eee8ff" opacity=".25"/><path d="M0 622 Q170 564 330 624 T768 613 V768 H0Z" fill="#eee8ff" opacity=".3"/><circle cx="384" cy="394" r="232" fill="url(#glow)"/><path d="${ornament}" fill="url(#glass)" stroke="#f8e5ff" stroke-width="4"/><path d="M312 266 C334 240 365 228 399 229" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="11" stroke-linecap="round"/><rect x="352" y="205" width="64" height="30" rx="7" fill="#dfc88f" stroke="#fff4cf" stroke-width="3"/><path d="M365 207 V187 A19 19 0 0 1 403 187 V207" fill="none" stroke="#f9e5ae" stroke-width="7"/><text x="384" y="447" text-anchor="middle" font-size="137" font-family="Georgia,serif" fill="#fff7db">${symbols[r.charm]}</text><text x="384" y="720" fill="#fff" opacity=".78" text-anchor="middle" font-family="sans-serif" font-size="16" letter-spacing="5">WISH UPON 37  ·  #${id}</text></svg>`;
}
