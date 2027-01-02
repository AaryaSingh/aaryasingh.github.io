/* Headless rhythm-tuning judgement, latency compensation, and scoring engine.
 * Shared verbatim by city-tuner.js in the browser and Node unit/simulation tests.
 */
"use strict";

(() => {
  const defaultConfig =
    (typeof window !== "undefined" && window.CityTunerConfig) ||
    (typeof require === "function" ? require("./city-tuner-config.js") : null);

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function resolveModeConfig(modeId, config = defaultConfig, overrides = null) {
    const base = config.defaults;
    const mode = config.modes[modeId] || config.modes.relay;
    return {
      ...base,
      ...mode,
      ...(overrides || {}),
    };
  }

  // Positive latency means audio reaches the player's ears AFTER ctx.currentTime,
  // so subtracting totalSec maps a player's press time back onto the audible beat clock.
  function computeAudioLatency(audioSource, config = defaultConfig, manualOffsetSec = undefined) {
    const cfg = config.defaults;
    const useAuto = cfg.useOutputLatency !== false;
    const maxAuto = Number.isFinite(cfg.maxAutoLatencySec) && cfg.maxAutoLatencySec >= 0 ? cfg.maxAutoLatencySec : 0.25;
    let autoSec = 0;
    if (useAuto && audioSource) {
      const ctx = audioSource.ctx || audioSource;
      const outLat = Number.isFinite(ctx.outputLatency) && ctx.outputLatency > 0 ? ctx.outputLatency : 0;
      const baseLat = Number.isFinite(ctx.baseLatency) && ctx.baseLatency > 0 ? ctx.baseLatency : 0;
      autoSec = clamp(outLat + baseLat, 0, maxAuto);
    }
    const rawManual = manualOffsetSec !== undefined ? manualOffsetSec : cfg.audioLatencyOffsetSec;
    const manualSec = Number.isFinite(rawManual)
      ? clamp(rawManual, cfg.minManualOffsetSec, cfg.maxManualOffsetSec)
      : 0;
    return {
      autoSec,
      manualSec,
      totalSec: autoSec + manualSec,
    };
  }

  function effectiveTime(rawAudioTime, latencySec = 0) {
    const raw = Number.isFinite(rawAudioTime) ? rawAudioTime : 0;
    const lat = Number.isFinite(latencySec) ? latencySec : 0;
    return raw - lat;
  }

  function buildCallResponseChart(startTime, beat, phrases, rounds = [], modeCfg = resolveModeConfig("skirmish")) {
    const barLen = beat * 4;
    const notes = [];
    const phases = [];
    let bar = 0;
    for (const [index, phrase] of phrases.entries()) {
      const round = rounds[index];
      for (const enemy of [true, false]) {
        phases.push({ enemy, time: startTime + bar * barLen, round });
        for (const riff of phrase) {
          for (const [b, lane] of riff) {
            const shift = enemy ? 0 : round?.shift || 0;
            notes.push({
              time: startTime + bar * barLen + b * beat,
              lane: (lane + shift) % 4,
              state: "pending",
              enemy,
              preview: enemy ? undefined : round?.preview,
              stem: round?.stem,
            });
          }
          bar++;
        }
      }
    }
    return {
      startTime,
      countInStart: startTime - barLen,
      endTime: startTime + bar * barLen + modeCfg.endPadSec,
      travel: beat * modeCfg.travelBeats,
      notes,
      phases,
      playerCount: notes.filter((n) => !n.enemy).length,
    };
  }

  function buildMarathonChart(startTime, beat, stems, patterns, modeCfg = resolveModeConfig("marathon")) {
    const barLen = beat * 4;
    const totalBars = modeCfg.totalBars || 12;
    const notes = [];
    for (let bar = 0; bar < totalBars; bar++) {
      const stemIdx = Math.floor(bar / 2) % stems.length;
      const pat = patterns[stemIdx % patterns.length];
      const shift = bar % 2 === 1 ? 1 : 0;
      for (const [b, lane] of pat) {
        notes.push({
          time: startTime + bar * barLen + b * beat,
          lane: (lane + shift) % 4,
          state: "pending",
          stem: stems[stemIdx],
        });
      }
    }
    return {
      startTime,
      countInStart: startTime - barLen,
      endTime: startTime + totalBars * barLen + modeCfg.endPadSec,
      travel: beat * modeCfg.travelBeats,
      notes,
      playerCount: notes.length,
    };
  }

  function createSession({
    modeId = "relay",
    district,
    chart,
    config = defaultConfig,
    overrides = null,
    speakerName = "",
    skirmish = null,
    feedback = "",
  }) {
    const modeCfg = resolveModeConfig(modeId, config, overrides);
    return {
      modeId,
      modeCfg,
      config,
      district,
      chart,
      boss: !!modeCfg.boss,
      clash: !!modeCfg.clash,
      skirmish,
      speakerName,
      passing: overrides?.passing ?? modeCfg.passing,
      feedback,
      feedbackColor: district?.color || "#fff",
      hit: 0,
      good: 0,
      miss: 0,
      ghost: 0,
      combo: 0,
      bestCombo: 0,
      clarity: modeCfg.startClarity,
      flash: [0, 0, 0, 0],
      bursts: [],
      lastCountBeat: -1,
      lastPhase: -2,
    };
  }

  function phaseIndexAt(chart, now) {
    if (!chart.phases?.length) return -1;
    let found = -1;
    for (let i = 0; i < chart.phases.length; i++) {
      if (now >= chart.phases[i].time) found = i;
      else break;
    }
    return found;
  }

  function evaluatePress(session, lane, now) {
    if (!session) return { kind: "ignore", note: null, offset: 0, burst: null };
    const { modeCfg, config, chart } = session;
    const msgs = config.messages;
    const cols = config.colors;

    let target = null;
    let bestAbs = Infinity;
    for (const n of chart.notes) {
      if (n.enemy || n.state !== "pending" || n.lane !== lane) continue;
      const dist = Math.abs(n.time - now);
      if (dist <= modeCfg.goodWindow && dist < bestAbs) {
        bestAbs = dist;
        target = n;
      }
    }

    if (!target) {
      const pIdx = phaseIndexAt(chart, now);
      const phase = pIdx >= 0 ? chart.phases[pIdx] : null;
      const lastNote = chart.notes[chart.notes.length - 1];
      let isGhost = false;
      if (!phase?.enemy && now >= chart.startTime && lastNote && now <= lastNote.time + modeCfg.missGrace) {
        isGhost = true;
        session.ghost++;
        session.combo = 0;
        session.clarity = Math.max(modeCfg.ghostClarityMin, session.clarity - modeCfg.ghostClarity);
        session.feedback = msgs.offBeat;
        session.feedbackColor = cols.offBeat;
      }
      session.flash[lane] = Math.max(session.flash[lane], modeCfg.ghostFlash);
      return { kind: isGhost ? "ghost" : "ignore", note: null, offset: 0, burst: null };
    }

    const offset = now - target.time;
    const perfect = Math.abs(offset) <= modeCfg.perfectWindow;
    target.state = "hit";
    let kind;
    if (perfect) {
      kind = "perfect";
      session.hit++;
      session.feedback = msgs.perfect;
      session.feedbackColor = cols.perfect;
      session.clarity = Math.min(modeCfg.clarityMax, session.clarity + modeCfg.perfectClarity);
    } else {
      kind = offset < 0 ? "early" : "late";
      session.good++;
      session.feedback = offset < 0 ? msgs.early : msgs.late;
      session.feedbackColor = cols.good;
      session.clarity = Math.min(modeCfg.clarityMax, session.clarity + modeCfg.goodClarity);
    }
    session.combo++;
    session.bestCombo = Math.max(session.bestCombo, session.combo);
    session.flash[lane] = modeCfg.hitFlash;
    const burst = { lane, life: modeCfg.burstLife, max: modeCfg.burstLife, perfect };
    return { kind, note: target, offset, burst };
  }

  function sweepNotes(session, now, beat, rawNow = now) {
    const { modeCfg, config, chart } = session;
    const msgs = config.messages;
    const cols = config.colors;

    let countLabel = "";
    let countIdx = -1;
    if (rawNow < chart.startTime - 0.06) {
      const remBeats = (chart.startTime - rawNow) / beat;
      if (remBeats <= modeCfg.countInBeats + 0.05) {
        const beatNum = Math.ceil(remBeats);
        const idx = modeCfg.countInBeats - beatNum;
        if (idx >= 0 && idx < modeCfg.countInBeats && idx > session.lastCountBeat) {
          session.lastCountBeat = idx;
          countIdx = idx;
        }
        countLabel = String(beatNum);
      } else {
        countLabel = msgs.readyCount;
      }
    }

    const phaseIndex = phaseIndexAt(chart, now);
    const enemyTurn = phaseIndex >= 0 && !!chart.phases[phaseIndex].enemy;
    const enemyCues = [];
    const missedNotes = [];

    for (const n of chart.notes) {
      if (n.enemy) {
        if (n.state === "pending" && rawNow >= n.time) {
          n.state = "done";
          session.flash[n.lane] = modeCfg.enemyFlash;
          enemyCues.push(n);
        }
        continue;
      }
      if (n.state === "pending" && now > n.time + modeCfg.missGrace) {
        n.state = "miss";
        session.miss++;
        session.combo = 0;
        session.clarity = Math.max(modeCfg.clarityMin, session.clarity - modeCfg.missClarity);
        session.feedback = msgs.miss;
        session.feedbackColor = cols.miss;
        session.flash[n.lane] = Math.max(session.flash[n.lane], modeCfg.missFlash);
        missedNotes.push(n);
      }
    }

    return {
      countLabel,
      countIdx,
      phaseIndex,
      enemyTurn,
      enemyCues,
      missedNotes,
      ended: now >= chart.endTime,
    };
  }

  function computeLiveAccuracy(session) {
    const { modeCfg } = session;
    const judged = session.hit + session.good + session.miss;
    if (judged === 0) return 1;
    const score = session.hit + session.good * modeCfg.goodWeight - session.ghost * modeCfg.liveGhostPenalty;
    return clamp(score / judged, 0, 1);
  }

  function computeFinalAccuracy(session) {
    const { modeCfg, chart } = session;
    const denom = session.boss ? chart.playerCount : chart.notes.length;
    const score = session.hit + session.good * modeCfg.goodWeight - session.ghost * modeCfg.finalGhostPenalty;
    return clamp(score / Math.max(1, denom), 0, 1);
  }

  function computeRank(accuracy, config = defaultConfig) {
    for (const entry of config.ranks) {
      if (accuracy >= entry.minAcc) return entry.rank;
    }
    return config.ranks[config.ranks.length - 1]?.rank || "D";
  }

  function finalizeSession(session) {
    const accuracy = computeFinalAccuracy(session);
    return {
      district: session.district,
      boss: session.boss,
      skirmish: session.skirmish,
      accuracy,
      bestCombo: session.bestCombo,
      rank: computeRank(accuracy, session.config),
      passed: accuracy >= session.passing,
    };
  }

  const api = {
    resolveModeConfig,
    computeAudioLatency,
    effectiveTime,
    buildCallResponseChart,
    buildMarathonChart,
    createSession,
    phaseIndexAt,
    evaluatePress,
    sweepNotes,
    computeLiveAccuracy,
    computeFinalAccuracy,
    computeRank,
    finalizeSession,
  };

  if (typeof window !== "undefined") window.CityTunerEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
