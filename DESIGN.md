---
name: "Aarya Singh — Daylight Notebook & Midnight Broadcast"
description: "Uncluttered editorial research site paired with a late-night broadcast world, anchored in Bricolage Grotesque, Plus Jakarta Sans, and IBM Plex Mono."
colors:
  terracotta-primary: "#95432d"
  terracotta-deep: "#7c3522"
  terracotta-dark-mode: "#f0ad94"
  warm-paper: "#f8f6f0"
  linen-surface: "#f0ede4"
  linen-soft: "#e8e5da"
  slate-ink: "#242b31"
  slate-muted: "#50585e"
  rule-hairline: "#c9c9bf"
  rule-strong: "#9fa095"
  night-slate-bg: "#1c2023"
  night-slate-surface: "#252a2c"
  night-ink: "#eeebe2"
  night-muted: "#b9bcb8"
  night-line: "#43494a"
  night-line-strong: "#687071"
  broadcast-night: "#17142a"
  broadcast-deck: "#211c33"
  broadcast-control: "#27213d"
  broadcast-line: "#544868"
  broadcast-line-bright: "#7d6f8f"
  broadcast-cream: "#f9f0db"
  broadcast-dim: "#c3b8d1"
  broadcast-pink: "#ff85bc"
  broadcast-pink-soft: "#ffb8d7"
  broadcast-lime: "#d4ee91"
  broadcast-blue: "#91adff"
  broadcast-cyan: "#91e9ed"
  broadcast-peach: "#f5b17c"
  broadcast-gold: "#ffbd59"
  broadcast-title-gold: "#ffda8a"
  broadcast-bronze: "#91735e"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "4.65rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.028em"
  headline:
    fontFamily: "Bricolage Grotesque, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "2.15rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.028em"
  title:
    fontFamily: "Bricolage Grotesque, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.28rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.97rem"
    fontWeight: 400
    lineHeight: 1.66
    letterSpacing: "0em"
  label:
    fontFamily: "IBM Plex Mono, ui-monospace, SFMono-Regular, Consolas, monospace"
    fontSize: "0.69rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.04em"
  city-game:
    fontFamily: "Fredoka, ui-rounded, Hiragino Maru Gothic ProN, Arial Rounded MT Bold, Trebuchet MS, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0em"
rounded:
  xs: "2px"
  cover: "6px"
  control: "8px"
  button: "9px"
  card: "10px"
  panel: "12px"
  deck: "14px"
  dialog: "18px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "24px"
  lg: "40px"
  xl: "60px"
components:
  button-broadcast-primary:
    backgroundColor: "{colors.broadcast-pink}"
    textColor: "{colors.broadcast-night}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "12px 19px"
  button-broadcast-secondary:
    backgroundColor: "{colors.broadcast-control}"
    textColor: "{colors.broadcast-cream}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
  card-record-row:
    backgroundColor: "{colors.broadcast-night}"
    textColor: "{colors.broadcast-cream}"
    rounded: "{rounded.card}"
    padding: "9px 10px"
  chip-city-hud:
    backgroundColor: "{colors.broadcast-deck}"
    textColor: "{colors.broadcast-cream}"
    rounded: "{rounded.pill}"
    padding: "5px 10px"
---

# Design System: Aarya Singh — Daylight Notebook & Midnight Broadcast

## Overview

**Creative North Star: "The Daylight Notebook & Midnight Broadcast"**

This site operates as two intentional, connected worlds built with zero clutter and distinctive sans-serif warmth. By daylight, the research portfolio reads like a crisp technical notebook: warm archival paper (`#f8f6f0`), slate ink (`#242b31`), terracotta punctuation (`#95432d`), and horizontal hairline rules that organize research, essays, and quantitative work without card boxes or decorative noise. Every display headline is set in **Bricolage Grotesque** for subtle editorial quirk and optical tension, paired with **Plus Jakarta Sans** for calm, legible reading and **IBM Plex Mono** strictly for measurements, labels, dates, and tabular data.

