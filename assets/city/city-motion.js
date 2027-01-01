/* Player effects and vehicle contact in world coordinates. */
"use strict";

window.CityMotion = (() => {
  const TRAIL_COLORS = { spring: "#d4ee91", dash: "#ff85bc", sync: "#fff1a4", jet: "#79d8f0" };
  const TRAIL_LIFE = 0.38;
  const MAX_SAMPLES = 16;

  function ageTrail(trail, dt) {
    for (const sample of trail) sample.age += dt;
    while (trail.length && trail[0].age >= TRAIL_LIFE) trail.shift();
  }

  function sampleTrail(trail, player, kind) {
    const last = trail[trail.length - 1];
    if (last?.kind === kind && (last.age < 0.025 ||
        Math.hypot(player.x - last.x, player.y - last.y, player.z - last.z) < 4)) return;
    if (trail.length === MAX_SAMPLES) trail.shift();
    trail.push({ x: player.x, y: player.y, z: player.z, facing: player.facing, kind, age: 0 });
  }

  function drawTrail(ctx, trail, player, kind, drawEcho) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < trail.length; i++) {
      const sample = trail[i];
      const next = trail[i + 1] || (sample.kind === kind ? player : null);
      const grounded = sample.kind === "spring" && sample.z < 1;
      const alpha = (1 - sample.age / TRAIL_LIFE) ** 1.4 * (grounded ? 0.42 : 1);
      const color = TRAIL_COLORS[sample.kind];
      const y = sample.y - sample.z - 3;
      if (next && (!next.kind || sample.kind === next.kind)) {
        const nextY = next.y - next.z - 3;
        for (const offset of [-4, 4]) {
          ctx.beginPath();
          ctx.moveTo(sample.x + offset, y);
          ctx.lineTo(next.x + offset, nextY);
          ctx.globalAlpha = alpha * 0.24;
          ctx.lineWidth = 6;
          ctx.strokeStyle = color;
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.82;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      if (drawEcho && !grounded && i % 3 === 0 && sample.age > 0.055) {
        ctx.globalAlpha = alpha * 0.27;
        drawEcho(sample, color);
      }
      if (i % 2 === 0) {
        ctx.globalAlpha = alpha * 0.7;
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(sample.x + (i % 4 ? 7 : -9)), Math.round(y + 4 + sample.age * 12), 2, 2);
      }
    }
    ctx.restore();
  }

  // Resolve a circle against a vehicle's rotated footprint, including overlap at touchdown.
  function vehicleContact(entity, radius, obstacle, halfLength, halfWidth, angle = 0) {
    const dx = entity.x - obstacle.x, dy = entity.y - obstacle.y;
    if (Math.abs(dx) > halfLength + halfWidth + radius || Math.abs(dy) > halfLength + halfWidth + radius) return null;
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const x = dx * cosine + dy * sine, y = -dx * sine + dy * cosine;
    const px = x - Math.max(-halfLength, Math.min(halfLength, x));
    const py = y - Math.max(-halfWidth, Math.min(halfWidth, y));
    const distance = Math.hypot(px, py);
    if (distance >= radius) return null;
    let nx, ny, depth;
    if (distance > 0) {
      nx = px / distance; ny = py / distance; depth = radius - distance;
    } else if (halfLength - Math.abs(x) < halfWidth - Math.abs(y)) {
      nx = x >= 0 ? 1 : -1; ny = 0; depth = halfLength - Math.abs(x) + radius;
    } else {
      nx = 0; ny = y >= 0 ? 1 : -1; depth = halfWidth - Math.abs(y) + radius;
    }
    const worldX = nx * cosine - ny * sine, worldY = nx * sine + ny * cosine;
    entity.x += worldX * (depth + 0.1);
    entity.y += worldY * (depth + 0.1);
    return { x: worldX, y: worldY };
  }

  return { ageTrail, sampleTrail, drawTrail, vehicleContact };
})();
