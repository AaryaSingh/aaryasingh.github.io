/* Pirate Radio City rhythm encounters — thin DOM/Canvas adapter over
 * CityTunerConfig (data) and CityTunerEngine (timing, latency & scoring).
 */
"use strict";

window.createCityTuner = ({ audio, rgba, onFinish, config = window.CityTunerConfig, getLatencyOffsetSec = () => 0 }) => {
  const { BEAT } = window.PIRATE_CONSTS;
  const BAR = BEAT * 4;
  const engine = window.CityTunerEngine;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (id) => document.getElementById(id);
  const canvas = $("tuner-canvas");
  const tctx = canvas.getContext("2d");
  const portrait = $("tuner-portrait");
  const portraitCtx = portrait?.getContext("2d");
  const card = document.querySelector(".tuner-card");
  const pads = document.querySelectorAll("#tuner-pads button");
  const overlay = $("tuner-overlay");
  const phraseTrack = $("tuner-phrases");
  if (portraitCtx) portraitCtx.imageSmoothingEnabled = false;

  let tw = 420, th = 270, dpr = 1;
  let tune = null;
  let lastTunerAccText = "";
  let lastTunerComboText = "";
  let lastTunerBarPct = -1;
  let lastPhase = -2;
  let lanePops = [];

  function currentLatency() {
    const manualSec = Number(getLatencyOffsetSec?.()) || 0;
    return engine.computeAudioLatency(audio, config, manualSec);
  }

  function resize(pixelRatio = dpr) {
    dpr = pixelRatio;
    const bounds = canvas.getBoundingClientRect();
    tw = Math.max(300, Math.round(bounds.width || 420));
    th = Math.max(200, Math.round(bounds.height || 270));
    canvas.width = Math.round(tw * dpr);
    canvas.height = Math.round(th * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tctx.imageSmoothingEnabled = false;
  }

  function start({ modeId, district, chart, heading, title, status, goal, speaker, feedback, skirmish = null, overrides = null }) {
    const speakerName = speaker === "vale" ? "Clerk Vale" : "Inspector Mute";
    tune = engine.createSession({
      modeId, district, chart, config, overrides, speakerName, skirmish, feedback,
    });
    const boss = tune.boss;
    card?.classList.toggle("clash-mode", boss);
    card?.classList.remove("enemy-turn");
    if (boss && portraitCtx && window.CityArt?.portrait) {
      portraitCtx.clearRect(0, 0, 32, 32);
      portraitCtx.drawImage(window.CityArt.portrait(speaker), 0, 0, 32, 32);
    }
    portrait.hidden = !boss;
    phraseTrack.hidden = !boss;
    phraseTrack.replaceChildren();
    for (const [i, phase] of (chart.phases || []).entries()) {
      if (phase.round && !phase.enemy) continue;
      const segment = document.createElement("span");
      segment.dataset.phase = String(i);
      segment.textContent = phase.round?.name || (phase.enemy ? "Listen" : "Answer");
      segment.classList.toggle("bureau-phrase", phase.enemy);
      phraseTrack.append(segment);
    }
    $("prompt").hidden = true;
    $("dialogue").hidden = true;
    overlay.hidden = false;
    $("tuner-district").textContent = heading;
    $("tuner-title").textContent = title;
    $("tuner-title").style.color = district.color;
    $("tuner-status").textContent = status;
    $("tuner-goal").textContent = goal;
    $("tuner-bar").style.background = district.color;
    lastTunerAccText = "";
    lastTunerComboText = "";
    lastTunerBarPct = -1;
    lastPhase = -2;
    lanePops = [];
    resize();
  }

  function startRelay(district, bestRank) {
    const cfg = engine.resolveModeConfig("relay", config);
    const startTime = audio.nextBarTime(BAR + cfg.countInLeadSec);
    const chart = audio.getStemChart(district.stem, startTime, cfg.totalBars || 4);
    const minPct = Math.round(cfg.passing * 100);
    start({
      modeId: "relay",
      district,
      chart,
      heading: `${district.relayLabel} · ${district.boothLabel} · BAR ${chart.startBar + 1}/${window.PIRATE_CONSTS.LOOP_BARS}`,
      title: `${district.label} — ${district.name}`,
      status: "Press the key or pad when the note reaches the line.",
      goal: bestRank ? `Best rank · ${bestRank}` : `Get at least ${minPct}% accuracy to add this track.`,
      feedback: "GET READY",
    });
  }

  function startMarathon() {
    const cfg = engine.resolveModeConfig("marathon", config);
    const startTime = audio.nextBarTime(BAR + cfg.countInLeadSec);
    const chart = engine.buildMarathonChart(
      startTime, BEAT, config.patterns.marathonStems, config.patterns.marathonPatterns, cfg
    );
    const minPct = Math.round(cfg.passing * 100);
    start({
      modeId: "marathon",
      district: { stem: "dancefloor", color: "#ff85bc" },
      chart,
      heading: "SKYLINE DANCEFLOOR · 12-BAR AFTERPARTY MIX",
      title: "Full-City Encore Set",
      status: "All six relays locked on the terrace! Ride all 12 bars straight through.",
      goal: `Score at least ${minPct}% for an encore clear — aim for S rank!`,
      feedback: "DROP IN",
    });
  }

  function startClash() {
    const cfg = engine.resolveModeConfig("clash", config);
    const startTime = audio.nextBarTime(BAR + cfg.countInLeadSec);
    const chart = engine.buildCallResponseChart(
      startTime, BEAT, config.patterns.broadcastRiffs, config.patterns.broadcastRounds, cfg
    );
    const minPct = Math.round(cfg.passing * 100);
    start({
      modeId: "clash",
      district: { stem: "lead", color: config.colors.bureau },
      chart,
      heading: "00.00 FM SPIRE · FINAL SIGNAL CLASH",
      title: "Inspector Mute",
      status: "Six escalating calls with blackouts and lane shifts—hold tight through Overload!",
      goal: `Score at least ${minPct}% to keep all six relays on the air.`,
      speaker: "mute",
      feedback: "LISTEN TO MUTE",
    });
  }

  function startSkirmish(entry) {
    const cfg = engine.resolveModeConfig("skirmish", config);
    const startTime = audio.nextBarTime(BAR + cfg.countInLeadSec);
    const chart = engine.buildCallResponseChart(startTime, BEAT, config.patterns.valeRiffs, [], cfg);
    const minPct = Math.round(cfg.passing * 100);
    start({
      modeId: "skirmish",
      district: { stem: entry.quest.stem, color: config.colors.bureau },
      chart,
      heading: "DEAD AIR BUREAU · SKIRMISH",
      title: "Clerk Vale",
      status: "Listen during amber Bureau bars, then answer back on Pirate bars.",
      goal: `Score at least ${minPct}% to disable Vale's jammer.`,
      speaker: "vale",
      feedback: "LISTEN TO VALE",
      skirmish: entry,
    });
  }

  function startProtocol(entry) {
    const cfg = engine.resolveModeConfig("protocol", config);
    const startTime = audio.nextBarTime(BAR + cfg.countInLeadSec);
    const chart = engine.buildCallResponseChart(
      startTime, BEAT, config.patterns.protocolRiffs, config.patterns.protocolRounds, cfg
    );
    const minPct = Math.round(cfg.passing * 100);
    start({
      modeId: "protocol",
      district: { stem: entry.quest.stem, color: config.colors.bureau },
      chart,
      heading: "CONTROL ANNEX · DEAD AIR PROTOCOL",
      title: "Inspector Mute",
      status: "Watch each call. Blackout shortens the preview. Frequency shift moves the answer lanes.",
      goal: `Score at least ${minPct}% across the four phases.`,
      speaker: "mute",
      feedback: "LISTEN TO MUTE",
      skirmish: entry,
    });
  }

  function close() {
    tune = null;
    lanePops = [];
    overlay.hidden = true;
    card?.classList.remove("clash-mode", "enemy-turn");
    portrait.hidden = true;
    for (const pad of pads) pad.classList.remove("held");
  }

  function pressLane(lane) {
    if (!tune) return;
    const btn = pads[lane];
    if (btn) btn.classList.add("held");
    const lat = currentLatency();
    const nowEff = engine.effectiveTime(audio.currentTime, lat.totalSec);
    const res = engine.evaluatePress(tune, lane, nowEff);
    if (res.kind === "ghost") {
      lanePops.push({ lane, text: config.messages.offBeat.toUpperCase(), color: config.colors.offBeat, life: 0.45, max: 0.45 });
      audio.fx("miss");
      return;
    }
    if (res.kind === "ignore") return;
    if (!reduceMotion && res.burst) tune.bursts.push(res.burst);
    const popLabel = res.kind === "perfect" ? "PERFECT!" : res.kind === "early" ? "EARLY" : "LATE";
    const popCol = res.kind === "perfect" ? config.colors.perfect : config.colors.good;
    lanePops.push({ lane, text: popLabel, color: popCol, life: 0.48, max: 0.48 });
    audio.fx("hit", { stem: res.note.stem || tune.district.stem, lane });
  }

  function releaseLane(lane) {
    const btn = pads[lane];
    if (btn) btn.classList.remove("held");
  }

  function update(dt) {
    if (!tune) return;
    const rawNow = audio.currentTime;
    const lat = currentLatency();
    const now = engine.effectiveTime(rawNow, lat.totalSec);
    const { chart, district, modeCfg } = tune;
    const lanes = config.lanes;
    const bureauColor = config.colors.bureau;

    const sweep = engine.sweepNotes(tune, now, BEAT, rawNow);
    if (sweep.countIdx >= 0) audio.fx("count", sweep.countIdx);
    for (const en of sweep.enemyCues) audio.fx("clash_enemy", en.lane);
    for (const mn of sweep.missedNotes) {
      lanePops.push({ lane: mn.lane, text: "MISS", color: config.colors.miss, life: 0.5, max: 0.5 });
    }

    const { phaseIndex: phase, enemyTurn, countLabel } = sweep;
    if (tune.boss && phase !== lastPhase) {
      lastPhase = phase;
      card?.classList.toggle("enemy-turn", enemyTurn);
      const selected = chart.phases[phase]?.round ? phase - phase % 2 : phase;
      for (const segment of phraseTrack.children) {
        const i = Number(segment.dataset.phase);
        segment.classList.toggle("current", i === selected);
        segment.classList.toggle("complete", i < selected);
      }
      if (phase >= 0) {
        tune.feedback = enemyTurn ? config.messages.enemyCall : config.messages.playerAnswer;
        tune.feedbackColor = enemyTurn ? bureauColor : config.colors.answer;
        const { round } = chart.phases[phase];
        $("tuner-status").textContent = enemyTurn
          ? `${round ? round.name + " · " : ""}Listen to ${tune.speakerName}. Wait for your turn.`
          : round?.preview ? `${round.name} · Notes appear close to the line. Follow the call you heard.`
          : `${round ? round.name + " · " : ""}Play the notes when they reach the line.`;
      }
    }

    for (let i = 0; i < lanes.length; i++) tune.flash[i] = Math.max(0, tune.flash[i] - dt * 4.5);
    for (let i = tune.bursts.length - 1; i >= 0; i--) { if ((tune.bursts[i].life -= dt) <= 0) tune.bursts.splice(i, 1); }
    for (let i = lanePops.length - 1; i >= 0; i--) { if ((lanePops[i].life -= dt) <= 0) lanePops.splice(i, 1); }

    const bg = tctx.createLinearGradient(0, 0, 0, th);
    bg.addColorStop(0, "#0b0918"); bg.addColorStop(0.7, "#120e26"); bg.addColorStop(1, "#18112d");
    tctx.fillStyle = bg; tctx.fillRect(0, 0, tw, th);
    const laneW = tw / lanes.length, lineY = th * 0.85;
    const pxPerSec = lineY / chart.travel;
    const hitZone = modeCfg.perfectWindow * pxPerSec;
    const beatPulse = reduceMotion ? 0 : Math.max(0, 1 - (((now - chart.startTime) / BEAT % 1 + 1) % 1) * 4);

    // Subtle reactive equalizer backdrop keyed to clarity & beat pulse
    const barCount = 16, bw = tw / barCount;
    for (let i = 0; i < barCount; i++) {
      const wave = 0.35 + 0.65 * Math.abs(Math.sin(now * 4.2 + i * 0.72));
      const bh = th * (0.05 + tune.clarity * 0.22) * wave * (0.8 + beatPulse * 0.3);
      tctx.fillStyle = rgba(enemyTurn ? bureauColor : district.color, 0.05 + tune.clarity * 0.045);
      tctx.fillRect(i * bw + 2, lineY - bh, bw - 4, bh);
    }

    for (const lane of lanes) {
      const color = enemyTurn ? bureauColor : lane.color;
      const left = lane.id * laneW;
      const lg = tctx.createLinearGradient(0, 0, 0, th);
      lg.addColorStop(0, rgba(color, 0.015));
      lg.addColorStop(0.85, rgba(color, 0.08 + tune.flash[lane.id] * 0.14));
      lg.addColorStop(1, rgba(color, 0.12));
      tctx.fillStyle = lg;
      tctx.fillRect(left + 2, 0, laneW - 4, th);
      tctx.fillStyle = rgba(color, 0.18 + beatPulse * 0.06);
      tctx.fillRect(left + 2, lineY - hitZone, laneW - 4, hitZone * 2);
      // Keycap badge & lane glyph below judgement line
      const cx = left + laneW / 2;
      tctx.fillStyle = "rgba(12, 10, 26, 0.8)";
      tctx.fillRect(cx - 18, th * 0.905, 36, 18);
      tctx.strokeStyle = rgba(color, 0.45 + tune.flash[lane.id] * 0.5); tctx.lineWidth = 1.2;
      tctx.strokeRect(cx - 18, th * 0.905, 36, 18);
      tctx.fillStyle = rgba(color, 0.88);
      tctx.font = "bold 11px monospace";
      tctx.textAlign = "center"; tctx.textBaseline = "middle";
      tctx.fillText(`${lane.symbol} ${lane.key.toUpperCase()}`, cx, th * 0.905 + 9);
    }

    const minBeat = Math.floor((now - chart.startTime) / BEAT) - 1;
    const maxBeat = Math.ceil((now + chart.travel - chart.startTime) / BEAT) + 1;
    for (let b = minBeat; b <= maxBeat; b++) {
      const bt = chart.startTime + b * BEAT;
      const y = lineY - (bt - now) * pxPerSec;
      if (y < -4 || y > th + 4) continue;
      const isBar = ((b % 4) + 4) % 4 === 0;
      tctx.strokeStyle = isBar ? rgba(district.color, 0.44) : "rgba(162,147,171,0.14)";
      tctx.lineWidth = isBar ? 1.8 : 1;
      tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(tw, y); tctx.stroke();
    }
    tctx.strokeStyle = "rgba(162,147,171,0.18)"; tctx.lineWidth = 1;
    tctx.beginPath();
    for (let i = 1; i < lanes.length; i++) { tctx.moveTo(i * laneW, 0); tctx.lineTo(i * laneW, th); }
    tctx.stroke();

    for (const lane of lanes) {
      if (tune.flash[lane.id] > 0.01) {
        tctx.fillStyle = rgba(lane.color, tune.flash[lane.id] * 0.34);
        tctx.fillRect(lane.id * laneW + 2, lineY - 14, laneW - 4, 28);
      }
    }
    // Glowing judgement rail
    tctx.fillStyle = rgba(district.color, 0.16 + beatPulse * 0.14);
    tctx.fillRect(0, lineY - 6, tw, 12);
    tctx.fillStyle = rgba(district.color, 0.72 + beatPulse * 0.28);
    tctx.fillRect(0, lineY - 1.5, tw, 3);

    // Multi-ring harmonic starbursts on hits
    for (const b of tune.bursts) {
      const p = 1 - b.life / b.max, cx = (b.lane + 0.5) * laneW;
      tctx.strokeStyle = rgba(b.perfect ? config.colors.perfect : lanes[b.lane].color, (1 - p) * 0.92);
      tctx.lineWidth = b.perfect ? 3 : 2;
      tctx.strokeRect(cx - 22 - p * 12, lineY - 10 - p * 7, 44 + p * 24, 20 + p * 14);
      if (b.perfect) {
        tctx.strokeStyle = rgba(lanes[b.lane].color, (1 - p) * 0.6);
        tctx.lineWidth = 1.6;
        tctx.strokeRect(cx - 30 - p * 20, lineY - 14 - p * 12, 60 + p * 40, 28 + p * 24);
      }
    }
    tctx.font = "bold 12px monospace"; tctx.textAlign = "center"; tctx.textBaseline = "middle";
    for (const n of chart.notes) {
      if (n.state !== "pending") continue;
      const remain = n.time - now;
      if (remain > (n.preview ?? chart.travel) || remain < -modeCfg.previewGrace) continue;
      const y = lineY - remain * pxPerSec, cx = (n.lane + 0.5) * laneW;
      paintNote(cx, y, n, Math.abs(remain) <= modeCfg.goodWindow);
    }

    // Floating per-lane judgement pops
    tctx.font = "bold 10px monospace";
    for (const pop of lanePops) {
      const p = 1 - pop.life / pop.max;
      const cx = (pop.lane + 0.5) * laneW;
      tctx.globalAlpha = Math.max(0, 1 - p);
      tctx.fillStyle = "#0b0917"; tctx.fillText(pop.text, cx + 1, lineY - 22 - p * 24 + 1);
      tctx.fillStyle = pop.color; tctx.fillText(pop.text, cx, lineY - 22 - p * 24);
    }
    tctx.globalAlpha = 1;

    const banner = countLabel || tune.feedback;
    tctx.font = countLabel && countLabel.length === 1 ? "bold 23px monospace" : "bold 13px monospace";
    const bannerWidth = tctx.measureText(banner).width + 36;
    tctx.fillStyle = "rgba(16, 14, 34, 0.92)";
    tctx.fillRect((tw - bannerWidth) / 2, 7, bannerWidth, 28);
    tctx.strokeStyle = rgba(countLabel ? district.color : tune.feedbackColor, 0.45);
    tctx.lineWidth = 1.2;
    tctx.strokeRect((tw - bannerWidth) / 2, 7, bannerWidth, 28);
    tctx.fillStyle = countLabel ? district.color : tune.feedbackColor;
    tctx.fillText(banner, tw / 2, 21);

    // Subtle latency indicator badge when compensation is non-zero
    if (Math.abs(lat.totalSec) >= 0.001) {
      const ms = Math.round(lat.totalSec * 1000);
      tctx.fillStyle = "rgba(162,147,171,0.68)";
      tctx.font = "bold 9px monospace"; tctx.textAlign = "right";
      tctx.fillText(`SYNC ${ms > 0 ? "+" : ""}${ms}ms`, tw - 8, 16);
      tctx.textAlign = "center";
    }

    const accStr = `${Math.round(engine.computeLiveAccuracy(tune) * 100)}%`;
    if (accStr !== lastTunerAccText) { lastTunerAccText = accStr; $("tuner-acc").textContent = accStr; }
    const comboStr = `${tune.combo} COMBO`;
    if (comboStr !== lastTunerComboText) { lastTunerComboText = comboStr; $("tuner-combo").textContent = comboStr; }
    const totalSpan = chart.endTime - chart.countInStart;
    const pct = Math.round(Math.max(0, Math.min(1, (now - chart.countInStart) / totalSpan)) * 100);
    if (pct !== lastTunerBarPct) { lastTunerBarPct = pct; $("tuner-bar").style.width = `${pct}%`; }

    if (sweep.ended) {
      const result = engine.finalizeSession(tune);
      close();
      onFinish(result);
    }
  }

  function paintNote(x, y, note, inWindow = false) {
    const lane = config.lanes[note.lane];
    const color = note.enemy ? config.colors.bureau : lane.color;
    // Outer arrival bloom glow when note enters hittable timing window
    if (inWindow && !note.enemy) {
      tctx.fillStyle = rgba(color, 0.24);
      tctx.fillRect(x - 27, y - 13, 54, 26);
    }
    tctx.fillStyle = "#090717";
    tctx.fillRect(x - 23, y - 8, 46, 21);
    tctx.fillStyle = rgba(color, note.enemy ? 0.2 : 0.34);
    tctx.fillRect(x - 21, y - 9, 42, 18);
    tctx.fillStyle = inWindow && !note.enemy ? "#fff8dc" : color;
    tctx.fillRect(x - 20, y - 9, 40, 2.5);
    tctx.fillRect(x - 21, y - 7, 2, 15);
    tctx.fillRect(x + 19, y - 7, 2, 15);
    tctx.fillStyle = rgba(color, 0.65);
    tctx.fillRect(x - 19, y + 7, 38, 2);
    tctx.fillStyle = note.enemy ? color : "#fffaf0";
    tctx.fillText(note.enemy ? "×" : lane.symbol, x, y);
  }

  for (const pad of pads) {
    const lane = Number(pad.dataset.lane);
    pad.addEventListener("pointerdown", (event) => { event.preventDefault(); pressLane(lane); });
    pad.addEventListener("pointerup", () => releaseLane(lane));
    pad.addEventListener("pointercancel", () => releaseLane(lane));
    pad.addEventListener("pointerleave", () => releaseLane(lane));
  }

  return {
    startRelay, startMarathon, startClash, startSkirmish, startProtocol,
    resize, update, pressLane, releaseLane, close,
    getLatency: currentLatency,
    get stem() { return tune?.district.stem; },
    get clarity() { return tune?.clarity; },
  };
};
