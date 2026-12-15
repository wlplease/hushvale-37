# Hushvale 37 — story and collection bible

## The series in one sentence

In a purple winter valley, four keepers of a faraway star relay discover that a wish only becomes a light when someone else hears it.

This is a working story foundation for the holiday mini app, a short game, and a future illustrated story. It is deliberately small enough to preserve the intimate, mobile-first experience.

## The world

The valley is seen through a snow globe, but it is a real place in the story: a quiet route of snowy paths, a mountain observatory, an old evergreen grove, and a settlement with a few warm windows. Each winter, a constellation of 37 lights appears above the valley. The thirty-seventh light is the Relay Star. It wakes when the valley's distant wishes and replies find one another.

The number 37 is a story motif and a friendly nod to the project's community roots. It does not represent a limit on who belongs, and the story does not claim to be official Farcaster or Network State lore. Hushvale 37 remains an independent community project.

The world is cozy and beautiful, with a little mystery. Its magic is expressed through light, sound, messages, snow, and small acts of attention. There is no villain to defeat and no requirement that every wish come true. The central question is whether people will listen and respond.

## The winter story

### Working title — The Last Light on the Relay

At the start of the winter gathering, the Relay Star stays dark. The Fox Courier finds a wish with no address and tries to deliver it by following old route marks. The Owl Astronomer charts the signal and finds that it arrives in fragments from every side of the valley. The Evergreen Spirit remembers that the observatory's old star map was made from both marks and songs. The Reindeer Bellkeeper rings the route bell to coordinate the search, then notices that the bell is covering the faint replies.

The four pause. In the quiet, they hear tiny answers arriving from different windows. No single wish contains the answer. The Relay Star lights when the characters carry the replies back and let the valley hear them together.

The ending is warm rather than triumphant. The star does not grant wishes. It makes the distance between people visible for a moment.

## The four keepers

The names below are working labels and can be changed before any larger story is produced. The animal and spirit forms are meant to remain distinct, with a shared level of detail, lighting, and winter material treatment.

### Fox Courier

- **Role** — Carries letters and small parcels along the snow roads.
- **Strength** — Remembers routes and notices when something has gone missing.
- **Blind spot** — Believes every problem can be solved by delivering the right object to the right place.
- **Story turn** — Learns that a message can need a listener more than an address.
- **Visual anchor** — Burgundy travel coat, cream scarf, satchel, sealed letter, careful foxlike silhouette.

### Owl Astronomer

- **Role** — Keeps the observatory and charts the winter sky.
- **Strength** — Patient observation and precise maps.
- **Blind spot** — Trusts a complete chart more than a partial voice.
- **Story turn** — Adds sound and testimony to the map instead of trying to measure every signal alone.
- **Visual anchor** — White plumage, dark violet star cloak, brass telescope, warm gold eyes.

### Evergreen Spirit

- **Role** — Remembers the valley's seasons, old songs, and paths that disappear under snow.
- **Strength** — Sees continuity across many winters.
- **Blind spot** — Can mistake remembering how things used to work for knowing what people need now.
- **Story turn** — Shares an old song as an invitation, then lets the community make it new.
- **Visual anchor** — A gentle humanlike spirit shaped by evergreen branches, violet knit scarf, small glass ornament.

### Reindeer Bellkeeper

- **Role** — Tends the bells that help travelers keep time and find the mountain route.
- **Strength** — Steady rhythm and care for travelers in poor visibility.
- **Blind spot** — Fills silence too quickly because silence sounds like someone is lost.
- **Story turn** — Learns when to let the bell rest so a quieter signal can be heard.
- **Visual anchor** — Four-legged reindeer, carved antlers with small bells, dark plum winter mantle, aged brass accents.

## Character continuity rules

- Keep the Fox, Owl, Evergreen Spirit, and Reindeer recognizable by their silhouette before their costume details.
- Preserve the current purple, cream, evergreen, and brass color language. The characters should sit clearly against all five approved winter backgrounds.
- Keep the existing anatomy choices consistent. The fox and spirit stand upright, the owl remains an owl, and the reindeer remains quadrupedal. Do not gradually redesign them into four versions of the same mascot.
- For a comic or animated story, make a turnaround and expression sheet for each character before adding new poses. Maintain eye line, scale, lighting direction, and material detail between scenes.
- Use original music and voice performances. Avoid imitation of named performers or existing holiday characters.

## Collection rules to carry into the game

The NFT is a keepsake from the story world. It does not grant character ownership, story authority, game advantage, or a promise of future utility. Every token gets its own token number and a complete rendered image. Repeated appearances of a main cast member are expected in a collection of 3,700, so visual uniqueness must come from the whole recipe, not a claim that the base character appears only once.

### Draft count proposal

The existing code currently uses 2,400 Common, 900 Uncommon, 350 Rare, and 50 Legendary. A more memorable 37-aligned proposal is:

| Tier | Count | Share |
| --- | ---: | ---: |
| Common | 2,413 | 65.22% |
| Uncommon | 900 | 24.32% |
| Rare | 350 | 9.46% |
| Legendary | 37 | 1.00% |
| **Total** | **3,700** | **100%** |

This is a recommendation for the collection manifest, not a deployed or active mint rule. The rare and legendary distinction should come from authored, cohesive scene recipes and accessories. It should not imply that one of the four main characters is inherently more important. A rare complete build must have a unique full trait combination. The same base character can appear in more than one token, while a duplicate rare composition should be impossible.

## Future formats

### Mini game

Keep a first game to one short route through the valley. The player helps the Fox deliver a message, helps the Owl align a star chart, listens with the Evergreen Spirit for a remembered tune, and rings or pauses the Reindeer Bellkeeper's signal. Each interaction is a small tactile puzzle. Finish with one shared signal, not a combat or grinding loop. A three-minute first episode is enough to test the world.

The collectible can identify a scene or character portrait after mint. Any later game should remain playable without owning the NFT, and ownership should not determine who gets to participate in the story.

### Short story video

A 45–60 second teaser can follow the same sequence: the globe shakes, the Relay Star remains dim, a letter crosses the snow, the telescope turns, a bell rings, the sound stops, distant windows answer, and the star lights. End on the message “A wish travels farther when someone listens.” Keep the narration optional so the visuals work on a muted mobile feed.

### Graphic novel

The opening issue can be a compact 8–12 page winter fable. Use one page each to introduce the four keepers, two pages for the failed search, two pages where the bell falls silent and the replies emerge, and a quiet closing page with the star reflected in the snow globe. The characters' blind spots should drive the plot and their acts of listening should resolve it.

## Current art and mint readiness

The four character PNGs are separate transparent cutouts and the five compressed backgrounds share a cohesive purple winter palette. They are useful for card composition and early story exploration. The cast deliberately mixes animal and spirit anatomies. A future comic or game needs expression, pose, and turn-around sheets before these cutouts are treated as finished production models.

The app recipe generator in `src/art.ts` and the preview generator in `scripts/art.mjs` currently use different hashing and shuffle logic. They can disagree about which traits belong to a token number. The current code therefore is not yet a canonical 3,700-item manifest and must not be used for a live mint. Before launch, use one shared versioned manifest, verify all complete recipe combinations are unique, fix tier counts, and assign recipes through an independently auditable fair-randomness process. The current contract still relies on a trusted claim signer and has no integrated verifiable random assignment.
