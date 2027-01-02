/* Baked landscape color, scenic streets and western mountain artwork. */
"use strict";

window.CityLandscape = (() => {
  const OCEAN_NAME = "Northern Ocean";
  const TAU = Math.PI * 2;

  function random(x, y, seed = 0) {
    let n = Math.imul(x + seed * 47, 374761393) + Math.imul(y - seed * 31, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const smooth = (t) => {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  };

  // The artist's knots are in world coordinates. Both views use the same samples.
  function curve(knots, spacing = 52) {
    const points = [knots[0]];
    for (let i = 0; i < knots.length - 1; i++) {
      const a = knots[i], b = knots[i + 1], p = knots[i - 1] || a, n = knots[i + 2] || b;
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / spacing);
      for (let j = 1; j <= steps; j++) {
        const t = j / steps, t2 = t * t, t3 = t2 * t;
        const f = (axis) => {
          const u = a[axis], v = b[axis];
          const m = (b[axis] - p[axis]) * 0.38, r = (n[axis] - a[axis]) * 0.38;
          return (2 * t3 - 3 * t2 + 1) * u + (t3 - 2 * t2 + t) * m +
            (-2 * t3 + 3 * t2) * v + (t3 - t2) * r;
        };
        points.push([f(0), f(1)]);
      }
    }
    return points;
  }

  function path(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  }

  function streetPlan(roads, bridges, landmarks, terrain) {
    const byName = new Map(roads.map((r) => [r.name, r]));
    const eastX = 13398;
    const westLink = -88;
    const promenade = 1686;
    const northKnots = [
      [-88, -142], [572, -135], [1220, -253], [2086, -168],
      [2894, -99], [3558, -131], [4600, -114], [5642, -55],
      [6306, -87], [7114, -195], [7980, -218], [8628, -200], [9388, -155],
    ];
    const southKnots = [
      [572, 4166], [1220, 4172], [2086, 4158], [2894, 4178],
      [3558, 4162], [4600, 4178], [5642, 4164], [6306, 4174],
      [7114, 4158], [7980, 4176], [8632, 4158], [9388, 4172],
      [10044, 4178], [11568, 4174], [12500, 4160], [13398, 4164],
    ].map(([x, y]) => [x, Math.max(4150, Math.min(y, terrain.southShoreY(x) - 92))]);
    const horizontal = {
      "RIDGE PROMENADE": [westLink, eastX],
      "NORTH CROSSTOWN": [westLink, eastX],
      "CENTRAL AVE": [westLink, eastX],
      "MARKET ST": [572, eastX],
      "OVERPASS HWY": [572, eastX],
      "HIGHLAND PKWY": [westLink, 9388],
    };
    for (const [name, [x0, x1]] of Object.entries(horizontal)) {
      const road = byName.get(name);
      road.x = x0; road.w = x1 - x0;
    }

    for (const road of roads.filter((r) => r.orient === "v")) {
      if (road.name === "QUAY LINK") { road.x = eastX - road.w / 2; road.y = 1134; }
      const x = road.x + road.w / 2;
      const north = northKnots.find(([nx]) => Math.abs(nx - x) < 6);
      const south = southKnots.find(([sx]) => Math.abs(sx - x) < 6);
      const bridge = bridges.find((q) => Math.abs(q.x + q.w / 2 - x) < 20);
      if (road.y < 90 && north) road.y = north[1];
      else if (road.y >= 1850 && road.name !== "QUAY LINK") road.y = 2134;
      else if (road.x === 11510) road.y = 1100;
      else if (road.x === -140) road.y = -142;
      road.h = (bridge?.y || south?.[1] || 4140) - road.y + (bridge ? 4 : 0);
      if (road.x === -140) road.h = 2765 - road.y;
    }
    const stops = [
      { x: -88, y: 2765, r: 73, color: "#b3c494", label: "Foothills turnout" },
      { x: 13398, y: 1134, r: 64, color: "#c2a8ff", label: "Prism lookout" },
      { x: eastX, y: southKnots.at(-1)[1], r: 63, color: "#81ded8", label: "Quay entrance" },
    ];

    const paths = [
      { name: "North Bluff Road", width: 82, points: curve(northKnots) },
      { name: "Harbor Service Road", width: 52, points: curve(southKnots)
        .map(([x, y]) => [x, Math.max(4150, Math.min(y, terrain.southShoreY(x) - 92))]) },
      { name: "Upper Terrace Road", width: 74, points: curve([
        [9388, 634], [9548, 634], [9780, 792], [10220, 860], [10820, 972],
        [11568, 1100], [12060, 1136], [12690, 1110], [13100, 1125], [13398, 1134],
      ]) },
      { name: "Foothills Road", width: 56, points: curve([
        [-88, 2765], [-365, 2850], [-590, 3054], [-820, 3110], [-1140, 3076], [-1380, 2992],
      ]) },
    ];
    stops.push({ x: -1380, y: 2992, r: 50, color: "#89b88e", label: "Lookout trailhead" });

    for (const [name, end, label, color] of [
      ["Harbor Bridge", 4960, "Gantry Fishing Pier", "#f0a46d"],
      ["East Rim Bridge", 5080, "Rim Harbor Overlook", "#91e9ed"],
    ]) {
      const bridge = bridges.find((q) => q.name === name);
      bridge.h = end - bridge.y;
      bridge.walkway = true;
      bridge.name = label;
      landmarks.push({ id: label.toLowerCase().replaceAll(" ", "-"), x: bridge.x + bridge.w / 2,
        y: end - 61, label, color, icon: "scope", note: "The old road ends at this public pier. Follow the harbor path back to the city." });
    }

    for (const p of paths) {
      const xs = p.points.map(([x]) => x), ys = p.points.map(([, y]) => y);
      p.bounds = [Math.min(...xs) - p.width, Math.min(...ys) - p.width, Math.max(...xs) + p.width, Math.max(...ys) + p.width];
    }

    // Only fill interior asphalt where roads meet, preserving rounded outer L-corners!
    const junctions = roads.flatMap((h) => h.orient !== "h" ? [] : roads
      .filter((v) => v.orient === "v" && v.x + v.w >= h.x && v.x <= h.x + h.w &&
        h.y + h.h >= v.y && h.y <= v.y + v.h)
      .map((v) => {
        const cx = v.x + v.w / 2, cy = h.y + h.h / 2;
        const n = v.y < h.y - 8, s = v.y + v.h > h.y + h.h + 8;
        const wArm = h.x < v.x - 8, eArm = h.x + h.w > v.x + v.w + 8;
        return [cx, cy, v.w, h.h, n, s, wArm, eArm];
      }));

    // Blend pads for every curved local path crossing/merging with a road or stop!
    const pathJunctions = [];
    for (const p of paths) {
      const seen = new Set();
      for (const [px, py] of p.points) {
        for (const r of roads) {
          const hit = r.orient === "h"
            ? (px >= r.x - r.h * 0.6 && px <= r.x + r.w + r.h * 0.6 && Math.abs(py - (r.y + r.h / 2)) < (r.h + p.width) * 0.52)
            : (py >= r.y - r.w * 0.6 && py <= r.y + r.h + r.w * 0.6 && Math.abs(px - (r.x + r.w / 2)) < (r.w + p.width) * 0.52);
          if (!hit) continue;
          const key = `${r.name}:${Math.round(px / 140)}:${Math.round(py / 140)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          pathJunctions.push({ x: px, y: py, r: Math.min(p.width, r.orient === "h" ? r.h : r.w) * 0.48 });
        }
      }
    }

    const waterfront = terrain.southBank.filter(([x]) => x >= 470 && x <= 13430)
      .map(([x, y]) => [x, y - 58]);

    return { paths, stops, junctions, pathJunctions, waterfront };
  }

  const ZONES = [
    [-950, 610, 1780, 2070, [46, 70, 60]],
    [-1040, 2980, 1840, 1950, [55, 72, 55]],
    [1470, 720, 2240, 1560, [43, 64, 56]],
    [4530, 700, 2150, 1470, [42, 37, 66]],
    [7440, 840, 2420, 1560, [33, 52, 71]],
    [780, 3210, 1880, 1640, [73, 47, 46]],
    [4570, 3100, 3280, 1850, [53, 44, 64]],
    [8170, 2910, 2210, 1550, [53, 43, 77]],
    [10240, 1340, 1650, 1130, [43, 69, 60]],
    [12550, 1240, 1580, 1220, [60, 64, 84]],
    [10460, 2790, 1790, 1440, [92, 57, 54]],
    [12730, 3190, 1890, 1380, [41, 65, 75]],
  ];
  const tintCache = new WeakMap();

  function tintMap(world, canalY) {
    if (tintCache.has(world)) return tintCache.get(world);
    const step = 28, x0 = world.minX - 80, y0 = world.minY - 80;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil((world.w + 240 - x0) / step);
    canvas.height = Math.ceil((canalY + 240 - y0) / step);
    const ctx = canvas.getContext("2d");
    const pixels = ctx.createImageData(canvas.width, canvas.height);
    for (let iy = 0, index = 0; iy < canvas.height; iy++) {
      const y = y0 + iy * step;
      for (let ix = 0; ix < canvas.width; ix++, index += 4) {
        const x = x0 + ix * step;
        const fx = x + 220 * Math.sin(y / 380 + x / 1900) + 115 * Math.sin((x + y) / 260);
        const fy = y + 175 * Math.sin(x / 840 - y / 430);
        let total = 0.55, r = 26, g = 24, b = 38;
        for (const [zx, zy, rx, ry, rgb] of ZONES) {
          const d = ((fx - zx) / (rx * 1.18)) ** 2 + ((fy - zy) / (ry * 1.18)) ** 2;
          if (d >= 1) continue;
          const weight = 1.65 * Math.pow(smooth(1 - d), 1.35);
          total += weight; r += rgb[0] * weight; g += rgb[1] * weight; b += rgb[2] * weight;
        }
        pixels.data[index] = r / total;
        pixels.data[index + 1] = g / total;
        pixels.data[index + 2] = b / total;
        pixels.data[index + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    const result = { canvas, x: x0, y: y0, w: canvas.width * step, h: canvas.height * step };
    tintCache.set(world, result);
    return result;
  }

  function groundTint(ctx, world, canalY, x, y, size) {
    const tint = tintMap(world, canalY);
    const h = Math.min(size, canalY - y);
    if (h <= 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.82;
    const sx = (x - tint.x) * tint.canvas.width / tint.w;
    const sy = (y - tint.y) * tint.canvas.height / tint.h;
    ctx.drawImage(tint.canvas, sx, sy, size * tint.canvas.width / tint.w, h * tint.canvas.height / tint.h, x, y, size, h);
    ctx.restore();
  }

  const falls = [
    { x: -1940, y: 816, sourceX: -2140, sourceY: 586, width: 71, drop: 146, outlet: [-1445, 722] },
    { x: -1930, y: 4115, sourceX: -2160, sourceY: 3890, width: 87, drop: 136, outlet: [-1360, 4265] },
  ];

  function rockPolygon(ctx, points, fill) {
    path(ctx, points); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  function mountains(ctx, terrain, bounds) {
    const { x, y, size, maxY = 8400 } = bounds;
    if (x > -1260 || y > maxY) return;
    ctx.save();
    if (x <= -1580) {
    const top = Math.floor((y - 220) / 40) * 40, foot = Math.min(maxY + 15, y + size + 220);
    const lip = [];
    for (let yy = top; yy < foot; yy += 40) lip.push([terrain.mountainFaceX(yy), yy]);
    lip.push([terrain.mountainFaceX(foot), foot]);
    rockPolygon(ctx, [[x - 24, top], ...lip, [x - 24, foot]], "#262d3d");
    for (let layer = 0; layer < 3; layer++) {
      const offset = 310 + layer * 84;
      for (let row = Math.floor((y - 520) / 290); row * 290 < y + size + 310; row++) {
        const base = row * 290 + layer * 92;
        const summitX = -2505 + layer * 214 + random(row, layer, 2) * 124;
        const summitY = base - 230 - random(row, layer, 7) * 151;
        const rim = [
          [summitX - offset - 150, base + 46], [summitX - 246, summitY + 180],
          [summitX - 139, summitY + 127], [summitX - 73, summitY + 43], [summitX, summitY],
          [summitX + 51, summitY + 36], [summitX + 91, summitY + 79], [summitX + 130, summitY + 99],
          [summitX + 179, summitY + 181], [summitX + offset / 2, base + 116],
          [summitX - 119, base + 153],
        ];
        // Dark eastern facets and warm side light delineate separate peaks.
        rockPolygon(ctx, rim, ["#333d53", "#364453", "#303c4e"][layer]);
        const spine = [[summitX, summitY], [summitX - 24, summitY + 72], [summitX + 13, summitY + 129],
          [summitX - 32, summitY + 208], [summitX - 119, base + 153]];
        rockPolygon(ctx, [...rim.slice(0, 5), ...spine.slice(1), rim[0]], ["#536078", "#52636e", "#4a5a68"][layer]);
        rockPolygon(ctx, [[summitX, summitY], [summitX + 51, summitY + 36], [summitX + 91, summitY + 79],
          [summitX + 59, summitY + 64], [summitX + 34, summitY + 72], [summitX + 1, summitY + 46],
          [summitX - 23, summitY + 74], [summitX - 72, summitY + 45]], ["#d6e2dc", "#bdc9c6", "#8a9d9e"][layer]);
        ctx.save();
        path(ctx, rim); ctx.closePath(); ctx.clip();
        for (let strata = 0; strata < 13; strata++) {
          const yy = Math.round(summitY + 59 + strata * 23);
          const xx = summitX - 235 + Math.floor(random(row, strata, layer + 22) * 70);
          ctx.fillStyle = strata % 3 === 0 ? "#a0aaa22d" : "#121e3150";
          ctx.fillRect(xx, yy, 125 + strata * 9, 3 + strata % 3);
          ctx.fillRect(xx + 120, yy + 7, 55, 3);
        }
        ctx.restore();
      }
    }
    // Foreground granite and moss form a continuous cliff at the walking boundary.
    for (let yy = top; yy < foot; yy += 40) {
      const wall = terrain.mountainFaceX(yy + 20);
      const relief = 53 + random(Math.floor(yy / 40), 1, 3) * 63;
      rockPolygon(ctx, [[wall - relief, yy - 6], [wall - 18, yy - 7], [wall, yy + 11],
        [wall - 8, yy + 34], [wall - relief * 0.54, yy + 44]], "#495767");
      rockPolygon(ctx, [[wall - relief, yy - 6], [wall - 18, yy - 7], [wall, yy + 11],
        [wall - 28, yy + 7]], "#737f82");
      ctx.fillStyle = "#87948172";
      ctx.fillRect(wall - 44, yy + 10, 15, 3);
      ctx.fillStyle = "#273942";
      ctx.fillRect(wall - 42, yy + 27, 31, 3);
      // Small alpine cliff-ledge pine silhouettes softening the granite border
      if (random(Math.floor(yy / 40), 7, 9) > 0.62) {
        const px = wall - 28 - random(Math.floor(yy / 40), 3, 5) * 28, py = yy + 14;
        ctx.fillStyle = "#193033";
        ctx.beginPath(); ctx.moveTo(px, py - 18); ctx.lineTo(px + 9, py + 2); ctx.lineTo(px - 9, py + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#315c54";
        ctx.beginPath(); ctx.moveTo(px, py - 18); ctx.lineTo(px + 6, py - 4); ctx.lineTo(px - 6, py - 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#77a89666";
        ctx.fillRect(px - 2, py - 15, 2, 5);
      }
    }
    } // end x <= -1580 mountain cliff block; falls continue into lake/creek basins!
    for (const fall of falls) {
      if (fall.y + 190 < y || fall.sourceY - 60 > y + size) continue;
      if (fall.outlet[0] + 90 < x) continue;
      waterfall(ctx, fall);
    }
    ctx.restore();
  }

  function waterfall(ctx, f) {
    let { x, y, sourceX, sourceY, width, drop, outlet } = f;
    const lipY = y - drop;
    const stream = [[sourceX, sourceY], [sourceX + 49, sourceY + 37],
      [x - 55, lipY - 41], [x, lipY]];
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    path(ctx, stream); ctx.strokeStyle = "#172d42"; ctx.lineWidth = width * 0.8; ctx.stroke();
    ctx.strokeStyle = "#397b91"; ctx.lineWidth = width * 0.56; ctx.stroke();
    ctx.strokeStyle = "#a1ced0"; ctx.lineWidth = width * 0.18; ctx.stroke();
    // The curtain hangs from a broken overhang and fans out into the rock basin.
    rockPolygon(ctx, [[x - width * 0.67, lipY - 9], [x + width * 0.54, lipY - 5],
      [x + width * 0.42, lipY + 34], [x + width * 0.49, y - 38],
      [x + width * 0.9, y + 15], [x - width * 0.65, y + 22], [x - width * 0.49, y - 55]], "#183a52");
    rockPolygon(ctx, [[x - width * 0.46, lipY], [x + width * 0.28, lipY],
      [x + width * 0.12, lipY + 36], [x + width * 0.27, y - 29], [x + width * 0.51, y + 9],
      [x - width * 0.54, y + 6], [x - width * 0.39, y - 55]], "#71b5c2");
    for (let i = 0; i < 6; i++) {
      const stripe = x - width * 0.39 + i * width * 0.12;
      ctx.strokeStyle = i % 2 ? "#a4d3d0" : "#d8ece3"; ctx.lineWidth = i % 2 ? 4 : 2.5;
      path(ctx, [[stripe, lipY + 8 + i * 3], [stripe - 3, y - 63], [stripe + (i - 2) * 3, y + 5]]);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x, y + 16);
    ctx.bezierCurveTo(x + 122, y + 93, outlet[0] - 126, outlet[1] - 36, ...outlet);
    ctx.strokeStyle = "#22465a"; ctx.lineWidth = width * 0.72; ctx.stroke();
    ctx.strokeStyle = "#4d858e"; ctx.lineWidth = width * 0.5; ctx.stroke();
    ctx.strokeStyle = "#8cbdb5"; ctx.lineWidth = 6; ctx.stroke();
    // Lush mossy plunge pool at cliff base + seamless lake mouth blend (no hard oval cap inside Mirror Lake!)
    ctx.beginPath(); ctx.ellipse(x + 6, y + 18, 56, 26, 0.08, 0, TAU);
    ctx.fillStyle = "#183e54aa"; ctx.fill();
    if (outlet[1] > 3000) {
      ctx.beginPath(); ctx.ellipse(outlet[0] + 18, outlet[1] + 6, 62, 34, 0.12, 0, TAU);
      ctx.fillStyle = "#204c5c"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(outlet[0] + 14, outlet[1] + 4, 46, 23, 0.12, 0, TAU);
      ctx.fillStyle = "#3f7d87"; ctx.fill();
      ctx.strokeStyle = "#86b5aa77"; ctx.lineWidth = 3; ctx.stroke();
    } else {
      const mg = ctx.createRadialGradient(outlet[0], outlet[1], 4, outlet[0], outlet[1], 56);
      mg.addColorStop(0, "rgba(140, 210, 210, 0.55)");
      mg.addColorStop(0.55, "rgba(63, 125, 135, 0.28)");
      mg.addColorStop(1, "rgba(32, 76, 92, 0)");
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(outlet[0], outlet[1], 56, 0, TAU); ctx.fill();
    }
    // Mossy wet boulders flanking the waterfall base
    for (const [bx, by, br] of [[x - 42, y + 10, 13], [x + 38, y + 14, 15], [x - 24, y + 26, 9]]) {
      ctx.fillStyle = "#333f52"; ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.65, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#627385"; ctx.beginPath(); ctx.ellipse(bx - 3, by - 2, br * 0.55, br * 0.35, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#4c8062"; ctx.fillRect(bx - br * 0.5, by + 1, br * 0.6, 3);
    }
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.ellipse(x - 40 + i * 12, y + 19 + Math.sin(i) * 9, 14, 6, 0, 0, TAU);
      ctx.fillStyle = i % 3 ? "#b2d7ca75" : "#e0ead38c"; ctx.fill();
    }
  }

  function drawCascadeMotion(ctx, now, bounds) {
    if (bounds.minX > -1580) return;
    ctx.save();
    for (const f of falls) {
      if (f.y + 70 < bounds.minY || f.sourceY > bounds.maxY) continue;
      for (let i = 0; i < 10; i++) {
        const t = (now * (1.15 + (i % 4) * 0.11) + i * 0.137) % 1;
        const x = f.x - f.width * 0.36 + (i % 5) * f.width * 0.13 + t * (i % 3 - 1) * 4;
        const y = f.y - f.drop + 12 + t * (f.drop - 6);
        ctx.fillStyle = i % 3 ? "#def4dc79" : "#b9edeb8e";
        ctx.fillRect(Math.round(x), Math.round(y), i % 3 ? 2 : 4, 7 + i % 5);
      }
      for (let i = 0; i < 4; i++) {
        const age = (now * 0.68 + i * 0.27) % 1;
        ctx.globalAlpha = (1 - age) * 0.26;
        ctx.fillStyle = "#c9e4dc"; ctx.beginPath();
        ctx.ellipse(f.x + i * 17 + age * 21, f.y + 16 - age * 22, 12 + age * 25, 4 + age * 8, 0, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  return { OCEAN_NAME, curve, path, streetPlan, tintMap, groundTint, mountains, falls, drawCascadeMotion };
})();
