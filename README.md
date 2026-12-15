# Wish Upon 37

A mobile-first Farcaster holiday mini app concept: shake a purple snow globe, make a wish, light a star, and cast a personalized keepsake.

## Run locally

```bash
npm install
npm run dev
```

`npm run build` checks TypeScript and creates the production bundle.

## Current scope

The wish and keepsake are client-side. The app reads the Farcaster username when opened inside a compatible client and uses the Mini App SDK to open a cast composer. A browser fallback copies the share text.

Minting is visibly marked **Coming soon**. A deployed NFT contract, hosted metadata, domain, and signed Farcaster manifest are still required before public release. Do not reuse the `blackouts` app's domain association for this app.

Wish Upon 37 is an independent fan project. The app includes a visible disclosure and links to [@ns](https://farcaster.xyz/ns) and [@farcaster](https://farcaster.xyz/farcaster) for official information. Do not imply that the app represents or is endorsed by either organization in future metadata or share cards.

## Asset storage and NFT image plan

The reusable art kit lives in `assets/kit`. It contains 43 files totaling about 375 KB. Run `npm run pinata:kit` to zip the kit and upload one public archive to Pinata. Set `PINATA_JWT` in the local shell first. The JWT is read only by the Node upload script and must never use a `VITE_` environment variable. The returned CID is written to ignored `pinata-art-kit.json`.

`npm run art:preview` creates five local preview images under the ignored `collection/previews` directory. The mobile app creates a randomized 1-of-3,700 visual preview locally from SVG. It does not upload individual NFT images, write those image bytes to Firebase, or claim an onchain mint. The current contract draft stores token metadata per mint and is not connected to the app. Before a real NFT launch, metadata and images must have permanent public URLs and the contract mint authorization flow must be deployed and tested.

Pinata's current Free plan lists 1 GB storage, 500 files, 10 GB monthly bandwidth, and 10,000 requests. The art kit archive uses one Pinata file. Firebase Storage requires Blaze for current projects, so this project does not use it for NFT art. If later using Firebase Storage under Blaze, budget for storage, reads, egress, and image delivery. Firestore records would need explicit security rules and a trusted mint reservation service to enforce wallet or Farcaster identity limits.

The minted art is a generated visual preview with five trait dimensions. The 3,750 combination space is deterministic and the current app selects an ID locally with `Math.random`. That does not prevent duplicate choices, guarantee fair randomness, reserve supply, or establish scarcity. Do not present it as a mint until a server or contract enforces uniqueness and signs a verified voucher.

Art is newly generated and does not use Farcaster or Network School logos. Collection descriptions should not imply endorsement, utility, investment value, or ownership of another party's marks. The existing independent-project disclosure remains in the app.