After hours — reached through the hidden terracotta period after the name — the palette shifts into a deep plum broadcast studio (`#17142a`) lit by cream ink (`#f9f0db`), cassette pink (`#ff85bc`), signal lime (`#d4ee91`), periwinkle (`#91adff`), and warm peach (`#f5b17c`). **Midnight Mixtape** shares the exact same self-hosted **Bricolage Grotesque + Plus Jakarta Sans + IBM Plex Mono** type system so the two worlds feel authored by the same hand. **Pirate Radio City** inherits the dark-plum broadcast palette and switches typography solely to its bubbly rounded game stack (`ui-rounded`) so the playable HD-2D city feels playful and distinct without losing HUD clarity.

Confirmed visual rejections across all three surfaces: no kicker/eyebrow labels stacked above headings, no nested card boxes inside cards, no hard offset zero-blur shadows, no zero-offset colored glow halos, no one-sided thick accent stripes on rounded boxes, no decorative repeating-gradient stripes or dark radial halos, and no functional or UI text below `11px`.

**Key Characteristics:**
- Warm archival light palette with automatic slate dark mode on daylight pages; rich dark-plum broadcast palette on Mixtape and City.
- Expressive geometric-humanist sans pairing (**Bricolage Grotesque** display + **Plus Jakarta Sans** body + **IBM Plex Mono** data) shared by Daylight and Mixtape; bubbly rounded stack isolated to City.
- Flat-by-default daylight layout structured by hairline rules; clean offset-blurred neutral shadows strictly for floating decks, modals, and HUD panels after hours.
- Self-hosted variable WOFF2 fonts (`assets/fonts/`) with zero external CDN dependencies and `font-display: swap`.
- Strict `11px` functional text floor (`12px` for body-level secondary notes) and full keyboard focus visibility across every control.

## Colors

The palette splits into an understated daylight editorial register and a high-contrast late-night broadcast register; neutrals carry 85%+ of every screen so accents stay rare and meaningful.

### Primary
- **Terracotta Primary** (`#95432d`): Links, the interactive secret period, bar-chart fills, focus rings, and living ink-field strokes in light mode. Shifts to **Terracotta Dark Mode** (`#f0ad94`) under `prefers-color-scheme: dark` to preserve ≥4.5:1 contrast.
- **Terracotta Deep** (`#7c3522`): Hover state for terracotta links on warm paper.
- **Broadcast Pink** (`#ff85bc`): Primary action buttons (`Drop the needle`, tuning prompts), active record border, REC light, and progress meters across Mixtape and City; hover softens to **Broadcast Pink Soft** (`#ffb8d7`).

### Secondary
- **Signal Lime** (`#d4ee91`): Accuracy grades, numeric score readouts, Side B sticker fill, selected garage states, and keyboard focus outlines in dark-plum broadcast surfaces.
- **Periwinkle Blue** (`#91adff`): Lane 3 beat pads/notes and subway map markers inside the broadcast world.
- **Warm Peach** (`#f5b17c`): Lane 4 beat pads/notes, quest tracker borders, and dialogue accent indicators.

### Neutral
- **Warm Paper** (`#f8f6f0`) / **Night Slate BG** (`#1c2023`): Page canvas in light and dark daylight modes.
- **Linen Surface** (`#f0ede4`) / **Night Slate Surface** (`#252a2c`): Code blocks and subtle plate wash (`42%` mix in `.ink-field`).
- **Linen Soft** (`#e8e5da`): Bar-chart track fills.
- **Slate Ink** (`#242b31`) / **Night Ink** (`#eeebe2`): Primary prose and heading ink.
- **Slate Muted** (`#50585e`) / **Night Muted** (`#b9bcb8`): Metadata, captions, dates, and secondary paragraphs.
- **Rule Hairline** (`#c9c9bf`) & **Rule Strong** (`#9fa095`): Horizontal dividers, table borders, and image frames.
- **Broadcast Night** (`#17142a`), **Broadcast Deck** (`#211c33`), **Broadcast Control** (`#27213d`): Layered dark-plum planes separating canvas, cassette deck, and interactive controls.
- **Broadcast Line** (`#544868`) & **Broadcast Line Bright** (`#7d6f8f`): Full subtle borders on dark-plum surfaces.
- **Broadcast Cream** (`#f9f0db`) & **Broadcast Dim** (`#c3b8d1`): Primary and secondary text on dark-plum surfaces.

