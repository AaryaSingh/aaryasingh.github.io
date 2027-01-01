/* Pirate Radio City rhythm encounters. */
"use strict";

window.createCityTuner = ({ audio, rgba, onFinish }) => {
  const { BEAT } = window.PIRATE_CONSTS;
  const BAR = BEAT * 4;
  const SYMS = ["◆", "●", "✦", "■"];
  const LANE_COLORS = ["#d4ee91", "#ff85bc", "#91adff", "#f5b17c"];
  const BUREAU_COLOR = "#ffbd59";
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

  const $ = (id) => document.getElementById(id);
  const canvas = $("tuner-canvas");
  const tctx = canvas.getContext("2d");
  const portrait = $("tuner-portrait");
  const portraitCtx = portrait?.getContext("2d");
  const card = document.querySelector(".tuner-card");
  const pads = document.querySelectorAll("#tuner-pads button");
  const overlay = $("tuner-overlay");
  if (portraitCtx) portraitCtx.imageSmoothingEnabled = false;

  let tw = 420, th = 270, dpr = 1;
  let tune = null;
  let lastTunerAccText = "";
  let lastTunerComboText = "";
  let lastTunerBarPct = -1;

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

  function callResponseChart(startTime, phrases) {
    const notes = [];
    let bar = 0;
    for (const phrase of phrases) {
      // Play each phrase once for the Bureau and once for the player.
      for (const enemy of [true, false]) {
        for (const riff of phrase) {
          for (const [beat, lane] of riff) {
            notes.push({ time: startTime + bar * BAR + beat * BEAT, lane, state: "pending", enemy });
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
      playerCount: notes.filter((note) => !note.enemy).length,
    };
  }

  function start(district, chart, { heading, title, status, goal, speaker, feedback, skirmish = null }) {
    const boss = !!speaker;
    tune = {
      district, chart, boss, skirmish, feedback,
      lastEnemyTurn: boss ? false : null,
      hit: 0, good: 0, miss: 0, ghost: 0, combo: 0,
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
    resize();
  }

  function startRelay(district, bestRank) {
    // Allow a full bar for the count-in.
    const startTime = audio.nextBarTime(BAR + 0.15);
    const chart = audio.getStemChart(district.stem, startTime, 4);
    start(district, chart, {
      heading: `${district.boothName} · BAR ${chart.startBar + 1}/16`,
      title: `${district.label} — ${district.name}`,
      status: "Press the key or pad when the note reaches the line.",
      goal: bestRank ? `Best rank · ${bestRank}` : "Get at least 60% accuracy to add this track.",
      feedback: "GET READY",
    });
  }

  function startClash() {
    const startTime = audio.nextBarTime(BAR + 0.15);
    const district = { stem: "lead", color: BUREAU_COLOR };
    start(district, callResponseChart(startTime, MUTE_RIFFS), {
      heading: "DEAD AIR BUREAU · CALL & RESPONSE",
      title: "Inspector Mute",
      status: "Listen during amber Bureau bars, then echo back on Pirate bars.",
      goal: "Score 55%+ on your answer bars to break the Spire jam.",
      speaker: "mute",
      feedback: "LISTEN TO MUTE",
    });
  }

  function startSkirmish(entry) {
    const startTime = audio.nextBarTime(BAR + 0.15);
    const district = { stem: entry.quest.stem, color: BUREAU_COLOR };
    start(district, callResponseChart(startTime, VALE_RIFFS), {
      heading: "DEAD AIR BUREAU · SKIRMISH",
      title: "Clerk Vale",
      status: "Listen during amber Bureau bars, then answer back on Pirate bars.",
      goal: "Score 55%+ to drive Clerk Vale out of Copper Night Market.",
      speaker: "vale",
      feedback: "LISTEN TO VALE",
      skirmish: entry,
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
    return j === 0 ? 1 : Math.max(0, Math.min(1, (tune.hit + tune.good * 0.65 - tune.ghost * 0.15) / j));
  }
  function tuneFinalAccuracy() {
    const denom = tune.boss ? tune.chart.playerCount : tune.chart.notes.length;
    return Math.max(0, Math.min(1, (tune.hit + tune.good * 0.65 - tune.ghost * 0.12) / Math.max(1, denom)));
  }
  function rankFromAcc(a) { return a >= 0.95 ? "S" : a >= 0.85 ? "A" : a >= 0.72 ? "B" : a >= 0.6 ? "C" : "D"; }

  function pressLane(lane) {
    if (!tune) return;
    const now = audio.currentTime;
    const btn = document.querySelector(`#tuner-pads button[data-lane="${lane}"]`);
    if (btn) btn.classList.add("held");
    let target = null;
    for (const n of tune.chart.notes) {
      if (n.enemy || n.state !== "pending" || n.lane !== lane) continue;
      const dt = Math.abs(n.time - now);
      if (dt <= 0.18 && (!target || dt < Math.abs(target.time - now))) target = n;
    }
    if (!target) {
      if (now >= tune.chart.startTime - 0.1) {
        tune.ghost++; tune.combo = 0; tune.clarity = Math.max(0.18, tune.clarity - 0.08);
        tune.feedback = "OFF BEAT"; audio.fx("miss");
      }
      tune.flash[lane] = Math.max(tune.flash[lane], 0.35);
      return;
    }
    const diff = Math.abs(target.time - now);
    target.state = "hit";
    if (diff <= 0.072) { tune.hit++; tune.feedback = "LOCKED IN"; tune.clarity = Math.min(1, tune.clarity + 0.14); }
    else { tune.good++; tune.feedback = "GOOD"; tune.clarity = Math.min(1, tune.clarity + 0.08); }
    tune.combo++; tune.flash[lane] = 1;
    tune.bursts.push({ lane, life: 0.28, max: 0.28, perfect: diff <= 0.072 });
    // Harmonically locked hit feedback matching current bar's exact chord!
    audio.fx("hit", { stem: tune.district.stem, lane });
  }
  function releaseLane(lane) {
    const btn = document.querySelector(`#tuner-pads button[data-lane="${lane}"]`);
    if (btn) btn.classList.remove("held");
  }

  function update(dt) {
    const now = audio.currentTime, { chart, district } = tune;

    // 4-beat audible & visual count-in synced strictly to `chart.startTime`!
    let bannerText = tune.feedback;
    if (now < chart.startTime - 0.06) {
      const remBeats = (chart.startTime - now) / BEAT;
      if (remBeats <= 4.05) {
        const beatNum = Math.ceil(remBeats); // 4, 3, 2, 1
        const idx = 4 - beatNum;
        if (idx >= 0 && idx < 4 && idx > tune.lastCountBeat) {
          tune.lastCountBeat = idx;
          audio.fx("count", idx);
        }
        bannerText = `COUNT IN · ${beatNum}`;
      } else {
        bannerText = "LOCKING CLOCK…";
      }
    }

    let enemyTurn = false;
    if (tune.boss && now >= chart.startTime - 0.15) {
      const bIdx = Math.floor((now - chart.startTime) / BAR);
      enemyTurn = bIdx === 0 || bIdx === 1 || bIdx === 4 || bIdx === 5;
      if (enemyTurn !== tune.lastEnemyTurn) {
        tune.lastEnemyTurn = enemyTurn;
        card?.classList.toggle("enemy-turn", enemyTurn);
        tune.feedback = enemyTurn ? "BUREAU CALL" : "YOUR ANSWER!";
        $("tuner-status").textContent = enemyTurn ? "Listen closely — Inspector Mute is playing…" : "Echo the riff back on D / F / J / K!";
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
      if (n.state === "pending" && now > n.time + 0.18) {
        n.state = "miss"; tune.miss++; tune.combo = 0;
        tune.clarity = Math.max(0.15, tune.clarity - 0.11); tune.feedback = "STATIC";
        tune.flash[n.lane] = Math.max(tune.flash[n.lane], 0.3);
      }
    }
    for (let i = 0; i < 4; i++) tune.flash[i] = Math.max(0, tune.flash[i] - dt * 4.5);
    for (let i = tune.bursts.length - 1; i >= 0; i--) { if ((tune.bursts[i].life -= dt) <= 0) tune.bursts.splice(i, 1); }

    tctx.fillStyle = "#0e0b1d"; tctx.fillRect(0, 0, tw, th);
    const laneW = tw / 4, lineY = th * 0.85;

    // Exact beat & bold bar gridlines aligned directly to `chart.startTime`!
    const pxPerSec = lineY / chart.travel;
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
    const beatPulse = Math.max(0, 1 - (((now - chart.startTime) / BEAT % 1 + 1) % 1) * 4);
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
    tctx.font = "12px 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; tctx.textAlign = "center"; tctx.textBaseline = "middle";
    for (const n of chart.notes) {
      if (n.state !== "pending") continue;
      const remain = n.time - now; if (remain > chart.travel || remain < -0.22) continue;
      const y = lineY - remain * pxPerSec, cx = (n.lane + 0.5) * laneW;
      if (n.enemy) {
        tctx.fillStyle = "#262530"; tctx.fillRect(cx - 20, y - 9, 40, 18);
        tctx.strokeStyle = "#d8dce6"; tctx.lineWidth = 2; tctx.strokeRect(cx - 20, y - 9, 40, 18);
        tctx.fillStyle = "#ffbd59"; tctx.fillText("×", cx, y + 0.5);
      } else {
        const col = LANE_COLORS[n.lane];
        tctx.fillStyle = "#17142a"; tctx.fillRect(cx - 20, y - 9, 40, 18);
        tctx.strokeStyle = col; tctx.lineWidth = 2; tctx.strokeRect(cx - 20, y - 9, 40, 18);
        tctx.fillStyle = col; tctx.fillText(SYMS[n.lane], cx, y + 0.5);
      }
    }
    tctx.font = "700 12px 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; tctx.fillStyle = district.color;
    tctx.fillText(bannerText, tw / 2, 22);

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
        rank: rankFromAcc(accuracy),
        passed: accuracy >= (tune.boss ? 0.55 : 0.6),
      };
      close();
      onFinish(result);
    }
  }

  for (const pad of pads) {
    const lane = Number(pad.dataset.lane);
    pad.addEventListener("pointerdown", (event) => { event.preventDefault(); pressLane(lane); });
    pad.addEventListener("pointerup", () => releaseLane(lane));
    pad.addEventListener("pointercancel", () => releaseLane(lane));
    pad.addEventListener("pointerleave", () => releaseLane(lane));
  }

  return {
    startRelay, startClash, startSkirmish, resize, update, pressLane, releaseLane, close,
    get stem() { return tune?.district.stem; },
    get clarity() { return tune?.clarity; },
  };
};
