# Hushvale 37

A mobile-first Farcaster mini app set in a cinematic purple snow globe. Explore Hushvale, meet its four keepers, leave a wish, and mint a surprise Hushvale 37 collectible when the launch configuration is ready.

## Run locally

```bash
npm install
npm run dev
```

`npm run build` checks TypeScript and creates the production bundle.

Copy `.env.example` to `.env.local` for local testing. Firebase web configuration and `VITE_CONTRACT_ADDRESS` are public client configuration. Neynar, the claim signing key, and chain RPC configuration are server-side values. `PINATA_JWT` is only for the local asset upload script. Set `ART_KIT_GATEWAY_URL` to the pinned folder's `.../ipfs/<CID>/art-kit` path and `APP_URL` to the production HTTPS origin. Keep `FARCASTER_AUTH_DOMAIN` as the hostname only. When the production domain is selected, set the absolute social image URL and create that domain's signed Farcaster manifest. Credentials shared in chat should be rotated before production use.

## Farcaster publication

The production domain is `hushvale37.vercel.app`. The static Mini App manifest is `public/.well-known/farcaster.json`, and the page includes both modern `fc:miniapp` and legacy `fc:frame` share-card metadata. Run `npm run farcaster:check` to validate the manifest schema, production URLs, and 3:2 launch-card asset.

