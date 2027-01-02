/* Beam routing for Mirror Court. Coordinates are cells on the service panel. */
"use strict";

window.CityOptics = (() => {
  const stages = [
    { band: "Amber", color: "#ffd08c", target: [6, 4], mirrors: [[2, 2], [2, 4]] },
    { band: "Cyan", color: "#91e9ed", target: [5, 1], mirrors: [[2, 2], [2, 4], [5, 4]], shutter: [6, 4] },
  ];

  function trace(stage, mirrors) {
    let x = 0, y = 2, dx = 1, dy = 0;
    const points = [[x, y]];
    // No valid path can visit more than four directions in each of the 35 cells.
    for (let i = 0; i < 140; i++) {
      x += dx;
      y += dy;
      points.push([x, y]);
      if (x === stage.target[0] && y === stage.target[1]) return { points, connected: true };
      if (x < 0 || x > 6 || y < 0 || y > 4 || (x === stage.shutter?.[0] && y === stage.shutter?.[1])) break;
      const mirror = stage.mirrors.findIndex(([mx, my]) => mx === x && my === y);
      if (mirror >= 0) [dx, dy] = mirrors[mirror] ? [dy, dx] : [-dy, -dx];
    }
    return { points, connected: false };
  }

  function draw(canvas, stage, mirrors) {
    const c = canvas.getContext("2d");
    const stepX = (canvas.width - 88) / 6;
    const stepY = (canvas.height - 70) / 4;
    const px = (x) => 44 + x * stepX;
    const py = (y) => 35 + y * stepY;
    c.fillStyle = "#151b2e";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.strokeStyle = "#394058"; c.lineWidth = 1;
    for (let x = 0; x < 7; x++) {
      c.beginPath(); c.moveTo(px(x), py(0)); c.lineTo(px(x), py(4)); c.stroke();
    }
    for (let y = 0; y < 5; y++) {
      c.beginPath(); c.moveTo(px(0), py(y)); c.lineTo(px(6), py(y)); c.stroke();
    }
    if (stage.shutter) {
      c.fillStyle = "#90536f"; c.fillRect(px(stage.shutter[0]) - 12, py(stage.shutter[1]) - 12, 24, 24);
      c.fillStyle = "#e4a8ba"; c.fillRect(px(stage.shutter[0]) - 8, py(stage.shutter[1]) - 3, 16, 6);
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
    c.font = "700 15px sans-serif"; c.textAlign = "center";
    c.fillText("Emitter", px(0), py(2) + 30);
    c.fillText("Receiver", px(tx), py(ty) + 31);
    stage.mirrors.forEach(([x, y], i) => {
      const flip = mirrors[i] ? 1 : -1;
      const mx = px(x), my = py(y);
      c.fillStyle = "#252c47"; c.fillRect(mx - 15, my - 15, 30, 30);
      c.strokeStyle = "#f6e7cb"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(mx - 9, my - 9 * flip); c.lineTo(mx + 9, my + 9 * flip); c.stroke();
      c.fillStyle = "#f6e7cb"; c.fillText(String(i + 1), mx + 24, my - 9);
    });
    return beam.connected;
  }

  return { stages, trace, draw };
})();
