import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { ArrowRight, AudioLines, BookOpen, Compass, X } from 'lucide-react';

const locations = [
  {
    id: 'fox', character: 'fox-courier', name: 'The Courier’s Post', guide: 'Fox Courier', x: 18, y: 73,
    line: 'The Fox has a parcel with no address. The route is easy. Finding someone who needs it is harder.',
    note: 'A message can need a listener more than an address.',
  },
  {
    id: 'owl', character: 'owl-astronomer', name: 'Starwatch Observatory', guide: 'Owl Astronomer', x: 20, y: 28,
    line: 'The Owl has charted every star except the one that matters. The new signal arrives in pieces from all across the valley.',
    note: 'The sky map needs room for voices, not just measurements.',
  },
  {
    id: 'evergreen', character: 'evergreen-spirit', name: 'The Quiet Grove', guide: 'Evergreen Spirit', x: 75, y: 68,
    line: 'The Evergreen remembers a song from winters past, but the valley has changed. It is waiting for someone to add a new verse.',
    note: 'A shared tradition grows when everyone can add to it.',
  },
  {
    id: 'reindeer', character: 'reindeer-bellkeeper', name: 'Bellkeeper’s Ridge', guide: 'Reindeer Bellkeeper', x: 81, y: 32,
    line: 'The Reindeer rings the mountain bell to help travelers keep time. Tonight, the faintest answer arrives only when the bell rests.',
    note: 'Sometimes the best way to keep a signal is to make space for it.',
  },
] as const;

type Point = { x: number; y: number };
type Destination = Point & { id: string; firstVisit?: boolean };
type Props = { username: string; profileImage: string | null; profileAccent: string; discoveries: string[]; progressStatus: 'loading' | 'synced' | 'saving' | 'unavailable' | 'error'; onRetryProgress: () => void; audioOn: boolean; onToggleAudio: () => void; onChime: () => void; onDiscover: (id: string) => void; onWriteWish: () => void };
const clamp = (n: number) => Math.max(5, Math.min(95, n));

