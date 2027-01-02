/* Pirate Radio City postcard sleeve canvas renderer. */
"use strict";

window.CitySleeve = (() => {
  const FONT = "'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";

  function render(opts) {
    const {
      canvas, WORLD, CANAL_Y, ISLANDS, ROADS, BUILDINGS,
      TOWER, STEM_DISTRICTS, FIELD_TAPES, BPM,
      state, capturedCount, tapeCount, elements,
    } = opts;
    if (!canvas) return;
    const g = canvas.getContext("2d");
    const CW = 640, CH = 640;
    const bg = g.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, "#100d20");
    bg.addColorStop(0.58, "#22193e");
    bg.addColorStop(1, "#0b1424");
    g.fillStyle = bg;
    g.fillRect(0, 0, CW, CH);

    const mx = 70, my = 112, mw = 500, mh = 360;
    g.fillStyle = "rgba(10, 8, 22, 0.78)";
    g.fillRect(mx, my, mw, mh);
    g.strokeStyle = "rgba(249,240,219,0.28)";
    g.lineWidth = 1.5;
    g.strokeRect(mx, my, mw, mh);

    const sx = mw / WORLD.w, sy = mh / WORLD.h;
    g.fillStyle = "rgba(121,216,240,0.2)";
    g.fillRect(mx, my + CANAL_Y * sy, mw, (WORLD.h - CANAL_Y) * sy);
    g.fillStyle = "rgba(110,165,140,0.22)";
    for (const isl of ISLANDS) g.fillRect(mx + isl.x * sx, my + isl.y * sy, isl.w * sx, isl.h * sy);
    g.fillStyle = "rgba(255,255,255,0.06)";
    for (const r of ROADS) g.fillRect(mx + r.x * sx, my + r.y * sy, r.w * sx, r.h * sy);
    g.fillStyle = "rgba(162,147,171,0.18)";
    for (const b of BUILDINGS) g.fillRect(mx + b.x * sx, my + b.y * sy, b.w * sx, b.h * sy);

    const tx = mx + TOWER.x * sx, ty = my + TOWER.y * sy;
    for (const d of STEM_DISTRICTS) {
      const bx = mx + d.booth.x * sx, by = my + d.booth.y * sy;
      if (state.captured[d.stem]) {
        g.beginPath();
        g.moveTo(tx, ty);
        g.lineTo(bx, by);
        g.strokeStyle = d.color;
        g.lineWidth = 2.2;
        g.stroke();
      }
      g.beginPath();
      g.arc(bx, by, state.captured[d.stem] ? 7 : 4.5, 0, Math.PI * 2);
      g.fillStyle = state.captured[d.stem] ? d.color : "rgba(255,255,255,0.2)";
      g.fill();
    }
    for (const t of FIELD_TAPES) {
      if (state.tapes[t.id]) {
        g.fillStyle = t.color;
        g.fillRect(mx + t.x * sx - 2, my + t.y * sy - 2, 4, 4);
      }
    }
    g.beginPath();
    g.arc(tx, ty, 8.5, 0, Math.PI * 2);
    g.fillStyle = state.broadcasted ? "#ff85bc" : "#f9f0db";
    g.fill();

    g.fillStyle = "#bdb2cc";
    g.font = `12px ${FONT}`;
    g.fillText("00.00 FM · PIRATE RADIO CITY", 70, 80);
    g.fillText(`${BPM} BPM · ${state.shimmer ? "SIDE C SHIMMER" : "SIDE B MINOR"}`, 392, 80);
    g.fillStyle = "#f9f0db";
    g.font = `44px ${FONT}`;
    g.fillText("Midnight Broadcast", 70, 524);

    let bx = 70;
    for (const d of STEM_DISTRICTS) {
      const cap = !!state.captured[d.stem];
      g.fillStyle = cap ? d.color : "rgba(255,255,255,0.1)";
      g.fillRect(bx, 550, 74, 6);
      g.fillStyle = cap ? "#f9f0db" : "#786d8a";
      g.font = `10.5px ${FONT}`;
      g.fillText(`${d.label}${cap && state.ranks[d.stem] ? " " + state.ranks[d.stem] : ""}`, bx, 576);
      bx += 86;
    }
    g.fillStyle = "#bdb2cc";
    g.font = `11px ${FONT}`;
    g.fillText(`RELAYS: ${capturedCount}/${STEM_DISTRICTS.length}  ·  FIELD TAPES: ${tapeCount}/${FIELD_TAPES.length}  ·  ${state.broadcasted ? "ON AIR" : "TUNING"}`, 70, 610);

    if (elements.dropBtn) elements.dropBtn.hidden = !state.broadcasted;
    if (elements.clashBtn) elements.clashBtn.hidden = !state.broadcasted;
    if (elements.caption) {
      let caption = state.evidenceAired
        ? "The broadcast exposed the Bureau's shutdown order."
        : state.secretFound
        ? `Includes Side C cassette & ${tapeCount}/${FIELD_TAPES.length} field recordings.`
        : `${tapeCount}/${FIELD_TAPES.length} field tapes found · secret Side C tape hides north of Clocktower.`;
      if (state.broadcasted && !state.hasJetpack) {
        caption += " Collect your jetpack at Springstep Kicks.";
      }
      elements.caption.textContent = caption;
    }
  }

  return { render };
})();
