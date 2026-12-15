# Hushvale 37 collection trait plan

This is a proposed art and rarity specification for the 3,700-token collection. It expands the current manifest, which has only character, background, trim, charm, constellation, and rarity. The counts below are design targets, not yet implemented in the contract or manifest.

## Character identity and visible traits

Keep four recognizable Hushvale keepers. Each has character-specific traits so a shared collection system does not make them look interchangeable.

| Character | Silhouette / species details | Outfit directions | Headwear / adornment directions | Keepsake directions |
|---|---|---|---|---|
| Fox Courier | Fox face, ears, tail, muzzle markings | Plum post coat, aurora route coat, hearth velvet, snow-travel layers, night courier coat | Ear ribbon, courier hood, star clasp, frost pin | Sealed wish, route map, lantern, bell parcel, tiny star compass |
| Owl Astronomer | Owl face disk, feather tufts, wing and feather markings | Observatory mantle, moonlens mantle, frostchart mantle, aurora scholar robe, midnight chart cloak | Crescent circlet, telescope hood, frost pin, star crown | Telescope, rolled sky chart, astrolabe, glowing orb, sealed observatory note |
| Evergreen Spirit | Branch / needle silhouette, wood-grain face, pinecone details | Moss cloak, winter-garden wrap, plum ceremonial mantle, snowbound shawl, starlit bough robe | Pinecone crown, berry wreath, crystal sprig, golden star bud | Glass seed, lantern, heirloom bell, tiny bird nest, wish locket |
| Reindeer Bellkeeper | Antlers, muzzle, hooves, distinctive coat markings | Bellkeeper mantle, plum festival coat, aurora trail coat, frost guard wrap, gold-thread night coat | Antler ribbons, bell circlet, frost wreath, star pin | Heirloom bell, lantern, sleigh key, wish parcel, north-star compass |

## Target reusable asset inventory

Treat these as visible, independent trait slots in the final composite. Character-specific art must be aligned to a shared 1024 x 1280 composition guide with transparent cutouts. Outfits and accessories should be made for the relevant character, not stretched across all four.

| Slot | Target variants | Approx. source files | Notes |
|---|---:|---:|---|
| Character bases / poses | 2 per character | 8 | Neutral body layer and alternate pose layer per keeper. |
| Outfits | 5 per character | 20 | Character-specific, mutually compatible with that keeper's bases. |
| Headwear / adornment | 4 per character | 16 | Transparent overlays with fit and antler / ear / branch compatibility. |
| Face / body markings | 4 per character | 16 | Includes species markings, feather patterns, bark grain, and coat markings. |
| Keepsakes / held objects | 5 per character | 20 | Character-specific hand / wing / branch placement. |
| Backgrounds | 8 | 8 | Quiet, consistent palette and depth behind the character. |
| Auras | 6 | 6 | Procedural reusable SVG effects, kept subtle. |
| Charms | 8 | 8 | Small foreground ornament, separate from held keepsake. |
| Constellations | 12 | 12 | SVG patterns behind character, readable at phone size. |
| Card trims | 6 | 6 | Frame treatment, with only a restrained legendary foil. |
| **Total** |  | **120** | Plus one manifest and small metadata / proof files as needed. |

At compressed web-size, aim for 100–400 KB per transparent character layer and 80–250 KB per background. The art kit target is about 4–12 MB, depending on final detail and WebP settings. SVG line art should remain small. Measure the actual kit and keep it well below Pinata's file and storage limits. Do not store a rendered file for every token.

## Recipe variety and compatibility

With two poses, five outfits, four headwear options, four marking options, and five keepsakes per keeper, each character has up to 800 character builds before backgrounds and card traits. Across four keepers this gives up to 3,200 character builds. Adding 8 backgrounds, 6 auras, 8 charms, 12 constellations, and 6 trims yields up to **88,473,600 theoretical recipes**.

