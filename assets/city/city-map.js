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
      PIER, WEST_PIER, FERRY_STOPS } = this.world;
    const minX = WORLD.minX || 0, minY = WORLD.minY || 0;
    const spanW = WORLD.w - minX, spanH = WORLD.h - minY;
    const { NORTH_SHORE_Y = -360, NE_OCEAN_X = 9520, NE_OCEAN_Y = 720, MOUNTAIN_X = -1760, LAKE } = WORLD;
    const ctx = this.base.getContext("2d");
    const scale = this.base.width / spanW;
    ctx.scale(scale, scale);
    ctx.translate(-minX, -minY);
    // Deep ocean backdrop across entire north, northeast, and south harbor!
    ctx.fillStyle = "#102e46";
    ctx.fillRect(minX, minY, spanW, spanH);
    // Slightly brighter coastal shallows along Canal, North Shore & Northeast Ocean
    ctx.fillStyle = "#19526c";
    ctx.fillRect(minX, NORTH_SHORE_Y - 120, NE_OCEAN_X - minX, 130);
    ctx.fillRect(NE_OCEAN_X, NE_OCEAN_Y - 140, WORLD.w - NE_OCEAN_X, 150);
    ctx.fillRect(minX, CANAL_Y, spanW, 180);
    ctx.strokeStyle = "#83cbd51e";
    ctx.lineWidth = 8;
    for (let y = minY + 180; y < WORLD.h; y += 245) {
      ctx.beginPath();
      for (let x = minX; x < WORLD.w + 180; x += 180) {
        ctx.lineTo(x, y + Math.sin(x * 0.002 + y) * 31);
      }
      ctx.stroke();
    }

    // Mainland base regions colored to match every live biome!
    ctx.fillStyle = "#2b2442"; // Central midnight-plum city core
    ctx.fillRect(MOUNTAIN_X, NORTH_SHORE_Y, NE_OCEAN_X - MOUNTAIN_X, CANAL_Y - NORTH_SHORE_Y);
    ctx.fillRect(NE_OCEAN_X, NE_OCEAN_Y, 13720 - NE_OCEAN_X, CANAL_Y - NE_OCEAN_Y);
    ctx.fillRect(13720, RIDGE_Y, WORLD.w - 13720, CANAL_Y - RIDGE_Y);
    // Biome bands matching city-graphics.js
    ctx.fillStyle = "#27433b"; ctx.fillRect(MOUNTAIN_X, NORTH_SHORE_Y + 96, 1760, RIDGE_Y - (NORTH_SHORE_Y + 96)); // Mirror Lake valley
    ctx.fillStyle = "#2d453b"; ctx.fillRect(MOUNTAIN_X, RIDGE_Y, 1760, CANAL_Y - RIDGE_Y); // Ironcrag Foothills
    ctx.fillStyle = "#485266"; ctx.fillRect(MOUNTAIN_X, RIDGE_Y, 290, CANAL_Y - RIDGE_Y); // Foothills rocky terrace
    ctx.fillStyle = "#294a3f"; ctx.fillRect(0, 0, 3200, RIDGE_Y);            // Bamboo Overlook / Zen Highlands
    ctx.fillStyle = "#252348"; ctx.fillRect(3200, 0, 2600, RIDGE_Y);         // Clocktower Royal Indigo
    ctx.fillStyle = "#1a2d47"; ctx.fillRect(5800, 0, NE_OCEAN_X - 5800, RIDGE_Y); // Starlight Observatory
    ctx.fillStyle = "#4c2d30"; ctx.fillRect(0, RIDGE_Y, 2240, CANAL_Y - RIDGE_Y); // West Saltglass Foundry
    ctx.fillStyle = "#312454"; ctx.fillRect(7360, RIDGE_Y, 1980, CANAL_Y - RIDGE_Y); // East Midtown Synth Grid
    // North Shore pebble beach & cedar boardwalk strip + surf foam
    ctx.fillStyle = "#8f8a78"; ctx.fillRect(MOUNTAIN_X, NORTH_SHORE_Y, NE_OCEAN_X - MOUNTAIN_X, 96);
    ctx.fillStyle = "#6c5244"; ctx.fillRect(MOUNTAIN_X, NORTH_SHORE_Y + 96, NE_OCEAN_X - MOUNTAIN_X, 82);
    ctx.fillStyle = "#c8eef7"; ctx.fillRect(MOUNTAIN_X, NORTH_SHORE_Y - 12, NE_OCEAN_X - MOUNTAIN_X, 16);
    ctx.fillRect(NE_OCEAN_X, NE_OCEAN_Y - 16, 13720 - NE_OCEAN_X, 16);
    // Western Ironcrag Peaks mountain range border (layered dark granite + snow ridges + cyan waterfalls!)
    ctx.fillStyle = "#2b3042";
    ctx.beginPath(); ctx.moveTo(minX, minY);
    for (let y = minY; y < CANAL_Y; y += 48) ctx.lineTo(terrain.mountainFaceX(y), y);
    ctx.lineTo(terrain.mountainFaceX(CANAL_Y), CANAL_Y);
    ctx.lineTo(minX, CANAL_Y); ctx.closePath(); ctx.fill();
    for (let py = minY + 260; py < CANAL_Y - 120; py += 520) {
      ctx.fillStyle = "#4a546d";
      ctx.beginPath(); ctx.moveTo(minX + 60, py + 260); ctx.lineTo(MOUNTAIN_X - 330, py - 40); ctx.lineTo(MOUNTAIN_X - 30, py + 260); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c8d7e8";
      ctx.beginPath(); ctx.moveTo(MOUNTAIN_X - 455, py + 80); ctx.lineTo(MOUNTAIN_X - 330, py - 40); ctx.lineTo(MOUNTAIN_X - 205, py + 80); ctx.lineTo(MOUNTAIN_X - 310, py + 45); ctx.closePath(); ctx.fill();
    }
    // Curved gorge waterfalls flowing down out of Ironcrag Peaks!
    ctx.strokeStyle = "#6bd4e8"; ctx.lineWidth = 44; ctx.lineCap = "round";
    for (const wy of [845, 4210]) {
      ctx.beginPath(); ctx.moveTo(MOUNTAIN_X - 320, wy - 190);
      ctx.quadraticCurveTo(MOUNTAIN_X - 150, wy - 95, MOUNTAIN_X - 96, wy + 22);
      ctx.quadraticCurveTo(MOUNTAIN_X + 60, wy + 12, wy === 845 && LAKE ? LAKE.x + 80 : MOUNTAIN_X + 260, wy + 28);
      ctx.stroke();
    }
    // Organic Northwest Mirror Lake + stone rim + rounded Echo Pine Islet + footbridge
    const { organicIslandPoly, organicEllipsePoly, tracePoly } = this.world;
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
      if (p.style === "lake" || p.style === "beach" || p.style === "shore") continue;
      const onIsland = p.y >= CANAL_Y;
      ctx.fillStyle = p.style === "foundry" ? "#4c2f30" :
        p.style === "zen" ? "#294a3f" :
        p.style === "foothills" ? "#2f473d" :
        p.style === "shore" ? "#5f7074" :
        p.style === "court" ? "#3b4166" :
        p.style === "yard" ? "#294b5b" :
        p.style === "market" ? "#6c424c" :
        p.style === "garden" ? "#2d5345" :
        onIsland || p.style === "park" ? "#2c5f4c" :
        p.style === "promenade" ? "#6e5650" : "#443a58";
      const island = onIsland && ISLANDS.find((land) => p.x + p.w / 2 >= land.x &&
        p.x + p.w / 2 <= land.x + land.w && p.y + p.h / 2 >= land.y && p.y + p.h / 2 <= land.y + land.h);
      if (island) {
        ctx.save();
        tracePoly(ctx, terrain.islandShapes.get(island.id).points);
        ctx.clip();
      }
      ctx.fillRect(p.x, p.y, p.w, p.h);
      if (island) ctx.restore();
    }
    ctx.fillStyle = "#7d7885";
    for (const road of ROADS) ctx.fillRect(road.x, road.y, road.w, road.h);
    ctx.fillStyle = "#8b8391";
    for (const bridge of BRIDGES) ctx.fillRect(bridge.x, bridge.y, bridge.w, bridge.h);
    ctx.fillStyle = "#9a765f";
    for (const pier of [PIER, WEST_PIER]) ctx.fillRect(pier.x, pier.y, pier.w, pier.h);

    ctx.fillStyle = "#95867c";
    ctx.fillRect(MOUNTAIN_X, CANAL_Y - 17, WORLD.w - MOUNTAIN_X, 17);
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
    ctx.fillStyle = "#102e46"; ctx.fill(); ctx.clip();
    ctx.beginPath();
    for (const [x, y] of terrain.northBank) ctx.lineTo(x, y);
    ctx.strokeStyle = "#246377"; ctx.lineWidth = 110; ctx.stroke();
    ctx.strokeStyle = "#9ec1b8"; ctx.lineWidth = 17; ctx.stroke();
    ctx.restore();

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
      label("Northeast Ocean", 11850, -320, "#85cee0");
      label("Northern Ocean", 4600, -900, "#b4e3f2");
      label("Ironcrag", -1830, 1140, "#dce6f2", 82);
      label("Peaks", -1830, 1400, "#dce6f2", 82);
      for (const district of this.world.DISTRICTS.filter((district) => district.mapLabel)) {
        const yPos = district.id === "driftwood" && district.area
          ? district.area.y + district.area.h + 230
          : district.id === "north-shore"
            ? -430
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
