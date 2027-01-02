/* The atlas and local map share one raster of the static city geometry. */
"use strict";

window.CityMap = class CityMap {
  constructor(world) {
    this.world = world;
    const minX = world.WORLD.minX || 0, minY = world.WORLD.minY || 0;
    const spanW = world.WORLD.w - minX, spanH = world.WORLD.h - minY;
    this.base = document.createElement("canvas");
    this.base.width = 1800;
    this.base.height = Math.round(this.base.width * spanH / spanW);
    this.drawBase();
  }

  drawBase() {
    const { WORLD, CANAL_Y, RIDGE_Y, RIDGE_H, STAIRS, ISLANDS, BRIDGES, ROADS, PLAZAS, BUILDINGS, terrain,
      PIER, WEST_PIER, FERRY_STOPS, streets } = this.world;
    const minX = WORLD.minX || 0, minY = WORLD.minY || 0;
    const spanW = WORLD.w - minX, spanH = WORLD.h - minY;
    const { MOUNTAIN_X = -1760, LAKE } = WORLD;
    const landscape = window.CityLandscape;
    const ctx = this.base.getContext("2d");
    const scale = this.base.width / spanW;
    ctx.scale(scale, scale);
    ctx.translate(-minX, -minY);
    // Deep ocean backdrop across entire north, northeast, and south harbor!
    ctx.fillStyle = "#102e46";
    ctx.fillRect(minX, minY, spanW, spanH);
    const tint = landscape.tintMap(WORLD, CANAL_Y);
    const maxShoreY = terrain.maxShoreY || (CANAL_Y + 52);
    ctx.save();
    ctx.beginPath(); ctx.rect(minX, minY, spanW, maxShoreY - minY); ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tint.canvas, tint.x, tint.y, tint.w, tint.h);
    ctx.restore();
    const { organicIslandPoly, organicEllipsePoly, tracePoly } = this.world;

    // Warm sandy Grand Harbor beach strictly along open harbor coast (x=455..13605, connecting seamlessly to Saltpine NE & east coast!)
    const harborBank = terrain.southBank.filter(([x]) => x >= 455 && x <= 13605);
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (harborBank.length > 1) {
      landscape.path(ctx, harborBank);
      ctx.lineWidth = 140; ctx.strokeStyle = "#d9ba84"; ctx.stroke();
    }
    ctx.restore();

    tracePoly(ctx, terrain.southWater.points);
    ctx.fillStyle = "#14384c"; ctx.fill();
    ctx.save(); ctx.clip();
    if (harborBank.length > 1) {
      landscape.path(ctx, harborBank);
      ctx.lineWidth = 82; ctx.strokeStyle = "#2e707a"; ctx.stroke();
    }
    ctx.restore();
    if (streets.waterfront.length > 1) {
      landscape.path(ctx, streets.waterfront);
      ctx.strokeStyle = "#997468"; ctx.lineWidth = 40; ctx.stroke();
    }

    // Organic Northwest Mirror Lake + stone rim + rounded Echo Pine Islet + footbridge
    if (LAKE) {
      const lcx = LAKE.x + LAKE.w / 2, lcy = LAKE.y + LAKE.h / 2;
      tracePoly(ctx, organicEllipsePoly(lcx, lcy, LAKE.w * 0.5 + 28, LAKE.h * 0.5 + 28, 2.1, 0.09, 44));
      ctx.fillStyle = "#cfc3ab"; ctx.fill();
      tracePoly(ctx, terrain.lakeWater.points);
      ctx.fillStyle = "#45b2c9"; ctx.fill();
      tracePoly(ctx, organicEllipsePoly(lcx, lcy, LAKE.w * 0.42, LAKE.h * 0.42, 2.1, 0.08, 40));
      ctx.fillStyle = "#1c6c87"; ctx.fill();
      tracePoly(ctx, terrain.lakeIslet.points);
      ctx.fillStyle = "#3f7a5b"; ctx.fill();
      const bridge = terrain.lakeBridge;
      ctx.fillStyle = "#9a765f"; ctx.fillRect(bridge.x, bridge.y, bridge.w, bridge.h);
    }
    for (const tarn of (terrain.subLakes || [])) {
      tracePoly(ctx, tarn.rim); ctx.fillStyle = "#b8ac98"; ctx.fill();
      tracePoly(ctx, tarn.water.points); ctx.fillStyle = "#45b2c9"; ctx.fill();
      tracePoly(ctx, tarn.deep); ctx.fillStyle = "#1c6c87"; ctx.fill();
    }
    // Smooth organic coastal district "Saltpine Reserve" seamlessly joining Ironcrag Foothills & Driftwood Cove (ZERO interior border!)
    const spPoly = terrain.westIsthmus.points;
    const dwShape = terrain.islandShapes.get("driftwood");
    if (terrain.saltpine) {
      const isSeaSaltpine = (px, py) => px > -1920 && py >= 4290 &&
        (py >= 7385 || !(dwShape && terrain.inShape(dwShape, px + 8, py + 4)));
      const traceSaltpineOcean = () => {
        ctx.beginPath();
        let down = false;
        for (const [px, py] of spPoly) {
          if (isSeaSaltpine(px, py)) { if (!down) { ctx.moveTo(px, py); down = true; } else ctx.lineTo(px, py); }
          else down = false;
        }
      };
      ctx.save();
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      traceSaltpineOcean();
      ctx.strokeStyle = "rgba(86,206,208,0.34)"; ctx.lineWidth = 84; ctx.stroke();
      ctx.strokeStyle = "#b9ebe5"; ctx.lineWidth = 26; ctx.stroke();
      tracePoly(ctx, spPoly);
      const nGrad = ctx.createLinearGradient(0, 3920, 0, 4440);
      nGrad.addColorStop(0, "rgba(47, 71, 63, 0)");
      nGrad.addColorStop(1, "rgba(47, 71, 63, 1)");
      ctx.fillStyle = nGrad; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = "#2f473f";
      ctx.fillRect(terrain.saltpine.x - 10, 4438, terrain.saltpine.w + 40, terrain.saltpine.h + 100);
      traceSaltpineOcean();
      ctx.strokeStyle = "#d9ba84"; ctx.lineWidth = 28; ctx.stroke();
      // South Pine Bluffs coastal cliff ridge band on map
      ctx.strokeStyle = "#5c6478"; ctx.lineWidth = 48;
      ctx.beginPath(); ctx.moveTo(-1940, 7345); ctx.quadraticCurveTo(-920, 7370, 500, 7345); ctx.stroke();
      ctx.strokeStyle = "#949cae"; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(-1940, 7316); ctx.quadraticCurveTo(-920, 7342, 500, 7316); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }
    // Organic biome-colored harbor islands matching live world polygons!
    for (const [idx, island] of ISLANDS.entries()) {
      const seed = (idx + 1) * 1.7 + island.x * 0.001;
      const isRound = island.id === "juniper" || island.id === "needle" || island.id === "far-lantern";
      const halo = island.id === "driftwood"
        ? terrain.driftwoodHalo
        : isRound
          ? organicEllipsePoly(island.x + island.w / 2, island.y + island.h / 2,
              (island.id === "juniper" ? 660 : Math.max(island.w, island.h) * 0.52) + 44,
              (island.id === "juniper" ? 600 : Math.max(island.w, island.h) * 0.49) + 44, seed, 0.04, 48)
          : organicIslandPoly(island.x, island.y, island.w, island.h, seed, 52, 30);
      const poly = terrain.islandShapes.get(island.id).points;
      if (island.id === "driftwood") {
        const traceDwOcean = (polyPts) => {
          ctx.beginPath();
          let down = false;
          for (const [px, py] of polyPts) {
            const onSea = !terrain.inShape(terrain.westIsthmus, px - 6, py - 4);
            if (onSea) { if (!down) { ctx.moveTo(px, py); down = true; } else ctx.lineTo(px, py); }
            else down = false;
          }
        };
        ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
        traceDwOcean(halo); ctx.strokeStyle = "rgba(86,206,208,0.4)"; ctx.lineWidth = 52; ctx.stroke();
        ctx.restore();
        tracePoly(ctx, poly); ctx.fillStyle = "#e0b878"; ctx.fill();
        ctx.save(); ctx.clip();
        // Smooth seamless pine -> olive -> dune -> sand transition across the border (ZERO drawn line!)
        const dGrad = ctx.createLinearGradient(250, 0, 790, 0);
        dGrad.addColorStop(0, "#2f473f");
        dGrad.addColorStop(0.28, "#4c6345");
        dGrad.addColorStop(0.55, "#87905a");
        dGrad.addColorStop(0.8, "#c9ad72");
        dGrad.addColorStop(1, "rgba(224, 184, 120, 0)");
        ctx.fillStyle = dGrad;
        ctx.fillRect(180, 5980, 640, 1550);
        const borderCols = ["#2f473f", "#4c6345", "#768254", "#ab9763", "#c9ad72"];
        for (let i = 0; i < 95; i++) {
          const s1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
          const s2 = Math.abs(Math.sin(i * 78.233) * 19341.123) % 1;
          const s3 = Math.abs(Math.sin(i * 39.425) * 28473.9) % 1;
          const bx = 180 + s1 * 560;
          const by = 6020 + s2 * 1460;
          const t = Math.max(0, Math.min(1, (bx - 210) / 490 + (s3 - 0.5) * 0.28));
          const band = Math.min(borderCols.length - 1, Math.floor(t * borderCols.length));
          ctx.fillStyle = borderCols[band];
          ctx.globalAlpha = band === 0 ? 0.55 : 0.45;
          ctx.beginPath(); ctx.ellipse(bx, by, 44 + s3 * 52, 26 + s1 * 34, (s2 - 0.5) * 0.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#b08158";
        ctx.fillRect(470, 6764, 1550, 52);
        ctx.fillRect(1272, 6120, 56, 1340);
        if (terrain.driftwoodTrail) {
          ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
          landscape.path(ctx, terrain.driftwoodTrail);
          ctx.strokeStyle = "#b08158"; ctx.lineWidth = 48; ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = "#f7e6c4"; ctx.lineWidth = 20; ctx.lineCap = "round"; ctx.lineJoin = "round";
        traceDwOcean(poly);
        ctx.stroke();
        ctx.restore();
        continue;
      } else {
        tracePoly(ctx, poly);
        ctx.fillStyle = island.id === "needle" ? "#5c3539" : island.id === "far-lantern" ? "#6e5a3b" : island.id === "brass_isle" ? "#6a5534" : island.id === "west_isle" ? "#3f5f4e" : island.id === "east_isle" ? "#2b5e58" : "#2f5f4c";
        ctx.fill();
        ctx.strokeStyle = island.id === "needle" ? "#ffb185" : island.id === "far-lantern" ? "#f9d477" : island.id === "brass_isle" ? "#ffd166" : island.id === "west_isle" ? "#ffcf87" : island.id === "east_isle" ? "#80f0d8" : "#b6de8b";
      }
      tracePoly(ctx, poly); ctx.lineWidth = 22; ctx.stroke();
    }
    // Paved Saltpine Reserve residential lane & garden roundabout drawn cleanly over dune border!
    if (terrain.westTrail) {
      ctx.save();
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      landscape.path(ctx, terrain.westTrail);
      ctx.strokeStyle = "#96919a"; ctx.lineWidth = 64; ctx.stroke();
      if (terrain.saltpinePlaza) {
        const pl = terrain.saltpinePlaza;
        ctx.fillStyle = "#96919a";
        ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3c5e4b";
        ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r * 0.48, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (const p of PLAZAS) {
      if (!["park", "tile", "brick", "plaza"].includes(p.style)) continue;
      const isIslandBox = ISLANDS.some((land) => land.x === p.x && land.y === p.y && land.w === p.w && land.h === p.h);
      if (isIslandBox) continue;
      const onIsland = p.y >= CANAL_Y;
      ctx.fillStyle = onIsland || p.style === "park" ? "#4e735b99" : "#5043597b";
      ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, Math.min(58, p.h * 0.19)); ctx.fill();
    }
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "#96919a";
    for (const road of ROADS) {
      const isHorizontal = road.orient === "h";
      const points = isHorizontal ? [[road.x, road.y + road.h / 2], [road.x + road.w, road.y + road.h / 2]]
        : [[road.x + road.w / 2, road.y], [road.x + road.w / 2, road.y + road.h]];
      landscape.path(ctx, points);
      ctx.lineWidth = isHorizontal ? road.h : road.w; ctx.stroke();
    }
    for (const road of streets.paths) {
      landscape.path(ctx, road.points); ctx.lineWidth = road.width; ctx.stroke();
    }
    for (const { x, y, r } of streets.stops) {
      ctx.fillStyle = "#a7a2a4";
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#8b8391";
    for (const bridge of BRIDGES) ctx.fillRect(bridge.x, bridge.y, bridge.w, bridge.h);
    ctx.fillStyle = "#9a765f";
    for (const pier of [PIER, WEST_PIER]) ctx.fillRect(pier.x, pier.y, pier.w, pier.h);

    ctx.fillStyle = "#24293f";
    ctx.fillRect(MOUNTAIN_X, RIDGE_Y, WORLD.w - MOUNTAIN_X, RIDGE_H);
    ctx.fillStyle = "#a49996";
    for (const stair of STAIRS) ctx.fillRect(stair.x, stair.y, stair.w, stair.h);
    for (const b of BUILDINGS) {
      if (b.kind === "skyscraper") {
        ctx.fillStyle = "#1c2640";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = b.accent || "#91e9ed";
        ctx.fillRect(b.x, b.y, b.w, 18);
        ctx.strokeStyle = "#92b8d8aa";
        ctx.lineWidth = 8;
        ctx.strokeRect(b.x + 12, b.y + 22, b.w - 24, b.h - 32);
      } else {
        ctx.fillStyle = "#252536";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "#555168";
        ctx.fillRect(b.x, b.y, b.w, 15);
      }
    }

    ctx.save();
    tracePoly(ctx, terrain.northWater.points);
    ctx.fillStyle = "#14384c"; ctx.fill(); ctx.clip();
    ctx.beginPath();
    for (const [x, y] of terrain.northBank.filter(([bx]) => bx <= 13605)) ctx.lineTo(x, y);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "#246377"; ctx.lineWidth = 110; ctx.stroke();
    ctx.strokeStyle = "#9ec1b8"; ctx.lineWidth = 17; ctx.stroke();
    ctx.restore();
    // Continuous western Ironcrag Peaks mountain range spanning the entire map height (north to south!)
    landscape.mountains(ctx, terrain, { x: minX, y: minY, size: spanH, maxY: WORLD.h + 240 });

    // Draw the closed east highway bridge over the ocean edge on Atlas & minimap!
    if (terrain.eastBridge) {
      const eb = terrain.eastBridge;
      ctx.fillStyle = "#8b8391";
      ctx.fillRect(eb.x, eb.y, eb.w, eb.h);
      ctx.fillStyle = "#ffbd59";
      ctx.fillRect(eb.barrierX - 10, eb.y - 12, 24, eb.h + 24);
    }

    ctx.strokeStyle = "#81ded87a";
    ctx.lineWidth = 18;
    ctx.setLineDash([66, 40]);
    for (const stop of FERRY_STOPS.slice(1)) {
      const hub = FERRY_STOPS[0];
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.quadraticCurveTo((hub.x + stop.x) / 2, stop.y - 480, stop.x, stop.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  view(canvas, center, width) {
    const height = width * canvas.height / canvas.width;
    const { minX = 0, minY = 0, w, h } = this.world.WORLD;
    const x = Math.max(minX, Math.min(w - width, center.x - width / 2));
    const y = Math.max(minY, Math.min(h - height, center.y - height / 2));
    const scale = canvas.width / width;
    return { x, y, width, height, scale };
  }

  draw(canvas, view, options) {
    const { player, markers, waypoint, atlas, filter } = options;
    const ctx = canvas.getContext("2d");
    const { x, y, width, height, scale } = view;
    const { minX = 0, minY = 0, w } = this.world.WORLD;
    const rasterScale = this.base.width / (w - minX);
    ctx.drawImage(this.base, (x - minX) * rasterScale, (y - minY) * rasterScale, width * rasterScale, height * rasterScale,
      0, 0, canvas.width, canvas.height);
    const pixel = (p) => ({ x: (p.x - x) * scale, y: (p.y - y) * scale });
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (atlas) {
      const label = (text, wx, wy, color, maxWidth = 186) => {
        const point = pixel({ x: wx, y: wy });
        ctx.strokeStyle = "#252536";
        ctx.lineWidth = 4;
        ctx.strokeText(text, point.x, point.y, maxWidth);
        ctx.fillStyle = color;
        ctx.fillText(text, point.x, point.y, maxWidth);
      };
      ctx.font = 'bold 19px "Fredoka", "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", ui-rounded, sans-serif';
      label("Grand Harbor", 5220, 6500, "#a6c5c7");
      label(window.CityLandscape.OCEAN_NAME, 8020, -1040, "#b4e3f2");
      label("Ironcrag", -1830, 1540, "#dce6f2", 82);
      label("Peaks", -1830, 1810, "#dce6f2", 82);
      const labelPos = {
        "north-shore": [4600, -510],
        "mirror-lake": [-890, 510],
        "west-foothills": [-860, 2060],
        "rookery": [10480, 650],
        "prism": [12680, 740],
        "night-market": [10470, 2495],
        "juniper": [10255, 6680],
        "needle": [12523, 5940],
        "far-lantern": [7230, 6460],
        "driftwood": [1853, 7770],
      };
      for (const district of this.world.DISTRICTS.filter((district) => district.mapLabel)) {
        const custom = labelPos[district.id];
        const lx = custom ? custom[0] : district.x;
        const ly = custom ? custom[1] : district.y - district.mapLabel;
        label(district.name, lx, ly, "#f9f0db", Math.max(96, district.mapLabelWidth * scale));
      }
      ctx.font = 'bold 16px "Fredoka", "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", ui-rounded, sans-serif';
      label("North Highlands", 4640, 740, "#bfcad5");
      label("Saltpine Reserve", -660, 7040, "#d4ead2", 140);
      label("West Cargo", 1190, 2890, "#f0a46d");
      label("East Midtown", 7940, 2980, "#bfcad5");
    }

    const visibleMarkers = [];
    for (const marker of markers) {
      if (atlas && filter !== "all") {
        if (filter === "vehicle") {
          if (marker.type !== "vehicle" && marker.type !== "bureau") continue;
        } else if (marker.type !== filter) continue;
      }
      if (!atlas && marker.type === "tape" && marker.done) continue;
      const point = pixel(marker);
      if (point.x < 0 || point.y < 0 || point.x >= canvas.width || point.y >= canvas.height) continue;
      this.drawMarker(ctx, point.x, point.y, { ...marker, pingPx: marker.pingRadius ? marker.pingRadius * scale : 0 }, atlas);
      visibleMarkers.push({ marker, ...point });
    }

    if (waypoint) {
      const point = pixel(waypoint);
      const edgeX = Math.max(9, Math.min(canvas.width - 9, point.x));
      const edgeY = Math.max(9, Math.min(canvas.height - 9, point.y));
      ctx.strokeStyle = "#fff2ab";
      ctx.fillStyle = "#211b2e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(edgeX, edgeY, atlas ? 10 : 6, 0, Math.PI * 2);
      ctx.stroke();
      if (Math.abs(edgeX - point.x) > 1 || Math.abs(edgeY - point.y) > 1) {
        ctx.beginPath();
        ctx.arc(edgeX, edgeY, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff2ab";
        ctx.fill();
      }
    }

    const point = pixel(player);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(player.facing);
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.fillStyle = "#fff8dd";
    ctx.strokeStyle = "#231930";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    return visibleMarkers;
  }

  drawMarker(ctx, x, y, marker, atlas) {
    if (marker.type === "bureau") {
      // Distinct Dead Air Bureau 360° radar icon: pulsing ping ring + forward sweep beam + dark hex shield!
      const r = atlas ? 7.5 : 5;
      const coneLen = atlas ? 24 : 16;
      const ang = marker.angle || 0;
      const isAlert = !!marker.alert;
      // Draw true world-scaled 360° ping radius ring on map so players can plan stealth routes!
      const pingR = marker.pingPx ? Math.max(r + 4, marker.pingPx) : (atlas ? 22 : 14);
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.arc(0, 0, pingR, 0, Math.PI * 2);
      ctx.fillStyle = isAlert ? "rgba(255, 92, 76, 0.18)" : "rgba(255, 189, 89, 0.11)";
      ctx.fill();
      ctx.strokeStyle = isAlert ? "rgba(255, 92, 76, 0.72)" : "rgba(255, 140, 102, 0.48)";
      ctx.lineWidth = atlas ? 1.4 : 1.1;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, coneLen, -0.46, 0.46);
      ctx.closePath();
      ctx.fillStyle = isAlert ? "rgba(255, 92, 76, 0.46)" : "rgba(255, 189, 89, 0.34)";
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isAlert ? "#ff5c4c" : "#221b2a";
      ctx.fill();
      ctx.strokeStyle = isAlert ? "#fff2c2" : "#ff765c";
      ctx.lineWidth = atlas ? 2 : 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, atlas ? 2.4 : 1.8, 0, Math.PI * 2);
      ctx.fillStyle = isAlert ? "#1b1018" : (marker.kind === "sweep" ? "#8ec5ff" : "#ffbd59");
      ctx.fill();
      ctx.restore();
      return;
    }
    const r = atlas ? 6 : marker.type === "relay" ? 5 : 4;
    ctx.strokeStyle = "#172434";
    ctx.lineWidth = 2;
    ctx.fillStyle = marker.done && marker.type === "landmark" ? "#a3afa4" : marker.color;
    ctx.beginPath();
    if (marker.type === "relay" || marker.type === "quest") {
      ctx.arc(x, y, r + 1, 0, Math.PI * 2);
    } else if (marker.type === "subway" || marker.type === "ferry") {
      ctx.rect(x - r, y - r, r * 2, r * 2);
    } else if (marker.type === "vehicle") {
      ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r); ctx.lineTo(x - r, y + r); ctx.closePath();
    } else {
      ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    }
    if (marker.type === "quest" || (marker.type === "relay" && !marker.done)) {
      ctx.fillStyle = "#1c2233";
      ctx.fill();
      ctx.strokeStyle = marker.color;
      ctx.stroke();
    } else {
      ctx.stroke();
      ctx.fill();
    }
    if (marker.type === "relay") {
      ctx.fillStyle = marker.done ? "#20192b" : marker.color;
      const size = atlas ? 9.5 : 8.5;
      ctx.font = `bold ${size}px "Fredoka", "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", ui-rounded, sans-serif`;
      ctx.fillText(marker.number, x, y + 0.4);
    }
  }
};
