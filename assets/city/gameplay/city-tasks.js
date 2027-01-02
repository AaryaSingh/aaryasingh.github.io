/* Interactive field tasks for Pirate Radio City quests and clue interviews. */
"use strict";

window.createCityTasks = function createCityTasks({ playFx, onClose }) {
  const dialog = document.getElementById("task-dialog");
  const titleEl = document.getElementById("task-title");
  const subEl = document.getElementById("task-sub");
  const bodyEl = document.getElementById("task-body");
  const feedbackEl = document.getElementById("task-feedback");
  const closeBtn = document.getElementById("task-close");

  let active = null;
  let raf = 0;
  let pendingTimers = [];

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers = pendingTimers.filter((t) => t !== id);
      if (active && dialog.open) fn();
    }, ms);
    pendingTimers.push(id);
  }

  function stopAnim() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers = [];
  }

  function finish(result) {
    if (!active) return;
    const solve = active.onSolve;
    stopAnim();
    active = null;
    if (dialog.open) dialog.close();
    if (solve) solve(result);
  }

  function openShell(title, subtitle, extra) {
    stopAnim();
    titleEl.textContent = title;
    subEl.textContent = subtitle || "";
    feedbackEl.textContent = "";
    feedbackEl.dataset.tone = "";
    bodyEl.replaceChildren();
    active = { ...extra };
    if (!dialog.open) dialog.showModal();
  }

  function setFeedback(text, tone = "") {
    feedbackEl.textContent = text;
    feedbackEl.dataset.tone = tone;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // 1. Tactile 4-digit keypad (Ticket Hall Breaker, etc.)
  function openKeypad({ title, subtitle, code, onSolve }) {
    let entry = "";
    let solved = false;
    openShell(title, subtitle, { kind: "keypad", code, onSolve });

    const readout = el("div", "task-readout");
    const grid = el("div", "task-keypad");

    function renderReadout() {
      readout.textContent = Array.from({ length: code.length }, (_, i) => entry[i] ?? "_").join(" ");
    }
    function submit() {
      if (solved || !active) return;
      if (entry === code) {
        solved = true;
        playFx?.("poweron");
        setFeedback("Code accepted. Relay feed unlocking.", "ok");
        schedule(() => finish(entry), 280);
      } else {
        playFx?.("jam");
        setFeedback("Rejected. Check Railbird's receipt code and try again.", "warn");
        entry = "";
        renderReadout();
      }
    }
    function press(key) {
      if (solved || !active) return;
      if (key === "CLR") { entry = ""; playFx?.("toggle"); renderReadout(); return; }
      if (key === "OK") { submit(); return; }
      if (entry.length >= code.length) return;
      entry += key;
      playFx?.("toggle");
      renderReadout();
      if (entry.length === code.length) schedule(submit, 140);
    }
    active.handleKey = (k) => {
      if (/^[0-9]$/.test(k)) press(k);
      else if (k === "backspace") { entry = entry.slice(0, -1); renderReadout(); }
      else if (k === "enter") submit();
    };
    for (const label of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "OK"]) {
      const btn = el("button", "chip btn-chip task-key", label);
      btn.type = "button";
      btn.addEventListener("click", () => press(label));
      grid.append(btn);
    }
    renderReadout();
    bodyEl.append(readout, grid);
  }

  // 2. Compass bearing dial (Bass listening posts)
  function angleDiff(a, b) {
    return Math.abs(((a - b + 540) % 360) - 180);
  }
  function bearingLabel(deg) {
    const dirs = ["E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW", "N", "NNE", "NE", "ENE"];
    return dirs[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
  }

  function openBearing({ title, subtitle, targetDeg, onSolve }) {
    let deg = ((Math.round(targetDeg) + 125) % 360);
    deg = Math.round(deg / 5) * 5;
    openShell(title, subtitle, { kind: "bearing", onSolve });

    const canvas = el("canvas", "task-canvas");
    canvas.width = 360; canvas.height = 190;
    const meterWrap = el("div", "task-meter");
    const meterFill = el("i");
    meterWrap.append(meterFill);
    const readRow = el("div", "task-row");
    const readout = el("strong", "task-deg");
    const strengthEl = el("span", "task-strength");
    readRow.append(readout, strengthEl);

    const slider = el("input", "task-slider");
    slider.type = "range"; slider.min = "0"; slider.max = "355"; slider.step = "5"; slider.value = String(deg);
    slider.setAttribute("aria-label", "Compass bearing in degrees");

    const btns = el("div", "task-actions");
    const lockBtn = el("button", "chip btn-chip task-primary", "Lock bearing");
    lockBtn.type = "button";
    const stepBtns = [[-15, "-15°"], [-5, "-5°"], [5, "+5°"], [15, "+15°"]].map(([delta, label]) => {
      const b = el("button", "chip btn-chip", label);
      b.type = "button";
      b.addEventListener("click", () => update((deg + delta + 360) % 360));
      return b;
    });
    btns.append(...stepBtns, lockBtn);

    function strengthAt(d) {
      const diff = angleDiff(d, targetDeg);
      return Math.max(0.08, Math.exp(-(diff * diff) / (2 * 26 * 26)));
    }
    function update(nextDeg) {
      deg = ((nextDeg % 360) + 360) % 360;
      slider.value = String(deg);
      const s = strengthAt(deg);
      const pct = Math.round(s * 100);
      readout.textContent = `${deg}° · ${bearingLabel(deg)}`;
      strengthEl.textContent = `3-pulse signal: ${pct}%`;
      meterFill.style.width = `${pct}%`;
      meterFill.style.background = pct >= 88 ? "#d4ee91" : pct >= 55 ? "#ffbd59" : "#91e9ed";
      lockBtn.disabled = pct < 88;
      if (pct >= 88) setFeedback("Peak locked. Confirm to plot this ray on the Clue Board.", "ok");
      else if (pct >= 55) setFeedback("Stronger pulse nearby — fine-tune the compass needle.");
      else setFeedback("Sweep the compass until all three pulses peak.");
    }
    slider.addEventListener("input", () => update(Number(slider.value)));
    lockBtn.addEventListener("click", () => {
      if (strengthAt(deg) < 0.88) return;
      playFx?.("item");
      finish(deg);
    });
    active.handleKey = (k) => {
      if (k === "arrowleft" || k === "a") update(deg - 5);
      else if (k === "arrowright" || k === "d") update(deg + 5);
      else if (k === "enter" && !lockBtn.disabled) lockBtn.click();
    };

    const g = canvas.getContext("2d");
    function draw(now) {
      if (!dialog.open || active?.kind !== "bearing") return;
      const t = now * 0.001;
      const s = strengthAt(deg);
      g.fillStyle = "#12172a"; g.fillRect(0, 0, 360, 190);
      // Left: compass rose
      const cx = 104, cy = 95, r = 68;
      g.strokeStyle = "#3c4569"; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, r * 0.62, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#c9bfe0"; g.font = "700 11px monospace"; g.textAlign = "center";
      for (const [label, a] of [["E", 0], ["S", 90], ["W", 180], ["N", 270]]) {
        const rad = a * Math.PI / 180;
        g.fillText(label, cx + Math.cos(rad) * (r + 13), cy + Math.sin(rad) * (r + 13) + 4);
      }
      const nRad = deg * Math.PI / 180;
      g.strokeStyle = s >= 0.88 ? "#d4ee91" : "#91e9ed";
      g.lineWidth = 3.5;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(nRad) * (r - 6), cy + Math.sin(nRad) * (r - 6)); g.stroke();
      g.fillStyle = s >= 0.88 ? "#d4ee91" : "#91e9ed";
      g.beginPath(); g.arc(cx, cy, 4.5, 0, Math.PI * 2); g.fill();
      // Right: 3-pulse oscilloscope bars
      g.fillStyle = "#19213a"; g.fillRect(202, 28, 138, 134);
      g.strokeStyle = "#3c4569"; g.lineWidth = 1.5; g.strokeRect(202, 28, 138, 134);
      for (let i = 0; i < 3; i++) {
        const env = Math.max(0, Math.sin((t * 4.5 - i * 0.65) % (Math.PI * 2)));
        const h = (16 + s * 86) * (0.45 + env * 0.55);
        g.fillStyle = s >= 0.88 ? "#d4ee91" : s >= 0.55 ? "#ffbd59" : "#91e9ed";
        g.fillRect(226 + i * 34, 146 - h, 20, h);
      }
      g.fillStyle = "#c9bfe0"; g.font = "700 10px monospace"; g.textAlign = "center";
      g.fillText("3-PULSE MONITOR", 271, 46);
      raf = requestAnimationFrame(draw);
    }
    update(deg);
    bodyEl.append(canvas, readRow, meterWrap, slider, btns);
    raf = requestAnimationFrame(draw);
  }

  // 3. Visual slider task (CCTV scrub for Chords, Oscilloscope tune for Arp)
  function openSlider({ title, subtitle, kind, target, tolerance, labelText, onSolve }) {
    let val = target > 50 ? 18 : 82;
    openShell(title, subtitle, { kind: "slider", onSolve });

    const canvas = el("canvas", "task-canvas");
    canvas.width = 420; canvas.height = 190;
    const slider = el("input", "task-slider");
    slider.type = "range"; slider.min = "0"; slider.max = "100"; slider.step = "1"; slider.value = String(val);
    slider.setAttribute("aria-label", labelText || "Tuning slider");
    const row = el("div", "task-row");
    const readout = el("strong", "task-deg");
    const confirmBtn = el("button", "chip btn-chip task-primary", "Confirm");
    confirmBtn.type = "button";
    row.append(readout, confirmBtn);

    function quality() {
      return Math.max(0, 1 - Math.abs(val - target) / 48);
    }
    function update(next) {
      val = Math.max(0, Math.min(100, next));
      slider.value = String(val);
      const locked = Math.abs(val - target) <= tolerance;
      readout.textContent = kind === "cctv" ? `Frame ${val}%` : `${Math.round(80 + val * 0.4)} Hz`;
      confirmBtn.disabled = !locked;
      setFeedback(locked
        ? (kind === "cctv" ? "Frame clear — Clerk Vale's sedan & Lamp 404 visible!" : "Signal locked onto the moving east-bound pulse!")
        : (kind === "cctv" ? "Scrub until the amber sedan clears the static." : "Slide until both wave traces line up."),
      locked ? "ok" : "");
    }
    slider.addEventListener("input", () => update(Number(slider.value)));
    confirmBtn.addEventListener("click", () => {
      if (Math.abs(val - target) > tolerance) return;
      playFx?.("item");
      finish(val);
    });
    active.handleKey = (k) => {
      if (k === "arrowleft" || k === "a") update(val - 2);
      else if (k === "arrowright" || k === "d") update(val + 2);
      else if (k === "enter" && !confirmBtn.disabled) confirmBtn.click();
    };

    const g = canvas.getContext("2d");
    function draw(now) {
      if (!dialog.open || active?.kind !== "slider") return;
      const t = now * 0.001;
      const q = quality();
      g.fillStyle = "#111626"; g.fillRect(0, 0, 420, 190);
      if (kind === "cctv") {
        // Stylized Lantern Shop alley CCTV frame + amber sedan sharpens at target!
        g.fillStyle = "#1c2238"; g.fillRect(22, 18, 376, 154);
        const shift = (1 - q) * 18;
        g.fillStyle = "#2b2540"; g.fillRect(22, 120, 376, 52);
        // Amber sedan silhouette
        g.fillStyle = "#ffbd59";
        g.fillRect(146 + Math.sin(t * 20) * shift * 0.4, 98, 128, 30);
        g.fillRect(174 + Math.sin(t * 20) * shift * 0.4, 80, 70, 20);
        g.fillStyle = "#1d283d";
        g.fillRect(182 + Math.sin(t * 20) * shift * 0.4, 84, 24, 13);
        g.fillRect(212 + Math.sin(t * 20) * shift * 0.4, 84, 24, 13);
        // Wheels
        g.fillStyle = "#111";
        g.beginPath(); g.arc(178, 128, 11, 0, Math.PI * 2); g.arc(244, 128, 11, 0, Math.PI * 2); g.fill();
        if (q > 0.72) {
          g.fillStyle = "#181326"; g.fillRect(160, 40, 116, 26);
          g.strokeStyle = "#d4ee91"; g.strokeRect(160, 40, 116, 26);
          g.fillStyle = "#d4ee91"; g.font = "700 12px monospace"; g.textAlign = "center";
          g.fillText("VALE · LAMP 404", 218, 57);
        }
        // Scanline static proportional to distance from target
        const noise = Math.floor((1 - q) * 28);
        for (let i = 0; i < noise; i++) {
          g.fillStyle = `rgba(210,220,255,${0.18 + (1 - q) * 0.35})`;
          g.fillRect(22 + ((i * 73 + t * 420) % 330), 20 + ((i * 29 + t * 90) % 146), 48, 3);
        }
        g.fillStyle = "#91e9ed"; g.font = "700 10px monospace"; g.textAlign = "left";
        g.fillText(`CAM 02 · 00:${String(Math.floor(val * 0.59)).padStart(2, "0")}`, 32, 34);
      } else {
        // Oscilloscope dual sine trace
        g.strokeStyle = "#2b3556"; g.lineWidth = 1;
        for (let x = 20; x < 400; x += 38) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 170); g.stroke(); }
        for (let y = 20; y <= 170; y += 30) { g.beginPath(); g.moveTo(20, y); g.lineTo(400, y); g.stroke(); }
        const drawWave = (freq, color, amp) => {
          g.strokeStyle = color; g.lineWidth = 3;
          g.beginPath();
          for (let x = 20; x <= 400; x += 4) {
            const y = 95 + Math.sin(x * freq - t * 4.2) * amp;
            if (x === 20) g.moveTo(x, y); else g.lineTo(x, y);
          }
          g.stroke();
        };
        drawWave(0.025 + target * 0.0005, "#ffbd59", 46);
        drawWave(0.025 + val * 0.0005, q > 0.85 ? "#d4ee91" : "#91e9ed", 46);
      }
      raf = requestAnimationFrame(draw);
    }
    update(val);
    bodyEl.append(canvas, slider, row);
    raf = requestAnimationFrame(draw);
  }

  // 4. Signal observation / NPC interview choice (telescope, harbor lights, foghorn, shutter)
  function openSignalChoice({ title, subtitle, prompt, visual, options, answer, hintWrong, onSolve }) {
    let filterBand = "both";
    let demoIdx = -1;
    let demoTimer = 0;
    openShell(title, subtitle, { kind: "choice", onSolve });

    const canvas = el("canvas", "task-canvas");
    canvas.width = 420; canvas.height = 152;
    const pEl = el("p", "task-prompt", prompt);
    const controls = el("div", "task-actions");
    const optWrap = el("div", "task-options");

    if (visual === "shutter") {
      for (const [band, label] of [["both", "Raw lamp"], ["amber", "Amber filter"], ["cyan", "Cyan filter"]]) {
        const b = el("button", "chip btn-chip", label);
        b.type = "button";
        b.addEventListener("click", () => { filterBand = band; playFx?.("toggle"); });
        controls.append(b);
      }
    }
    if (visual === "foghorn") {
      for (const [idx, label] of [[0, "Play Rec A"], [1, "Play Rec B"], [2, "Play Rec C"]]) {
        const b = el("button", "chip btn-chip", label);
        b.type = "button";
        b.addEventListener("click", () => {
          demoIdx = idx; demoTimer = 1.9;
          playFx?.("horn", idx === 1 ? "boat" : undefined);
        });
        controls.append(b);
      }
    }

    for (const opt of options) {
      const btn = el("button", "chip btn-chip task-opt", opt.label);
      btn.type = "button";
      btn.addEventListener("click", () => {
        if (opt.value === answer) {
          playFx?.("item");
          setFeedback(opt.okText || "Match logged on the Clue Board.", "ok");
          setTimeout(() => finish(opt.value), 260);
        } else {
          playFx?.("bump");
          setFeedback(hintWrong || "That does not match the live signal. Watch the pattern again.", "warn");
        }
      });
      optWrap.append(btn);
    }

    const g = canvas.getContext("2d");
    function draw(now) {
      if (!dialog.open || active?.kind !== "choice") return;
      const t = now * 0.001;
      if (demoTimer > 0) demoTimer -= 0.016;
      g.fillStyle = "#0e1526"; g.fillRect(0, 0, 420, 152);
      if (visual === "telescope" || visual === "harbor-light") {
        // Dark harbor horizon + rhythmic blinker!
        g.fillStyle = "#16263d"; g.fillRect(0, 82, 420, 70);
        if (visual === "telescope") {
          const cycle = t % 2.8;
          const lit = (cycle < 0.22) || (cycle > 0.42 && cycle < 0.64) || (cycle > 0.84 && cycle < 1.06);
          g.strokeStyle = "#48597d"; g.lineWidth = 10;
          g.beginPath(); g.arc(210, 76, 66, 0, Math.PI * 2); g.stroke();
          g.fillStyle = "#ffbd59"; g.fillRect(184, 72, 52, 16);
          if (lit) {
            g.fillStyle = "#fff1b8"; g.beginPath(); g.arc(210, 62, 16, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#ffd16655"; g.beginPath(); g.arc(210, 62, 34, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = "#c9bfe0"; g.font = "700 11px monospace"; g.textAlign = "center";
          g.fillText("WEST CARGO CUTTER SIGNAL", 210, 134);
        } else {
          const cycle = t % 3.2;
          const lit = (cycle < 0.72) || (cycle > 1.05 && cycle < 1.77);
          g.fillStyle = "#2b3a55"; g.fillRect(185, 62, 50, 24);
          if (lit) {
            g.fillStyle = "#91e9ed"; g.beginPath(); g.arc(210, 56, 17, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#91e9ed44"; g.beginPath(); g.arc(210, 56, 38, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = "#c9bfe0"; g.font = "700 11px monospace"; g.textAlign = "center";
          g.fillText("EAST OF WEST LANTERN ATOLL", 210, 134);
        }
      } else if (visual === "foghorn") {
        // 3 waveform strips (A: long-short, B: short-short-short [match!], C: long-long)
        const patterns = [
          [56, 16, 40],
          [18, 18, 18],
          [54, 54],
        ];
        const labels = ["REC A", "REC B", "REC C"];
        for (let r = 0; r < 3; r++) {
          const y = 24 + r * 42;
          g.fillStyle = demoIdx === r && demoTimer > 0 ? "#24304c" : "#161d30";
          g.fillRect(24, y, 372, 30);
          g.fillStyle = "#c9bfe0"; g.font = "700 10px monospace"; g.textAlign = "left";
          g.fillText(labels[r], 36, y + 19);
          let bx = 165;
          for (const w of patterns[r]) {
            g.fillStyle = demoIdx === r && demoTimer > 0 ? "#ffd166" : "#88a4cc";
            g.fillRect(bx, y + 9, w, 12);
            bx += w + 14;
          }
        }
      } else if (visual === "shutter") {
        // Raw mixes Amber + Cyan overlapping; filters isolate cleanly!
        const showAmber = filterBand === "both" || filterBand === "amber";
        const showCyan = filterBand === "both" || filterBand === "cyan";
        if (showAmber) {
          g.strokeStyle = "#ffbd59"; g.lineWidth = 3;
          g.beginPath();
          for (let x = 24; x <= 396; x += 6) {
            const y = 84 + Math.sin(x * 0.045 - t * 3.2) * 32;
            if (x === 24) g.moveTo(x, y); else g.lineTo(x, y);
          }
          g.stroke();
        }
        if (showCyan) {
          g.strokeStyle = "#91e9ed"; g.lineWidth = 3;
          g.beginPath();
          for (let x = 24; x <= 396; x += 6) {
            const y = 74 + Math.sin(x * 0.022 + t * 1.4) * 28;
            if (x === 24) g.moveTo(x, y); else g.lineTo(x, y);
          }
          g.stroke();
        }
        g.fillStyle = "#f9f0db"; g.font = "700 11px monospace"; g.textAlign = "center";
        g.fillText(filterBand === "both" ? "COMBINED LAMP TRACE (2 SIGNALS)"
          : filterBand === "amber" ? "AMBER: BUS TIMING LOOP" : "CYAN: BUREAU CONTROL DATA", 210, 26);
      }
      raf = requestAnimationFrame(draw);
    }

    bodyEl.append(canvas, pEl);
    if (controls.children.length) bodyEl.append(controls);
    bodyEl.append(optWrap);
    raf = requestAnimationFrame(draw);
  }

  closeBtn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", (event) => {
    const k = event.key.toLowerCase();
    if (active?.handleKey) active.handleKey(k);
  });
  dialog.addEventListener("close", () => {
    stopAnim();
    active = null;
    onClose?.();
  });

  return { openKeypad, openBearing, openSlider, openSignalChoice };
};