That is an upper bound. Compatibility rules intentionally remove invalid combinations, such as a hood clipping owl tufts, a full-face marking hiding the owl's face disk, or an antler ornament assigned to the fox. The recipe builder must validate these constraints and choose 3,700 unique valid recipes. Every trait emitted in metadata must correspond to a visible layer in the final 1024 x 1280 composite. No metadata-only bonuses.

The production manifest should include readable display labels and stable numeric IDs, the asset filename for each art trait, allowed compatibility combinations, exact rarity, and the complete list of ten-ish visible traits. The contract's committed recipe proof must bind every field that can affect rarity or image selection. Freeze the manifest and prove its total counts before minting opens.

## Rarity and exact supply

The proposed distribution retains the established collection supply:

| Tier | Exact count | Share of 3,700 |
|---|---:|---:|
| Common | 2,413 | 65.2162% |
| Uncommon | 900 | 24.3243% |
| Rare | 350 | 9.4595% |
| Legendary | 37 | 1.0000% |
| **Total** | **3,700** | **100%** |

These are fixed inventory proportions. The chance on a particular mint is the count of each tier remaining divided by all unassigned recipes remaining at the moment the random assignment is fulfilled. Do not promise each user's chance is exactly the collection-wide share.

Suggested frequency guide for non-rarity traits, to be applied by the manifest builder and then checked against actual counts:

| Trait selection | Common | Uncommon | Rare | Legendary |
|---|---:|---:|---:|---:|
| Character | 60% | 25% | 12% | 3% |
| Pose, outfit, headwear, markings, keepsake | 68% | 22% | 9% | 1% |
| Background, aura, charm, constellation, trim | 70% | 20% | 9% | 1% |

The frequency guide is a starting target, not independent probabilities multiplied together. The final 3,700 entries need exact counts and a collision check. Legendary should be a coherent visible set, such as one signature outfit or marking paired with a special aura and trim, rather than a hidden rarity field. Keep exactly 37 legendary entries and publish their composition counts before minting.

## Random mint and anti-cheat requirements

1. Generate and validate all 3,700 recipes from a versioned, canonical recipe specification. Enforce compatibility and uniqueness.
2. Assign rarity slots to the exact counts above, shuffle them with a cryptographically secure reproducible build process, and commit the canonical manifest SHA-256 and Merkle root before the sale.
3. Onchain verifiable randomness selects uniformly from the remaining recipe indexes. Remove the selected index by swap-and-pop, so it cannot be selected twice.
4. Reveal a token only after the VRF request is fulfilled and the contract records its recipe index. User input, browser randomness, transaction ordering, and API signer must not select the recipe or its rarity.
5. Verify each recipe proof against the immutable root. Any future art change requires a new collection version and explicit new commitment.

The builder seed must not be a secret used to influence live mint order. The manifest is fully committed before minting, and VRF chooses among its still-unassigned indexes. The recipe generator and verifier should be deterministic so independent parties can reproduce the counts and root.

## Marketplace files and Pinata

Pin reusable source layers and the canonical manifest, rather than 3,700 per-token image files. The NFT's `image` URL must resolve to an immutable, complete composite assembled from the exact committed layers, and its metadata endpoint must resolve to exact trait names and values. Before launch, test retrieval from an independent machine and an NFT marketplace-compatible metadata validator. Keep gateway/API delivery durable and cache complete composites on demand. Downloads must use the same final image bytes referenced by metadata.

## Status

- Existing committed manifest: 3,700 unique recipes with 4 character, 5 background, 5 trim, 5 charm, and 10 constellation values. It does not yet implement this expanded trait plan.
- Character-specific cutout assets still need to be created, fitted to the common composition guide, visually inspected, and measured.
- The frequency guide and legendary appearance recipe need to be encoded in the next manifest version and checked against actual generated counts.
- Do not pin or deploy this proposed expansion as if it were already committed or audited.