export default function SphereWorld({ username, profileImage, profileAccent, discoveries, progressStatus, onRetryProgress, audioOn, onToggleAudio, onChime, onDiscover, onWriteWish }: Props) {
  const playerRef = useRef<Point>({ x: 50, y: 78 });
  const [target, setTarget] = useState<Destination | null>(null);
  const [openPlace, setOpenPlace] = useState<string | null>(null);
  const [showJournal, setShowJournal] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [justFound, setJustFound] = useState(false);
  const [stick, setStick] = useState<Point>({ x: 0, y: 0 });
  const stickRef = useRef<Point>({ x: 0, y: 0 });
  const markerRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<Destination | null>(null);
  const keysRef = useRef<Point>({ x: 0, y: 0 });
  const joystickRef = useRef<HTMLDivElement>(null);
  const allFound = discoveries.length === locations.length;

  useEffect(() => { targetRef.current = target; }, [target]);
  useEffect(() => {
    const tick = window.setInterval(() => {
      const current = playerRef.current;
      let dx = stickRef.current.x || keysRef.current.x;
      let dy = stickRef.current.y || keysRef.current.y;
      const destination = targetRef.current;
      if (destination) {
        dx = destination.x - current.x;
        dy = destination.y - current.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 1.8) {
          playerRef.current = destination;
          if (markerRef.current) {
            markerRef.current.style.left = `${destination.x}%`;
            markerRef.current.style.top = `${destination.y}%`;
          }
          setTarget(null); targetRef.current = null;
          if (destination.id === 'walk') return;
          if (destination.id === 'secret') setShowSecret(true);
          else { setOpenPlace(destination.id); setJustFound(destination.firstVisit === true); onDiscover(destination.id); }
          onChime();
          return;
        }
        dx /= distance; dy /= distance;
      }
      const length = Math.hypot(dx, dy);
      if (length < 0.04) return;
      if (!destination) { dx /= Math.max(1, length); dy /= Math.max(1, length); }
      const next = { x: clamp(current.x + dx * 0.42), y: clamp(current.y + dy * 0.42) };
      playerRef.current = next;
      if (markerRef.current) {
        markerRef.current.style.left = `${next.x}%`;
        markerRef.current.style.top = `${next.y}%`;
      }
    }, 34);
    return () => window.clearInterval(tick);
  }, [onChime, onDiscover]);

  useEffect(() => {
    const keyDirection = (event: KeyboardEvent, value: number) => {
      const directions: Record<string, Point> = { ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 } };
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      keysRef.current = value ? direction : { x: 0, y: 0 };
    };
    const down = (event: KeyboardEvent) => keyDirection(event, 1);
    const up = (event: KeyboardEvent) => keyDirection(event, 0);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const steer = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const radius = bounds.width * 0.34;
    const rawX = (event.clientX - bounds.left - bounds.width / 2) / radius;
    const rawY = (event.clientY - bounds.top - bounds.height / 2) / radius;
    const length = Math.hypot(rawX, rawY) || 1;
    const next = length > 1 ? { x: rawX / length, y: rawY / length } : { x: rawX, y: rawY };
    stickRef.current = next; setStick(next);
    targetRef.current = null; setTarget(null);
  };
  const stopSteering = () => { stickRef.current = { x: 0, y: 0 }; setStick({ x: 0, y: 0 }); };
  const travelTo = (id: string, point: Point) => { setOpenPlace(null); setShowJournal(false); setShowSecret(false); setJustFound(false); setTarget({ ...point, id, firstVisit: !discoveries.includes(id) }); };
  const walkFromWorldTap = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button, .joystick-wrap, .lore-sheet')) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = clamp(((event.clientX - bounds.left) / bounds.width) * 100);
    const y = clamp(((event.clientY - bounds.top) / bounds.height) * 100);
    const nearest = locations.reduce<{ id: string; distance: number }>((best, place) => {
      const distance = Math.hypot(place.x - x, place.y - y);
      return distance < best.distance ? { id: place.id, distance } : best;
    }, { id: locations[0].id, distance: Number.POSITIVE_INFINITY });
    setOpenPlace(null); setShowJournal(false); setShowSecret(false); setJustFound(false);
    const place = locations.find(item => item.id === nearest.id)!;
    const closeEnough = nearest.distance < 23;
    setTarget({ x: closeEnough ? place.x : x, y: closeEnough ? place.y : y, id: closeEnough ? place.id : 'walk', firstVisit: closeEnough && !discoveries.includes(place.id) });
  };
  const currentPlace = locations.find(place => place.id === openPlace);

  return <main className="explorer-panel">
    <div className="explorer-heading"><div><span className="eyebrow"><Compass size={13}/> THE NIGHT RELAY</span><h1>Wander the <em>globe.</em></h1><p>Meet the keepers. Find the four quiet replies.</p></div><div className="explorer-tools"><button className={`sound-toggle ${audioOn ? 'is-on' : ''}`} onClick={onToggleAudio} aria-pressed={audioOn} aria-label={audioOn ? 'Turn sound effects off' : 'Turn sound effects on'} title="Sound effects only for now"><AudioLines size={18}/></button><button className="journal-toggle" onClick={() => setShowJournal(!showJournal)} aria-label="Open discoveries journal"><BookOpen size={17}/><span>{discoveries.length}/4</span></button></div></div>
    <div className="route-progress" style={{ '--route-progress': `${discoveries.length === 0 ? 0 : (discoveries.length - 1) / (locations.length - 1) * 100}%` } as CSSProperties}>
      <div className="route-progress-label"><span>YOUR CONSTELLATION</span><b>{discoveries.length} / {locations.length} FOUND</b></div>
      <div className="route-stars" role="img" aria-label={`${discoveries.length} of four keeper replies found`}>
        <span className="route-line" aria-hidden="true"><i/></span>
        {locations.map((place, index) => <span key={place.id} className={`route-star ${discoveries.includes(place.id) ? 'is-found' : ''}`} aria-hidden="true"><i>✦</i><small>{String(index + 1).padStart(2, '0')}</small></span>)}
      </div>
    </div>
    <div className="sphere-frame" onClick={walkFromWorldTap}>
      <div className="sphere-world-image" role="img" aria-label="A snowy village in a glass globe under a violet aurora"/>
      <div className="sphere-haze" aria-hidden="true"/>
      <div className="world-caption"><span>HUSHVALE</span><span>WINTER · DUSK</span></div>
      {target && target.id === 'walk' && <div className="walk-destination" style={{ left: `${target.x}%`, top: `${target.y}%` }} aria-hidden="true"><span/></div>}
      {locations.map(place => <button key={place.id} className={`world-guide ${discoveries.includes(place.id) ? 'found' : ''}`} style={{ left: `${place.x}%`, top: `${place.y}%` }} onClick={() => travelTo(place.id, place)} aria-label={`Walk to ${place.name}, guided by ${place.guide}`}>
        <img src={`/art-kit/characters/preview/${place.character}.webp`} alt="" width="164" height="246" loading="lazy" decoding="async"/><span className="guide-pulse"/><small>{place.name}</small>{discoveries.includes(place.id) && <b aria-label="discovered">✦</b>}
      </button>)}
      {allFound && <button className="world-secret" style={{ left: '50%', top: '46%' }} onClick={() => travelTo('secret', { x: 50, y: 46 })} aria-label="Walk to the hidden Relay Star"><span>37</span><small>HIDDEN SIGNAL</small></button>}
      <div ref={markerRef} className={`world-player ${profileImage ? 'has-portrait' : ''}`} style={{ left: '50%', top: '78%', '--profile-accent': profileAccent } as CSSProperties} aria-label={`You are exploring as ${username}`}><span className="player-aura"/>{profileImage ? <img className="player-portrait" src={profileImage} alt="" referrerPolicy="no-referrer"/> : <b>✦</b>}<small>@{username}</small></div>
      <div className="joystick-wrap"><small>DRAG TO WALK</small><div ref={joystickRef} className="joystick" role="application" aria-label="Movement control. Drag the center in a direction to walk" onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); steer(event); }} onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) steer(event); }} onPointerUp={stopSteering} onPointerCancel={stopSteering} onLostPointerCapture={stopSteering}><i className="joystick-ring"/><b style={{ transform: `translate(${stick.x * 20}px, ${stick.y * 20}px)` }}>✦</b></div></div>
      <div className="world-counter">{discoveries.length === 4 ? 'THE STAR REMEMBERS' : `${discoveries.length} / 4 REPLIES FOUND`}</div>
      {(currentPlace || showJournal || showSecret) && <div className="lore-sheet" role="dialog" aria-modal="true">
        <button className="lore-close" onClick={() => { setOpenPlace(null); setShowJournal(false); setShowSecret(false); }} aria-label="Close story card"><X size={17}/></button>
        {currentPlace && <>{justFound && <div className="discovery-collect" role="status" aria-live="polite"><span>✦</span><b>NEW REPLY FOUND</b><small>Added to your pocket journal</small></div>}<small className="lore-label">A NOTE FROM THE NIGHT RELAY</small><h2>{currentPlace.name}</h2><p>{currentPlace.line}</p><div className="lore-reply">“{currentPlace.note}”</div>{discoveries.includes(currentPlace.id) && !justFound && <small className="already-found">REPLY SAVED TO YOUR JOURNAL</small>}</>}
        {showJournal && <><small className="lore-label">YOUR POCKET JOURNAL</small><h2>Quiet replies</h2><p>Each keeper has left one thought along the snowy route.</p><div className="journal-list">{locations.map(place => <div key={place.id} className={discoveries.includes(place.id) ? 'journal-found' : ''}><span>{discoveries.includes(place.id) ? '✦' : '·'}</span><b>{place.guide}</b><small>{discoveries.includes(place.id) ? place.note : 'A reply still waiting on the path'}</small></div>)}</div></>}
        {showSecret && <><small className="lore-label">37.7 MHz · THE HIDDEN SIGNAL</small><h2>The valley answers</h2><p>Four different routes. Four different ways of listening. None of the wishes carried the whole answer alone.</p><div className="lore-reply">“I’m here. Did you hear me?”</div><small className="already-found">THE LAST LIGHT IS YOURS TO CARRY</small></>}
        <button className="lore-continue" onClick={() => { setOpenPlace(null); setShowJournal(false); setShowSecret(false); }}>{showSecret ? 'Back to the valley' : 'Keep wandering'} <ArrowRight size={15}/></button>
      </div>}
    </div>
    <div className="explorer-bottom"><p>{allFound ? 'A hidden frequency has appeared near the heart of the globe.' : 'Tap a keeper to visit, or tap the snow to wander.'}</p><button className="primary full" onClick={onWriteWish}>{discoveries.length >= 1 ? 'Leave a wish at the Relay Star' : 'Make a wish'} <ArrowRight size={17}/></button><small>{progressStatus === 'loading' ? 'Loading discoveries for this browser profile…' : progressStatus === 'saving' ? 'Saving your discoveries to Firebase…' : progressStatus === 'synced' ? 'Discoveries are saved in Firebase for this browser profile.' : progressStatus === 'unavailable' ? 'Cloud progress is not configured for this app yet.' : 'Your discoveries could not sync. They remain available until you close the app.'}</small>{progressStatus === 'error' && <button className="quiet sync-retry" onClick={onRetryProgress}>Retry cloud sync</button>}<small>Progress follows this browser profile. It is not linked to your Farcaster ID.</small><small>Your minted character stays a surprise. These four are the guides of the world.</small></div>
  </main>;
}
