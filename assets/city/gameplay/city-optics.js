/* Beam routing for Mirror Court — brass-and-slate optical service bench.
 * Coordinates are cells on an 8x5 service panel.
 */
"use strict";

window.CityOptics = (() => {
  const COLS = 8, ROWS = 5;
  const stages = [
    { band: "Amber", color: "#ffd08c", target: [7, 0], mirrors: [[2, 2], [2, 4], [5, 4], [5, 0]], shutters: [[4, 2], [6, 4]] },
    { band: "Cyan", color: "#91e9ed", target: [7, 4], mirrors: [[2, 2], [2, 0], [6, 0], [6, 3], [4, 3], [4, 4]], shutters: [[4, 2], [5, 2], [2, 3]] },
  ];

  function trace(stage, mirrors) {
    let x = 0, y = 2, dx = 1, dy = 0;
    const points = [[x, y]];
    const shutters = stage.shutters || (stage.shutter ? [stage.shutter] : []);
    // No valid path can visit more than four directions in each of the 40 cells.
    for (let i = 0; i < 160; i++) {
      x += dx;
      y += dy;
      points.push([x, y]);
      if (x === stage.target[0] && y === stage.target[1]) return { points, connected: true };
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS || shutters.some(([sx, sy]) => sx === x && sy === y)) break;
      const mirror = stage.mirrors.findIndex(([mx, my]) => mx === x && my === y);
      if (mirror >= 0) [dx, dy] = mirrors[mirror] ? [dy, dx] : [-dy, -dx];
    }
    return { points, connected: false };
  }

  function draw(canvas, stage, mirrors) {
    const c = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const stepX = (w - 96) / (COLS - 1);
    const stepY = (h - 74) / (ROWS - 1);
    const px = (x) => 48 + x * stepX;
    const py = (y) => 37 + y * stepY;

    // Brushed slate optical bench surface & border bezel
    const bg = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.65);
    bg.addColorStop(0, "#1c243d");
    bg.addColorStop(1, "#101425");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#485378"; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8);
    c.strokeStyle = `${stage.color}38`; c.lineWidth = 1; c.strokeRect(8, 8, w - 16, h - 16);
    for (const [bx, by] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) {
      c.fillStyle = "#6c7699"; c.beginPath(); c.arc(bx, by, 3.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#121626"; c.fillRect(bx - 1, by - 1, 2, 2);
    }

    // Etched rail grid & node intersections
    c.strokeStyle = "rgba(116, 132, 174, 0.22)"; c.lineWidth = 1;
    for (let x = 0; x < COLS; x++) {
      c.beginPath(); c.moveTo(px(x), py(0)); c.lineTo(px(x), py(ROWS - 1)); c.stroke();
    }
    for (let y = 0; y < ROWS; y++) {
      c.beginPath(); c.moveTo(px(0), py(y)); c.lineTo(px(COLS - 1), py(y)); c.stroke();
    }
    c.fillStyle = "rgba(180, 198, 232, 0.26)";
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        c.fillRect(px(x) - 1.5, py(y) - 1.5, 3, 3);
      }
    }

    // Armored optical shutters with hazard strips & red lock LEDs
    const shutters = stage.shutters || (stage.shutter ? [stage.shutter] : []);
    for (const [sx, sy] of shutters) {
      const mx = px(sx), my = py(sy);
      c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(mx - 12, my - 10, 28, 26);
      c.fillStyle = "#4d2a3d"; c.fillRect(mx - 14, my - 13, 28, 26);
      c.strokeStyle = "#a35e7b"; c.lineWidth = 1.6; c.strokeRect(mx - 14, my - 13, 28, 26);
      c.fillStyle = "#2b1622"; c.fillRect(mx - 10, my - 4, 20, 8);
      c.fillStyle = "#ff7696"; c.fillRect(mx - 8, my - 2, 16, 4);
      c.fillStyle = "#ff4e6a"; c.beginPath(); c.arc(mx + 9, my - 8, 2, 0, Math.PI * 2); c.fill();
    }

    // Multi-pass glowing optical beam (outer bloom + saturated core + hot filament)
    const beam = trace(stage, mirrors);
    const traceBeam = () => {
      c.beginPath();
      beam.points.forEach(([x, y], i) => i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y)));
    };
    c.save();
    c.lineCap = "round"; c.lineJoin = "round";
    traceBeam(); c.strokeStyle = `${stage.color}2e`; c.lineWidth = 13; c.stroke();
    traceBeam(); c.strokeStyle = `${stage.color}88`; c.lineWidth = 6.5; c.stroke();
    traceBeam(); c.strokeStyle = stage.color; c.lineWidth = 3.2; c.stroke();
    traceBeam(); c.strokeStyle = "#ffffff"; c.globalAlpha = 0.72; c.lineWidth = 1.1; c.stroke();
    c.restore();

    // Reflection starbursts strictly at mirror bounce intersections
    for (let i = 1; i < beam.points.length - 1; i++) {
      const [bx, by] = beam.points[i];
      if (!stage.mirrors.some(([mx, my]) => mx === bx && my === by)) continue;
      const mx = px(bx), my = py(by);
      const rg = c.createRadialGradient(mx, my, 1, mx, my, 16);
      rg.addColorStop(0, "#ffffff"); rg.addColorStop(0.35, stage.color); rg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = rg; c.beginPath(); c.arc(mx, my, 16, 0, Math.PI * 2); c.fill();
    }

    // Emitter housing & lens glow
    const ex = px(0), ey = py(2);
    const eg = c.createRadialGradient(ex + 6, ey, 2, ex + 6, ey, 26);
    eg.addColorStop(0, `${stage.color}88`); eg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = eg; c.beginPath(); c.arc(ex + 6, ey, 26, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#262d48"; c.fillRect(ex - 14, ey - 12, 26, 24);
    c.strokeStyle = stage.color; c.lineWidth = 2; c.strokeRect(ex - 14, ey - 12, 26, 24);
    c.fillStyle = stage.color; c.fillRect(ex + 7, ey - 7, 7, 14);
    c.fillStyle = "#fffaf0"; c.fillRect(ex + 10, ey - 4, 4, 8);

    // Receiver photodiode socket (lights emerald/white when connected!)
    const [tx, ty] = stage.target;
    const rx = px(tx), ry = py(ty);
    const rCol = beam.connected ? "#d4ee91" : stage.color;
    const rGlow = c.createRadialGradient(rx, ry, 2, rx, ry, beam.connected ? 32 : 18);
    rGlow.addColorStop(0, `${rCol}${beam.connected ? "aa" : "44"}`);
    rGlow.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = rGlow; c.beginPath(); c.arc(rx, ry, beam.connected ? 32 : 18, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#1c233a"; c.fillRect(rx - 15, ry - 14, 30, 28);
    c.strokeStyle = rCol; c.lineWidth = beam.connected ? 2.8 : 2; c.strokeRect(rx - 15, ry - 14, 30, 28);
    c.fillStyle = beam.connected ? "#d4ee91" : "#3a4566";
    c.beginPath(); c.arc(rx, ry, 6.5, 0, Math.PI * 2); c.fill();
    if (beam.connected) {
      c.fillStyle = "#fffef0"; c.beginPath(); c.arc(rx, ry, 3, 0, Math.PI * 2); c.fill();
    }

    // Labels
    c.fillStyle = stage.color;
    c.font = "bold 11px monospace"; c.textAlign = "center";
    c.fillText(`${stage.band.toUpperCase()} EMIT`, ex + 2, ey + 28);
    c.fillStyle = rCol;
    c.fillText(beam.connected ? "LOCKED ✓" : "RECEIVER", rx - 4, ty === 0 ? ry + 28 : ry - 20);

    // Beveled angled prism mirrors with numbered brass badge tabs
    stage.mirrors.forEach(([x, y], i) => {
      const flip = mirrors[i] ? 1 : -1;
      const mx = px(x), my = py(y);
      c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(mx - 13, my - 11, 30, 30);
      c.fillStyle = "#222944"; c.fillRect(mx - 15, my - 15, 30, 30);
      c.strokeStyle = "#6e7aa8"; c.lineWidth = 1.6; c.strokeRect(mx - 15, my - 15, 30, 30);
      c.fillStyle = "#161b2e"; c.fillRect(mx - 11, my - 11, 22, 22);
      // Mirror metallic back + bright reflective face
      c.strokeStyle = "#7a5e48"; c.lineWidth = 5;
      c.beginPath(); c.moveTo(mx - 9, my - 9 * flip); c.lineTo(mx + 9, my + 9 * flip); c.stroke();
      c.strokeStyle = "#f9ecd2"; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(mx - 8, my - 8 * flip); c.lineTo(mx + 8, my + 8 * flip); c.stroke();
      // Number badge tab
      c.fillStyle = "#171428"; c.beginPath(); c.arc(mx + 18, my - 12, 8, 0, Math.PI * 2); c.fill();
      c.strokeStyle = stage.color; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = "#f9f0db"; c.font = "bold 9px monospace"; c.textAlign = "center";
      c.fillText(String(i + 1), mx + 18, my - 9);
    });
    return beam.connected;
  }

  return { stages, trace, draw };
})();
