/* Beam routing for Mirror Court. Coordinates are cells on an 8x5 service panel. */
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
    const stepX = (canvas.width - 88) / (COLS - 1);
    const stepY = (canvas.height - 70) / (ROWS - 1);
    const px = (x) => 44 + x * stepX;
    const py = (y) => 35 + y * stepY;
    c.fillStyle = "#151b2e";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.strokeStyle = "#394058"; c.lineWidth = 1;
    for (let x = 0; x < COLS; x++) {
      c.beginPath(); c.moveTo(px(x), py(0)); c.lineTo(px(x), py(ROWS - 1)); c.stroke();
    }
    for (let y = 0; y < ROWS; y++) {
      c.beginPath(); c.moveTo(px(0), py(y)); c.lineTo(px(COLS - 1), py(y)); c.stroke();
    }
    const shutters = stage.shutters || (stage.shutter ? [stage.shutter] : []);
    for (const [sx, sy] of shutters) {
      c.fillStyle = "#90536f"; c.fillRect(px(sx) - 12, py(sy) - 12, 24, 24);
      c.fillStyle = "#e4a8ba"; c.fillRect(px(sx) - 8, py(sy) - 3, 16, 6);
    }
    const beam = trace(stage, mirrors);
    c.strokeStyle = stage.color; c.lineWidth = 4;
    c.beginPath();
    beam.points.forEach(([x, y], i) => i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y)));
    c.stroke();
    c.fillStyle = stage.color; c.fillRect(px(0) - 10, py(2) - 8, 20, 16);
    const [tx, ty] = stage.target;
    c.strokeRect(px(tx) - 13, py(ty) - 12, 26, 24);
    c.fillStyle = stage.color;
    c.font = "700 13px sans-serif"; c.textAlign = "center";
    c.fillText("Emitter", px(0), py(2) + 28);
    c.fillText("Receiver", px(tx), ty === 0 ? py(ty) + 28 : py(ty) - 19);
    stage.mirrors.forEach(([x, y], i) => {
      const flip = mirrors[i] ? 1 : -1;
      const mx = px(x), my = py(y);
      c.fillStyle = "#252c47"; c.fillRect(mx - 14, my - 14, 28, 28);
      c.strokeStyle = "#f6e7cb"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(mx - 8, my - 8 * flip); c.lineTo(mx + 8, my + 8 * flip); c.stroke();
      c.fillStyle = "#f6e7cb"; c.fillText(String(i + 1), mx + 22, my - 8);
    });
    return beam.connected;
  }

  return { stages, trace, draw };
})();