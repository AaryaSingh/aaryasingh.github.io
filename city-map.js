/* The atlas and local map share one raster of the static city geometry. */
"use strict";

window.CityMap = class CityMap {
  constructor(world) {
    this.world = world;
    this.base = document.createElement("canvas");
    this.base.width = 1800;
    this.base.height = Math.round(this.base.width * world.WORLD.h / world.WORLD.w);
    this.drawBase();
  }

  drawBase() {
    const { WORLD, CANAL_Y, RIDGE_Y, RIDGE_H, STAIRS, ISLANDS, BRIDGES, ROADS, PLAZAS, BUILDINGS,
      PIER, WEST_PIER, FERRY_STOPS } = this.world;
    const ctx = this.base.getContext("2d");
    const scale = this.base.width / WORLD.w;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#173746";
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    ctx.strokeStyle = "#83cbd516";
    ctx.lineWidth = 8;
    for (let y = CANAL_Y + 230; y < WORLD.h; y += 245) {
      ctx.beginPath();
      for (let x = 0; x < WORLD.w + 180; x += 180) {
        ctx.lineTo(x, y + Math.sin(x * 0.002 + y) * 31);
      }
      ctx.stroke();
    }

    ctx.fillStyle = "#383749";
    ctx.fillRect(0, 0, WORLD.w, CANAL_Y);
    ctx.fillStyle = "#344349";
    ctx.fillRect(0, 0, WORLD.w, RIDGE_Y);
    for (const island of ISLANDS) {
      ctx.fillStyle = "#405d55";
      ctx.fillRect(island.x, island.y, island.w, island.h);
      ctx.strokeStyle = "#86a18b";
      ctx.lineWidth = 20;
      ctx.strokeRect(island.x, island.y, island.w, island.h);
    }

    for (const p of PLAZAS) {
      const onIsland = p.y >= CANAL_Y;
      ctx.fillStyle = onIsland || p.style === "park" ? "#425e56" :
        p.style === "promenade" ? "#675555" :
        p.style === "garden" ? "#4c6050" :
        p.style === "market" ? "#664b54" : "#4b455b";
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
    ctx.fillStyle = "#7d7885";
    for (const road of ROADS) ctx.fillRect(road.x, road.y, road.w, road.h);
    ctx.fillStyle = "#8b8391";
    for (const bridge of BRIDGES) ctx.fillRect(bridge.x, bridge.y, bridge.w, bridge.h);
    ctx.fillStyle = "#9a765f";
    for (const pier of [PIER, WEST_PIER]) ctx.fillRect(pier.x, pier.y, pier.w, pier.h);

    ctx.fillStyle = "#95867c";
    ctx.fillRect(0, CANAL_Y - 17, WORLD.w, 17);
    ctx.fillStyle = "#24293f";
    ctx.fillRect(0, RIDGE_Y, WORLD.w, RIDGE_H);
    ctx.fillStyle = "#a49996";
    for (const stair of STAIRS) ctx.fillRect(stair.x, stair.y, stair.w, stair.h);
    ctx.fillStyle = "#252536";
    for (const b of BUILDINGS) {
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#555168";
      ctx.fillRect(b.x, b.y, b.w, 15);
      ctx.fillStyle = "#252536";
    }

    ctx.strokeStyle = "#81ded87a";
    ctx.lineWidth = 18;
    ctx.setLineDash([66, 40]);
    for (const stop of FERRY_STOPS.slice(1)) {
      const hub = FERRY_STOPS[0];
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.quadraticCurveTo(hub.x, stop.y - 650, stop.x, stop.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  view(canvas, center, width) {
    const height = width * canvas.height / canvas.width;
    const { w, h } = this.world.WORLD;
    const x = Math.max(0, Math.min(w - width, center.x - width / 2));
    const y = Math.max(0, Math.min(h - height, center.y - height / 2));
    const scale = canvas.width / width;
    return { x, y, width, height, scale };
  }

  draw(canvas, view, options) {
    const { player, markers, waypoint, atlas, filter } = options;
    const ctx = canvas.getContext("2d");
    const { x, y, width, height, scale } = view;
    const rasterScale = this.base.width / this.world.WORLD.w;
    ctx.drawImage(this.base, x * rasterScale, y * rasterScale, width * rasterScale, height * rasterScale,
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
      label("Grand Harbor", 3430, 6900, "#a6c5c7");
      for (const district of this.world.DISTRICTS.filter((district) => district.mapLabel)) {
        label(district.name, district.x, district.y - district.mapLabel, "#f9f0db", Math.max(90, district.mapLabelWidth * scale));
      }
      ctx.font = 'bold 16px "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", ui-rounded, sans-serif';
      label("North Highlands", 4640, 740, "#bfcad5");
      label("West Cargo", 1190, 2890, "#bfcad5");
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
