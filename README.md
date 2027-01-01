# Aarya Singh — personal website

Static GitHub Pages site; no build or package installation required.

## Pages

- `index.html`: primary professional homepage
- `portfolio.html`: backwards-compatible copy of the homepage (canonical points to root)
- `mappo.html`, `sparse-vision.html`: research project write-ups
- `quant.html`: quantitative work and interests
- `writing.html`, `notes-mappo.html`: writing index and research note
- `blog.html`: preserved original blog archive
- `site.css`: shared responsive styles and system light/dark theme

## Local preview

From the repository root:

~~~sh
python3 -m http.server 8000
~~~

Open http://localhost:8000/. Check both narrow and wide viewports, keyboard navigation, dark mode, internal links, PDF links, and legacy /portfolio.html anchors.

## Maintenance

When changing the homepage, copy index.html to portfolio.html to keep legacy links working. Add research projects only when public attribution, claims, and sources are confirmed. Keep private project information out of the public repository. Existing PDF and other legacy files are retained. Deployment uses the repository's configured GitHub Pages publishing settings; verify the deployment in GitHub after merging.

## Design conventions

The visual direction is an editorial research index, not a dashboard. Use warm paper/ink colors, one rust link accent, system sans for navigation and Charter-family serif for long-form reading. Separate projects by rules rather than cards. Keep quantitative evidence next to the claim it supports; avoid decorative badges, stock illustrations, headline metric banners, and unnecessary labels. Preserve the original blog content and use the shared stylesheet.

The homepage includes a CSS-only dense/sparse graph comparison (seven nodes; 21 complete-graph edges vs eight illustrative selected edges), a small original favicon, and a personal section. The graph is conceptual, not an experimental result. Test radio switching and keyboard focus along with both color schemes.

## Side B / Midnight Mixtape

The homepage wordmark period and footer cassette open a standalone secret rhythm game; typing MIXTAPE on the homepage also works. It uses original synthesized Web Audio tones, four tracks (48 notes), three keyboard/touch lanes, pause/resume, mute/volume, and a generated PNG sleeve. No remote audio, packages or backend. The game is excluded from indexing. Project covers are original illustrative SVGs, not measured figures. Manual QA: start, play each lane, pause/resume, mute, background tab, finish, save sleeve, retry, check mobile and reduced motion.

## Midnight remix and interactive ink

The game now uses per-track charts (four lanes, holds, simultaneous chords, off-beat penalties, combo multipliers), three difficulties, saved per-difficulty best results, progression at 70% accuracy, and a playable Side C unlock for clearing track four on Club or After hours. All music is original local synthesis. The homepage ink field follows nearby mouse movement; project sleeves tilt with the pointer. Freeze and reduced-motion preferences disable motion. Static art and normal navigation remain available without JS.

## Hyperpop soundtrack

Original Web Audio arrangements now live in `mixtape-sound.js`: five distinct chord/hook/drum profiles, intro/build/drop/break/final sections, pitch-envelope kicks, layered noise claps and hats, sub/saw bass, stereo detuned chords, bright leads, sidechain ducking, echo and compressor. The record shop includes a 4-bar drop preview. Existing chart BPM, timing windows and saved scores are unchanged. Audio begins only on user interaction, stops on pause/navigation, and no external tracks or samples are loaded.

## Studio mix and living print

Five pre-rendered original mono PCM WAV masters in `audio/` (16 kHz, 16-bit), with 2.6-second chart lead-in and native HTML audio playback. The chart follows the media clock while sound plays; silent fallback is indicated explicitly. Preview seeks to the first drop. Versioned scripts/styles/audio avoid stale cached assets. The full-page ink canvas is decorative and pointer-transparent; mouse proximity, fading trails, click ripples and responsive section rules extend the existing hero/cover motion. The navigation Motion toggle shares the hero Freeze state, and reduced-motion/touch devices retain static visuals.

The rhythm judgement line has a separate lane-colored canvas overlay: note arrivals, perfect/good hits, holds, misses and off-beat inputs produce short, localized brightness pulses with fixed geometry. Holds glow steadily. The actual timing target stays at 85%; there are no traveling waves, expanding rings or particles. Reduced-motion mode dims the feedback and removes the surrounding glow. The homepage ink caption is removed.

## Pirate Radio City

`city.html` runs in the browser. The player restores six relays and starts a broadcast at the 00.00 FM Spire. The 16,600 × 9,700 map includes 11 interiors, eight harbor islands, 14 subway stations and six ferry stops, bordered by the `Ironcrag Peaks` mountains to the west, `Mirror Lake` in the northwest, a `North Shore` coastline and the open `Northeast Ocean`.

- `city-expansion.js` adds the east districts, the west district expansion (`Saltglass Wharf` and sandy `Driftwood Cove` with `Shell Arcade`), `Mirror Lake` (with `Lake Boathouse`), `Ironcrag Foothills`, `North Shore`, islands, ferry stops and field records.
- `city-map.js` draws the local map and the atlas from the same map data.
- `city-challenges.js` defines the night bus route and the buoy gates.
- `city-bureau.js` adds Dead Air Bureau Act 1: roaming patrol units (`CLERK VALE`, `SIREN-4`) distracted by the horn (`H`), nine taggable `QUIET HOURS` posters raising the live listener readout, the Atlas Clue Board tab, and the `INSPECTOR MUTE` call-and-response Signal Clash finale.
- `city-world.js` defines the map, quests and collision rules.
- `city-art.js` draws the title scene and creates the pixel sprites.
- `city-graphics.js` stores ground tiles, per-district surface biomes and building sprites. The camera sets the tile resolution to limit the size of the cache.
- `city.js` controls input, movement, tuning, the display and local saves.
- `city-audio.js` generates the music and sound effects with Web Audio.
- `city.css` sets the layout for desktop and touch controls.

For a graphics check, start the radio. Check the plaza clock, the shop doors and the lights at West Gantry Pier. Drive east from the plaza at 2560 × 1440. Check the road for gaps in High and Eco modes. On a phone, check the joystick and Dash button with the map open. Check that you can board the boat again after you land.

Press M or select the local map to open the atlas. Use the destination list to set a waypoint. Visit a station or ferry stop to travel. Visit Copper Night Market, East Breakwater and Needle Island to find the three records about the relay outages.

The arpeggio quest sends you to Copper Night Market. Stay near the night bus at three stops to record the reference signal. The bass quest starts a boat challenge at Central Pier. Pass through the buoy gates in order to recover the coil. Cross on the beat for a bonus. Press R to restart or Esc to leave. You can replay both challenges after you complete the quest step.

## Binder project

Binder is featured in the research index and quantitative work page. Its dedicated page summarizes selected research and benchmark findings, with explicit workload and inference limitations. The source repository remains private; no implementation code, raw data or detailed internal reports are copied into the portfolio. The cover is a conceptual illustration.
