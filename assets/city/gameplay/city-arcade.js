/* Sky Arcade's Tape Runner cabinet. */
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
  const SHIP_Y = HEIGHT - 47;
  const laneX = [WIDTH / 2 - 88, WIDTH / 2, WIDTH / 2 + 88];
  const patterns = [
    [1, 0], [0, 2], [2, 1], [1, 2], [2, 0], [0, 1],
    [1, 0, 2], [2, 0, 1], [0, 2, 1], [1, 2, 0],
  ];
  const TRACE_TIME = 22;
  const TRACE_GOAL = 3;
  let run = null, frame = 0, lastTime = 0, traceMode = false;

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
    draw();
  }

  function begin() {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    run = { time: 0, next: 0.4, lane: 1, x: laneX[1], score: 0, combo: 0, lives: 3,
      row: 0, flash: 0, objects: [], traceTapes: 0, ended: false };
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
    run.x += (laneX[run.lane] - run.x) * Math.min(1, dt * 19);
    const duration = traceMode ? TRACE_TIME : FINISH;
    if (run.time < duration - 2.15 && run.time >= run.next) {
      const pattern = patterns[run.row % (run.time < 10 ? 6 : patterns.length)];
      run.row++;
      const [tape, ...staticLanes] = pattern;
      run.objects.push({ y: -18, x: laneX[tape], tape: true, marked: traceMode && run.row % 3 === 1 });
      for (const lane of staticLanes) run.objects.push({ y: -18, x: laneX[lane], tape: false });
      run.next += Math.max(0.52, 1.05 - run.time * 0.015);
    }
    const speed = 144 + run.time * 3.8;
    for (const item of run.objects) {
      const wasBefore = item.y < SHIP_Y;
      item.y += dt * speed;
      if (!wasBefore || item.y < SHIP_Y) continue;
      if (Math.abs(item.x - run.x) <= 25) {
        item.hit = true;
        if (item.tape) {
          if (item.marked) run.traceTapes++;
          run.combo++;
          run.score += 100 + Math.min(8, run.combo - 1) * 25;
          playFx("toggle");
        } else {
          run.lives--;
          run.combo = 0;
          run.flash = 0.28;
          playFx("bump");
        }
      } else if (item.tape) {
        run.combo = 0;
      }
    }
    run.objects = run.objects.filter((item) => !item.hit && item.y < HEIGHT + 16);
    const detail = traceMode ? `${run.traceTapes}/${TRACE_GOAL} trace tapes` : `${run.combo} combo`;
    const text = `${Math.max(0, Math.ceil(duration - run.time))} s · ${run.lives} lives · ${detail}`;
    if (status.textContent !== text) status.textContent = text;
    if (score.textContent !== String(run.score)) score.textContent = String(run.score);
    draw();
    if (run.lives <= 0 || run.time >= duration || (traceMode && run.traceTapes >= TRACE_GOAL)) finish();
    else frame = requestAnimationFrame(tick);
  }

  function draw() {
    const rect = (x, y, w, h, fill) => {
      ctx.fillStyle = fill;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    rect(0, 0, WIDTH, HEIGHT, "#101529");
    for (let i = 0; i < 3; i++) {
      rect(laneX[i] - 41, 0, 82, HEIGHT, i === run?.lane ? "#27394d" : "#19253c");
    }
    const scroll = run ? (run.time * 110) % 24 : 0;
    for (let y = -24 + scroll; y < HEIGHT; y += 24) {
      rect(36, y, WIDTH - 72, 1, "#61738b42");
      rect(25, y + 5, 3, 4, "#99e4d38c");
      rect(WIDTH - 28, y + 5, 3, 4, "#ef9eb88c");
    }
    rect(36, SHIP_Y, WIDTH - 72, 1, "#c2b1d47c");
    for (const item of run?.objects || []) {
      if (item.tape) {
        rect(item.x - 15, item.y - 9, 30, 18, "#080e20");
        rect(item.x - 13, item.y - 7, 26, 12, item.marked ? "#91e9ed" : "#ffc580");
        rect(item.x - 9, item.y - 4, 18, 5, "#543f56");
        rect(item.x - 6, item.y - 3, 3, 3, "#fff5d8");
        rect(item.x + 3, item.y - 3, 3, 3, "#fff5d8");
        if (item.marked) {
          ctx.fillStyle = "#173141"; ctx.textAlign = "center"; ctx.font = "10px sans-serif";
          ctx.fillText("◆", item.x, item.y + 3);
        }
      } else {
        rect(item.x - 13, item.y - 9, 26, 16, "#522748");
        for (let i = 0; i < 4; i++) rect(item.x - 12 + i * 5, item.y - 7 + (i % 2) * 6, 9, 3, "#ff85a5");
      }
    }
    const x = run?.x ?? laneX[1];
    rect(x - 16, SHIP_Y + 2, 32, 13, "#19303e");
    rect(x - 14, SHIP_Y - 3, 28, 13, run?.flash ? "#ff8faf" : "#79dedc");
    rect(x - 8, SHIP_Y - 12, 16, 14, "#addfe8");
    rect(x - 5, SHIP_Y - 9, 10, 6, "#416184");
    rect(x - 9, SHIP_Y + 10, 4, 8, "#ffd49c");
    rect(x + 5, SHIP_Y + 10, 4, 8, "#ffd49c");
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