### Named Rules
**The Rare Accent Rule.** Terracotta on daylight pages and pink/lime on broadcast pages punctuate links, scores, primary actions, and active states — never large background washes.
**The Honest Dark-Mode Rule.** Daylight pages respect `prefers-color-scheme: dark` with warm slate tokens rather than inverting colors; Mixtape and City explicitly lock `color-scheme: dark`.

## Typography

**Display Font:** Bricolage Grotesque (self-hosted variable WOFF2 `400–700`, fallback `Plus Jakarta Sans, system-ui, sans-serif`)
**Body Font:** Plus Jakarta Sans (self-hosted variable WOFF2 `400–700` normal & italic, fallback `system-ui, -apple-system, sans-serif`) — explicitly chosen by the user for crisp, uncluttered readability alongside Bricolage Grotesque.
**Label/Mono Font:** IBM Plex Mono (self-hosted `400/500/600` WOFF2, fallback `ui-monospace, SFMono-Regular, Consolas, monospace`)
**Game Exception (City Only):** `Fredoka` (self-hosted variable WOFF2 `400–700`, fallback `ui-rounded, "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif`)

**Character:** Bricolage Grotesque lends slightly quirky, contemporary warmth to titles and display numbers without decorative noise, while Plus Jakarta Sans keeps dense research summaries and Mixtape instructions crisp at every size.

### Hierarchy
- **Display** (`600`, `clamp(2.85rem, 6vw, 4.65rem)` daylight / `clamp(2.9rem, 10vw, 5.2rem)` Mixtape, `line-height: 0.94–1.08`, `letter-spacing: -0.028em` to `-0.03em`): Page hero titles (`h1`).
- **Headline** (`600`, `clamp(1.65rem, 3vw, 2.15rem)` daylight / `1.75rem` Mixtape, `line-height: 1.08–1.15`, `letter-spacing: -0.022em` to `-0.028em`): Section headings and modal titles (`h2`).
- **Title** (`600`, `1.06rem–1.28rem`, `line-height: 1.3–1.38`, `letter-spacing: -0.015em`): Research project titles, record titles, and hero bio line (`500`).
- **Body** (`400`, `15px–15.5px` / `1.02rem` long-form articles, `line-height: 1.66–1.72`, measure `65–75ch` / `max-width: 39–43rem`): Descriptions, research summaries, and essays.
- **Label** (`400–600`, `11px–12px`, `line-height: 1.4`, `letter-spacing: 0.02–0.06em`): Dates, metrics, nav links, keycaps, HUD chips, and footnotes with `font-variant-numeric: tabular-nums`.

### Named Rules
**The 11px Floor Rule.** Every interactive label, chip, keycap, footer line, and secondary caption renders at `≥11px`; body-level notes and help lists render at `≥12px`.
**The No-Kicker Rule.** Headings carry their own weight. Contextual tags (`After hours / record shop`, `00.00 FM / Field recording`, `Recording complete`) sit *below* the heading as supporting text, never stacked above it.
**The Tracking Ceiling Rule.** Negative display letter-spacing stops at `-0.03em` (never tighter than `-0.04em`), and headings use `text-wrap: balance`.

## Layout

