/* Pirate Radio City — expanded 9200×6200 HD-2D / Octopath-inspired nocturnal region.
 * Features elevated northern terrace with stone cliffs & stairs, Bamboo Shrine,
 * Observatory Deck, Railyard, Amphitheater, 8-station Subway Loop, 6 Field Tapes,
 * Grand Neon Canal with Lighthouse Island, and 3-stage pre/ready/post-finale NPC dialogue.
 */
"use strict";

(() => {
  const WORLD = { w: 5600, h: 4000 };
  const SPAWN = { x: 2800, y: 1990 };

  // Elevated Northern Terrace cliff wall (with 3 grand stone staircases)
  const RIDGE_Y = 760;
  const RIDGE_H = 44; // vertical 2.5D stone retaining wall height
  const STAIRS = [
    { x: 1020, y: RIDGE_Y - 12, w: 120, h: RIDGE_H + 24 },
    { x: 2720, y: RIDGE_Y - 12, w: 160, h: RIDGE_H + 24 },
    { x: 4460, y: RIDGE_Y - 12, w: 120, h: RIDGE_H + 24 },
  ];

  // Southern Grand Neon Canal & Lighthouse Island
  const CANAL_Y = 3180;
  const BRIDGES = [
    { x: 1030, y: 3150, w: 128, h: 830, name: "Harbor Bridge" },
    { x: 2736, y: 3150, w: 128, h: 460, name: "Meridian Arch" },
    { x: 4442, y: 3150, w: 128, h: 830, name: "East Rim Bridge" },
  ];
  const PIER = { x: 2150, y: 3155, w: 230, h: 310 };
  // Coastal Lighthouse Island connected to Meridian Arch Bridge
  const ISLAND = { x: 2560, y: 3560, w: 480, h: 320 };
  const LIGHTHOUSE = { x: 2800, y: 3730, r: 28 };

  const DISTRICTS = [
    { id: "hub", name: "00.00 FM Plaza", color: "#f9f0db", x: 2800, y: 1860, r: 420 },
    { id: "park", name: "Echo Park", color: "#8ee6a8", x: 3680, y: 1860, r: 390 },
    { id: "bodega", name: "Bodega & Lanterns", color: "#ffbd80", x: 1920, y: 1860, r: 360 },
    { id: "shrine", name: "Bamboo Overlook", color: "#f7a8c4", x: 820, y: 420, r: 460 },
    { id: "obs", name: "Starlight Observatory", color: "#9fd6ff", x: 4780, y: 420, r: 460 },
    { id: "yard", name: "Westside Railyard", color: "#e8c47c", x: 540, y: 2000, r: 420 },
    { id: "amp", name: "Rim Amphitheater", color: "#c2a8ff", x: 5060, y: 2000, r: 420 },
    { id: "island", name: "Lighthouse Island", color: "#ffe5a3", x: 2800, y: 3720, r: 360 },
    { id: "canal", name: "Grand Neon Canal", color: "#79d8f0", x: 2800, y: 3340, r: 620 },
    {
      id: "drums", stem: "drums", index: 0, label: "DRUMS", name: "Subway Grate",
      boothName: "RELAY 01 · SUBWAY", color: "#d4ee91",
      x: 1080, y: 1260, r: 580, booth: { x: 1080, y: 1260, r: 60 },
      fadeRadius: 860, cue: "Kick, clap & late-train breakbeat.",
    },
    {
      id: "chords", stem: "chords", index: 1, label: "CHORDS", name: "24h Laundromat",
      boothName: "RELAY 02 · WASH & SPIN", color: "#ff85bc",
      x: 1120, y: 2560, r: 580, booth: { x: 1120, y: 2560, r: 60 },
      fadeRadius: 860, cue: "Warm detuned Rhodes drifting past the glass.",
    },
    {
      id: "bass", stem: "bass", index: 2, label: "BASS", name: "Overpass Diner",
      boothName: "RELAY 03 · OVERPASS", color: "#f5b17c",
      x: 4460, y: 2560, r: 600, booth: { x: 4460, y: 2560, r: 60 },
      fadeRadius: 880, cue: "Sub-bass rolling underneath passing headlights.",
    },
    {
      id: "arp", stem: "arp", index: 3, label: "ARP", name: "Sky Arcade",
      boothName: "RELAY 04 · SKY ARCADE", color: "#91e9ed",
      x: 4520, y: 1260, r: 580, booth: { x: 4520, y: 1260, r: 60 },
      fadeRadius: 860, cue: "Shimmering hyperpop arps inside the glasshouse.",
    },
    {
      id: "lead", stem: "lead", index: 4, label: "LEAD", name: "Clocktower Vinyl",
      boothName: "RELAY 05 · CLOCKTOWER", color: "#91adff",
      x: 2800, y: 450, r: 560, booth: { x: 2800, y: 455, r: 60 },
      fadeRadius: 840, cue: "The pirate station's main synth hook.",
    },
  ];

  const STEM_DISTRICTS = DISTRICTS.filter((d) => d.stem);

  // Road grid across the expanded city valley & north terrace
  const ROADS = [
    // Horizontal
    { x: 0, y: 540, w: 5600, h: 92, orient: "h", name: "RIDGE PROMENADE" },
    { x: 0, y: 980, w: 5600, h: 108, orient: "h", name: "NORTH CROSSTOWN" },
    { x: 0, y: 1580, w: 5600, h: 120, orient: "h", name: "CENTRAL AVE" },
    { x: 0, y: 2220, w: 5600, h: 102, orient: "h", name: "MARKET ST" },
    { x: 0, y: 2880, w: 5600, h: 126, orient: "h", name: "OVERPASS HWY" },
    // Vertical
    { x: 2736, y: 0, w: 128, h: 3180, orient: "v", name: "MERIDIAN BLVD" },
    { x: 1030, y: 0, w: 128, h: 3180, orient: "v", name: "HARBOR AVE" },
    { x: 4442, y: 0, w: 128, h: 3180, orient: "v", name: "RIM DR" },
    { x: 1710, y: 804, w: 96, h: 2376, orient: "v", name: "BODEGA WAY" },
    { x: 3794, y: 804, w: 96, h: 2376, orient: "v", name: "PARKVIEW DR" },
    { x: 240, y: 804, w: 92, h: 2376, orient: "v", name: "WEST LOOP" },
    { x: 5268, y: 804, w: 92, h: 2376, orient: "v", name: "EAST LOOP" },
  ];

  const CROSSWALKS = [
    { x: 2736, y: 1558, w: 128, h: 22, orient: "h" },
    { x: 2736, y: 1700, w: 128, h: 22, orient: "h" },
    { x: 2714, y: 1580, w: 22, h: 120, orient: "v" },
    { x: 2864, y: 1580, w: 22, h: 120, orient: "v" },
    { x: 2736, y: 2198, w: 128, h: 22, orient: "h" },
    { x: 2736, y: 2322, w: 128, h: 22, orient: "h" },
    { x: 2736, y: 958, w: 128, h: 22, orient: "h" },
    { x: 2736, y: 2858, w: 128, h: 22, orient: "h" },
    { x: 1030, y: 1558, w: 128, h: 22, orient: "h" },
    { x: 1030, y: 1700, w: 128, h: 22, orient: "h" },
    { x: 1030, y: 2858, w: 128, h: 22, orient: "h" },
    { x: 4442, y: 1558, w: 128, h: 22, orient: "h" },
    { x: 4442, y: 1700, w: 128, h: 22, orient: "h" },
    { x: 4442, y: 2858, w: 128, h: 22, orient: "h" },
    { x: 1710, y: 1700, w: 96, h: 22, orient: "h" },
    { x: 3794, y: 1700, w: 96, h: 22, orient: "h" },
  ];

  // Distinct ground terraces, plazas, parks, boardwalks & yards
  const PLAZAS = [
    { x: 2480, y: 1720, w: 640, h: 460, color: "#1d1935", border: "#4d4172", style: "plaza" },    // Central Hub
    { x: 760, y: 1120, w: 660, h: 380, color: "#181d2b", border: "#445c3a", style: "tile" },      // Subway concourse
    { x: 780, y: 2350, w: 680, h: 440, color: "#21162f", border: "#6b385a", style: "brick" },     // Laundromat & Lanterns
    { x: 4120, y: 2350, w: 680, h: 440, color: "#231a29", border: "#6e4e3d", style: "tile" },     // Overpass Diner
    { x: 4180, y: 1120, w: 660, h: 380, color: "#142132", border: "#326475", style: "tile" },     // Sky Arcade
    { x: 2430, y: 190, w: 740, h: 340, color: "#191b38", border: "#48548a", style: "brick" },     // Clocktower Courtyard
    { x: 520, y: 190, w: 600, h: 330, color: "#1a2826", border: "#5c4a5f", style: "park" },       // Bamboo Overlook Shrine
    { x: 4480, y: 190, w: 600, h: 330, color: "#151d36", border: "#3e5e88", style: "plaza" },     // Starlight Observatory
    { x: 3380, y: 1730, w: 390, h: 440, color: "#172d2a", border: "#336355", style: "park" },     // Echo Park
    { x: 1830, y: 1730, w: 360, h: 440, color: "#221a2d", border: "#5e4347", style: "brick" },    // Bodega Strip
    { x: 350, y: 1740, w: 460, h: 440, color: "#1e1b29", border: "#52463a", style: "tile" },      // Westside Railyard
    { x: 4780, y: 1740, w: 460, h: 440, color: "#1c1833", border: "#584478", style: "plaza" },    // Rim Amphitheater
    { x: 332, y: 3020, w: 4936, h: 160, color: "#1a1730", border: "#40385c", style: "promenade" },// Grand Boardwalk
    { x: ISLAND.x, y: ISLAND.y, w: ISLAND.w, h: ISLAND.h, color: "#1c2432", border: "#6b5d54", style: "park" },
  ];

  const PARK_COURT = { x: 3415, y: 1955, w: 155, h: 175 };
  const FOUNTAIN = { x: 3660, y: 1850, r: 44 };
  const SHRINE_ARCHES = [
    { x: 820, y: 500 }, { x: 820, y: 420 }, { x: 820, y: 340 },
  ];
  const AMPHITHEATER = { x: 5010, y: 1960 };
  const OBSERVATORY_SCOPE = { x: 4780, y: 340 };

  // 5-station interconnected Subway Loop!
  const SUBWAY_PORTALS = [
    { id: "sub-nw", name: "Subway Grate", x: 910, y: 1445, r: 30, color: "#d4ee91", to: "sub-n" },
    { id: "sub-n", name: "Clocktower Terrace", x: 2530, y: 490, r: 30, color: "#91adff", to: "sub-ne" },
    { id: "sub-ne", name: "Arcade Line", x: 4760, y: 1445, r: 30, color: "#91e9ed", to: "sub-se" },
    { id: "sub-se", name: "Overpass Station", x: 4240, y: 2710, r: 30, color: "#f5b17c", to: "sub-sw" },
    { id: "sub-sw", name: "Laundromat Line", x: 1365, y: 2710, r: 30, color: "#ff85bc", to: "sub-nw" },
  ];

  // Two underground subway grates with streaking trains!
  const TRAIN_TRACKS = [
    { y: 1260, x0: 760, x1: 1420 },
    { y: 2944, x0: 320, x1: 5260 },
  ];

  // Buildings with tall Pokémon/Octopath 2.5D oblique facades (`hgt: 44–84`!) & rich architectural styles
  const BUILDINGS = [
    // --- Northern Ridge Terrace ---
    { x: 120, y: 180, w: 280, h: 240, roof: "#231d3b", wall: "#1b1430", accent: "#f7a8c4", hgt: 56, kind: "apartment" },
    { x: 1280, y: 180, w: 290, h: 250, roof: "#251f40", wall: "#1d1633", accent: "#91adff", hgt: 62, kind: "tower", sign: "TERRACE" },
    { x: 1710, y: 170, w: 280, h: 230, roof: "#211d3a", wall: "#18142e", accent: "#d4ee91", hgt: 58, kind: "apartment" },
    { x: 2130, y: 200, w: 240, h: 210, roof: "#1e203d", wall: "#161830", accent: "#91adff", hgt: 56, kind: "vinyl", sign: "VINYL" },
    { x: 3240, y: 200, w: 240, h: 210, roof: "#211f3f", wall: "#181633", accent: "#91e9ed", hgt: 56, kind: "tower" },
    { x: 3630, y: 170, w: 290, h: 240, roof: "#241e3c", wall: "#1b1530", accent: "#9fd6ff", hgt: 64, kind: "apartment" },
    { x: 4040, y: 180, w: 300, h: 240, roof: "#201e3a", wall: "#17152e", accent: "#91e9ed", hgt: 60, kind: "tower", sign: "ASTRO" },
    { x: 5180, y: 180, w: 300, h: 240, roof: "#221d3b", wall: "#191430", accent: "#9fd6ff", hgt: 54, kind: "apartment" },
    // Flanking secret north alley buildings (gap x=2725..2875 -> Side C cassette at 2800, 96!)
    { x: 2480, y: 42, w: 245, h: 98, roof: "#272245", wall: "#1d1736", accent: "#91adff", hgt: 48, kind: "apartment" },
    { x: 2875, y: 42, w: 245, h: 98, roof: "#272245", wall: "#1d1736", accent: "#ff85bc", hgt: 48, kind: "apartment" },

    // --- NW Subway Grate District ---
    { x: 380, y: 1120, w: 260, h: 210, roof: "#211b38", wall: "#19132d", accent: "#d4ee91", hgt: 54, kind: "apartment" },
    { x: 775, y: 1120, w: 195, h: 115, roof: "#1b2b27", wall: "#12201d", accent: "#d4ee91", hgt: 40, kind: "subway", sign: "METRO" },
    { x: 1245, y: 1120, w: 185, h: 118, roof: "#241e3b", wall: "#1b1530", accent: "#d4ee91", hgt: 48, kind: "bodega", sign: "24H" },
    { x: 1265, y: 1380, w: 165, h: 115, roof: "#221c39", wall: "#18132c", accent: "#f5b17c", hgt: 44, kind: "ramen", sign: "SOBA" },
    { x: 1875, y: 1135, w: 300, h: 230, roof: "#231e3d", wall: "#1b1531", accent: "#ff85bc", hgt: 132, kind: "skyscraper", sign: "HORIZON" },
    { x: 2245, y: 1135, w: 300, h: 230, roof: "#201c39", wall: "#18142e", accent: "#91adff", hgt: 62, kind: "apartment" },
    { x: 1875, y: 1410, w: 290, h: 120, roof: "#251c3c", wall: "#1b132f", accent: "#f5b17c", hgt: 46, kind: "bodega", sign: "CAFE" },
    { x: 2245, y: 1410, w: 290, h: 120, roof: "#211c3a", wall: "#18132e", accent: "#d4ee91", hgt: 46, kind: "ramen", sign: "RAMEN" },

    // --- NE Sky Arcade District ---
    { x: 3045, y: 1135, w: 300, h: 230, roof: "#1c243a", wall: "#13192b", accent: "#91e9ed", hgt: 136, kind: "skyscraper", sign: "STRATA" },
    { x: 3415, y: 1135, w: 300, h: 230, roof: "#231d3c", wall: "#1a142f", accent: "#ff85bc", hgt: 62, kind: "apartment" },
    { x: 3045, y: 1410, w: 290, h: 120, roof: "#241d3a", wall: "#1a142d", accent: "#f5b17c", hgt: 46, kind: "bodega", sign: "TEA" },
    { x: 3415, y: 1410, w: 290, h: 120, roof: "#1a2638", wall: "#111a29", accent: "#91e9ed", hgt: 48, kind: "arcade", sign: "SYNTH" },
    { x: 4185, y: 1120, w: 245, h: 118, roof: "#19263a", wall: "#111b2b", accent: "#91e9ed", hgt: 48, kind: "arcade", sign: "ARCADE" },
    { x: 4630, y: 1120, w: 205, h: 118, roof: "#231d3b", wall: "#1a142f", accent: "#c2a8ff", hgt: 52, kind: "ramen", sign: "BOBA" },
    { x: 4930, y: 1120, w: 250, h: 230, roof: "#1f1b38", wall: "#16122c", accent: "#91e9ed", hgt: 124, kind: "skyscraper" },
    { x: 4195, y: 1380, w: 185, h: 115, roof: "#1c243a", wall: "#12182b", accent: "#91e9ed", hgt: 44, kind: "bodega", sign: "GAMES" },

    // --- Mid-West: Railyard Containers & Bodega Strip ---
    { x: 410, y: 1790, w: 120, h: 52, roof: "#3b2330", wall: "#291620", accent: "#ff85bc", hgt: 32, kind: "container" },
    { x: 560, y: 1790, w: 130, h: 52, roof: "#1e343a", wall: "#132328", accent: "#91e9ed", hgt: 32, kind: "container" },
    { x: 410, y: 1990, w: 140, h: 52, roof: "#382f22", wall: "#261f16", accent: "#e8c47c", hgt: 32, kind: "container" },
    { x: 1210, y: 1745, w: 220, h: 185, roof: "#241d3b", wall: "#1a142d", accent: "#ff85bc", hgt: 60, kind: "apartment" },
    { x: 1465, y: 1745, w: 205, h: 185, roof: "#271d36", wall: "#1c1329", accent: "#ffbd80", hgt: 56, kind: "ramen", sign: "NOODLES" },
    { x: 1210, y: 1995, w: 460, h: 170, roof: "#211a36", wall: "#171128", accent: "#d4ee91", hgt: 112, kind: "skyscraper" },
    { x: 1845, y: 1745, w: 165, h: 105, roof: "#2b1c34", wall: "#1f1227", accent: "#ffbd80", hgt: 46, kind: "bodega", sign: "BODEGA" },
    { x: 2030, y: 1745, w: 145, h: 105, roof: "#231c38", wall: "#19132b", accent: "#ff85bc", hgt: 50, kind: "ramen", sign: "IZAKAYA" },
    { x: 1855, y: 2055, w: 145, h: 98, roof: "#251c36", wall: "#1b132a", accent: "#f5b17c", hgt: 42, kind: "apartment" },

    // --- Mid-East: Echo Park Neighbors & Amphitheater ---
    { x: 3930, y: 1745, w: 220, h: 185, roof: "#231d3a", wall: "#19132d", accent: "#8ee6a8", hgt: 58, kind: "apartment" },
    { x: 4185, y: 1745, w: 220, h: 185, roof: "#221f3d", wall: "#181530", accent: "#91e9ed", hgt: 126, kind: "skyscraper" },
    { x: 3930, y: 1995, w: 475, h: 170, roof: "#1f1c36", wall: "#161329", accent: "#c2a8ff", hgt: 52, kind: "apartment" },

    // --- SW: 24h Laundromat & Lantern Alley ---
    { x: 390, y: 2360, w: 260, h: 200, roof: "#231a37", wall: "#191229", accent: "#ff85bc", hgt: 54, kind: "apartment" },
    { x: 800, y: 2360, w: 228, h: 120, roof: "#2c1c40", wall: "#201230", accent: "#ff85bc", hgt: 48, kind: "laundromat", sign: "WASH" },
    { x: 1260, y: 2360, w: 190, h: 120, roof: "#291b36", wall: "#1d1228", accent: "#ffbd80", hgt: 46, kind: "ramen", sign: "LANTERN" },
    { x: 805, y: 2690, w: 220, h: 95, roof: "#231a37", wall: "#191229", accent: "#91adff", hgt: 42, kind: "apartment" },
    { x: 1860, y: 2360, w: 340, h: 195, roof: "#211b36", wall: "#17122a", accent: "#d4ee91", hgt: 138, kind: "skyscraper", sign: "METRO PLAZA" },
    { x: 2265, y: 2360, w: 340, h: 195, roof: "#251c39", wall: "#1b132c", accent: "#ff85bc", hgt: 56, kind: "apartment" },
    { x: 1860, y: 2610, w: 340, h: 165, roof: "#221c38", wall: "#18132c", accent: "#91adff", hgt: 50, kind: "apartment" },
    { x: 2265, y: 2610, w: 340, h: 165, roof: "#211d3a", wall: "#17142e", accent: "#91e9ed", hgt: 48, kind: "bodega", sign: "TAPES" },

    // --- SE: Overpass Diner & Garage ---
    { x: 2995, y: 2360, w: 340, h: 195, roof: "#241c38", wall: "#1a132c", accent: "#f5b17c", hgt: 142, kind: "skyscraper", sign: "CENTRAL HQ" },
    { x: 3400, y: 2360, w: 340, h: 195, roof: "#201b36", wall: "#161229", accent: "#91e9ed", hgt: 56, kind: "apartment" },
    { x: 2995, y: 2610, w: 340, h: 165, roof: "#221d38", wall: "#18142b", accent: "#f5b17c", hgt: 50, kind: "bodega", sign: "RECORDS" },
    { x: 3400, y: 2610, w: 340, h: 165, roof: "#251c38", wall: "#1b132b", accent: "#8ee6a8", hgt: 48, kind: "apartment" },
    { x: 4135, y: 2360, w: 235, h: 120, roof: "#2f1f34", wall: "#211425", accent: "#f5b17c", hgt: 48, kind: "diner", sign: "DINER" },
    { x: 4585, y: 2360, w: 210, h: 120, roof: "#251d37", wall: "#1b1429", accent: "#f5b17c", hgt: 50, kind: "apartment" },
    { x: 4935, y: 2360, w: 255, h: 210, roof: "#221c38", wall: "#18132b", accent: "#c2a8ff", hgt: 122, kind: "skyscraper" },
    { x: 4585, y: 2675, w: 205, h: 105, roof: "#231c36", wall: "#191329", accent: "#91adff", hgt: 44, kind: "apartment" },

    // --- Outer Skyline Walls ---
    { x: 40, y: 1120, w: 155, h: 380, roof: "#1b162f", wall: "#130f23", accent: "#d4ee91", hgt: 64, kind: "apartment" },
    { x: 40, y: 1740, w: 155, h: 420, roof: "#1c1630", wall: "#140f24", accent: "#e8c47c", hgt: 60, kind: "tower" },
    { x: 40, y: 2360, w: 155, h: 420, roof: "#1b162f", wall: "#130f23", accent: "#ff85bc", hgt: 64, kind: "apartment" },
    { x: 5405, y: 1120, w: 155, h: 380, roof: "#1b162f", wall: "#130f23", accent: "#91e9ed", hgt: 64, kind: "apartment" },
    { x: 5405, y: 1740, w: 155, h: 420, roof: "#1c1630", wall: "#140f24", accent: "#c2a8ff", hgt: 120, kind: "skyscraper" },
    { x: 5405, y: 2360, w: 155, h: 420, roof: "#1b162f", wall: "#130f23", accent: "#f5b17c", hgt: 64, kind: "apartment" },
  ];

  // Tall center broadcast spire
  const TOWER = { x: 2800, y: 1860, r: 46, interactR: 110 };

  // Secret Side C cassette behind north Clocktower ridge
  const SECRET_CASSETTE = { x: 2800, y: 92, r: 24, hint: "Behind the Clocktower courtyard" };

  // 5 Signature Field Tapes — one linked to each key relay tower!
  // Each tape adds a bonus overdub layer ONLY once its linked tower is powered ON.
  const FIELD_TAPES = [
    { id: "t_drums", stem: "drums", x: 640, y: 2085, color: "#d4ee91", label: "Rail Coupler Perc", note: "Adds swung shaker & rimshot layer to DRUMS." },
    { id: "t_chords", stem: "chords", x: 820, y: 250, color: "#ff85bc", label: "Sakura Rhodes Bell", note: "Adds sparkling upper-octave bell layer to CHORDS." },
    { id: "t_bass", stem: "bass", x: 2965, y: 3775, color: "#f5b17c", label: "Foghorn Sub Drone", note: "Adds warm low brass swell layer to BASS." },
    { id: "t_arp", stem: "arp", x: 5010, y: 1860, color: "#91e9ed", label: "Echo Harp Counter", note: "Adds amphitheater octave echoes to ARP." },
    { id: "t_lead", stem: "lead", x: 3495, y: 2045, color: "#91adff", label: "Park Flute Harm", note: "Adds soft counter-harmony hovering over LEAD." },
  ];

  // Drivable vehicles waiting for the player!
  const PLAYER_CAR_START = { x: 3675, y: 1564, angle: 0 };
  const PLAYER_BOAT_START = { x: 2425, y: 3255, angle: 0 };

  // Cute interactive bodega cat with Voice Card & rotating reactions!
  const CAT = {
    x: 2082, y: 1965, name: "SCOOBERT",
    voice: {
      goal: "Nap on the warmest amp vent and swat sparks in Lantern Alley.",
      quirks: "Cat noises plus short *italicized actions* keyed to 120 BPM D major.",
      worldview: "Owns the alley; tolerates headphones, despises clipboards.",
    },
    line: "Mrrp… *purrs steadily in 120 BPM D major*",
    lines: [
      "Mrrp… *purrs steadily in 120 BPM D major*",
      "*slow-blinks at your headphones and parks squarely on the warm cassette deck*",
      "Mrow? *sniffs a stray Quiet Hours ticket, then pushes it into a puddle*",
    ],
    readyLine: "Mrrp! *ears snap toward the Spire—even the alley whiskers hear all six relays*",
    readyLines: [
      "Mrrp! *ears snap toward the Spire—even the alley whiskers hear all six relays*",
      "*paces a neat figure-eight around your boots toward 00.00 FM Plaza*",
    ],
    finaleLine: "Purrrr!! *bats a floating neon spark; the whole alley hums tonight*",
    finaleLines: [
      "Purrrr!! *bats a floating neon spark; the whole alley hums tonight*",
      "*loafs proudly across the bodega awning, tail keeping perfect 4/4 time*",
    ],
  };

  // Streetlamps casting physical posts & warm additive glow pools
  const LAMPS = [
    { x: 2530, y: 1755, c: "#f9e3b4" }, { x: 3070, y: 1755, c: "#f9e3b4" },
    { x: 2530, y: 2145, c: "#f9e3b4" }, { x: 3070, y: 2145, c: "#f9e3b4" },
    { x: 965, y: 1180, c: "#d4ee91" }, { x: 1185, y: 1410, c: "#d4ee91" },
    { x: 960, y: 2490, c: "#ff85bc" }, { x: 1320, y: 2640, c: "#ff85bc" },
    { x: 4280, y: 2490, c: "#f5b17c" }, { x: 4620, y: 2640, c: "#f5b17c" },
    { x: 4320, y: 1180, c: "#91e9ed" }, { x: 4680, y: 1410, c: "#91e9ed" },
    { x: 2520, y: 270, c: "#91adff" }, { x: 3080, y: 270, c: "#91adff" },
    { x: 700, y: 310, c: "#f7a8c4" }, { x: 940, y: 310, c: "#f7a8c4" },
    { x: 4660, y: 310, c: "#9fd6ff" }, { x: 4900, y: 310, c: "#9fd6ff" },
    { x: 3440, y: 1785, c: "#8ee6a8" }, { x: 3730, y: 2090, c: "#8ee6a8" },
    { x: 1890, y: 1920, c: "#ffbd80" }, { x: 460, y: 1920, c: "#e8c47c" },
    { x: 4900, y: 2090, c: "#c2a8ff" }, { x: 5120, y: 2090, c: "#c2a8ff" },
    { x: 2180, y: 3200, c: "#79d8f0" }, { x: 2350, y: 3200, c: "#79d8f0" },
    { x: 2180, y: 3430, c: "#f9e3b4" }, { x: 2350, y: 3430, c: "#f9e3b4" },
    { x: 2630, y: 3630, c: "#ffe5a3" }, { x: 2970, y: 3630, c: "#ffe5a3" },
    { x: 780, y: 3070, c: "#ff85bc" }, { x: 1620, y: 3070, c: "#91adff" },
    { x: 3480, y: 3070, c: "#91e9ed" }, { x: 4160, y: 3070, c: "#f5b17c" },
    { x: 4900, y: 3070, c: "#d4ee91" },
  ];

  // Layered 3/4 trees with color variants (pine/teal, sakura pink, autumn gold!)
  const TREES = [
    { x: 2540, y: 1795, r: 24, c: "#2b5952", kind: "teal" }, { x: 3060, y: 1795, r: 26, c: "#2b5952", kind: "teal" },
    { x: 2540, y: 2110, r: 25, c: "#345952", kind: "teal" }, { x: 3060, y: 2110, r: 24, c: "#345952", kind: "teal" },
    // Bamboo Overlook sakura blossom trees!
    { x: 600, y: 265, r: 28, c: "#c9749b", kind: "sakura" }, { x: 1040, y: 265, r: 28, c: "#c9749b", kind: "sakura" },
    { x: 590, y: 455, r: 25, c: "#d989ad", kind: "sakura" }, { x: 1050, y: 455, r: 25, c: "#d989ad", kind: "sakura" },
    // Starlight Observatory pines
    { x: 4555, y: 265, r: 24, c: "#274e63", kind: "pine" }, { x: 5010, y: 265, r: 24, c: "#274e63", kind: "pine" },
    { x: 4555, y: 455, r: 23, c: "#2e5d6b", kind: "pine" }, { x: 5010, y: 455, r: 23, c: "#2e5d6b", kind: "pine" },
    // Clocktower autumn gold trees
    { x: 2490, y: 420, r: 24, c: "#b88248", kind: "gold" }, { x: 3110, y: 420, r: 24, c: "#b88248", kind: "gold" },
    // Echo Park mixed grove
    { x: 3440, y: 1805, r: 28, c: "#2a634f", kind: "teal" }, { x: 3720, y: 1790, r: 25, c: "#306e56", kind: "teal" },
    { x: 3715, y: 2075, r: 27, c: "#b88248", kind: "gold" }, { x: 3630, y: 2120, r: 22, c: "#2a634f", kind: "teal" },
    // Lighthouse Island palms/coastal pines
    { x: 2625, y: 3610, r: 24, c: "#2b5e57", kind: "pine" }, { x: 2975, y: 3610, r: 24, c: "#2b5e57", kind: "pine" },
    { x: 2610, y: 3825, r: 22, c: "#2b5e57", kind: "pine" }, { x: 2990, y: 3825, r: 22, c: "#2b5e57", kind: "pine" },
    // Boardwalk & district accents
    { x: 640, y: 3080, r: 24, c: "#285560", kind: "teal" }, { x: 1480, y: 3080, r: 25, c: "#b88248", kind: "gold" },
    { x: 1960, y: 3080, r: 24, c: "#c9749b", kind: "sakura" }, { x: 3320, y: 3080, r: 25, c: "#285560", kind: "teal" },
    { x: 4000, y: 3080, r: 24, c: "#c9749b", kind: "sakura" }, { x: 4820, y: 3080, r: 25, c: "#b88248", kind: "gold" },
    { x: 820, y: 2610, r: 21, c: "#c9749b", kind: "sakura" }, { x: 4720, y: 1410, r: 21, c: "#285c6b", kind: "pine" },
  ];

  const BENCHES = [
    { x: 2660, y: 1815, orient: "h" }, { x: 2940, y: 1815, orient: "h" },
    { x: 2660, y: 1950, orient: "h" }, { x: 2940, y: 1950, orient: "h" },
    { x: 3630, y: 1960, orient: "h" }, { x: 2180, y: 3340, orient: "v" },
    { x: 2350, y: 3340, orient: "v" }, { x: 900, y: 3080, orient: "h" },
    { x: 3660, y: 3080, orient: "h" }, { x: 4720, y: 3080, orient: "h" },
    { x: 2700, y: 3640, orient: "h" }, { x: 2900, y: 3640, orient: "h" },
  ];

  const PROPS = [
    { kind: "bollard", x: 2742, y: 1732 }, { kind: "bollard", x: 2858, y: 1732 },
    { kind: "bollard", x: 2742, y: 2168 }, { kind: "bollard", x: 2858, y: 2168 },
    { kind: "bollard", x: 2162, y: 3168 }, { kind: "bollard", x: 2368, y: 3168 },
    { kind: "bollard", x: 2162, y: 3448 }, { kind: "bollard", x: 2368, y: 3448 },
    { kind: "bollard", x: 2742, y: 3572 }, { kind: "bollard", x: 2858, y: 3572 },
    { kind: "planter", x: 840, y: 2494 }, { kind: "planter", x: 1000, y: 2494 },
    { kind: "planter", x: 1878, y: 1864 }, { kind: "planter", x: 1982, y: 1864 },
    { kind: "planter", x: 2165, y: 425 }, { kind: "planter", x: 2335, y: 425 },
    { kind: "planter", x: 4165, y: 2494 }, { kind: "planter", x: 4335, y: 2494 },
    { kind: "planter", x: 4215, y: 1252 }, { kind: "planter", x: 4395, y: 1252 },
    { kind: "hydrant", x: 1018, y: 1712 }, { kind: "hydrant", x: 4584, y: 1712 },
    { kind: "hydrant", x: 1018, y: 2864 }, { kind: "hydrant", x: 4584, y: 2864 },
    { kind: "box", x: 1825, y: 1756, c: "#91adff" },
    { kind: "box", x: 3095, y: 2160, c: "#ff85bc" },
    { kind: "box", x: 4565, y: 2380, c: "#f5b17c" },
    { kind: "bin", x: 2595, y: 1742 }, { kind: "bin", x: 3005, y: 1742 },
    { kind: "bin", x: 3420, y: 1910 }, { kind: "bin", x: 2180, y: 3172 },
  ];

  const VENDING = [
    { x: 1055, y: 2492, c: "#ff85bc" }, { x: 1228, y: 1254, c: "#d4ee91" },
    { x: 2015, y: 1864, c: "#ffbd80" }, { x: 4385, y: 2494, c: "#f5b17c" },
    { x: 4610, y: 1254, c: "#91e9ed" }, { x: 4910, y: 1995, c: "#c2a8ff" },
  ];

  const CABLES = [
    { x1: 300, y1: 1600, x2: 2720, y2: 1585 },
    { x1: 2880, y1: 1585, x2: 5300, y2: 1605 },
    { x1: 300, y1: 2905, x2: 5300, y2: 2905 },
    { x1: 1120, y1: 1005, x2: 2720, y2: 985 },
    { x1: 2880, y1: 985, x2: 4480, y2: 1005 },
    { x1: 1020, y1: 560, x2: 2720, y2: 550 },
    { x1: 2880, y1: 550, x2: 4580, y2: 560 },
  ];

  const CANOPY_ZONES = [
    { x: 3380, y: 1730, w: 390, h: 440, alpha: 0.25 },
    { x: 520, y: 190, w: 600, h: 330, alpha: 0.2 },
    { x: 2480, y: 1720, w: 120, h: 460, alpha: 0.16 },
    { x: 3000, y: 1720, w: 120, h: 460, alpha: 0.16 },
    { x: 520, y: 3020, w: 1060, h: 130, alpha: 0.18 },
    { x: 3200, y: 3020, w: 1750, h: 130, alpha: 0.18 },
    { x: ISLAND.x, y: ISLAND.y, w: ISLAND.w, h: ISLAND.h, alpha: 0.16 },
  ];

  const LIGHT_SHAFTS = [
    { x: 2800, y: 1850, c: "#ffd8b8", w: 130, h: 420, a: 0.075 },
    { x: 3560, y: 1880, c: "#c6ffd4", w: 110, h: 360, a: 0.068 },
    { x: 4420, y: 1270, c: "#91e9ed", w: 120, h: 340, a: 0.065 },
    { x: 1090, y: 2540, c: "#ffb0cf", w: 115, h: 330, a: 0.065 },
    { x: 2800, y: 420, c: "#b5c8ff", w: 120, h: 380, a: 0.07 },
    { x: 820, y: 360, c: "#ffd0e0", w: 110, h: 340, a: 0.07 },
    { x: 4780, y: 350, c: "#b8e4ff", w: 115, h: 340, a: 0.065 },
    { x: 2265, y: 3340, c: "#a6ecff", w: 140, h: 340, a: 0.062 },
    { x: 5010, y: 1960, c: "#d4bfff", w: 120, h: 340, a: 0.065 },
  ];

  const PUDDLES = [
    { x: 2260, y: 1625, rx: 46, ry: 17, c: "#ff85bc" },
    { x: 3320, y: 1660, rx: 48, ry: 16, c: "#91e9ed" },
    { x: 1120, y: 1025, rx: 42, ry: 15, c: "#d4ee91" },
    { x: 1280, y: 2945, rx: 52, ry: 18, c: "#ff85bc" },
    { x: 4220, y: 2952, rx: 58, ry: 18, c: "#f5b17c" },
    { x: 2795, y: 1030, rx: 44, ry: 15, c: "#91adff" },
    { x: 4450, y: 1025, rx: 44, ry: 15, c: "#91e9ed" },
    { x: 2800, y: 2950, rx: 56, ry: 18, c: "#f9f0db" },
    { x: 2040, y: 2268, rx: 40, ry: 14, c: "#ffbd80" },
    { x: 3600, y: 2268, rx: 40, ry: 14, c: "#8ee6a8" },
  ];

  const STRING_LIGHTS = [
    { x1: 4200, y1: 1255, x2: 4780, y2: 1255, c: "#91e9ed" },
    { x1: 4200, y1: 1475, x2: 4780, y2: 1475, c: "#ff85bc" },
    { x1: 2450, y1: 225, x2: 3150, y2: 225, c: "#91adff" },
    { x1: 810, y1: 2500, x2: 1440, y2: 2500, c: "#ff85bc" },
    { x1: 1265, y1: 2520, x2: 1440, y2: 2750, c: "#f5b17c" },
    { x1: 2160, y1: 3175, x2: 2370, y2: 3175, c: "#f9e3b4" },
    { x1: 2160, y1: 3445, x2: 2370, y2: 3445, c: "#79d8f0" },
    { x1: 1850, y1: 1870, x2: 2170, y2: 1870, c: "#ffbd80" },
    { x1: 4820, y1: 1785, x2: 5200, y2: 1785, c: "#c2a8ff" },
    { x1: 660, y1: 330, x2: 980, y2: 330, c: "#f7a8c4" },
  ];

  const BOATS = [
    { x: 1880, y: 3340, angle: 0.08, c: "#ff85bc", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 3180, y: 3420, angle: -0.06, c: "#79d8f0", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 760, y: 3360, angle: 0.04, c: "#d4ee91", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 4020, y: 3370, angle: -0.05, c: "#f5b17c", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 4920, y: 3420, angle: 0.05, c: "#c2a8ff", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 1480, y: 3550, angle: -0.04, c: "#ffe5a3", ox: 0, oy: 0, vx: 0, vy: 0 },
  ];

  // Characters carry Voice Cards (goal, quirks, worldview) + rotating lines!
  const NPCS = [
    {
      name: "DJ STATIC", x: 2685, y: 1945, color: "#f9f0db", coat: "#3b2c52",
      voice: {
        goal: "Get 00.00 FM roaring back onto the dial before sunrise.",
        quirks: "Punchy radio-host sign-ons, warm hype, calls the player 'kid' or 'rook'.",
        worldview: "Sees the player as the station's breakout DJ; roasts the Bureau as beige wallpaper.",
      },
      line: "Mic check, kid! Six dead relays on the map—kick things off with Drums at Subway Grate, northwest of the plaza.",
      lines: [
        "Mic check, kid! Six dead relays on the map—kick things off with Drums at Subway Grate, northwest of the plaza.",
        "Bureau locked our dial to hold music. Hold music! Go wake those six crews and make this town rattle.",
        "Remember: walk up, talk loud, hit the groove on the beat. 00.00 FM believes in you, rook!",
      ],
      readyLine: "All six stems—loud and crystal clean! Step up to the 00.00 FM Spire and throw the switch, legend!",
      readyLines: [
        "All six stems—loud and crystal clean! Step up to the 00.00 FM Spire and throw the switch, legend!",
        "My VU meters are redlining in the best way. Light up the Spire!",
      ],
      finaleLine: "We're live citywide! Grab your postcard sleeve at the Spire anytime, superstar.",
      finaleLines: [
        "We're live citywide! Grab your postcard sleeve at the Spire anytime, superstar.",
        "Call-in lines are melting! Inspector Mute's hold music is officially history.",
      ],
    },
    {
      name: "CONDUCTOR M.", x: 965, y: 1325, color: "#d4ee91", coat: "#244038",
      voice: {
        goal: "Keep all nine metro stops moving despite Bureau power cuts.",
        quirks: "Clipped 3-to-5-word dispatch fragments. Zero fluff. Timetable rhythm.",
        worldview: "Respects crews who flip breakers fast; hates dead air in empty tunnels.",
      },
      line: "Nine stops. Drums dead. Check under Subway Grate. Move.",
      lines: [
        "Nine stops. Drums dead. Check under Subway Grate. Move.",
        "Bureau tripped the line. Empty tunnels sound wrong. Need percussion.",
        "Mind the gap. Mind the beat. Next train: two minutes.",
      ],
      readyLine: "Six stems on track. Drums clear every tunnel. Back to Spire.",
      readyLines: [
        "Six stems on track. Drums clear every tunnel. Back to Spire.",
        "All clear, midnight express. Spire's waiting. Go.",
      ],
      finaleLine: "Midnight train's on beat. Commuters tapping shoes. Good run.",
      finaleLines: [
        "Midnight train's on beat. Commuters tapping shoes. Good run.",
        "Zero delays. Full volume. Keep the dial warm.",
      ],
    },
    {
      name: "TUMBLE", x: 1255, y: 2525, color: "#ff85bc", coat: "#4f2746",
      voice: {
        goal: "Finish the midnight wash cycle and snag ramen before dawn.",
        quirks: "Laundry metaphors, cozy sighing cadence, names machines by number.",
        worldview: "Adores scrappy neighborhood kids; thinks the Bureau smells like unscented starch.",
      },
      line: "Ugh, Washer 4's humming a Dadd9 all by itself again—slip down Lantern Alley behind the shop if you need fresh air.",
      lines: [
        "Ugh, Washer 4's humming a Dadd9 all by itself again—slip down Lantern Alley behind the shop if you need fresh air.",
        "Between you and me, Inspector Mute dresses like a damp lint trap. No fabric softener, zero soul.",
        "Drop a coin in Dryer 2 when you're cold. It rattles slightly flat, bless its heart.",
      ],
      readyLine: "Oh honey, the neon's bouncing pink off the soap suds again—run to the Spire before the rinse cycle ends!",
      readyLines: [
        "Oh honey, the neon's bouncing pink off the soap suds again—run to the Spire before the rinse cycle ends!",
        "Whole block smells like jasmine and warm tubes. Go broadcast, sweetheart!",
      ],
      finaleLine: "Even the bubbles are dancing on beat tonight! Noodles are on me for the DJ—extra soft egg.",
      finaleLines: [
        "Even the bubbles are dancing on beat tonight! Noodles are on me for the DJ—extra soft egg.",
        "Best wash night since '99! Nobody's folding shirts till the encore stops.",
      ],
    },
    {
      name: "LATE SHIFT", x: 4325, y: 2530, color: "#f5b17c", coat: "#4f3229",
      voice: {
        goal: "Finish the graveyard shift without spilling another burnt pot of coffee.",
        quirks: "Deadpan tired diner talk, dry short sentences, truck-stop slang.",
        worldview: "Too exhausted for hero speeches, quietly cheering anyone annoying the Bureau.",
      },
      line: "Trucks hit the overpass right on the four. Lighthouse sits south of the boardwalk. Coffee's lukewarm.",
      lines: [
        "Trucks hit the overpass right on the four. Lighthouse sits south of the boardwalk. Coffee's lukewarm.",
        "Bureau guy tried paying a fine in silence. I gave him decaf. Justice.",
        "Booth three's sticky. Booth four's haunted. Bass makes both of 'em shake nice.",
      ],
      readyLine: "My mugs are rattling across the counter. Spire's good to go. Please don't break my neon sign.",
      readyLines: [
        "My mugs are rattling across the counter. Spire's good to go. Please don't break my neon sign.",
        "Whole graveyard shift's awake for once. Go flip the switch, kid.",
      ],
      finaleLine: "Long-haulers three counties out just called in requesting 00.00 FM. Refills are free till 6 AM.",
      finaleLines: [
        "Long-haulers three counties out just called in requesting 00.00 FM. Refills are free till 6 AM.",
        "My tip jar's buzzing in D major. I'm almost smiling.",
      ],
    },
    {
      name: "PIX", x: 4620, y: 1335, color: "#91e9ed", coat: "#1e4152",
      voice: {
        goal: "Hold every cabinet high score and keep the arpeggio rig un-glitched.",
        quirks: "Fast arcade-combo slang, upbeat staccato bursts, hyphenated gamer terms.",
        worldview: "Treats the Bureau like cheap mid-bosses; calls the player 'Player One'.",
      },
      line: "Rain's basically a 16th-note arp if you squint! East stairs hit Starlight Observatory—go scope that skyline, Player One.",
      lines: [
        "Rain's basically a 16th-note arp if you squint! East stairs hit Starlight Observatory—go scope that skyline, Player One.",
        "Bureau tried slapping a mute-patch on Cabinet 7. Zero combo-sense, total button-mashers.",
        "Tip: quarter-circle vibes don't work on dead relays—just nail those lane hits on the line!",
      ],
      readyLine: "All six stems—FULL COMBO! Every cabinet here locked to D major. Rush the Spire for the final stage!",
      readyLines: [
        "All six stems—FULL COMBO! Every cabinet here locked to D major. Rush the Spire for the final stage!",
        "GGs incoming! Spire boss-room is lit—go claim the broadcast!",
      ],
      finaleLine: "Standing-room-only high-score night! Did you grab all six field tapes, completionist?",
      finaleLines: [
        "Standing-room-only high-score night! Did you grab all six field tapes, completionist?",
        "Post-game unlocked! Keep toggling cassettes till you invent a secret track!",
      ],
    },
    {
      name: "CLERK 09", x: 2645, y: 365, color: "#91adff", coat: "#2d3560",
      voice: {
        goal: "Catalog every vinyl press and quietly leak the banned Side C cassette.",
        quirks: "Formal archival tone. Never uses contractions. Mild conspiratorial polish.",
        worldview: "Ex-Bureau desk clerk quietly defecting; respects observant listeners.",
      },
      line: "The narrow alley behind my kiosk conceals an unlisted Side C cassette. Do not mention who informed you.",
      lines: [
        "The narrow alley behind my kiosk conceals an unlisted Side C cassette. Do not mention who informed you.",
        "I am technically still on municipal payroll. I simply misplace every Quiet Hours complaint on purpose.",
        "The Bureau prefers tidy ledgers over living music. I have decided I prefer the opposite.",
      ],
      readyLine: "I can hear every harmonic rising into this ridge. Descend the south stairs and commence the broadcast.",
      readyLines: [
        "I can hear every harmonic rising into this ridge. Descend the south stairs and commence the broadcast.",
        "Six verified relays. The archive is complete. Proceed to the Spire.",
      ],
      finaleLine: "I am pressing an archival lacquer of tonight's broadcast. Future generations will not be bored.",
      finaleLines: [
        "I am pressing an archival lacquer of tonight's broadcast. Future generations will not be bored.",
        "Should Inspector Mute file an appeal, I shall stamp it 'Received in D Major.'",
      ],
    },
    {
      name: "MARINER", x: 2265, y: 3295, color: "#79d8f0", coat: "#203b4d",
      voice: {
        goal: "Keep the harbor launch seaworthy and off the sandbars until slack tide.",
        quirks: "Gruff nautical terms ('mooring', 'chops', 'starboard'), practical short warnings.",
        worldview: "Views bureaucrats as seasick landlubbers; respects anyone who docks cleanly.",
      },
      line: "Launch sits moored beside Central Pier. Watch your chops on the turn—Lighthouse Island lies dead south.",
      lines: [
        "Launch sits moored beside Central Pier. Watch your chops on the turn—Lighthouse Island lies dead south.",
        "Bureau inspectors turned green just reading the tide chart. Can't trust dry-shoes near a buoy.",
        "Bridge arches leave plenty of clearance if you stay center-channel. Scratch my hull and you're rowing.",
      ],
      readyLine: "Tide's rolling straight on the downbeat, sailor. Spire's lit—go cast off that broadcast!",
      readyLines: [
        "Tide's rolling straight on the downbeat, sailor. Spire's lit—go cast off that broadcast!",
        "All six beacons glowing on the water. Take the helm back to the Spire.",
      ],
      finaleLine: "Every skiff in the channel's blinking its cabin lamp in time. Fair winds and loud radios, captain!",
      finaleLines: [
        "Every skiff in the channel's blinking its cabin lamp in time. Fair winds and loud radios, captain!",
        "Sound carries three nautical miles across calm water tonight. Not a single bad note.",
      ],
    },
    {
      name: "SHRINE KEEPER", x: 820, y: 320, color: "#f7a8c4", coat: "#522b40",
      voice: {
        goal: "Tend the quiet cherry blossoms without turning away night travelers.",
        quirks: "Calm poetic imagery, balanced pauses (…), nature-over-city cadence.",
        worldview: "Wary of harsh highway clamor, secretly charmed by warm 120 BPM drifting uphill.",
      },
      line: "Petals catch the hum… before the highway can reach us.",
      lines: [
        "Petals catch the hum… before the highway can reach us.",
        "Silence is a garden tool. The Bureau mistakes it for a padlock.",
        "Sit beneath the torii a breath. Even hurried travelers hear better when still.",
      ],
      readyLine: "Six gentle currents meet upon these steps… carry them down to the Spire.",
      readyLines: [
        "Six gentle currents meet upon these steps… carry them down to the Spire.",
        "The blossoms shiver softly tonight. Your city is ready to speak.",
      ],
      finaleLine: "Bamboo bows to the drum… and the lantern light answers back.",
      finaleLines: [
        "Bamboo bows to the drum… and the lantern light answers back.",
        "Thank you for bringing warmth instead of clamor. Peace has a pulse tonight.",
      ],
    },
    {
      name: "ASTRONOMER", x: 4780, y: 425, color: "#9fd6ff", coat: "#1f3254",
      voice: {
        goal: "Map every relay arc and Bureau radio hop before the fog rolls in.",
        quirks: "Precise telemetry/star-chart diction, delighted 'Aha!', degrees and vectors.",
        worldview: "Views pirates as amateur radio astronomers slicing through Bureau noise pollution.",
      },
      line: "Aha! At twelve degrees south-southwest, the scope frames all six relays inside a single clean hexagon.",
      lines: [
        "Aha! At twelve degrees south-southwest, the scope frames all six relays inside a single clean hexagon.",
        "Bureau jammers radiate an awfully ugly 84-hertz flatline. Horrible aesthetics. Zero celestial grace.",
        "Wait till clouds clear—the brass bell island glows like a tiny gold nebula.",
      ],
      readyLine: "Telemetry confirms six coherent carriers! Zero drift, zero clipping. Initiate transmission at the Spire!",
      readyLines: [
        "Telemetry confirms six coherent carriers! Zero drift, zero clipping. Initiate transmission at the Spire!",
        "My charts have never looked so symmetrical. Off you go!",
      ],
      finaleLine: "Spectacular! Our carrier wave just bounced off the upper stratus layer—hello, low-orbit listeners!",
      finaleLines: [
        "Spectacular! Our carrier wave just bounced off the upper stratus layer—hello, low-orbit listeners!",
        "I am naming tonight's clear pocket the 00.00 FM Constellation.",
      ],
    },
    {
      name: "RAILBIRD", x: 640, y: 1930, color: "#e8c47c", coat: "#453624",
      voice: {
        goal: "Finish checking the south siding before his thermos goes cold.",
        quirks: "Folksy railroad drawl, switching-yard slang ('crossties', 'boxcar'), easy grin.",
        worldview: "Never liked suits telling yard crews what tunes they're allowed to whistle.",
      },
      line: "Stashed an old field tape down the south end of the yard—don't trip over a switch tie snaggin' it.",
      lines: [
        "Stashed an old field tape down the south end of the yard—don't trip over a switch tie snaggin' it.",
        "Put your ear to a rail sometime. Freight hums almost the same key as your bass rig.",
        "Inspectors tried ticketing a boxcar for squeaking. Yard crew laughed 'em clean back to Central.",
      ],
      readyLine: "Steel rails are singing like fiddle strings clear to the depot! Highball it back to the Spire!",
      readyLines: [
        "Steel rails are singing like fiddle strings clear to the depot! Highball it back to the Spire!",
        "Green lights all down the main line, partner. Broadcast time.",
      ],
      finaleLine: "Best night shift I've pulled in ten years! Even the switch lamps are keeping 120 BPM.",
      finaleLines: [
        "Best night shift I've pulled in ten years! Even the switch lamps are keeping 120 BPM.",
        "Whole yard's whistling your hook while they couple the empties.",
      ],
    },
    {
      name: "KEEPER SOL", x: 2800, y: 3810, color: "#ffe5a3", coat: "#4d3f26",
      voice: {
        goal: "Keep the lighthouse Fresnel lens turning cleanly through bay mist.",
        quirks: "Measured coastal cadences, refers to the sea as 'she', calm authority.",
        worldview: "Stays above city politics—anyone bringing clear signal earns safe harbor.",
      },
      line: "Fog's lying low tonight. Count two channel buoys off the shoal and she'll guide you home.",
      lines: [
        "Fog's lying low tonight. Count two channel buoys off the shoal and she'll guide you home.",
        "Brass fittings rust fast when salt air sits heavy. Good thing song keeps the lamps warm.",
        "A dark harbor gets mean quick. Keep your bow light honest.",
      ],
      readyLine: "Saw the Spire blaze right through the mist-wall. Take that signal back ashore and light her up.",
      readyLines: [
        "Saw the Spire blaze right through the mist-wall. Take that signal back ashore and light her up.",
        "Six lights answering one tower—rare sight in my watch.",
      ],
      finaleLine: "Had the lens synced straight to your bar-count. Safe passage for every midnight listener.",
      finaleLines: [
        "Had the lens synced straight to your bar-count. Safe passage for every midnight listener.",
        "She's calm out past Far Lantern tonight. Music suits the sea.",
      ],
    },
    {
      name: "BUSKER VEE", x: 5010, y: 2050, color: "#c2a8ff", coat: "#3b2c5c",
      voice: {
        goal: "Fill the amphitheater steps before their fingers freeze off.",
        quirks: "Theatrical showbiz banter, stage-whisper energy, acoustic metaphors.",
        worldview: "Treats the player as their co-headliner; refuses to cancel an encore for Bureau suits.",
      },
      line: "Go on—clap once dead center! Hear that slap-back echo? Free reverb, zero Bureau permit required.",
      lines: [
        "Go on—clap once dead center! Hear that slap-back echo? Free reverb, zero Bureau permit required.",
        "My guitar case took three pennies and a Quiet Hours flyer today. Still a better review than last week!",
        "Rule one of street gigs: never stop playing while the spotlight's still stealing power.",
      ],
      readyLine: "House lights! Drum roll! All six bands checked in—sprint back to the plaza before we lose the crowd!",
      readyLines: [
        "House lights! Drum roll! All six bands checked in—sprint back to the plaza before we lose the crowd!",
        "Warm-up's over, headliner. The Spire's got your name on the marquee!",
      ],
      finaleLine: "Sold out on stone stairs! Take a bow—the whole district's your chorus tonight, darling!",
      finaleLines: [
        "Sold out on stone stairs! Take a bow—the whole district's your chorus tonight, darling!",
        "Encore! Encore! Wait—no, just keep playing till Tuesday!",
      ],
    },
  ];

  // 16 Strolling sidewalk pedestrians with coat colors & hats/umbrellas
  const PEDESTRIANS = [
    { x0: 2540, y0: 1738, x1: 3060, y1: 1738, speed: 46, t: 0.1, color: "#ff85bc", coat: "#3c2848", umb: true },
    { x0: 2540, y0: 2158, x1: 3060, y1: 2158, speed: 42, t: 0.6, color: "#91e9ed", coat: "#1e3748" },
    { x0: 1860, y0: 1930, x1: 2165, y1: 1930, speed: 34, t: 0.2, color: "#ffbd80", coat: "#4a302d" },
    { x0: 3410, y0: 1765, x1: 3745, y1: 1765, speed: 38, t: 0.4, color: "#8ee6a8", coat: "#204036", umb: true },
    { x0: 560, y0: 3070, x1: 1480, y1: 3070, speed: 48, t: 0.3, color: "#d4ee91", coat: "#263d34" },
    { x0: 1860, y0: 3070, x1: 2680, y1: 3070, speed: 46, t: 0.5, color: "#f9f0db", coat: "#2c2445", umb: true },
    { x0: 2940, y0: 3070, x1: 4220, y1: 3070, speed: 44, t: 0.8, color: "#f5b17c", coat: "#472c2a" },
    { x0: 2490, y0: 495, x1: 3110, y1: 495, speed: 40, t: 0.7, color: "#91adff", coat: "#232a4f" },
    { x0: 4230, y0: 1290, x1: 4800, y1: 1290, speed: 45, t: 0.2, color: "#91e9ed", coat: "#1d3847" },
    { x0: 820, y0: 2535, x1: 1420, y1: 2535, speed: 36, t: 0.9, color: "#ff85bc", coat: "#4a2442", umb: true },
    { x0: 580, y0: 385, x1: 1060, y1: 385, speed: 32, t: 0.4, color: "#f7a8c4", coat: "#4a263b" },
    { x0: 4560, y0: 390, x1: 5000, y1: 390, speed: 34, t: 0.6, color: "#9fd6ff", coat: "#22304f" },
    { x0: 4820, y0: 1900, x1: 5190, y1: 1900, speed: 40, t: 0.1, color: "#c2a8ff", coat: "#322452" },
    { x0: 2630, y0: 3670, x1: 2970, y1: 3670, speed: 30, t: 0.5, color: "#ffe5a3", coat: "#423622" },
    { x0: 4160, y0: 2535, x1: 4770, y1: 2535, speed: 39, t: 0.7, color: "#f5b17c", coat: "#452e27" },
    { x0: 1180, y0: 1520, x1: 1460, y1: 1520, speed: 35, t: 0.3, color: "#d4ee91", coat: "#243b30" },
  ];

  // 20 Multi-type city vehicles across all 5 horizontal avenues
  const CARS = [
    { y: 2914, dir: 1, speed: 320, x: 220, color: "#f5b17c", kind: "van" },
    { y: 2914, dir: 1, speed: 320, x: 1380, color: "#ff85bc", kind: "sedan" },
    { y: 2914, dir: 1, speed: 320, x: 2620, color: "#ffd86b", kind: "taxi" },
    { y: 2914, dir: 1, speed: 320, x: 3940, color: "#f9f0db", kind: "sedan" },
    { y: 2914, dir: 1, speed: 320, x: 4980, color: "#91e9ed", kind: "van" },
    { y: 2972, dir: -1, speed: 360, x: 840, color: "#91e9ed", kind: "sedan" },
    { y: 2972, dir: -1, speed: 360, x: 2180, color: "#91adff", kind: "van" },
    { y: 2972, dir: -1, speed: 360, x: 3420, color: "#d4ee91", kind: "taxi" },
    { y: 2972, dir: -1, speed: 360, x: 4720, color: "#ff85bc", kind: "sedan" },
    { y: 1612, dir: 1, speed: 185, x: 480, color: "#ffd86b", kind: "taxi" },
    { y: 1612, dir: 1, speed: 185, x: 2150, color: "#f9f0db", kind: "sedan" },
    { y: 1612, dir: 1, speed: 185, x: 3980, color: "#c2a8ff", kind: "van" },
    { y: 1668, dir: -1, speed: 195, x: 1450, color: "#ff85bc", kind: "sedan" },
    { y: 1668, dir: -1, speed: 195, x: 3200, color: "#91e9ed", kind: "van" },
    { y: 1668, dir: -1, speed: 195, x: 4900, color: "#ffd86b", kind: "taxi" },
    { y: 1010, dir: 1, speed: 205, x: 900, color: "#d4ee91", kind: "sedan" },
    { y: 1010, dir: 1, speed: 205, x: 3400, color: "#f5b17c", kind: "van" },
    { y: 1058, dir: -1, speed: 215, x: 2700, color: "#f5b17c", kind: "taxi" },
    { y: 566, dir: 1, speed: 165, x: 1600, color: "#91adff", kind: "sedan" },
    { y: 604, dir: -1, speed: 170, x: 4000, color: "#f7a8c4", kind: "taxi" },
  ];

  function pointOnDeck(x, y) {
    // Canal water check (south of CANAL_Y)
    if (y >= CANAL_Y) {
      if (x >= ISLAND.x && x <= ISLAND.x + ISLAND.w && y >= ISLAND.y && y <= ISLAND.y + ISLAND.h) return true;
      for (const br of BRIDGES) {
        if (x >= br.x && x <= br.x + br.w && y >= br.y && y <= br.y + br.h) return true;
      }
      if (x >= PIER.x && x <= PIER.x + PIER.w && y >= PIER.y && y <= PIER.y + PIER.h) return true;
      return false;
    }
    return true;
  }

  function resolveCircleCollisions(entity, radius) {
    entity.x = Math.max(radius + 20, Math.min(WORLD.w - radius - 20, entity.x));
    entity.y = Math.max(radius + 20, Math.min(WORLD.h - radius - 20, entity.y));

    // Elevated Northern Ridge cliff wall (passable ONLY on the 3 stone staircases!)
    const cliffTop = RIDGE_Y;
    const cliffBot = RIDGE_Y + RIDGE_H;
    if (entity.y + radius > cliffTop && entity.y - radius < cliffBot) {
      const onStairs = STAIRS.some((s) => entity.x >= s.x + radius * 0.6 && entity.x <= s.x + s.w - radius * 0.6);
      if (!onStairs) {
        const dTop = Math.abs(entity.y - cliffTop);
        const dBot = Math.abs(entity.y - cliffBot);
        if (dTop < dBot) entity.y = cliffTop - radius;
        else entity.y = cliffBot + radius;
      }
    }

    // Southern Canal water (bridges, central wooden pier, and Lighthouse Island are walkable!)
    if (entity.y + radius > CANAL_Y) {
      const archBr = BRIDGES[1];
      const onArchX = entity.x >= archBr.x + radius * 0.6 && entity.x <= archBr.x + archBr.w - radius * 0.6;
      const inIslandX = entity.x >= ISLAND.x && entity.x <= ISLAND.x + ISLAND.w;
      const onIsland = entity.y >= ISLAND.y && inIslandX;

      if (onIsland) {
        entity.x = Math.max(ISLAND.x + radius, Math.min(ISLAND.x + ISLAND.w - radius, entity.x));
        entity.y = Math.min(ISLAND.y + ISLAND.h - radius, entity.y);
        if (entity.y - radius < ISLAND.y && !onArchX) {
          entity.y = ISLAND.y + radius;
        }
      } else {
        let allowed = null;
        for (const br of BRIDGES) {
          if (entity.x >= br.x + 6 && entity.x <= br.x + br.w - 6 && entity.y <= br.y + br.h + radius) {
            allowed = { minX: br.x + radius, maxX: br.x + br.w - radius, maxY: Math.min(WORLD.h - radius - 20, br.y + br.h - 10) };
            break;
          }
        }
        if (!allowed && entity.x >= PIER.x + 6 && entity.x <= PIER.x + PIER.w - 6 && entity.y <= PIER.y + PIER.h + radius) {
          allowed = { minX: PIER.x + radius, maxX: PIER.x + PIER.w - radius, maxY: PIER.y + PIER.h - radius - 8 };
        }
        if (!allowed) {
          entity.y = CANAL_Y - radius;
        } else {
          entity.x = Math.max(allowed.minX, Math.min(allowed.maxX, entity.x));
          entity.y = Math.min(allowed.maxY, entity.y);
        }
      }
    }

    // Building rectangles
    for (const b of BUILDINGS) {
      const cx = Math.max(b.x, Math.min(entity.x, b.x + b.w));
      const cy = Math.max(b.y, Math.min(entity.y, b.y + b.h));
      const dx = entity.x - cx;
      const dy = entity.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < radius * radius) {
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2);
          entity.x += (dx / d) * (radius - d);
          entity.y += (dy / d) * (radius - d);
        } else {
          const left = Math.abs(entity.x - b.x);
          const right = Math.abs(b.x + b.w - entity.x);
          const top = Math.abs(entity.y - b.y);
          const bottom = Math.abs(b.y + b.h - entity.y);
          const m = Math.min(left, right, top, bottom);
          if (m === left) entity.x = b.x - radius;
          else if (m === right) entity.x = b.x + b.w + radius;
          else if (m === top) entity.y = b.y - radius;
          else entity.y = b.y + b.h + radius;
        }
      }
    }

    // Solid bases: Tower, Fountain, Lighthouse
    for (const cyl of [TOWER, FOUNTAIN, LIGHTHOUSE]) {
      const dx = entity.x - cyl.x;
      const dy = entity.y - cyl.y;
      const d = Math.hypot(dx, dy);
      const minD = cyl.r + radius;
      if (d < minD && d > 0.0001) {
        entity.x = cyl.x + (dx / d) * minD;
        entity.y = cyl.y + (dy / d) * minD;
      }
    }
  }

  function currentDistrict(x, y) {
    let best = null;
    let bestRatio = Infinity;
    for (const d of DISTRICTS) {
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist <= d.r) {
        const ratio = dist / d.r;
        if (ratio < bestRatio) {
          bestRatio = ratio;
          best = d;
        }
      }
    }
    if (best) return best;
    if (y >= ISLAND.y - 30 && x >= ISLAND.x && x <= ISLAND.x + ISLAND.w) {
      return DISTRICTS.find((d) => d.id === "island");
    }
    if (y >= CANAL_Y - 180) return DISTRICTS.find((d) => d.id === "canal");
    if (y < RIDGE_Y) return DISTRICTS.find((d) => d.id === "lead");
    return DISTRICTS[0];
  }

  // 5 multi-stage cross-district relay quests (all can be active simultaneously!)
  // Types: npc, switch, item, outdoor, challenge and turnIn.
  const QUESTS = [
    {
      stem: "drums", npc: "CONDUCTOR M.", interiorId: "metro",
      door: { x: 872, y: 1248, label: "METRO STATION" },
      itemName: "", itemColor: "#d4ee91",
      startLine: "Dead Air Bureau killed Relay 01's subway feed. Inspect the dead Fuse Box inside METRO to find who holds the override.",
      startCards: [
        { speaker: "CONDUCTOR M.", text: "Track one is dead silent. At midnight, two Dead Air Bureau clerks marched down into Metro Ticket Hall with bolt cutters." },
        { speaker: "CONDUCTOR M.", text: "They tripped the main subway feed and sealed Relay 01 behind a master lockout. No pulse, no trains, no drums." },
        { speaker: "CONDUCTOR M.", text: "Step through the METRO doorway right here and inspect the dead Fuse Box on the back wall. The tamper tag should tell us who holds the override." },
      ],
      activeLine: "Check the dead Fuse Box inside METRO, get the override code from RAILBIRD, then flip the Ticket Breaker.",
      turnInLine: "Grid's live! Tune Relay 01 to drop the drums.",
      turnInCards: [
        { speaker: "CONDUCTOR M.", text: "Hear that hum? Third rail is singing again. Good work outmaneuvering their paperwork." },
        { speaker: "CONDUCTOR M.", text: "Relay 01 is unlocked and ready. Step onto the Subway Grate pad and tune the drums back into the city." },
      ],
      steps: [
        {
          type: "item", interiorId: "metro", x: 536, y: 160, art: "fuse", label: "Dead Fuse Box",
          hint: "Check Dead Fuse Box (METRO)",
          prompt: "Inspect dead Fuse Box",
          doneLine: "Bureau slammed a master cutoff switch! A sticker says: 'Override held by rail yard switchman.' Ask RAILBIRD at Westside Railyard.",
          doneCards: [
            { speaker: "Metro Ticket Hall", portrait: "archive", text: "The brass fuse tray is stone cold. A crisp yellow Bureau seal covers the lever: 'QUIET HOURS ORDER 01-A.'" },
            { speaker: "Metro Ticket Hall", portrait: "archive", text: "Someone scribbled in grease pencil on the back of the tag: 'Override held by switchman RAILBIRD at Westside Railyard.'" },
          ],
          remindCards: [
            { speaker: "CONDUCTOR M.", text: "Still cold down here. Push inside METRO Station right behind me and check the Fuse Box." },
            { speaker: "CONDUCTOR M.", text: "Look for a glowing switchboard against the back wall. Bureau never remembers to peel off their own stickers." },
          ],
        },
        {
          type: "npc", npc: "RAILBIRD",
          hint: "Ask RAILBIRD (Westside Railyard)",
          prompt: "Get override code from RAILBIRD",
          doneLine: "RAILBIRD: Those Quiet Hours clowns locked our whole loop! Take the override code—flip the Ticket Breaker inside METRO.",
          doneCards: [
            { speaker: "RAILBIRD", text: "Hold up—you're with 00.00 FM? Good! Those clipboard clowns rolled through Westside Railyard acting like they own the switches." },
            { speaker: "RAILBIRD", text: "They made me sign a 'midnight hush receipt' and handed me the override code so nobody'd touch Relay 01 before sunrise." },
            { speaker: "RAILBIRD", text: "Code's 0-4-1-2. Head straight back inside METRO and flip the Ticket Breaker on the left wall." },
          ],
          afterCards: [
            { speaker: "RAILBIRD", text: "Already gave you the override, slick: 0-4-1-2." },
            { speaker: "RAILBIRD", text: "Get back to METRO Station and slam that Ticket Breaker on the left wall before the next ghost train rolls through!" },
          ],
          remindCards: [
            { speaker: "CONDUCTOR M.", text: "So the Bureau routed the override to Westside Railyard. Find RAILBIRD standing near the tracks west of here." },
            { speaker: "CONDUCTOR M.", text: "He hates Quiet Hours more than I hate delayed service. Tell him Relay 01 needs to wake up." },
          ],
        },
        {
          type: "switch", interiorId: "metro", x: 180, y: 168, art: "breaker", label: "Ticket Breaker",
          hint: "Flip Ticket Breaker (METRO)",
          prompt: "Flip Ticket Hall breaker",
          doneLine: "The Ticket Breaker restored power. Tune Relay 01 at Subway Grate.",
          doneCards: [
            { speaker: "Metro Ticket Hall", portrait: "archive", text: "You punch in 0-4-1-2. With a heavy metallic clunk, the Ticket Breaker snaps straight into green!" },
            { speaker: "Metro Ticket Hall", portrait: "archive", text: "Warm amber lamps buzz alive down the tunnel, and Relay 01 at Subway Grate wakes up with a bassy kick. Head outside!" },
          ],
          remindCards: [
            { speaker: "CONDUCTOR M.", text: "You have RAILBIRD's code! Get inside METRO and throw the Ticket Breaker on the left wall." },
            { speaker: "CONDUCTOR M.", text: "Don't worry about blowing a fuse—I've been running these tracks on hope since 2019." },
          ],
        },
        {
          type: "turnIn", npc: "CONDUCTOR M.",
          hint: "Report back → CONDUCTOR M.",
          prompt: "Tell CONDUCTOR M. the grid is live",
        },
      ],
    },
    {
      stem: "chords", npc: "TUMBLE", interiorId: "wash",
      door: { x: 920, y: 2492, label: "WASH & SPIN" },
      itemName: "Vintage Tube", itemColor: "#ff85bc",
      startLine: "Oh honey, the Bureau choked Relay 02's warm tube! Peek at their Limiter inside Wash & Spin—let's see who's running off with my glow.",
      startCards: [
        { speaker: "TUMBLE", text: "Oh sugar, they didn't just mute Relay 02—they mugged my laundromat mid-rinse!" },
        { speaker: "TUMBLE", text: "That sneaky Clerk Vale pried out our Vintage Tube and jammed a noisy gray Bureau Limiter box onto the shelf inside Wash & Spin." },
        { speaker: "TUMBLE", text: "Duck inside Wash & Spin and read whatever smug little receipt Vale taped to it, okay?" },
      ],
      activeLine: "Inspect the Bureau Limiter inside Wash & Spin, then beat CLERK VALE in the Bureau Car Race to take back the Vintage Tube.",
      turnInLine: "You actually smoked Vale in his own lane?! Plug her in and tune Relay 02, sugar!",
      turnInCards: [
        { speaker: "TUMBLE", text: "Wait—you actually dusted Clerk Vale on Overpass Highway and made him drop my Vintage Tube?! Bless your tires!" },
        { speaker: "TUMBLE", text: "Pop it into the warm glow right there and tune Relay 02. Wash & Spin is about to harmonize again!" },
      ],
      steps: [
        {
          type: "item", interiorId: "wash", x: 548, y: 162, art: "limiter", label: "Bureau Limiter",
          hint: "Inspect Bureau Limiter (WASH & SPIN)",
          prompt: "Inspect Bureau Limiter",
          doneLine: "Its manifest puts CLERK VALE on Overpass Hwy hauling the real Vintage Tube. Beat him in a race!",
          doneCards: [
            { speaker: "Wash & Spin", portrait: "archive", text: "A cold steel limiter hums on the dryer shelf, bolted over the missing tube socket." },
            { speaker: "Wash & Spin", portrait: "archive", text: "Inside the clip sits a transfer slip: 'CONFISCATED WARM TUBE — ESCORT: CLERK VALE, OVERPASS HWY.' He's parked right there waiting to brag." },
          ],
          remindCards: [
            { speaker: "TUMBLE", text: "Go inside Wash & Spin right behind me, honey. The Bureau Limiter is bolted to the back wall." },
            { speaker: "TUMBLE", text: "See where Clerk Vale hauled my Vintage Tube—then we get loud." },
          ],
        },
        {
          type: "challenge", kind: "car-race", x: 1150, y: 2865, label: "Bureau Car Race",
          rivalNpc: { name: "CLERK VALE", portrait: "vale", color: "#ffbd59", coat: "#2c2836", sprite: "jammer", vehicle: "car" },
          hint: "Race CLERK VALE (Overpass Hwy)",
          prompt: "Confront CLERK VALE",
          preRaceCards: [
            { speaker: "CLERK VALE", portrait: "vale", text: "Prepare for paperwork—and make it double! You didn't seriously track me down to Overpass Highway?" },
            { speaker: "CLERK VALE", portrait: "vale", text: "Form 404 classifies warm vacuum tubes as illegal late-night comfort. It's riding shotgun straight to Bureau impound!" },
            { speaker: "CLERK VALE", portrait: "vale", doneLabel: "RACE!", text: "Beat my amber sedan through every gate if your little cruiser can handle real municipal horsepower. Engines hot—catch me if you dare!" },
          ],
          winCards: [
            { speaker: "CLERK VALE", portrait: "vale", text: "Gah! My bumper! My pristine clipboard! That was NOT compliant lane etiquette!" },
            { speaker: "CLERK VALE", portrait: "vale", text: "Keep your stupid glowing tube crate—the Dead Air Bureau is filing an appeal at warp speed!!", fx: "flee" },
          ],
          loseCards: [
            { speaker: "CLERK VALE", portrait: "vale", text: "Denied! Form 9-A: Parallel Parking and Signal Pursuit—FAILED!" },
            { speaker: "CLERK VALE", portrait: "vale", text: "Come talk to me when you're ready to eat municipal dust again. Tube stays locked!" },
          ],
          doneLine: "Vale dropped the Vintage Tube at the finish. Collect it and take it to TUMBLE.",
          remindCards: [
            { speaker: "TUMBLE", text: "Vale's parked south on Overpass Highway in that tacky amber Bureau sedan, honey." },
            { speaker: "TUMBLE", text: "Walk right up to him, let him monologue, and race him off the block for my Vintage Tube!" },
          ],
        },
        {
          type: "turnIn", npc: "TUMBLE",
          hint: "Return Vintage Tube → TUMBLE",
          prompt: "Give Vintage Tube to TUMBLE",
        },
      ],
    },
    {
      stem: "bass", npc: "LATE SHIFT", interiorId: "diner",
      door: { x: 4252, y: 2492, label: "24H DINER" },
      itemName: "Sub-Amp Coil", itemColor: "#f5b17c",
      startLine: "Relay 03's Sub-Amp Coil grew legs on a Bureau manifest. Shipping Slip's sitting inside the 24H Diner. Grab it before I drop another mug.",
      startCards: [
        { speaker: "LATE SHIFT", text: "Rough night. Around 1 AM, Dead Air folks ordered decaf, didn't tip, and walked off with Relay 03's Sub-Amp Coil." },
        { speaker: "LATE SHIFT", text: "Without that coil, the coffee shop jukebox sounds like a sad fax machine." },
        { speaker: "LATE SHIFT", text: "Their soggy Shipping Slip is still lying on the back counter inside the 24H Diner. Read where they dumped it." },
      ],
      activeLine: "Grab the Shipping Slip inside the 24H Diner, alert MARINER at Central Pier, and run the harbor buoys to haul up the coil.",
      turnInLine: "Damp, salty, and booming. My favorite kind of soup. Tune Relay 03.",
      turnInCards: [
        { speaker: "LATE SHIFT", text: "Damp, salty, and humming like a freight train. Honestly, best delivery I've had all week." },
        { speaker: "LATE SHIFT", text: "I'll towel it off beside the espresso wand—go tune Relay 03 and shake the mugs off the rack." },
      ],
      steps: [
        {
          type: "item", interiorId: "diner", x: 595, y: 145, art: "paper", label: "Shipping Slip",
          hint: "Read Shipping Slip (24H DINER)",
          prompt: "Read Bureau Shipping Slip",
          doneLine: "Bureau agents dumped Relay 03's Sub-Amp Coil off Central Pier! Alert MARINER to borrow his launch.",
          doneCards: [
            { speaker: "24H Diner", portrait: "archive", text: "A grease-stained Bureau manifest rests beside the napkin dispenser. Two words are circled in red ink: 'DEEP DROP.'" },
            { speaker: "24H Diner", portrait: "archive", text: "Coordinates point straight off Central Pier into Grand Harbor. Go alert MARINER on the pier to borrow a harbor launch!" },
          ],
          remindCards: [
            { speaker: "LATE SHIFT", text: "Slip's inside the 24H Diner right behind me. Back counter, next to the syrup." },
            { speaker: "LATE SHIFT", text: "Grab a look before the fry cook uses it as a coaster." },
          ],
        },
        {
          type: "npc", npc: "MARINER",
          hint: "Alert MARINER (Central Pier)",
          prompt: "Alert MARINER about the dumped coil",
          doneLine: "MARINER: Follow the buoy gates around the islands to reach the coil. Ease off the throttle before tight turns.",
          doneCards: [
            { speaker: "MARINER", text: "Hah! I wondered what splashed off Central Pier before the fog rolled in. Bureau tossed heavy iron in my lane." },
            { speaker: "MARINER", text: "Coil's tied to a bright floating chain out past the harbor buoys, waiting to be dragged back ashore." },
            { speaker: "MARINER", text: "Use the pier marker right here to borrow my Harbor Launch. Thread every buoy gate cleanly and watch tight turns!" },
          ],
          afterCards: [
            { speaker: "MARINER", text: "Harbor Launch is still fueled at Central Pier!" },
            { speaker: "MARINER", text: "Thread every buoy gate around the islands to haul up that Sub-Amp Coil, then drop it with LATE SHIFT." },
          ],
          remindCards: [
            { speaker: "LATE SHIFT", text: "So they chucked it off Central Pier? Go talk to MARINER down at the harbor." },
            { speaker: "LATE SHIFT", text: "He'll lend you a launch so you don't have to swim in wet sneakers." },
          ],
        },
        {
          type: "challenge", kind: "harbor", x: 2265, y: 3380, label: "Harbor Run",
          hint: "Start the Harbor Run at Central Pier",
          prompt: "Start Harbor Run",
          doneLine: "Sub-Amp Coil salvaged! Head north through Meridian Arch to LATE SHIFT at the 24H Diner.",
          doneCards: [
            { speaker: "Central Pier", portrait: "archive", text: "You snag the final buoy line and winch up Relay 03's copper Sub-Amp Coil—barnacle-free and still heavy with low end!" },
            { speaker: "Central Pier", portrait: "archive", text: "Haul it north through Meridian Arch back to LATE SHIFT at the 24H Diner." },
          ],
          remindCards: [
            { speaker: "LATE SHIFT", text: "Launch is waiting right at Central Pier. Run those harbor buoys and fish up my Sub-Amp Coil." },
            { speaker: "LATE SHIFT", text: "Don't drop it in the deep part—my coffee budget won't cover a second one." },
          ],
        },
        {
          type: "turnIn", npc: "LATE SHIFT",
          hint: "Return Sub-Amp Coil → LATE SHIFT",
          prompt: "Give Sub-Amp Coil to LATE SHIFT",
        },
      ],
    },
    {
      stem: "arp", npc: "PIX", interiorId: "arcade",
      door: { x: 4308, y: 1250, label: "SKY ARCADE" },
      itemName: "", itemColor: "#91e9ed",
      startLine: "Total soft-lock! Bureau slapped a rotating cipher onto Relay 04—check the Sync Terminal inside Sky Arcade, Player One!",
      startCards: [
        { speaker: "PIX", text: "Total soft-lock! Bureau hackers flashed a 3-tone rotating cipher straight onto Relay 04!" },
        { speaker: "PIX", text: "Without the handshake key, our arpeggiator is stuck on error-beeps. Zero glitter, maximum cringe." },
        { speaker: "PIX", text: "Log into the Sync Terminal inside Sky Arcade right next to me and scan the lockout trace!" },
      ],
      activeLine: "Check Sky Arcade's Sync Terminal, ask ASTRONOMER where the cipher rides, then record the Night Bus.",
      turnInLine: "Cipher SPEEDRUN complete! Zero static—tune Relay 04 and drop that arp!",
      turnInCards: [
        { speaker: "PIX", text: "NO WAY—you actually sniped all three moving bus tones off the Bureau loop?! World record speedrun!" },
        { speaker: "PIX", text: "Loading the clean key now—jump onto Relay 04 and crank those sparkly 16th-note arps!" },
      ],
      steps: [
        {
          type: "item", interiorId: "arcade", x: 544, y: 162, art: "terminal", label: "Sync Terminal",
          hint: "Inspect Sync Terminal (SKY ARCADE)",
          prompt: "Inspect jammed Sync Terminal",
          doneLine: "Locked behind a 3-tone Bureau cipher! Ask ASTRONOMER at Starlight Observatory—their scope tracks Bureau transmissions.",
          doneCards: [
            { speaker: "Sky Arcade", portrait: "archive", text: "Pixels ripple across the CRT: 'ROTATING KEY — BROADCAST VIA MOBILE RELAY UNIT. NEXT HOP: EASTBOUND.'" },
            { speaker: "Sky Arcade", portrait: "archive", text: "The Bureau's key is literally moving across town. Ask ASTRONOMER up at Starlight Observatory—their dish sees every moving ping!" },
          ],
          remindCards: [
            { speaker: "PIX", text: "Head into Sky Arcade! The jammed Sync Terminal is blinking against the back wall." },
            { speaker: "PIX", text: "Let's figure out where that sneaky rotating cipher is hiding!" },
          ],
        },
        {
          type: "npc", npc: "ASTRONOMER",
          hint: "Ask ASTRONOMER (Observatory)",
          prompt: "Trace Bureau cipher with ASTRONOMER",
          doneLine: "ASTRONOMER: The night bus sends one part of the code at each stop. Record all three parts in Copper Night Market.",
          doneCards: [
            { speaker: "ASTRONOMER", text: "Aha! Our roof scope caught that Bureau ping drifting eastward—it's bolted straight to the roof of the Night Bus." },
            { speaker: "ASTRONOMER", text: "Every time the bus pauses at a Copper Night Market stop, it broadcasts one of the three cipher tones." },
            { speaker: "ASTRONOMER", text: "Head to the Night Bus stop in Copper Night Market, wait inside its signal ring at all three stops, and capture the full key!" },
          ],
          afterCards: [
            { speaker: "ASTRONOMER", text: "Still tracking the Night Bus along Copper Night Market." },
            { speaker: "ASTRONOMER", text: "Stand inside its glowing signal ring at all three stops until each cipher fragment locks in!" },
          ],
          remindCards: [
            { speaker: "PIX", text: "That cipher is mobile! Check in with ASTRONOMER up at Starlight Observatory—their scope spots Bureau signals across the whole skyline." },
            { speaker: "PIX", text: "Bonus points if you spot a shooting star on the way." },
          ],
        },
        {
          type: "challenge", kind: "bus", x: 8020, y: 1560, label: "Night Bus Signal",
          hint: "Track the night bus at Copper Night Market",
          prompt: "Start Night Bus Signal",
          doneLine: "Cipher decoded! Take the hijack key straight back to PIX at Sky Arcade.",
          doneCards: [
            { speaker: "Copper Night Market", portrait: "archive", text: "Tone three locks in cleanly! All three fragments snap together into a sparkling Relay 04 hijack key." },
            { speaker: "Copper Night Market", portrait: "archive", text: "Sprint it back to PIX outside Sky Arcade before the Bureau swaps the schedule!" },
          ],
          remindCards: [
            { speaker: "PIX", text: "Bus stop beacon is east in Copper Night Market! Wait in the Night Bus ring across all three stops." },
            { speaker: "PIX", text: "Capture the key and bring that crispy arp back online!" },
          ],
        },
        {
          type: "turnIn", npc: "PIX",
          hint: "Return cipher key → PIX",
          prompt: "Unlock Relay 04 with PIX",
        },
      ],
    },
    {
      stem: "lead", npc: "CLERK 09", interiorId: "vinyl",
      door: { x: 2250, y: 422, label: "VINYL SHOP" },
      itemName: "", itemColor: "#91adff",
      startLine: "Clerk Vale's jammer suppresses Relay 05 behind Quiet Hours posters. Visit Clara at Saltpine Club; she has counter-stickers prepared.",
      startCards: [
        { speaker: "CLERK 09", text: "Do not be misled by the silence on Clocktower Ridge. Clerk Vale has blanketed the city in Quiet Hours compliance posters." },
        { speaker: "CLERK 09", text: "Each poster serves as a passive relay drain suppressing Relay 05. It is exceedingly tedious." },
        { speaker: "CLERK 09", text: "Travel southwest to Saltpine Reserve and meet Clara at the Club Gazebo. She printed crisp counter-stickers." },
      ],
      activeLine: "Get counter-stickers from Clara at Saltpine Reserve, tag three Quiet Hours posters, then challenge CLERK VALE in Copper Night Market.",
      turnInLine: "The static has cleared entirely. Excellent work. Tune Relay 05 to restore the lead.",
      turnInCards: [
        { speaker: "CLERK 09", text: "The static has dissipated entirely, and Clerk Vale's clipboard has retreated east. Most satisfactory." },
        { speaker: "CLERK 09", text: "Relay 05 is now powered. Step forward and restore our lead melody." },
      ],
      steps: [
        {
          type: "npc", npc: "Clara",
          hint: "Visit Clara (Saltpine Reserve)",
          prompt: "Get counter-stickers from Clara",
          doneLine: "Clara: Fresh 00.00 FM stickers! Start with our Club Gazebo poster right here, then tag two more to draw Clerk Vale out!",
          doneCards: [
            { speaker: "Clara", text: "Finally! The whole Saltpine neighborhood's been grumbling ever since the Bureau taped those awful Quiet Hours flyers over our music board." },
            { speaker: "Clara", text: "I stayed up late screen-printing holographic 00.00 FM counter-stickers. Waterproof, loud, and impossible to peel cleanly!" },
            { speaker: "Clara", text: "Slap one over our Club Gazebo poster first, then tag two more across the city. Vale will HAVE to show his face!" },
          ],
          afterCards: [
            { speaker: "Clara", text: "Got plenty more stickers if you need 'em! Rip and tag three Quiet Hours posters total." },
            { speaker: "Clara", text: "Once the neighborhood wakes up, Clerk Vale is sure to sprint straight into Copper Night Market!" },
          ],
          remindCards: [
            { speaker: "CLERK 09", text: "You must visit Clara at Saltpine Reserve southwest of the main avenues. She holds the counter-stickers." },
            { speaker: "CLERK 09", text: "We cannot silence Clerk Vale with polite correspondence alone." },
          ],
        },
        {
          type: "posters", count: 3,
          hint: "Tag Quiet Hours posters",
          prompt: "Tag 3 Quiet Hours posters",
          doneLine: "Three posters tagged. Listeners know where to tune in. Find CLERK VALE in Copper Night Market.",
          doneCards: [
            { speaker: "00.00 FM Signal", portrait: "dj", text: "BOOM! Three Quiet Hours posters ripped down and gleaming with fresh 00.00 FM vinyl!" },
            { speaker: "00.00 FM Signal", portrait: "dj", text: "Listeners are flooding the dial—and a furious Clerk Vale just set up his portable jammer in Copper Night Market. Go confront him!" },
          ],
          remindCards: [
            { speaker: "CLERK 09", text: "You possess the stickers. Now cover three Bureau Quiet Hours posters across the city." },
            { speaker: "CLERK 09", text: "Once listeners rally, Clerk Vale will emerge in Copper Night Market." },
          ],
        },
        {
          type: "challenge", kind: "skirmish", x: 8080, y: 1530, label: "Signal Skirmish",
          rivalNpc: { name: "CLERK VALE", portrait: "vale", color: "#ffbd59", coat: "#2c2836", sprite: "jammer", vehicle: "jammer" },
          hint: "Face CLERK VALE (Copper Market)",
          prompt: "Confront CLERK VALE",
          preRaceCards: [
            { speaker: "CLERK VALE", portrait: "vale", text: "To protect the city from noise devastation—and enforce decibels under 42!" },
            { speaker: "CLERK VALE", portrait: "vale", text: "You defaced three notarized Quiet Hours posters! Do you have ANY idea how long those laminators took to warm up?!" },
            { speaker: "CLERK VALE", portrait: "vale", doneLabel: "BATTLE!", text: "No getaway car this time—beat my portable Bureau jammer note-for-note right here in Copper Night Market!" },
          ],
          winCards: [
            { speaker: "CLERK VALE", portrait: "vale", text: "Agh! My jammer shorted out! Too much unlicensed funk! Stop harmonizing like that!" },
            { speaker: "CLERK VALE", portrait: "vale", text: "Market relay is yours—just wait until Inspector Mute hears about this!!", fx: "flee" },
          ],
          loseCards: [
            { speaker: "CLERK VALE", portrait: "vale", text: "Denied! Form 12-B mandates clean echo accuracy before we unmute Copper Market!" },
            { speaker: "CLERK VALE", portrait: "vale", text: "Step back up whenever you're brave enough for a rematch." },
          ],
          doneLine: "Vale switched off the market jammer. Tell CLERK 09 on Clocktower Ridge.",
          remindCards: [
            { speaker: "CLERK 09", text: "Clerk Vale has deployed a portable jammer in Copper Night Market. Do not let him intimidate you with forms." },
            { speaker: "CLERK 09", text: "Defeat his Signal Skirmish and return to Clocktower Ridge." },
          ],
        },
        {
          type: "turnIn", npc: "CLERK 09",
          hint: "Report back → CLERK 09",
          prompt: "Tell CLERK 09 the airwaves are clear",
        },
      ],
    },
  ];

  // Handcrafted top-down cozy room interiors (entered via glowing building doorways!)
  const INTERIORS = {
    metro: {
      id: "metro", name: "Metro Ticket Hall", color: "#d4ee91",
      w: 660, h: 420, floor: "#1c2424", floorAlt: "#232e2c", wall: "#111717",
      exit: { x: 330, y: 392 }, spawn: { x: 330, y: 340 },
      item: { x: 525, y: 125, name: "Brass Fuse", color: "#d4ee91" },
      props: [
        { kind: "counter", x: 90, y: 95, w: 180, h: 48, c: "#3c4d44", label: "TICKETS" },
        { kind: "gate", x: 140, y: 245, w: 380, h: 20, c: "#d4ee91" },
        { kind: "bench", x: 110, y: 320, w: 96, h: 24 },
        { kind: "bench", x: 454, y: 320, w: 96, h: 24 },
        { kind: "board", x: 240, y: 22, w: 180, h: 28, c: "#d4ee91", label: "NEXT TRAIN: 00:02" },
        { kind: "locker", x: 500, y: 95, w: 72, h: 46, c: "#344a3c" },
      ],
    },
    wash: {
      id: "wash", name: "Wash & Spin 24H", color: "#ff85bc",
      w: 660, h: 420, floor: "#281c36", floorAlt: "#312242", wall: "#170f21",
      exit: { x: 330, y: 392 }, spawn: { x: 330, y: 340 },
      item: { x: 545, y: 118, name: "Warm Tube", color: "#ff85bc" },
      props: [
        { kind: "washer", x: 95, y: 95, w: 58, h: 52, c: "#ff85bc" },
        { kind: "washer", x: 165, y: 95, w: 58, h: 52, c: "#ff85bc" },
        { kind: "washer", x: 235, y: 95, w: 58, h: 52, c: "#91e9ed" },
        { kind: "washer", x: 305, y: 95, w: 58, h: 52, c: "#ff85bc" },
        { kind: "table", x: 170, y: 235, w: 210, h: 46, c: "#4e3c5c", label: "FOLDING" },
        { kind: "vending", x: 55, y: 245, w: 46, h: 66, c: "#91e9ed" },
        { kind: "locker", x: 515, y: 95, w: 68, h: 46, c: "#5e3352" },
      ],
    },
    diner: {
      id: "diner", name: "Overpass 24H Diner", color: "#f5b17c",
      w: 680, h: 420, floor: "#2c222b", floorAlt: "#3c2f37", wall: "#1a1218",
      exit: { x: 340, y: 392 }, spawn: { x: 340, y: 340 },
      item: { x: 535, y: 105, name: "Sub-Amp Coil", color: "#f5b17c" },
      props: [
        { kind: "counter", x: 160, y: 145, w: 360, h: 44, c: "#593836", label: "COFFEE · PIE" },
        { kind: "booth", x: 56, y: 230, w: 72, h: 90, c: "#9c4154" },
        { kind: "booth", x: 552, y: 230, w: 72, h: 90, c: "#9c4154" },
        { kind: "jukebox", x: 64, y: 95, w: 56, h: 52, c: "#f5b17c" },
        { kind: "board", x: 245, y: 22, w: 190, h: 28, c: "#f5b17c", label: "SPECIAL: MIDNIGHT COFFEE" },
        { kind: "locker", x: 505, y: 80, w: 70, h: 44, c: "#543a30" },
      ],
    },
    arcade: {
      id: "arcade", name: "Sky Arcade", color: "#91e9ed",
      w: 680, h: 420, floor: "#141f33", floorAlt: "#1a2842", wall: "#0c1321",
      exit: { x: 340, y: 392 }, spawn: { x: 340, y: 340 },
      item: { x: 540, y: 118, name: "Prism Chip", color: "#91e9ed" },
      props: [
        { kind: "cabinet", x: 86, y: 96, w: 52, h: 58, c: "#ff85bc" },
        { kind: "cabinet", x: 152, y: 96, w: 52, h: 58, c: "#91e9ed" },
        { kind: "cabinet", game: "tape-runner", x: 218, y: 96, w: 52, h: 58, c: "#d4ee91" },
        { kind: "cabinet", x: 284, y: 96, w: 52, h: 58, c: "#c2a8ff" },
        { kind: "counter", x: 180, y: 255, w: 220, h: 40, c: "#263d59", label: "PRIZES" },
        { kind: "board", x: 240, y: 22, w: 200, h: 28, c: "#91e9ed", label: "HIGH SCORE: 00.00 FM" },
        { kind: "locker", x: 510, y: 96, w: 68, h: 46, c: "#22465c" },
      ],
    },
    vinyl: {
      id: "vinyl", name: "Clocktower Vinyl Shop", color: "#91adff",
      w: 660, h: 420, floor: "#28202c", floorAlt: "#332836", wall: "#16111a",
      exit: { x: 330, y: 392 }, spawn: { x: 330, y: 340 },
      item: { x: 530, y: 120, name: "Gold Stylus", color: "#91adff" },
      props: [
        { kind: "crates", x: 85, y: 185, w: 120, h: 46, c: "#694a3d", label: "FUNK / JAZZ" },
        { kind: "crates", x: 250, y: 185, w: 140, h: 46, c: "#54405e", label: "HYPERPOP" },
        { kind: "crates", x: 85, y: 265, w: 120, h: 46, c: "#3f4d63", label: "AMBIENT" },
        { kind: "turntable", x: 120, y: 92, w: 160, h: 48, c: "#91adff" },
        { kind: "board", x: 230, y: 22, w: 200, h: 28, c: "#91adff", label: "NOW SPINNING: SIDE B" },
        { kind: "locker", x: 498, y: 96, w: 72, h: 46, c: "#353f6e" },
      ],
    },
  };

  // World expansion pass: shift the entire handcrafted 5600×4000 core cleanly into the
  // heart of a massive 9200×6200 coastal metropolis (~2.55× area!), then add outer
  // neighborhoods, Highland Pkwy, Cargo Docks, East Midtown, 5 bridges, 3 islands & 8-stop metro!
  const DX = 1800, DY = 1100;
  WORLD.w = 9200; WORLD.h = 6200;
  const shiftXY = (o) => { o.x += DX; o.y += DY; };
  const shiftSeg = (o) => { o.x1 += DX; o.y1 += DY; o.x2 += DX; o.y2 += DY; };
  shiftXY(SPAWN);
  shiftXY(PIER);
  shiftXY(ISLAND);
  ISLAND.id = "island"; ISLAND.name = "Lighthouse Island"; ISLAND.bridgeX = 2736 + DX; ISLAND.bridgeW = 128;
  shiftXY(LIGHTHOUSE);
  shiftXY(PARK_COURT);
  shiftXY(FOUNTAIN);
  shiftXY(AMPHITHEATER);
  shiftXY(OBSERVATORY_SCOPE);
  shiftXY(TOWER);
  shiftXY(SECRET_CASSETTE);
  shiftXY(PLAYER_CAR_START);
  shiftXY(PLAYER_BOAT_START);
  shiftXY(CAT);
  const RAILYARD = { x: 365 + DX, y: 1900 + DY };

  for (const arr of [STAIRS, BRIDGES, CROSSWALKS, PLAZAS, BUILDINGS, SUBWAY_PORTALS, FIELD_TAPES,
    LAMPS, TREES, BENCHES, PROPS, VENDING, CANOPY_ZONES, LIGHT_SHAFTS, PUDDLES, BOATS, NPCS,
    SHRINE_ARCHES]) arr.forEach(shiftXY);
  for (const d of DISTRICTS) { shiftXY(d); if (d.booth) shiftXY(d.booth); }
  for (const r of ROADS) {
    if (r.orient === "h") { r.x = 0; r.w = WORLD.w; r.y += DY; }
    else { r.x += DX; r.y += DY; }
  }
  // Extend core vertical arterial roads cleanly to top of Highlands & Canal seawall
  const newRIDGE_Y = RIDGE_Y + DY;
  const newCANAL_Y = CANAL_Y + DY;
  for (const r of ROADS) {
    if (r.orient === "v") {
      if (r.name === "MERIDIAN BLVD" || r.name === "HARBOR AVE" || r.name === "RIM DR") { r.y = 0; r.h = newCANAL_Y; }
      else { r.y = newRIDGE_Y + RIDGE_H; r.h = newCANAL_Y - r.y; }
    }
  }
  for (const tr of TRAIN_TRACKS) { tr.y += DY; tr.x0 += DX; tr.x1 += DX; }
  TRAIN_TRACKS[1].x0 = 240; TRAIN_TRACKS[1].x1 = WORLD.w - 240;
  for (const p of PEDESTRIANS) { p.x0 += DX; p.y0 += DY; p.x1 += DX; p.y1 += DY; }
  for (const c of CARS) { c.x += DX; c.y += DY; }
  for (const q of QUESTS) {
    shiftXY(q.door);
    for (const s of q.steps) if (s.type === "outdoor" || s.type === "challenge") shiftXY(s);
  }
  for (const arr of [CABLES, STRING_LIGHTS]) arr.forEach(shiftSeg);
  // Widen core boardwalk plaza across the whole seafront
  const boardwalk = PLAZAS.find((p) => p.style === "promenade");
  if (boardwalk) { boardwalk.x = 240; boardwalk.w = WORLD.w - 480; }
  // Stretch core Harbor Bridge & East Rim Bridge cleanly to the south edge of the 9200×6200 harbor
  BRIDGES[0].h = WORLD.h - BRIDGES[0].y - 20;
  BRIDGES[2].h = WORLD.h - BRIDGES[2].y - 20;

  // Two brand-new coastal islands connected by West Dock Bridge & East Cove Bridge!
  const WEST_ISLE = { id: "west_isle", name: "West Lantern Atoll", x: 960, y: 5440, w: 520, h: 360, bridgeX: 1156, bridgeW: 128 };
  const EAST_ISLE = { id: "east_isle", name: "East Soundbar Isle", x: 7720, y: 5440, w: 520, h: 360, bridgeX: 7916, bridgeW: 128 };
  const ISLANDS = [ISLAND, WEST_ISLE, EAST_ISLE];
  BRIDGES.push(
    { x: 1156, y: newCANAL_Y - 30, w: 128, h: 1280, name: "West Dock Bridge" },
    { x: 7916, y: newCANAL_Y - 30, w: 128, h: 1280, name: "East Cove Bridge" }
  );

  // Two new cliff staircases serving West Highlands & East Highlands
  STAIRS.push(
    { x: 1160, y: newRIDGE_Y - 12, w: 120, h: RIDGE_H + 24 },
    { x: 7920, y: newRIDGE_Y - 12, w: 120, h: RIDGE_H + 24 }
  );

  // New outer boulevards & North Highland Skyway!
  ROADS.push(
    { x: 0, y: 580, w: WORLD.w, h: 108, orient: "h", name: "HIGHLAND PKWY" },
    { x: 520, y: newRIDGE_Y + RIDGE_H, w: 104, h: newCANAL_Y - (newRIDGE_Y + RIDGE_H), orient: "v", name: "DOCKYARD AVE" },
    { x: 1168, y: 0, w: 104, h: newCANAL_Y, orient: "v", name: "CANNERY WAY" },
    { x: 7928, y: 0, w: 104, h: newCANAL_Y, orient: "v", name: "MIDTOWN AVE" },
    { x: 8580, y: newRIDGE_Y + RIDGE_H, w: 104, h: newCANAL_Y - (newRIDGE_Y + RIDGE_H), orient: "v", name: "SUNSET LOOP" }
  );

  // Outer districts so the top-bar chip tracks every corner of the expanded region
  DISTRICTS.push(
    { id: "highlands", name: "North Highlands", color: "#b8c9ff", x: 4600, y: 560, r: 920 },
    { id: "west_hi", name: "Highland Grove", color: "#f7a8c4", x: 1620, y: 640, r: 780 },
    { id: "east_hi", name: "Starlight Heights", color: "#9fd6ff", x: 7600, y: 640, r: 780 },
    { id: "docks", name: "West Cargo Docks", color: "#e8a87c", x: 900, y: 3120, r: 840 },
    { id: "midtown", name: "East Midtown", color: "#b38eff", x: 8300, y: 3120, r: 840 },
    { id: "west_isle", name: "West Lantern Atoll", color: "#ffcf87", x: 1220, y: 5620, r: 420 },
    { id: "east_isle", name: "East Soundbar Isle", color: "#80f0d8", x: 7980, y: 5620, r: 420 }
  );

  // Plazas across the new outer districts & islands
  PLAZAS.push(
    { x: 120, y: 2220, w: 360, h: 410, color: "#1d1b2b", border: "#52463a", style: "tile" },
    { x: 660, y: 2220, w: 460, h: 410, color: "#211b2a", border: "#66483d", style: "brick" },
    { x: 1310, y: 2220, w: 440, h: 410, color: "#1d1e30", border: "#48526e", style: "tile" },
    { x: 660, y: 2840, w: 460, h: 420, color: "#1f1a2c", border: "#5c4242", style: "tile" },
    { x: 1310, y: 3480, w: 440, h: 440, color: "#1c2233", border: "#3d5e75", style: "plaza" },
    { x: 7440, y: 2220, w: 440, h: 410, color: "#191c33", border: "#4e3f78", style: "plaza" },
    { x: 8070, y: 2220, w: 470, h: 410, color: "#1a2433", border: "#396178", style: "tile" },
    { x: 7440, y: 2840, w: 440, h: 420, color: "#1c2829", border: "#386359", style: "park" },
    { x: 8070, y: 3480, w: 470, h: 440, color: "#221a35", border: "#684478", style: "plaza" },
    { x: 2260, y: 120, w: 1120, h: 390, color: "#1a2430", border: "#475c70", style: "park" },
    { x: 5820, y: 120, w: 1120, h: 390, color: "#182138", border: "#425982", style: "plaza" },
    { x: 4000, y: 140, w: 1200, h: 360, color: "#1c2236", border: "#5a6394", style: "plaza" },
    { x: WEST_ISLE.x, y: WEST_ISLE.y, w: WEST_ISLE.w, h: WEST_ISLE.h, color: "#1f232e", border: "#7a6654", style: "park" },
    { x: EAST_ISLE.x, y: EAST_ISLE.y, w: EAST_ISLE.w, h: EAST_ISLE.h, color: "#16262f", border: "#44787a", style: "park" }
  );

  // Outer skyline buildings — packed, colorful, strictly clear of roads, stairs & secret north alley!
  const outerBuildings = [
    // North Highlands row (y: 120..440, clear of HIGHLAND PKWY y: 580..688!)
    { x: 260, y: 150, w: 320, h: 250, roof: "#211d3a", wall: "#18142e", accent: "#f7a8c4", hgt: 66, kind: "apartment" },
    { x: 660, y: 150, w: 360, h: 260, roof: "#231e3d", wall: "#1a1530", accent: "#91adff", hgt: 74, kind: "tower", sign: "PEAK" },
    { x: 1440, y: 160, w: 300, h: 240, roof: "#1f2438", wall: "#161a2b", accent: "#8ee6a8", hgt: 60, kind: "apartment" },
    { x: 1840, y: 150, w: 320, h: 250, roof: "#241d3a", wall: "#1b142e", accent: "#f7a8c4", hgt: 68, kind: "tower", sign: "GROVE" },
    { x: 3480, y: 150, w: 320, h: 260, roof: "#221f40", wall: "#181633", accent: "#91adff", hgt: 72, kind: "apartment" },
    { x: 4060, y: 170, w: 280, h: 220, roof: "#251f42", wall: "#1b1634", accent: "#91e9ed", hgt: 70, kind: "tower", sign: "SKYLINE" },
    { x: 4860, y: 170, w: 280, h: 220, roof: "#231e3f", wall: "#191532", accent: "#ff85bc", hgt: 70, kind: "tower", sign: "LOUNGE" },
    { x: 5400, y: 150, w: 320, h: 260, roof: "#1e223d", wall: "#15182e", accent: "#9fd6ff", hgt: 74, kind: "apartment" },
    { x: 7040, y: 150, w: 320, h: 250, roof: "#20203b", wall: "#17162e", accent: "#91e9ed", hgt: 68, kind: "tower", sign: "ZENITH" },
    { x: 7460, y: 160, w: 340, h: 240, roof: "#231d3c", wall: "#19142f", accent: "#c2a8ff", hgt: 62, kind: "apartment" },
    { x: 8160, y: 150, w: 340, h: 260, roof: "#1c223c", wall: "#13182e", accent: "#9fd6ff", hgt: 76, kind: "tower", sign: "ORBIT" },
    { x: 8600, y: 150, w: 340, h: 250, roof: "#221c3a", wall: "#18132d", accent: "#ff85bc", hgt: 64, kind: "apartment" },

    // North Highlands mid-band (y: 780..1040, clear of HIGHLAND PKWY 580..688 & secret alley 4500..4700!)
    { x: 260, y: 800, w: 320, h: 240, roof: "#221c3a", wall: "#18132d", accent: "#f7a8c4", hgt: 56, kind: "apartment" },
    { x: 680, y: 800, w: 360, h: 240, roof: "#1f243a", wall: "#161a2c", accent: "#91e9ed", hgt: 64, kind: "tower" },
    { x: 1440, y: 800, w: 300, h: 240, roof: "#241d38", wall: "#1b142c", accent: "#ffbd80", hgt: 58, kind: "bodega", sign: "ROAST" },
    { x: 1860, y: 800, w: 340, h: 240, roof: "#211e3c", wall: "#17152e", accent: "#d4ee91", hgt: 60, kind: "apartment" },
    { x: 2300, y: 800, w: 360, h: 240, roof: "#251f40", wall: "#1c1633", accent: "#91adff", hgt: 68, kind: "tower", sign: "CREST" },
    { x: 3020, y: 800, w: 340, h: 240, roof: "#1e213a", wall: "#15172d", accent: "#91e9ed", hgt: 62, kind: "apartment" },
    { x: 3500, y: 800, w: 360, h: 240, roof: "#231e3d", wall: "#191530", accent: "#c2a8ff", hgt: 68, kind: "tower" },
    { x: 5340, y: 800, w: 360, h: 240, roof: "#211e3b", wall: "#17152e", accent: "#ff85bc", hgt: 66, kind: "tower" },
    { x: 5820, y: 800, w: 340, h: 240, roof: "#1f223a", wall: "#16182c", accent: "#9fd6ff", hgt: 60, kind: "apartment" },
    { x: 6560, y: 800, w: 360, h: 240, roof: "#241d3c", wall: "#1b142f", accent: "#8ee6a8", hgt: 64, kind: "apartment" },
    { x: 7040, y: 800, w: 360, h: 240, roof: "#1e223d", wall: "#15182f", accent: "#91adff", hgt: 68, kind: "tower", sign: "VISTA" },
    { x: 7480, y: 800, w: 340, h: 240, roof: "#231d3a", wall: "#19142c", accent: "#f5b17c", hgt: 56, kind: "bodega", sign: "TEA" },
    { x: 8160, y: 800, w: 340, h: 240, roof: "#201e3b", wall: "#17152e", accent: "#9fd6ff", hgt: 64, kind: "tower" },
    { x: 8600, y: 800, w: 340, h: 240, roof: "#241d3b", wall: "#1b142e", accent: "#ff85bc", hgt: 58, kind: "apartment" },

    // North Highlands lower flank (y: 1240..1530, east & west of core terrace!)
    { x: 260, y: 1240, w: 320, h: 240, roof: "#211c38", wall: "#17132b", accent: "#f7a8c4", hgt: 54, kind: "apartment" },
    { x: 680, y: 1240, w: 360, h: 240, roof: "#241f3e", wall: "#1b1630", accent: "#91adff", hgt: 62, kind: "tower" },
    { x: 1400, y: 1240, w: 360, h: 240, roof: "#201d39", wall: "#17142c", accent: "#8ee6a8", hgt: 58, kind: "apartment" },
    { x: 7460, y: 1240, w: 360, h: 240, roof: "#1f203b", wall: "#16172d", accent: "#91e9ed", hgt: 62, kind: "tower" },
    { x: 8160, y: 1240, w: 340, h: 240, roof: "#241e3c", wall: "#1a152f", accent: "#c2a8ff", hgt: 60, kind: "apartment" },
    { x: 8600, y: 1240, w: 340, h: 240, roof: "#211c39", wall: "#17132c", accent: "#f5b17c", hgt: 56, kind: "apartment" },

    // West Cargo Docks & Industrial Lofts (x: 120..1760, y: 2220..3880 — clear of DOCKYARD 520..624 & CANNERY 1168..1272!)
    { x: 140, y: 2260, w: 300, h: 120, roof: "#3b2330", wall: "#291620", accent: "#ff85bc", hgt: 38, kind: "container" },
    { x: 140, y: 2440, w: 300, h: 120, roof: "#1e343a", wall: "#132328", accent: "#91e9ed", hgt: 38, kind: "container" },
    { x: 680, y: 2250, w: 400, h: 155, roof: "#271e30", wall: "#1d1524", accent: "#e8c47c", hgt: 52, kind: "bodega", sign: "FREIGHT" },
    { x: 680, y: 2450, w: 400, h: 145, roof: "#211d38", wall: "#17142b", accent: "#d4ee91", hgt: 58, kind: "tower" },
    { x: 1330, y: 2250, w: 390, h: 165, roof: "#231b36", wall: "#191229", accent: "#f5b17c", hgt: 56, kind: "apartment" },
    { x: 1330, y: 2460, w: 390, h: 145, roof: "#1c2638", wall: "#121a29", accent: "#91e9ed", hgt: 50, kind: "bodega", sign: "DOCKS" },
    { x: 140, y: 2860, w: 300, h: 200, roof: "#231c36", wall: "#191329", accent: "#e8c47c", hgt: 62, kind: "tower" },
    { x: 140, y: 3110, w: 300, h: 160, roof: "#382f22", wall: "#261f16", accent: "#ffbd80", hgt: 36, kind: "container" },
    { x: 680, y: 2860, w: 400, h: 170, roof: "#251c39", wall: "#1b132b", accent: "#ff85bc", hgt: 60, kind: "apartment" },
    { x: 680, y: 3080, w: 400, h: 160, roof: "#211c36", wall: "#17132a", accent: "#f5b17c", hgt: 48, kind: "ramen", sign: "WHARF" },
    { x: 1330, y: 2860, w: 390, h: 200, roof: "#1f243a", wall: "#161a2c", accent: "#91e9ed", hgt: 66, kind: "tower", sign: "CRANE" },
    { x: 1330, y: 3110, w: 390, h: 155, roof: "#231c37", wall: "#19132a", accent: "#d4ee91", hgt: 52, kind: "apartment" },
    { x: 140, y: 3490, w: 300, h: 200, roof: "#201b36", wall: "#161229", accent: "#91adff", hgt: 64, kind: "apartment" },
    { x: 140, y: 3730, w: 300, h: 160, roof: "#1e343a", wall: "#132328", accent: "#91e9ed", hgt: 36, kind: "container" },
    { x: 680, y: 3490, w: 400, h: 210, roof: "#241d38", wall: "#1a142c", accent: "#e8c47c", hgt: 62, kind: "tower", sign: "SILO" },
    { x: 680, y: 3740, w: 400, h: 160, roof: "#271d36", wall: "#1c1329", accent: "#ff85bc", hgt: 46, kind: "bodega", sign: "MARKET" },
    { x: 1330, y: 3490, w: 390, h: 195, roof: "#221b37", wall: "#18122a", accent: "#ffbd80", hgt: 58, kind: "apartment" },
    { x: 1330, y: 3730, w: 390, h: 160, roof: "#1e2638", wall: "#141b29", accent: "#79d8f0", hgt: 48, kind: "ramen", sign: "OYSTER" },

    // East Neon Midtown (x: 7440..9060, y: 2220..3880 — clear of MIDTOWN 7928..8032 & SUNSET 8580..8684!)
    { x: 7460, y: 2250, w: 390, h: 170, roof: "#231c3d", wall: "#191330", accent: "#c2a8ff", hgt: 136, kind: "skyscraper", sign: "CLUB" },
    { x: 7460, y: 2460, w: 390, h: 145, roof: "#1c263b", wall: "#121a2c", accent: "#91e9ed", hgt: 56, kind: "arcade", sign: "NEON" },
    { x: 8100, y: 2250, w: 400, h: 175, roof: "#211d3c", wall: "#17142e", accent: "#ff85bc", hgt: 152, kind: "skyscraper", sign: "APEX" },
    { x: 8100, y: 2470, w: 400, h: 145, roof: "#241d3a", wall: "#1a142d", accent: "#f5b17c", hgt: 54, kind: "ramen", sign: "SUSHI" },
    { x: 8740, y: 2260, w: 300, h: 320, roof: "#201c3a", wall: "#16132d", accent: "#b38eff", hgt: 68, kind: "apartment" },
    { x: 7460, y: 2860, w: 390, h: 185, roof: "#1a2838", wall: "#111c29", accent: "#8ee6a8", hgt: 58, kind: "apartment" },
    { x: 7460, y: 3090, w: 390, h: 160, roof: "#261c3d", wall: "#1c1330", accent: "#c2a8ff", hgt: 140, kind: "skyscraper", sign: "PULSE" },
    { x: 8100, y: 2860, w: 400, h: 190, roof: "#221e3e", wall: "#181531", accent: "#91adff", hgt: 148, kind: "skyscraper", sign: "TOWER" },
    { x: 8100, y: 3095, w: 400, h: 155, roof: "#261c38", wall: "#1c132b", accent: "#ff85bc", hgt: 50, kind: "bodega", sign: "BAR" },
    { x: 8740, y: 2870, w: 300, h: 340, roof: "#1e223a", wall: "#15182c", accent: "#91e9ed", hgt: 126, kind: "skyscraper" },
    { x: 7460, y: 3490, w: 390, h: 195, roof: "#251d3d", wall: "#1b142f", accent: "#c2a8ff", hgt: 128, kind: "skyscraper", sign: "ECHO" },
    { x: 7460, y: 3730, w: 390, h: 160, roof: "#1f2438", wall: "#161a2b", accent: "#80f0d8", hgt: 52, kind: "bodega", sign: "CAFE" },
    { x: 8100, y: 3490, w: 400, h: 195, roof: "#231d3c", wall: "#19142e", accent: "#f5b17c", hgt: 66, kind: "apartment" },
    { x: 8100, y: 3730, w: 400, h: 160, roof: "#1b2438", wall: "#12192b", accent: "#91e9ed", hgt: 54, kind: "vinyl", sign: "DUB" },
    { x: 8740, y: 3490, w: 300, h: 380, roof: "#201b38", wall: "#16122b", accent: "#ff85bc", hgt: 64, kind: "apartment" },

    // Coastal island cottages
    { x: 1030, y: 5535, w: 120, h: 90, roof: "#2f2336", wall: "#211726", accent: "#ffcf87", hgt: 34, kind: "bodega", sign: "BOAT" },
    { x: 8050, y: 5535, w: 120, h: 90, roof: "#1a2f36", wall: "#112126", accent: "#80f0d8", hgt: 34, kind: "bodega", sign: "BAR" },
  ];
  BUILDINGS.push(...outerBuildings);

  // Expand Subway Loop to an 8-station ring spanning the entire 9200×6200 metropolis!
  SUBWAY_PORTALS.forEach((p) => {
    if (p.id === "sub-nw") p.to = "sub-w";
    if (p.id === "sub-n") p.to = "sub-hi";
    if (p.id === "sub-ne") p.to = "sub-e";
  });
  SUBWAY_PORTALS.push(
    { id: "sub-w", name: "West Cargo Station", x: 1410, y: 3320, r: 30, color: "#e8a87c", to: "sub-sw" },
    { id: "sub-hi", name: "North Highlands", x: 4600, y: 460, r: 30, color: "#b8c9ff", to: "sub-ne" },
    { id: "sub-e", name: "East Midtown", x: 7780, y: 3320, r: 30, color: "#b38eff", to: "sub-se" }
  );

  // Fix ring order cleanly: sub-nw -> sub-n -> sub-hi -> sub-ne -> sub-e -> sub-se -> sub-sw -> sub-w -> sub-nw
  const ringOrder = ["sub-nw", "sub-n", "sub-hi", "sub-ne", "sub-e", "sub-se", "sub-sw", "sub-w"];
  for (let i = 0; i < ringOrder.length; i++) {
    const cur = SUBWAY_PORTALS.find((p) => p.id === ringOrder[i]);
    if (cur) cur.to = ringOrder[(i + 1) % ringOrder.length];
  }

  // Extra moored boats spread across the huge 9200×1920 harbor (clear of all 5 bridges & 3 islands!)
  BOATS.push(
    { x: 520, y: 4620, angle: 0.06, c: "#ffcf87", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 1760, y: 4860, angle: -0.05, c: "#e8a87c", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 2240, y: 5620, angle: 0.04, c: "#91e9ed", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 3480, y: 5480, angle: -0.06, c: "#ff85bc", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 5460, y: 5520, angle: 0.05, c: "#d4ee91", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 6780, y: 4880, angle: -0.04, c: "#b38eff", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 7340, y: 5580, angle: 0.07, c: "#80f0d8", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 8540, y: 4720, angle: -0.05, c: "#ff85bc", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 4600, y: 5560, angle: 0.02, c: "#ffe5a3", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 320, y: 5760, angle: 0.06, c: "#79d8f0", ox: 0, oy: 0, vx: 0, vy: 0 }
  );

  // Outer traffic, pedestrians, trees, lamps, benches, string lights & local NPCs
  CARS.push(
    { y: 612, dir: 1, speed: 230, x: 900, color: "#b8c9ff", kind: "sedan" },
    { y: 612, dir: 1, speed: 230, x: 3600, color: "#f7a8c4", kind: "van" },
    { y: 612, dir: 1, speed: 230, x: 6800, color: "#91e9ed", kind: "taxi" },
    { y: 656, dir: -1, speed: 245, x: 2400, color: "#ffe5a3", kind: "sedan" },
    { y: 656, dir: -1, speed: 245, x: 5600, color: "#ff85bc", kind: "van" },
    { y: 656, dir: -1, speed: 245, x: 8200, color: "#d4ee91", kind: "taxi" },
    { y: 4014, dir: 1, speed: 340, x: 420, color: "#e8a87c", kind: "van" },
    { y: 4072, dir: -1, speed: 370, x: 8600, color: "#b38eff", kind: "sedan" },
    { y: 2712, dir: 1, speed: 195, x: 950, color: "#ffd86b", kind: "taxi" },
    { y: 2768, dir: -1, speed: 205, x: 8150, color: "#80f0d8", kind: "sedan" },
    { y: 3356, dir: 1, speed: 200, x: 7600, color: "#ff85bc", kind: "van" },
    { y: 2110, dir: 1, speed: 210, x: 8400, color: "#91adff", kind: "sedan" }
  );

  PEDESTRIANS.push(
    { x0: 680, y0: 4180, x1: 1850, y1: 4180, speed: 44, t: 0.2, color: "#e8a87c", coat: "#453028" },
    { x0: 7200, y0: 4180, x1: 8500, y1: 4180, speed: 46, t: 0.5, color: "#b38eff", coat: "#34244f", umb: true },
    { x0: 2560, y0: 460, x1: 3300, y1: 460, speed: 38, t: 0.3, color: "#f7a8c4", coat: "#4a243b" },
    { x0: 5900, y0: 460, x1: 6840, y1: 460, speed: 40, t: 0.7, color: "#9fd6ff", coat: "#22304f", umb: true },
    { x0: 1020, y0: 5720, x1: 1410, y1: 5720, speed: 32, t: 0.4, color: "#ffcf87", coat: "#423421" },
    { x0: 7780, y0: 5720, x1: 8180, y1: 5720, speed: 34, t: 0.6, color: "#80f0d8", coat: "#1d3d3c" },
    { x0: 700, y0: 2625, x1: 1080, y1: 2625, speed: 36, t: 0.1, color: "#e8a87c", coat: "#422b26" },
    { x0: 7490, y0: 2625, x1: 7850, y1: 2625, speed: 38, t: 0.8, color: "#c2a8ff", coat: "#2e224a" },
    { x0: 8130, y0: 3450, x1: 8510, y1: 3450, speed: 40, t: 0.3, color: "#ff85bc", coat: "#472540", umb: true }
  );

  NPCS.push(
    {
      name: "DOCKMASTER", x: 1480, y: 3410, color: "#e8a87c", coat: "#453024",
      voice: {
        goal: "Clear six overdue container loads before the sunrise shift change.",
        quirks: "Barking manifest-checklist fragments; tonnage & crane slang.",
        worldview: "Sick of Bureau crates jammed with 'quiet equipment' clogging the pier.",
      },
      line: "Six crates overdue. Cranes run half-time. Cruiser waits along the coast.",
      lines: [
        "Six crates overdue. Cranes run half-time. Cruiser waits along the coast.",
        "Manifest says 'soundproofing.' Boxes weigh half a ton. Don't buy it.",
        "Clear the berth. Watch the boom. Next shift's breathing down my neck.",
      ],
      readyLine: "Containers humming D major. Yard's awake. Get to the Spire.",
      readyLines: [
        "Containers humming D major. Yard's awake. Get to the Spire.",
        "Six relays cleared—faster than my freight crew. Move.",
      ],
      finaleLine: "Outer freighters past the last buoy copy crystal clear. Good haul.",
      finaleLines: [
        "Outer freighters past the last buoy copy crystal clear. Good haul.",
        "Best manifest night all year. Zero complaints filed.",
      ],
    },
    {
      name: "ROOFTOP KAI", x: 7660, y: 3400, color: "#b38eff", coat: "#312352",
      voice: {
        goal: "Catch tower bass ricochets and tape a rooftop bootleg.",
        quirks: "Breezy urban-explorer slang, neon/echo imagery, upbeat rhythm.",
        worldview: "Mega-fan of 00.00 FM; treats Quiet Hours like a free dare.",
      },
      line: "Yo, those glass towers bounce the bass clean across the block! Shoot Midtown south for East Soundbar Isle.",
      lines: [
        "Yo, those glass towers bounce the bass clean across the block! Shoot Midtown south for East Soundbar Isle.",
        "Ever stand on a skyscraper roof in the rain? Feels like sitting inside a synth patch.",
        "Clerk Vale keeps ripping my flyers down—jokes on him, I brought wheatpaste!",
      ],
      readyLine: "Skyline's strobing purple on every snare! Sprint back to the Spire, legend!",
      readyLines: [
        "Skyline's strobing purple on every snare! Sprint back to the Spire, legend!",
        "Whole city's basically a giant EQ visualizer right now. Go drop it!",
      ],
      finaleLine: "Every tower window in Midtown's pulsing on the kick! Best bootleg drop ever!",
      finaleLines: [
        "Every tower window in Midtown's pulsing on the kick! Best bootleg drop ever!",
        "Rooftop crew's throwing glowsticks clear down to Market Street!",
      ],
    },
    {
      name: "ISLE MIRA", x: 7980, y: 5690, color: "#80f0d8", coat: "#1a3c42",
      voice: {
        goal: "Swap island batteries and watch the arch lights turn blue tonight.",
        quirks: "Relaxed coastal-casual sentences, calls everyone 'pal', easy warmth.",
        worldview: "Feels mainland Bureau rules stop cleanly at the breakwater.",
      },
      line: "Hey pal—welcome to East Soundbar Isle. West Lantern Atoll sits straight across the bay if you're chasing boats.",
      lines: [
        "Hey pal—welcome to East Soundbar Isle. West Lantern Atoll sits straight across the bay if you're chasing boats.",
        "Mainland folks stress about fines. Out here the gulls outvote the inspectors three to one.",
        "Poke behind the cottages sometime—never know what old cassette washed up.",
      ],
      readyLine: "Blue glow's shining right off Meridian Arch, pal. Point your bow at the Spire!",
      readyLines: [
        "Blue glow's shining right off Meridian Arch, pal. Point your bow at the Spire!",
        "Harbor air feels electric tonight. Go light it up.",
      ],
      finaleLine: "Every cove, dock, and barstool across the bay's spinning your mix tonight, pal!",
      finaleLines: [
        "Every cove, dock, and barstool across the bay's spinning your mix tonight, pal!",
        "Didn't even need the radio—the waves carried the chorus straight to shore.",
      ],
    }
  );

  for (const [tx, ty, c, kind] of [
    [2380, 260, "#c9749b", "sakura"], [2640, 260, "#c9749b", "sakura"], [2980, 260, "#d989ad", "sakura"], [3220, 260, "#b88248", "gold"],
    [5940, 260, "#274e63", "pine"], [6280, 260, "#2e5d6b", "pine"], [6620, 260, "#b88248", "gold"], [6840, 260, "#274e63", "pine"],
    [4380, 320, "#c9749b", "sakura"], [4820, 320, "#274e63", "pine"],
    [1040, 5670, "#2b5e57", "pine"], [1400, 5670, "#b88248", "gold"], [1380, 5495, "#c9749b", "sakura"],
    [7800, 5670, "#2b5e57", "pine"], [8160, 5670, "#2b5e57", "pine"], [7820, 5495, "#80f0d8", "teal"],
    [740, 4180, "#b88248", "gold"], [1680, 4180, "#c9749b", "sakura"], [7520, 4180, "#285560", "teal"], [8380, 4180, "#b88248", "gold"],
    [1520, 3360, "#2a634f", "teal"], [7680, 3360, "#c9749b", "sakura"],
  ]) {
    TREES.push({ x: tx, y: ty, r: 24, c, kind });
  }

  for (const [lx, ly, c] of [
    [900, 4180, "#e8a87c"], [1920, 4180, "#ffcf87"], [7360, 4180, "#b38eff"], [8460, 4180, "#80f0d8"],
    [1180, 5495, "#ffcf87"], [1260, 5740, "#e8a87c"], [7940, 5495, "#80f0d8"], [8020, 5740, "#91e9ed"],
    [2800, 440, "#f7a8c4"], [4600, 410, "#b8c9ff"], [6400, 440, "#9fd6ff"],
    [1440, 2610, "#e8a87c"], [7660, 2610, "#b38eff"], [8320, 3430, "#ff85bc"],
  ]) {
    LAMPS.push({ x: lx, y: ly, c });
  }

  STRING_LIGHTS.push(
    { x1: 680, y1: 2430, x2: 1080, y2: 2430, c: "#e8a87c" },
    { x1: 7460, y1: 2440, x2: 7850, y2: 2440, c: "#b38eff" },
    { x1: 1020, y1: 5645, x2: 1420, y2: 5645, c: "#ffcf87" },
    { x1: 7780, y1: 5645, x2: 8180, y2: 5645, c: "#80f0d8" },
    { x1: 4160, y1: 440, x2: 5040, y2: 440, c: "#b8c9ff" }
  );

  // Relocate moored boat clear of the new boat-only Brass Bell Isle (`4320..4880, 5160..5580`)
  const brassBoat = BOATS.find((b) => b.x === 4600 && b.y === 5560);
  if (brassBoat) { brassBoat.x = 4150; brassBoat.y = 5400; }

  // Boat-only 4th island directly south of Lighthouse Island -> completes the 6-tower HEXAGON!
  const BRASS_ISLE = { id: "brass_isle", name: "Brass Bell Isle", x: 4320, y: 5160, w: 560, h: 420, bridgeX: -999, bridgeW: 0 };
  ISLANDS.push(BRASS_ISLE);
  PLAZAS.push({ x: BRASS_ISLE.x, y: BRASS_ISLE.y, w: BRASS_ISLE.w, h: BRASS_ISLE.h, color: "#26201a", border: "#ffd166", style: "park" });

  // Secondary West Cargo Pier so players can also dock/explore near West Cargo Docks!
  const WEST_PIER = { x: 780, y: newCANAL_Y - 25, w: 220, h: 250 };
  // Unique explorable POIs filling out the expanded open world
  const KOI_POND = { x: 2810, y: 360, rx: 105, ry: 58 };
  const DANCEFLOOR = { x: 6320, y: 295, w: 270, h: 170 };
  const LANDMARKS = [
    { id: "dance", x: 6455, y: 380, label: "Skyline Dancefloor", color: "#ff85bc", note: "LED floor pulsing on 120 BPM — North Highlands!" },
    { id: "koi", x: 2810, y: 360, label: "Highland Koi Pond", color: "#80f0d8", note: "Quiet cherry-blossom lily pond above the valley." },
    { id: "gantry", x: 890, y: 4445, label: "West Gantry Pier", color: "#e8a87c", note: "Industrial freight pier serving the western harbor." },
  ];

  // Turn the old North Highlands building into an atmospheric SKY LOUNGE framing the Dancefloor!
  BUILDINGS.push({ x: 6010, y: 130, w: 210, h: 100, roof: "#261f38", wall: "#1a1429", accent: "#ff85bc", hgt: 50, kind: "tower", sign: "LOUNGE" });

  // 6th Relay Tower: BRASS Bell Isle (BOAT-ONLY southern vertex completing the 6-tower hexagon!)
  DISTRICTS.push({
    id: "brass_isle", stem: "brass", index: 5, label: "BRASS", name: "Brass Bell Isle",
    boothName: "RELAY 06 · BRASS", color: "#ffd166",
    x: 4600, y: 5390, r: 520, booth: { x: 4600, y: 5390, r: 58 },
    fadeRadius: 960, cue: "Triumphant synth-horn stabs & victory fanfares.",
  });
  // Refresh STEM_DISTRICTS array contents after pushing 6th tower
  STEM_DISTRICTS.push(DISTRICTS[DISTRICTS.length - 1]);

  // Brass Conservatory building right on boat-only Brass Bell Isle!
  BUILDINGS.push({ x: 4495, y: 5190, w: 210, h: 98, roof: "#2f2419", wall: "#211910", accent: "#ffd166", hgt: 48, kind: "tower", sign: "BRASS" });

  // Island palms & warm harbor lamps framing Brass Bell Isle!
  TREES.push(
    { x: 4390, y: 5260, r: 24, c: "#b88248", kind: "gold" },
    { x: 4810, y: 5260, r: 24, c: "#2b5e57", kind: "pine" },
    { x: 4400, y: 5510, r: 23, c: "#c9749b", kind: "sakura" },
    { x: 4800, y: 5510, r: 23, c: "#b88248", kind: "gold" }
  );
  LAMPS.push(
    { x: 4470, y: 5340, c: "#ffd166" }, { x: 4730, y: 5340, c: "#ffd166" },
    { x: 4470, y: 5500, c: "#ffe5a3" }, { x: 4730, y: 5500, c: "#ffe5a3" }
  );
  STRING_LIGHTS.push({ x1: 4390, y1: 5290, x2: 4810, y2: 5290, c: "#ffd166" });

  // 6th NPC owning the Brass relay quest right on Brass Bell Isle
  NPCS.push({
    name: "HORNBLOWER", x: 4475, y: 5435, color: "#ffd166", coat: "#4f3a1f",
    voice: {
      goal: "Recover the stolen Valve Bell and blow one glorious fanfare across the bay.",
      quirks: "Booming brass-band bravado, dynamic markings ('fortissimo!'), exclamation heavy.",
      worldview: "Outraged SIREN-4 swiped a conservatory bell; treats player like lead trumpet.",
    },
    line: "Welcome to Brass Bell Isle! Tragedy—our Valve Bell is missing from Relay 06! Fortissimo outrage!",
    lines: [
      "Welcome to Brass Bell Isle! Tragedy—our Valve Bell is missing from Relay 06! Fortissimo outrage!",
      "A harbor without low brass is just a very damp parking lot! Intolerable!",
      "Polish your mouthpiece, recruit—we're bringing big-band glory back to Grand Harbor!",
    ],
    readyLine: "ALL SIX RELAYS! A full symphonic chord! Sail back to the Spire and play it DOUBLE FORTE!",
    readyLines: [
      "ALL SIX RELAYS! A full symphonic chord! Sail back to the Spire and play it DOUBLE FORTE!",
      "Tuba-sized triumph! Go raise the roof on 00.00 FM!",
    ],
    finaleLine: "Bravo!! Toggle VICTORY in your settings to hear the full brass fanfare arrangement!",
    finaleLines: [
      "Bravo!! Toggle VICTORY in your settings to hear the full brass fanfare arrangement!",
      "Standing ovation from the seagulls! That finale rattled every bell on the island!",
    ],
  });

  // 6th linked Field Tape tucked on East Soundbar Isle (rewards sailing across the archipelago!)
  FIELD_TAPES.push({
    id: "t_brass", stem: "brass", x: 7870, y: 5650, color: "#ffd166",
    label: "Fanfare Horn Oct", note: "Adds crisp upper-octave brass echo stabs to BRASS.",
  });

  // 6th Enterable Interior: Brass Hall
  INTERIORS.brasshall = {
    id: "brasshall", name: "Brass Conservatory Hall", color: "#ffd166",
    w: 660, h: 420, floor: "#29201c", floorAlt: "#342822", wall: "#17110e",
    exit: { x: 330, y: 392 }, spawn: { x: 330, y: 340 },
    item: { x: 520, y: 162, name: "Brass Mute", color: "#ffd166" },
    props: [
      { kind: "counter", x: 90, y: 95, w: 210, h: 48, c: "#6b4f2b", label: "CONSERVATORY" },
      { kind: "bench", x: 110, y: 270, w: 120, h: 24 },
      { kind: "bench", x: 430, y: 270, w: 120, h: 24 },
      { kind: "board", x: 230, y: 22, w: 210, h: 28, c: "#ffd166", label: "FANFARE · 120 BPM" },
      { kind: "locker", x: 495, y: 96, w: 72, h: 46, c: "#6e542a" },
    ],
  };

  // 6th multi-stage boat-required quest: Brass Bell Isle -> West Cargo Docks -> West Lantern Atoll -> Brass Hall!
  QUESTS.push({
    stem: "brass", npc: "HORNBLOWER", interiorId: "brasshall",
    door: { x: 4600, y: 5304, label: "BRASS HALL" },
    itemName: "Valve Bell", itemColor: "#ffd166",
    startLine: "OUTRAGE! SIREN-4 pilfered our Valve Bell and vanished into the west fog! Ask Ranger Pike up at Ironcrag Foothills—his lookout sees the whole bay!",
    startCards: [
      { speaker: "HORNBLOWER", text: "OUTRAGE!! A brass calamity of the highest register! That Bureau harbor sweep SIREN-4 unbolted our prized Valve Bell!" },
      { speaker: "HORNBLOWER", text: "She roared off into the western fog chanting something about 'Quiet Seas Compliance.' Without that bell, Relay 06 cannot sound a single note!" },
      { speaker: "HORNBLOWER", text: "Sail north and hike up to Ranger Pike at Ironcrag Foothills. His high-ridge lookout sees every wake across the bay!" },
    ],
    activeLine: "Spot SIREN-4 via Ranger Pike (Ironcrag Foothills), head south through Saltpine Reserve to Captain Fizz (Driftwood Cove), then beat her in the Atoll Boat Race.",
    turnInLine: "MAGNIFICENT!! That bell rings fortissimo clear across the channel! Tune Relay 06 and unleash the brass!",
    turnInCards: [
      { speaker: "HORNBLOWER", text: "MAGNIFICENT!! You out-sailed SIREN-4 herself and rescued the conservatory's golden throat!" },
      { speaker: "HORNBLOWER", text: "Bolted right back in place! Tune Relay 06 and let the brass roar FORTISSIMO across Grand Harbor!" },
    ],
    steps: [
      {
        type: "npc", npc: "Ranger Pike",
        hint: "Ask Ranger Pike (Ironcrag Foothills)",
        prompt: "Ask Ranger Pike where SIREN-4 went",
        doneLine: "Ranger Pike: Spotted her cutter rounding the cove! Head south through Saltpine Reserve to Driftwood Cove and warn Captain Fizz.",
        doneCards: [
          { speaker: "Ranger Pike", text: "Yep—caught that amber Bureau cutter through the glass just past sunset. Towed a shiny brass bell right behind her stern." },
          { speaker: "Ranger Pike", text: "She ducked south behind the pines toward Driftwood Cove. Take the forest trail through Saltpine Reserve and warn Captain Fizz!" },
        ],
        afterCards: [
          { speaker: "Ranger Pike", text: "Still got my eyes on the south cove. Go find Captain Fizz down on Driftwood Beach!" },
          { speaker: "Ranger Pike", text: "Tell him SIREN-4 dragged Brass Bell Isle's golden bell right across his channel." },
        ],
        remindCards: [
          { speaker: "HORNBLOWER", text: "Do not dawdle—my lip trembles for lack of brass! Find Ranger Pike at Ironcrag Foothills." },
          { speaker: "HORNBLOWER", text: "His overlook spots every Bureau wake across the entire bay!" },
        ],
      },
      {
        type: "npc", npc: "Captain Fizz",
        hint: "Warn Captain Fizz (Driftwood Cove)",
        prompt: "Ask Captain Fizz about SIREN-4's course",
        doneLine: "Captain Fizz: She's racing past West Lantern Atoll! Head up to West Cargo Pier, launch, and intercept that Valve Bell!",
        doneCards: [
          { speaker: "Captain Fizz", text: "Blistering barnacles! That amber pest SIREN-4 zipped past my beach chair splashing warm soda everywhere!" },
          { speaker: "Captain Fizz", text: "She tied up at West Cargo Pier right north of the cove, bragging she'll race anybody who tries to take that Valve Bell back!" },
          { speaker: "Captain Fizz", text: "Run north to West Cargo Pier and confront her right beside her patrol cutter. Show her how pirates handle rough water!" },
        ],
        afterCards: [
          { speaker: "Captain Fizz", text: "Still hear SIREN-4's loud amber boat humming north at West Cargo Pier!" },
          { speaker: "Captain Fizz", text: "Go challenge her right on the dock and bring HORNBLOWER's Valve Bell back home!" },
        ],
        remindCards: [
          { speaker: "HORNBLOWER", text: "Pike spotted her heading south! March through Saltpine Reserve to Captain Fizz on Driftwood Cove!" },
          { speaker: "HORNBLOWER", text: "No captain lets Bureau pirates swipe a conservatory bell under his very nose!" },
        ],
      },
      {
        type: "challenge", kind: "boat-race", x: 960, y: 4465, label: "Atoll Boat Race",
        rivalNpc: { name: "SIREN-4", portrait: "siren", color: "#8ec5ff", coat: "#243044", sprite: "sweep", vehicle: "boat" },
        hint: "Race SIREN-4 (West Cargo Pier)",
        prompt: "Confront SIREN-4",
        preRaceCards: [
          { speaker: "SIREN-4", portrait: "siren", text: "Well, well, well! Look what drifted in off the seaweed trail. Come to beg for your noisy little bell?" },
          { speaker: "SIREN-4", portrait: "siren", text: "Dead Air Harbor Patrol impounded this Valve Bell under Maritime Ordinance 88: Absolute Silence on the High Seas!" },
          { speaker: "SIREN-4", portrait: "siren", doneLabel: "RACE!", text: "Beat my amber patrol cutter around West Lantern Atoll—if your tub can even hold a straight line. Eat my wake, pirate!" },
        ],
        winCards: [
          { speaker: "SIREN-4", portrait: "siren", text: "MAYDAY! Out-sailed by a harbor dinghy?! My epaulets are completely soaked!" },
          { speaker: "SIREN-4", portrait: "siren", text: "Keep your clamorous brass bell—SIREN-4 is blasting back to HQ before the tide turns!!", fx: "flee" },
        ],
        loseCards: [
          { speaker: "SIREN-4", portrait: "siren", text: "Haha! Slower than a barnacle on Sunday! Maritime silence prevails!" },
          { speaker: "SIREN-4", portrait: "siren", text: "I'll be idling right here whenever you want another soaking. Valve Bell stays impounded!" },
        ],
        doneLine: "Valve Bell recovered. Keep the launch and sail to HORNBLOWER on Brass Bell Isle.",
        remindCards: [
          { speaker: "HORNBLOWER", text: "She mocks us from West Cargo Pier! March straight up to SIREN-4 beside her amber cutter!" },
          { speaker: "HORNBLOWER", text: "Out-sail that Bureau pest around West Lantern Atoll and reclaim our Valve Bell!" },
        ],
      },
      {
        type: "turnIn", npc: "HORNBLOWER",
        hint: "Sail to HORNBLOWER (Brass Bell Isle)",
        prompt: "Give Valve Bell to HORNBLOWER",
      },
    ],
  });

  // Override region coordinate checks cleanly for shifted RIDGE_Y, CANAL_Y & all 3 ISLANDS!
  // Garden borders leave the cardinal paths and plaza entrances open.
  for (const side of [-1, 1]) {
    for (const [dx,dy,r,kind] of [
      [340,-29,32,"pine"],[395,-58,28,"teal"],[352,40,26,"sakura"],
      [192,-92,31,"sakura"],[125,-99,22,"gold"],[270,62,23,"pine"],
      [338,200,35,"sakura"],[388,227,30,"pine"],[348,273,28,"teal"],
      [174,268,27,"gold"],[106,281,23,"teal"],[437,80,25,"gold"]
    ]) TREES.push({ x:TOWER.x+side*dx, y:TOWER.y+dy, r, kind });
    for(const dy of [8,208]) LAMPS.push({x:TOWER.x+side*173,y:TOWER.y+dy,c:"#ffb660"});
    STRING_LIGHTS.push({x1:TOWER.x+side*173, y1:TOWER.y-36, x2:TOWER.x+side*324, y2:TOWER.y-73,c:"#ff9252"});
  }
  // Edge plantings leave doors, quest items, crossings and roads visible.
  const plantExclusions = [
    ...NPCS, ...TREES, ...FIELD_TAPES, ...SUBWAY_PORTALS, ...LAMPS, ...QUESTS.map(q => q.door),
    ...QUESTS.flatMap(q => q.steps.filter(step => step.type === "outdoor")),
    ...STEM_DISTRICTS.map(d => d.booth), SECRET_CASSETTE, ...LANDMARKS, CAT
  ];
  for (const p of PLAZAS) {
    if (p.style === "promenade" || p.x === 4280) continue;
    const species = p.y < newRIDGE_Y ? ["pine","sakura"] :
      p.x < 3300 ? ["gold","teal"] : p.x > 5700 ? ["sakura","pine"] : ["teal","gold"];
    for (const dx of [44,p.w-44]) for (const dy of [72,p.h-58]) {
      const x=p.x+dx, y=p.y+dy;
      if (plantExclusions.some(o => Math.abs(o.x-x)<86 && Math.abs(o.y-y+38)<98)) continue;
      if (BUILDINGS.some(b=>x>b.x-50 && x<b.x+b.w+50 && y>b.y-b.hgt-22 && y<b.y+b.h+85)) continue;
      if (ROADS.some(r=>x>r.x-14 && x<r.x+r.w+14 && y>r.y-14 && y<r.y+r.h+14)) continue;
      const tree={x,y,r:24,kind:species[dx===44 ? 0 : 1]};
      TREES.push(tree);
      plantExclusions.push(tree);
    }
  }
  const expansion = window.expandPirateCity({
    WORLD, CANAL_Y: newCANAL_Y, RIDGE_Y: newRIDGE_Y, RIDGE_H, ROADS, BRIDGES, STAIRS, DISTRICTS, PLAZAS,
    BUILDINGS, TREES, LAMPS, BENCHES, STRING_LIGHTS, PROPS, NPCS, PEDESTRIANS, LANDMARKS, ISLANDS, SUBWAY_PORTALS, BOATS, INTERIORS,
  });
  const DOORS = [...QUESTS, ...expansion.doors];
  const FERRY_STOPS = expansion.ferryStops;

  const OUT_RIDGE_Y = newRIDGE_Y;
  const OUT_CANAL_Y = newCANAL_Y;
  const MOUNTAIN_X_VAL = -1760;
  const LAKE_BOX = {
    x: -1580, y: 260, w: 1380, h: 1200,
    islet: { x: -1040, y: 740, w: 300, h: 240 },
    bridgeY: 825, bridgeH: 76,
  };
  WORLD.NORTH_SHORE_Y = -360;
  WORLD.NE_OCEAN_X = 9520;
  WORLD.NE_OCEAN_Y = 720;
  WORLD.MOUNTAIN_X = MOUNTAIN_X_VAL;
  WORLD.LAKE = LAKE_BOX;

  const terrain = window.createCityTerrain({
    world: WORLD, canalY: OUT_CANAL_Y,
    islands: ISLANDS, bridges: BRIDGES, piers: [PIER, WEST_PIER],
    organicIslandPoly, organicEllipsePoly,
  });

  const streets = window.CityLandscape.streetPlan(ROADS, BRIDGES, LANDMARKS, terrain);
  for (const item of [...LAMPS, ...TREES, ...BENCHES]) {
    if (item.y < OUT_CANAL_Y && item.y > OUT_CANAL_Y - 170 && !terrain.onDeck(item.x, item.y)) {
      item.y = terrain.southShoreY(item.x) - 24;
    }
  }
  const northernOcean = { id: "northern-ocean", name: window.CityLandscape.OCEAN_NAME, color: "#85cee0" };
  // Populate eastern districts & sparse boulevards so Copper Market, East Breakwater & Highlands feel alive immediately!
  CARS.push(
    { y: 1666, dir: 1, speed: 175, x: 10050, color: "#a5d995", kind: "sedan" },
    { y: 1704, dir: -1, speed: 185, x: 12100, color: "#a5abff", kind: "van" },
    { y: 1666, dir: 1, speed: 175, x: 1100, color: "#f7a8c4", kind: "taxi" },
    { y: 2110, dir: 1, speed: 205, x: 10200, color: "#ffc284", kind: "taxi" },
    { y: 2158, dir: -1, speed: 215, x: 12400, color: "#81ded8", kind: "sedan" },
    { y: 2712, dir: 1, speed: 200, x: 10450, color: "#ffc284", kind: "van" },
    { y: 2768, dir: -1, speed: 210, x: 12350, color: "#a5abff", kind: "taxi" },
    { y: 3356, dir: 1, speed: 195, x: 1950, color: "#ffbd80", kind: "sedan" },
    { y: 3356, dir: 1, speed: 195, x: 4950, color: "#91e9ed", kind: "taxi" },
    { y: 3356, dir: 1, speed: 195, x: 10250, color: "#ffc284", kind: "van" },
    { y: 3392, dir: -1, speed: 200, x: 12200, color: "#81ded8", kind: "sedan" },
    { y: 4014, dir: 1, speed: 320, x: 9950, color: "#81ded8", kind: "sedan" },
    { y: 4072, dir: -1, speed: 345, x: 12150, color: "#ffc284", kind: "taxi" },
    { y: 4014, dir: 1, speed: 320, x: 11400, color: "#a5abff", kind: "van" }
  );
  for (const car of CARS) {
    const lane = ROADS.find((road) => road.orient === "h" && car.y >= road.y && car.y <= road.y + road.h);
    car.minX = lane ? lane.x + 42 : 0;
    car.maxX = lane ? lane.x + lane.w - 42 : WORLD.w - 42;
    if (car.x < car.minX || car.x > car.maxX) car.x = (car.minX + car.maxX) / 2;
  }
  // Curved-path scenic traffic for newer areas (Rookery/Prism Upper Terrace, North Bluff, Foothills & Saltpine Reserve!)
  function addPathCar(pts, frac, dir, speed, color, kind) {
    if (!pts || pts.length < 2) return;
    const lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const totalLen = lens[lens.length - 1];
    if (totalLen < 200) return;
    const s = Math.max(0, Math.min(totalLen, frac * totalLen));
    CARS.push({ path: pts, lens, totalLen, s, dir, speed, x: pts[0][0], y: pts[0][1], angle: 0, color, kind, minX: -1e9, maxX: 1e9 });
  }
  const upperTerrace = streets.paths.find((p) => p.name === "Upper Terrace Road")?.points;
  const northBluff = streets.paths.find((p) => p.name === "North Bluff Road")?.points;
  const foothills = streets.paths.find((p) => p.name === "Foothills Road")?.points;
  addPathCar(upperTerrace, 0.18, 1, 165, "#a5d995", "sedan");
  addPathCar(upperTerrace, 0.62, -1, 175, "#a5abff", "taxi");
  addPathCar(northBluff, 0.25, 1, 185, "#91e9ed", "van");
  addPathCar(northBluff, 0.72, -1, 190, "#f7a8c4", "sedan");
  addPathCar(foothills, 0.35, 1, 115, "#f0a46d", "van");
  // Route Saltpine Drive smoothly around the gazebo roundabout asphalt ring (r = 102, clear of center island & outer benches!)
  const pl = terrain.saltpinePlaza;
  const rawWt = terrain.westTrail || [];
  const saltpineDrive = [];
  if (pl && rawWt.length > 6) {
    const wtTrim = rawWt.slice(0, rawWt.length - 4);
    let inserted = false;
    for (const [wx, wy] of wtTrim) {
      if (Math.hypot(wx - pl.x, wy - pl.y) < pl.r + 8) {
        if (!inserted) {
          inserted = true;
          for (let i = 0; i <= 12; i++) {
            const ang = -Math.PI / 2 + (i / 12) * Math.PI;
            saltpineDrive.push([pl.x + Math.cos(ang) * 102, pl.y + Math.sin(ang) * 102]);
          }
        }
      } else {
        saltpineDrive.push([wx, wy]);
      }
    }
  }
  addPathCar(saltpineDrive, 0.18, 1, 130, "#89b88e", "sedan");
  addPathCar(saltpineDrive, 0.72, -1, 135, "#ffd86b", "taxi");

  function resolveCircleCollisionsExpanded(entity, radius) {
    const minWorldX = WORLD.minX || 0;
    const minWorldY = WORLD.minY || 0;
    entity.x = Math.max(minWorldX + radius + 20, Math.min(WORLD.w - radius - 20, entity.x));
    entity.y = Math.max(minWorldY + radius + 20, Math.min(WORLD.h - radius - 20, entity.y));
    const cliffTop = OUT_RIDGE_Y, cliffBot = OUT_RIDGE_Y + RIDGE_H;
    // With Spring Boots mid-jump (z > 18), players gracefully leap right OVER the Northern Ridge wall!
    if ((entity.z || 0) <= 18 && entity.y + radius > cliffTop && entity.y - radius < cliffBot) {
      const onStairs = STAIRS.some((s) => entity.x >= s.x + radius * 0.6 && entity.x <= s.x + s.w - radius * 0.6);
      if (!onStairs) {
        entity.y = Math.abs(entity.y - cliffTop) < Math.abs(entity.y - cliffBot) ? cliffTop - radius : cliffBot + radius;
      }
    }

    for (const b of BUILDINGS) {
      const cx = Math.max(b.x, Math.min(entity.x, b.x + b.w));
      const cy = Math.max(b.y, Math.min(entity.y, b.y + b.h));
      const dx = entity.x - cx, dy = entity.y - cy, d2 = dx * dx + dy * dy;
      if (d2 < radius * radius) {
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2); entity.x += (dx / d) * (radius - d); entity.y += (dy / d) * (radius - d);
        } else {
          const left = Math.abs(entity.x - b.x), right = Math.abs(b.x + b.w - entity.x);
          const top = Math.abs(entity.y - b.y), bottom = Math.abs(b.y + b.h - entity.y);
          const m = Math.min(left, right, top, bottom);
          if (m === left) entity.x = b.x - radius;
          else if (m === right) entity.x = b.x + b.w + radius;
          else if (m === top) entity.y = b.y - radius;
          else entity.y = b.y + b.h + radius;
        }
      }
    }

    for (const cyl of [TOWER, FOUNTAIN, LIGHTHOUSE]) {
      const dx = entity.x - cyl.x, dy = entity.y - cyl.y, d = Math.hypot(dx, dy), minD = cyl.r + radius;
      if (d < minD && d > 0.0001) { entity.x = cyl.x + (dx / d) * minD; entity.y = cyl.y + (dy / d) * minD; }
    }
    terrain.constrainLand(entity, radius);
  }

  function currentDistrictExpanded(x, y) {
    if (terrain.oceanAt(x, y)) return northernOcean;
    let best = null, bestRatio = Infinity;
    for (const d of DISTRICTS) {
      if (d.area && (x < d.area.x || x > d.area.x + d.area.w ||
          y < d.area.y || y > d.area.y + d.area.h)) continue;
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist <= d.r && dist / d.r < bestRatio) { bestRatio = dist / d.r; best = d; }
    }
    if (best) return best;
    for (const isl of ISLANDS) {
      if (y >= isl.y - 30 && y <= isl.y + isl.h + 30 && x >= isl.x && x <= isl.x + isl.w) return DISTRICTS.find((d) => d.id === isl.id);
    }
    const edgeDistrict = expansion.edgeDistrict(x, y);
    if (edgeDistrict) return edgeDistrict;
    if (y >= OUT_CANAL_Y - 180) return DISTRICTS.find((d) => d.id === "canal");
    if (y < OUT_RIDGE_Y) return DISTRICTS.find((d) => d.id === "highlands");
    return DISTRICTS[0];
  }

  // Shared deterministic rounded organic coastline helper (no 90° box corners on islands!)
  function organicIslandPoly(x, y, w, h, seed = 1, pad = 18, amp = 26) {
    const rx = x - pad, ry = y - pad, rw = w + pad * 2, rh = h + pad * 2;
    const cx = rx + rw / 2, cy = ry + rh / 2;
    const ax = rw * 0.52, ay = rh * 0.52;
    const count = Math.max(32, Math.round((rw + rh) / 96));
    const n = 3.2; // smooth superellipse rounds every corner naturally with zero 90° angles!
    const pts = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n);
      const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n);
      const wobble = 1 + (Math.sin(a * 3 + seed * 1.3) * 0.036 + Math.sin(a * 5 + seed * 2.1) * 0.018) * (amp / 22);
      pts.push([cx + sx * ax * wobble, cy + sy * ay * wobble]);
    }
    return pts;
  }
  function organicEllipsePoly(cx, cy, rx, ry, seed = 1, amp = 0.085, count = 48) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 3 + seed) * amp * 0.6 + Math.sin(a * 5 + seed * 2.1) * amp * 0.3 + Math.cos(a * 8 + seed * 0.7) * amp * 0.16;
      pts.push([cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble]);
    }
    return pts;
  }
  function tracePoly(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  window.PIRATE_WORLD = {
    WORLD,
    SPAWN,
    RIDGE_Y: OUT_RIDGE_Y,
    RIDGE_H,
    STAIRS,
    CANAL_Y: OUT_CANAL_Y,
    BRIDGES,
    PIER,
    WEST_PIER,
    ISLAND,
    ISLANDS,
    LIGHTHOUSE,
    RAILYARD,
    KOI_POND,
    DANCEFLOOR,
    LANDMARKS,
    FERRY_STOPS,
    DOORS,
    DISTRICTS,
    STEM_DISTRICTS,
    ROADS,
    CROSSWALKS,
    PLAZAS,
    PARK_COURT,
    FOUNTAIN,
    SHRINE_ARCHES,
    AMPHITHEATER,
    OBSERVATORY_SCOPE,
    SUBWAY_PORTALS,
    TRAIN_TRACKS,
    BUILDINGS,
    TOWER,
    SECRET_CASSETTE,
    FIELD_TAPES,
    CAT,
    LAMPS,
    TREES,
    BENCHES,
    PROPS,
    VENDING,
    CABLES,
    CANOPY_ZONES,
    LIGHT_SHAFTS,
    PUDDLES,
    STRING_LIGHTS,
    BOATS,
    NPCS,
    PEDESTRIANS,
    CARS,
    QUESTS,
    INTERIORS,
    PLAYER_CAR_START,
    PLAYER_BOAT_START,
    pointOnDeck: terrain.onDeck, terrain, streets,
    resolveCircleCollisions: resolveCircleCollisionsExpanded,
    currentDistrict: currentDistrictExpanded,
    organicIslandPoly, organicEllipsePoly, tracePoly,
  };
})();
