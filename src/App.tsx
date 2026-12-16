import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { sdk } from '@farcaster/miniapp-sdk';
import { ArrowLeft, ArrowRight, Compass, Copy, RotateCcw, Sparkles, X } from 'lucide-react';
import CharacterCard from './CharacterCard';
import { MAX_SUPPLY, recipeForToken } from './art';
import { base } from 'viem/chains';
import { createPublicClient, encodeFunctionData, http } from 'viem';

const SphereWorld = lazy(() => import('./SphereWorld'));

type Stage = 'welcome' | 'intro' | 'explore' | 'wish' | 'release';
type MintStatus = 'idle' | 'checking' | 'authorizing' | 'wallet' | 'submitted' | 'waiting' | 'success' | 'error';
type MintStatusResponse = { fid: number; recipient: `0x${string}`; claimStatus: string; tokenId?: string; txHash?: `0x${string}` };
const contractAddress = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}` | undefined;
const publicClient = createPublicClient({ chain: base, transport: http(import.meta.env.VITE_BASE_RPC_URL || 'https://mainnet.base.org') });
const mintAbi = [
  { type: 'function', name: 'requestMint', stateMutability: 'nonpayable', inputs: [{ name: 'fid', type: 'uint256' }, { name: 'recipient', type: 'address' }, { name: 'deadline', type: 'uint256' }, { name: 'signature', type: 'bytes' }], outputs: [{ type: 'uint256', name: 'requestId' }] },
  { type: 'function', name: 'fidPending', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'fidToTokenId', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'uint256' }] },
] as const;
const suggestions = ['More wonder for everyone', 'A brighter year together', 'Good things for all 37 of us'];
const profileAccents = ['#d9b4ff', '#c3a8ff', '#ffc6e5', '#f0d391', '#a5d8ff'];
const winterSignals = [
  { title: 'The Fox’s Lost Parcel', frequency: '37.1 MHz', message: 'A small kindness is closer than it looks.', quest: 'Send someone a note they can keep.' },
  { title: 'Owl at the Observatory', frequency: '37.2 MHz', message: 'The brightest thing tonight is the wish you shared.', quest: 'Look up, then make room for one more dream.' },
  { title: 'Evergreen After Hours', frequency: '37.3 MHz', message: 'Good things grow quietly before the world notices.', quest: 'Tell a friend one thing you admire about them.' },
  { title: 'Reindeer Bell Check', frequency: '37.4 MHz', message: 'Your little spark made it all the way through the snow.', quest: 'Pass a little holiday magic along today.' },
  { title: 'The Purple Snow Choir', frequency: '37.5 MHz', message: 'Somewhere, another Farcaster is making a wish too.', quest: 'Cast a hello to someone new in the community.' },
  { title: 'Midnight Cocoa Hotline', frequency: '37.7 MHz', message: 'Permission received to take the slow, cozy route.', quest: 'Make a warm drink and enjoy one quiet minute.' },
];

export default function App() {
  const [stage, setStage] = useState<Stage>('welcome');
  const [wish, setWish] = useState('');
  const [name, setName] = useState('you');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [profileAccent, setProfileAccent] = useState(profileAccents[0]);
  const [shaking, setShaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareFallbackText, setShareFallbackText] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [signal, setSignal] = useState<(typeof winterSignals)[number] | null>(null);
  const [discoveries, setDiscoveries] = useState<string[]>([]);
  const [progressStatus, setProgressStatus] = useState<'loading' | 'synced' | 'saving' | 'unavailable' | 'error'>('loading');
  const [progressReady, setProgressReady] = useState(false);
  const [progressRetry, setProgressRetry] = useState(0);
  const [mintStatus, setMintStatus] = useState<MintStatus>('idle');
  const [mintReady, setMintReady] = useState(false);
  const [mintMessage, setMintMessage] = useState('');
  const [mintTokenId, setMintTokenId] = useState<number | null>(null);
  const [mintImageUrl, setMintImageUrl] = useState<string | null>(null);
  const lastCloudValue = useRef<string | null>(null);
  const [audioOn, setAudioOn] = useState(false);
  const identityRef = useRef<MintStatusResponse | null>(null);
  const devTokenId = import.meta.env.DEV ? Number(new URLSearchParams(window.location.search).get('dev-art')) : 0;

  useEffect(() => {
    sdk.context.then(c => {
      if (c?.user?.username) setName(c.user.username);
      if (c?.user?.fid) setProfileAccent(profileAccents[c.user.fid % profileAccents.length]);
      try {
        const picture = c?.user?.pfpUrl;
        if (picture && new URL(picture).protocol === 'https:') setProfileImage(picture);
      } catch { /* Use the star emblem if the profile image URL is unavailable. */ }
    }).catch(() => {});
    sdk.actions.ready().catch(() => {});
  }, []);
  const portraitStyle: CSSProperties = { '--profile-accent': profileAccent } as CSSProperties;
  useEffect(() => {
    if (!contractAddress) return;
    let active = true;
    setMintStatus('checking');
    sdk.quickAuth.fetch('/api/me').then(async response => {
      if (!response.ok) throw new Error('Farcaster identity could not be verified yet.');
      return response.json() as Promise<MintStatusResponse>;
    }).then(async identity => {
      if (!active) return;
      identityRef.current = identity;
      setMintReady(['eligible', 'pending', 'claimed'].includes(identity.claimStatus));
      if (identity.claimStatus === 'claimed' && identity.tokenId) {
        setMintTokenId(Number(identity.tokenId));
        setMintImageUrl(`/api/image/${identity.tokenId}`);
        setMintStatus('success');
        setMintMessage('Your confirmed Hushvale collectible is ready.');
      } else if (identity.claimStatus === 'pending') {
        setMintStatus('waiting');
        setMintMessage('Your Base transaction is confirmed. The secure random reveal is still processing.');
      } else {
        setMintStatus('idle');
      }
    }).catch(() => { if (active) { setMintStatus('error'); setMintMessage('Could not verify your mint status. Retry before minting.'); } });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (mintStatus !== 'waiting' || !contractAddress) return;
    let active = true;
    const poll = async () => {
      try {
        const response = await sdk.quickAuth.fetch('/api/me');
        if (!response.ok) return;
        const identity = await response.json() as MintStatusResponse;
        if (!active) return;
        identityRef.current = identity;
        setMintReady(['eligible', 'pending', 'claimed'].includes(identity.claimStatus));
        if (identity.claimStatus === 'claimed' && identity.tokenId) {
          setMintTokenId(Number(identity.tokenId)); setMintImageUrl(`/api/image/${identity.tokenId}`);
          setMintStatus('success'); setMintMessage('Your mint is confirmed. Hushvale has revealed your collectible.');
        }
      } catch { /* A later poll can recover after temporary network loss. */ }
    };
    void poll();
    const timer = window.setInterval(poll, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [mintStatus]);
  useEffect(() => {
    if (stage !== 'explore' || progressReady) return;
    let active = true;
    setProgressStatus('loading');
    import('./firebase').then(async firebase => {
      if (!firebase.firebaseSyncConfigured()) throw new Error('Cloud progress is not configured.');
      return firebase.loadHushvaleProgress();
    }).then(saved => {
      if (!active) return;
      const merged = [...new Set([...saved, ...discoveries])];
      lastCloudValue.current = JSON.stringify(merged);
      setDiscoveries(merged);
      setProgressReady(true);
      setProgressStatus('synced');
    }).catch(error => {
      if (!active) return;
      setProgressStatus(error instanceof Error && error.message.includes('not configured') ? 'unavailable' : 'error');
    });
    return () => { active = false; };
  }, [discoveries, progressReady, progressRetry, stage]);
  useEffect(() => {
    if (!progressReady) return;
    const value = JSON.stringify(discoveries);
    if (value === lastCloudValue.current) return;
    const timer = window.setTimeout(() => {
      setProgressStatus('saving');
      import('./firebase').then(firebase => firebase.saveHushvaleProgress(discoveries)).then(saved => {
        lastCloudValue.current = JSON.stringify(saved);
        setProgressStatus('synced');
      }).catch(() => setProgressStatus('error'));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [discoveries, progressReady]);
  const shake = () => { setShaking(true); window.setTimeout(() => setShaking(false), 1000); };
  const catchSignal = () => {
    const previousTitle = signal?.title;
    const available = winterSignals.filter(item => item.title !== previousTitle);
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    setSignal(available[bytes[0] % available.length]);
  };
  const playChime = () => {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const audio = new AudioContextClass();
    [659.25, 783.99, 987.77, 1318.51].forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, audio.currentTime + index * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.11, audio.currentTime + index * 0.12 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + index * 0.12 + 0.42);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(audio.currentTime + index * 0.12); oscillator.stop(audio.currentTime + index * 0.12 + 0.45);
    });
    window.setTimeout(() => { void audio.close(); }, 1100);
  };
  const handleAudioToggle = () => { if (!audioOn) window.setTimeout(playChime, 0); setAudioOn(!audioOn); };
  const chimeIfEnabled = () => { if (audioOn) playChime(); };
  const release = () => { if (wish.trim()) { catchSignal(); setStage('release'); shake(); chimeIfEnabled(); } };
  const share = async () => {
    const text = `I made a wish in the purple snow globe ✨\n\n“${wish.trim()}”\n\nMy winter signal: ${signal?.title} — ${signal?.message}\n\nPass a little light along. 💜`;
    const shareText = `${text}\n${window.location.origin}`;
    setCopied(false); setShareFallbackText(''); setShareMessage('');
    try { await sdk.actions.composeCast({ text, embeds: [window.location.origin] }); setShareMessage('Your wish is ready in the Farcaster cast composer.'); }
    catch {
      if (navigator.share) {
        try { await navigator.share({ title: 'Hushvale 37 · A wish for the world', text, url: window.location.origin }); setShareMessage('Your wish was shared.'); return; }
        catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
      }
      try { await navigator.clipboard.writeText(shareText); setCopied(true); setShareMessage('Your wish was copied to the clipboard.'); }
      catch { setShareFallbackText(shareText); setShareMessage('Sharing is unavailable here. Tap the text to select it, then copy.'); }
    }
  };
  const copyShareFallback = async () => {
    try { await navigator.clipboard.writeText(shareFallbackText); setCopied(true); setShareMessage('Your wish was copied to the clipboard.'); }
    catch { document.getElementById('share-fallback-text')?.focus(); (document.getElementById('share-fallback-text') as HTMLTextAreaElement | null)?.select(); setShareMessage('Your wish text is selected. Copy it from the selection menu.'); }
  };
  const discover = (id: string) => setDiscoveries(items => items.includes(id) ? items : [...items, id]);
  const mint = async () => {
    if (!contractAddress || !mintReady || mintStatus === 'authorizing' || mintStatus === 'wallet' || mintStatus === 'submitted' || mintStatus === 'waiting') return;
    setMintStatus('authorizing'); setMintMessage('Checking your Farcaster identity and mint eligibility…');
    try {
      const statusResponse = await sdk.quickAuth.fetch('/api/me');
      if (!statusResponse.ok) throw new Error('We could not verify your Farcaster session. Reopen the app in Farcaster and try again.');
      const identity = await statusResponse.json() as MintStatusResponse;
      identityRef.current = identity;
      if (identity.claimStatus === 'claimed' && identity.tokenId) {
        setMintTokenId(Number(identity.tokenId)); setMintImageUrl(`/api/image/${identity.tokenId}`); setMintStatus('success');
        setMintMessage('This Farcaster account already has its one collectible.'); return;
      }
      if (identity.claimStatus === 'pending') { setMintStatus('waiting'); setMintMessage('Your mint request is already processing. We will reveal it when confirmed.'); return; }
      if (identity.claimStatus !== 'eligible') throw new Error('Minting is not available for this account yet.');
      const provider = await sdk.wallet.getEthereumProvider();
      if (!provider) throw new Error('Open this mini app in a Farcaster wallet to mint.');
      const accounts = await provider.request({ method: 'eth_requestAccounts' }) as string[];
      const wallet = accounts?.[0] as `0x${string}` | undefined;
      if (!wallet || wallet.toLowerCase() !== identity.recipient.toLowerCase()) throw new Error('Switch to the primary wallet verified on your Farcaster account.');
      const chainId = await provider.request({ method: 'eth_chainId' }) as string;
      if (Number(chainId) !== base.id) {
        try { await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x2105' }] }); }
        catch { throw new Error('Switch your wallet to Base, then retry.'); }
      }
      setMintStatus('authorizing');
      const claimResponse = await sdk.quickAuth.fetch('/api/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: wallet }) });
      const claim = await claimResponse.json();
      if (!claimResponse.ok) throw new Error(claim.error === 'already_claimed_or_pending' ? 'This Farcaster account or wallet has already claimed or requested a collectible.' : 'Could not prepare your verified mint. Please retry.');
      const data = encodeFunctionData({ abi: mintAbi, functionName: 'requestMint', args: [BigInt(identity.fid), wallet, BigInt(claim.deadline), claim.signature] });
      setMintStatus('wallet'); setMintMessage('Review the free mint transaction. You pay Base network gas.');
      const hash = await provider.request({ method: 'eth_sendTransaction', params: [{ from: wallet, to: contractAddress, data }] }) as `0x${string}`;
      setMintStatus('submitted'); setMintMessage('Transaction submitted. Waiting for Base to confirm it…');
      const receipt = await publicClient.waitForTransactionReceipt({ hash, confirmations: 1 });
      if (receipt.status !== 'success') throw new Error('The transaction failed on Base. No collectible was minted. You can retry.');
      setMintStatus('waiting'); setMintMessage('Base confirmed your request. Your random collectible is being revealed securely.');
    } catch (error) {
      setMintStatus('error'); setMintMessage(error instanceof Error ? error.message : 'The mint did not complete. Please retry.');
    }
  };
  const retryMintStatus = async () => {
    setMintStatus('checking'); setMintMessage('Checking the public mint record…');
    try {
      const response = await sdk.quickAuth.fetch('/api/me');
      if (!response.ok) throw new Error();
      const identity = await response.json() as MintStatusResponse; identityRef.current = identity;
      setMintReady(['eligible', 'pending', 'claimed'].includes(identity.claimStatus));
      if (identity.claimStatus === 'claimed' && identity.tokenId) { setMintTokenId(Number(identity.tokenId)); setMintImageUrl(`/api/image/${identity.tokenId}`); setMintStatus('success'); setMintMessage('Your confirmed collectible is ready.'); }
      else if (identity.claimStatus === 'pending') { setMintStatus('waiting'); setMintMessage('Your confirmed request is still awaiting its random reveal.'); }
      else { setMintStatus('idle'); setMintMessage('No confirmed mint request was found. You can safely retry.'); }
    } catch { setMintStatus('error'); setMintMessage('Could not check Base right now. Please try again.'); }
  };

  if (Number.isInteger(devTokenId) && devTokenId > 0 && devTokenId <= MAX_SUPPLY) return <div className="app stage-success">
    <div className="world" aria-hidden="true"/><div className="veil"/>
    <header><div className="brand"><img className="brand-icon" src="/hushvale-icon.svg" alt=""/> HUSHVALE <b>37</b></div><small>LOCAL ART CHECK · NOT A MINT</small></header>
    <main className="panel collectible-build"><div className="eyebrow">DEVELOPER PREVIEW · #{String(devTokenId).padStart(5, '0')}</div><h2>Full artwork<br/><em>and download check.</em></h2><p>Development-only preview. This does not represent a mint.</p><CharacterCard recipe={recipeForToken(devTokenId)} tokenId={devTokenId}/></main>
  </div>;

  if (mintStatus === 'success' && mintTokenId) return <div className="app stage-success">
    <div className="world" aria-hidden="true"/><div className="veil"/><div className="snow"/>
    <header><div className="brand"><img className="brand-icon" src="/hushvale-icon.svg" alt=""/> HUSHVALE <b>37</b></div><small>YOUR HUSHVALE COLLECTIBLE</small></header>
    <main className="panel collectible-build"><div className="eyebrow">✦ VERIFIED MINT · #{String(mintTokenId).padStart(5, '0')}</div><h2 className="build-heading">The globe kept<br/><em>a star for you.</em></h2><p>{mintMessage}</p><CharacterCard recipe={recipeForToken(mintTokenId)} tokenId={mintTokenId} canonicalImageUrl={mintImageUrl ?? undefined}/><button className="quiet full" onClick={() => { setMintStatus('idle'); setStage('release'); }}>Return to your wish</button><p className="mint-note">Your Farcaster ID and token association are public on Base. This is an independent community project.</p></main>
  </div>;

  if (mintStatus === 'submitted' || mintStatus === 'waiting') return <div className="app stage-success">
    <div className="world" aria-hidden="true"/><div className="veil"/><div className="snow"/>
    <header><div className="brand"><img className="brand-icon" src="/hushvale-icon.svg" alt=""/> HUSHVALE <b>37</b></div><small>BASE MINT STATUS</small></header>
    <main className="panel minting-screen"><div className="build-orbit"><span>✦</span><i/><b/></div><div className="eyebrow">{mintStatus === 'submitted' ? 'WAITING FOR BASE' : 'THE STAR IS ON ITS WAY'}</div><h1>{mintStatus === 'submitted' ? 'Confirming your request.' : 'Finding your star.'}</h1><p>{mintMessage}</p><p className="mint-cost">Free mint · you pay Base network gas.</p><button className="quiet" onClick={retryMintStatus}>Check mint status</button></main>
  </div>;

  return <div className={`app stage-${stage}`}>
    <div className={`world ${shaking ? 'shake' : ''}`} aria-hidden="true"/><div className="veil"/><div className="snow"/>
    <header><div className="brand"><img className="brand-icon" src="/hushvale-icon.svg" alt=""/> HUSHVALE <b>37</b></div><small>A WISH-LIT WINTER WORLD</small></header>
    {stage === 'welcome' && <main className="panel welcome"><div className="eyebrow">✦ A WINTER WORLD FOR EVERYONE</div><h1>There’s a signal<br/><em>in the snow.</em></h1><p>A little valley. Four keepers. One star that’s gone quiet.</p><div className="actions"><button className="primary" onClick={() => setStage('intro')}>Enter the globe <ArrowRight size={18}/></button><button className="quiet" onClick={() => { shake(); if (audioOn) playChime(); }}><RotateCcw size={15}/> Shake the snow</button></div></main>}
    {stage === 'intro' && <main className="panel story-intro"><button className="back" onClick={() => setStage('welcome')}><ArrowLeft size={16}/> BACK TO THE WORLD</button><div className={`intro-orbit ${profileImage ? 'has-profile-image' : ''}`} style={portraitStyle}>{profileImage ? <img src={profileImage} alt="" referrerPolicy="no-referrer"/> : <span>✦</span>}<i/><b/></div><div className="eyebrow">A NOTE FROM THE OBSERVATORY</div><h1>Welcome to<br/><em>Hushvale, @{name}.</em></h1><p>Tonight, the thirty-seventh star is missing from the sky. A courier, an astronomer, a spirit, and a bellkeeper are following its last faint signal.</p><p className="intro-quest"><Compass size={15}/> Wander the snowy path. Find four replies. Leave your wish when you’re ready.</p><button className="primary full" onClick={() => setStage('explore')}>Walk into Hushvale <ArrowRight size={17}/></button><button className="quiet full intro-skip" onClick={() => setStage('wish')}>Skip the walk and make a wish</button><small className="intro-sound-note">Sound begins off. You can turn on the globe’s chimes any time.</small></main>}
    {stage === 'explore' && <Suspense fallback={<main className="panel world-loading" role="status">Opening Hushvale…</main>}><SphereWorld username={name} profileImage={profileImage} profileAccent={profileAccent} discoveries={discoveries} progressStatus={progressStatus} onRetryProgress={() => { setProgressReady(false); setProgressRetry(value => value + 1); }} audioOn={audioOn} onToggleAudio={handleAudioToggle} onChime={chimeIfEnabled} onDiscover={discover} onWriteWish={() => setStage('wish')}/></Suspense>}
    {stage === 'wish' && <main className="panel compose"><button className="back" onClick={() => setStage('explore')}><ArrowLeft size={16}/> BACK TO HUSHVALE</button><div className="card"><div className="eyebrow">01 / A LITTLE MAGIC <span>✦</span></div><h2>What do you wish<br/><em>for our world?</em></h2><p>One small wish can light up the whole globe.</p><label htmlFor="wish">YOUR HOLIDAY WISH</label><textarea id="wish" maxLength={120} placeholder="I wish for…" value={wish} onChange={e => setWish(e.target.value)}/><div className="count"><span>{wish.length} / 120</span><div className="wish-meter" role="progressbar" aria-label="Wish length" aria-valuemin={0} aria-valuemax={120} aria-valuenow={wish.length}><i style={{ width: `${(wish.length / 120) * 100}%` }}/></div></div><small className="wish-privacy">Your wish stays in this visit. It is shared only if you choose to cast, and is never part of the NFT.</small><div className="suggestions"><small>NEED A SPARK?</small>{suggestions.map(s => <button key={s} onClick={() => setWish(s)}>{s}</button>)}</div><button className="primary full" onClick={release} disabled={!wish.trim()}>Release my wish <Sparkles size={18}/></button></div></main>}
    {stage === 'release' && <main className="panel reveal"><div className="star">✦</div><div className="eyebrow">✦ YOUR STAR IS LIT</div><h2>A little brighter<br/><em>because of you.</em></h2><div className="keepsake" style={portraitStyle}><div className="keepsake-top">HUSHVALE 37 <span>✳ 2026</span></div><div className="keepsake-star keepsake-portrait">{profileImage ? <img src={profileImage} alt="" referrerPolicy="no-referrer"/> : <span>✦</span>}<i aria-hidden="true">✧</i></div><blockquote>“{wish.trim()}”</blockquote><div className="keepsake-bottom">A WISH BY @{name}</div></div>{signal && <section className="signal-card" aria-live="polite"><div className="signal-top"><span>✧ WINTER SIGNAL · {signal.frequency}</span><button className="signal-sound" onClick={() => { if (audioOn) playChime(); else handleAudioToggle(); }} aria-label={audioOn ? 'Play the snow globe chime' : 'Turn on audio and play the chime'}>♫</button></div><h3>{signal.title}</h3><p className="signal-message">“{signal.message}”</p><p className="signal-quest"><b>YOUR TINY SIDE QUEST</b><br/>{signal.quest}</p><button className="signal-reroll" onClick={() => { catchSignal(); shake(); chimeIfEnabled(); }}><RotateCcw size={13}/> Shake for another signal</button><small className="signal-footnote">A playful surprise from the globe. It does not reserve or change a collectible.</small></section>}<div className="actions"><button className="primary" onClick={share}>{copied ? 'Copied!' : 'Cast your wish'} <ArrowRight size={18}/></button><button className="mint" disabled={!contractAddress || !mintReady || mintStatus === 'authorizing' || mintStatus === 'wallet' || mintStatus === 'checking'} onClick={mint} title={!contractAddress || !mintReady ? 'Mint setup is not ready yet' : 'Free mint, you pay Base network gas'}>{mintStatus === 'authorizing' || mintStatus === 'wallet' || mintStatus === 'checking' ? 'Preparing…' : mintStatus === 'error' ? 'Retry mint' : contractAddress && mintReady ? 'Mint your surprise' : 'Mint opens soon'} <small>{!contractAddress ? 'MINT NOT LIVE YET' : mintReady ? 'FREE · PAY BASE GAS' : 'CHECKING ELIGIBILITY'}</small></button></div>{!contractAddress && <p className='mint-note mint-preview-note' role='status'>Minting is not open yet. The contract and secure reveal are still being prepared. Your wish is not a reservation or an NFT.</p>}{contractAddress && mintStatus === 'checking' && <p className='mint-note' role='status'>Checking your Farcaster account before enabling minting…</p>}{mintMessage && (mintStatus === 'error' || mintStatus === 'idle') && <p className={`mint-note ${mintStatus === 'error' ? 'mint-error' : ''}`} role="status">{mintMessage} {mintStatus === 'error' && contractAddress && <button className="quiet" onClick={retryMintStatus}>Check previous mint</button>}</p>}<p className="mint-note">Your Farcaster ID and token association are public on Base. Hushvale 37 is an independent community project.</p>{profileImage && <small className="profile-use-note">Your profile portrait appears in Hushvale and on this keepsake. It is not part of the NFT artwork.</small>}<button className="quiet" onClick={() => setStage('explore')}>Return to Hushvale</button></main>}

    {stage === 'release' && shareMessage && <aside className="share-assist" role="status" aria-live="polite"><button className="share-dismiss" onClick={() => { setShareMessage(''); setShareFallbackText(''); }} aria-label="Dismiss share message"><X size={16}/></button><span>{shareMessage}</span>{shareFallbackText && <><textarea id="share-fallback-text" value={shareFallbackText} readOnly aria-label="Your wish and share link" onFocus={event => event.currentTarget.select()}/><button className="share-copy" onClick={copyShareFallback}><Copy size={15}/> Copy wish text</button></>}</aside>}
    <footer className="disclosure"><span>✦ MADE WITH LOVE FOR THE FARCASTER COMMUNITY</span><p>Hushvale 37 is an independent community project, not affiliated with or endorsed by Network School / Network State or Farcaster. For official updates, visit <a href="https://farcaster.xyz/ns" target="_blank" rel="noopener noreferrer">@ns</a> and <a href="https://farcaster.xyz/farcaster" target="_blank" rel="noopener noreferrer">@farcaster</a>.</p></footer>
  </div>;
}