Daylight pages center on a single **`960px`** container (`width: min(960px, calc(100% - 64px))`, dropping to `calc(100% - 36px)` under `650px`). Long-form articles and the archived blog narrow to **`700px`** for comfortable reading measure. The hero pairs a flexible editorial copy column with a **`240–292px`** cursor-reactive plate (`.ink-field`), collapsing to a single stack at `740px`. Research entries and timeline items share a consistent **`150px` metadata rail + `1fr` body** separated by horizontal hairline rules (`1px solid #c9c9bf`), stacking cleanly below `650px`.

Midnight Mixtape centers inside a **`680px`** column (`calc(100% - 32px)` / `calc(100% - 20px)` under `460px`), framing the cassette shell and active view seamlessly inside one `.deck` container. Pirate Radio City occupies the full `100vw × 100dvh` canvas with floating perimeter HUD clusters (`topbar`, `quest-chip`, `minimap-wrap`, `deck-bar`) and adaptive thumb zones under `680px`.

## Elevation & Depth

Daylight pages follow a **flat-by-default** doctrine: sections, tables, code blocks, and rows separate exclusively through hairline rules and subtle `#f0ede4` tonal shifts — zero ambient shadows at rest. Only interactive project-sleeve covers lift gently on hover (`box-shadow: 0 10px 24px rgba(36, 43, 49, 0.14)`).

Broadcast surfaces (Mixtape & City) use **soft neutral offset shadows** solely to float hardware chrome, dialogs, and HUD overlays above the dark-plum background or pixel world. Every shadow carries vertical offset, soft blur, and neutral dark alpha — never zero-offset colored glows and never hard zero-blur block offsets.

### Shadow Vocabulary
- **Cover Hover Lift** (`box-shadow: 0 10px 24px rgba(36, 43, 49, 0.14)`): Hover/active elevation for daylight project covers.
- **Deck Float** (`box-shadow: 0 18px 40px rgba(7, 5, 16, 0.5)`): Mixtape `.deck` shell.
- **Overlay Modal** (`box-shadow: 0 14px 30px rgba(0, 0, 0, 0.5)` / `0 12px 28px rgba(11, 9, 25, 0.55)`): City dialogs, tuner card, and postcard sleeve.
- **HUD Float** (`box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35)` to `0 14px 36px rgba(0, 0, 0, 0.62)`): City chips, dialogue box, help popover, and Walkman bar.

### Named Rules
**The Flat-By-Default Rule.** Daylight surfaces rest without drop shadows; structure comes from horizontal rules and spacing rhythm.
**The No-Glow Rule.** Colored zero-offset `box-shadow` and `text-shadow` halos are prohibited on both light and dark pages. Active state reads through border color, surface tint, and high-contrast ink.

## Shapes

Daylight editorial elements stay crisp and architectural: straight `1px` rules, sharp-cornered plates, `2px` bar tracks, `6px` corners on project-sleeve covers, and circular portrait cropping (`50%`). Broadcast hardware and City chrome soften into tactile, approachable forms: `8px` inputs and selects, `10px` inner cards/canvases, `14px` deck and popover containers, `18px` modals/dialogs, and `999px` pills reserved exclusively for small chips, badges, meters, and City action buttons.

Borders remain uniform `1px–1.5px` all the way around rounded elements. One-sided thick accent stripes (`border-left`, `border-top: 3px`, inset stripe shadows) are never paired with rounded corners.

## Components

### Buttons
- **Character:** Crisp and tactile without arcade bloat.
- **Primary (Broadcast):** Solid `#ff85bc` fill, `#17142a` ink, `Bricolage Grotesque` `600`, `8–9px` radius (`999px` inside City), `12px 19px` padding. Hover shifts to `#ffb8d7`; `:active` nudges `translateY(1px)`.
- **Secondary / Ghost:** `#27213d` surface, `1px solid #7d6f8f` border, `#f9f0db` ink, `9px` radius (`999px` inside City). Hover shifts border to `#ff85bc` and lifts fill subtly.
- **Daylight Text Controls:** Hairline-underlined links (`text-underline-offset: 0.22em`, thickening `1px → 2px` on hover) and minimal `11px` mono action links (`Freeze`, `Motion on`).

