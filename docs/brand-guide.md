# Hushvale 37 brand guide

## Identity

**Name** Hushvale 37  
**Short line** Leave a wish. Find your star.  
**World description** A wish-lit winter valley with four keepers and one quiet, missing star.

Hushvale is the story world. The number 37 is an original constellation motif and a community nod. It does not set a membership limit and does not imply official Farcaster or Network State lore.

## Visual system

- **Night violet** `#160b29` anchors the world and keeps text readable.
- **Aurora purple** `#9d72dc` is the main glow and interactive accent.
- **Lantern pearl** `#fff0c5` marks stars, key actions, and warm windows.
- **Glacier lilac** `#d9b4ff` is used for secondary highlights and profile-photo rings.
- Snow, bokeh, and constellation details should stay sparse. Let the globe, characters, and wishes carry the scene.
- Use the original glass-star emblem in `public/hushvale-icon.svg`. The generated `public/hushvale-social.webp` is the wide social preview.

## Voice

Write with quiet wonder and welcoming warmth. Keep instructions short and plain. Useful phrases include “Step into Hushvale,” “Leave a wish,” “Find the hidden signal,” and “Your star is on its way.”

Avoid claims of endorsement, financial return, utility, or official affiliation. Keep the independent-project disclosure and official information links visible in the app.

## Collectibles and profile imagery

The Hushvale 37 NFT artwork is built only from the committed collection recipe and pinned art layers. Farcaster profile photos and personal wish text belong to the interactive app experience. They are excluded from token art and metadata, so they do not alter rarity, assignment, or collectibility.

## URL-dependent launch work

After the production domain is chosen, set `APP_URL`, `FARCASTER_AUTH_DOMAIN`, and the image gateway variables. Change the Open Graph image to its absolute HTTPS URL, create and sign the Farcaster manifest for that domain, and verify the metadata and image routes there. Do not copy a domain association from another mini app.
