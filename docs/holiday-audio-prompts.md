# Hushvale 37 audio prompts

All lyrics and spoken scripts below are original drafts for this project. In Suno Custom mode, put the Style text in the style field and the lyric section in the lyrics field. Leave lyrics blank for the instrumental prompt. Suno supports custom lyrics and style descriptions in Custom mode. These are starting points, so generate a few takes and keep the one that feels warm and restrained.

## Suno prompt 1 — app signature, instrumental

**Title** 37th Star

**Style** Cinematic holiday ambient pop, intimate and quietly magical, soft felt piano, delicate celesta and glass bells, warm analog synth pads, distant wordless choir texture, slow snowfall feeling, gentle lift at the end, modern polished mix, spacious but not grandiose, no vocals, 82 BPM

**Lyrics** Leave blank and select instrumental.

Use this as a short intro or transition. If Suno makes it too large or dramatic, regenerate with “closer, softer, fewer layers, no choir.”

## Suno prompt 2 — community song

**Title** A Light in Every Window

**Style** Modern indie synth-pop holiday song, warm and hopeful, intimate lead vocal with a small mixed-community chorus, muted electric piano, soft handclaps, rounded bass, brushed percussion, subtle sleigh-bell accents used sparingly, purple winter-night atmosphere, catchy human chorus, clean contemporary production, 104 BPM

**Lyrics**

```text
[Verse 1]
Snow on the rooftops, blue in the street
A little hello makes the cold feel sweet
Somewhere a window is glowing gold
There’s room at the fire, come in from the cold

[Pre-Chorus]
One small wish, one open door
One more light than there was before

[Chorus]
There’s a light in every window tonight
There’s a place for every spark in the sky
From one little wish to a world shining bright
We keep the winter warm, side by side

[Verse 2]
A note in the feed, a star in the snow
Kindness can travel farther than we know
Across every timezone, under one moon
The quietest wishes can change the tune

[Pre-Chorus]
One small wish, one open door
One more light than there was before

[Chorus]
There’s a light in every window tonight
There’s a place for every spark in the sky
From one little wish to a world shining bright
We keep the winter warm, side by side

[Outro]
One little wish
One more light
Side by side tonight
```

## Suno prompt 3 — snow-globe signal loop

**Title** Midnight Cocoa Hotline

**Style** Cozy winter radio ident, instrumental electronic chamber music, soft celesta answering a rounded synth bell, close felt piano, faint vinyl warmth, gentle shimmer, two-bar memorable motif, calm playful mystery, very sparse, no drums, no vocals, seamless short loop, 76 BPM

**Lyrics** Leave blank and select instrumental.

## ElevenLabs voice design

ElevenLabs Voice Design can generate three voice previews from a description. Create the voice in the ElevenLabs interface, audition the previews, and save the selected voice. Keep the finished voice ID in private server configuration. Do not put an ElevenLabs API key or private voice details in browser code.

### Recommended first voice — winter radio host

**Voice description**

```text
A warm, human adult narrator with a low-mid register and a gentle neutral North American accent. Intimate close-mic delivery, clear consonants, a faint smile in the voice, calm wonder, lightly playful but never cartoonish. Natural pacing with small pauses, soft warmth rather than booming announcer energy. Sounds like a thoughtful late-night community radio host in a cozy studio. No imitation of any real person, actor, or existing character.
```

**Preview text**

```text
[warmly, with quiet wonder] You found the winter signal. Somewhere in this little purple world, another wish is shining too. Take a breath, keep the good feeling, and pass a little light along.
```

### Alternate voice — soft, luminous narrator

**Voice description**

```text
A clear, warm adult voice in a relaxed mid register with a neutral North American accent. Gentle and luminous, emotionally sincere, unhurried, crisp but never sales-like. Close and personal, like a short audio postcard recorded on a snowy evening. Subtle smile and natural breath, no exaggerated fantasy or childlike delivery. No imitation of any real person, actor, or existing character.
```

**Preview text**

```text
[softly, with a small smile] The globe caught a little kindness on the air. Your tiny side quest is to tell someone one thing you admire about them. That’s the whole magic.
```

### Alternate voice — playful signal keeper

**Voice description**

```text
A friendly adult voice, medium register, natural North American accent, bright and relaxed with precise diction. A hint of dry humor and curiosity, like a real person sharing a charming late-night discovery. Keep the performance grounded, warm and easy to understand on a phone speaker. Avoid a theatrical elf, Santa, or cartoon voice. No imitation of any real person, actor, or existing character.
```

**Preview text**

```text
[amused, conspiratorial] You’re tuned to thirty-seven point seven. The midnight cocoa hotline approves of taking the slow, cozy route. Your assignment is one warm drink and one gloriously unproductive minute.
```

### Short rotating lines for the six winter signals

Use the same selected voice for consistency. Generate and review each clip separately, then store compressed MP3 or Opus files as static public audio. The app should not send each visitor's wish to a speech API.

```text
[warmly] The Fox’s Lost Parcel. A small kindness is closer than it looks. Send someone a note they can keep.
[softly] Owl at the Observatory. The brightest thing tonight is the wish you shared. Look up, then make room for one more dream.
[with quiet wonder] Evergreen After Hours. Good things grow quietly before the world notices. Tell a friend one thing you admire about them.
[cheerfully] Reindeer Bell Check. Your little spark made it all the way through the snow. Pass a little holiday magic along today.
[gently] The Purple Snow Choir. Somewhere, another Farcaster is making a wish too. Cast a hello to someone new in the community.
[conspiratorially] Midnight Cocoa Hotline. Permission received to take the slow, cozy route. Make a warm drink and enjoy one quiet minute.
```

## Local secret handling

The key shared in chat should be rotated before use. After rotating, put the replacement in `.env.local`, which is ignored by Git, and use it only from a server-side script or API route. Never use a `VITE_` prefix for it and never commit it. If the app uses Vercel, add the rotated key as a server-side Vercel environment variable. ElevenLabs voices are account-dependent, so choose and audition the voice in the user's own account before generating clips.
