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
    landscape.mountains(ctx, terrain, { x: minX, y: minY, size: maxShoreY - minY, canalY: CANAL_Y });
    const { organicIslandPoly, organicEllipsePoly, tracePoly } = this.world;

    // Warm sandy Grand Harbor beach band behind the shoreline, matching live chunks
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    landscape.path(ctx, terrain.southBank);
    ctx.lineWidth = 140; ctx.strokeStyle = "#d9ba84"; ctx.stroke();
    ctx.restore();

    tracePoly(ctx, terrain.southWater.points);
    ctx.fillStyle = "#14384c"; ctx.fill();
    ctx.save(); ctx.clip();
    landscape.path(ctx, terrain.southBank);
    ctx.lineWidth = 82; ctx.strokeStyle = "#2e707a"; ctx.stroke();
    ctx.restore();
    landscape.path(ctx, streets.waterfront);
    ctx.strokeStyle = "#997468"; ctx.lineWidth = 40; ctx.stroke();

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
    // Organic L-shaped land bridge connecting Ironcrag Foothills to Driftwood Cove!
    if (terrain.westIsthmus) {
      const grad = ctx.createLinearGradient(0, 4200, 0, 6900);
      grad.addColorStop(0, "#4a6150");
      grad.addColorStop(0.55, "#87906c");
      grad.addColorStop(1, "#e0b878");
      tracePoly(ctx, terrain.westIsthmus.points);
      ctx.save();
      ctx.lineWidth = 52; ctx.strokeStyle = "rgba(86,206,208,0.4)"; ctx.stroke();
      ctx.fillStyle = grad; ctx.fill();
      ctx.lineWidth = 18; ctx.strokeStyle = "#f2dfb8"; ctx.stroke();
      ctx.restore();
      if (terrain.westTrail) {
        ctx.save();
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        landscape.path(ctx, terrain.westTrail);
        ctx.strokeStyle = "#a8835c"; ctx.lineWidth = 44; ctx.stroke();
        ctx.restore();
      }
    }
    // Organic biome-colored harbor islands matching live world polygons!
    for (const [idx, island] of ISLANDS.entries()) {
      const seed = (idx + 1) * 1.7 + island.x * 0.001;
      const halo = organicIslandPoly(island.x, island.y, island.w, island.h, seed, 52, 30);
      const poly = terrain.islandShapes.get(island.id).points;
      if (island.id === "driftwood") {
        tracePoly(ctx, halo); ctx.fillStyle = "rgba(86,206,208,0.45)"; ctx.fill();
        tracePoly(ctx, poly); ctx.fillStyle = "#e0b878"; ctx.fill();
        ctx.save(); ctx.clip();
        ctx.fillStyle = "#b08158";
        ctx.fillRect(island.x + 70, island.y + island.h / 2 - 26, island.w - 140, 52);
        ctx.fillRect(island.x + island.w / 2 - 28, island.y + 50, 56, island.h - 100);
        ctx.restore();
        ctx.strokeStyle = "#f7e6c4";
      } else {
        tracePoly(ctx, poly);
        ctx.fillStyle = island.id === "needle" ? "#5c3539" : island.id === "far-lantern" ? "#6e5a3b" : island.id === "brass_isle" ? "#6a5534" : island.id === "west_isle" ? "#3f5f4e" : island.id === "east_isle" ? "#2b5e58" : "#2f5f4c";
        ctx.fill();
        ctx.strokeStyle = island.id === "needle" ? "#ffb185" : island.id === "far-lantern" ? "#f9d477" : island.id === "brass_isle" ? "#ffd166" : island.id === "west_isle" ? "#ffcf87" : island.id === "east_isle" ? "#80f0d8" : "#b6de8b";
      }
      tracePoly(ctx, poly); ctx.lineWidth = 22; ctx.stroke();
    }

    for (const p of PLAZAS) {
      if (!["park", "tile", "brick", "plaza"].includes(p.style)) continue;
      const onIsland = p.y >= CANAL_Y;
      ctx.fillStyle = onIsland || p.style === "park" ? "#4e735b99" : "#5043597b";
      const island = onIsland && ISLANDS.find((land) => p.x + p.w / 2 >= land.x &&
        p.x + p.w / 2 <= land.x + land.w && p.y + p.h / 2 >= land.y && p.y + p.h / 2 <= land.y + land.h);
      if (island) {
        ctx.save();
        tracePoly(ctx, terrain.islandShapes.get(island.id).points);
        ctx.clip();
      }
      ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, Math.min(58, p.h * 0.19)); ctx.fill();
      if (island) ctx.restore();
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
    ctx.fillStyle = "#252536";
    for (const b of BUILDINGS) {
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#555168";
      ctx.fillRect(b.x, b.y, b.w, 15);
      ctx.fillStyle = "#252536";
    }

    ctx.save();
    tracePoly(ctx, terrain.northWater.points);
    ctx.fillStyle = "#14384c"; ctx.fill(); ctx.clip();
    ctx.beginPath();
    for (const [x, y] of terrain.northBank) ctx.lineTo(x, y);
    ctx.strokeStyle = "#246377"; ctx.lineWidth = 110; ctx.stroke();
    ctx.strokeStyle = "#9ec1b8"; ctx.lineWidth = 17; ctx.stroke();
    ctx.restore();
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
      ctx.font = 'bold 19px "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", ui-rounded, sans-serif';
      label("Grand Harbor", 4400, 6900, "#a6c5c7");
      label(window.CityLandscape.OCEAN_NAME, 8020, -1040, "#b4e3f2");
      label("Ironcrag", -1830, 1140, "#dce6f2", 82);
      label("Peaks", -1830, 1400, "#dce6f2", 82);
      for (const district of this.world.DISTRICTS.filter((district) => district.mapLabel)) {
        const yPos = district.id === "driftwood" && district.area
          ? district.area.y + district.area.h + 230
          : district.id === "north-shore"
            ? -354
            : district.id === "mirror-lake"
              ? 880
              : district.y - district.mapLabel;
        label(district.name, district.x, yPos, "#f9f0db", Math.max(90, district.mapLabelWidth * scale));
      }
      ctx.font = 'bold 16px "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", ui-rounded, sans-serif';
      label("North Highlands", 4640, 740, "#bfcad5");
      label("West Cargo", 1190, 2890, "#f0a46d");
      label("East Midtown", 7940, 2980, "#bfcad5");
    }

    const visibleMarkers = [];
    for (const marker of markers) {
      if (atlas && filter !== "all" && marker.type !== filter) continue;
      if (!atlas && marker.type === "tape" && marker.done) continue;
      const point = pixel(marker);
      if (point.x < 0 || point.y < 0 || point.x >= canvas.width || point.y >= canvas.height) continue;
      this.drawMarker(ctx, point.x, point.y, marker, atlas);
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
    const r = atlas ? 6 : 4;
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
    if (atlas && marker.type === "relay") {
      ctx.fillStyle = marker.done ? "#20192b" : marker.color;
      ctx.font = 'bold 9.5px "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", ui-rounded, sans-serif';
      ctx.fillText(marker.number, x, y + 0.4);
    }
  }
};
