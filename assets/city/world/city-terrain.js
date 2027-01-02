/* Shared coastline geometry for collision, terrain tiles and the city atlas. */
"use strict";

window.createCityTerrain = function createCityTerrain({
  world, canalY, islands, bridges, piers, organicIslandPoly, organicEllipsePoly,
}) {
  const { MOUNTAIN_X, LAKE } = world;
  const left = world.minX - 1024, right = world.w + 1024;
  const SHORE_EXTEND = 52;
  const northBank = window.CityLandscape.curve([
    [left, -390], [-2140, -378], [-1600, -505], [-840, -494], [-260, -338],
    [460, -420], [1080, -633], [1730, -614], [2340, -448], [2960, -346],
    [3560, -364], [4210, -496], [4920, -474], [5500, -368], [6110, -283],
    [6710, -371], [7370, -554], [7960, -638], [8570, -561], [9040, -398],
    [9310, -280], [9490, -60], [9525, 277], [9610, 583], [9880, 703],
    [10220, 642], [10850, 571], [11370, 643], [11850, 706], [12390, 617],
    [12900, 496], [13300, 552], [13560, 751], [13695, 1055], [13715, 1380],
    [13810, 1650], [13990, 1890], [14035, 2140], [13960, 2390], [13840, 2680],
    [13730, 3040], [13835, 3360], [13935, 3630], [13800, 3920], [13670, 4120],
    [13615, 4270], [13602, 4308], [13630, canalY + SHORE_EXTEND], [13740, canalY + SHORE_EXTEND], [right, canalY + SHORE_EXTEND],
  ]);
  const quayAnchors = [...bridges, ...piers].map(({ x, w }) => [x - 64, x + w + 64]);
  const maxShoreY = canalY + SHORE_EXTEND;
  const coves = [
    [-1510, 620, 128], [-650, 515, 72], [1890, 460, 58], [3375, 320, 52],
    [5030, 380, 56], [6930, 400, 62], [8870, 390, 58], [10870, 680, 64],
    [11970, 350, 44], [13220, 350, 54],
  ];
  const deepestCove = Math.max(...coves.map(([, , depth]) => depth));
  function southShoreY(x) {
    let inlet = 0;
    for (const [center, span, depth] of coves) {
      const t = Math.min(1, Math.abs(x - center) / span);
      inlet += depth * (0.5 + Math.cos(Math.PI * t) * 0.5);
    }
    let protection = 1;
    for (const [start, end] of quayAnchors) {
      const gap = Math.max(start - x, x - end, 0);
      if (gap < 150) protection = Math.min(protection, (gap / 150) ** 2);
    }
    return canalY + (SHORE_EXTEND - inlet) * protection;
  }
  const southBank = [];
  for (let x = left; x <= right + 48; x += 28) southBank.push([x, southShoreY(x)]);

  function shape(points) {
    const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
    return { points, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  }

  function inBounds(x, y, geometry, padding = 0) {
    return x >= geometry.minX - padding && x <= geometry.maxX + padding &&
      y >= geometry.minY - padding && y <= geometry.maxY + padding;
  }

  function contains(geometry, x, y) {
    if (!inBounds(x, y, geometry)) return false;
    let inside = false;
    const { points } = geometry;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[j], [bx, by] = points[i];
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
    }
    return inside;
  }

  function edgeAt(geometry, x, y) {
    let best = Infinity, px = x, py = y, dx = 0, dy = 0;
    const { points } = geometry;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[j], [bx, by] = points[i];
      if (Math.min(ax, bx) - x > best || x - Math.max(ax, bx) > best ||
          Math.min(ay, by) - y > best || y - Math.max(ay, by) > best) continue;
      const ux = bx - ax, uy = by - ay;
      const len2 = ux * ux + uy * uy;
      if (len2 < 0.001) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / len2));
      const cx = ax + ux * t, cy = ay + uy * t;
      const distance = Math.hypot(x - cx, y - cy);
      if (distance < best) {
        best = distance; px = cx; py = cy;
        dx = -uy / Math.sqrt(len2); dy = ux / Math.sqrt(len2);
      }
    }
    const inside = contains(geometry, x, y);
    if (best > 0.001) {
      // A vector toward the interior works on either side of the edge.
      const direction = inside ? 1 : -1;
      dx = (x - px) / best * direction; dy = (y - py) / best * direction;
    } else if (!contains(geometry, px + dx, py + dy)) {
      dx = -dx; dy = -dy;
    }
    return { x: px, y: py, distance: best, inside, dx, dy };
  }

  function nudge(entity, geometry, radius, inside) {
    const edge = edgeAt(geometry, entity.x, entity.y);
    if (edge.inside === inside && edge.distance >= radius) return false;
    const sign = inside ? 1 : -1;
    entity.x = edge.x + edge.dx * radius * sign;
    entity.y = edge.y + edge.dy * radius * sign;
    return true;
  }

  const northWater = shape([[left, world.minY - 1024], [right, world.minY - 1024], ...northBank.slice().reverse()]);
  const southWater = shape([...southBank, [right + 48, world.h + 300], [left, world.h + 300]]);
  const cx = LAKE.x + LAKE.w / 2, cy = LAKE.y + LAKE.h / 2;
  const lakeWater = shape(organicEllipsePoly(cx, cy, LAKE.w * 0.52, LAKE.h * 0.52, 2.1, 0.09, 56));
  const lakeIslet = shape(organicEllipsePoly(LAKE.islet.x + LAKE.islet.w / 2, LAKE.islet.y + LAKE.islet.h / 2,
    LAKE.islet.w * 0.52, LAKE.islet.h * 0.52, 5.4, 0.08, 32));
  const lakeBridge = { x: lakeWater.minX - 26, y: LAKE.bridgeY,
    w: lakeWater.maxX - lakeWater.minX + 52, h: LAKE.bridgeH };
  const subLakes = (world.SUB_LAKES || []).map((t) => ({
    ...t,
    water: shape(organicEllipsePoly(t.x, t.y, t.rx, t.ry, t.seed || 2.3, 0.12, 32)),
    rim: organicEllipsePoly(t.x, t.y, t.rx + 18, t.ry + 18, t.seed || 2.3, 0.12, 32),
    deep: organicEllipsePoly(t.x, t.y, t.rx * 0.62, t.ry * 0.62, t.seed || 2.3, 0.1, 28),
  }));
  // Sweeping organic coastline for Driftwood Cove extending far east & northeast into a sandy beach cape!
  const driftwoodKnots = [
    [194, 6620], [237, 6461], [320, 6335], [476, 6215], [665, 6091],
    [1180, 6035], [1820, 6055], [2280, 6080], [2540, 5940], [2740, 5710],
    [3040, 5600], [3320, 5730], [3440, 6040], [3510, 6480], [3490, 6940],
    [3320, 7280], [2960, 7470], [2380, 7520], [1640, 7515], [980, 7520],
    [533, 7454], [348, 7325], [224, 7123], [194, 6820], [194, 6620],
  ];
  const driftwoodPts = window.CityLandscape.curve(driftwoodKnots, 76);
  const growPoly = (pts, pad) => {
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x; cy += y; }
    cx /= pts.length; cy /= pts.length;
    return pts.map(([x, y]) => {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
      return [x + (dx / d) * pad, y + (dy / d) * pad];
    });
  };
  const driftwoodHalo = growPoly(driftwoodPts, 48);
  const driftwoodFoam = growPoly(driftwoodPts, 18);
  const driftwoodTrail = window.CityLandscape.curve([
    [1980, 6790], [2540, 6790], [2980, 6710], [3135, 6410], [3080, 6000], [3050, 5820],
  ], 64);

  const islandShapes = new Map(islands.map((island, index) => {
    const seed = (index + 1) * 1.7 + island.x * 0.001;
    const isRound = island.id === "juniper" || island.id === "needle" || island.id === "far-lantern";
    const poly = island.id === "driftwood"
      ? driftwoodPts
      : isRound
        ? organicEllipsePoly(
            island.x + island.w / 2, island.y + island.h / 2,
            island.id === "juniper" ? 660 : Math.max(island.w, island.h) * 0.52,
            island.id === "juniper" ? 600 : Math.max(island.w, island.h) * 0.49,
            seed, 0.04, 48
          )
        : organicIslandPoly(island.x, island.y, island.w, island.h, seed, 6, 22);
    return [island.id, shape(poly)];
  }));
  // Smooth organic coastal peninsula "Saltpine Reserve" seamlessly joining Ironcrag Foothills, Grand Harbor & Driftwood Cove
  // Wide NE headland curve avoids any sharp corner at Grand Harbor; level south coast meets Ironcrag Peaks cleanly (~90°);
  // SE coast flows into Driftwood Cove with zero pinched pocket and shares the southern beach arc.
  const SALTPINE = { x: -1960, y: 4040, w: 2660, h: 3460 };
  const saltpineCurve = window.CityLandscape.curve([
    [-1960, 4040], [-920, 4040], [450, 4040], [456, 4120], [468, 4215],
    [475, 4295], [370, 4490], [240, 4750], [175, 5070],
    [165, 5370], [225, 5685], [385, 5955], [610, 6105],
    [660, 6520], [640, 7060], [545, 7420],
    [180, 7420], [-360, 7415], [-920, 7420],
    [-1480, 7406], [-1720, 7400], [-1960, 7400], [-1960, 5600], [-1960, 4040],
  ], 64);
  const westIsthmus = shape(saltpineCurve);
  // Curving paved residential avenue + cul-de-sac garden roundabout linking Ironcrag Foothills to Driftwood Cove
  const SALTPINE_PLAZA = { x: -820, y: 5600, r: 158 };
  const westTrail = window.CityLandscape.curve([
    [-820, 3110], [-820, 3580], [-820, 4060], [-820, 4660], [-795, 5140], [-820, 5600],
    [-810, 6140], [-650, 6510], [-250, 6685], [190, 6755], [560, 6790],
  ], 56);
  const pierShapes = piers.map(({ x, y, w, h }) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]));
  const landShapes = [...islandShapes.values(), westIsthmus];
  const boatObstacles = [...pierShapes, ...landShapes];
  const EAST_BRIDGE = { x: 13398, y: 3980, w: 800, h: 126, barrierX: 13736 };
  const decks = [...bridges, ...piers, { x: EAST_BRIDGE.x, y: EAST_BRIDGE.y, w: EAST_BRIDGE.barrierX - EAST_BRIDGE.x, h: EAST_BRIDGE.h }];
  const rectContains = (box, x, y, margin = 0) => x >= box.x + margin && x <= box.x + box.w - margin &&
    y >= box.y && y <= box.y + box.h;
  const mountainFaceX = (y) => MOUNTAIN_X + 13 + Math.sin(y * 0.018) * 12 + Math.sin(y * 0.006) * 22 + Math.sin(y * 0.0026) * 29;

  function nearNorthWater(x, y, padding = 0) {
    return y < -230 + padding || (x > 9080 - padding && y < 880 + padding) ||
      (x > 13360 - padding && y < maxShoreY + 90 + padding);
  }

  function oceanAt(x, y) {
    return nearNorthWater(x, y) && contains(northWater, x, y);
  }

  function onDeck(x, y) {
    if (x < world.minX || x > world.w || y < world.minY || y > world.h) return false;
    if (x < mountainFaceX(y)) return false;
    if (x >= EAST_BRIDGE.x && x < EAST_BRIDGE.barrierX && y >= EAST_BRIDGE.y + 6 && y <= EAST_BRIDGE.y + EAST_BRIDGE.h - 6) return true;
    if (contains(westIsthmus, x, y)) return true;
    if (y < maxShoreY && (y < maxShoreY - deepestCove || y < southShoreY(x))) {
      if (oceanAt(x, y)) return false;
      if (subLakes.some((t) => contains(t.water, x, y))) return false;
      return !contains(lakeWater, x, y) || rectContains(lakeBridge, x, y) || contains(lakeIslet, x, y);
    }
    return decks.some((deck) => rectContains(deck, x, y)) || landShapes.some((land) => contains(land, x, y));
  }

  function constrainLand(entity, radius) {
    entity.x = Math.max(entity.x, mountainFaceX(entity.y) + radius);
    const onEastBridge = entity.x >= EAST_BRIDGE.x - radius &&
      entity.y >= EAST_BRIDGE.y && entity.y <= EAST_BRIDGE.y + EAST_BRIDGE.h;
    if (onEastBridge) {
      entity.x = Math.min(entity.x, EAST_BRIDGE.barrierX - radius);
      entity.y = Math.max(EAST_BRIDGE.y + 6 + radius, Math.min(entity.y, EAST_BRIDGE.y + EAST_BRIDGE.h - 6 - radius));
    } else if (nearNorthWater(entity.x, entity.y, radius)) {
      nudge(entity, northWater, radius + 1, false);
    }
    if (entity.flying) return;
    if (inBounds(entity.x, entity.y, lakeWater, radius) && !rectContains(lakeBridge, entity.x, entity.y, 0)) {
      const onBridgeX = entity.x >= lakeBridge.x - radius && entity.x <= lakeBridge.x + lakeBridge.w + radius;
      const inLake = contains(lakeWater, entity.x, entity.y);
      const nearBridgeRail = inLake && onBridgeX && entity.y >= lakeBridge.y - 18 && entity.y <= lakeBridge.y + lakeBridge.h + 18;
      const inIslet = inBounds(entity.x, entity.y, lakeIslet, radius) && contains(lakeIslet, entity.x, entity.y);
      if (inIslet) {
        nudge(entity, lakeIslet, radius, true);
      } else if (nearBridgeRail) {
        // Clamp cleanly onto the Mirror Lake footbridge guardrails instead of teleporting across the lake or onto the islet!
        entity.x = Math.max(lakeBridge.x + radius, Math.min(lakeBridge.x + lakeBridge.w - radius, entity.x));
        entity.y = Math.max(lakeBridge.y + radius, Math.min(lakeBridge.y + lakeBridge.h - radius, entity.y));
      } else {
        nudge(entity, lakeWater, radius, false);
      }
    }
    for (const t of subLakes) {
      if (inBounds(entity.x, entity.y, t.water, radius)) nudge(entity, t.water, radius, false);
    }
    if (entity.y + radius < maxShoreY - deepestCove) return;
    const shore = southShoreY(entity.x);
    if (entity.y + radius < shore) return;
    // Match bridges/piers strictly across their mouth width so brushing outside rails stays smoothly on shore/island!
    const deck = decks.find((pad) =>
      entity.x >= pad.x - 1 && entity.x <= pad.x + pad.w + 1 &&
      entity.y >= pad.y - 2 && entity.y <= pad.y + pad.h + 40
    );
    if (deck) {
      entity.x = Math.max(deck.x + radius, Math.min(entity.x, deck.x + deck.w - radius));
      if (!landShapes.some((land) => contains(land, entity.x, entity.y))) {
        entity.y = Math.min(entity.y, deck.y + deck.h - radius);
      }
      return;
    }
    for (const land of landShapes) {
      if (!inBounds(entity.x, entity.y, land, 48)) continue;
      const edge = edgeAt(land, entity.x, entity.y);
      if (!edge.inside && edge.distance > 48) continue;
      // Seamless union across Saltpine Reserve, Driftwood Cove, and Ironcrag Foothills!
      const testX = edge.x + edge.dx * radius, testY = edge.y + edge.dy * radius;
      const isWest = land === westIsthmus;
      const insideAnyOther = landShapes.some((other) => other !== land && contains(other, entity.x, entity.y));
      const northThroat = isWest && entity.y < southShoreY(entity.x);
      if (insideAnyOther || northThroat) continue;
      if (!edge.inside || edge.distance < radius) {
        if (isWest && entity.y <= southShoreY(entity.x) + 8 && edge.y <= southShoreY(edge.x) + 8) continue;
        if (landShapes.some((other) => other !== land && contains(other, testX, testY))) continue;
        entity.x = testX;
        entity.y = testY;
      }
      return;
    }
    if (entity.y >= southShoreY(entity.x) - radius && contains(westIsthmus, entity.x, entity.y)) return;
    entity.y = shore - radius;
  }

  function resolveBoat(boat, radius = 24) {
    boat.x = Math.max(world.minX + 36, Math.min(world.w - 36, boat.x));
    const shoreMinY = boat.x <= 13580 ? southShoreY(boat.x) + radius : maxShoreY + radius;
    boat.y = Math.max(shoreMinY, Math.min(world.h - 36, boat.y));
    let hit = false;
    for (const land of boatObstacles) {
      if (inBounds(boat.x, boat.y, land, radius) && nudge(boat, land, radius, false)) hit = true;
    }
    return hit;
  }

  function islandLanding(island, x, y) {
    const land = islandShapes.get(island.id);
    if (!inBounds(x, y, land, 100)) return null;
    const edge = edgeAt(land, x, y);
    if (edge.distance > 78) return null;
    return { x: edge.x + edge.dx * 22, y: edge.y + edge.dy * 22 };
  }

  function inShape(geometry, x, y) { return contains(geometry, x, y); }

  return { northBank, northWater, nearNorthWater, oceanAt, southBank, southWater, southShoreY, deepestCove, maxShoreY, shoreExtend: SHORE_EXTEND, eastBridge: EAST_BRIDGE, westIsthmus, saltpine: SALTPINE, saltpinePlaza: SALTPINE_PLAZA, westTrail, driftwoodHalo, driftwoodFoam, driftwoodTrail, lakeWater, lakeIslet, lakeBridge, subLakes, islandShapes,
    mountainFaceX, onDeck, constrainLand, resolveBoat, islandLanding, inShape };
};
