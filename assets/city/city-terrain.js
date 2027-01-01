/* Shared coastline geometry for collision, terrain tiles and the city atlas. */
"use strict";

window.createCityTerrain = function createCityTerrain({
  world, canalY, ridgeY, islands, bridges, piers, coastWaveY, organicIslandPoly, organicEllipsePoly,
}) {
  const { NORTH_SHORE_Y, NE_OCEAN_X, NE_OCEAN_Y, MOUNTAIN_X, LAKE } = world;
  const left = world.minX - 1024, right = world.w + 1024;
  const northBank = [];
  const cornerStart = NE_OCEAN_X - 96, eastCliff = 13720;
  const northY = (x) => coastWaveY(x, NORTH_SHORE_Y, 2.3, 46);
  const eastY = (x) => coastWaveY(x, NE_OCEAN_Y, 4.7, 34);

  for (let x = left; x < cornerStart; x += 64) northBank.push([x, northY(x)]);
  northBank.push([cornerStart, northY(cornerStart)]);
  for (let y = NORTH_SHORE_Y + 65; y < NE_OCEAN_Y - 65; y += 64) {
    northBank.push([NE_OCEAN_X + Math.sin(y * 0.009) * 28, y]);
  }
  for (let x = NE_OCEAN_X + 64; x < eastCliff - 65; x += 64) northBank.push([x, eastY(x)]);
  for (let y = NE_OCEAN_Y + 65; y < ridgeY - 70; y += 64) {
    northBank.push([eastCliff + Math.sin(y * 0.008) * 27, y]);
  }
  northBank.push([eastCliff + 48, ridgeY], [right, ridgeY]);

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
  const cx = LAKE.x + LAKE.w / 2, cy = LAKE.y + LAKE.h / 2;
  const lakeWater = shape(organicEllipsePoly(cx, cy, LAKE.w * 0.52, LAKE.h * 0.52, 2.1, 0.09, 56));
  const lakeIslet = shape(organicEllipsePoly(LAKE.islet.x + LAKE.islet.w / 2, LAKE.islet.y + LAKE.islet.h / 2,
    LAKE.islet.w * 0.52, LAKE.islet.h * 0.52, 5.4, 0.08, 32));
  const lakeBridge = { x: lakeWater.minX - 26, y: LAKE.bridgeY,
    w: lakeWater.maxX - lakeWater.minX + 52, h: LAKE.bridgeH };
  const islandShapes = new Map(islands.map((island, index) => {
    const seed = (index + 1) * 1.7 + island.x * 0.001;
    return [island.id, shape(organicIslandPoly(island.x, island.y, island.w, island.h, seed, 6, 22))];
  }));
  const pierShapes = piers.map(({ x, y, w, h }) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]));
  const landShapes = [...islandShapes.values()];
  const boatObstacles = [...pierShapes, ...landShapes];
  const decks = [...bridges, ...piers];
  const rectContains = (box, x, y, margin = 0) => x >= box.x + margin && x <= box.x + box.w - margin &&
    y >= box.y && y <= box.y + box.h;
  const mountainFaceX = (y) => MOUNTAIN_X + 13 + Math.sin(y * 0.018) * 13 + Math.sin(y * 0.006) * 10;

  function nearNorthWater(x, y, radius = 0) {
    return y <= ridgeY + radius && (x > cornerStart - radius || y < NORTH_SHORE_Y + 65 + radius);
  }

  function onDeck(x, y) {
    if (x < world.minX || x > world.w || y < world.minY || y > world.h) return false;
    if (y < canalY) {
      if (x < mountainFaceX(y) || (nearNorthWater(x, y) && contains(northWater, x, y))) return false;
      return !contains(lakeWater, x, y) || rectContains(lakeBridge, x, y) || contains(lakeIslet, x, y);
    }
    return decks.some((deck) => rectContains(deck, x, y)) || landShapes.some((land) => contains(land, x, y));
  }

  function constrainLand(entity, radius) {
    if (entity.y < canalY) entity.x = Math.max(entity.x, mountainFaceX(entity.y) + radius);
    if (nearNorthWater(entity.x, entity.y, radius)) nudge(entity, northWater, radius + 1, false);
    if (entity.flying) return;
    if (inBounds(entity.x, entity.y, lakeWater, radius) && !rectContains(lakeBridge, entity.x, entity.y, radius * 0.5)) {
      if (inBounds(entity.x, entity.y, lakeIslet, 36) &&
          (contains(lakeIslet, entity.x, entity.y) || edgeAt(lakeIslet, entity.x, entity.y).distance < 36)) {
        nudge(entity, lakeIslet, radius, true);
      } else {
        nudge(entity, lakeWater, radius, false);
      }
    }
    if (entity.y + radius < canalY) return;
    const deck = decks.find((pad) => rectContains(pad, entity.x, entity.y, radius * 0.55));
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
      if (!edge.inside || edge.distance < radius) {
        entity.x = edge.x + edge.dx * radius;
        entity.y = edge.y + edge.dy * radius;
      }
      return;
    }
    entity.y = canalY - radius;
  }

  function resolveBoat(boat, radius = 24) {
    boat.x = Math.max(world.minX + 36, Math.min(world.w - 36, boat.x));
    boat.y = Math.max(canalY + radius, Math.min(world.h - 36, boat.y));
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

  return { northBank, northWater, nearNorthWater, lakeWater, lakeIslet, lakeBridge, islandShapes,
    mountainFaceX, onDeck, constrainLand, resolveBoat, islandLanding };
};
