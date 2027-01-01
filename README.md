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

`city.html` is a standalone open-world music game inside the `00.00 FM` universe (`city.css`, `city-audio.js`, `city-world.js`, `city-graphics.js`, `city.js`). Explore a `9200×6200` HD-2D / Octopath-inspired nocturnal metropolis — North Highlands (with Highland Koi Pond & 120 BPM Skyline Equalizer Dancefloor), West Cargo Docks (with West Gantry Pier), East Midtown, and four harbor islands across the Grand Harbor (`Lighthouse Island`, `West Lantern Atoll`, `East Soundbar Isle`, and boat-only `Brass Bell Isle`). Features a strictly diatonic 16-bar 120 BPM Web Audio arrangement across **6 stems** (`Drums`, `Chords`, `Bass`, `Arp`, `Lead`, and `Brass`) with Break lead drop-out, Side C shimmer harmony, and toggleable **Victory Gate** brass-anthem mode; a clock-quantized 2-bar build + 4-bar drop broadcast finale with permanent Encore layers; **6 multi-stage simultaneous relay quests** across **6 enterable building interiors** (with indoor low-pass filtering) forming a hexagon around `00.00 FM SPIRE`; **6 tower-linked Field Tapes** that unlock bonus overdub layers only when their linked tower is powered ON; a **drivable Neon Cruiser car** (headlights, nitro, horn, 4-side safe exit) and **drivable Harbor Launch boat** (searchlight, wakes, foghorn, boat-vs-boat collisions, sailing under all 5 bridges); interactive traffic cars; 8-station subway loop; nearest-neighbor pixel rendering, pre-baked blob shadows, baked storefront sidewalk light spill, sixth-res threshold bloom, vertical tilt-shift depth-of-field, pixel rain splashes, drifting petals, fluttering tapered scarf ribbon, always-on zoomable hexagon radar minimap (`M` / click to zoom), quality/look toggles, and PNG postcard sleeve with replayable drop. Zero external samples, packages, or backend. Linked from `mixtape.html` and excluded from indexing.

## Binder project

Binder is featured in the research index and quantitative work page. Its dedicated page summarizes selected research and benchmark findings, with explicit workload and inference limitations. The source repository remains private; no implementation code, raw data or detailed internal reports are copied into the portfolio. The cover is a conceptual illustration.
