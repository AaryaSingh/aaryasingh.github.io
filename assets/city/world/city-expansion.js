/* East districts and outer harbor. Coordinates in the original city stay fixed. */
"use strict";

window.expandPirateCity = function expandPirateCity(world) {
  const { WORLD, CANAL_Y, RIDGE_Y, RIDGE_H, ROADS, BRIDGES, STAIRS, DISTRICTS, PLAZAS,
    BUILDINGS, TREES, LAMPS, BENCHES, STRING_LIGHTS, PROPS, NPCS, LANDMARKS, ISLANDS,
    SUBWAY_PORTALS, BOATS, INTERIORS } = world;
  const oldWidth = WORLD.w;
  WORLD.minX = -2500;
  WORLD.minY = -1500;
  WORLD.w = 14100;
  WORLD.h = 8200;

  // Regional geography constants shared across collisions, chunks, and map renderer
  const NORTH_SHORE_Y = -360;
  const NE_OCEAN_X = 9520;
  const NE_OCEAN_Y = 720;
  const MOUNTAIN_X = -1760;
  const LAKE = {
    x: -1580, y: 260, w: 1380, h: 1200,
    islet: { x: -1040, y: 740, w: 300, h: 240 },
    bridgeY: 825, bridgeH: 76,
  };
  world.NORTH_SHORE_Y = NORTH_SHORE_Y;
  world.NE_OCEAN_X = NE_OCEAN_X;
  world.NE_OCEAN_Y = NE_OCEAN_Y;
  world.MOUNTAIN_X = MOUNTAIN_X;
  world.LAKE = LAKE;

  // Eastbound streets continue east; northernmost avenue clips before NE Ocean!
  for (const road of ROADS) {
    if (road.orient === "h" && road.x === 0 && road.w === oldWidth) {
      if (road.y === 580) {
        road.x = -140; road.w = NE_OCEAN_X + 140; // ends cleanly at NE Ocean shoreline!
      } else if (road.y >= 1640) {
        road.x = MOUNTAIN_X + 40; road.w = WORLD.w - (MOUNTAIN_X + 40);
      } else {
        road.w = WORLD.w;
      }
    }
  }
  const boardwalk = PLAZAS.find((p) => p.style === "promenade");
  boardwalk.w = WORLD.w - 480;
  // Link avenues cleanly without running into the Northeast Ocean
  ROADS.push({ x: 9330, y: NORTH_SHORE_Y + 80, w: 116, h: CANAL_Y - (NORTH_SHORE_Y + 80), orient: "v", name: "EAST LINK" });
  STAIRS.push({ x: 9330, y: RIDGE_Y - 12, w: 116, h: RIDGE_H + 24 });
  ROADS.push({ x: 11510, y: NE_OCEAN_Y + 20, w: 116, h: CANAL_Y - (NE_OCEAN_Y + 20), orient: "v", name: "EAST LINK" });
  STAIRS.push({ x: 11510, y: RIDGE_Y - 12, w: 116, h: RIDGE_H + 24 });
  ROADS.push({ x: 13790, y: RIDGE_Y, w: 116, h: CANAL_Y - RIDGE_Y, orient: "v", name: "QUAY LINK" });
  // West Foothills & Lakefront scenic vertical avenue connecting North Shore -> Lake -> Foothills -> Harbor
  ROADS.push({ x: -140, y: NORTH_SHORE_Y + 90, w: 104, h: CANAL_Y - (NORTH_SHORE_Y + 90), orient: "v", name: "LAKEFRONT DR" });
  STAIRS.push({ x: -140, y: RIDGE_Y - 12, w: 104, h: RIDGE_H + 24 });

  function district(id, name, x, y, w, h, color, ground, style) {
    const area = { x, y, w, h, style, color: ground, border: color };
    PLAZAS.push(area);
    const center = { x: x + w / 2, y: y + h / 2 };
    DISTRICTS.push({
      id, name, ...center, color, area, mapLabel: h * 0.38, mapLabelWidth: w - 110, r: Math.hypot(w, h) / 2,
    });
    return area;
  }

  function building(x, y, w, h, kind, accent, sign, height = 54) {
    BUILDINGS.push({ x, y, w, h, kind, hgt: height, accent, sign });
    return { x: x + w / 2, y: y + h + 20, label: sign };
  }

  function site(id, label, x, y, color, note, icon, record = "") {
    LANDMARKS.push({ id, label, x, y, color, note, icon, record, expansion: true });
  }

  function person(name, x, y, color, line) {
    NPCS.push({ name, x, y, color, line, coat: "#4d354e" });
  }

  function promenade(x, y, length, color, treeKind) {
    const kinds = Array.isArray(treeKind) ? treeKind : [treeKind];
    for (let dx = 0, idx = 0; dx <= length; dx += 128, idx++) {
      LAMPS.push({ x: x + dx, y, c: color });
      TREES.push({ x: x + dx + 53, y: y + 22, r: 19 + (dx % 3) * 3, kind: kinds[idx % kinds.length] });
      if (dx % 256 === 0) BENCHES.push({ x: x + dx + 26, y: y + 48, orient: "h" });
    }
    STRING_LIGHTS.push({ x1: x, y1: y - 28, x2: x + length, y2: y - 28, c: color });
  }

  function pocketPark(x, y, w, h, color, tree) {
    PLAZAS.push({ x, y, w, h, style: "park", color: "#2c4546", border: color });
    promenade(x + 45, y + h - 88, w - 130, color, tree);
    for (let offset = 72; offset < w - 60; offset += 155) {
      TREES.push({ x: x + offset, y: y + 78, r: 26, kind: tree });
    }
  }

  function station(id, name, x, y, color) {
    SUBWAY_PORTALS.push({ id, name, x, y, r: 28, color });
  }

  const grove = "#a5d995";
  district("rookery", "Rookery Heights", 9510, 765, 1940, 810, grove, "#26433d", "garden");
  promenade(9620, 1450, 1740, "#f9c880", "pine");
  promenade(9620, 820, 1740, "#f9c880", "gold");
  for (const [x, y, r, kind] of [
    [9570, 1260, 26, "pine"], [9960, 1350, 24, "teal"], [10210, 975, 37, "pine"],
    [10310, 1030, 29, "gold"], [10580, 1050, 23, "sakura"], [10730, 1290, 27, "teal"],
    [11290, 1190, 25, "pine"], [11340, 1240, 22, "gold"],
  ]) TREES.push({ x, y, r, kind });
  building(9650, 970, 260, 174, "bodega", grove, "TEA HOUSE");
  building(10865, 1060, 384, 190, "tower", grove, "WIND STATION", 86);
  site("rookery-chimes", "Wind Chime Walk", 10135, 1200, grove,
    "The chimes mark the shifts of the mountain weather station.", "chimes");
  site("rookery-scope", "Rookery Lookout", 11040, 1340, grove,
    "From the ridge you can see the new ferry lamps across the harbor.", "scope");
  const weatherVoice = {
    goal: "Calibrate the wind chimes before the ridge squall hits.",
    quirks: "Weather-vane metaphors, crisp forecast rhythm, mildly distracted.",
    worldview: "Reads the Bureau outage like a falling barometer.",
  };
  NPCS.push({
    name: "Weather Keeper", x: 10260, y: 1270, color: grove, coat: "#4d354e", voice: weatherVoice,
    line: "Prism Ward's just east along the ridge—stick by the lamps if that coastal fog rolls in.",
    lines: [
      "Prism Ward's just east along the ridge—stick by the lamps if that coastal fog rolls in.",
      "Used to get one crisp test flash off that weather lamp a night. Lately it clicks like a nervous metronome.",
      "Wind whips right off the water up here, though it drops calm once you hit the lookout.",
    ],
  });
  station("sub-rookery", "Rookery Heights", 9700, 1330, grove);

  const prism = "#a5abff";
  district("prism", "Prism Ward", 11690, 760, 1980, 820, prism, "#30364f", "court");
  promenade(11800, 1490, 1710, "#bb9aff", "sakura");
  for (const [x, y, sign] of [
    [11880, 890, "OPTICS"], [12370, 890, "MIRROR WORKS"], [13030, 890, "GLASSWORKS"],
    [11920, 1210, "LENS SHOP"], [13100, 1210, "LANTERNS"]
  ]) building(x, y, 296, 154, "arcade", prism, sign, 65);
  site("prism-lenses", "Lens Garden", 12720, 1190, prism,
    "The rows of glass split the lights into different colors.", "lens");
  site("prism-hall", "Mirror Court", 13490, 1260, prism,
    "Mirrors reflect the signal lamps. The court once linked the east stations.", "scope");
  NPCS.push({
    name: "Iona", x: 12625, y: 1290, color: prism, coat: "#3b345c",
    voice: {
      goal: "Trace why the weather station's nightly test ping vanished.",
      quirks: "Reflective mirror/light vocabulary, curious questions, measured suspicion.",
      worldview: "Quietly gathering proof on the Bureau; respects observant visitors.",
    },
    line: "Every night the weather station blinked a hello across the ridge—then the relays went dead and it stopped.",
    lines: [
      "Every night the weather station blinked a hello across the ridge—then the relays went dead and it stopped.",
      "Mirror brackets are still solid, I checked 'em myself this morning.",
      "Aim that lamp back through Mirror Court and we'll finally see what's piggybacking on the line.",
    ],
  });
  station("sub-prism", "Prism Ward", 12080, 1440, prism);

  const market = "#ffc284";
  district("night-market", "Copper Night Market", 9490, 2200, 1960, 1080, market, "#513743", "market");
  promenade(9600, 2520, 1720, market, "gold");
  promenade(9600, 3180, 1720, "#f59ab1", "sakura");
  for (const [i, sign] of ["SOUP", "NOODLES", "TEA", "CASSETTES", "REPAIRS", "RECORDS"].entries()) {
    building(9630 + (i % 3) * 555, i < 3 ? 2260 : 2760, 205, 110, i < 3 ? "ramen" : "vinyl", market, sign);
  }
  // Fill Copper Night Market's open north (south of ridge cliff y=1904!) & south blocks with a gleaming skyscraper skyline!
  for (const [bx, by, bw, bh, kind, col, sign, hgt] of [
    [9560, 1916, 310, 148, "skyscraper", "#ffc284", "COPPER ONE", 142],
    [9990, 1916, 280, 148, "skyscraper", "#f59ab1", "LANTERN HQ", 128],
    [10410, 1916, 340, 148, "skyscraper", "#91e9ed", "SPICE TOWER", 150],
    [10890, 1916, 260, 148, "skyscraper", "#c2a8ff", "KILN PLAZA", 122],
    [11220, 1916, 230, 148, "tower", "#ffc284", "TEA LOFTS", 86],
    [9560, 3490, 320, 220, "skyscraper", "#ff85bc", "AMBER SPIRE", 148],
    [9970, 3510, 300, 210, "skyscraper", "#ffc284", "MARKET CTR", 134],
    [10360, 3540, 290, 190, "skyscraper", "#91adff", "BRASS LOFT", 120],
    [11145, 3505, 295, 215, "skyscraper", "#81ded8", "EAST CROWN", 140],
  ]) building(bx, by, bw, bh, kind, col, sign, hgt);
  for (const [lx, ly, c] of [
    [9930, 2068, "#ffc284"], [10345, 2068, "#f59ab1"], [10820, 2068, "#91e9ed"],
    [9930, 3760, "#ff85bc"], [10320, 3760, "#ffc284"], [11095, 3760, "#81ded8"],
  ]) LAMPS.push({ x: lx, y: ly, c });
  for (const [i, x] of [9710, 9950, 10200, 10580, 10830, 11195].entries()) {
    PROPS.push({ kind: "market-stall", x, y: 2575 + (i % 2) * 10,
      c: ["#ad4d68", "#44958b", "#b97346"][i % 3] });
  }
  site("copper-bell", "Market Bell", 10345, 2640, market,
    "The bell opens the market each night. Vendors count four beats between rings.", "bell");
  site("copper-exchange", "Tape Exchange", 11055, 3050, market,
    "A repair tag refers to the same six serial numbers as the relay permits.", "radio",
    "Repair tag. All six relays received the same replacement switch on the same night.");
  NPCS.push({
    name: "Nell", x: 10180, y: 2730, color: market, coat: "#5a323e",
    voice: {
      goal: "Close her stall early and figure out who bought out her spare switches.",
      quirks: "Rapid vendor banter, prices/receipts/serials, sharp wry disbelief.",
      worldview: "Sells to anyone except sketchy couriers dodging receipts.",
    },
    line: "Some trench-coat bought every spare switch I stocked, paid exact cash, and flashed a quay dispatch slip. Spooky!",
    lines: [
      "Some trench-coat bought every spare switch I stocked, paid exact cash, and flashed a quay dispatch slip. Spooky!",
      "Look, I want to shut the awning by two—if you're buying cassettes, point fast!",
      "No receipt, no warranty, and definitely no humming 'quiet' in my market aisle.",
    ],
  });
  station("sub-copper", "Copper Night Market", 9580, 3080, market);
  const exchange = building(10750, 3550, 308, 170, "vinyl", market, "RECORD ARCHIVE", 70);

  const quay = "#81ded8";
  district("breakwater", "East Breakwater", 11690, 2200, 2020, 1870, quay, "#273c49", "yard");
  promenade(11820, 3560, 1660, quay, "teal");
  for (const [i, label] of ["FREIGHT", "PUMP HOUSE", "FERRY DEPOT", "WATER OFFICE"].entries()) {
    building(11860 + (i % 2) * 900, i < 2 ? 2340 : 2920, 382, 183, i < 2 ? "tower" : "subway", quay, label, 72);
  }
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 5; i++) building(12450 + i * 150, 3715 + row * 128, 110, 64, "container", i % 2 ? quay : market, "", 33);
  }
  site("quay-ledger", "Harbor Dispatch", 12100, 3190, quay,
    "The harbor ledger lists six loads as sound equipment.", "radio",
    "Harbor ledger. Six crates left for the relays. The manifest lists switches. The return page is missing.");
  site("quay-lights", "Tide Lights", 13320, 4085, quay,
    "The lights mark the route around the sandbars.", "beacon");
  NPCS.push({
    name: "Ferry Keeper", x: 12590, y: 4115, color: quay, coat: "#284452",
    voice: {
      goal: "Tie up the last harbor ferry before midnight fog locks the piers.",
      quirks: "Crisp timetable directives, matter-of-fact pacing.",
      worldview: "Indifferent to radio drama as long as riders respect the gangplank.",
    },
    line: "Tap whichever island you want on the gangway board—return ferry runs right back to this dock.",
    lines: [
      "Tap whichever island you want on the gangway board—return ferry runs right back to this dock.",
      "Watch your footing on the planks. Fog's thickening up fast tonight.",
      "No fare tonight. Just hop aboard when you're ready.",
    ],
  });
  station("sub-quay", "East Breakwater", 11845, 3970, quay);
  const dispatch = building(11940, 3500, 296, 132, "subway", quay, "DISPATCH OFFICE", 60);

  function island(id, name, x, y, w, h, color, bridgeX) {
    ISLANDS.push({ id, name, x, y, w, h, bridgeX, bridgeW: bridgeX ? 128 : 0 });
    district(id, name, x, y, w, h, color, "#254843", "park");
    if (bridgeX) BRIDGES.push({ x: bridgeX, y: CANAL_Y - 30, w: 128, h: y - CANAL_Y + 99, name: "Juniper Causeway" });
  }

  const juniper = "#b6de8b";
  island("juniper", "Juniper Key", 9540, 5330, 1450, 1000, juniper, 9980);
  promenade(9630, 5960, 1210, "#b3daa0", "pine");
  building(10190, 5580, 355, 185, "tower", juniper, "GLASSHOUSE", 77);
  site("juniper-house", "Juniper Glasshouse", 10365, 5830, juniper,
    "The greenhouse keeps rare plants safe from salt spray.", "lens");
  site("juniper-grove", "Seed Garden", 10780, 6065, juniper,
    "Every tray has the name of the district that supplied its seeds.", "chimes");
  NPCS.push({
    name: "Mara", x: 10490, y: 5900, color: juniper, coat: "#324d3b",
    voice: {
      goal: "Shield rare greenhouse seedlings from tonight's salt spray.",
      quirks: "Warm botanical care, seed/soil talk, gentle practical directions.",
      worldview: "Convinced plants sprout better with bass; thinks Quiet Hours ruin gardens.",
    },
    line: "Mind the latch—salt spray scorches the fern trays. Causeway leads back to East Breakwater; ferries hop to Needle and Far Lantern.",
    lines: [
      "Mind the latch—salt spray scorches the fern trays. Causeway leads back to East Breakwater; ferries hop to Needle and Far Lantern.",
      "My tomatoes grew two inches wider during your last rehearsal. Bureau botanists wouldn't believe it.",
      "Quiet Hours? Terrible for seedlings. Everything living likes a steady groove.",
    ],
  });

  const needle = "#ffb185";
  island("needle", "Needle Island", 11900, 6230, 1240, 1060, needle, 0);
  promenade(12060, 7020, 914, needle, "gold");
  const press = building(12080, 6430, 406, 190, "vinyl", needle, "NEEDLE PRESS", 80);
  building(12660, 6480, 282, 142, "bodega", needle, "WORKSHOP");
  site("needle-press", "Needle Press", 12275, 6750, needle,
    "This press makes small runs of records for the harbor stations.", "record");
  site("needle-test", "Test Groove", 12900, 6860, needle,
    "The label says to play this test cut if the city goes quiet.", "record",
    "Test cut. A voice asks the operators to stay off the air after midnight. A second voice says to keep a copy.");
  NPCS.push({
    name: "Press Operator", x: 12500, y: 6750, color: needle, coat: "#523139",
    voice: {
      goal: "Keep the unconfiscated test-cut record hidden before inspectors raid the pier.",
      quirks: "Hushed quick clauses, glances over shoulder, ink-and-vinyl talk.",
      worldview: "Nervous about shutdowns, too stubborn to destroy a real bootleg.",
    },
    line: "Keep your voice down—someone cut a record minutes before the blackout. The test copy's still stashed outside the workshop.",
    lines: [
      "Keep your voice down—someone cut a record minutes before the blackout. The test copy's still stashed outside the workshop.",
      "My thumbs are stained permanent indigo, and I'd still press a hundred more if you asked.",
      "Saw a grey cutter eyeing our dock last Tuesday. Never trust a boat with no music.",
    ],
  });

  const lantern = "#f9d477";
  island("far-lantern", "Far Lantern", 6580, 6790, 1300, 1090, lantern, 0);
  promenade(6740, 7570, 990, lantern, "pine");
  building(7020, 6990, 380, 186, "tower", lantern, "SIGNAL HOUSE", 98);
  site("lantern-beacon", "Outer Beacon", 7220, 7220, lantern,
    "The last harbor lamp stays on after the station closes.", "beacon");
  site("lantern-steps", "Listening Steps", 7710, 7680, lantern,
    "The steps face the city. You can see the spire when the rain clears.", "chimes");
  NPCS.push({
    name: "Beam Keeper", x: 7440, y: 7440, color: lantern, coat: "#473b26",
    voice: {
      goal: "Hold the outer harbor beacon steady until morning light.",
      quirks: "Spare 3-to-6-word watchman cadence; ancient calm.",
      worldview: "Outlived three quiet decrees; knows music always returns.",
    },
    line: "Warning came from town. We kept the beacon lit.",
    lines: [
      "Warning came from town. We kept the beacon lit.",
      "Fog passes. Good songs stay.",
      "Outer water remembers loud nights.",
    ],
  });

  BOATS.push(
    { x: 11490, y: 5650, angle: 0.2, c: juniper, ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 11530, y: 6890, angle: 0.12, c: needle, ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 8070, y: 7430, angle: -0.12, c: lantern, ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 3790, y: 6560, angle: -0.25, c: "#ff85bc", ox: 0, oy: 0, vx: 0, vy: 0 },
    { x: 3620, y: 7220, angle: 0.15, c: "#79d8f0", ox: 0, oy: 0, vx: 0, vy: 0 }
  );

  // --- WEST DISTRICT EXPANSION: Saltglass Yard (mainland terracotta foundry) + Driftwood Cove (golden sandy beach island!) ---
  const salt = "#f0a46d";
  const cove = "#5ce1d6";
  // Give the mainland West Docks its own warm industrial surface & seaside ferry strip
  PLAZAS.push({ x: 80, y: 1940, w: 1740, h: 2290, style: "foundry", color: "#3d2629", border: salt });
  const westStalls = [
    [1300, 4125, "#e06d53"], [1415, 4125, "#42a59b"], [1710, 4125, "#f0a46d"],
    [290, 4125, "#e06d53"], [430, 4125, "#f5be5b"],
  ];
  for (const [x, y, c] of westStalls) PROPS.push({ kind: "market-stall", x, y, c });
  site("saltglass-wharf", "Saltglass Wharf", 1625, 4085, salt,
    "Rust-amber dock lamps guide midnight ferries south to the sandy beach at Driftwood Cove.", "beacon");

  // Brand-new sunny West Island district stretching east & northeast into a sandy beach cape!
  ISLANDS.push({ id: "driftwood", name: "Driftwood Cove", x: 280, y: 5600, w: 3260, h: 1940, bridgeX: 0, bridgeW: 0, theme: "beach" });
  const driftwoodArea = district("driftwood", "Driftwood Cove", 280, 5600, 3260, 1940, cove, "#d9b073", "beach");
  driftwoodArea.theme = "beach";
  promenade(440, 7250, 2320, "#ffd166", ["palm", "palm", "teal", "palm", "gold"]);
  promenade(440, 6260, 2240, "#ff97c2", ["palm", "sakura", "palm", "teal"]);
  const surfShack = building(490, 6460, 290, 146, "bodega", "#ff85bc", "SURF SHOP", 52);
  const tideCafe = building(970, 6440, 280, 152, "ramen", "#79d8f0", "TIDE CAFE", 54);
  const shellArcade = building(1490, 6460, 330, 164, "arcade", "#ffd166", "SHELL ARCADE", 62);
  building(640, 6910, 250, 134, "vinyl", "#8ee6a8", "BUBBLE VINYL", 50);
  building(1560, 6920, 290, 136, "bodega", "#ff97c2", "KELP BAR", 48);
  building(2420, 6420, 280, 148, "bodega", "#5ce1d6", "SUNSET DECK", 54);
  building(2790, 6960, 290, 146, "ramen", "#ffd166", "CORAL GRILL", 52);
  for (const [tx, ty, r, kind] of [
    [2320, 6260, 26, "palm"], [2790, 6220, 26, "palm"], [2960, 5860, 24, "palm"],
    [3250, 6240, 26, "teal"], [3270, 6820, 25, "palm"], [2520, 7180, 25, "gold"],
  ]) TREES.push({ x: tx, y: ty, r, kind });
  LAMPS.push(
    { x: 2660, y: 6790, c: "#ffd166" }, { x: 3040, y: 6580, c: "#5ce1d6" },
    { x: 3070, y: 5940, c: "#ff97c2" }, { x: 2940, y: 5830, c: "#ffd166" }
  );
  for (const [i, x] of [980, 1140, 1300, 2240, 2420].entries()) {
    PROPS.push({ kind: "market-stall", x, y: i < 3 ? 7020 : 6840, c: ["#ff85bc", "#4ecdc4", "#ffd166"][i % 3] });
  }
  site("cove-stage", "Shell Stage", 1210, 6810, "#ff85bc",
    "Kids stack conch shells around the speaker stack so the tide sings harmony at low water.", "chimes");
  site("cove-arch", "Saltglass Arch", 1980, 6780, cove,
    "Sun-bleached sea glass tinkles when the Harbor Launch foghorn echoes across the lagoon.", "lens");
  site("cove-cape", "Driftwood Point", 2990, 6080, "#ffd166",
    "The long sandy spit curves northeast into Grand Harbor, catching sunrise across the bay.", "beacon");
  NPCS.push(
    {
      name: "Captain Fizz", x: 1315, y: 6840, color: "#ffd166", coat: "#5c3f26",
      voice: {
        goal: "Keep Driftwood's beach speakers roaring and stay ahead of SIREN-4.",
        quirks: "Wild pirate-surf slang ('Ahoy!', 'gnarly', 'barnacle-brains'), loud grins.",
        worldview: "Sworn enemy of dreary purple brick and Bureau harbor patrols.",
      },
      line: "Ahoy! Fed up with rainy purple brick? Driftwood Cove stays bright, sandy, and gnarly-loud all night!",
      lines: [
        "Ahoy! Fed up with rainy purple brick? Driftwood Cove stays bright, sandy, and gnarly-loud all night!",
        "My conch-shell speaker rig shakes crabs straight out their bunkers! Pure surf-pirate science!",
        "If those Bureau barnacle-brains want quiet water, they can paddle back to dry dock!",
      ],
    },
    {
      name: "Sunny", x: 790, y: 6700, color: "#ff85bc", coat: "#59324b",
      voice: {
        goal: "Point cool visitors toward the secret Shell Arcade bootleg tape.",
        quirks: "Bubbly whispered beach slang, 'shhh!', playful conspiratorial sparkle.",
        worldview: "Thinks Clerk Vale desperately needs a vacation and flip-flops.",
      },
      line: "Shhh—duck inside Shell Arcade if you wanna spin the secret beach-bum bootleg. Don't breathe a word to Clerk Vale!",
      lines: [
        "Shhh—duck inside Shell Arcade if you wanna spin the secret beach-bum bootleg. Don't breathe a word to Clerk Vale!",
        "Seriously, imagine wearing a grey tie on a beach. Couldn't be me!",
        "Seagulls harmonize better than half the mainland anyway.",
      ],
    }
  );

  // West Highlands distinct zen terrace label & landmark so NW feels calm & distinct from NE Prism Ward
  PLAZAS.push({ x: 140, y: 120, w: 2120, h: 1480, style: "zen", color: "#213630", border: "#f7a8c4" });
  site("bamboo-bell", "Cloudbell Gate", 1280, 690, "#f7a8c4",
    "Struck once per hour in mossy silence — until the pirates wired a cowbell microphone inside.", "bell");

  // --- NORTHWEST LAKE DISTRICT (`Mirror Lake`) ---
  const lakeCol = "#6bd4e8";
  const lakeDistrict = district("mirror-lake", "Mirror Lake", -1740, -140, 1600, 1780, lakeCol, "#284c47", "lake");
  const boathouse = building(-1080, -10, 260, 150, "vinyl", lakeCol, "LAKE HOUSE", 58);
  building(-1540, -10, 240, 146, "bodega", "#a5d995", "PINE LODGE", 54);
  for (const [x, y, r, kind] of [
    [-1650, 420, 30, "pine"], [-1640, 1140, 28, "pine"], [-1620, 1380, 26, "gold"],
    [-930, 815, 24, "pine"], [-855, 815, 22, "sakura"], [-360, 1500, 26, "teal"], [-1280, 1510, 24, "pine"],
  ]) TREES.push({ x, y, r, kind });
  LAMPS.push({ x: -1200, y: 825, c: lakeCol }, { x: -640, y: 825, c: lakeCol }, { x: -890, y: 196, c: "#ffe5a3" });
  site("lake-dock", "Mirror Dock", -846, 200, lakeCol,
    "Fresh snowmelt pours off Ironcrag Peaks right into Mirror Lake — the calmest mirror in the city.", "beacon");
  site("lake-islet", "Echo Pine Islet", -890, 915, "#8ee6a8",
    "Drop a whisper off the footbridge and the mountain cliffs echo it back in 120 BPM.", "chimes");
  NPCS.push({
    name: "Oarsman Lin", x: -620, y: 196, color: lakeCol, coat: "#24474e",
    voice: {
      goal: "Row one glass-calm lap across Mirror Lake before wind ripples it.",
      quirks: "Serene water-and-oar phrasing, slow rhythmic contrasts.",
      worldview: "Loves quiet water, respects pirates who let mountain echoes breathe.",
    },
    line: "North Shore brings salt and spray; Mirror Lake holds still as glass. Walk the footbridge gently—you'll hear every ripple.",
    lines: [
      "North Shore brings salt and spray; Mirror Lake holds still as glass. Walk the footbridge gently—you'll hear every ripple.",
      "Snowmelt drops straight from Ironcrag Peaks. Cold enough to hush a brass horn.",
      "Good music knows when to hold a rest. Same as a clean oar stroke.",
    ],
  });
  station("sub-lake", "Mirror Lake", -430, 1560, lakeCol);

  // --- WEST FOOTHILLS (below ridge, bordered by Ironcrag Peaks mountain wall!) ---
  const pineCol = "#89b88e";
  district("west-foothills", "Ironcrag Foothills", -1740, 1890, 1600, 2340, pineCol, "#2c3d35", "foothills");
  building(-1360, 2240, 280, 156, "bodega", "#e8a87c", "TIMBERLINE", 58);
  building(-940, 2880, 260, 146, "ramen", "#ffd166", "PINE CABIN", 52);
  building(-1460, 3510, 270, 152, "tower", pineCol, "RANGER POST", 76);
  for (const [x, y, r, kind] of [
    [-1620, 2180, 32, "pine"], [-1580, 2540, 28, "pine"], [-1600, 2940, 34, "pine"],
    [-1560, 3360, 30, "gold"], [-1610, 3840, 32, "pine"], [-720, 2400, 28, "pine"],
    [-540, 3140, 26, "pine"], [-680, 3780, 28, "pine"], [-1160, 3120, 24, "gold"],
  ]) TREES.push({ x, y, r, kind });
  site("mountain-lookout", "Ironcrag Lookout", -1480, 2960, pineCol,
    "Sheer granite peaks seal the west valley — only radio waves climb above the snowline.", "scope");
  NPCS.push({
    name: "Ranger Pike", x: -1220, y: 2940, color: pineCol, coat: "#324938",
    voice: {
      goal: "Monitor the western ridge trail and keep folks safe by the cliff drop.",
      quirks: "Crisp field-radio ranger jargon ('ridge-line', 'sector', 'Over'), sharp & alert.",
      worldview: "Views Bureau cutters snooping along the west bay as trespassers.",
    },
    line: "Stay clear of the wet shale by the cliff face! Those twin falls feed Mirror Lake and West Harbor. Over.",
    lines: [
      "Stay clear of the wet shale by the cliff face! Those twin falls feed Mirror Lake and West Harbor. Over.",
      "Binoculars picked up strange harbor lights near West Atoll twice this week. Doesn't sit right.",
      "Trail south drops straight into Saltpine Reserve—good folk down there, loud porch radios too.",
    ],
  });

  // --- NORTH SHORE (bluff promenade & pebble beach spanning x=-1760..9520!) ---
  const shoreCol = "#9edcf2";
  district("north-shore", "North Shore", -1680, -350, 11140, 440, shoreCol, "#4a5d62", "shore");
  for (let x = 220; x <= 9000; x += 620) {
    LAMPS.push({ x, y: -195, c: "#ffe5a3" });
    TREES.push({ x: x + 220, y: -115, r: 24, kind: x % 1240 === 220 ? "pine" : "teal" });
    if (x % 1240 === 220) BENCHES.push({ x: x + 110, y: -225, orient: "h" });
  }
  STRING_LIGHTS.push({ x1: 3800, y1: -230, x2: 5400, y2: -230, c: shoreCol });
  site("north-pier", "North Shore Bluff", 4600, -210, shoreCol,
    "The Northern Ocean curves around the bluff and continues past Rookery Heights.", "beacon");
  NPCS.push({
    name: "Surfer Bea", x: 4380, y: -210, color: shoreCol, coat: "#2c4c59",
    voice: {
      goal: "Catch the glassy midnight swell rolling off the Northern Ocean.",
      quirks: "Breezy surf-zen slang ('stoked', 'tradewind', 'glassy'), chill elongated groove.",
      worldview: "Thinks mainland rules blow away the instant ocean spray hits your collar.",
    },
    line: "Duuude, the exact same tradewind carries salt from Northern Ocean clear down to Prism Ward. Totally glassy out there.",
    lines: [
      "Duuude, the exact same tradewind carries salt from Northern Ocean clear down to Prism Ward. Totally glassy out there.",
      "Stoked you got the Spire shaking—waves practically snap on the snare when the breeze lines up.",
      "Bureau handed me a wet ticket once. Folded it into a paper boat. Best launch ever.",
    ],
  });
  station("sub-north", "North Shore", 4920, -195, shoreCol);

  // Repurpose the central-northeast TEA bodega (just 1 block NE of 00.00 FM Plaza!) into `AIR & SOLE` shop!
  const bootBldg = BUILDINGS.find((b) => b.x === 4845 && b.y === 2510);
  if (bootBldg) { bootBldg.sign = "AIR & SOLE"; bootBldg.accent = "#d4ee91"; bootBldg.kind = "arcade"; }
  const bootDoor = bootBldg
    ? { x: bootBldg.x + bootBldg.w / 2, y: bootBldg.y + bootBldg.h + 20, label: "AIR & SOLE" }
    : { x: 4990, y: 2650, label: "AIR & SOLE" };
  NPCS.push({
    name: "Cobbler Pip", x: 4910, y: 2678, color: "#d4ee91", coat: "#3b4730",
    voice: {
      goal: "Fit the last pair of Spring Boots and clear his jetpack shelf post-broadcast.",
      quirks: "Proud crafty cobbler talk ('coils', 'laces', 'sole-stitch'), fussy energy.",
      worldview: "Never sells bounce gear to Bureau flatfoots; saves the good hardware for rebels.",
    },
    line: "Six relays stitched tight—that's what unlocks my Spring Boots! Come back once you're on air and we'll talk jetpack, eh?",
    lines: [
      "Six relays stitched tight—that's what unlocks my Spring Boots! Come back once you're on air and we'll talk jetpack, eh?",
      "Bureau inspector begged for cushioned soles. I gave him wooden clogs! Proper heel discipline!",
      "Coil tension's calibrated right to 120 BPM. Mind your ankles over the north ridge wall!",
    ],
  });

  // Convert the central SYNTH arcade (5215, 2510, right beside the Neon Cruiser!) into `CAR GARAGE` (relay-tiered upgrades!)
  const carBldg = BUILDINGS.find((b) => b.x === 5215 && b.y === 2510);
  if (carBldg) { carBldg.sign = "GARAGE"; carBldg.accent = "#ff85bc"; carBldg.kind = "arcade"; }
  const carDoor = carBldg
    ? { x: carBldg.x + carBldg.w / 2, y: carBldg.y + carBldg.h + 20, label: "CAR GARAGE" }
    : { x: 5360, y: 2650, label: "CAR GARAGE" };

  // Make the existing Boat Shop on West Lantern Atoll (1030, 5535) enterable for relay-tiered boat upgrades!
  const boatBldg = BUILDINGS.find((b) => b.x === 1030 && b.y === 5535);
  const boatDoor = boatBldg
    ? { x: boatBldg.x + boatBldg.w / 2, y: boatBldg.y + boatBldg.h + 20, label: "BOAT SHOP" }
    : { x: 1090, y: 5645, label: "BOAT SHOP" };

  function room(id, name, door, color, props, exhibit) {
    INTERIORS[id] = {
      id, name, color, w: 660, h: 420, wall: "#271a32",
      exit: { x: 330, y: 392 }, spawn: { x: 330, y: 332 }, props,
      exhibits: Array.isArray(exhibit) ? exhibit : exhibit ? [exhibit] : [],
    };
    return { interiorId: id, door, itemColor: color };
  }

  // --- SALTPINE RESERVE: upper/middle-class coastal residential neighborhood ---
  const saltClub = building(-480, 5110, 270, 158, "tower", "#8fd4d0", "SALTPINE CLUB", 64);

  const annex = BUILDINGS.find((b) => b.x === 6560 && b.y === 800);
  if (annex) { annex.sign = "CONTROL ANNEX"; annex.accent = "#ffbd59"; }

  const doors = [
    room("far-lantern-beacon", "Far Lantern Signal House",
      { x: 7210, y: 7198, label: "SIGNAL HOUSE" }, lantern, [
        { kind: "board", x: 188, y: 22, w: 284, h: 28, c: lantern, label: "OUTER BEACON" },
        { kind: "crate", x: 102, y: 112, w: 166, h: 53, c: "#645063", label: "SPARE LAMPS" },
        { kind: "turntable", x: 438, y: 190, w: 146, h: 48, c: lantern },
        { kind: "bench", x: 125, y: 246, w: 155, h: 32, c: "#645063" },
      ]),
    room("bureau-annex", "Bureau Control Annex",
      { x: 6740, y: 1062, label: "CONTROL ANNEX" }, "#ffbd59", [
        { kind: "board", x: 190, y: 22, w: 280, h: 28, c: "#ffbd59", label: "QUIET HOURS CONTROL" },
        { kind: "locker", x: 96, y: 82, w: 90, h: 63, c: "#5f5063" },
        { kind: "switch", x: 126, y: 136, w: 120, h: 45, c: "#b88958" },
        { kind: "terminal", x: 428, y: 85, w: 172, h: 46, c: "#ffbd59" },
        { kind: "crate", x: 390, y: 278, w: 133, h: 52, c: "#5c4b62", label: "LIMITERS" },
      ]),
    room("east-archive", "Record Archive", exchange, market, [
      { kind: "board", x: 210, y: 22, w: 240, h: 28, c: market, label: "LOCAL RELEASES" },
      { kind: "crate", x: 82, y: 124, w: 180, h: 52, c: "#684657", label: "MARKET RECORDS" },
      { kind: "crate", x: 395, y: 124, w: 180, h: 52, c: "#624454", label: "HARBOR RECORDS" },
      { kind: "turntable", x: 250, y: 229, w: 160, h: 44, c: market },
    ], { x: 330, y: 290, art: "record", label: "Listen to the archive", note: "The old recordings name all six relay operators. The most recent recording lists only one office." }),
    room("east-dispatch", "Dispatch Office", dispatch, quay, [
      { kind: "board", x: 196, y: 22, w: 268, h: 28, c: quay, label: "EAST FERRY DISPATCH" },
      { kind: "counter", x: 94, y: 118, w: 226, h: 48, c: "#3e6468", label: "FERRY SCHEDULE" },
      { kind: "locker", x: 482, y: 110, w: 76, h: 58, c: "#366563" },
      { kind: "bench", x: 426, y: 244, w: 145, h: 32, c: "#673f43" },
    ], { x: 207, y: 184, art: "paper", label: "Read the ferry schedule", note: "The night ferry stays in service when the radio is silent. The crew uses lights to confirm each stop." }),
    room("needle-workroom", "Needle Press Workroom", press, needle, [
      { kind: "board", x: 196, y: 22, w: 268, h: 28, c: needle, label: "NEEDLE PRESS" },
      { kind: "turntable", x: 102, y: 120, w: 160, h: 44, c: needle },
      { kind: "turntable", x: 398, y: 120, w: 160, h: 44, c: needle },
      { kind: "counter", x: 221, y: 226, w: 218, h: 46, c: "#784c56", label: "TEST COPIES" },
    ], { x: 330, y: 289, art: "paper", label: "Read the press notes", note: "The press operator made two copies of the test cut. A note says to keep one copy away from the city." }),
    room("driftwood-arcade", "Shell Arcade", shellArcade, "#ffd166", [
      { kind: "board", x: 190, y: 22, w: 280, h: 28, c: cove, label: "DRIFTWOOD SURF & SOUND" },
      { kind: "turntable", x: 96, y: 128, w: 160, h: 44, c: "#ff85bc" },
      { kind: "crate", x: 392, y: 122, w: 182, h: 52, c: "#3ea4a8", label: "BEACH BOOTLEGS" },
      { kind: "bench", x: 220, y: 236, w: 220, h: 32, c: "#c9965c" },
    ], { x: 330, y: 286, art: "record", label: "Check the beach bootleg", note: "Sticker on the sleeve: 'Recorded during low tide with a seagull backup choir. Play loud enough to annoy Clerk Vale.'" }),
    room("lake-boathouse", "Lake Boathouse", boathouse, lakeCol, [
      { kind: "board", x: 196, y: 22, w: 268, h: 28, c: lakeCol, label: "MIRROR LAKE DOCK LOG" },
      { kind: "crate", x: 92, y: 126, w: 182, h: 50, c: "#3e6468", label: "OARS & REELS" },
      { kind: "turntable", x: 386, y: 128, w: 160, h: 44, c: lakeCol },
      { kind: "bench", x: 210, y: 238, w: 240, h: 32, c: "#675142" },
    ], { x: 330, y: 286, art: "paper", label: "Read the lake log", note: "Snowmelt from Ironcrag Peaks stays quiet at dawn, carrying bass notes cleanly across the entire basin." }),
    room("boot-shop", "Air & Sole", bootDoor, "#d4ee91", [
      { kind: "board", x: 188, y: 22, w: 284, h: 28, c: "#d4ee91", label: "BOOTS & FLIGHT GEAR" },
      { kind: "crate", x: 86, y: 120, w: 170, h: 52, c: "#3b543a", label: "COIL SOLES" },
      { kind: "crate", x: 404, y: 120, w: 170, h: 52, c: "#3b543a", label: "TWIN THRUSTERS" },
      { kind: "bench", x: 218, y: 240, w: 224, h: 30, c: "#6a4c3e" },
    ], [
      { x: 264, y: 281, art: "boots", boots: true, label: "Equip Spring Boots", note: "Spring Boots equipped. Press Space or tap Jump outdoors. You can clear the north wall and jump over traffic." },
      { x: 394, y: 281, art: "jetpack", jetpack: true, label: "Equip Jetpack", note: "Jetpack equipped. Hold J (or Fly) to soar — works even mid-jump! Hold Shift in the air for jet boost. Fuel refills quickly on the ground." },
    ]),
    room("car-shop", "Neon Tune-Up Garage", carDoor, "#ff85bc", [
      { kind: "board", x: 184, y: 22, w: 292, h: 28, c: "#ff85bc", label: "GARAGE · TIERS & CUSTOM SHOP" },
      { kind: "crate", x: 84, y: 120, w: 174, h: 52, c: "#4b2c4c", label: "TURBO KITS" },
      { kind: "crate", x: 402, y: 120, w: 174, h: 52, c: "#4b2c4c", label: "PAINT CANS" },
      { kind: "bench", x: 204, y: 238, w: 252, h: 32, c: "#6a4a5e" },
    ], [
      { x: 256, y: 284, upgrade: "car", tab: "tier", art: "engine", label: "Neon Cruiser Tiers", note: "Select any unlocked engine/aero tier. Higher tiers change your cruiser's look and speed." },
      { x: 404, y: 284, upgrade: "car", tab: "look", art: "spray", label: "Paint & Decals Bay", note: "Customize paint and racing liveries. Connect more relays for fancier designs!" },
    ]),
    room("boat-shop", "Lantern Drydock", boatDoor, "#79d8f0", [
      { kind: "board", x: 184, y: 22, w: 292, h: 28, c: "#79d8f0", label: "DRYDOCK · HULLS & PAINT BAY" },
      { kind: "crate", x: 84, y: 120, w: 174, h: 52, c: "#284c5c", label: "HYDROFOILS" },
      { kind: "crate", x: 402, y: 120, w: 174, h: 52, c: "#284c5c", label: "HULL PAINTS" },
      { kind: "bench", x: 204, y: 238, w: 252, h: 32, c: "#5a4638" },
    ], [
      { x: 256, y: 284, upgrade: "boat", tab: "tier", art: "propeller", label: "Harbor Launch Tiers", note: "Select any unlocked hull tier. Higher tiers add twin props, hydrofoils, and twin jets." },
      { x: 404, y: 284, upgrade: "boat", tab: "look", art: "spray", label: "Paint & Hull Art", note: "Customize hull colors and deck liveries. Connect more relays for fancier designs!" },
    ]),
    room("saltpine-club", "Saltpine Clubhouse", saltClub, "#8fd4d0", [
      { kind: "board", x: 176, y: 22, w: 308, h: 28, c: "#8fd4d0", label: "SALTPINE NEIGHBORHOOD BOARD" },
      { kind: "turntable", x: 96, y: 124, w: 160, h: 46, c: "#a5d995" },
      { kind: "crate", x: 398, y: 122, w: 174, h: 50, c: "#3f5f56", label: "PORCH VINYL" },
      { kind: "bench", x: 214, y: 238, w: 232, h: 32, c: "#6a4c3e" },
    ], { x: 330, y: 288, art: "paper", label: "Read HOA fine notices", note: "Fourteen 'Quiet Hours' fines issued on one block in a week. Clara stamped '00.00 FM' across the back of every single envelope." }),
  ];

  const ferryStops = [
    { id: "ferry-west", name: "Saltglass Pier", x: 1560, y: CANAL_Y - 100, color: salt },
    { id: "ferry-driftwood", name: "Driftwood Cove", x: 3110, y: 5740, color: cove },
    { id: "ferry-east", name: "East Breakwater", x: 12720, y: CANAL_Y - 100, color: quay },
    { id: "ferry-juniper", name: "Juniper Key", x: 9695, y: 6150, color: juniper },
    { id: "ferry-needle", name: "Needle Island", x: 12170, y: 7110, color: needle },
    { id: "ferry-lantern", name: "Far Lantern", x: 6810, y: 7750, color: lantern },
  ];

  for (const [bx, by, bw, bh, kind, col, sign, hgt] of [
    [-1460, 4560, 260, 152, "apartment", "#a8c7a0", "CEDAR VILLA", 56],
    [-520, 4520, 270, 156, "bodega", "#f0c49a", "COVE HOUSE", 54],
    [-1480, 5140, 280, 160, "apartment", "#c7b6e8", "PINE MANOR", 60],
    [-1470, 5860, 270, 156, "apartment", "#f2b6a0", "TERRACE HOME", 56],
    [-480, 5840, 265, 152, "bodega", "#e6d68a", "SALT COTTAGE", 52],
    [-1390, 6460, 260, 148, "apartment", "#9edcf2", "DUNE LODGE", 52],
    // Dense neighborhood infill: corner shops, coastal townhomes, vinyl & bookshop!
    [-1560, 4190, 250, 144, "bodega", "#b9dfbc", "BAKERY", 50],
    [-510, 4175, 270, 148, "ramen", "#f7c29e", "PINE CAFE", 52],
    [-1600, 4845, 248, 140, "bodega", "#d4ee91", "FLORIST", 48],
    [-490, 4800, 258, 146, "apartment", "#a5abff", "BAYVIEW", 56],
    [-1600, 5495, 252, 144, "vinyl", "#f59ab1", "PORCH VINYL", 50],
    [-490, 6220, 262, 148, "apartment", "#ffd166", "CEDAR MEWS", 54],
    [-140, 6080, 240, 142, "bodega", "#ffe5a3", "SEA MARKET", 48],
    [-1550, 6920, 255, 146, "apartment", "#a8c7a0", "SOUTH PINES", 54],
    [-1050, 6920, 260, 146, "bodega", "#79d8f0", "TIDE BOOKS", 50],
    [-480, 6920, 265, 148, "apartment", "#f7a8c4", "DRIFT HOUSE", 56],
  ]) building(bx, by, bw, bh, kind, col, sign, hgt);
  // Neighborhood pocket parks framing Saltpine's residential avenues
  for (const [px, py, pw, ph, border] of [
    [-1600, 6100, 420, 270, "#89b88e"],
    [-340, 5420, 360, 340, "#a5d995"],
    [-1280, 7120, 740, 220, "#9edcf2"],
  ]) PLAZAS.push({ x: px, y: py, w: pw, h: ph, style: "park", color: "#2c4546", border });
  // Saltpine Reserve metro entrance beside the gazebo roundabout & Clubhouse!
  station("sub-saltpine", "Saltpine Reserve", -560, 5405, "#a5d995");
  site("saltpine-gazebo", "Saltpine Gazebo", -820, 5600, "#a5d995",
    "Neighbors meet under this gazebo whenever the Bureau posts another Quiet Hours fine.", "chimes");
  site("saltpine-overlook", "South Pine Bluffs", -920, 7250, "#89b88e",
    "Benches facing the outer breakers where locals bring thermoses and portable cassette players.", "scope");
  site("saltpine-mailboxes", "Porch Post Box", -1290, 5580, "#a5d995",
    "Someone taped hand-drawn 00.00 FM frequency stickers to every mailbox on the block.", "radio");
  NPCS.push(
    {
      name: "Clara", x: -630, y: 5580, color: "#a5d995", coat: "#324f45",
      voice: {
        goal: "Cover every HOA Quiet Hours fine on her block with 00.00 FM stickers.",
        quirks: "Warm suburban-rebel sass, brisk block gossip, sharp dry irony.",
        worldview: "Furious at the Bureau ticketing Saltpine porches fourteen times in one week.",
      },
      line: "Welcome to Saltpine Reserve! Quiet streets, sure—doesn't mean the Bureau gets to unplug our porch radios!",
      lines: [
        "Welcome to Saltpine Reserve! Quiet streets, sure—doesn't mean the Bureau gets to unplug our porch radios!",
        "Fourteen Quiet Hours notices on one block! I'm framing the next one right next to my vinyl rack.",
        "Duck into Saltpine Club if you want tea and HOA gossip. Bring stickers!",
      ],
    },
    {
      name: "Arthur", x: -1310, y: 6280, color: "#ffe5a3", coat: "#4c3e2a",
      voice: {
        goal: "Get his groceries home without trekking around Ironcrag Foothills.",
        quirks: "Chatty retiree kvetching laced with sincere joy about the new metro stop.",
        worldview: "Loves quiet afternoon naps, hates pompous suits policing the dial.",
      },
      line: "Bless whoever dug that Saltpine metro stop by the gazebo! Saves my knees hauling cabbages past Ironcrag Foothills.",
      lines: [
        "Bless whoever dug that Saltpine metro stop by the gazebo! Saves my knees hauling cabbages past Ironcrag Foothills.",
        "I like a quiet nap as much as the next fellow—just on MY terms, not Inspector Mute's!",
        "Back in my day we hid crystal radios inside soup tins. You kids get neon headphones!",
      ],
    },
    {
      name: "Maya", x: -240, y: 6465, color: "#f7a8c4", coat: "#4f2d43",
      voice: {
        goal: "Walk off dinner along the cove path before evening mist settles.",
        quirks: "Light breezy small talk, sensory coastal notes (pine needles, warm sand).",
        worldview: "Cheerfully indifferent to Bureau paperwork; loves living between forest and beach.",
      },
      line: "Smell that? Two blocks east the pine needles turn straight into warm sand and Driftwood's boardwalk.",
      lines: [
        "Smell that? Two blocks east the pine needles turn straight into warm sand and Driftwood's boardwalk.",
        "My favorite part of Saltpine is hearing waves mix with somebody's kitchen radio through the cedars.",
        "Did you check Tide Books yet? Smells like salt air and paperback glue.",
      ],
    }
  );
  for (const [mx, my, mc] of [
    [-1260, 4390, "#c77d63"], [-310, 4380, "#509e94"],
    [-1280, 5710, "#9b6aa8"], [-200, 6290, "#d9a34a"],
  ]) PROPS.push({ kind: "market-stall", x: mx, y: my, c: mc });
  for (const [lx, ly, c] of [
    [-935, 5495, "#ffe5a3"], [-705, 5495, "#ffe5a3"], [-935, 5705, "#ffe5a3"], [-705, 5705, "#ffe5a3"],
    [-900, 4740, "#ffe5a3"], [-735, 4740, "#ffe5a3"], [-900, 6160, "#ffe5a3"], [-735, 6160, "#ffe5a3"],
    [-490, 6575, "#f7e6c4"], [60, 6670, "#f7e6c4"],
    [-900, 4350, "#ffe5a3"], [-735, 4350, "#ffe5a3"], [-900, 5050, "#ffe5a3"], [-735, 5050, "#ffe5a3"],
    [-1200, 6190, "#a5d995"], [-1200, 6840, "#9edcf2"], [-560, 6840, "#f7a8c4"], [-140, 6630, "#f7e6c4"],
    [-1120, 7220, "#9edcf2"], [-720, 7220, "#9edcf2"], [-300, 5580, "#a5d995"], [-40, 5580, "#a5d995"],
    [-1480, 4760, "#ffe5a3"], [-1480, 5410, "#f59ab1"], [-1480, 6080, "#ffe5a3"], [-1480, 6780, "#9edcf2"],
  ]) LAMPS.push({ x: lx, y: ly, c });
  for (const [bx, by] of [
    [-935, 5575], [-715, 5650], [-1280, 4765], [-380, 4725], [-1260, 6060], [-360, 6040],
    [-1390, 6230], [-1110, 7260], [-740, 7260], [-220, 5640], [-360, 6460], [-1170, 5390],
    [-360, 4390], [-1220, 6860], [-560, 6860],
  ]) {
    BENCHES.push({ x: bx, y: by, orient: "h" });
  }
  STRING_LIGHTS.push(
    { x1: -935, y1: 5470, x2: -705, y2: 5470, c: "#ffe5a3" },
    { x1: -935, y1: 5690, x2: -705, y2: 5690, c: "#a5d995" },
    { x1: -1560, y1: 4370, x2: -1290, y2: 4370, c: "#f7c29e" },
    { x1: -510, y1: 4360, x2: -220, y2: 4360, c: "#ffe5a3" },
    { x1: -1160, y1: 7160, x2: -680, y2: 7160, c: "#9edcf2" },
    { x1: -310, y1: 5460, x2: -10, y2: 5460, c: "#a5d995" }
  );
  if (world.PEDESTRIANS) {
    world.PEDESTRIANS.push(
      { x0: -1260, y0: 4430, x1: -940, y1: 4430, speed: 34, t: 0.2, color: "#a5d995", coat: "#324f45" },
      { x0: -1240, y0: 5740, x1: -1020, y1: 5740, speed: 30, t: 0.6, color: "#f59ab1", coat: "#4a2c44" },
      { x0: -1140, y0: 7180, x1: -690, y1: 7180, speed: 32, t: 0.4, color: "#9edcf2", coat: "#283e54" },
      { x0: -430, y0: 6440, x1: -40, y1: 6440, speed: 36, t: 0.8, color: "#ffe5a3", coat: "#4c3e2a" }
    );
  }

  const westSpitTrees = [
    [-1580, 4440, 27, "pine"], [-1120, 4590, 24, "sakura"], [-140, 4470, 25, "pine"], [-110, 4740, 23, "gold"],
    [-1590, 5040, 28, "pine"], [-1120, 5190, 24, "teal"], [-110, 5140, 25, "pine"], [-110, 5480, 24, "sakura"],
    [-1580, 5780, 27, "teal"], [-1115, 5920, 24, "gold"], [-110, 5880, 25, "pine"], [140, 6150, 24, "teal"],
    [-1550, 6390, 26, "pine"], [-1060, 6540, 24, "sakura"], [-1380, 6860, 27, "pine"], [-1080, 7090, 25, "pine"],
    [-580, 7100, 26, "gold"], [-180, 7060, 24, "pine"], [80, 7090, 23, "gold"],
    [-580, 6360, 24, "gold"], [80, 6410, 23, "sakura"],
    // Lush extra canopy framing Saltpine blocks, pocket parks & coastline!
    [-1240, 4210, 24, "pine"], [-1020, 4290, 23, "sakura"], [-160, 4210, 26, "pine"], [120, 4340, 24, "gold"],
    [-1620, 4660, 25, "teal"], [-1050, 4770, 24, "gold"], [-140, 4920, 25, "sakura"], [60, 4960, 22, "pine"],
    [-1630, 5290, 26, "pine"], [-1080, 5390, 22, "gold"], [-60, 5300, 24, "teal"], [80, 5580, 23, "pine"],
    [-1280, 5740, 23, "sakura"], [-160, 5700, 25, "gold"], [90, 5860, 24, "sakura"], [-1500, 6160, 26, "pine"],
    [-1240, 6250, 24, "teal"], [-980, 6340, 23, "sakura"], [-1500, 6670, 26, "pine"], [-980, 6750, 24, "gold"],
    [-1220, 6760, 23, "teal"], [-1520, 7180, 26, "pine"], [-1320, 7250, 24, "sakura"], [-580, 7260, 25, "pine"],
    [-220, 7240, 24, "teal"], [260, 7230, 24, "gold"], [300, 6940, 23, "pine"], [320, 6460, 22, "sakura"],
    [290, 6140, 22, "gold"], [-620, 4380, 22, "teal"], [-600, 4980, 23, "gold"], [-600, 6080, 23, "sakura"],
    [-640, 6770, 24, "pine"], [-260, 6860, 23, "gold"], [20, 6900, 22, "teal"], [-120, 5960, 24, "pine"],
    [-1080, 4980, 24, "pine"], [-1040, 6100, 22, "gold"], [-1020, 6640, 24, "sakura"], [-360, 5350, 22, "sakura"],
    [-10, 5380, 23, "pine"], [-40, 5780, 22, "teal"], [-1040, 5690, 22, "pine"], [-1140, 5020, 22, "teal"],
    [-180, 4640, 23, "pine"], [-160, 4740, 22, "gold"], [-1400, 4390, 23, "gold"], [-1620, 6990, 25, "teal"],
  ];
  for (const [x, y, r, kind] of westSpitTrees) TREES.push({ x, y, r, kind });

  const districtById = new Map(DISTRICTS.map((entry) => [entry.id, entry]));
  const outerHarbor = { id: "outer-harbor", name: "Outer Harbor", color: "#81ded8" };
  function edgeDistrict(x, y) {
    if (y >= 4200 && y <= 7420 && x >= -1760 && x <= 210) {
      return { id: "saltpine-reserve", name: "Saltpine Reserve", color: "#89b88e" };
    }
    if (y >= 6200) return outerHarbor;
    if (x < -1700) return { id: "ironcrag", name: "Ironcrag Peaks", color: "#b7c9d9" };
    if (x < 0) return districtById.get(y < RIDGE_Y ? "mirror-lake" : "west-foothills");
    if (x < oldWidth || y >= CANAL_Y) return null;
    const east = x >= 11568;
    const id = y < RIDGE_Y ? (east ? "prism" : "rookery") : (east ? "breakwater" : "night-market");
    return districtById.get(id);
  }

  return { doors, ferryStops, edgeDistrict };
};
