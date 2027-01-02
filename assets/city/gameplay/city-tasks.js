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
      const locked = s >= 0.88;
      const bg = g.createRadialGradient(180, 95, 24, 180, 95, 230);
      bg.addColorStop(0, "#19223e"); bg.addColorStop(1, "#0b1020");
      g.fillStyle = bg; g.fillRect(0, 0, 360, 190);
      g.strokeStyle = "#3a4569"; g.lineWidth = 1.5; g.strokeRect(2, 2, 356, 186);

      // Left: brass-rimmed nautical compass rose with degree ticks & radar sweep glow
      const cx = 104, cy = 95, r = 68;
      g.fillStyle = "rgba(8, 12, 26, 0.72)";
      g.beginPath(); g.arc(cx, cy, r + 6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = locked ? "#d4ee91" : "#6c5c4b"; g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, r + 5, 0, Math.PI * 2); g.stroke();
      // Rotating subtle phosphor sweep around needle dial
      const sweep = (t * 2.2) % (Math.PI * 2);
      g.fillStyle = locked ? "rgba(212,238,145,0.12)" : "rgba(145,233,237,0.08)";
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, sweep - 0.45, sweep); g.closePath(); g.fill();
      g.strokeStyle = "rgba(116,138,184,0.34)"; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, r * 0.62, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, r * 0.3, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 24; i++) {
        const rad = (i * 15) * Math.PI / 180;
        const maj = i % 3 === 0;
        g.strokeStyle = maj ? "#c9bfe0" : "rgba(160,170,210,0.38)";
        g.lineWidth = maj ? 1.8 : 1;
        g.beginPath();
        g.moveTo(cx + Math.cos(rad) * (r - (maj ? 8 : 4)), cy + Math.sin(rad) * (r - (maj ? 8 : 4)));
        g.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
        g.stroke();
      }
      g.fillStyle = "#e6ddf5"; g.font = "700 10px monospace"; g.textAlign = "center";
      for (const [label, a] of [["E", 0], ["S", 90], ["W", 180], ["N", 270]]) {
        const rad = a * Math.PI / 180;
        g.fillText(label, cx + Math.cos(rad) * (r + 16), cy + Math.sin(rad) * (r + 16) + 3.5);
      }
      // Lock halo around dial center + glowing bearing needle
      const nRad = deg * Math.PI / 180;
      const col = locked ? "#d4ee91" : s >= 0.55 ? "#ffbd59" : "#91e9ed";
      g.strokeStyle = `${col}44`; g.lineWidth = 8;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(nRad) * (r - 8), cy + Math.sin(nRad) * (r - 8)); g.stroke();
      g.strokeStyle = col; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx - Math.cos(nRad) * 14, cy - Math.sin(nRad) * 14);
      g.lineTo(cx + Math.cos(nRad) * (r - 5), cy + Math.sin(nRad) * (r - 5)); g.stroke();
      g.fillStyle = col;
      g.beginPath(); g.arc(cx, cy, 4.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#16192c"; g.beginPath(); g.arc(cx, cy, 2, 0, Math.PI * 2); g.fill();

      // Right: 3-pulse phosphor analyzer with graticule, peak ticks & live wave
      g.fillStyle = "#10172b"; g.fillRect(202, 22, 140, 146);
      g.strokeStyle = locked ? "#d4ee9177" : "#3c4a72"; g.lineWidth = 1.5; g.strokeRect(202, 22, 140, 146);
      g.strokeStyle = "rgba(116,138,184,0.14)"; g.lineWidth = 1;
      for (let gy = 54; gy <= 146; gy += 23) { g.beginPath(); g.moveTo(206, gy); g.lineTo(338, gy); g.stroke(); }
      for (let i = 0; i < 3; i++) {
        const bx = 222 + i * 36;
        const env = Math.max(0, Math.sin((t * 4.5 - i * 0.65) % (Math.PI * 2)));
        const h = (14 + s * 84) * (0.45 + env * 0.55);
        g.fillStyle = "#1b2440"; g.fillRect(bx, 54, 22, 96);
        const bgBar = g.createLinearGradient(0, 150 - h, 0, 150);
        bgBar.addColorStop(0, col); bgBar.addColorStop(1, `${col}44`);
        g.fillStyle = bgBar;
        g.fillRect(bx, 150 - h, 22, h);
        // Crisp peak segment & 88% target threshold line
        g.fillStyle = "#fff9df"; g.fillRect(bx, 150 - h, 22, 2);
      }
      g.strokeStyle = "rgba(212,238,145,0.45)"; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(208, 66); g.lineTo(336, 66); g.stroke(); g.setLineDash([]);
      g.fillStyle = locked ? "#d4ee91" : "#c9bfe0"; g.font = "700 9.5px monospace"; g.textAlign = "center";
      g.fillText(locked ? "3-PULSE LOCK ✓" : "3-PULSE MONITOR", 272, 39);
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
      const locked = Math.abs(val - target) <= tolerance;
      g.fillStyle = "#0e1222"; g.fillRect(0, 0, 420, 190);
      if (kind === "cctv") {
        // Nocturnal alley CCTV scene with brick walls, glowing lamp pool, wet asphalt & Bureau sedan!
        g.save(); g.beginPath(); g.rect(14, 14, 392, 162); g.clip();
        const sky = g.createLinearGradient(0, 14, 0, 118);
        sky.addColorStop(0, "#141a32"); sky.addColorStop(1, "#25213e");
        g.fillStyle = sky; g.fillRect(14, 14, 392, 108);
        // Distant brick alley walls & warm lit shop windows
        g.fillStyle = "#1c1930"; g.fillRect(14, 36, 98, 86); g.fillRect(306, 28, 100, 94);
        g.fillStyle = "#ffc27066"; g.fillRect(28, 56, 24, 28); g.fillRect(62, 56, 22, 28);
        g.fillStyle = "#ff85bc55"; g.fillRect(322, 54, 26, 26); g.fillRect(358, 54, 24, 26);
        // Overhead street lamp 404 pooling amber light onto wet asphalt
        g.fillStyle = "#2b2a3c"; g.fillRect(290, 14, 5, 110); g.fillRect(240, 18, 55, 4);
        const cone = g.createRadialGradient(242, 24, 4, 242, 92, 128);
        cone.addColorStop(0, "rgba(255, 212, 132, 0.34)"); cone.addColorStop(1, "rgba(255, 190, 100, 0)");
        g.fillStyle = cone; g.beginPath(); g.arc(242, 86, 128, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fff2b2"; g.fillRect(236, 20, 12, 5);
        g.fillStyle = "#28233a"; g.fillRect(14, 118, 392, 58);
        g.fillStyle = "rgba(255, 196, 112, 0.12)"; g.beginPath(); g.ellipse(226, 132, 92, 12, 0, 0, Math.PI * 2); g.fill();
        // Sedan with VHS chromatic aberration fading out cleanly at target
        const shift = (1 - q) * 16;
        const jx = Math.sin(t * 24) * shift * 0.45;
        const drawCar = (ox, bodyCol, glassCol) => {
          g.fillStyle = bodyCol;
          g.fillRect(146 + ox, 98, 128, 30);
          g.fillRect(174 + ox, 80, 72, 20);
          g.fillStyle = glassCol;
          g.fillRect(182 + ox, 84, 26, 13);
          g.fillRect(214 + ox, 84, 24, 13);
        };
        if (shift > 1.5) {
          g.globalAlpha = 0.28;
          drawCar(jx - shift * 0.55, "#ff5c8a", "#521a30");
          drawCar(jx + shift * 0.55, "#5ce1e6", "#1a414d");
          g.globalAlpha = 1;
        }
        g.fillStyle = "rgba(0,0,0,0.45)"; g.beginPath(); g.ellipse(210 + jx, 134, 72, 9, 0, 0, Math.PI * 2); g.fill();
        drawCar(jx, "#ffbd59", "#1d283d");
        g.fillStyle = "#fff4bc"; g.fillRect(268 + jx, 108, 6, 8);
        g.fillStyle = "#ff5c5c"; g.fillRect(146 + jx, 108, 5, 8);
        g.fillStyle = "#111";
        g.beginPath(); g.arc(178 + jx, 128, 11, 0, Math.PI * 2); g.arc(244 + jx, 128, 11, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#8a8f9e";
        g.beginPath(); g.arc(178 + jx, 128, 5, 0, Math.PI * 2); g.arc(244 + jx, 128, 5, 0, Math.PI * 2); g.fill();
        if (q > 0.72) {
          g.fillStyle = "rgba(20, 16, 36, 0.9)"; g.fillRect(150, 34, 130, 26);
          g.strokeStyle = "#d4ee91"; g.lineWidth = 1.6; g.strokeRect(150, 34, 130, 26);
          g.fillStyle = "#d4ee91"; g.font = "700 11px monospace"; g.textAlign = "center";
          g.fillText("VALE · LAMP 404", 215, 51);
        }
        // Scanlines & tracking noise proportional to static
        const noise = Math.floor((1 - q) * 32);
        for (let i = 0; i < noise; i++) {
          g.fillStyle = `rgba(210,224,255,${0.14 + (1 - q) * 0.34})`;
          g.fillRect(14 + ((i * 73 + t * 420) % 340), 16 + ((i * 29 + t * 90) % 156), 56, 2.5);
        }
        g.fillStyle = "rgba(0,0,0,0.16)";
        for (let y = 14; y < 176; y += 3) g.fillRect(14, y, 392, 1);
        // Blinking REC dot & corner viewfinder brackets
        if (Math.sin(t * 5) > -0.3) {
          g.fillStyle = "#ff5c6c"; g.beginPath(); g.arc(30, 30, 4, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = "#91e9ed"; g.font = "700 10px monospace"; g.textAlign = "left";
        g.fillText(`REC · CAM 02 · 00:${String(Math.floor(val * 0.59)).padStart(2, "0")}`, 40, 33);
        g.fillStyle = locked ? "#d4ee91" : "#ffbd59"; g.textAlign = "right";
        g.fillText(locked ? "CLEAR LOCK" : "TRACKING…", 392, 33);
        g.restore();
        g.strokeStyle = locked ? "#d4ee91" : "#44517a"; g.lineWidth = 2; g.strokeRect(14, 14, 392, 162);
      } else {
        // Phosphor CRT Observatory dual-trace oscilloscope with glow & phase bar
        const bg = g.createRadialGradient(210, 95, 16, 210, 95, 220);
        bg.addColorStop(0, "#18243d"); bg.addColorStop(1, "#0b1122");
        g.fillStyle = bg; g.fillRect(14, 14, 392, 162);
        g.strokeStyle = "rgba(116,144,196,0.18)"; g.lineWidth = 1;
        for (let x = 26; x <= 394; x += 36.8) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x, 162); g.stroke(); }
        for (let y = 26; y <= 158; y += 26.4) { g.beginPath(); g.moveTo(18, y); g.lineTo(402, y); g.stroke(); }
        g.strokeStyle = "rgba(255,255,255,0.22)";
        g.beginPath(); g.moveTo(18, 92); g.lineTo(402, 92); g.stroke();
        const drawWave = (freq, color, amp, dash = false) => {
          const trace = () => {
            g.beginPath();
            for (let x = 20; x <= 400; x += 3) {
              const y = 92 + Math.sin(x * freq - t * 4.2) * amp;
              if (x === 20) g.moveTo(x, y); else g.lineTo(x, y);
            }
          };
          g.save();
          if (dash) g.setLineDash([7, 5]);
          trace(); g.strokeStyle = `${color}44`; g.lineWidth = 8; g.stroke();
          trace(); g.strokeStyle = color; g.lineWidth = 2.6; g.stroke();
          g.restore();
        };
        drawWave(0.025 + target * 0.0005, "#ffbd59", 44, true);
        drawWave(0.025 + val * 0.0005, locked ? "#d4ee91" : "#91e9ed", 44, false);
        // Bottom phase sync meter
        g.fillStyle = "#172038"; g.fillRect(28, 156, 364, 8);
        g.fillStyle = locked ? "#d4ee91" : "#91e9ed";
        g.fillRect(28, 156, Math.round(364 * q), 8);
        g.fillStyle = locked ? "#d4ee91" : "#ffbd59"; g.font = "700 10px monospace"; g.textAlign = "right";
        g.fillText(locked ? "PHASE LOCK ✓" : "MATCH TARGET", 396, 30);
        g.strokeStyle = locked ? "#d4ee91" : "#44517a"; g.lineWidth = 2; g.strokeRect(14, 14, 392, 162);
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
          schedule(() => finish(opt.value), 260);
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
      g.fillStyle = "#0c1222"; g.fillRect(0, 0, 420, 152);
      if (visual === "telescope" || visual === "harbor-light") {
        // Starry nocturnal harbor skyline + water reflection!
        const sky = g.createLinearGradient(0, 0, 0, 82);
        sky.addColorStop(0, "#090f20"); sky.addColorStop(1, "#182842");
        g.fillStyle = sky; g.fillRect(0, 0, 420, 82);
        for (let i = 0; i < 18; i++) {
          g.fillStyle = "rgba(255,248,220,0.45)";
          g.fillRect((i * 59 + 17) % 412, (i * 23 + 9) % 62, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
        }
        const sea = g.createLinearGradient(0, 82, 0, 152);
        sea.addColorStop(0, "#15304a"); sea.addColorStop(1, "#0b182c");
        g.fillStyle = sea; g.fillRect(0, 82, 420, 70);
        for (let wy = 90; wy < 146; wy += 12) {
          const shift = Math.sin(t * 2 + wy) * 8;
          g.fillStyle = "rgba(155,220,240,0.14)";
          g.fillRect(80 + shift, wy, 60, 2); g.fillRect(280 - shift, wy + 3, 52, 2);
        }
        if (visual === "telescope") {
          const cycle = t % 2.8;
          const lit = (cycle < 0.22) || (cycle > 0.42 && cycle < 0.64) || (cycle > 0.84 && cycle < 1.06);
          // Cutter hull silhouette + mast + brass binocular lens mask
          g.save();
          g.beginPath(); g.arc(210, 74, 66, 0, Math.PI * 2); g.clip();
          g.fillStyle = "#1d2438";
          g.beginPath(); g.moveTo(166, 86); g.lineTo(254, 86); g.lineTo(244, 100); g.lineTo(176, 100); g.closePath(); g.fill();
          g.fillStyle = "#2d3550"; g.fillRect(192, 66, 36, 20);
          g.fillStyle = "#ffbd59"; g.fillRect(198, 72, 8, 6); g.fillRect(212, 72, 8, 6);
          g.fillStyle = "#3c4768"; g.fillRect(209, 44, 2, 24);
          if (lit) {
            const bg = g.createRadialGradient(210, 52, 2, 210, 52, 42);
            bg.addColorStop(0, "#fff8cf"); bg.addColorStop(0.4, "rgba(255,209,102,0.55)"); bg.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = bg; g.beginPath(); g.arc(210, 52, 42, 0, Math.PI * 2); g.fill();
            // Shimmering water reflection
            for (let j = 0; j < 5; j++) {
              g.fillStyle = `rgba(255,224,132,${0.4 - j * 0.06})`;
              g.fillRect(196 + Math.sin(t * 7 + j) * 4, 102 + j * 5, 28 - j * 3, 2);
            }
          }
          g.restore();
          g.strokeStyle = "#8a6d4b"; g.lineWidth = 5;
          g.beginPath(); g.arc(210, 74, 67, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 1;
          g.beginPath(); g.moveTo(156, 74); g.lineTo(264, 74); g.moveTo(210, 20); g.lineTo(210, 128); g.stroke();
          g.fillStyle = "#e8dfc8"; g.font = "700 10px monospace"; g.textAlign = "center";
          g.fillText("WEST CARGO CUTTER SIGNAL", 210, 144);
        } else {
          const cycle = t % 3.2;
          const lit = (cycle < 0.72) || (cycle > 1.05 && cycle < 1.77);
          // Breakwater pier + rotating lighthouse lamp reflecting across harbor
          g.fillStyle = "#222b3f"; g.fillRect(140, 78, 140, 14);
          g.fillStyle = "#364663"; g.fillRect(194, 48, 32, 32);
          g.fillStyle = "#1b2436"; g.fillRect(188, 42, 44, 8);
          if (lit) {
            const beam = g.createRadialGradient(210, 52, 2, 210, 52, 54);
            beam.addColorStop(0, "#e6fdff"); beam.addColorStop(0.35, "rgba(145,233,237,0.55)"); beam.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = beam; g.beginPath(); g.arc(210, 52, 54, 0, Math.PI * 2); g.fill();
            g.fillStyle = "rgba(145,233,237,0.16)";
            g.beginPath(); g.moveTo(210, 52); g.lineTo(80, 24); g.lineTo(80, 82); g.closePath(); g.fill();
            g.beginPath(); g.moveTo(210, 52); g.lineTo(340, 24); g.lineTo(340, 82); g.closePath(); g.fill();
            for (let j = 0; j < 6; j++) {
              g.fillStyle = `rgba(145,233,237,${0.44 - j * 0.06})`;
              g.fillRect(192 + Math.sin(t * 6 + j) * 5, 96 + j * 6, 36 - j * 4, 2.5);
            }
          }
          g.fillStyle = "#d9eff2"; g.font = "700 10px monospace"; g.textAlign = "center";
          g.fillText("EAST OF WEST LANTERN ATOLL", 210, 144);
        }
      } else if (visual === "foghorn") {
        // Studio tape-deck 3-track pulse analyzer with live sweeping playhead!
        g.strokeStyle = "#3a4569"; g.lineWidth = 1.5; g.strokeRect(4, 4, 412, 144);
        const patterns = [
          [56, 16, 40],
          [18, 18, 18],
          [54, 54],
        ];
        const labels = ["REC A", "REC B", "REC C"];
        for (let r = 0; r < 3; r++) {
          const y = 20 + r * 40;
          const activeRec = demoIdx === r && demoTimer > 0;
          g.fillStyle = activeRec ? "#222e4e" : "#141c30";
          g.fillRect(20, y, 380, 30);
          g.strokeStyle = activeRec ? "#ffd166" : "#2f3959"; g.lineWidth = activeRec ? 1.8 : 1;
          g.strokeRect(20, y, 380, 30);
          g.fillStyle = activeRec ? "#ffd166" : "#c9bfe0";
          g.font = "700 10px monospace"; g.textAlign = "left";
          g.fillText(labels[r], 32, y + 19);
          // Status LED
          g.fillStyle = activeRec ? "#ffbd59" : "#3a4362";
          g.beginPath(); g.arc(82, y + 15, 3, 0, Math.PI * 2); g.fill();
          let bx = 128;
          for (const w of patterns[r]) {
            g.fillStyle = activeRec ? "#ffd166" : "#7fa0cc";
            g.fillRect(bx, y + 8, w, 14);
            if (activeRec) { g.fillStyle = "#fff8dc"; g.fillRect(bx, y + 8, w, 3); }
            bx += w + 14;
          }
          if (activeRec) {
            const ph = 1 - demoTimer / 1.9;
            const pxLine = 120 + ph * 260;
            g.strokeStyle = "#fff4bc"; g.lineWidth = 2;
            g.beginPath(); g.moveTo(pxLine, y + 2); g.lineTo(pxLine, y + 28); g.stroke();
          }
        }
      } else if (visual === "shutter") {
        // Optical brass shutter frame with etched grid & glowing dual sine traces
        g.strokeStyle = "rgba(116,144,196,0.16)"; g.lineWidth = 1;
        for (let x = 24; x <= 396; x += 31) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x, 136); g.stroke(); }
        for (let y = 38; y <= 134; y += 24) { g.beginPath(); g.moveTo(24, y); g.lineTo(396, y); g.stroke(); }
        const showAmber = filterBand === "both" || filterBand === "amber";
        const showCyan = filterBand === "both" || filterBand === "cyan";
        const drawGlow = (col, fn) => {
          g.save();
          fn(); g.strokeStyle = `${col}40`; g.lineWidth = 8; g.stroke();
          fn(); g.strokeStyle = col; g.lineWidth = 2.8; g.stroke();
          g.restore();
        };
        if (showAmber) {
          drawGlow("#ffbd59", () => {
            g.beginPath();
            for (let x = 24; x <= 396; x += 5) {
              const y = 88 + Math.sin(x * 0.045 - t * 3.2) * 30;
              if (x === 24) g.moveTo(x, y); else g.lineTo(x, y);
            }
          });
        }
        if (showCyan) {
          drawGlow("#91e9ed", () => {
            g.beginPath();
            for (let x = 24; x <= 396; x += 5) {
              const y = 82 + Math.sin(x * 0.022 + t * 1.4) * 26;
              if (x === 24) g.moveTo(x, y); else g.lineTo(x, y);
            }
          });
        }
        const tint = filterBand === "amber" ? "#ffbd59" : filterBand === "cyan" ? "#91e9ed" : "#f9f0db";
        g.strokeStyle = tint; g.lineWidth = 2; g.strokeRect(10, 32, 400, 108);
        g.fillStyle = tint; g.font = "700 10.5px monospace"; g.textAlign = "center";
        g.fillText(filterBand === "both" ? "COMBINED LAMP TRACE (2 SIGNALS)"
          : filterBand === "amber" ? "AMBER FILTER: BUS TIMING LOOP" : "CYAN FILTER: BUREAU CONTROL DATA", 210, 21);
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
