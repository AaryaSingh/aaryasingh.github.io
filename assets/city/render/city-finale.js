/* Inspector Mute's tower scene. All coordinates are in world space. */
"use strict";

window.CityFinale = (() => {
  const TAU = 2 * Math.PI;
  const BLAST_PALETTE = ["#fff0b6", "#ffcc75", "#ff8ca8", "#e876aa", "#a6e8ed"];
  const SMOKE_PALETTE = ["#423657", "#5b4766", "#775b76"];
  const HOLD = 1.85;
  const DURATION = 2.15;
  const clamp = (n) => Math.max(0, Math.min(1, n));

  function stage(tower) {
    return { x: tower.x + 72, y: tower.y + 70 };
  }

  function beginBlast(actor, reduced) {
    const shards = Array.from({ length: reduced ? 0 : 32 }, (_, i) => ({
      angle: i * 2.399963,
      speed: 92 + ((i * 53) % 155),
      size: 2 + (i % 4),
      delay: (i % 5) * 0.022,
      life: 0.66 + (i % 7) * 0.11,
      color: BLAST_PALETTE[i % BLAST_PALETTE.length],
    }));
    return { actor, reduced, shards, elapsed: 0, hold: reduced ? 0.68 : HOLD };
  }

  function drawInspector(ctx, art, actor, options = {}) {
    const { angle = 0, scale = 1, alpha = 1 } = options;
    const sprite = art.inspector();
    ctx.save();
    ctx.translate(Math.round(actor.x), Math.round(actor.y));
    if (angle) ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.globalAlpha *= alpha;
    ctx.drawImage(sprite, -23, -53, 46, 57);
    ctx.restore();
  }

  function star(ctx, x, y, radius, color) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = i * TAU / 16;
      const r = i % 2 ? radius * 0.31 : radius;
      ctx.lineTo(Math.round(x + Math.cos(angle) * r), Math.round(y + Math.sin(angle) * r));
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function flightY(originY, progress) {
    return originY - progress * 183 - Math.sin(progress * Math.PI) * 54;
  }

  function drawBlast(ctx, art, blast) {
    const { elapsed: t, actor, reduced } = blast;
    if (t > DURATION) return;
    const x = actor.x;
    const y = actor.y - 24;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const ringTime = clamp(t / 0.9);
    const ringSize = 22 + (1 - (1 - ringTime) ** 2) * (reduced ? 64 : 168);
    ctx.globalAlpha = (1 - ringTime) * (reduced ? 0.56 : 0.85);
    ctx.strokeStyle = "#ffe0aa";
    ctx.lineWidth = reduced ? 3 : 4 + 6 * (1 - ringTime);
    ctx.beginPath();
    ctx.ellipse(x, y + 20, ringSize, ringSize * 0.38, 0, 0, TAU);
    ctx.stroke();

    const smokeCount = reduced ? 5 : 13;
    for (let i = 0; i < smokeCount; i++) {
      const smoke = clamp((t - (i % 4) * 0.046) / 1.48);
      if (smoke >= 1 || smoke <= 0) continue;
      const angle = i * TAU / smokeCount;
      const spread = 13 + (1 - (1 - smoke) ** 2) * (reduced ? 33 : 91);
      const sx = Math.round(x + Math.cos(angle) * spread);
      const sy = Math.round(y + Math.sin(angle) * spread * 0.66 - smoke * 31);
      const size = (9 + i % 3 * 3) * (1 + smoke * 0.88);
      ctx.globalAlpha = (1 - smoke) * 0.82;
      ctx.fillStyle = SMOKE_PALETTE[i % SMOKE_PALETTE.length];
      ctx.fillRect(sx - size, sy - size * 0.55, size * 2, size * 1.1);
      ctx.fillRect(sx - size * 0.62, sy - size, size * 1.24, size * 2);
    }

    if (!reduced) {
      const flight = clamp((t - 0.035) / 1.52);
      for (let i = 5; i >= 1; i--) {
        const past = (t - 0.035 - i * 0.053) / 1.52;
        if (past <= 0 || past >= 1) continue;
        const px = Math.round(x + past * 132);
        const py = Math.round(flightY(y, past));
        const width = 6 + i * 3;
        ctx.globalAlpha = (1 - i / 6) * (1 - past * 0.7) * 0.76;
        ctx.fillStyle = i <= 2 ? "#ffd178" : "#b085a5";
        ctx.fillRect(px - width / 2, py - 2, width, 5);
        ctx.fillRect(px - 3, py - width / 2, 6, width);
      }
      if (flight < 1) {
        const sx = actor.x + flight * 132;
        const sy = flightY(actor.y, flight);
        ctx.globalAlpha = 1;
        drawInspector(ctx, art, { x: sx, y: sy },
          { angle: flight * 5.9, scale: 1 + Math.sin(flight * Math.PI) * 0.1 - flight * 0.84, alpha: 1 - flight ** 3 });
      } else if (t < 2.02) {
        ctx.globalAlpha = 1 - clamp((t - 1.58) / 0.44);
        star(ctx, actor.x + 132, actor.y - 183, 14 + Math.sin((t - 1.52) * Math.PI / 0.55) * 8, "#fff4ca");
      }

      for (const shard of blast.shards) {
        const age = t - shard.delay;
        if (age < 0 || age > shard.life) continue;
        const a = 1 - age / shard.life;
        const dx = Math.cos(shard.angle) * shard.speed * age;
        const dy = Math.sin(shard.angle) * shard.speed * age * 0.69 + age * age * 28;
        ctx.globalAlpha = a * 0.92;
        ctx.fillStyle = shard.color;
        ctx.fillRect(Math.round(x + dx), Math.round(y + dy), Math.ceil(shard.size * a), Math.ceil(shard.size * a + 1));
      }
    }

    const flare = clamp(t / (reduced ? 0.3 : 0.46));
    if (flare < 1) {
      const scale = (reduced ? 46 : 112) * (0.35 + Math.sin(flare * Math.PI * 0.75));
      ctx.globalAlpha = (1 - flare) * (reduced ? 0.52 : 0.97);
      star(ctx, x, y, scale, "#ff8cb5");
      star(ctx, x, y, scale * 0.71, "#ffd178");
      star(ctx, x, y, scale * 0.41, "#fff5d1");
    }
    ctx.restore();
  }

  return { stage, beginBlast, drawInspector, drawBlast, duration: DURATION };
})();
