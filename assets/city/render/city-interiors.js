/* Original, cached pixel art for rooms, furniture and interactable objects. */
"use strict";

window.CityInteriors = (() => {
  const MAX_ROOMS = 4;
  const roomCache = new Map();
  const furnitureCache = new WeakMap();
  const objectCache = new Map();
  const INK = "#1b1329", METAL = "#495068", CREAM = "#ffe7ba", GLASS = "#34475a";
  const THEMES = {
    metro: ["#263236", "#334345", "tile"],
    wash: ["#342b49", "#463a57", "tile"],
    diner: ["#49313b", "#66434a", "tile"],
    arcade: ["#1d233a", "#2d3b57", "carpet"],
    vinyl: ["#4b303f", "#643c4a", "wood"],
    brasshall: ["#503431", "#6c473f", "wood"],
    "east-archive": ["#45303d", "#674448", "wood"],
    "east-dispatch": ["#253841", "#364e56", "tile"],
    "needle-workroom": ["#3d303f", "#584454", "wood"],
    "driftwood-arcade": ["#3f3b3e", "#625044", "wood"],
    "lake-boathouse": ["#363c3e", "#55504a", "wood"],
    "boot-shop": ["#303c38", "#43504b", "wood"],
    "car-shop": ["#332e40", "#463f4d", "tile"],
    "boat-shop": ["#243540", "#3d4e53", "wood"],
  };

  function surface(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    const rect = (x, y, w, h, color) => {
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    return { canvas, g, rect };
  }

  function backdrop(room) {
    if (roomCache.has(room)) {
      const hit = roomCache.get(room);
      roomCache.delete(room);
      roomCache.set(room, hit);
      return hit;
    }
    const { canvas, g, rect } = surface(room.w, room.h);
    const { w, h } = room;
    const [base, raised, material] = THEMES[room.id] || [room.floor || "#30303e", room.floorAlt || "#4a4254", "tile"];
    rect(0, 0, w, h, room.wall);
    rect(23, 55, w - 46, h - 78, base);
    g.save();
    g.beginPath(); g.rect(23, 55, w - 46, h - 78); g.clip();
    if (material === "wood") {
      for (let y = 54; y < h; y += 16) {
        for (let x = 24 - (y % 32) * 3; x < w; x += 82) {
          rect(x, y, 80, 14, (x + y) % 5 ? raised : base);
          rect(x + 2, y + 1, 76, 1, "#bd8b704e");
          rect(x + 16, y + 8, 24, 1, "#21162944");
        }
      }
    } else {
      for (let y = 56; y < h; y += 24) {
        for (let x = 22; x < w; x += 24) {
          if (((x - 22) / 24 + (y - 56) / 24) % 2 === 0) rect(x + 1, y, 22, 22, raised);
          if (material === "carpet") rect(x + 10, y + 9, 3, 3, "#9e8aa859");
        }
      }
    }
    g.restore();
    rect(23, 54, w - 46, 6, "#0e102180");
    // Warm wood wainscoting paneling & baseboard trim along north wall
    rect(23, 18, w - 46, 36, "#1f182e");
    for (let x = 28; x < w - 28; x += 28) {
      rect(x, 22, 24, 24, "#292038");
      rect(x + 1, 23, 22, 1, "#ffffff14");
    }
    rect(24, 49, w - 48, 3, room.color);
    rect(22, h - 25, w - 44, 4, INK);

    // Rich bespoke back-wall decor per room theme (vinyl sleeves, menus, posters, charts, acoustic panels!)
    const drawWallDecor = () => {
      if (room.id === "vinyl" || room.id.includes("archive")) {
        const sleeves = ["#ff85bc", "#ffd166", "#79d8f0", "#8ee6a8", "#c2a8ff", "#f0a46d"];
        for (let i = 0; i < 6; i++) {
          const sx = 54 + i * 32;
          if (sx > w / 2 - 96 && sx < w / 2 + 88) continue;
          rect(sx, 14, 22, 22, INK); rect(sx + 2, 16, 18, 18, sleeves[i % sleeves.length]);
          rect(sx + 5, 19, 12, 12, "#241d34"); rect(sx + 9, 23, 4, 4, sleeves[(i + 2) % sleeves.length]);
        }
        // Mounted neon vinyl emblem on right wall
        if (w > 460) {
          const vx = w - 98;
          rect(vx - 16, 10, 32, 30, INK); rect(vx - 14, 12, 28, 26, "#1b1429");
          rect(vx - 10, 15, 20, 20, "#0b0814"); rect(vx - 8, 17, 16, 16, "#2c2440");
          rect(vx - 4, 21, 8, 8, room.color); rect(vx - 1, 24, 2, 2, CREAM);
        }
      } else if (room.id === "diner") {
        // Bright retro brass-framed neon menu boards & vintage diner wall clock!
        for (const [mx, mc] of [[56, "#ff85bc"], [126, "#ffd166"], [w - 154, "#79d8f0"]]) {
          rect(mx - 1, 13, 56, 28, "#d9a864");
          rect(mx + 1, 15, 52, 24, "#1e1a2e");
          rect(mx + 5, 18, 40, 3, mc);
          rect(mx + 5, 24, 44, 3, CREAM);
          rect(mx + 5, 30, 30, 3, mc);
          rect(mx + 44, 30, 5, 3, "#ffd166");
        }
        // Round retro wall clock on far right wall
        rect(w - 82, 14, 24, 24, "#d9a864"); rect(w - 80, 16, 20, 20, "#fff4dc");
        rect(w - 71, 20, 2, 7, INK); rect(w - 71, 25, 6, 2, "#d95b52");
      } else if (room.id.includes("arcade")) {
        for (let i = 0; i < 4; i++) {
          const px = 56 + i * 38;
          if (px > w / 2 - 90 && px < w / 2 + 80) continue;
          rect(px, 12, 24, 30, INK); rect(px + 2, 14, 20, 26, ["#ff85bc", "#79d8f0", "#ffd166", "#8ee6a8"][i]);
          rect(px + 5, 18, 14, 12, "#1a142d"); rect(px + 9, 22, 6, 4, CREAM);
        }
      } else if (room.id === "car-shop" || room.id === "boat-shop") {
        // Tool pegboard / nautical chart + mounted spare/lifebuoy!
        rect(48, 13, 84, 28, INK); rect(50, 15, 80, 24, room.id === "boat-shop" ? "#214357" : "#3a3a4a");
        if (room.id === "boat-shop") {
          rect(56, 20, 68, 14, "#cfd9c5"); rect(64, 24, 36, 4, "#3b758c");
          rect(w - 102, 14, 24, 24, "#d95b52"); rect(w - 97, 19, 14, 14, "#213242"); rect(w - 92, 14, 4, 24, CREAM);
        } else {
          for (let tx = 56; tx < 126; tx += 12) { rect(tx, 19, 3, 14, "#c8d0de"); rect(tx - 1, 18, 5, 3, room.color); }
        }
      } else if (room.id === "brasshall") {
        for (let px = 48; px < w - 60; px += 22) {
          if (px > w / 2 - 90 && px < w / 2 + 80) continue;
          rect(px, 16, 14, 20, "#241b2c"); rect(px + 2, 18, 10, 16, "#392b42");
          rect(px + 4, 20, 6, 12, px % 44 === 4 ? "#d9a85b44" : "#1c1524");
        }
      } else {
        for (let i = 0; i < 4; i++) {
          const fx = 64 + i * 118;
          if (fx + 32 > w - 36 || (fx > w / 2 - 84 && fx < w / 2 + 64)) continue;
          rect(fx, 14, 28, 24, INK); rect(fx + 2, 16, 24, 20, "#262138");
          rect(fx + 5, 20, 18, 3, room.color); rect(fx + 5, 26, 12, 2, CREAM + "88");
        }
      }
    };
    drawWallDecor();

    // Central woven geometric area rug grounding the entire room!
    const rw = Math.min(260, w - 180), rh = Math.min(130, Math.floor((h - 150) * 0.44));
    const rx = Math.round((w - rw) / 2), ry = Math.round(h * 0.56 - rh / 2);
    rect(rx - 3, ry - 3, rw + 6, rh + 6, "#0d0a1a55");
    rect(rx, ry, rw, rh, material === "wood" ? "#47293c" : material === "carpet" ? "#293354" : "#25383e");
    rect(rx + 6, ry + 6, rw - 12, rh - 12, material === "wood" ? "#5c364d" : material === "carpet" ? "#35446e" : "#314a52");
    g.strokeStyle = room.color + "88"; g.lineWidth = 2; g.strokeRect(rx + 9, ry + 9, rw - 18, rh - 18);
    g.strokeStyle = "#f7e6c455"; g.lineWidth = 1; g.strokeRect(rx + 15, ry + 15, rw - 30, rh - 30);
    // Subtle diamond weave motif centered on rug
    rect(Math.round(w / 2) - 18, Math.round(ry + rh / 2) - 8, 36, 16, room.color + "33");
    rect(Math.round(w / 2) - 10, Math.round(ry + rh / 2) - 4, 20, 8, CREAM + "33");
    for (let fy = ry + 6; fy < ry + rh - 4; fy += 8) { rect(rx - 4, fy, 4, 2, "#f7e6c466"); rect(rx + rw, fy, 4, 2, "#f7e6c466"); }

    const fabric = material === "wood" ? "#2e283b" : material === "carpet" ? "#292840" : "#202630";
    const runnerX = Math.round(w / 2) - 46;
    rect(runnerX, 317, 92, 58, fabric);
    rect(runnerX + 4, 321, 84, 1, room.color + "88");
    rect(runnerX + 4, 369, 84, 1, room.color + "88");
    for (let x = runnerX + 6; x < runnerX + 87; x += 10) {
      rect(x, 323, 5, 1, "#f3d3a85c");
      rect(x, 366, 5, 1, "#f3d3a85c");
    }
    for (const x of [33, w - 48]) {
      for (const y of [65, h - 43]) {
        rect(x - 2, y - 3, 17, 14, "#150f233d");
        rect(x + 2, y + 3, 10, 6, "#91535b");
        rect(x + 1, y + 2, 12, 2, "#cb9474");
        rect(x + 4, y - 3, 5, 6, "#557d6c");
        rect(x + 1, y - 2, 4, 4, "#91a879");
        rect(x + 8, y - 4, 4, 6, "#779c79");
      }
    }
    // Side windows with diagonal moonlit/warm glass light shafts streaming across the floor!
    for (const x of [5, w - 22]) {
      const fromLeft = x < w / 2;
      for (let y = 85; y < h - 64; y += 95) {
        rect(x, y, 17, 40, INK);
        rect(x + 3, y + 3, 11, 33, GLASS);
        rect(x + 4, y + 4, 4, 30, "#91b0bd");
        rect(x + 3, y + 19, 11, 3, INK);
        // Diagonal window floor projection shaft
        g.save();
        g.fillStyle = "rgba(255, 224, 175, 0.085)";
        g.beginPath();
        const wx = fromLeft ? 23 : w - 23;
        const dir = fromLeft ? 1 : -1;
        g.moveTo(wx, y + 3); g.lineTo(wx + dir * 108, y + 28);
        g.lineTo(wx + dir * 108, y + 66); g.lineTo(wx, y + 37);
        g.closePath(); g.fill();
        g.restore();
        const glow = g.createRadialGradient(x + 8, y + 20, 2, x + 8, y + 20, 58);
        glow.addColorStop(0, "#f9c89955");
        glow.addColorStop(1, "#f9c89900");
        rect(x - 50, y - 36, 112, 114, glow);
      }
    }
    // Overhead warm Edison pendant lamp pools illuminating key zones (no dark void!)
    for (const [lx, ly, lr] of [[w * 0.28, h * 0.36, 108], [w * 0.72, h * 0.36, 108], [w * 0.5, h * 0.56, 128]]) {
      const lg = g.createRadialGradient(lx, ly, 4, lx, ly, lr);
      lg.addColorStop(0, "#ffe4b534"); lg.addColorStop(0.55, room.color + "14"); lg.addColorStop(1, "#00000000");
      rect(lx - lr, ly - lr, lr * 2, lr * 2, lg);
    }
    const exitX = room.exit.x;
    rect(exitX - 35, h - 30, 70, 19, INK);
    rect(exitX - 31, h - 29, 62, 12, room.color);
    for (let i = 0; i < 4; i++) rect(exitX - 27 + i * 15, h - 27, 11, 8, "#292438");
    // Soft warm glow cast outward from the doorway threshold
    const eg = g.createRadialGradient(exitX, h - 24, 4, exitX, h - 24, 62);
    eg.addColorStop(0, room.color + "44"); eg.addColorStop(1, room.color + "00");
    rect(exitX - 62, h - 86, 124, 66, eg);
    if (roomCache.size >= MAX_ROOMS) {
      const oldestKey = roomCache.keys().next().value;
      const old = roomCache.get(oldestKey);
      if (old) { old.width = 0; old.height = 0; }
      roomCache.delete(oldestKey);
    }
    roomCache.set(room, canvas);
    return canvas;
  }

  function disc(rect, x, y, accent) {
    rect(x - 6, y - 3, 12, 7, INK);
    rect(x - 4, y - 5, 8, 11, INK);
    rect(x - 4, y - 3, 8, 1, "#545369");
    rect(x - 1, y - 1, 3, 3, accent);
  }

  function furniture(room, prop) {
    if (furnitureCache.has(prop)) return furnitureCache.get(prop);
    const w = Math.round(prop.w / 2), d = Math.round(prop.h / 2);
    const { canvas, g, rect } = surface(w + 6, d + 20);
    const accent = prop.c || room.color;
    const top = 12, end = d + top;
    const deck = (color) => {
      rect(3, top + 3, w + 2, d + 2, "#110d1e72");
      rect(0, top - 3, w, d + 4, INK);
      rect(2, top - 2, w - 4, d - 3, color);
      rect(2, top - 2, w - 4, 1, "#fac48a8c");
      rect(1, end - 5, w - 2, 5, "#262039");
      rect(2, end - 5, w - 4, 1, accent);
    };
    switch (prop.kind) {
      case "board":
        rect(0, top, w, d, INK);
        rect(2, top + 2, w - 4, d - 4, "#393049");
        rect(4, top + 3, 2, d - 6, accent);
        rect(w - 6, top + 3, 2, d - 6, accent);
        g.fillStyle = CREAM; g.font = "bold 6px monospace"; g.textAlign = "center";
        g.fillText(prop.label, w / 2, top + Math.round(d / 2) + 2, w - 14);
        break;
      case "gate":
        rect(6, top + 5, w - 12, 3, "#696478");
        for (let i = 8; i < w - 6; i += 24) {
          rect(i, top - 3, 7, 14, INK); rect(i + 1, top - 3, 5, 9, METAL);
          rect(i + 2, top - 1, 3, 2, accent);
        }
        break;
      case "washer": {
        deck("#73778c");
        rect(1, 5, w - 2, 5, "#8f93a4"); rect(5, 6, 8, 2, INK);
        rect(w - 10, 6, 5, 2, accent);
        const x = Math.round(w / 2), y = top + 8;
        rect(x - 8, y - 4, 16, 10, INK); rect(x - 5, y - 7, 10, 16, INK);
        rect(x - 6, y - 4, 12, 10, GLASS); rect(x - 4, y - 5, 3, 5, "#8cc9d2");
        rect(x, y + 2, 5, 3, accent);
        break;
      }
      case "cabinet":
      case "jukebox":
      case "vending":
        deck("#4c3757");
        rect(3, 2, w - 6, 7, INK); rect(5, 3, w - 10, 4, accent);
        rect(4, 9, w - 8, Math.max(8, d - 8), INK);
        rect(6, 10, w - 12, Math.max(6, d - 12), GLASS);
        if (prop.kind === "vending") {
          for (let i = 0; i < 6; i++) rect(7 + i % 3 * 4, 12 + Math.floor(i / 3) * 7, 3, 5, [accent, "#cf8791", "#f0ba74"][i % 3]);
          rect(7, end - 9, w - 14, 3, INK);
        } else {
          if (prop.game) {
            rect(9, 15, 8, 6, "#ffd49c");
            rect(10, 16, 6, 2, "#52405a");
            rect(11, 19, 4, 1, CREAM);
          } else {
            for (let i = 0; i < 5; i++) rect(8 + i * 2, 15 + i % 3 * 2, 2, 2, i % 2 ? accent : CREAM);
          }
          rect(8, end - 11, 3, 3, CREAM); rect(w - 11, end - 10, 5, 2, accent);
        }
        break;
      case "turntable":
        deck("#62515c");
        for (const x of [Math.round(w * 0.26), Math.round(w * 0.72)]) {
          disc(rect, x, top + 6, accent);
          rect(x + 7, top + 2, 2, 8, CREAM);
          rect(x + 4, top + 9, 5, 2, METAL);
        }
        break;
      case "locker":
        deck("#514859");
        for (let x = 4; x < w - 4; x += 10) {
          rect(x, 7, 8, d + 2, METAL);
          rect(x + 1, 10, 5, 1, INK); rect(x + 5, 17, 2, 3, CREAM);
        }
        break;
      case "crate":
      case "crates":
        deck("#71504e");
        for (let x = 4; x < w - 7; x += 7) {
          if (room.id === "vinyl" || room.id.includes("archive") || room.id.includes("arcade")) {
            rect(x, top - 2 + (x % 3), 5, d - 5, [accent, "#d09082", "#c5a67b", "#858eb3"][x % 4]);
            rect(x + 1, top + 1, 2, 3, CREAM);
          } else if (room.id === "boot-shop") {
            rect(x, top + 4, 4, 8, INK);
            rect(x + 1, top + 4, 3, 6, (x % 3 ? "#c1d78a" : "#9b879b"));
            rect(x, top + 10, 6, 3, "#b3b6a5");
          } else if (room.id === "car-shop" || room.id === "boat-shop") {
            rect(x, top + 4, 5, 7, INK);
            rect(x + 1, top + 5, 3, 5, "#afb1bd");
            rect(x + 2, top + 6, 2, 2, accent);
          } else {
            rect(x, top + 1, 5, d - 7, "#947265");
            rect(x + 1, top + 3, 3, 1, accent);
          }
        }
        rect(2, end - 8, w - 4, 2, "#472b38");
        break;
      case "bench":
      case "booth":
        deck(prop.c || "#865657");
        rect(2, top - 4, w - 4, prop.kind === "booth" ? 6 : 3, "#b58579");
        for (let x = 6; x < w - 5; x += 13) rect(x, top + 3, 1, d - 9, "#321f2f72");
        if (prop.kind === "booth") {
          rect(6, top + 9, w - 12, 11, "#b28b78");
          rect(8, top + 12, 4, 4, CREAM);
          rect(w - 13, top + 13, 4, 4, CREAM);
        }
        rect(4, end - 2, 4, 5, INK); rect(w - 8, end - 2, 4, 5, INK);
        break;
      case "counter":
      case "table":
        deck(prop.c || "#765454");
        for (let x = 8; x < w - 7; x += 19) {
          if (room.id === "diner") {
            rect(x, top + 3, 8, 5, "#433547"); rect(x + 2, top + 2, 5, 5, CREAM);
            rect(x + 3, top + 3, 3, 2, "#935e4e");
          } else if (room.id === "wash") {
            rect(x, top + 3, 10, 6, (x % 3 ? accent : CREAM));
            rect(x + 1, top + 4, 8, 1, "#ffffff76");
          } else {
            rect(x, top + 3, 10, 6, "#211a31"); rect(x + 1, top + 3, 8, 4, accent);
            rect(x + 2, top + 4, 4, 1, CREAM);
          }
        }
        break;
    }
    furnitureCache.set(prop, canvas);
    return canvas;
  }

  function object(art, accent) {
    const key = art + accent;
    if (objectCache.has(key)) return objectCache.get(key);
    const { canvas, rect } = surface(28, 28);
    const metal = (x, y, w, h) => {
      rect(x, y, w, h, INK); rect(x + 1, y + 1, w - 2, h - 3, METAL);
      rect(x + 2, y + 2, w - 4, 1, "#a4a0b1");
    };
    rect(3, 24, 23, 3, "#1a102471");
    switch (art) {
      case "fuse":
      case "limiter":
      case "breaker":
      case "terminal":
        metal(5, 4, 18, 21);
        rect(8, 7, 12, 8, INK);
        if (art === "fuse") {
          for (let x = 9; x < 20; x += 4) {
            rect(x, 8, 2, 6, "#e6ad72"); rect(x, 10, 2, 2, "#765464");
          }
        } else if (art === "terminal" || art === "limiter") {
          rect(9, 8, 10, 6, GLASS);
          rect(10, 11, 2, 2, accent); rect(12, 9, 2, 2, accent); rect(14, 12, 4, 1, accent);
        } else {
          rect(12, 8, 3, 8, "#211a2e"); rect(11, 9, 5, 5, accent);
        }
        for (let x = 9; x < 20; x += 4) rect(x, 18, 2, 2, x === 13 ? "#f49487" : CREAM);
        break;
      case "record":
        rect(4, 7, 18, 16, INK); rect(5, 8, 16, 13, accent);
        disc(rect, 17, 16, "#dd976d"); rect(7, 9, 5, 2, CREAM);
        break;
      case "paper":
        rect(7, 7, 15, 17, INK); rect(8, 8, 13, 14, "#dfc7a2");
        rect(10, 10, 7, 2, accent);
        for (let y = 14; y < 21; y += 2) rect(10, y, 8 - y % 3, 1, "#6c5258");
        break;
      case "boots":
        for (const x of [4, 14]) {
          rect(x, 7, 7, 15, INK); rect(x + 1, 8, 5, 10, accent);
          rect(x + 1, 15, 9, 6, "#7bab7f"); rect(x + 2, 15, 5, 2, CREAM);
          rect(x, 20, 11, 4, INK); rect(x + 2, 21, 7, 2, "#b3c494");
        }
        break;
      case "jetpack":
        metal(4, 9, 8, 14); metal(16, 9, 8, 14); metal(10, 5, 8, 17);
        rect(12, 7, 4, 11, "#62acc4"); rect(13, 8, 1, 8, CREAM);
        rect(6, 19, 4, 3, "#89d2df"); rect(18, 19, 4, 3, "#89d2df");
        rect(6, 23, 4, 2, "#db9a70"); rect(18, 23, 4, 2, "#db9a70");
        break;
      case "spray":
        rect(9, 7, 10, 17, INK);
        rect(10, 8, 8, 15, accent);
        rect(10, 13, 8, 5, CREAM);
        rect(11, 14, 6, 3, INK);
        rect(12, 15, 4, 1, accent);
        rect(11, 5, 6, 2, METAL);
        rect(13, 3, 2, 2, CREAM);
        rect(16, 4, 2, 1, accent); rect(19, 3, 2, 2, CREAM); rect(18, 6, 1, 1, accent);
        break;
      case "engine":
      case "propeller":
        metal(4, 17, 21, 7);
        if (art === "engine") {
          metal(6, 8, 16, 12); rect(10, 5, 9, 4, accent);
          for (let x = 8; x < 21; x += 4) rect(x, 11, 2, 5, "#ad9e9c");
        } else {
          rect(12, 5, 4, 15, CREAM); rect(6, 10, 16, 4, accent);
          rect(12, 10, 4, 4, METAL);
        }
        break;
    }
    objectCache.set(key, canvas);
    return canvas;
  }

  function drawFurniture(ctx, room, prop) {
    const sprite = furniture(room, prop);
    ctx.drawImage(sprite, prop.x, prop.y - 24, sprite.width * 2, sprite.height * 2);
  }

  function drawObject(ctx, art, x, y, accent) {
    ctx.drawImage(object(art, accent), Math.round(x - 28), Math.round(y - 46), 56, 56);
  }

  return { backdrop, drawFurniture, drawObject };
})();
