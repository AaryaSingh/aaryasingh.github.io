/* Anechoic Chamber — high-fidelity HD-2D stealth breakout minigame.
 * 3D-extruded fiberglass wedge walls, suspended steel-grate acoustic floor,
 * volumetric ray-cast flashlight cones, real CityArt sprites, footprints,
 * floating dust motes, surveillance cameras, decoy sonar waves, and a
 * pressurized sliding east airlock escape.
 */
"use strict";

window.CityChamber = (() => {
  const W = 640, H = 400;
  const WALL = 34;
  const PLAYER_R = 11;
  const EXIT = { x: W - WALL - 12, y: H / 2, w: 30, h: 74 };
  const SPAWN = { x: 74, y: H / 2 };

  // 5 sculpted acoustic foam baffle monoliths providing razor-sharp line-of-sight cover!
  const PILLARS = [
    { x: 146, y: 80, w: 50, h: 98 },
    { x: 146, y: 222, w: 50, h: 98 },
    { x: 296, y: 142, w: 58, h: 116 },
    { x: 448, y: 66, w: 48, h: 102 },
    { x: 448, y: 232, w: 48, h: 102 },
  ];

  const BASE_GUARDS = [
    {
      name: "WARDEN A",
      coat: "#2c2838", accent: "#ffbd59",
      waypoints: [{ x: 248, y: 78 }, { x: 248, y: 324 }],
      speed: 84, coneLen: 175, coneHalf: 0.43, pingRadius: 72, color: "#ffbd59",
    },
    {
      name: "WARDEN B",
      coat: "#2b2c3d", accent: "#ff8c66",
      waypoints: [
        { x: 542, y: 328 }, { x: 400, y: 328 }, { x: 400, y: 74 }, { x: 542, y: 74 },
      ],
      speed: 90, coneLen: 178, coneHalf: 0.44, pingRadius: 74, color: "#ff8c66",
    },
  ];
  const STRIKE_GUARD = {
    name: "INSPECTOR",
    coat: "#1f2230", accent: "#d8dce6",
    waypoints: [{ x: 396, y: 200 }, { x: 252, y: 200 }],
    speed: 98, coneLen: 162, coneHalf: 0.42, pingRadius: 68, color: "#d8dce6",
  };

  const CAMS = [
    { x: 215, y: WALL + 2, phase: 0 },
    { x: 425, y: WALL + 2, phase: 2.1 },
  ];

  // Cached static room background (pit + suspended steel grate + 3D wedge walls + caution striping)
  let bgCache = null;

  function buildBg() {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    // Deep sub-floor acoustic pit
    ctx.fillStyle = "#0b0912";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(84, 72, 108, 0.16)";
    ctx.lineWidth = 1;
    for (let x = WALL; x < W - WALL; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, WALL); ctx.lineTo(x, H - WALL); ctx.stroke();
    }
    for (let y = WALL; y < H - WALL; y += 28) {
      ctx.beginPath(); ctx.moveTo(WALL, y); ctx.lineTo(W - WALL, y); ctx.stroke();
    }

    // Suspended steel wire-mesh grate platform with subtle warm-slate sheen
    for (let y = WALL; y < H - WALL; y += 16) {
      for (let x = WALL; x < W - WALL; x += 16) {
        const alt = ((x + y) / 16) % 2 === 0;
        ctx.fillStyle = alt ? "#1d1a2c" : "#181525";
        ctx.fillRect(x, y, 16, 16);
        ctx.fillStyle = "rgba(255, 240, 210, 0.032)";
        ctx.fillRect(x, y, 15, 1);
        ctx.fillRect(x, y, 1, 15);
        // Micro-grate slots revealing the dark pit underneath
        ctx.fillStyle = "rgba(6, 4, 14, 0.45)";
        ctx.fillRect(x + 3, y + 3, 4, 4);
        ctx.fillRect(x + 9, y + 3, 4, 4);
        ctx.fillRect(x + 3, y + 9, 4, 4);
        ctx.fillRect(x + 9, y + 9, 4, 4);
      }
    }

    // Steel cross-beams with subtle rivets every 96px
    ctx.fillStyle = "#2b263d";
    for (let x = WALL + 64; x < W - WALL; x += 128) {
      ctx.fillRect(x, WALL, 8, H - WALL * 2);
      ctx.fillStyle = "#484060";
      ctx.fillRect(x, WALL, 2, H - WALL * 2);
      ctx.fillStyle = "#2b263d";
      for (let y = WALL + 12; y < H - WALL; y += 32) {
        ctx.fillStyle = "#5c5377";
        ctx.fillRect(x + 4, y, 2, 2);
      }
      ctx.fillStyle = "#2b263d";
    }

    // Soft ambient vignette shading around inner chamber perimeter
    const topSh = ctx.createLinearGradient(0, WALL, 0, WALL + 36);
    topSh.addColorStop(0, "rgba(0,0,0,0.58)"); topSh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topSh; ctx.fillRect(WALL, WALL, W - WALL * 2, 36);
    const botSh = ctx.createLinearGradient(0, H - WALL, 0, H - WALL - 28);
    botSh.addColorStop(0, "rgba(0,0,0,0.52)"); botSh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = botSh; ctx.fillRect(WALL, H - WALL - 28, W - WALL * 2, 28);

    // Subtle acoustic floor stripes inside cell bay & airlock threshold
    const drawHazard = (rx, ry, rw, rh) => {
      ctx.save();
      ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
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

    // Outer structural bulkhead steel shell
    ctx.fillStyle = "#171422";
    ctx.fillRect(0, 0, W, WALL);
    ctx.fillRect(0, H - WALL, W, WALL);
    ctx.fillRect(0, 0, WALL, H);
    ctx.fillRect(W - WALL, 0, WALL, H);

    // 3D-shaded fiberglass anechoic wedge rows around all 4 edges!
    const drawWedgeH = (x, yBase, dir) => {
      // Dark underside + crisp beveled highlight facet
      ctx.fillStyle = dir > 0 ? "#282236" : "#1f1b2c";
      ctx.beginPath();
      ctx.moveTo(x, yBase); ctx.lineTo(x + 9, yBase + dir * 18); ctx.lineTo(x + 9, yBase); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dir > 0 ? "#483f61" : "#38304d";
      ctx.beginPath();
      ctx.moveTo(x + 18, yBase); ctx.lineTo(x + 9, yBase + dir * 18); ctx.lineTo(x + 9, yBase); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#625782";
      ctx.fillRect(x + 8, yBase + dir * 16, 2, 2);
    };
    const drawWedgeV = (xBase, y, dir) => {
      ctx.fillStyle = dir > 0 ? "#282236" : "#1f1b2c";
      ctx.beginPath();
      ctx.moveTo(xBase, y); ctx.lineTo(xBase + dir * 16, y + 9); ctx.lineTo(xBase, y + 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dir > 0 ? "#483f61" : "#38304d";
      ctx.beginPath();
      ctx.moveTo(xBase, y + 18); ctx.lineTo(xBase + dir * 16, y + 9); ctx.lineTo(xBase, y + 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#625782";
      ctx.fillRect(xBase + dir * 14, y + 8, 2, 2);
    };
    for (let x = WALL - 8; x < W - WALL + 4; x += 18) {
      drawWedgeH(x, WALL - 12, 1);
      drawWedgeH(x, H - WALL + 12, -1);
    }
    for (let y = WALL - 6; y < H - WALL + 2; y += 18) {
      drawWedgeV(WALL - 10, y, 1);
      if (Math.abs(y + 9 - EXIT.y) > EXIT.h / 2 + 4) {
        drawWedgeV(W - WALL + 10, y, -1);
      }
    }

    // Crisp outer steel trim frame + corner bolts
    ctx.strokeStyle = "#5c5178"; ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 4, H - 4);
    for (const [bx, by] of [[10, 10], [W - 10, 10], [10, H - 10], [W - 10, H - 10]]) {
      ctx.fillStyle = "#7a6e99";
      ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#171422"; ctx.fillRect(bx - 1, by - 1, 2, 2);
    }

    // Cell label stenciled on west floor
    ctx.font = "700 10px 'Fredoka', ui-rounded, sans-serif";
    ctx.fillStyle = "rgba(255, 189, 89, 0.36)";
    ctx.textAlign = "center";
    ctx.fillText("HOLDING", 64, SPAWN.y - 26);
    ctx.fillText("BAY 01", 64, SPAWN.y + 32);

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
    const checks = [
      [-dx, x1 - r.x], [dx, r.x + r.w - x1],
      [-dy, y1 - r.y], [dy, r.y + r.h - y1],
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-8) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 <= t1;
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    for (const p of PILLARS) {
      if (segIntersectsRect(x1, y1, x2, y2, p)) return false;
    }
    return true;
  }

  function rayCastDist(ox, oy, ang, maxLen) {
    const steps = 28;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let i = 1; i <= steps; i++) {
      const dist = (maxLen * i) / steps;
      const px = ox + dx * dist, py = oy + dy * dist;
      if (px <= WALL || px >= W - WALL || py <= WALL || py >= H - WALL) return dist;
      for (const p of PILLARS) {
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
    if (d > 0.001) {
      ent.x += (dx / d) * (rad - d);
      ent.y += (dy / d) * (rad - d);
    } else {
      ent.x = r.x - rad;
    }
  }

  function create(hardMode = false, annex = false) {
    const defs = hardMode ? [...BASE_GUARDS, STRIKE_GUARD] : BASE_GUARDS;
    return {
      annex,
      player: { x: SPAWN.x, y: SPAWN.y, facing: 0, walk: 0, dashCd: 0, dashTime: 0, stepTimer: 0 },
      guards: defs.map((def, i) => ({
        def,
        idx: i % def.waypoints.length,
        x: def.waypoints[i % def.waypoints.length].x,
        y: def.waypoints[i % def.waypoints.length].y,
        angle: i % 2 === 0 ? Math.PI / 2 : Math.PI,
        scanAngle: i % 2 === 0 ? Math.PI / 2 : Math.PI,
        lure: null,
        alert: false,
        sweep: i * 1.9,
        walk: i * 1.2,
        ping: (i * 0.43) % 1,
      })),
      decoyCd: 0,
      ripples: [],
      prints: [],
      motes: Array.from({ length: 24 }, (_, i) => ({
        x: WALL + ((i * 73) % (W - WALL * 2)),
        y: WALL + ((i * 51) % (H - WALL * 2)),
        vx: 4 + (i % 5) * 1.5,
        vy: -2 + (i % 3) * 2,
        s: 1 + (i % 2),
        a: 0.16 + (i % 4) * 0.08,
      })),
      alert: 0,
      dbLevel: 0.05,
      caughtFlash: 0,
      gotHeadphones: false,
      headphones: { x: 325, y: 74 },
      escapes: 0,
      caughtCount: 0,
      elapsed: 0,
    };
  }

  function knockDecoy(run) {
    if (!run || run.decoyCd > 0) return false;
    run.decoyCd = 2.0;
    run.dbLevel = 1;
    const { x, y } = run.player;
    run.ripples.push({ x, y, r: 10, maxR: 265, life: 0.85, max: 0.85, c: "#91e9ed" });
    run.ripples.push({ x, y, r: 4, maxR: 185, life: 0.6, max: 0.6, c: "#d4ee91" });
    let lured = false;
    for (const g of run.guards) {
      if (Math.hypot(g.x - x, g.y - y) <= 285) {
        g.lure = { x, y, timer: 3.3 };
        lured = true;
      }
    }
    return lured;
  }

  function update(run, dt, input) {
    run.elapsed += dt;
    if (run.decoyCd > 0) run.decoyCd = Math.max(0, run.decoyCd - dt);
    if (run.caughtFlash > 0) run.caughtFlash = Math.max(0, run.caughtFlash - dt);

    const p = run.player;
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.dashTime > 0) p.dashTime = Math.max(0, p.dashTime - dt);
    if (input.dash && p.dashCd <= 0) {
      p.dashTime = 0.22;
      p.dashCd = 0.85;
      run.dbLevel = Math.max(run.dbLevel, 0.55);
    }

    const mag = Math.hypot(input.x, input.y);
    if (mag > 0.05) {
      const spd = p.dashTime > 0 ? 275 : 158;
      p.x += (input.x / Math.max(1, mag)) * spd * dt;
      p.y += (input.y / Math.max(1, mag)) * spd * dt;
      p.facing = Math.atan2(input.y, input.x);
      p.walk += dt * (p.dashTime > 0 ? 18 : 10);
      p.stepTimer = (p.stepTimer || 0) - dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = p.dashTime > 0 ? 0.08 : 0.16;
        if (run.prints.length > 26) run.prints.shift();
        run.prints.push({ x: p.x, y: p.y + 4, life: 1.8, max: 1.8 });
      }
      run.dbLevel = Math.max(run.dbLevel, p.dashTime > 0 ? 0.42 : 0.2);
    } else {
      p.walk = 0;
    }

    p.x = Math.max(WALL + PLAYER_R, Math.min(W - WALL - PLAYER_R, p.x));
    p.y = Math.max(WALL + PLAYER_R, Math.min(H - WALL - PLAYER_R, p.y));
    for (const pil of PILLARS) resolveRect(p, pil, PLAYER_R);

    for (let i = run.prints.length - 1; i >= 0; i--) {
      run.prints[i].life -= dt;
      if (run.prints[i].life <= 0) run.prints.splice(i, 1);
    }
    for (const m of run.motes) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x > W - WALL) m.x = WALL + 2;
      if (m.y < WALL) m.y = H - WALL - 2;
      if (m.y > H - WALL) m.y = WALL + 2;
    }

    let gotGear = false;
    if (!run.gotHeadphones && Math.hypot(p.x - run.headphones.x, p.y - run.headphones.y) < 26) {
      run.gotHeadphones = true;
      gotGear = true;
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
      if (g.lure && (g.lure.timer -= dt) > 0) {
        tx = g.lure.x; ty = g.lure.y; spd = def.speed * 0.94;
      } else {
        g.lure = null;
        const wp = def.waypoints[g.idx];
        tx = wp.x; ty = wp.y;
        if (Math.hypot(tx - g.x, ty - g.y) < 10) {
          g.idx = (g.idx + 1) % def.waypoints.length;
        }
      }
      const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
      if (d > 4) {
        const step = Math.min(d, spd * dt);
        g.x += (dx / d) * step;
        g.y += (dy / d) * step;
        g.walk = (g.walk || 0) + dt * 7.5;
        const desired = Math.atan2(dy, dx);
        g.angle += normAngle(desired - g.angle) * Math.min(1, dt * 5.0);
      }
      g.sweep += dt * 1.65;
      g.scanAngle = g.angle + Math.sin(g.sweep) * 0.3;
      g.ping = (g.ping + dt * 0.58) % 1;

      const pdx = p.x - g.x, pdy = p.y - g.y, pd = Math.hypot(pdx, pdy);
      let hit = false;
      const clearLOS = hasLineOfSight(g.x, g.y, p.x, p.y);
      if (clearLOS && pd <= (def.pingRadius || 68)) hit = true;
      else if (clearLOS && pd < def.coneLen) {
        const ang = Math.atan2(pdy, pdx);
        if (Math.abs(normAngle(ang - g.scanAngle)) <= def.coneHalf) hit = true;
      }
      g.alert = hit;
      if (hit) seen = true;
    }

    if (seen) {
      run.alert = Math.min(1, run.alert + dt * 1.42);
      run.dbLevel = Math.max(run.dbLevel, 0.72 + run.alert * 0.28);
    } else {
      run.alert = Math.max(0, run.alert - dt * 1.05);
      run.dbLevel = Math.max(0.05, run.dbLevel - dt * 1.4);
    }

    let caught = false;
    if (run.alert >= 1) {
      run.alert = 0;
      run.caughtFlash = 0.75;
      run.caughtCount++;
      p.x = SPAWN.x; p.y = SPAWN.y;
      for (const g of run.guards) { g.lure = null; g.alert = false; }
      caught = true;
    }

    const escaped = (!run.annex || run.gotHeadphones) && p.x >= EXIT.x - 18 && Math.abs(p.y - EXIT.y) <= EXIT.h / 2 + 8;
    return { escaped, caught, gotGear, seen };
  }

  function drawUnitSprite(ctx, x, y, opts, walkPhase, facing) {
    if (window.CityArt?.person) {
      const ph = walkPhase ? Math.round(Math.sin(walkPhase)) : 0;
      const sp = window.CityArt.person(opts, ph, Math.sin(facing) < -0.65);
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.beginPath(); ctx.ellipse(0, 4, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      if (Math.cos(facing) < 0) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sp, -15, -34, 30, 39);
      ctx.restore();
    } else {
      ctx.fillStyle = opts.coat;
      ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = opts.accent; ctx.lineWidth = 2; ctx.stroke();
    }
  }

  function draw(canvas, run, now) {
    const ctx = canvas.getContext("2d");
    if (!bgCache) bgCache = buildBg();
    if (bgCache) ctx.drawImage(bgCache, 0, 0);
    else { ctx.fillStyle = "#171422"; ctx.fillRect(0, 0, W, H); }

    // Subtle overhead sodium pools illuminating the central chamber
    for (const [lx, ly, lr, col] of [[240, 200, 120, "rgba(145,233,237,0.06)"], [410, 200, 125, "rgba(255,189,89,0.055)"]]) {
      const gr = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gr; ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
    }

    // Soft fading player footprints on steel grate
    for (const fp of run.prints) {
      ctx.globalAlpha = (fp.life / fp.max) * 0.3;
      ctx.fillStyle = "#ff85bc";
      ctx.beginPath(); ctx.arc(fp.x, fp.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Glowing pressurized East Airlock with sliding-door slats & beacon light
    const exitPulse = 0.65 + Math.sin(now * 4.5) * 0.25;
    const eg = ctx.createRadialGradient(W - WALL, EXIT.y, 6, W - WALL - 10, EXIT.y, 82);
    eg.addColorStop(0, `rgba(212, 238, 145, ${0.34 + exitPulse * 0.14})`);
    eg.addColorStop(1, "rgba(212, 238, 145, 0)");
    ctx.fillStyle = eg; ctx.fillRect(W - WALL - 92, EXIT.y - 82, 92, 164);
    ctx.fillStyle = "#19261d";
    ctx.fillRect(W - WALL - 4, EXIT.y - EXIT.h / 2, 24, EXIT.h);
    ctx.fillStyle = "#d4ee91";
    ctx.fillRect(W - WALL - 4, EXIT.y - EXIT.h / 2, 4, EXIT.h);
    ctx.fillStyle = "rgba(212,238,145,0.65)";
    for (let sy = EXIT.y - EXIT.h / 2 + 6; sy < EXIT.y + EXIT.h / 2; sy += 12) {
      ctx.fillRect(W - WALL + 2, sy, 14, 2);
    }
    // Airlock exit indicator chevron
    const chevX = Math.sin(now * 6) * 3;
    ctx.font = "700 11px 'Fredoka', ui-rounded, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "#d4ee91";
    ctx.fillText("EXIT →", EXIT.x - 16 + chevX, EXIT.y + 4);

    // Decoy knock expanding sonar rings
    for (const rp of run.ripples) {
      ctx.globalAlpha = Math.max(0, rp.life / rp.max) * 0.85;
      ctx.strokeStyle = rp.c || "#91e9ed";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 360° guard proximity ping rings + razor-sharp volumetric ray-cast flashlight cones!
    for (const g of run.guards) {
      const pr = g.def.pingRadius || 68;
      // Expanding 360° ping wave
      const waveR = 14 + g.ping * (pr - 14);
      ctx.strokeStyle = g.alert
        ? `rgba(255, 92, 76, ${0.55 * (1 - g.ping)})`
        : `rgba(255, 189, 89, ${0.32 * (1 - g.ping)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(g.x, g.y, waveR, 0, Math.PI * 2); ctx.stroke();

      // Volumetric ray-cast cone clipped cleanly against every acoustic monolith
      const sa = g.scanAngle ?? g.angle;
      const a0 = sa - g.def.coneHalf;
      const a1 = sa + g.def.coneHalf;
      const segs = 40;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      for (let i = 0; i <= segs; i++) {
        const ang = a0 + ((a1 - a0) * i) / segs;
        const dist = rayCastDist(g.x, g.y, ang, g.def.coneLen);
        ctx.lineTo(g.x + Math.cos(ang) * dist, g.y + Math.sin(ang) * dist);
      }
      ctx.closePath();
      const fg = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, g.def.coneLen);
      if (g.alert) {
        fg.addColorStop(0, "rgba(255, 110, 90, 0.56)");
        fg.addColorStop(1, "rgba(255, 92, 76, 0.08)");
      } else if (g.lure) {
        fg.addColorStop(0, "rgba(145, 233, 237, 0.42)");
        fg.addColorStop(1, "rgba(145, 233, 237, 0.05)");
      } else {
        fg.addColorStop(0, "rgba(255, 210, 112, 0.4)");
        fg.addColorStop(1, "rgba(255, 189, 89, 0.04)");
      }
      ctx.fillStyle = fg;
      ctx.fill();
    }

    // 3D-extruded acoustic foam monolith pillars (cast shadow + front ribbed face + beveled cap)
    for (const pil of PILLARS) {
      ctx.fillStyle = "rgba(0,0,0,0.52)";
      ctx.fillRect(pil.x + 6, pil.y + 8, pil.w, pil.h);
      // Front acoustic wall body
      ctx.fillStyle = "#262038";
      ctx.fillRect(pil.x, pil.y, pil.w, pil.h);
      // Top illuminated bevel cap
      ctx.fillStyle = "#3a3254";
      ctx.fillRect(pil.x, pil.y, pil.w, 16);
      ctx.fillStyle = "#524773";
      ctx.fillRect(pil.x + 2, pil.y + 2, pil.w - 4, 4);
      // Ribbed fiberglass baffles on front face
      for (let ry = pil.y + 22; ry < pil.y + pil.h - 6; ry += 12) {
        ctx.fillStyle = "#191426";
        ctx.fillRect(pil.x + 5, ry, pil.w - 10, 5);
        ctx.fillStyle = "#453b61";
        ctx.fillRect(pil.x + 5, ry + 5, pil.w - 10, 2);
      }
      ctx.strokeStyle = "#625587"; ctx.lineWidth = 1.5;
      ctx.strokeRect(pil.x, pil.y, pil.w, pil.h);
    }

    // Wall-mounted Bureau security cameras sweeping subtle red LEDs
    for (const cam of CAMS) {
      const look = Math.sin(now * 1.4 + cam.phase);
      ctx.fillStyle = "#262236"; ctx.fillRect(cam.x - 8, cam.y - 10, 16, 10);
      ctx.fillStyle = "#5c5377"; ctx.fillRect(cam.x - 4 + look * 4, cam.y - 2, 8, 6);
      ctx.fillStyle = Math.sin(now * 7 + cam.phase) > 0 ? "#ff5d73" : "#612530";
      ctx.beginPath(); ctx.arc(cam.x + look * 4, cam.y + 2, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // Bonus confiscated Headphones in the north alcove (with soft pedestal glow)
    if (!run.gotHeadphones) {
      const hb = Math.sin(now * 4) * 2.5;
      const hx = run.headphones.x, hy = run.headphones.y;
      const pg = ctx.createRadialGradient(hx, hy, 2, hx, hy, 26);
      pg.addColorStop(0, "rgba(255, 133, 188, 0.32)"); pg.addColorStop(1, "rgba(255, 133, 188, 0)");
      ctx.fillStyle = pg; ctx.fillRect(hx - 26, hy - 26, 52, 52);
      if (run.annex) {
        ctx.fillStyle = "#fff2bb"; ctx.fillRect(hx - 12, hy + hb - 6, 24, 15);
        ctx.fillStyle = "#6f5577"; ctx.fillRect(hx - 9, hy + hb - 3, 7, 7);
        ctx.fillRect(hx + 1, hy + hb + 1, 7, 2);
      } else {
        ctx.strokeStyle = "#ff85bc"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(hx, hy + hb, 8, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = "#ff85bc";
        ctx.fillRect(hx - 10, hy + hb - 2, 5, 8);
        ctx.fillRect(hx + 5, hy + hb - 2, 5, 8);
      }
      ctx.font = "700 9px 'Fredoka', ui-rounded, sans-serif";
      ctx.textAlign = "center"; ctx.fillStyle = "#ffb8d7";
      ctx.fillText(run.annex ? "ACCESS CARD" : "PHONES", hx, hy - 14 + hb);
    }

    // Depth-sorted real CityArt pixel-art sprites for Player + Bureau Guards!
    const actors = [
      ...run.guards.map((g) => ({
        y: g.y,
        draw: () => {
          drawUnitSprite(ctx, g.x, g.y, {
            coat: g.def.coat, accent: g.alert ? "#ff765c" : g.def.accent, hair: "#1a1826",
            skin: "#dfd0c8", skinShade: "#bdaaa2", blush: "#c89a9e", headphones: false,
          }, g.walk, g.scanAngle ?? g.angle);
          if (g.alert || g.lure) {
            ctx.fillStyle = "#17142a";
            ctx.beginPath(); ctx.arc(g.x, g.y - 42, 8.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = g.alert ? "#ff765c" : "#91e9ed"; ctx.lineWidth = 1.8; ctx.stroke();
            ctx.font = "700 11px 'Fredoka', ui-rounded, sans-serif";
            ctx.textAlign = "center"; ctx.fillStyle = g.alert ? "#ff765c" : "#91e9ed";
            ctx.fillText(g.alert ? "!" : "?", g.x, g.y - 38);
          }
        },
      })),
      {
        y: run.player.y,
        draw: () => drawUnitSprite(ctx, run.player.x, run.player.y, {
          coat: "#f9f0db", accent: "#ff85bc", hair: "#1a142d", headphones: true,
        }, run.player.walk, run.player.facing),
      },
    ];
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();

    // Floating illuminated dust motes drifting across the chamber
    for (const m of run.motes) {
      ctx.fillStyle = `rgba(255, 244, 214, ${m.a})`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), m.s, m.s);
    }

    // Diegetic bottom-left live decibel oscilloscope trace!
    const oscX = WALL + 8, oscY = H - WALL + 14;
    ctx.fillStyle = "rgba(18, 14, 28, 0.85)";
    ctx.fillRect(oscX, oscY - 10, 126, 20);
    ctx.strokeStyle = run.alert > 0.15 ? "#ff765c" : run.dbLevel > 0.35 ? "#91e9ed" : "#5a4d75";
    ctx.lineWidth = 1; ctx.strokeRect(oscX, oscY - 10, 126, 20);
    ctx.beginPath();
    for (let i = 0; i <= 54; i++) {
      const px = oscX + 4 + i * 2.15;
      const amp = Math.sin(now * 26 + i * 0.72) * Math.sin(i / 54 * Math.PI) * run.dbLevel * 8;
      if (i === 0) ctx.moveTo(px, oscY + amp); else ctx.lineTo(px, oscY + amp);
    }
    ctx.strokeStyle = run.alert > 0.15 ? "#ff765c" : run.dbLevel > 0.35 ? "#91e9ed" : "#d4ee91";
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.font = "700 10px 'Fredoka', ui-rounded, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#c3b8d1";
    ctx.fillText(run.alert > 0.15 ? "ALERT" : `${Math.round(12 + run.dbLevel * 76)} dB`, oscX + 134, oscY + 4);

    // Subtle scan/caught red flash vignette
    if (run.caughtFlash > 0) {
      ctx.fillStyle = `rgba(255, 86, 70, ${run.caughtFlash * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return { W, H, create, knockDecoy, update, draw };
})();
