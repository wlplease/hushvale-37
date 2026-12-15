import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { Recipe } from './art';
import './card.css';

const SIZE = { width: 1024, height: 1280 };
const characterNames: Record<string, string> = {
  'fox-courier': 'Fox Courier',
  'owl-astronomer': 'Owl Astronomer',
  'evergreen-spirit': 'Evergreen Spirit',
  'reindeer-bellkeeper': 'Reindeer Bellkeeper',
};
const backgroundNames: Record<string, string> = {
  'aurora-forest': 'Aurora Forest',
  'alpine-village': 'Alpine Village',
  'winter-garden': 'Winter Garden',
  'frozen-lake': 'Frozen Lake',
  'observatory-terrace': 'Observatory Terrace',
};
const charms = [
  { name: 'North Star', glyph: '✦' },
  { name: 'Snowflake', glyph: '❄' },
  { name: 'Crescent Moon', glyph: '☾' },
  { name: 'Wish Spark', glyph: '✧' },
  { name: 'Kindness Heart', glyph: '♥' },
];
const palettes = [
  { name: 'Violet Velvet', light: '#d29fff', deep: '#5a248b' },
  { name: 'Rose Frost', light: '#ffcaeb', deep: '#9f4f97' },
  { name: 'Midnight Indigo', light: '#9991f8', deep: '#1d1a59' },
  { name: 'Glacier Blue', light: '#e0f6ff', deep: '#4f92b1' },
  { name: 'Gilded Amber', light: '#ffe0a1', deep: '#9e7137' },
];

