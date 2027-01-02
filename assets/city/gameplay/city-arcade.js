/* Sky Arcade's Tape Runner cabinet — elevated synthwave CRT pixel art edition. */
"use strict";

window.createCityArcade = function createCityArcade({ getBest, saveBest, playFx, onTrace, onClose }) {
  const dialog = document.getElementById("arcade-dialog");
  const canvas = document.getElementById("arcade-screen");
  const ctx = canvas.getContext("2d");
  const status = document.getElementById("arcade-status");
  const score = document.getElementById("arcade-score");
  const best = document.getElementById("arcade-best");
  const start = document.getElementById("arcade-start");
  const pads = dialog.querySelectorAll("[data-arcade-direction]");
  const WIDTH = canvas.width, HEIGHT = canvas.height;
  const FINISH = 36;
  const SHIP_Y = HEIGHT - 49;
  const laneX = [WIDTH / 2 - 88, WIDTH / 2, WIDTH / 2 + 88];
  const patterns = [
    [1, 0], [0, 2], [2, 1], [1, 2], [2, 0], [0, 1],
    [1, 0, 2], [2, 0, 1], [0, 2, 1], [1, 2, 0],
  ];
  const TRACE_TIME = 22;
  const TRACE_GOAL = 3;
  const STARS = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 97 + 23) % (WIDTH - 48)) + 24,
    y: (i * 53) % HEIGHT,
    s: i % 5 === 0 ? 2 : 1,
    spd: 28 + (i % 4) * 22,
    c: i % 7 === 0 ? "#91e9ed" : i % 5 === 0 ? "#ff9ec4" : "#d8d4f0",
  }));

  let run = null, frame = 0, lastTime = 0, traceMode = false, idleT = 0;

  function open(trace = false) {
    run = null;
    traceMode = trace;
    document.getElementById("arcade-title").textContent = traceMode ? "Tape Runner · Signal Trace" : "Tape Runner";
    start.hidden = false;
    start.textContent = "Start";
    status.textContent = traceMode ? "Catch 3 cyan tapes marked with a diamond. Avoid static." : "Catch tapes. Avoid static.";
    score.textContent = "0";
    best.textContent = String(getBest());
    if (!dialog.open) dialog.showModal();
    start.focus();
    draw(idleT);
  }

  function begin() {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    run = {
      time: 0, next: 0.4, lane: 1, x: laneX[1], vx: 0,
      score: 0, combo: 0, lives: 3, row: 0, flash: 0, shake: 0,
      objects: [], particles: [], popups: [], traceTapes: 0, ended: false,
    };
    start.hidden = true;
    start.textContent = "Retry";
    lastTime = performance.now();
    pads[0].focus({ preventScroll: true });
    frame = requestAnimationFrame(tick);
  }

  function steer(direction) {
    if (!run || run.ended) return;
    run.lane = Math.max(0, Math.min(2, run.lane + direction));
  }

  function spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count && run.particles.length < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 115;
      run.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.38 + Math.random() * 0.2, max: 0.58, color, s: 2 + (i % 2) });
    }
  }

  function finish() {
    if (!run || run.ended) return;
    run.ended = true;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (!traceMode && run.score > getBest()) {
      saveBest(run.score);
      best.textContent = String(run.score);
    }
    const traced = traceMode && run.traceTapes >= TRACE_GOAL;
    status.textContent = traceMode
      ? (traced ? "Signal trace saved. Exit the cabinet to review the evidence." : "Trace incomplete. Select Retry to scan again.")
      : (run.lives ? "Broadcast complete." : "Signal lost.");
    draw(run.time);
    if (traced) {
      onTrace();
      document.getElementById("arcade-exit").focus({ preventScroll: true });
    } else {
      start.hidden = false;
      start.focus({ preventScroll: true });
    }
  }

  function tick(now) {
    if (!dialog.open || !run || run.ended) return;
    const dt = Math.min(0.045, (now - lastTime) / 1000);
    lastTime = now;
    run.time += dt;
    run.flash = Math.max(0, run.flash - dt);
    run.shake = Math.max(0, run.shake - dt * 2.8);
    const prevX = run.x;
    run.x += (laneX[run.lane] - run.x) * Math.min(1, dt * 19);
    run.vx = (run.x - prevX) / Math.max(0.001, dt);

    const duration = traceMode ? TRACE_TIME : FINISH;
    if (run.time < duration - 2.15 && run.time >= run.next) {
      const pattern = patterns[run.row % (run.time < 10 ? 6 : patterns.length)];
      run.row++;
      const [tape, ...staticLanes] = pattern;
      run.objects.push({ y: -18, x: laneX[tape], tape: true, marked: traceMode && run.row % 3 === 1, phase: Math.random() * 6 });
      for (const lane of staticLanes) run.objects.push({ y: -18, x: laneX[lane], tape: false, phase: Math.random() * 6 });
      run.next += Math.max(0.52, 1.05 - run.time * 0.015);
    }
    const speed = 144 + run.time * 3.8;
    for (const item of run.objects) {
      const wasBefore = item.y < SHIP_Y;
      item.y += dt * speed;
      if (!wasBefore || item.y < SHIP_Y) continue;
      if (Math.abs(item.x - run.x) <= 27) {
        item.hit = true;
        if (item.tape) {
          if (item.marked) run.traceTapes++;
          run.combo++;
          const gain = 100 + Math.min(8, run.combo - 1) * 25;
          run.score += gain;
          const pCol = item.marked ? "#91e9ed" : "#ffc580";
          spawnBurst(item.x, SHIP_Y - 4, pCol, item.marked ? 16 : 10);
          run.popups.push({
            x: item.x, y: SHIP_Y - 18,
            text: item.marked ? `TRACE ${run.traceTapes}/${TRACE_GOAL}` : `+${gain}`,
            color: item.marked ? "#91e9ed" : "#fff1b8", life: 0.72, max: 0.72,
          });
          playFx("toggle");
        } else {
          run.lives--;
          run.combo = 0;
          run.flash = 0.34;
          run.shake = 0.65;
          spawnBurst(item.x, SHIP_Y, "#ff7696", 16);
          run.popups.push({ x: item.x, y: SHIP_Y - 18, text: "STATIC!", color: "#ff7696", life: 0.7, max: 0.7 });
          playFx("bump");
        }
      } else if (item.tape) {
        run.combo = 0;
      }
    }
    run.objects = run.objects.filter((item) => !item.hit && item.y < HEIGHT + 16);
    for (let i = run.particles.length - 1; i >= 0; i--) {
      const p = run.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.exp(-dt * 4); p.vy *= Math.exp(-dt * 4);
      if ((p.life -= dt) <= 0) run.particles.splice(i, 1);
    }
    for (let i = run.popups.length - 1; i >= 0; i--) {
      const pop = run.popups[i];
      pop.y -= 34 * dt;
      if ((pop.life -= dt) <= 0) run.popups.splice(i, 1);
    }
    const detail = traceMode ? `${run.traceTapes}/${TRACE_GOAL} trace tapes` : `${run.combo} combo`;
    const text = `${Math.max(0, Math.ceil(duration - run.time))} s · ${run.lives} lives · ${detail}`;
    if (status.textContent !== text) status.textContent = text;
    if (score.textContent !== String(run.score)) score.textContent = String(run.score);
    draw(run.time);
    if (run.lives <= 0 || run.time >= duration || (traceMode && run.traceTapes >= TRACE_GOAL)) finish();
    else frame = requestAnimationFrame(tick);
  }

  function draw(t = 0) {
    const duration = traceMode ? TRACE_TIME : FINISH;
    ctx.save();
    if (run?.shake > 0) {
      const m = run.shake * 5;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    // Synthwave twilight sky backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    bg.addColorStop(0, "#0b0d1f");
    bg.addColorStop(0.55, "#151a34");
    bg.addColorStop(1, "#1e1634");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Scrolling parallax starfield
    for (const st of STARS) {
      const sy = (st.y + t * st.spd) % HEIGHT;
      ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3 + st.x));
      ctx.fillStyle = st.c;
      ctx.fillRect(Math.round(st.x), Math.round(sy), st.s, st.s);
    }
    ctx.globalAlpha = 1;

    // 3 neon-railed highway lanes with active-lane luminance
    for (let i = 0; i < 3; i++) {
      const active = run?.lane === i;
      const lx = laneX[i] - 41;
      const lg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      lg.addColorStop(0, active ? "rgba(62, 118, 138, 0.38)" : "rgba(22, 32, 56, 0.72)");
      lg.addColorStop(1, active ? "rgba(92, 198, 204, 0.26)" : "rgba(29, 36, 62, 0.85)");
      ctx.fillStyle = lg;
      ctx.fillRect(lx, 0, 82, HEIGHT);
      if (active) {
        ctx.strokeStyle = "rgba(145, 233, 237, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(lx + 1, 0, 80, HEIGHT);
      }
    }

    // Perspective scroll bars & glowing equalizer edge rails
    const scroll = (t * 135) % 24;
    for (let y = -24 + scroll; y < HEIGHT; y += 24) {
      ctx.fillStyle = "rgba(145, 210, 224, 0.14)";
      ctx.fillRect(42, Math.round(y), WIDTH - 84, 1);
      const eq = 3 + Math.round(Math.abs(Math.sin(t * 8 + y * 0.12)) * 8);
      ctx.fillStyle = "rgba(121, 222, 220, 0.62)";
      ctx.fillRect(30 - eq, Math.round(y) + 6, eq, 4);
      ctx.fillStyle = "rgba(255, 133, 188, 0.56)";
      ctx.fillRect(WIDTH - 30, Math.round(y) + 6, eq, 4);
    }

    // Neon lane divider rails
    ctx.fillStyle = "rgba(182, 224, 240, 0.32)";
    ctx.fillRect(42, 0, 2, HEIGHT);
    ctx.fillRect(WIDTH - 44, 0, 2, HEIGHT);

    // Hit line rail
    const lineGrad = ctx.createLinearGradient(42, 0, WIDTH - 42, 0);
    lineGrad.addColorStop(0, "rgba(121,222,220,0.1)");
    lineGrad.addColorStop(0.5, "rgba(255,214,156,0.72)");
    lineGrad.addColorStop(1, "rgba(255,133,188,0.1)");
    ctx.fillStyle = lineGrad;
    ctx.fillRect(42, SHIP_Y, WIDTH - 84, 2);

    // Collectible cassette tapes & crackling static hazards
    for (const item of run?.objects || []) {
      const ix = Math.round(item.x), iy = Math.round(item.y);
      if (item.tape) {
        if (item.marked) {
          const halo = 18 + Math.sin(t * 7 + item.phase) * 3;
          const mg = ctx.createRadialGradient(ix, iy, 4, ix, iy, halo);
          mg.addColorStop(0, "rgba(145,233,237,0.45)");
          mg.addColorStop(1, "rgba(145,233,237,0)");
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(ix, iy, halo, 0, Math.PI * 2); ctx.fill();
        }
        // Cassette shell with spinning dual reels
        ctx.fillStyle = "#080e20"; ctx.fillRect(ix - 17, iy - 10, 34, 20);
        ctx.fillStyle = item.marked ? "#7de8ef" : "#ffc270"; ctx.fillRect(ix - 15, iy - 8, 30, 16);
        ctx.fillStyle = item.marked ? "#215a6c" : "#6f4756"; ctx.fillRect(ix - 11, iy - 5, 22, 7);
        const spin = Math.sin(t * 10 + item.phase) > 0 ? 1 : 0;
        ctx.fillStyle = "#fff8e0";
        ctx.fillRect(ix - 7, iy - 3 + spin, 3, 3);
        ctx.fillRect(ix + 4, iy - 3 + (1 - spin), 3, 3);
        ctx.fillStyle = "#1f182e"; ctx.fillRect(ix - 10, iy + 5, 20, 2);
        if (item.marked) {
          ctx.fillStyle = "#0e2938"; ctx.textAlign = "center"; ctx.font = "bold 9px monospace";
          ctx.fillText("◆", ix, iy + 2);
        }
      } else {
        // Animated RGB glitch static hazard cube
        const jitter = Math.round(Math.sin(t * 32 + item.phase) * 2);
        ctx.fillStyle = "rgba(255, 86, 128, 0.24)";
        ctx.beginPath(); ctx.arc(ix, iy, 19, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3a1632"; ctx.fillRect(ix - 14, iy - 10, 28, 20);
        ctx.strokeStyle = "#ff6f99"; ctx.lineWidth = 1.5; ctx.strokeRect(ix - 14, iy - 10, 28, 20);
        for (let r = 0; r < 4; r++) {
          ctx.fillStyle = r % 2 === 0 ? "#ff85a5" : "#ffd29e";
          ctx.fillRect(ix - 12 + ((r * 7 + jitter + 6) % 8), iy - 8 + r * 4, 14, 2);
        }
        ctx.fillStyle = "#fff4f8"; ctx.fillRect(ix - 2 + jitter, iy - 2, 4, 4);
      }
    }

    // Player cruiser ship with lane-bank tilt & flickering twin thrusters
    const x = run?.x ?? laneX[1];
    const bank = run ? Math.max(-0.22, Math.min(0.22, run.vx / 1350)) : 0;
    const thrust = 7 + Math.round(Math.abs(Math.sin(t * 28)) * 8);
    ctx.save();
    ctx.translate(Math.round(x), SHIP_Y);
    ctx.rotate(bank);
    // Ground drop shadow
    ctx.fillStyle = "rgba(6, 10, 24, 0.55)";
    ctx.beginPath(); ctx.ellipse(0, 14, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Thruster flames
    ctx.fillStyle = "#ff85bc";
    ctx.fillRect(-10, 10, 5, thrust);
    ctx.fillRect(5, 10, 5, thrust);
    ctx.fillStyle = "#fff4bc";
    ctx.fillRect(-9, 10, 3, Math.max(3, thrust - 4));
    ctx.fillRect(6, 10, 3, Math.max(3, thrust - 4));
    // Hull silhouette
    ctx.fillStyle = "#162838"; ctx.fillRect(-17, 1, 34, 13);
    ctx.fillStyle = run?.flash ? "#ff8faf" : "#72e0dc"; ctx.fillRect(-15, -4, 30, 14);
    ctx.fillStyle = "#2b4d68"; ctx.fillRect(-13, 2, 26, 6);
    ctx.fillStyle = "#bdf4f2"; ctx.fillRect(-8, -13, 16, 14);
    ctx.fillStyle = "#31537a"; ctx.fillRect(-5, -10, 10, 7);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-4, -9, 3, 2);
    ctx.restore();

    // Sparks & score popups
    for (const p of run?.particles || []) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    ctx.globalAlpha = 1;
    ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
    for (const pop of run?.popups || []) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.max);
      ctx.fillStyle = "#0b0918"; ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    // Compact diegetic HUD strip inside CRT (life pips + timer progress bar)
    const pct = run ? Math.max(0, Math.min(1, run.time / duration)) : 0;
    ctx.fillStyle = "rgba(10, 10, 26, 0.72)"; ctx.fillRect(0, 0, WIDTH, 20);
    ctx.fillStyle = "#2a2848"; ctx.fillRect(54, 8, WIDTH - 140, 5);
    ctx.fillStyle = traceMode ? "#91e9ed" : "#ff85bc"; ctx.fillRect(54, 8, Math.round((WIDTH - 140) * (1 - pct)), 5);
    for (let i = 0; i < 3; i++) {
      const alive = (run?.lives ?? 3) > i;
      ctx.fillStyle = alive ? "#ff7696" : "#3a314a";
      ctx.fillRect(10 + i * 13, 6, 8, 8);
      if (alive) { ctx.fillStyle = "#ffd1e0"; ctx.fillRect(11, 7, 2, 2); }
    }
    ctx.fillStyle = "#f9f0db"; ctx.font = "bold 9px monospace"; ctx.textAlign = "right";
    ctx.fillText(traceMode ? `${run?.traceTapes ?? 0}/${TRACE_GOAL} ◆` : `${run?.combo ?? 0}x`, WIDTH - 10, 13);

    // Subtle CRT scanlines & vignette + hit flash
    ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
    for (let y = 0; y < HEIGHT; y += 3) ctx.fillRect(0, y, WIDTH, 1);
    const vig = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, WIDTH * 0.28, WIDTH / 2, HEIGHT / 2, WIDTH * 0.64);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(6, 5, 16, 0.42)");
    ctx.fillStyle = vig; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (run?.flash > 0) {
      ctx.fillStyle = `rgba(255, 92, 132, ${(run.flash * 0.6).toFixed(3)})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    ctx.restore();
  }

  start.addEventListener("click", begin);
  document.getElementById("arcade-exit").addEventListener("click", () => dialog.close());
  for (const pad of pads) pad.addEventListener("click", () => steer(Number(pad.dataset.arcadeDirection)));
  dialog.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a" || key === "arrowright" || key === "d") {
      event.preventDefault();
      steer(key === "arrowleft" || key === "a" ? -1 : 1);
    }
  });
  dialog.addEventListener("close", () => {
    cancelAnimationFrame(frame);
    run = null;
    onClose();
  });

  return { open };
};