The `accountAssociation` fields in the checked-in manifest are intentionally blank staging values. After deploying this version, open the official [Farcaster Mini App Manifest Tool](https://farcaster.xyz/~/developers/mini-apps/manifest), select the exact domain `hushvale37.vercel.app`, generate its signed association, then replace the three blank fields in `public/.well-known/farcaster.json` and deploy again. The app will continue to report no valid account association until the Farcaster-generated signature is in the live manifest. Do not copy an association from another app or domain.

## Current scope

The wish and keepsake are client-side. The app reads the Farcaster username when opened inside a compatible client and uses the Mini App SDK to open a cast composer. A browser fallback copies the share text.

When the Farcaster client provides a profile image, it appears as the user's lantern portrait in Hushvale and as a framed seal on the wish keepsake. A subtle accent is selected from the connected FID. The image is loaded directly from the profile URL, is not saved by the app, and is not included in the NFT artwork or metadata. Browsers outside Farcaster use the star emblem fallback.

Minting is visibly marked **Coming soon** until a contract address and production services are configured. The character stays hidden through the Base transaction and VRF request. Once VRF fulfills, the app verifies the onchain record, reveals the collectible, and offers the final artwork download. A Base deployment, funded VRF subscription, Pinata upload, production domain, and signed Farcaster manifest are still required before public release. Do not reuse the `blackouts` app's domain association for this app.

Hushvale 37 is an independent fan project. The app includes a visible disclosure and links to [@ns](https://farcaster.xyz/ns) and [@farcaster](https://farcaster.xyz/farcaster) for official information. Do not imply that the app represents or is endorsed by either organization in future metadata or share cards.

## Asset storage and NFT image plan

The editable art sources live in `assets/kit`. `npm run pinata:kit:check` prepares and validates the Pinata upload set without uploading. `npm run pinata:kit` pins ten public files, the five scene layers, four optimized character layers, and the canonical manifest. At the current asset sizes, this folder is about 1.34 MB. The resulting CID and gateway path are written to ignored `pinata-art-kit.json`. Set `PINATA_JWT` only in the local shell. Never use a `VITE_` variable for this token.

`npm run art:preview` creates five local preview images under the ignored `collection/previews` directory. The live app does not reveal an assigned collectible before VRF fulfillment, upload individual NFT images, or write image bytes to Firebase. Metadata and final artwork are generated on demand from the committed manifest and pinned layers. The metadata and image API needs a stable production domain and must stay available for marketplace retrieval.

Pinata's current Free plan lists 1 GB storage, 500 files, 10 GB monthly bandwidth, and 10,000 requests. The art kit folder uses ten files. Firebase Storage requires Blaze for current projects, so this project does not use it for NFT art. If later using Firebase Storage under Blaze, budget for storage, reads, egress, and image delivery. The smart contract is the authoritative mint record, so Firestore is not needed to prevent a second mint.

The draft contract enforces one claim for each verified FID and one claim for each wallet. It permanently records the FID's token ID and original recipient onchain, and rejects later claims for the same FID even from another wallet. These FID associations are public onchain. Current NFT ownership follows standard ERC-721 transfers and is read from `ownerOf`. The API verifies a Quick Auth session, looks up the FID's primary Farcaster wallet through Neynar, and signs a short-lived claim bound to that wallet. The VRF-based contract assigns the recipe only after the user's Base transaction is confirmed and Chainlink fulfills the request. The contract implements ERC-2981 with a fixed 1% secondary-sale royalty receiver set to the initial owner at deployment. ERC-2981 communicates the royalty to compatible marketplaces, but marketplace royalty enforcement and payout behavior are outside the contract's control. The contract and mint UI are drafts. They have not been deployed or audited. The app requires a production domain, configured secrets, a Base deployment, and a funded VRF subscription before minting can open.

The Firestore client-only sync uses Firebase Anonymous Authentication and the Firestore Lite client because Hushvale only needs single-document reads and writes. It stores the discovery list under `apps/hushvale-37/users/{firebaseUid}/progress/hushvale`. Paste the app-specific match block from [`docs/firebase-progress-rules.txt`](docs/firebase-progress-rules.txt) into the existing Firestore ruleset, keeping other apps' rules intact. Enable Anonymous Authentication and configure the Firebase web values in Vercel. The Firebase UID is per browser profile and is not cryptographically linked to the Farcaster FID. Client-only Firebase rules cannot safely authorize a document by a FID supplied by the browser. Firestore combines matching `allow` statements with OR, so inspect broad wildcard rules before adding the block. Mint eligibility remains independently protected by verified Quick Auth and the onchain contract.

Art is newly generated and does not use Farcaster or Network School logos. Collection descriptions should not imply endorsement, utility, investment value, or ownership of another party's marks. The existing independent-project disclosure remains in the app.

Character collection direction is being expanded from an initial four-character concept sheet. Final character layers will be simplified into independently licensed, original reusable assets with weighted tiers.

### Mint experience behavior

The app keeps the character hidden before minting. After Base confirms the request, the app waits for VRF fulfillment and checks the verified Farcaster account for the final token assignment. Pending requests and completed mints are recovered when the user reopens the app. The art, traits, and download are revealed only when the onchain record reports a completed mint. The mint UI is inactive until a contract address is configured.

`src/CharacterCard.tsx` displays the canonical image returned by the metadata API and downloads the same bytes. It shows the character, scene, rarity, charm, trim palette, collection name, and padded token number. The trait values are also readable below the image. A user wish and Farcaster FID are not embedded in the image. The `?dev-art=<tokenId>` renderer check is enabled only in Vite development mode and is absent in production. The NFT image API composites only the minted token's art on demand and uses immutable caching. It is hosted by the app, so the production domain and image API need to remain online for marketplace retrieval. The underlying art layers and manifest are pinned to IPFS.

### Holiday audio

After releasing a wish, the globe catches a randomly selected winter signal with an original message, a tiny side quest, and a small generated chime. Shaking again rerolls the signal. This is a playful app moment only and does not affect token assignment or reserve an NFT. Original Suno music prompts and ElevenLabs voice design prompts are in [`docs/holiday-audio-prompts.md`](docs/holiday-audio-prompts.md). API credentials must stay server-side. Rotate any credential shared in chat before use.

### World and future story formats

The working story foundation, four character arcs, visual continuity rules, and future game / video / graphic-novel direction are in [`docs/world-bible.md`](docs/world-bible.md). The 37-star constellation is an original story motif and does not imply official Farcaster or Network State lore. The contract and app share the canonical 3,700-entry manifest. The manifest commitment and rarity counts are checked by `npm run art:check`.

### Sphere walkabout

The app now has a short character intro and an interactive Hushvale exploration scene, using the optimized `public/sphere-world.webp` background. Users can walk the lantern marker with the touch joystick or arrow keys, follow the four guides, save discoveries in Firebase for the current browser profile, and unlock the hidden signal by finding all four replies. This is a lightweight 2.5D storybook walkabout, rather than a full 3D open world. The four guides are public story characters. A user's assigned NFT artwork remains hidden until a real mint is confirmed.

Audio is opt-in and currently uses a small synthesized chime for ambience cues. Suno music and ElevenLabs character recordings have not yet been generated or added to the app. The prompts are stored in [`docs/holiday-audio-prompts.md`](docs/holiday-audio-prompts.md). For a first audio pass, use one short instrumental loop for the world, a separate quiet reveal sting, and four brief keeper lines. Normalize them for phone speakers and keep voice lines optional. Keep API keys off the client.
