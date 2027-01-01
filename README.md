# Aarya Singh — personal website

Static GitHub Pages site; no build or package installation required.

## Repository layout

| Path | Contents |
| --- | --- |
| `index.html`, `portfolio.html` | Homepage and its legacy URL, including section links |
| `binder.html`, `mappo.html`, `sparse-vision.html`, `quant.html` | Research and quantitative work |
| `writing.html`, `notes-mappo.html`, `blog.html` | Writing index, research note, and blog archive |
| `resume.pdf`, `covissparsevggt.pdf` | Résumé and project paper at their public download URLs |
| `mixtape.html`, `city.html` | Midnight Mixtape and Pirate Radio City entry pages |
| `assets/site/` | Shared stylesheet, homepage scripts, favicon, images, and project covers |
| `assets/mixtape/` | Rhythm game scripts, stylesheet, and local WAV tracks |
| `assets/city/` | City game scripts and stylesheet |
| `city-study/` | Graphics study, screenshots, and archived prototype patch |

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

The homepage ink field responds to pointer movement, and project covers tilt with the pointer. The navigation Motion toggle and hero Freeze button share a setting. Reduced-motion and touch devices retain the static art. The project covers are original illustrations.

## Midnight Mixtape

Open `mixtape.html` from the homepage wordmark period or footer cassette, or type `MIXTAPE` on the homepage. Play four lanes by keyboard or touch across three difficulties. Clear tracks at 70% accuracy to progress. Clear track four on Club or After hours to unlock Side C. Best results are saved by difficulty.

The five original WAV tracks in `assets/mixtape/audio/` use a 2.6-second lead-in. The chart follows the media clock during playback and shows a status message if it falls back to silent play. Preview seeks to the first drop. The lane-colored hit overlay provides feedback at the timing line and reduces its glow for reduced-motion users.

For a local check, preview a track, start a run, try each lane, pause and resume, mute, switch tabs, finish, and save the PNG sleeve. Repeat on a narrow screen and with reduced motion enabled.

## Pirate Radio City

`city.html` runs in the browser. The player restores six relays and starts a broadcast at the 00.00 FM Spire. The 16,600 × 9,700 map includes 14 interiors (including relay-tiered boat/car upgrade shops and a 6/6-relay Spring Boots shop), eight harbor islands, 14 subway stations and six ferry stops, bordered by the `Ironcrag Peaks` mountains to the west, `Mirror Lake` in the northwest, a `North Shore` coastline and the open `Northeast Ocean`.

Game files live in `assets/city/`.

- `city-expansion.js` adds the east districts, the west district expansion (`Saltglass Wharf` and sandy `Driftwood Cove` with `Shell Arcade`), `Mirror Lake` (with `Lake Boathouse`), `Ironcrag Foothills`, `North Shore`, islands, ferry stops and field records.
- `city-map.js` draws the local map and the atlas from the same map data.
- `city-challenges.js` defines the night bus route and the buoy gates.
- `city-bureau.js` adds Dead Air Bureau Act 1: roaming patrol units (`CLERK VALE`, `SIREN-4`) distracted by the horn (`H`), nine taggable `QUIET HOURS` posters raising the live listener readout, the Atlas Clue Board tab, and the `INSPECTOR MUTE` call-and-response Signal Clash finale.
- `city-world.js` defines the map, quests and collision rules.
- `city-art.js` draws the title scene and creates the pixel sprites.
- `city-graphics.js` stores ground tiles, per-district surface biomes and building sprites. The camera sets the tile resolution to limit the size of the cache.
- `city.js` coordinates input, movement, world rendering and quest progression.
- `city-tuner.js` runs the relay tuning, Signal Clash and skirmish encounters.
- `city-save.js` defines the saved state and loads older save formats.
- `city-audio.js` generates the music and sound effects with Web Audio.
- `city.css` sets the layout for desktop and touch controls.

For a graphics check, start the radio. Check the plaza clock, the shop doors and the lights at West Gantry Pier. Drive east from the plaza at 2560 × 1440. Check the road for gaps in High and Eco modes. On a phone, check the joystick and Dash button with the map open. Check that you can board the boat again after you land.

Press M or select the local map to open the atlas. Use the destination list to set a waypoint. Visit a station or ferry stop to travel. Visit Copper Night Market, East Breakwater and Needle Island to find the three records about the relay outages.

The arpeggio quest sends you to Copper Night Market. Stay near the night bus at three stops to record the reference signal. Take the Harbor Run from Central Pier to recover the bass coil, or race SIREN-4 from West Cargo Pier for the Valve Bell. Pass between the buoys in order. Ease off the throttle for tight turns. Press R to restart or Esc to leave. You can replay the courses after the quest.

Play Tape Runner at the green cabinet in Sky Arcade. Use the left and right controls to catch tapes and avoid static. After the final broadcast, collect a jetpack at Springstep Kicks. Hold J or Fly to take off. Release to land and refill the fuel on the ground.

## Binder project

Binder is featured in the research index and quantitative work page. Its dedicated page summarizes selected research and benchmark findings, with explicit workload and inference limitations. The source repository remains private; no implementation code, raw data or detailed internal reports are copied into the portfolio. The cover is a conceptual illustration.
