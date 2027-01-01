/* Anechoic Chamber — top-down stealth breakout minigame after Bureau arrest.
 * Soundproof foam wedges, pillar line-of-sight occlusion, decoy knocks (E/H),
 * and an east airlock escape back to Pirate Radio City.
 */
"use strict";

window.CityChamber = (() => {
  const W = 640, H = 400;
  const WALL = 28;
  const PLAYER_R = 11;
  const EXIT = { x: W - WALL - 16, y: H / 2, w: 30, h: 68 };
  const SPAWN = { x: 66, y: H / 2 };

  // Acoustic foam baffle pillars providing true line-of-sight cover!
  const PILLARS = [
    { x: 150, y: 84, w: 46, h: 96 },
    { x: 150, y: 222, w: 46, h: 96 },
    { x: 300, y: 146, w: 56, h: 108 },
    { x: 446, y: 66, w: 46, h: 102 },
    { x: 446, y: 232, w: 46, h: 102 },
  ];

  const BASE_GUARDS = [
    {
      name: "WARDEN A",
      waypoints: [
        { x: 248, y: 80 }, { x: 248, y: 320 },
      ],
      speed: 82, coneLen: 162, coneHalf: 0.42, color: "#ffbd59",
    },
    {
      name: "WARDEN B",
      waypoints: [
        { x: 540, y: 324 }, { x: 400, y: 324 }, { x: 400, y: 76 }, { x: 540, y: 76 },
      ],
      speed: 86, coneLen: 166, coneHalf: 0.42, color: "#ff8c66",
    },
  ];
  const STRIKE_GUARD = {
    name: "INSPECTOR",
    waypoints: [
      { x: 396, y: 200 }, { x: 252, y: 200 },
    ],
    speed: 96, coneLen: 150, coneHalf: 0.4, color: "#d8dce6",
  };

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
    const steps = 16;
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

  function create(hardMode = false) {
    const defs = hardMode ? [...BASE_GUARDS, STRIKE_GUARD] : BASE_GUARDS;
    return {
      player: { x: SPAWN.x, y: SPAWN.y, facing: 0, walk: 0, dashCd: 0, dashTime: 0 },
      guards: defs.map((def, i) => ({
        def,
        idx: i % def.waypoints.length,
        x: def.waypoints[i % def.waypoints.length].x,
        y: def.waypoints[i % def.waypoints.length].y,
        angle: i % 2 === 0 ? Math.PI / 2 : Math.PI,
        lure: null,
        alert: false,
        sweep: i * 1.9,
      })),
      decoyCd: 0,
      ripples: [],
      alert: 0,
      caughtFlash: 0,
      gotHeadphones: false,
      headphones: { x: 328, y: 74 },
      escapes: 0,
      caughtCount: 0,
      elapsed: 0,
    };
  }

  function knockDecoy(run) {
    if (!run || run.decoyCd > 0) return false;
    run.decoyCd = 2.0;
    const { x, y } = run.player;
    run.ripples.push({ x, y, r: 10, maxR: 250, life: 0.75, max: 0.75 });
    let lured = false;
    for (const g of run.guards) {
      if (Math.hypot(g.x - x, g.y - y) <= 270) {
        g.lure = { x, y, timer: 3.1 };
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
      p.dashCd = 0.9;
    }

    const mag = Math.hypot(input.x, input.y);
    if (mag > 0.05) {
      const spd = p.dashTime > 0 ? 275 : 155;
      p.x += (input.x / Math.max(1, mag)) * spd * dt;
      p.y += (input.y / Math.max(1, mag)) * spd * dt;
      p.facing = Math.atan2(input.y, input.x);
      p.walk += dt * (p.dashTime > 0 ? 18 : 10);
    }

    p.x = Math.max(WALL + PLAYER_R, Math.min(W - WALL - PLAYER_R, p.x));
    p.y = Math.max(WALL + PLAYER_R, Math.min(H - WALL - PLAYER_R, p.y));
    for (const pil of PILLARS) resolveRect(p, pil, PLAYER_R);

    let gotGear = false;
    if (!run.gotHeadphones && Math.hypot(p.x - run.headphones.x, p.y - run.headphones.y) < 24) {
      run.gotHeadphones = true;
      gotGear = true;
    }

    for (let i = run.ripples.length - 1; i >= 0; i--) {
      const rp = run.ripples[i];
      rp.life -= dt;
      rp.r += ((rp.maxR - rp.r) * Math.min(1, dt * 4.5));
      if (rp.life <= 0) run.ripples.splice(i, 1);
    }

    let seen = false;
    for (const g of run.guards) {
      const def = g.def;
      let tx, ty, spd = def.speed;
      if (g.lure && (g.lure.timer -= dt) > 0) {
        tx = g.lure.x; ty = g.lure.y; spd = def.speed * 0.92;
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
        const desired = Math.atan2(dy, dx);
        g.angle += normAngle(desired - g.angle) * Math.min(1, dt * 5.0);
      }
      g.sweep += dt * 1.65;
      g.scanAngle = g.angle + Math.sin(g.sweep) * 0.28;

      const pdx = p.x - g.x, pdy = p.y - g.y, pd = Math.hypot(pdx, pdy);
      let hit = false;
      if (pd < def.coneLen) {
        const ang = Math.atan2(pdy, pdx);
        if (Math.abs(normAngle(ang - g.scanAngle)) <= def.coneHalf && hasLineOfSight(g.x, g.y, p.x, p.y)) {
          hit = true;
        }
      }
      g.alert = hit;
      if (hit) seen = true;
    }

    if (seen) run.alert = Math.min(1, run.alert + dt * 1.45);
    else run.alert = Math.max(0, run.alert - dt * 1.1);

    let caught = false;
    if (run.alert >= 1) {
      run.alert = 0;
      run.caughtFlash = 0.7;
      run.caughtCount++;
      p.x = SPAWN.x; p.y = SPAWN.y;
      for (const g of run.guards) { g.lure = null; g.alert = false; }
      caught = true;
    }

    const escaped = p.x >= EXIT.x - 16 && Math.abs(p.y - EXIT.y) <= EXIT.h / 2 + 8;
    return { escaped, caught, gotGear, seen };
  }

  function draw(canvas, run, now) {
    const ctx = canvas.getContext("2d");
    // Soundproof dark-plum acoustic floor grid
    ctx.fillStyle = "#171422";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1e1a2c";
    for (let y = WALL; y < H - WALL; y += 24) {
      for (let x = WALL; x < W - WALL; x += 24) {
        if (((x + y) / 24) % 2 === 0) ctx.fillRect(x, y, 24, 24);
      }
    }

    // Perimeter anechoic foam wedges
    ctx.fillStyle = "#2b2538";
    ctx.fillRect(0, 0, W, WALL);
    ctx.fillRect(0, H - WALL, W, WALL);
    ctx.fillRect(0, 0, WALL, H);
    ctx.fillRect(W - WALL, 0, WALL, H);
    ctx.fillStyle = "#3c344f";
    for (let x = 0; x < W; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, WALL - 8); ctx.lineTo(x + 8, WALL + 4); ctx.lineTo(x + 16, WALL - 8); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, H - WALL + 8); ctx.lineTo(x + 8, H - WALL - 4); ctx.lineTo(x + 16, H - WALL + 8); ctx.fill();
    }
    for (let y = WALL; y < H - WALL; y += 16) {
      ctx.beginPath(); ctx.moveTo(WALL - 8, y); ctx.lineTo(WALL + 4, y + 8); ctx.lineTo(WALL - 8, y + 16); ctx.fill();
      if (Math.abs(y - EXIT.y) > EXIT.h / 2) {
        ctx.beginPath(); ctx.moveTo(W - WALL + 8, y); ctx.lineTo(W - WALL - 4, y + 8); ctx.lineTo(W - WALL + 8, y + 16); ctx.fill();
      }
    }

    // Glowing East Exit Airlock
    const exitPulse = 0.65 + Math.sin(now * 4) * 0.25;
    ctx.fillStyle = `rgba(212, 238, 145, ${0.18 + exitPulse * 0.14})`;
    ctx.fillRect(EXIT.x - 18, EXIT.y - EXIT.h / 2, 46, EXIT.h);
    ctx.fillStyle = "#d4ee91";
    ctx.fillRect(W - WALL - 2, EXIT.y - EXIT.h / 2, 10, EXIT.h);
    ctx.font = "700 10px 'Fredoka', ui-rounded, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "#d4ee91";
    ctx.fillText("EXIT →", EXIT.x - 24, EXIT.y + 4);

    // Subtle cell start mat
    ctx.strokeStyle = "rgba(255, 189, 89, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(42, SPAWN.y - 34, 48, 68);

    // Decoy knock sound ripples
    for (const rp of run.ripples) {
      ctx.globalAlpha = Math.max(0, rp.life / rp.max) * 0.72;
      ctx.strokeStyle = "#91e9ed";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Guard vision cones (ray-cast clipped cleanly against foam pillars!)
    for (const g of run.guards) {
      const a0 = g.scanAngle - g.def.coneHalf;
      const a1 = g.scanAngle + g.def.coneHalf;
      const segs = 22;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      for (let i = 0; i <= segs; i++) {
        const ang = a0 + ((a1 - a0) * i) / segs;
        const dist = rayCastDist(g.x, g.y, ang, g.def.coneLen);
        ctx.lineTo(g.x + Math.cos(ang) * dist, g.y + Math.sin(ang) * dist);
      }
      ctx.closePath();
      ctx.fillStyle = g.alert
        ? "rgba(255, 102, 84, 0.38)"
        : g.lure
          ? "rgba(145, 233, 237, 0.22)"
          : "rgba(255, 189, 89, 0.22)";
      ctx.fill();
      ctx.strokeStyle = g.alert ? "#ff765c" : "rgba(255, 189, 89, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Acoustic foam baffle pillars (draw over cones so shadow cuts feel crisp!)
    for (const pil of PILLARS) {
      ctx.fillStyle = "#0e0b16";
      ctx.fillRect(pil.x + 4, pil.y + 6, pil.w, pil.h);
      ctx.fillStyle = "#2d2740";
      ctx.fillRect(pil.x, pil.y, pil.w, pil.h);
      ctx.strokeStyle = "#5a4d75";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pil.x, pil.y, pil.w, pil.h);
      ctx.fillStyle = "#3f3657";
      for (let ry = pil.y + 10; ry < pil.y + pil.h - 6; ry += 12) {
        ctx.fillRect(pil.x + 6, ry, pil.w - 12, 4);
      }
    }

    // Bonus confiscated Headphones pickup in north alcove
    if (!run.gotHeadphones) {
      const hb = Math.sin(now * 4) * 2.5;
      ctx.fillStyle = "#ff85bc";
      ctx.beginPath(); ctx.arc(run.headphones.x, run.headphones.y + hb, 8, Math.PI, 0); ctx.strokeStyle = "#ff85bc"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillRect(run.headphones.x - 10, run.headphones.y + hb - 2, 5, 8);
      ctx.fillRect(run.headphones.x + 5, run.headphones.y + hb - 2, 5, 8);
      ctx.font = "700 9px 'Fredoka', ui-rounded, sans-serif";
      ctx.textAlign = "center"; ctx.fillStyle = "#ffb8d7";
      ctx.fillText("PHONES", run.headphones.x, run.headphones.y - 13 + hb);
    }

    // Patrolling Bureau guards
    for (const g of run.guards) {
      ctx.fillStyle = "#0b0816";
      ctx.beginPath(); ctx.ellipse(g.x, g.y + 9, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#262534";
      ctx.beginPath(); ctx.arc(g.x, g.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = g.alert ? "#ff765c" : g.def.color;
      ctx.lineWidth = 2.2; ctx.stroke();
      // Visor facing direction
      ctx.fillStyle = g.alert ? "#ff765c" : g.def.color;
      ctx.fillRect(g.x + Math.cos(g.scanAngle) * 5 - 3, g.y + Math.sin(g.scanAngle) * 5 - 2, 6, 4);
      if (g.alert || g.lure) {
        ctx.font = "700 12px 'Fredoka', ui-rounded, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = g.alert ? "#ff765c" : "#91e9ed";
        ctx.fillText(g.alert ? "!" : "?", g.x, g.y - 16);
      }
    }

    // Player (cream jacket + pink headphones!)
    const p = run.player;
    const bob = Math.sin(p.walk) * 1.5;
    ctx.fillStyle = "#0b0816";
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f9f0db";
    ctx.beginPath(); ctx.arc(p.x, p.y + bob, PLAYER_R - 1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ff85bc"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#1a142d";
    ctx.beginPath(); ctx.arc(p.x + Math.cos(p.facing) * 3.5, p.y + bob + Math.sin(p.facing) * 3.5, 2.8, 0, Math.PI * 2); ctx.fill();

    // Detection flash vignette
    if (run.caughtFlash > 0) {
      ctx.fillStyle = `rgba(255, 92, 76, ${run.caughtFlash * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return { W, H, create, knockDecoy, update, draw };
})();
