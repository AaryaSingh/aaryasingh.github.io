/* Data-driven clue storage mappings and NPC dialogue/badge state rules.
 * Keeps all existing save/relay keys intact while centralizing priority checks.
 */
"use strict";

(() => {
  const VALID_QUEST_STATUSES = Object.freeze(["idle", "active", "hasItem", "powered"]);

  const CLUE_SOURCES = Object.freeze({
    evidence: Object.freeze({ bucket: "evidence", positionKind: "inline" }),
    poster: Object.freeze({ bucket: "posters", positionKind: "poster" }),
    exhibit: Object.freeze({ bucket: "exhibits", positionKind: "door" }),
    landmark: Object.freeze({ bucket: "landmarks", positionKind: "landmark" }),
  });

  // Ordered highest-priority first. Each rule defines NPC prompt, overhead badge, and speech branch.
  const NPC_STATE_RULES = Object.freeze([
    Object.freeze({
      id: "turnIn",
      badge: "★",
      colorRole: "turnIn",
      matches: (c) => !!c.turnInHit,
      prompt: (c) => c.turnInHit.step.prompt,
    }),
    Object.freeze({
      id: "questStep",
      badge: "▸",
      colorRole: "quest",
      matches: (c) => !!c.npcStepHit,
      prompt: (c) => c.npcStepHit.step.prompt,
    }),
    Object.freeze({
      id: "interviewClue",
      badge: "?",
      colorRole: "clue",
      matches: (c) => !!c.interviewClue,
      prompt: (c) => c.interviewClue.prompt,
    }),
    Object.freeze({
      id: "questStart",
      badge: "!",
      colorRole: "ownQuest",
      matches: (c) => !!c.ownQuest && c.ownStatus === "idle",
      prompt: (c) => `Quest: ${c.npc.name} (${c.ownQuest.stem.toUpperCase()})`,
    }),
    Object.freeze({
      id: "finale",
      badge: null,
      colorRole: "finale",
      matches: (c) => !!c.broadcasted && !!(c.npc.finaleLines || c.npc.finaleLine),
      prompt: (c) => `Talk to ${c.npc.name}`,
    }),
    Object.freeze({
      id: "ready",
      badge: null,
      colorRole: "ready",
      matches: (c) => c.allCaptured && !c.broadcasted && !!(c.npc.readyLines || c.npc.readyLine),
      prompt: (c) => `Talk to ${c.npc.name}`,
    }),
    Object.freeze({
      id: "questActive",
      badge: null,
      colorRole: "ownQuest",
      matches: (c) => !!c.ownQuest && (c.ownStatus === "active" || c.ownStatus === "hasItem"),
      prompt: (c) => `Talk to ${c.npc.name}`,
    }),
    Object.freeze({
      id: "chatter",
      badge: null,
      colorRole: "npc",
      matches: () => true,
      prompt: (c) => `Talk to ${c.npc.name}`,
    }),
  ]);

  const BADGE_COLORS = Object.freeze({
    turnIn: "#ffe5a3",
    finale: "#ffe2a8",
    ready: "#ffe2a8",
  });

  function sourceSpec(clue) {
    return (clue && CLUE_SOURCES[clue.source]) || CLUE_SOURCES.evidence;
  }

  function isClueFound(state, clue) {
    const spec = sourceSpec(clue);
    return !!(state && state[spec.bucket] && state[spec.bucket][clue.id]);
  }

  function markClueFound(state, clue) {
    const spec = sourceSpec(clue);
    if (!state[spec.bucket]) state[spec.bucket] = {};
    if (state[spec.bucket][clue.id]) return false;
    state[spec.bucket][clue.id] = true;
    return true;
  }

  function cluePosition(clue, { doors = [], posters = [], landmarks = [] } = {}) {
    if (!clue) return null;
    if (clue.interiorId) return doors.find((door) => door.interiorId === clue.interiorId)?.door || null;
    const spec = sourceSpec(clue);
    if (spec.positionKind === "poster") return posters.find((poster) => poster.id === clue.id) || null;
    if (spec.positionKind === "landmark") return landmarks.find((site) => site.id === clue.id) || null;
    return clue;
  }

  function activeNpcSteps(quests, activeStepFn, npcName) {
    const out = [];
    for (const q of quests) {
      const a = activeStepFn(q);
      if (!a) continue;
      if ((a.step.type === "turnIn" || a.step.type === "npc") && a.step.npc === npcName) {
        out.push({ quest: q, ...a });
      }
    }
    out.sort((x, y) => (x.step.type === "turnIn" ? -1 : 1) - (y.step.type === "turnIn" ? -1 : 1));
    return out;
  }

  function interviewClueForNpc(clues, state, activeStepFn, npcName) {
    return clues.find((clue) =>
      clue.interviewNpc === npcName &&
      !isClueFound(state, clue) &&
      activeStepFn(clue.quest)?.step.type === "investigation"
    ) || null;
  }

  function badgeColorFor(role, ctx) {
    if (BADGE_COLORS[role]) return BADGE_COLORS[role];
    if (role === "quest") return ctx.npcStepHit?.quest?.itemColor || ctx.npc.color;
    if (role === "clue") return ctx.interviewClue?.quest?.itemColor || "#81ded8";
    if (role === "ownQuest") return ctx.ownQuest?.itemColor || ctx.npc.color;
    return ctx.npc.color;
  }

  function resolveNpcState(npc, { state, quests, clues, activeStepFn, questForNpcFn, allCaptured = false }) {
    const hits = activeNpcSteps(quests, activeStepFn, npc.name);
    const turnInHit = hits.find((h) => h.step.type === "turnIn") || null;
    const npcStepHit = hits.find((h) => h.step.type === "npc") || null;
    const interviewClue = interviewClueForNpc(clues, state, activeStepFn, npc.name);
    const ownQuest = questForNpcFn(npc.name) || null;
    const ownStatus = ownQuest ? (state.quests[ownQuest.stem] || "idle") : "none";
    const ctx = {
      npc,
      turnInHit,
      npcStepHit,
      interviewClue,
      ownQuest,
      ownStatus,
      broadcasted: !!state.broadcasted,
      allCaptured: !!allCaptured,
    };
    const rule = NPC_STATE_RULES.find((r) => r.matches(ctx)) || NPC_STATE_RULES[NPC_STATE_RULES.length - 1];
    return {
      id: rule.id,
      badge: rule.badge,
      badgeColor: badgeColorFor(rule.colorRole, ctx),
      prompt: rule.prompt(ctx),
      hits,
      turnInHit,
      npcStepHit,
      interviewClue,
      ownQuest,
      ownStatus,
    };
  }

  const api = {
    VALID_QUEST_STATUSES,
    CLUE_SOURCES,
    NPC_STATE_RULES,
    sourceSpec,
    isClueFound,
    markClueFound,
    cluePosition,
    activeNpcSteps,
    interviewClueForNpc,
    resolveNpcState,
  };

  if (typeof window !== "undefined") window.CityClues = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
