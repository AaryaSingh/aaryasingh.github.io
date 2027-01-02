/* Data-driven configuration for Pirate Radio City rhythm-tuning encounters.
 * All timing windows (seconds), latency bounds, scoring weights, rank bands,
 * lane metadata, and call/response patterns live here rather than inline checks.
 */
"use strict";

(() => {
  const defaults = Object.freeze({
    goodWindow: 0.18,
    perfectWindow: 0.072,
    missGrace: 0.18,
    travelBeats: 3.4,
    countInBeats: 4,
    countInLeadSec: 0.15,
    previewGrace: 0.22,
    endPadSec: 0.55,
    useOutputLatency: true,
    audioLatencyOffsetSec: 0,
    maxAutoLatencySec: 0.25,
    minManualOffsetSec: -0.2,
    maxManualOffsetSec: 0.25,
    clarityMin: 0.15,
    ghostClarityMin: 0.18,
    clarityMax: 1,
    hitFlash: 1,
    enemyFlash: 0.8,
    missFlash: 0.3,
    ghostFlash: 0.35,
    burstLife: 0.28,
  });

  const lanes = Object.freeze([
    Object.freeze({ id: 0, key: "d", symbol: "◆", color: "#d4ee91" }),
    Object.freeze({ id: 1, key: "f", symbol: "●", color: "#ff85bc" }),
    Object.freeze({ id: 2, key: "j", symbol: "✦", color: "#91adff" }),
    Object.freeze({ id: 3, key: "k", symbol: "■", color: "#f5b17c" }),
  ]);

  const colors = Object.freeze({
    bureau: "#ffbd59",
    perfect: "#fff4a6",
    good: "#c1eced",
    miss: "#ff9d99",
    offBeat: "#ff9d99",
    answer: "#c1eced",
    enemyTurn: "#ffbd59",
  });

  const messages = Object.freeze({
    perfect: "Perfect",
    early: "Good · Early",
    late: "Good · Late",
    miss: "Miss",
    offBeat: "Off beat",
    readyCount: "Get ready",
    enemyCall: "Bureau call",
    playerAnswer: "Your answer",
  });

  const ranks = Object.freeze([
    Object.freeze({ rank: "S", minAcc: 0.95 }),
    Object.freeze({ rank: "A", minAcc: 0.85 }),
    Object.freeze({ rank: "B", minAcc: 0.72 }),
    Object.freeze({ rank: "C", minAcc: 0.6 }),
    Object.freeze({ rank: "D", minAcc: 0 }),
  ]);

  const modes = Object.freeze({
    relay: Object.freeze({
      id: "relay",
      boss: false,
      clash: false,
      goodWindow: 0.18,
      perfectWindow: 0.072,
      missGrace: 0.18,
      passing: 0.6,
      goodWeight: 0.65,
      liveGhostPenalty: 0.15,
      finalGhostPenalty: 0.12,
      startClarity: 0.35,
      perfectClarity: 0.14,
      goodClarity: 0.08,
      missClarity: 0.11,
      ghostClarity: 0.08,
      endPadSec: 0.55,
      totalBars: 4,
    }),
    marathon: Object.freeze({
      id: "marathon",
      boss: false,
      clash: false,
      goodWindow: 0.18,
      perfectWindow: 0.072,
      missGrace: 0.18,
      passing: 0.72,
      goodWeight: 0.65,
      liveGhostPenalty: 0.15,
      finalGhostPenalty: 0.12,
      startClarity: 0.35,
      perfectClarity: 0.14,
      goodClarity: 0.08,
      missClarity: 0.11,
      ghostClarity: 0.08,
      endPadSec: 0.6,
      totalBars: 12,
    }),
    skirmish: Object.freeze({
      id: "skirmish",
      boss: true,
      clash: false,
      goodWindow: 0.18,
      perfectWindow: 0.072,
      missGrace: 0.18,
      passing: 0.55,
      goodWeight: 0.65,
      liveGhostPenalty: 0.15,
      finalGhostPenalty: 0.12,
      startClarity: 0.5,
      perfectClarity: 0.14,
      goodClarity: 0.08,
      missClarity: 0.11,
      ghostClarity: 0.08,
      endPadSec: 0.55,
    }),
    protocol: Object.freeze({
      id: "protocol",
      boss: true,
      clash: false,
      goodWindow: 0.18,
      perfectWindow: 0.072,
      missGrace: 0.18,
      passing: 0.7,
      goodWeight: 0.65,
      liveGhostPenalty: 0.15,
      finalGhostPenalty: 0.12,
      startClarity: 0.5,
      perfectClarity: 0.14,
      goodClarity: 0.08,
      missClarity: 0.11,
      ghostClarity: 0.08,
      endPadSec: 0.55,
    }),
    clash: Object.freeze({
      id: "clash",
      boss: true,
      clash: true,
      goodWindow: 0.15,
      perfectWindow: 0.064,
      missGrace: 0.15,
      passing: 0.78,
      goodWeight: 0.6,
      liveGhostPenalty: 0.18,
      finalGhostPenalty: 0.16,
      startClarity: 0.5,
      perfectClarity: 0.14,
      goodClarity: 0.08,
      missClarity: 0.11,
      ghostClarity: 0.08,
      endPadSec: 0.55,
    }),
  });

  const muteRiffs = [
    [
      [[0, 0], [1, 1], [2, 2], [3, 1]],
      [[0, 2], [1, 3], [2, 1], [3, 0]],
    ],
    [
      [[0, 3], [0.5, 2], [1, 1], [2, 0], [3, 2]],
      [[0, 1], [1, 2], [1.5, 3], [2, 1], [3, 0]],
    ],
  ];

  const valeRiffs = [
    [
      [[0, 0], [1, 2], [2, 1], [3, 3]],
      [[0, 3], [1, 1], [2, 2], [3, 0]],
    ],
  ];

  const protocolRounds = [
    { name: "Interference" },
    { name: "Blackout", preview: 0.32 },
    { name: "Frequency shift", shift: 1 },
    { name: "Overload", shift: 2, preview: 0.36 },
  ];

  const protocolRiffs = muteRiffs.flatMap((phrase) => phrase.map((riff) => [riff]));

  const broadcastRounds = [
    { name: "Drums", stem: "drums" },
    { name: "Chords", stem: "chords", shift: 1 },
    { name: "Brass", stem: "brass", preview: 0.36 },
    { name: "Bass", stem: "bass", shift: 2 },
    { name: "Arp", stem: "arp", preview: 0.34 },
    { name: "Lead · Overload", stem: "lead", shift: 3, preview: 0.32 },
  ];

  const broadcastRiffs = [
    [[[0, 0], [0.5, 1], [1, 2], [2, 3], [2.5, 2], [3, 0]]],
    [[[0, 2], [0.5, 0], [1, 3], [1.5, 1], [2.5, 2], [3, 0]]],
    [[[0, 3], [0.5, 1], [1, 2], [1.5, 3], [2, 0], [2.5, 1], [3, 2]]],
    [[[0, 1], [0.5, 3], [1, 0], [1.5, 2], [2, 3], [2.5, 1], [3.5, 0]]],
    [[[0, 0], [0.5, 2], [1, 1], [1.5, 3], [2, 0], [2.5, 2], [3, 3], [3.5, 1]]],
    [[[0, 3], [0.5, 1], [1, 0], [1.5, 2], [2, 3], [2.5, 0], [3, 2], [3.5, 1]]],
  ];

  const marathonStems = ["drums", "chords", "brass", "bass", "arp", "lead"];
  const marathonPatterns = [
    [[0, 0], [0.5, 2], [1, 1], [1.5, 3], [2, 0], [3, 2]],
    [[0, 1], [0.5, 3], [1, 2], [1.5, 0], [2.5, 1], [3, 3]],
    [[0, 3], [0.5, 2], [1, 0], [1.5, 1], [2, 3], [2.5, 2], [3, 1]],
    [[0, 0], [0.5, 1], [1, 3], [1.5, 2], [2, 0], [2.5, 3], [3, 1]],
    [[0, 2], [0.5, 0], [1, 1], [1.5, 3], [2, 2], [2.5, 0], [3, 3], [3.5, 1]],
    [[0, 3], [0.5, 1], [1, 2], [1.5, 0], [2, 3], [2.5, 2], [3, 1], [3.5, 0]],
  ];

  const config = {
    defaults,
    lanes,
    colors,
    messages,
    ranks,
    modes,
    patterns: {
      muteRiffs,
      valeRiffs,
      protocolRounds,
      protocolRiffs,
      broadcastRounds,
      broadcastRiffs,
      marathonStems,
      marathonPatterns,
    },
  };

  if (typeof window !== "undefined") window.CityTunerConfig = config;
  if (typeof module !== "undefined" && module.exports) module.exports = config;
})();