### Cards / Containers
- **Daylight:** No outer card boxes around research items — entries separate via `1px` bottom rules with generous `1.55rem` vertical padding.
- **Mixtape Deck:** One bordered `.deck` container (`14px` radius); internal views (`#intro`, `#play`, `#result`) sit seamlessly inside via a single top hairline rather than nested card borders.
- **City Dialogs & Popovers:** Single-layer `#1a162a` / `rgba(18, 15, 36, 0.96)` containers (`14–18px` radius) with uniform `1–1.5px` borders and neutral soft drop shadows.

### Chips & Keycaps
- **City HUD Chips:** Pill-shaped (`999px`), `11px` rounded-sans/mono, `5px 10px` padding, `tabular-nums`, uniform `1px` border.
- **Keycaps (`kbd`):** `6px` radius, uniform `1px` border, `0 2px 3px rgba(0, 0, 0, 0.3)` soft neutral lift (no thick bottom border on rounded corners).

### Inputs & Selects
- Uniform `1px solid #7d6f8f` stroke, `8px` radius, `#27213d` fill, `12px` mono text, `2px` `#d4ee91` focus-visible outline (`offset: 3px`).

### Navigation
- Daylight header bar keeps single-line horizontal links (`0.87rem` Plus Jakarta Sans) above a `1px` bottom rule, with `Bricolage Grotesque` `600` brand wordmark on the left. Broadcast pages link back cleanly via a minimal hairline masthead (`Mixtape`) or compact `←` + district pill (`City`).

### Signature Components
- **Interactive Editorial Plate (`.ink-field`):** Cursor-reactive line-wave canvas paired with static SVG fallback, framed by a `1px` ink top rule and `11px` mono caption + `Freeze` toggle.
- **Cassette Deck & Vinyl Record Rows:** Flat paper cassette label (`0px` top corners, `2px` pink baseline) above twin rotating reels and solid magnetic tape ribbon; record rows display concentric vinyl-groove icons built from crisp inset box-shadow rings (no striped gradients).
- **Walkman Stem Deck (City):** Floating bottom pill bar with `6` tower stem toggles and linked micro-cassette overdub strips (`≥11px` labels throughout).

## Do's and Don'ts

### Do:
- **Do** use **Bricolage Grotesque** for display/headings, **Plus Jakarta Sans** for body copy, and **IBM Plex Mono** for dates, metrics, keycaps, and tabular numbers on Daylight and Mixtape pages.
- **Do** reserve `ui-rounded` exclusively for **Pirate Radio City**'s playable HUD and dialogue UI.
- **Do** keep all functional UI text at `≥11px` and all body-level notes/help items at `≥12px`.
- **Do** place contextual descriptors (`After hours / record shop`, `00.00 FM / Field recording`) below headings rather than above them.
- **Do** separate daylight sections with `1px` horizontal rules and keep elevation flat except on hover.
- **Do** theme browser defaults (`::selection`, `caret-color`, `:focus-visible`, `text-underline-offset`, `tabular-nums`) from the active palette.

### Don't:
- **Don't** stack kickers/eyebrows above `<h1>`–`<h3>` headings anywhere on the site.
- **Don't** nest bordered card containers inside other bordered cards (e.g., `.panel` inside `.deck`).
- **Don't** apply zero-offset colored glows (`box-shadow: 0 0 8px ...`, colored blurred `text-shadow`) or hard zero-blur offset shadows (`5px 6px 0`).
- **Don't** pair thick one-sided accent borders or inset stripes with rounded card corners (`.quest-chip`, `.dialogue`, `.challenge-hud`, `kbd`, `.tape-label`).
- **Don't** use decorative `repeating-linear-gradient` / `repeating-radial-gradient` stripes or radial-gradient halos on dark backgrounds.
- **Don't** pair hairline `1px` borders with huge `60px` diffuse drop shadows repeated across modal/card sets.
