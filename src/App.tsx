import { useEffect, useState } from 'react';
import { sdk } from '@farcaster/miniapp-sdk';
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { renderArtSvg, MAX_SUPPLY } from './art.js';

type Stage = 'welcome' | 'wish' | 'release';
const suggestions = ['More wonder for everyone', 'A brighter year together', 'Good things for all 37 of us'];

export default function App() {
  const [stage, setStage] = useState<Stage>('welcome');
  const [wish, setWish] = useState('');
  const [name, setName] = useState('you');
  const [shaking, setShaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nftId, setNftId] = useState<number | null>(null);
  const [nftData, setNftData] = useState('');
  useEffect(() => {
    sdk.context.then(c => { if (c?.user?.username) setName(c.user.username); }).catch(() => {});
    sdk.actions.ready().catch(() => {});
  }, []);
  const shake = () => { setShaking(true); window.setTimeout(() => setShaking(false), 1000); };
  const release = () => { if (wish.trim()) { setStage('release'); shake(); } };
  const share = async () => {
    const text = `I made a wish in the purple snow globe ✨\n\n“${wish.trim()}”\n\nYour turn, one of the 37. 💜`;
    try { await sdk.actions.composeCast({ text, embeds: [window.location.origin] }); }
    catch { await navigator.clipboard.writeText(text + '\n' + window.location.origin); setCopied(true); }
  };
  const mintPreview = () => {
    const id = Math.floor(Math.random() * MAX_SUPPLY) + 1;
    const svg = renderArtSvg(id);
    setNftId(id);
    setNftData(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  };
  return <div className={`app stage-${stage}`}>
    <div className={`world ${shaking ? 'shake' : ''}`} aria-hidden="true"/><div className="veil"/><div className="snow"/>
    <header><div className="brand"><span>✳</span> WISH UPON <b>37</b></div><small>A HOLIDAY WORLD ✦ 2026</small></header>
    {stage === 'welcome' && <main className="panel welcome"><div className="eyebrow">✦ FOR THE 37 OF US</div><h1>Make a wish.<br/><em>Light a star.</em></h1><p>There’s a little world waiting for yours.</p><div className="actions"><button className="primary" onClick={() => setStage('wish')}>Enter the globe <ArrowRight size={18}/></button><button className="quiet" onClick={shake}><RotateCcw size={15}/> Shake the snow</button></div></main>}
    {stage === 'wish' && <main className="panel compose"><button className="back" onClick={() => setStage('welcome')}><ArrowLeft size={16}/> BACK TO THE WORLD</button><div className="card"><div className="eyebrow">01 / A LITTLE MAGIC <span>✦</span></div><h2>What do you wish<br/><em>for our world?</em></h2><p>One small wish can light up the whole globe.</p><label htmlFor="wish">YOUR HOLIDAY WISH</label><textarea id="wish" maxLength={120} placeholder="I wish for…" value={wish} onChange={e => setWish(e.target.value)}/><div className="count">{wish.length} / 120</div><div className="suggestions"><small>NEED A SPARK?</small>{suggestions.map(s => <button key={s} onClick={() => setWish(s)}>{s}</button>)}</div><button className="primary full" onClick={release} disabled={!wish.trim()}>Release my wish <Sparkles size={18}/></button></div></main>}
    {stage === 'release' && <main className="panel reveal"><div className="star">✦</div><div className="eyebrow">✦ YOUR STAR IS LIT</div><h2>A little brighter<br/><em>because of you.</em></h2><div className="keepsake">{nftData ? <img className="nft-art" src={nftData} alt={`Wish Upon 37 #${nftId}`} /> : <><div className="keepsake-top">WISH UPON 37 <span>✳ 2026</span></div><div className="keepsake-star">✦</div><blockquote>“{wish.trim()}”</blockquote><div className="keepsake-bottom">A WISH BY @{name}</div></>}</div>{nftId ? <p className="edition">MYSTERY ORNAMENT · #{nftId} OF 3,700</p> : null}<div className="actions"><button className="primary" onClick={share}>{copied ? 'Copied!' : 'Cast your wish'} <ArrowRight size={18}/></button>{nftId ? <button className="mint" disabled><span>Onchain mint coming soon</span></button> : <button className="mint" onClick={mintPreview}>Reveal my random ornament <small>PREVIEW · FREE</small></button>}</div><button className="quiet" onClick={() => setStage('wish')}>Edit my wish</button></main>}
    <footer className="disclosure">
      <span>✦ MADE WITH LOVE FOR THE FARCASTER COMMUNITY</span>
      <p>Wish Upon 37 is an independent community project, not affiliated with or endorsed by Network School / Network State or Farcaster. For official updates, visit <a href="https://farcaster.xyz/ns" target="_blank" rel="noopener noreferrer">@ns</a> and <a href="https://farcaster.xyz/farcaster" target="_blank" rel="noopener noreferrer">@farcaster</a>.</p>
    </footer>
  </div>;
}