type Props = { recipe: Recipe; tokenId: number; canonicalImageUrl?: string };
type Trait = { label: string; value: string };

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function coverImage(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  const scale = Math.max(SIZE.width / image.naturalWidth, SIZE.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.drawImage(image, (SIZE.width - width) / 2, (SIZE.height - height) / 2, width, height);
}

function makeTraits(characterName: string, backgroundName: string, charmName: string, paletteName: string, starfield: number, rarity: string): Trait[] {
  return [
    { label: 'Character', value: characterName },
    { label: 'Scene', value: backgroundName },
    { label: 'Charm', value: charmName },
    { label: 'Trim', value: paletteName },
    { label: 'Constellation', value: `Constellation ${String(starfield + 1).padStart(2, '0')}` },
    { label: 'Rarity', value: rarity },
  ];
}

function drawCard(ctx: CanvasRenderingContext2D, background: HTMLImageElement, character: HTMLImageElement, recipe: Recipe, tokenId: number) {
  const palette = palettes[recipe.trim] ?? palettes[0];
  const charm = charms[recipe.charm] ?? charms[0];
  const characterName = characterNames[recipe.character] ?? recipe.character.replace(/-/g, ' ');
  const backgroundName = backgroundNames[recipe.background] ?? recipe.background.replace(/-/g, ' ');
  const traits = makeTraits(characterName, backgroundName, charm.name, palette.name, recipe.starfield, recipe.rarity);
  const radius = recipe.rarity === 'Legendary' ? '#ffe0a1' : recipe.rarity === 'Rare' ? '#e5c2ff' : palette.light;

  ctx.clearRect(0, 0, SIZE.width, SIZE.height);
  coverImage(ctx, background);

  const veil = ctx.createLinearGradient(0, 0, 0, SIZE.height);
  veil.addColorStop(0, 'rgba(15,7,31,.42)');
  veil.addColorStop(.43, 'rgba(16,7,31,.02)');
  veil.addColorStop(.68, 'rgba(16,7,31,.12)');
  veil.addColorStop(1, 'rgba(13,6,28,.92)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, SIZE.width, SIZE.height);

  ctx.save();
  ctx.fillStyle = '#fff3d9';
  for (let i = 0; i < 8 + recipe.starfield * 2; i++) {
    const x = 76 + ((i * 157 + recipe.starfield * 73) % 872);
    const y = 215 + ((i * 97 + recipe.starfield * 41) % 670);
    ctx.globalAlpha = i % 3 === 0 ? .72 : .43;
    ctx.beginPath(); ctx.arc(x, y, i % 4 === 0 ? 2.4 : 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  const glow = ctx.createRadialGradient(512, 650, 60, 512, 650, 520);
  glow.addColorStop(0, `${palette.light}35`);
  glow.addColorStop(1, `${palette.deep}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 130, SIZE.width, 840);

  ctx.save();
  roundedRect(ctx, 28, 28, SIZE.width - 56, SIZE.height - 56, 45);
  ctx.clip();
  const characterHeight = 825;
  const characterWidth = character.naturalWidth * characterHeight / character.naturalHeight;
  ctx.shadowColor = 'rgba(10,4,22,.5)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  ctx.drawImage(character, (SIZE.width - characterWidth) / 2, 185, characterWidth, characterHeight);
  ctx.restore();

  const footer = ctx.createLinearGradient(0, 970, 0, 1280);
  footer.addColorStop(0, 'rgba(18,8,35,.20)');
  footer.addColorStop(.18, 'rgba(18,8,35,.90)');
  footer.addColorStop(1, 'rgba(13,6,26,.98)');
  ctx.fillStyle = footer;
  ctx.fillRect(28, 960, SIZE.width - 56, 292);

  ctx.strokeStyle = radius;
  ctx.lineWidth = recipe.rarity === 'Legendary' ? 8 : recipe.rarity === 'Rare' ? 5 : 3;
  ctx.shadowColor = radius;
  ctx.shadowBlur = recipe.rarity === 'Legendary' ? 18 : 10;
  roundedRect(ctx, 30, 30, SIZE.width - 60, SIZE.height - 60, 44);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = '800 25px system-ui,sans-serif';
  ctx.fillText('✳  HUSHVALE 37', 76, 106);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f5e9ff';
  ctx.font = '700 16px system-ui,sans-serif';
  ctx.fillText('A WINTER WORLD FOR EVERYONE', 948, 104);

  const badge = recipe.rarity.toUpperCase();
  ctx.textAlign = 'left';
  ctx.font = '800 18px system-ui,sans-serif';
  const badgeWidth = ctx.measureText(badge).width + 38;
  roundedRect(ctx, 72, 142, badgeWidth, 43, 22);
  ctx.fillStyle = 'rgba(21,10,40,.78)';
  ctx.fill();
  ctx.strokeStyle = `${radius}bb`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = radius;
  ctx.fillText(badge, 91, 171);

  ctx.save();
  ctx.translate(887, 164);
  ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(23,11,43,.9)'; ctx.fill();
  ctx.strokeStyle = `${radius}dc`; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff0c7'; ctx.shadowColor = radius; ctx.shadowBlur = 20;
  ctx.font = '58px "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif';
  ctx.fillText(charm.glyph, 0, 1);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(8,3,18,.65)'; ctx.shadowBlur = 14;
  ctx.font = '800 42px system-ui,sans-serif';
  ctx.fillText(characterName.toUpperCase(), SIZE.width / 2, 1046);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e4d3f4';
  ctx.font = '700 18px system-ui,sans-serif';
  ctx.fillText(`HUSHVALE 37  ·  #${String(tokenId).padStart(5, '0')}  ·  ${badge}`, SIZE.width / 2, 1085);

  const chipY = 1110;
  const chipW = 215;
  const chipGap = 14;
  const chipStart = (SIZE.width - (chipW * 4 + chipGap * 3)) / 2;
  traits.slice(0, 4).forEach((trait, index) => {
    const x = chipStart + index * (chipW + chipGap);
    roundedRect(ctx, x, chipY, chipW, 91, 13);
    ctx.fillStyle = 'rgba(255,255,255,.075)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.23)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d8b9f2'; ctx.font = '800 11px system-ui,sans-serif';
    ctx.fillText(trait.label.toUpperCase(), x + 14, chipY + 27);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px system-ui,sans-serif';
    let value = trait.value;
    while (ctx.measureText(value).width > chipW - 28 && value.length > 5) {
      ctx.font = '600 13px system-ui,sans-serif';
      if (ctx.measureText(value).width <= chipW - 28) break;
      value = value.slice(0, -1);
    }
    ctx.fillText(value, x + 14, chipY + 58);
  });
  return { characterName, backgroundName, traits, paletteName: palette.name, charmName: charm.name };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load art layer ${src}`));
    image.src = src;
  });
}

async function encodeCard(canvas: HTMLCanvasElement) {
  const tryType = (type: string, quality?: number) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));
  const webp = await tryType('image/webp', .93);
  if (webp?.type === 'image/webp') return { blob: webp, extension: 'webp' };
  const png = await tryType('image/png');
  if (png) return { blob: png, extension: 'png' };
  throw new Error('The browser could not encode the collectible artwork');
}

export default function CharacterCard({ recipe, tokenId, canonicalImageUrl }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [traits, setTraits] = useState<Trait[]>([]);
  const [format, setFormat] = useState('WebP');
  const [sizeKb, setSizeKb] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let disposed = false;
    let objectUrl: string | null = null;
    setImageUrl(null); setError(false);
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) { setError(true); return; }
    if (canonicalImageUrl) {
      fetch(canonicalImageUrl, { cache: 'force-cache' }).then(response => {
        if (!response.ok) throw new Error('The permanent collectible image is unavailable');
        return response.blob();
      }).then(blob => {
        if (disposed) return;
        setTraits([
          { label: 'Character', value: characterNames[recipe.character] ?? recipe.character },
          { label: 'Scene', value: backgroundNames[recipe.background] ?? recipe.background },
          { label: 'Charm', value: charms[recipe.charm]?.name ?? 'Keepsake' },
          { label: 'Trim', value: palettes[recipe.trim]?.name ?? 'Violet Velvet' },
          { label: 'Constellation', value: `Constellation ${String(recipe.starfield + 1).padStart(2, '0')}` },
          { label: 'Rarity', value: recipe.rarity },
        ]);
        setFormat(blob.type.includes('webp') ? 'WEBP' : blob.type.includes('png') ? 'PNG' : 'IMAGE');
        setSizeKb(Math.ceil(blob.size / 1024));
        objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      }).catch(() => { if (!disposed) setError(true); });
      return () => { disposed = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }
    Promise.all([
      loadImage(`/art-kit/backgrounds/${recipe.background}.webp`),
      loadImage(`/art-kit/characters/full/${recipe.character}.webp`),
    ]).then(async ([background, character]) => {
      if (document.fonts?.ready) await document.fonts.ready;
      if (disposed) return;
      const rendered = drawCard(context, background, character, recipe, tokenId);
      setTraits(rendered.traits);
      const output = await encodeCard(element);
      if (disposed) return;
      setFormat(output.extension.toUpperCase());
      setSizeKb(Math.ceil(output.blob.size / 1024));
      objectUrl = URL.createObjectURL(output.blob);
      setImageUrl(objectUrl);
    }).catch(() => { if (!disposed) setError(true); });
    return () => { disposed = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [recipe, tokenId, canonicalImageUrl]);

  const alt = `${characterNames[recipe.character] ?? recipe.character}, ${recipe.rarity}, number ${String(tokenId).padStart(5, '0')}, in ${backgroundNames[recipe.background] ?? recipe.background}.`;
  return <section className={`character-card nft-display rarity-${recipe.rarity.toLowerCase()}`} aria-label="Your minted collectible">
    <div className="character-card-art">
      <canvas ref={canvas} width={SIZE.width} height={SIZE.height} className="download-canvas" aria-hidden="true"/>
      {imageUrl ? <img className="nft-art" src={imageUrl} alt={alt}/> : <div className="art-loading" role="status">{error ? 'The artwork could not load. Your mint is unchanged.' : 'Building your collectible…'}</div>}
    </div>
    {traits.length > 0 && <dl className="nft-traits">{traits.map(trait => <div key={trait.label}><dt>{trait.label}</dt><dd>{trait.value}</dd></div>)}</dl>}
    <a className="download-nft" href={imageUrl ?? undefined} download={`hushvale-37-${String(tokenId).padStart(5, '0')}.${format.toLowerCase()}`} aria-disabled={!imageUrl} onClick={event => { if (!imageUrl) event.preventDefault(); }}><Download size={17}/> Download your collectible</a>
    <small className="nft-download-note">Complete artwork · {format} · {sizeKb} KB · 1024 × 1280</small>
  </section>;
}
