/* Pirate Radio City rhythm encounters. */
"use strict";

window.createCityTuner = ({ audio, rgba, onFinish }) => {
  const { BEAT } = window.PIRATE_CONSTS;
  const BAR = BEAT * 4;
  const SYMS = ["◆", "●", "✦", "■"];
  const LANE_COLORS = ["#d4ee91", "#ff85bc", "#91adff", "#f5b17c"];
  const BUREAU_COLOR = "#ffbd59";
  const GOOD_WINDOW = 0.18;
  const PERFECT_WINDOW = 0.072;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MUTE_RIFFS = [
    [
      [[0, 0], [1, 1], [2, 2], [3, 1]],
      [[0, 2], [1, 3], [2, 1], [3, 0]],
    ],
    [
      [[0, 3], [0.5, 2], [1, 1], [2, 0], [3, 2]],
      [[0, 1], [1, 2], [1.5, 3], [2, 1], [3, 0]],
    ],
  ];
  const VALE_RIFFS = [
    [
      [[0, 0], [1, 2], [2, 1], [3, 3]],
      [[0, 3], [1, 1], [2, 2], [3, 0]],
    ],
  ];

  const PROTOCOL_ROUNDS = [
    { name: "Interference" },
    { name: "Blackout", preview: 0.32 },
    { name: "Frequency shift", shift: 1 },
    { name: "Overload", shift: 2, preview: 0.36 },
  ];
  const PROTOCOL_RIFFS = MUTE_RIFFS.flatMap((phrase) => phrase.map((riff) => [riff]));
  const BROADCAST_ROUNDS = [
    { name: "Drums", stem: "drums" },
    { name: "Chords", stem: "chords", shift: 1 },
    { name: "Brass", stem: "brass", preview: 0.36 },
    { name: "Bass", stem: "bass", shift: 2 },
    { name: "Arp", stem: "arp", preview: 0.34 },
    { name: "Lead · Overload", stem: "lead", shift: 3, preview: 0.32 },
  ];
  const BROADCAST_RIFFS = [
    [[[0, 0], [0.5, 1], [1, 2], [2, 3], [2.5, 2], [3, 0]]],
    [[[0, 2], [0.5, 0], [1, 3], [1.5, 1], [2.5, 2], [3, 0]]],
    [[[0, 3], [0.5, 1], [1, 2], [1.5, 3], [2, 0], [2.5, 1], [3, 2]]],
    [[[0, 1], [0.5, 3], [1, 0], [1.5, 2], [2, 3], [2.5, 1], [3.5, 0]]],
    [[[0, 0], [0.5, 2], [1, 1], [1.5, 3], [2, 0], [2.5, 2], [3, 3], [3.5, 1]]],
    [[[0, 3], [0.5, 1], [1, 0], [1.5, 2], [2, 3], [2.5, 0], [3, 2], [3.5, 1]]],
  ];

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

  function callResponseChart(startTime, phrases, rounds = []) {
    const notes = [];
    const phases = [];
    let bar = 0;
    for (const [index, phrase] of phrases.entries()) {
      const round = rounds[index];
      // Play each phrase once for the Bureau and once for the player.
      for (const enemy of [true, false]) {
        phases.push({ enemy, time: startTime + bar * BAR, round });
        for (const riff of phrase) {
          for (const [beat, lane] of riff) {
            const shift = enemy ? 0 : round?.shift || 0;
            notes.push({ time: startTime + bar * BAR + beat * BEAT, lane: (lane + shift) % 4,
              state: "pending", enemy, preview: enemy ? undefined : round?.preview, stem: round?.stem });
          }
          bar++;
        }
      }
    }
    return {
      startTime,
      countInStart: startTime - BAR,
      endTime: startTime + bar * BAR + 0.55,
      travel: BEAT * 3.4,
      notes,
      phases,
      playerCount: notes.filter((note) => !note.enemy).length,
    };
  }

  function start(district, chart, { heading, title, status, goal, speaker, feedback, skirmish = null, passing, clash = false }) {
    const boss = !!speaker;
    tune = {
      district, chart, boss, clash, skirmish, feedback,
      speakerName: speaker === "vale" ? "Clerk Vale" : "Inspector Mute",
      passing: passing ?? (skirmish?.step.kind === "protocol" ? 0.7 : boss ? 0.55 : 0.6),
      hit: 0, good: 0, miss: 0, ghost: 0, combo: 0, bestCombo: 0,
      feedbackColor: district.color,
      clarity: boss ? 0.5 : 0.35,
      flash: [0, 0, 0, 0], bursts: [], lastCountBeat: -1,
    };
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
    resize();
  }

  function startRelay(district, bestRank) {
    // Allow a full bar for the count-in.
    const startTime = audio.nextBarTime(BAR + 0.15);
    const chart = audio.getStemChart(district.stem, startTime, 4);
    start(district, chart, {
      heading: `${district.relayLabel} · ${district.boothLabel} · BAR ${chart.startBar + 1}/${window.PIRATE_CONSTS.LOOP_BARS}`,
      title: `${district.label} — ${district.name}`,
      status: "Press the key or pad when the note reaches the line.",
      goal: bestRank ? `Best rank · ${bestRank}` : "Get at least 60% accuracy to add this track.",
      feedback: "GET READY",
    });
  }

  function startMarathon() {
    // 12-bar post-finale Skyline Dancefloor endurance mix cycling all 6 stems!
    const startTime = audio.nextBarTime(BAR + 0.15);
    const stems = ["drums", "chords", "brass", "bass", "arp", "lead"];
    const patterns = [
      [[0, 0], [0.5, 2], [1, 1], [1.5, 3], [2, 0], [3, 2]],
      [[0, 1], [0.5, 3], [1, 2], [1.5, 0], [2.5, 1], [3, 3]],
      [[0, 3], [0.5, 2], [1, 0], [1.5, 1], [2, 3], [2.5, 2], [3, 1]],
      [[0, 0], [0.5, 1], [1, 3], [1.5, 2], [2, 0], [2.5, 3], [3, 1]],
      [[0, 2], [0.5, 0], [1, 1], [1.5, 3], [2, 2], [2.5, 0], [3, 3], [3.5, 1]],
      [[0, 3], [0.5, 1], [1, 2], [1.5, 0], [2, 3], [2.5, 2], [3, 1], [3.5, 0]],
    ];
    const notes = [];
    for (let bar = 0; bar < 12; bar++) {
      const stemIdx = Math.floor(bar / 2);
      const pat = patterns[stemIdx];
      for (const [beat, lane] of pat) {
        const shift = bar % 2 === 1 ? 1 : 0;
        notes.push({ time: startTime + bar * BAR + beat * BEAT, lane: (lane + shift) % 4, state: "pending", stem: stems[stemIdx] });
      }
    }
    const district = { stem: "dancefloor", color: "#ff85bc" };
    start(district, {
      startTime,
      countInStart: startTime - BAR,
      endTime: startTime + 12 * BAR + 0.6,
      travel: BEAT * 3.4,
      notes,
      playerCount: notes.length,
    }, {
      heading: "SKYLINE DANCEFLOOR · 12-BAR AFTERPARTY MIX",
      title: "Full-City Encore Set",
      status: "All six relays locked on the terrace! Ride all 12 bars straight through.",
      goal: "Score at least 72% for an encore clear — aim for S rank!",
      feedback: "DROP IN",
      passing: 0.72,
    });
  }

  function startClash() {
    const startTime = audio.nextBarTime(BAR + 0.15);
    const district = { stem: "lead", color: BUREAU_COLOR };
    start(district, callResponseChart(startTime, BROADCAST_RIFFS, BROADCAST_ROUNDS), {
      heading: "00.00 FM SPIRE · FINAL SIGNAL CLASH",
      title: "Inspector Mute",
      status: "Six escalating calls with blackouts and lane shifts—hold tight through Overload!",
      goal: "Score at least 78% to keep all six relays on the air.",
      speaker: "mute",
      feedback: "LISTEN TO MUTE",
      passing: 0.78,
      clash: true,
    });
  }

  function startSkirmish(entry) {
    const startTime = audio.nextBarTime(BAR + 0.15);
    const district = { stem: entry.quest.stem, color: BUREAU_COLOR };
    start(district, callResponseChart(startTime, VALE_RIFFS), {
      heading: "DEAD AIR BUREAU · SKIRMISH",
      title: "Clerk Vale",
      status: "Listen during amber Bureau bars, then answer back on Pirate bars.",
      goal: "Score at least 55% to disable Vale's jammer.",
      speaker: "vale",
      feedback: "LISTEN TO VALE",
      skirmish: entry,
    });
  }

  function startProtocol(entry) {
    const startTime = audio.nextBarTime(BAR + 0.15);
    const district = { stem: entry.quest.stem, color: BUREAU_COLOR };
    start(district, callResponseChart(startTime, PROTOCOL_RIFFS, PROTOCOL_ROUNDS), {
      heading: "CONTROL ANNEX · DEAD AIR PROTOCOL",
      title: "Inspector Mute",
      status: "Watch each call. Blackout shortens the preview. Frequency shift moves the answer lanes.",
      goal: "Score at least 70% across the four phases.",
      speaker: "mute", feedback: "LISTEN TO MUTE", skirmish: entry,
    });
  }

  function close() {
    tune = null;
    overlay.hidden = true;
    card?.classList.remove("clash-mode", "enemy-turn");
    portrait.hidden = true;
    for (const pad of pads) pad.classList.remove("held");
  }

  function tuneAccuracy() {
    const j = tune.hit + tune.good + tune.miss;
    const gw = tune.clash ? 0.6 : 0.65;
    const gp = tune.clash ? 0.18 : 0.15;
    return j === 0 ? 1 : Math.max(0, Math.min(1, (tune.hit + tune.good * gw - tune.ghost * gp) / j));
  }
  function tuneFinalAccuracy() {
    const denom = tune.boss ? tune.chart.playerCount : tune.chart.notes.length;
    const gw = tune.clash ? 0.6 : 0.65;
    const gp = tune.clash ? 0.16 : 0.12;
    return Math.max(0, Math.min(1, (tune.hit + tune.good * gw - tune.ghost * gp) / Math.max(1, denom)));
  }
  function rankFromAcc(a) { return a >= 0.95 ? "S" : a >= 0.85 ? "A" : a >= 0.72 ? "B" : a >= 0.6 ? "C" : "D"; }

  function pressLane(lane) {
    if (!tune) return;
    const now = audio.currentTime;
    const btn = pads[lane];
    if (btn) btn.classList.add("held");
    const win = tune.clash ? 0.15 : GOOD_WINDOW;
    let target = null;
    for (const n of tune.chart.notes) {
      if (n.enemy || n.state !== "pending" || n.lane !== lane) continue;
      const dt = Math.abs(n.time - now);
      if (dt <= win && (!target || dt < Math.abs(target.time - now))) target = n;
    }
    if (!target) {
      const { chart } = tune;
      const phase = chart.phases?.findLast((p) => now >= p.time);
      const lastNote = chart.notes[chart.notes.length - 1];
      if (!phase?.enemy && now >= chart.startTime && lastNote && now <= lastNote.time + GOOD_WINDOW) {
        tune.ghost++; tune.combo = 0; tune.clarity = Math.max(0.18, tune.clarity - 0.08);
        tune.feedback = "Off beat"; tune.feedbackColor = "#ff9d99"; audio.fx("miss");
      }
      tune.flash[lane] = Math.max(tune.flash[lane], 0.35);
      return;
    }
    const offset = now - target.time;
    const perfect = Math.abs(offset) <= PERFECT_WINDOW;
    target.state = "hit";
    if (perfect) {
      tune.hit++;
      tune.feedback = "Perfect";
      tune.feedbackColor = "#fff4a6";
      tune.clarity = Math.min(1, tune.clarity + 0.14);
    } else {
      tune.good++;
      tune.feedback = offset < 0 ? "Good · Early" : "Good · Late";
      tune.feedbackColor = "#c1eced";
      tune.clarity = Math.min(1, tune.clarity + 0.08);
    }
    tune.combo++; tune.flash[lane] = 1;
    tune.bestCombo = Math.max(tune.bestCombo, tune.combo);
    if (!reduceMotion) tune.bursts.push({ lane, life: 0.28, max: 0.28, perfect });
    // Harmonically locked hit feedback matching current bar's exact chord!
    audio.fx("hit", { stem: target.stem || tune.district.stem, lane });
  }
  function releaseLane(lane) {
    const btn = pads[lane];
    if (btn) btn.classList.remove("held");
  }

  function update(dt) {
    const now = audio.currentTime, { chart, district } = tune;

    // 4-beat audible & visual count-in synced strictly to `chart.startTime`!
    let countLabel = "";
    if (now < chart.startTime - 0.06) {
      const remBeats = (chart.startTime - now) / BEAT;
      if (remBeats <= 4.05) {
        const beatNum = Math.ceil(remBeats); // 4, 3, 2, 1
        const idx = 4 - beatNum;
        if (idx >= 0 && idx < 4 && idx > tune.lastCountBeat) {
          tune.lastCountBeat = idx;
          audio.fx("count", idx);
        }
        countLabel = String(beatNum);
      } else {
        countLabel = "Get ready";
      }
    }

    const phase = chart.phases?.findLastIndex((p) => now >= p.time) ?? -1;
    const enemyTurn = phase >= 0 && chart.phases[phase].enemy;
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
        tune.feedback = enemyTurn ? "Bureau call" : "Your answer";
        tune.feedbackColor = enemyTurn ? BUREAU_COLOR : "#c1eced";
        const { round } = chart.phases[phase];
        $("tuner-status").textContent = enemyTurn
          ? `${round ? round.name + " · " : ""}Listen to ${tune.speakerName}. Wait for your turn.`
          : round?.preview ? `${round.name} · Notes appear close to the line. Follow the call you heard.`
          : `${round ? round.name + " · " : ""}Play the notes when they reach the line.`;
      }
    }

    for (const n of chart.notes) {
      if (n.enemy) {
        if (n.state === "pending" && now >= n.time) {
          n.state = "done";
          tune.flash[n.lane] = 0.8;
          audio.fx("clash_enemy", n.lane);
        }
        continue;
      }
      if (n.state === "pending" && now > n.time + GOOD_WINDOW) {
        n.state = "miss"; tune.miss++; tune.combo = 0;
        tune.clarity = Math.max(0.15, tune.clarity - 0.11);
        tune.feedback = "Miss"; tune.feedbackColor = "#ff9d99";
        tune.flash[n.lane] = Math.max(tune.flash[n.lane], 0.3);
      }
    }
    for (let i = 0; i < 4; i++) tune.flash[i] = Math.max(0, tune.flash[i] - dt * 4.5);
    for (let i = tune.bursts.length - 1; i >= 0; i--) { if ((tune.bursts[i].life -= dt) <= 0) tune.bursts.splice(i, 1); }

    tctx.fillStyle = "#0e0b1d"; tctx.fillRect(0, 0, tw, th);
    const laneW = tw / 4, lineY = th * 0.85;
    const pxPerSec = lineY / chart.travel;
    const hitZone = PERFECT_WINDOW * pxPerSec;
    for (let i = 0; i < 4; i++) {
      const color = enemyTurn ? BUREAU_COLOR : LANE_COLORS[i];
      const left = i * laneW;
      tctx.fillStyle = rgba(color, 0.047);
      tctx.fillRect(left + 2, 0, laneW - 4, th);
      tctx.fillStyle = rgba(color, 0.16);
      tctx.fillRect(left + 2, lineY - hitZone, laneW - 4, hitZone * 2);
      tctx.fillStyle = rgba(color, 0.66);
      tctx.font = "bold 12px monospace";
      tctx.textAlign = "center"; tctx.textBaseline = "middle";
      tctx.fillText(SYMS[i], left + laneW / 2, th * 0.943);
    }

    // Exact beat & bold bar gridlines aligned directly to `chart.startTime`!
    const minBeat = Math.floor((now - chart.startTime) / BEAT) - 1;
    const maxBeat = Math.ceil((now + chart.travel - chart.startTime) / BEAT) + 1;
    for (let b = minBeat; b <= maxBeat; b++) {
      const bt = chart.startTime + b * BEAT;
      const y = lineY - (bt - now) * pxPerSec;
      if (y < -4 || y > th + 4) continue;
      const isBar = ((b % 4) + 4) % 4 === 0;
      tctx.strokeStyle = isBar ? rgba(district.color, 0.38) : "rgba(162,147,171,0.14)";
      tctx.lineWidth = isBar ? 1.8 : 1;
      tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(tw, y); tctx.stroke();
    }
    tctx.strokeStyle = "rgba(162,147,171,0.16)"; tctx.lineWidth = 1;
    tctx.beginPath();
    for (let i = 1; i < 4; i++) { tctx.moveTo(i * laneW, 0); tctx.lineTo(i * laneW, th); }
    tctx.stroke();

    // Gentle judgement line pulse on every quarter note!
    const beatPulse = reduceMotion ? 0 : Math.max(0, 1 - (((now - chart.startTime) / BEAT % 1 + 1) % 1) * 4);
    for (let i = 0; i < 4; i++) {
      if (tune.flash[i] > 0.01) {
        tctx.fillStyle = rgba(LANE_COLORS[i], tune.flash[i] * 0.3);
        tctx.fillRect(i * laneW, lineY - 12, laneW, 24);
      }
    }
    tctx.fillStyle = rgba(district.color, 0.65 + beatPulse * 0.35);
    tctx.fillRect(0, lineY - 1.5, tw, 3);

    for (const b of tune.bursts) {
      const p = 1 - b.life / b.max, cx = (b.lane + 0.5) * laneW;
      tctx.strokeStyle = rgba(LANE_COLORS[b.lane], (1 - p) * 0.9); tctx.lineWidth = b.perfect ? 3 : 2;
      tctx.strokeRect(cx - 22 - p * 10, lineY - 10 - p * 6, 44 + p * 20, 20 + p * 12);
    }
    tctx.font = "bold 12px monospace"; tctx.textAlign = "center"; tctx.textBaseline = "middle";
    for (const n of chart.notes) {
      if (n.state !== "pending") continue;
      const remain = n.time - now; if (remain > (n.preview ?? chart.travel) || remain < -0.22) continue;
      const y = lineY - remain * pxPerSec, cx = (n.lane + 0.5) * laneW;
      paintNote(cx, y, n);
    }
    const banner = countLabel || tune.feedback;
    tctx.font = countLabel && countLabel.length === 1 ? "bold 23px monospace" : "bold 13px monospace";
    const bannerWidth = tctx.measureText(banner).width + 36;
    tctx.fillStyle = "#100e22";
    tctx.fillRect((tw - bannerWidth) / 2, 7, bannerWidth, 28);
    tctx.fillStyle = countLabel ? district.color : tune.feedbackColor;
    tctx.fillText(banner, tw / 2, 21);

    const accStr = `${Math.round(tuneAccuracy() * 100)}%`;
    if (accStr !== lastTunerAccText) { lastTunerAccText = accStr; $("tuner-acc").textContent = accStr; }
    const comboStr = `${tune.combo} COMBO`;
    if (comboStr !== lastTunerComboText) { lastTunerComboText = comboStr; $("tuner-combo").textContent = comboStr; }
    const totalSpan = chart.endTime - chart.countInStart;
    const pct = Math.round(Math.max(0, Math.min(1, (now - chart.countInStart) / totalSpan)) * 100);
    if (pct !== lastTunerBarPct) { lastTunerBarPct = pct; $("tuner-bar").style.width = `${pct}%`; }

    if (now >= chart.endTime) {
      const accuracy = tuneFinalAccuracy();
      const result = {
        district,
        boss: tune.boss,
        skirmish: tune.skirmish,
        accuracy,
        bestCombo: tune.bestCombo,
        rank: rankFromAcc(accuracy),
        passed: accuracy >= tune.passing,
      };
      close();
      onFinish(result);
    }
  }

  function paintNote(x, y, note) {
    const color = note.enemy ? BUREAU_COLOR : LANE_COLORS[note.lane];
    tctx.fillStyle = "#090717";
    tctx.fillRect(x - 23, y - 8, 46, 21);
    tctx.fillStyle = rgba(color, 0.24);
    tctx.fillRect(x - 20, y - 9, 40, 18);
    tctx.fillStyle = color;
    tctx.fillRect(x - 19, y - 9, 38, 2);
    tctx.fillRect(x - 20, y - 7, 2, 15);
    tctx.fillRect(x + 18, y - 7, 2, 15);
    tctx.fillStyle = rgba(color, 0.55);
    tctx.fillRect(x - 18, y + 7, 36, 2);
    tctx.fillStyle = color;
    tctx.fillText(note.enemy ? "×" : SYMS[note.lane], x, y);
  }

  for (const pad of pads) {
    const lane = Number(pad.dataset.lane);
    pad.addEventListener("pointerdown", (event) => { event.preventDefault(); pressLane(lane); });
    pad.addEventListener("pointerup", () => releaseLane(lane));
    pad.addEventListener("pointercancel", () => releaseLane(lane));
    pad.addEventListener("pointerleave", () => releaseLane(lane));
  }

  return {
    startRelay, startMarathon, startClash, startSkirmish, startProtocol, resize, update, pressLane, releaseLane, close,
    get stem() { return tune?.district.stem; },
    get clarity() { return tune?.clarity; },
  };
};
