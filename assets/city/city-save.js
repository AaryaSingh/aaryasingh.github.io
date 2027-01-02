/* Pirate Radio City save format and legacy compatibility. */
"use strict";

window.CitySave = (() => {
  const SAVE_KEY = "pirate_radio_city_v3";
  const { STEM_DISTRICTS, QUESTS } = window.PIRATE_WORLD;

  function defaultState() {
    return {
      captured: {},
      mutedStems: {},
      mutedTapes: {},
      ranks: {},
      tapes: {},
      landmarks: {},
      posters: {},
      exhibits: {},
      evidence: {},
      bearings: {},
      harborInvestigations: true,
      arpInvestigation: true,
      leadInvestigation: true,
      visitedStops: {},
      hasJumpBoots: false,
      hasJetpack: false,
      carTier: 0,
      carPaint: "rose",
      carDesign: "classic",
      boatTier: 0,
      boatPaint: "lagoon",
      boatDesign: "classic",
      muteDefeated: false,
      evidenceAired: false,
      tubeAtFinish: false,
      bureauTickets: 0,
      arrests: 0,
      waypoint: null,
      challengeBest: {},
      arcadeBest: 0,
      quests: {}, // { drums: "idle" | "active" | "hasItem" | "powered" }
      questProgress: {}, // { drums: 0..3 } multi-stage simultaneous quest step index
      secretFound: false,
      shimmer: false,
      victory: false,
      broadcasted: false,
      prologueSeen: false,
      eco: false,
      showFps: false,
      look: "peach",
      audioOffsetMs: 0,
    };
  }

  function loadState() {
    try {
      const raw = JSON.parse(
        localStorage.getItem(SAVE_KEY) ||
        localStorage.getItem("pirate_radio_city_v2") ||
        localStorage.getItem("pirate_radio_city_v1") ||
        "null"
      );
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaultState();
      const isPlainObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
      const safeObj = (v) => isPlainObj(v) ? v : {};
      const safeNonNegInt = (v) => (Number.isFinite(v) && v >= 0) ? Math.floor(v) : 0;
      const merged = { ...defaultState(), ...raw };
      merged.captured = safeObj(merged.captured);
      merged.mutedStems = safeObj(merged.mutedStems);
      merged.ranks = safeObj(merged.ranks);
      merged.tapes = safeObj(merged.tapes);
      merged.challengeBest = safeObj(merged.challengeBest);
      merged.arcadeBest = safeNonNegInt(merged.arcadeBest);
      merged.landmarks = safeObj(merged.landmarks);
      merged.posters = safeObj(merged.posters);
      merged.exhibits = safeObj(merged.exhibits);
      merged.evidence = safeObj(merged.evidence);
      merged.bearings = safeObj(merged.bearings);
      merged.mutedTapes = safeObj(merged.mutedTapes);
      merged.visitedStops = safeObj(merged.visitedStops);
      if (typeof merged.hasJumpBoots !== "boolean") merged.hasJumpBoots = false;
      merged.hasJetpack = merged.hasJetpack === true && merged.broadcasted === true;
      merged.carTier = Number.isFinite(merged.carTier) ? Math.max(0, Math.min(3, Math.floor(merged.carTier))) : 0;
      merged.boatTier = Number.isFinite(merged.boatTier) ? Math.max(0, Math.min(3, Math.floor(merged.boatTier))) : 0;
      if (typeof merged.carPaint !== "string") merged.carPaint = "rose";
      if (typeof merged.carDesign !== "string") merged.carDesign = "classic";
      if (typeof merged.boatPaint !== "string") merged.boatPaint = "lagoon";
      if (typeof merged.boatDesign !== "string") merged.boatDesign = "classic";
      if (typeof merged.muteDefeated !== "boolean") merged.muteDefeated = false;
      if (typeof merged.evidenceAired !== "boolean") merged.evidenceAired = false;
      if (typeof merged.tubeAtFinish !== "boolean") merged.tubeAtFinish = false;
      merged.bureauTickets = safeNonNegInt(merged.bureauTickets);
      merged.arrests = Math.min(2, safeNonNegInt(merged.arrests));
      merged.audioOffsetMs = Number.isFinite(merged.audioOffsetMs)
        ? Math.max(-200, Math.min(250, Math.round(merged.audioOffsetMs)))
        : 0;
      if (typeof merged.waypoint !== "string") merged.waypoint = null;
      if (typeof merged.prologueSeen !== "boolean") {
        merged.prologueSeen = Object.keys(merged.captured).length > 0 || !!merged.broadcasted;
      }
      merged.quests = safeObj(merged.quests);
      merged.questProgress = safeObj(merged.questProgress);
      const VALID_Q = new Set(window.CityClues?.VALID_QUEST_STATUSES || ["idle", "active", "hasItem", "powered"]);
      // Backwards-compat: any relay already captured in older saves is already powered ON!
      for (const d of STEM_DISTRICTS) {
        const q = QUESTS.find((qq) => qq.stem === d.stem);
        const lastIdx = q ? q.steps.length - 1 : 0;
        const rawStatus = merged.quests[d.stem];
        if (merged.captured[d.stem] && rawStatus !== "powered") {
          merged.quests[d.stem] = "powered";
          merged.questProgress[d.stem] = lastIdx;
        } else if (!VALID_Q.has(rawStatus)) {
          merged.quests[d.stem] = "idle";
          merged.questProgress[d.stem] = 0;
        } else if (rawStatus === "hasItem") {
          merged.questProgress[d.stem] = lastIdx;
        } else if (!Number.isFinite(merged.questProgress[d.stem])) {
          merged.questProgress[d.stem] = 0;
        } else {
          merged.questProgress[d.stem] = Math.max(0, Math.min(lastIdx, Math.floor(merged.questProgress[d.stem])));
        }
      }
      // Older active Lead quests retain their posters and records in the new case.
      if (!raw.leadInvestigation && merged.quests.lead === "active") merged.questProgress.lead = 0;
      const chords = QUESTS.find((q) => q.stem === "chords");
      // The old pursuit unlocked after a single inspection. Keep that progress and any dropped tube.
      if (!raw.evidence && chords && (merged.quests.chords === "hasItem" || merged.quests.chords === "powered" ||
          (merged.quests.chords === "active" && merged.questProgress.chords >= 1))) {
        for (const clue of chords.steps[0].clues) merged.evidence[clue.id] = true;
      }
      if (!raw.harborInvestigations) {
        for (const stem of ["brass", "bass"]) {
          const quest = QUESTS.find((q) => q.stem === stem);
          const status = merged.quests[stem];
          const step = merged.questProgress[stem];
          const hadRoute = status === "active" && step >= 2;
          if (hadRoute) merged.questProgress[stem] = 1;
          else if (status === "active") merged.questProgress[stem] = 0;
          if (hadRoute || status === "hasItem" || status === "powered") {
            for (const clue of quest.steps[0].clues) merged.evidence[clue.id] = true;
          }
        }
      }
      if (!raw.arpInvestigation) {
        const arp = QUESTS.find((q) => q.stem === "arp");
        const status = merged.quests.arp;
        const hadBus = status === "active" && merged.questProgress.arp >= 2;
        if (status === "active") merged.questProgress.arp = hadBus ? 1 : 0;
        if (hadBus || status === "hasItem" || status === "powered") {
          for (const clue of arp.steps[0].clues) merged.evidence[clue.id] = true;
        }
      }
      if (merged.quests.chords !== "active" || merged.questProgress.chords !== 1) merged.tubeAtFinish = false;
      return merged;
    } catch {
      return defaultState();
    }
  }

  function writeState(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // The game can keep running with in-memory progress when storage is unavailable.
    }
  }

  return { defaultState, loadState, writeState };
})();
