/* Anechoic Chamber — procedural multi-stage HD-2D stealth breakout minigame.
 * Generates fresh fiberglass baffle rooms, patrol routes, camera phases,
 * and confiscated headphones across 2–3 escalating airlock stages per run.
 */
"use strict";

window.CityChamber = (() => {
  const W = 640, H = 400;
  const WALL = 34;
  const PLAYER_R = 11;
  const EXIT = { x: W - WALL - 12, y: H / 2, w: 30, h: 74 };
  const SPAWN = { x: 74, y: H / 2 };

  const LAYOUTS = [
    // 0: Twin Gates
    (j) => [
      { x: 146, y: 74 + j(8), w: 50, h: 98 },
      { x: 146, y: 226 - j(8), w: 50, h: 98 },
      { x: 294 + j(10), y: 140 + j(10), w: 58, h: 118 },
      { x: 448, y: 66 + j(10), w: 48, h: 102 },
      { x: 448, y: 230 - j(10), w: 48, h: 102 },
    ],
    // 1: Zigzag Chicane
    (j) => [
      { x: 152, y: WALL + 18, w: 48, h: 146 + j(16) },
      { x: 274 + j(12), y: H - WALL - 166 - j(14), w: 52, h: 148 + j(14) },
      { x: 396 - j(8), y: WALL + 16, w: 48, h: 142 + j(14) },
      { x: 492, y: H - WALL - 134, w: 44, h: 118 },
    ],
    // 2: Courtyard Pods
    (j) => [
      { x: 156, y: 74 + j(8), w: 88, h: 52 },
      { x: 156, y: 274 - j(8), w: 88, h: 52 },
      { x: 294, y: 164 + j(12), w: 54, h: 72 },
      { x: 394, y: 74 + j(8), w: 88, h: 52 },
      { x: 394, y: 274 - j(8), w: 88, h: 52 },
    ],
    // 3: Long Baffles
    (j) => [
      { x: 156, y: 122 + j(10), w: 124, h: 42 },
      { x: 156, y: 236 - j(10), w: 124, h: 42 },
      { x: 364 + j(10), y: 92, w: 46, h: 98 },
      { x: 364 + j(10), y: 210, w: 46, h: 98 },
      { x: 472, y: 164 + j(12), w: 46, h: 72 },
    ],
  ];

  const GUARD_ROUTES = [
    [
      { name: "WARDEN A", coat: "#2c2838", accent: "#ffbd59", color: "#ffbd59", waypoints: [{ x: 246, y: 76 }, { x: 246, y: 324 }] },
      { name: "WARDEN B", coat: "#2b2c3d", accent: "#ff8c66", color: "#ff8c66", waypoints: [{ x: 544, y: 326 }, { x: 400, y: 326 }, { x: 400, y: 74 }, { x: 544, y: 74 }] },
    ],
    [
      { name: "WARDEN A", coat: "#2c2838", accent: "#ffbd59", color: "#ffbd59", waypoints: [{ x: 228, y: 82 }, { x: 228, y: 318 }, { x: 356, y: 318 }] },
      { name: "WARDEN B", coat: "#2b2c3d", accent: "#ff8c66", color: "#ff8c66", waypoints: [{ x: 468, y: 74 }, { x: 468, y: 240 }, { x: 548, y: 240 }, { x: 548, y: 74 }] },
    ],
    [
      { name: "WARDEN A", coat: "#2c2838", accent: "#ffbd59", color: "#ffbd59", waypoints: [{ x: 266, y: 62 }, { x: 266, y: 338 }] },
      { name: "WARDEN B", coat: "#2b2c3d", accent: "#ff8c66", color: "#ff8c66", waypoints: [{ x: 374, y: 336 }, { x: 526, y: 336 }, { x: 526, y: 64 }, { x: 374, y: 64 }] },
    ],
    [
      { name: "WARDEN A", coat: "#2c2838", accent: "#ffbd59", color: "#ffbd59", waypoints: [{ x: 324, y: 68 }, { x: 324, y: 332 }] },
      { name: "WARDEN B", coat: "#2b2c3d", accent: "#ff8c66", color: "#ff8c66", waypoints: [{ x: 544, y: 80 }, { x: 544, y: 320 }, { x: 444, y: 320 }] },
    ],
  ];

  const EXTRA_GUARD = {
    name: "INSPECTOR",
    coat: "#1f2230", accent: "#d8dce6", color: "#d8dce6",
    waypoints: [{ x: 382, y: 200 }, { x: 224, y: 200 }],
    speed: 96, coneLen: 162, coneHalf: 0.42, pingRadius: 68,
  };

  function jitter(amp) {
    return Math.round((Math.random() * 2 - 1) * amp);
  }

  function buildBg(stageNum, annex) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#0b0912";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(84, 72, 108, 0.16)";
    ctx.lineWidth = 1;
    for (let x = WALL; x < W - WALL; x += 28) { ctx.beginPath(); ctx.moveTo(x, WALL); ctx.lineTo(x, H - WALL); ctx.stroke(); }
    for (let y = WALL; y < H - WALL; y += 28) { ctx.beginPath(); ctx.moveTo(WALL, y); ctx.lineTo(W - WALL, y); ctx.stroke(); }

    for (let y = WALL; y < H - WALL; y += 16) {
      for (let x = WALL; x < W - WALL; x += 16) {
        const alt = ((x + y) / 16) % 2 === 0;
        ctx.fillStyle = alt ? "#1d1a2c" : "#181525";
        ctx.fillRect(x, y, 16, 16);
        ctx.fillStyle = "rgba(255, 240, 210, 0.032)";
        ctx.fillRect(x, y, 15, 1); ctx.fillRect(x, y, 1, 15);
        ctx.fillStyle = "rgba(6, 4, 14, 0.45)";
        ctx.fillRect(x + 3, y + 3, 4, 4); ctx.fillRect(x + 9, y + 3, 4, 4);
        ctx.fillRect(x + 3, y + 9, 4, 4); ctx.fillRect(x + 9, y + 9, 4, 4);
      }
    }

    ctx.fillStyle = "#2b263d";
    for (let x = WALL + 64; x < W - WALL; x += 128) {
      ctx.fillRect(x, WALL, 8, H - WALL * 2);
      ctx.fillStyle = "#484060"; ctx.fillRect(x, WALL, 2, H - WALL * 2);
      for (let y = WALL + 12; y < H - WALL; y += 32) { ctx.fillStyle = "#5c5377"; ctx.fillRect(x + 4, y, 2, 2); }
      ctx.fillStyle = "#2b263d";
    }

    const topSh = ctx.createLinearGradient(0, WALL, 0, WALL + 36);
    topSh.addColorStop(0, "rgba(0,0,0,0.58)"); topSh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topSh; ctx.fillRect(WALL, WALL, W - WALL * 2, 36);
    const botSh = ctx.createLinearGradient(0, H - WALL, 0, H - WALL - 28);
    botSh.addColorStop(0, "rgba(0,0,0,0.52)"); botSh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = botSh; ctx.fillRect(WALL, H - WALL - 28, W - WALL * 2, 28);

    const drawHazard = (rx, ry, rw, rh) => {
      ctx.save(); ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
      ctx.fillStyle = "#251f33"; ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = "rgba(255, 189, 89, 0.36)";
      for (let sx = rx - rh; sx < rx + rw + rh; sx += 14) {
        ctx.beginPath(); ctx.moveTo(sx, ry + rh); ctx.lineTo(sx + 7, ry + rh); ctx.lineTo(sx + 7 + rh, ry); ctx.lineTo(sx + rh, ry); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };
    drawHazard(WALL + 2, SPAWN.y - 44, 62, 6);
    drawHazard(WALL + 2, SPAWN.y + 38, 62, 6);
    drawHazard(W - WALL - 24, EXIT.y - EXIT.h / 2 - 8, 22, 8);
    drawHazard(W - WALL - 24, EXIT.y + EXIT.h / 2, 22, 8);

    ctx.fillStyle = "#171422";
    ctx.fillRect(0, 0, W, WALL); ctx.fillRect(0, H - WALL, W, WALL);
    ctx.fillRect(0, 0, WALL, H); ctx.fillRect(W - WALL, 0, WALL, H);

    const drawWedgeH = (x, yBase, dir) => {
      ctx.fillStyle = dir > 0 ? "#282236" : "#1f1b2c";
      ctx.beginPath(); ctx.moveTo(x, yBase); ctx.lineTo(x + 9, yBase + dir * 18); ctx.lineTo(x + 9, yBase); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dir > 0 ? "#483f61" : "#38304d";
      ctx.beginPath(); ctx.moveTo(x + 18, yBase); ctx.lineTo(x + 9, yBase + dir * 18); ctx.lineTo(x + 9, yBase); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#625782"; ctx.fillRect(x + 8, yBase + dir * 16, 2, 2);
    };
    const drawWedgeV = (xBase, y, dir) => {
      ctx.fillStyle = dir > 0 ? "#282236" : "#1f1b2c";
      ctx.beginPath(); ctx.moveTo(xBase, y); ctx.lineTo(xBase + dir * 16, y + 9); ctx.lineTo(xBase, y + 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dir > 0 ? "#483f61" : "#38304d";
      ctx.beginPath(); ctx.moveTo(xBase, y + 18); ctx.lineTo(xBase + dir * 16, y + 9); ctx.lineTo(xBase, y + 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#625782"; ctx.fillRect(xBase + dir * 14, y + 8, 2, 2);
    };
    for (let x = WALL - 8; x < W - WALL + 4; x += 18) { drawWedgeH(x, WALL - 12, 1); drawWedgeH(x, H - WALL + 12, -1); }
    for (let y = WALL - 6; y < H - WALL + 2; y += 18) {
      drawWedgeV(WALL - 10, y, 1);
      if (Math.abs(y + 9 - EXIT.y) > EXIT.h / 2 + 4) drawWedgeV(W - WALL + 10, y, -1);
    }

    ctx.strokeStyle = "#5c5178"; ctx.lineWidth = 2; ctx.strokeRect(2, 2, W - 4, H - 4);
    for (const [bx, by] of [[10, 10], [W - 10, 10], [10, H - 10], [W - 10, H - 10]]) {
      ctx.fillStyle = "#7a6e99"; ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#171422"; ctx.fillRect(bx - 1, by - 1, 2, 2);
    }
    ctx.font = "700 10px 'Fredoka', ui-rounded, sans-serif";
    ctx.fillStyle = "rgba(255, 189, 89, 0.38)"; ctx.textAlign = "center";
    ctx.fillText(annex ? "ANNEX" : "HOLDING", 64, SPAWN.y - 26);
    ctx.fillText(`BAY 0${stageNum}`, 64, SPAWN.y + 32);
    return c;
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function segIntersectsRect(x1, y1, x2, y2, r) {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1, dy = y2 - y1;
    const checks = [[-dx, x1 - r.x], [dx, r.x + r.w - x1], [-dy, y1 - r.y], [dy, r.y + r.h - y1]];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-8) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 <= t1;
  }

  function hasLineOfSight(x1, y1, x2, y2, pillars) {
    for (const p of pillars) if (segIntersectsRect(x1, y1, x2, y2, p)) return false;
    return true;
  }

  function rayCastDist(ox, oy, ang, maxLen, pillars) {
    const steps = 28;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let i = 1; i <= steps; i++) {
      const dist = (maxLen * i) / steps;
      const px = ox + dx * dist, py = oy + dy * dist;
      if (px <= WALL || px >= W - WALL || py <= WALL || py >= H - WALL) return dist;
      for (const p of pillars) {
        if (px >= p.x && px <= p.x + p.w && py >= p.y && py <= p.y + p.h) return dist;
      }
    }
    return maxLen;
  }

  function resolveRect(ent, r, rad) {
    const cx = Math.max(r.x, Math.min(ent.x, r.x + r.w));
    const cy = Math.max(r.y, Math.min(ent.y, r.y + r.h));
    const dx = ent.x - cx, dy = ent.y - cy;
    const d = Math.hypot(dx, dy);
    if (d >= rad) return;
    if (d > 0.001) { ent.x += (dx / d) * (rad - d); ent.y += (dy / d) * (rad - d); }
    else ent.x = r.x - rad;
  }

  function buildStage(stage, totalStages, hardMode, annex, usedLayouts) {
    const pool = LAYOUTS.map((_, i) => i).filter((i) => !usedLayouts.includes(i));
    const idx = pool.length ? pool[Math.floor(Math.random() * pool.length)] : Math.floor(Math.random() * LAYOUTS.length);
    usedLayouts.push(idx);
    const pillars = LAYOUTS[idx](jitter);
    const speedBump = (stage - 1) * 10 + (hardMode ? 8 : 0);
    const baseDefs = GUARD_ROUTES[idx].map((g, i) => ({
      ...g,
      speed: 82 + i * 7 + speedBump + Math.floor(Math.random() * 8),
      coneLen: 168 + (stage - 1) * 8 + i * 4,
      coneHalf: 0.42 + (stage - 1) * 0.015,
      pingRadius: 68 + (stage - 1) * 5,
    }));
    if (hardMode || stage >= 2) {
      baseDefs.push({
        ...EXTRA_GUARD,
        speed: 90 + (stage - 1) * 8,
      });
    }
    const cams = [
      { x: 190 + jitter(24), y: WALL + 2, phase: Math.random() * 4 },
      { x: 430 + jitter(24), y: WALL + 2, phase: Math.random() * 4 },
    ];
    if (stage >= 2 || hardMode) cams.push({ x: 315 + jitter(20), y: WALL + 2, phase: Math.random() * 4 });
    // Ensure pickup item never overlaps a baffle
    let hx = 315 + jitter(38), hy = stage % 2 === 1 ? 66 : 332;
    const itemBox = { x: hx, y: hy };
    for (const p of pillars) resolveRect(itemBox, p, 22);
    hx = Math.max(WALL + 30, Math.min(W - WALL - 46, itemBox.x));
    hy = Math.max(WALL + 28, Math.min(H - WALL - 28, itemBox.y));

    const guards = baseDefs.map((def, i) => ({
      def,
      idx: i % def.waypoints.length,
      x: def.waypoints[i % def.waypoints.length].x,
      y: def.waypoints[i % def.waypoints.length].y,
      angle: i % 2 === 0 ? Math.PI / 2 : Math.PI,
      scanAngle: i % 2 === 0 ? Math.PI / 2 : Math.PI,
      lure: null, alert: false, sweep: i * 1.9, walk: i * 1.2, ping: (i * 0.43) % 1,
    }));
    for (const g of guards) for (const p of pillars) resolveRect(g, p, 12);

    return {
      layoutIdx: idx,
      pillars,
      guards,
      cams,
      headphones: { x: hx, y: hy },
      bgCache: buildBg(stage, annex),
    };
  }

  function create(hardMode = false, annex = false) {
    const totalStages = annex ? 2 : hardMode ? 3 : 2;
    const usedLayouts = [];
    const first = buildStage(1, totalStages, hardMode, annex, usedLayouts);
    return {
      annex, hardMode,
      stage: 1,
      totalStages,
      usedLayouts,
      layoutIdx: first.layoutIdx,
      pillars: first.pillars,
      guards: first.guards,
      cams: first.cams,
      headphones: first.headphones,
      bgCache: first.bgCache,
      player: { x: SPAWN.x, y: SPAWN.y, facing: 0, walk: 0, dashCd: 0, dashTime: 0, stepTimer: 0 },
      decoyCd: 0,
      ripples: [],
      prints: [],
      motes: Array.from({ length: 24 }, (_, i) => ({
        x: WALL + ((i * 73) % (W - WALL * 2)),
        y: WALL + ((i * 51) % (H - WALL * 2)),
        vx: 4 + (i % 5) * 1.5, vy: -2 + (i % 3) * 2, s: 1 + (i % 2), a: 0.16 + (i % 4) * 0.08,
      })),
      alert: 0, dbLevel: 0.05, caughtFlash: 0, stageFlash: 0,
      gotHeadphones: false,
      escapes: 0, caughtCount: 0,
    };
  }

  function advanceStage(run) {
    run.stage++;
    const next = buildStage(run.stage, run.totalStages, run.hardMode, run.annex, run.usedLayouts);
    run.layoutIdx = next.layoutIdx;
    run.pillars = next.pillars;
    run.guards = next.guards;
    run.cams = next.cams;
    run.headphones = next.headphones;
    run.bgCache = next.bgCache;
    run.player.x = SPAWN.x; run.player.y = SPAWN.y;
    run.player.facing = 0; run.player.dashCd = 0; run.player.dashTime = 0;
    run.ripples.length = 0; run.prints.length = 0;
    run.alert = 0; run.stageFlash = 0.72;
    if (run.annex) run.gotHeadphones = run.stage < run.totalStages ? run.gotHeadphones : run.gotHeadphones;
  }

  function triggerDecoy(run) {
    if (!run || run.decoyCd > 0) return false;
    run.decoyCd = 2.6;
    run.dbLevel = 0.95;
    const { x, y } = run.player;
    run.ripples.push({ x, y, r: 8, maxR: 120, life: 0.75, max: 0.75, color: "#91e9ed" });
    run.ripples.push({ x, y, r: 2, maxR: 84, life: 0.52, max: 0.52, color: "#d4ee91" });
    let lured = false;
    for (const g of run.guards) {
      if (Math.hypot(g.x - x, g.y - y) < 285) { g.lure = { x, y, timer: 2.5 }; lured = true; }
    }
    return lured;
  }

  function update(run, dt, input = {}) {
    const inputX = typeof input === "number" ? input : (input.x || 0);
    const inputY = typeof input === "number" ? arguments[3] || 0 : (input.y || 0);
    const wantDash = typeof input === "number" ? !!arguments[4] : !!input.dash;
    const p = run.player;
    run.decoyCd = Math.max(0, run.decoyCd - dt);
    run.caughtFlash = Math.max(0, run.caughtFlash - dt * 1.4);
    run.stageFlash = Math.max(0, (run.stageFlash || 0) - dt * 1.6);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.dashTime = Math.max(0, p.dashTime - dt);

    const mag = Math.hypot(inputX, inputY);
    if (wantDash && p.dashCd <= 0 && mag > 0.05) { p.dashTime = 0.16; p.dashCd = 1.25; }
    if (mag > 0.05) {
      const spd = p.dashTime > 0 ? 275 : 132;
      const nx = inputX / mag, ny = inputY / mag;
      p.x += nx * spd * dt; p.y += ny * spd * dt;
      p.facing = Math.atan2(ny, nx); p.walk += dt * (p.dashTime > 0 ? 18 : 11);
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = p.dashTime > 0 ? 0.08 : 0.19;
        run.prints.push({ x: p.x, y: p.y + 4, a: p.facing, life: 1.5, max: 1.5 });
      }
      run.dbLevel = Math.max(run.dbLevel, p.dashTime > 0 ? 0.44 : 0.22);
    }

    p.x = Math.max(WALL + PLAYER_R, Math.min(W - WALL - PLAYER_R, p.x));
    p.y = Math.max(WALL + PLAYER_R, Math.min(H - WALL - PLAYER_R, p.y));
    for (const r of run.pillars) resolveRect(p, r, PLAYER_R);
    p.x = Math.max(WALL + PLAYER_R, Math.min(W - WALL - PLAYER_R, p.x));
    p.y = Math.max(WALL + PLAYER_R, Math.min(H - WALL - PLAYER_R, p.y));

    for (let i = run.prints.length - 1; i >= 0; i--) {
      if ((run.prints[i].life -= dt) <= 0) run.prints.splice(i, 1);
    }
    for (const m of run.motes) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x > W - WALL) m.x = WALL + 2;
      if (m.y < WALL) m.y = H - WALL - 2;
      if (m.y > H - WALL) m.y = WALL + 2;
    }

    let gotGear = false;
    if (!run.gotHeadphones && Math.hypot(p.x - run.headphones.x, p.y - run.headphones.y) < 26) {
      run.gotHeadphones = true; gotGear = true;
    }

    for (let i = run.ripples.length - 1; i >= 0; i--) {
      const rp = run.ripples[i];
      rp.life -= dt;
      rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 4.5);
      if (rp.life <= 0) run.ripples.splice(i, 1);
    }

    let seen = false;
    for (const g of run.guards) {
      const def = g.def;
      let tx, ty, spd = def.speed;
      if (g.lure && (g.lure.timer -= dt) > 0) { tx = g.lure.x; ty = g.lure.y; spd = def.speed * 0.94; }
      else {
        g.lure = null;
        const wp = def.waypoints[g.idx];
        tx = wp.x; ty = wp.y;
        if (Math.hypot(tx - g.x, ty - g.y) < 10) g.idx = (g.idx + 1) % def.waypoints.length;
      }
      const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
      if (d > 4) {
        const step = Math.min(d, spd * dt);
        g.x += (dx / d) * step; g.y += (dy / d) * step;
        g.walk = (g.walk || 0) + dt * 7.5;
        g.angle += normAngle(Math.atan2(dy, dx) - g.angle) * Math.min(1, dt * 5.0);
      }
      for (const r of run.pillars) resolveRect(g, r, 11);
      g.sweep += dt * 1.65;
      g.scanAngle = g.angle + Math.sin(g.sweep) * 0.3;
      g.ping = (g.ping + dt * 0.58) % 1;

      const pdx = p.x - g.x, pdy = p.y - g.y, pd = Math.hypot(pdx, pdy);
      let hit = false;
      const clearLOS = hasLineOfSight(g.x, g.y, p.x, p.y, run.pillars);
      if (clearLOS && pd <= (def.pingRadius || 68)) hit = true;
      else if (clearLOS && pd < def.coneLen) {
        if (Math.abs(normAngle(Math.atan2(pdy, pdx) - g.scanAngle)) <= def.coneHalf) hit = true;
      }
      g.alert = hit;
      if (hit) seen = true;
    }

    if (seen) { run.alert = Math.min(1, run.alert + dt * 1.42); run.dbLevel = Math.max(run.dbLevel, 0.72 + run.alert * 0.28); }
    else { run.alert = Math.max(0, run.alert - dt * 1.05); run.dbLevel = Math.max(0.05, run.dbLevel - dt * 1.4); }

    let caught = false;
    if (run.alert >= 1) {
      run.alert = 0; run.caughtFlash = 0.75; run.caughtCount++;
      p.x = SPAWN.x; p.y = SPAWN.y;
      for (const g of run.guards) { g.lure = null; g.alert = false; }
      caught = true;
    }

    const needKey = run.annex && run.stage === run.totalStages && !run.gotHeadphones;
    const atDoor = !needKey && p.x >= EXIT.x - 18 && Math.abs(p.y - EXIT.y) <= EXIT.h / 2 + 8;
    let stageClear = false, escaped = false;
    if (atDoor) {
      if (run.stage < run.totalStages) {
        advanceStage(run);
        stageClear = true;
      } else {
        escaped = true;
      }
    }
    return { escaped, stageClear, caught, gotGear, seen };
  }

  function drawUnitSprite(ctx, x, y, opts, walkPhase, facing) {
    if (window.CityArt?.person) {
      const ph = walkPhase ? Math.round(Math.sin(walkPhase)) : 0;
      const sp = window.CityArt.person(opts, ph, Math.sin(facing) < -0.65);
      ctx.save(); ctx.translate(Math.round(x), Math.round(y));
      ctx.fillStyle = "rgba(0,0,0,0.48)"; ctx.beginPath(); ctx.ellipse(0, 4, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      if (Math.cos(facing) < 0) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sp, -15, -34, 30, 39);
      ctx.restore();
    } else {
      ctx.fillStyle = opts.coat; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = opts.accent; ctx.lineWidth = 2; ctx.stroke();
    }
  }

  function draw(canvas, run, now) {
    const ctx = canvas.getContext("2d");
    if (!run.bgCache) run.bgCache = buildBg(run.stage, run.annex);
    if (run.bgCache) ctx.drawImage(run.bgCache, 0, 0);
    else { ctx.fillStyle = "#181525"; ctx.fillRect(0, 0, W, H); }

    for (const pr of run.prints) {
      const a = Math.max(0, pr.life / pr.max) * 0.28;
      ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.a);
      ctx.fillStyle = `rgba(145, 233, 237, ${a.toFixed(3)})`;
      ctx.fillRect(-3, -2, 6, 2); ctx.fillRect(-1, 1, 6, 2);
      ctx.restore();
    }

    const exitOpen = !(run.annex && run.stage === run.totalStages && !run.gotHeadphones);
    const doorPulse = 0.7 + Math.sin(now * 4.5) * 0.2;
    const doorGlow = ctx.createRadialGradient(EXIT.x, EXIT.y, 4, EXIT.x, EXIT.y, 68);
    doorGlow.addColorStop(0, exitOpen ? `rgba(212, 238, 145, ${0.28 * doorPulse})` : `rgba(255, 189, 89, ${0.24 * doorPulse})`);
    doorGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = doorGlow; ctx.fillRect(EXIT.x - 70, EXIT.y - 70, 140, 140);

    ctx.fillStyle = "#0e1518"; ctx.fillRect(EXIT.x - 6, EXIT.y - EXIT.h / 2, EXIT.w, EXIT.h);
    ctx.fillStyle = exitOpen ? "#a3c972" : "#ffbd59";
    ctx.globalAlpha = 0.24 * doorPulse; ctx.fillRect(EXIT.x - 2, EXIT.y - EXIT.h / 2 + 4, 22, EXIT.h - 8);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = exitOpen ? "#d4ee91" : "#ffbd59"; ctx.lineWidth = 2.5;
    ctx.strokeRect(EXIT.x - 6, EXIT.y - EXIT.h / 2, EXIT.w, EXIT.h);
    ctx.fillStyle = exitOpen ? "#d4ee91" : "#ffbd59";
    ctx.font = "700 10px 'Fredoka', ui-rounded, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(run.stage < run.totalStages ? `NEXT ${run.stage + 1}/${run.totalStages}` : exitOpen ? "EXIT" : "LOCKED", EXIT.x + 9, EXIT.y - EXIT.h / 2 - 10);

    for (const rp of run.ripples) {
      const a = Math.max(0, rp.life / rp.max);
      ctx.save(); ctx.globalAlpha = a * 0.78; ctx.strokeStyle = rp.color; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    for (const g of run.guards) {
      const pingR = (g.def.pingRadius || 68) * (0.35 + g.ping * 0.65);
      const pingA = (1 - g.ping) * (g.alert ? 0.5 : 0.28);
      ctx.save();
      ctx.fillStyle = g.alert ? "rgba(255, 118, 92, 0.14)" : "rgba(255, 189, 89, 0.06)";
      ctx.beginPath(); ctx.arc(g.x, g.y, g.def.pingRadius || 68, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = g.alert ? `rgba(255,118,92,${pingA})` : `rgba(255,189,89,${pingA})`;
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(g.x, g.y, pingR, 0, Math.PI * 2); ctx.stroke();

      const scan = g.scanAngle ?? g.angle;
      const rays = 36;
      const grad = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, g.def.coneLen);
      if (g.alert) { grad.addColorStop(0, "rgba(255,118,92,0.52)"); grad.addColorStop(1, "rgba(255,118,92,0.03)"); }
      else { grad.addColorStop(0, "rgba(255,214,130,0.42)"); grad.addColorStop(1, "rgba(255,189,89,0.02)"); }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(g.x, g.y);
      for (let i = 0; i <= rays; i++) {
        const a = scan - g.def.coneHalf + (2 * g.def.coneHalf * i) / rays;
        const d = rayCastDist(g.x, g.y, a, g.def.coneLen, run.pillars);
        ctx.lineTo(g.x + Math.cos(a) * d, g.y + Math.sin(a) * d);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }

    for (const p of run.pillars) {
      ctx.fillStyle = "rgba(0,0,0,0.52)"; ctx.fillRect(p.x + 7, p.y + 9, p.w, p.h);
      ctx.fillStyle = "#262038"; ctx.fillRect(p.x, p.y + p.h - 10, p.w, 10);
      ctx.fillStyle = "#352e4d"; ctx.fillRect(p.x, p.y, p.w, p.h - 10);
      ctx.fillStyle = "#483f66";
      for (let sy = p.y + 4; sy < p.y + p.h - 14; sy += 10) {
        for (let sx = p.x + 4; sx < p.x + p.w - 6; sx += 10) {
          ctx.beginPath(); ctx.moveTo(sx, sy + 8); ctx.lineTo(sx + 4, sy); ctx.lineTo(sx + 8, sy + 8); ctx.closePath(); ctx.fill();
        }
      }
      ctx.strokeStyle = "#706594"; ctx.lineWidth = 1.6; ctx.strokeRect(p.x, p.y, p.w, p.h - 10);
    }

    if (!run.gotHeadphones) {
      const hb = Math.sin(now * 4) * 2.5;
      const hx = run.headphones.x, hy = run.headphones.y;
      const pg = ctx.createRadialGradient(hx, hy, 2, hx, hy, 26);
      pg.addColorStop(0, "rgba(255,133,188,0.45)"); pg.addColorStop(1, "rgba(255,133,188,0)");
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(hx, hy, 26, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(hx, hy + hb);
      ctx.strokeStyle = "#ff85bc"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 1, 8, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = "#ff85bc"; ctx.fillRect(-10, -1, 5, 9); ctx.fillRect(5, -1, 5, 9);
      ctx.restore();
      ctx.fillStyle = "#f9f0db"; ctx.font = "700 8px 'Fredoka', ui-rounded, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(run.annex ? "ACCESS CARD" : "HEADPHONES", hx, hy + 20);
    }

    for (const cm of (run.cams || [])) {
      const pan = Math.sin(now * 1.4 + cm.phase) * 0.45;
      ctx.save(); ctx.translate(cm.x, cm.y); ctx.rotate(pan);
      ctx.fillStyle = "#50466c"; ctx.fillRect(-6, -2, 12, 8);
      ctx.fillStyle = "#ff765c"; ctx.beginPath(); ctx.arc(0, 6, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const actors = [
      { kind: "player", y: run.player.y, obj: run.player },
      ...run.guards.map((g) => ({ kind: "guard", y: g.y, obj: g })),
    ].sort((a, b) => a.y - b.y);
    for (const item of actors) {
      if (item.kind === "player") {
        drawUnitSprite(ctx, item.obj.x, item.obj.y, { coat: "#45335c", accent: "#ff85bc", headphones: true }, item.obj.walk, item.obj.facing);
      } else {
        const g = item.obj;
        drawUnitSprite(ctx, g.x, g.y, { coat: g.def.coat, accent: g.alert ? "#ff765c" : g.def.accent }, g.walk, g.angle);
        if (g.alert) {
          ctx.fillStyle = "#ff765c"; ctx.font = "800 13px 'Fredoka', ui-rounded, sans-serif"; ctx.textAlign = "center";
          ctx.fillText("!", g.x, g.y - 36);
        }
      }
    }

    for (const m of run.motes) {
      ctx.fillStyle = `rgba(255, 240, 210, ${m.a})`;
      ctx.fillRect(m.x, m.y, m.s, m.s);
    }

    // Top-right stage badge + acoustic dB oscilloscope
    ctx.fillStyle = "rgba(18, 13, 30, 0.85)";
    ctx.fillRect(W - WALL - 92, 6, 86, 20);
    ctx.strokeStyle = "#5c5178"; ctx.lineWidth = 1; ctx.strokeRect(W - WALL - 92, 6, 86, 20);
    ctx.fillStyle = "#d4ee91"; ctx.font = "700 10px monospace"; ctx.textAlign = "center";
    ctx.fillText(`STAGE ${run.stage}/${run.totalStages}`, W - WALL - 49, 20);

    if (run.caughtFlash > 0) {
      ctx.fillStyle = `rgba(255, 92, 92, ${(run.caughtFlash * 0.42).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (run.stageFlash > 0) {
      ctx.fillStyle = `rgba(212, 238, 145, ${(run.stageFlash * 0.34).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return { create, update, triggerDecoy, advanceStage, draw, W, H };
})();
