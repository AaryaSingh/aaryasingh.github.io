/* Unit & simulation tests for Pirate Radio City's data-driven rhythm tuner,
 * audio latency compensation, NPC clue state machine, and save-flag compatibility.
 * Run with: node --test tests/city-tuner.test.js
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const config = require(path.join(ROOT, "assets/city/gameplay/city-tuner-config.js"));
const engine = require(path.join(ROOT, "assets/city/gameplay/city-tuner-engine.js"));
const cluesApi = require(path.join(ROOT, "assets/city/gameplay/city-clues.js"));

const BEAT = 0.5; // 120 BPM

function makeChart(notes, extra = {}) {
  const startTime = extra.startTime ?? 2.0;
  const endTime = extra.endTime ?? (Math.max(...notes.map((n) => n.time), startTime) + 1.0);
  return {
    startTime,
    countInStart: startTime - BEAT * 4,
    endTime,
    travel: BEAT * config.defaults.travelBeats,
    notes: notes.map((n) => ({ state: "pending", enemy: false, ...n })),
    phases: extra.phases,
    playerCount: notes.filter((n) => !n.enemy).length,
  };
}

function loadSaveSandbox(storageMap = {}) {
  const sandbox = {
    window: {},
    console, Math, Object, Array, String, Number, Boolean, Set, Map, JSON, Date, isFinite,
    localStorage: {
      getItem: (k) => (k in storageMap ? storageMap[k] : null),
      setItem: (k, v) => { storageMap[k] = String(v); },
      removeItem: (k) => { delete storageMap[k]; },
    },
  };
  sandbox.window = sandbox;
  const load = (rel) => vm.runInNewContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  load("assets/city/world/city-expansion.js");
  load("assets/city/world/city-landscape.js");
  load("assets/city/world/city-terrain.js");
  load("assets/city/world/city-world.js");
  load("assets/city/gameplay/city-clues.js");
  load("assets/city/city-save.js");
  return { save: sandbox.CitySave, world: sandbox.PIRATE_WORLD, storageMap };
}

test("config integrity: all modes, ranks, lanes, and patterns are valid", () => {
  for (const modeId of ["relay", "marathon", "skirmish", "protocol", "clash"]) {
    const m = engine.resolveModeConfig(modeId, config);
    assert.ok(m.perfectWindow > 0 && m.perfectWindow < m.goodWindow, `${modeId} perfectWindow < goodWindow`);
    assert.ok(m.goodWindow <= m.missGrace, `${modeId} goodWindow <= missGrace`);
    assert.ok(m.passing > 0 && m.passing <= 1, `${modeId} passing in (0, 1]`);
    assert.ok(m.goodWeight > 0 && m.goodWeight < 1, `${modeId} goodWeight in (0, 1)`);
  }
  assert.equal(config.lanes.length, 4);
  for (let i = 1; i < config.ranks.length; i++) {
    assert.ok(config.ranks[i - 1].minAcc > config.ranks[i].minAcc, "ranks descending");
  }
  assert.equal(engine.computeRank(0.95), "S");
  assert.equal(engine.computeRank(0.85), "A");
  assert.equal(engine.computeRank(0.72), "B");
  assert.equal(engine.computeRank(0.60), "C");
  assert.equal(engine.computeRank(0.599), "D");
});

test("early inputs: perfect, early good, too-early ghost, and pre-start ignore", () => {
  const s = engine.createSession({
    modeId: "relay",
    district: { stem: "drums", color: "#d4ee91" },
    chart: makeChart([
      { time: 2.0, lane: 0 },
      { time: 3.0, lane: 1 },
      { time: 4.0, lane: 2 },
    ]),
  });

  // Before chart.startTime: ignored cleanly (no ghost penalty)
  const pre = engine.evaluatePress(s, 0, 1.5);
  assert.equal(pre.kind, "ignore");
  assert.equal(s.ghost, 0);

  // Just inside early perfectWindow (-0.070s of 0.072s)
  const perf = engine.evaluatePress(s, 0, 1.930);
  assert.equal(perf.kind, "perfect");
  assert.equal(s.hit, 1);
  assert.equal(s.combo, 1);
  assert.equal(s.feedback, config.messages.perfect);

  // Early good (-0.130s between 0.072 and 0.18)
  const early = engine.evaluatePress(s, 1, 2.870);
  assert.equal(early.kind, "early");
  assert.equal(s.good, 1);
  assert.equal(s.combo, 2);
  assert.equal(s.feedback, config.messages.early);

  // Too early (-0.250s, outside 0.18 window): ghost penalty, note remains pending!
  const tooEarly = engine.evaluatePress(s, 2, 3.750);
  assert.equal(tooEarly.kind, "ghost");
  assert.equal(s.ghost, 1);
  assert.equal(s.combo, 0);
  assert.equal(s.chart.notes[2].state, "pending");
  assert.equal(s.feedback, config.messages.offBeat);

  // Note 2 is still hittable right on time afterwards
  const recover = engine.evaluatePress(s, 2, 4.0);
  assert.equal(recover.kind, "perfect");
  assert.equal(s.hit, 2);
});

test("late inputs: perfect, late good, Clash tighter window, and post-miss ghost", () => {
  const relay = engine.createSession({
    modeId: "relay",
    district: { stem: "bass", color: "#f5b17c" },
    chart: makeChart([
      { time: 2.0, lane: 0 },
      { time: 3.0, lane: 1 },
      { time: 4.0, lane: 2 },
    ]),
  });

  // Just inside late perfectWindow (+0.070s)
  assert.equal(engine.evaluatePress(relay, 0, 2.070).kind, "perfect");
  // Late good (+0.140s)
  const late = engine.evaluatePress(relay, 1, 3.140);
  assert.equal(late.kind, "late");
  assert.equal(relay.feedback, config.messages.late);

  // Mid-chart missed note (note 2 at 4.0 while chart still has note 3 at 5.0):
  // sweep marks note 2 missed; late press at 4.20 is ghost without double-counting miss.
  const relayMid = engine.createSession({
    modeId: "relay",
    district: { stem: "bass", color: "#f5b17c" },
    chart: makeChart([
      { time: 2.0, lane: 0 },
      { time: 3.0, lane: 1 },
      { time: 4.0, lane: 2 },
      { time: 5.0, lane: 3 },
    ]),
  });
  const sw = engine.sweepNotes(relayMid, 4.19, BEAT);
  assert.equal(sw.missedNotes.length, 3);
  assert.equal(relayMid.miss, 3);
  assert.equal(relayMid.chart.notes[2].state, "miss");
  const afterMidMiss = engine.evaluatePress(relayMid, 2, 4.20);
  assert.equal(afterMidMiss.kind, "ghost");
  assert.equal(relayMid.miss, 3);
  assert.equal(relayMid.ghost, 1);

  // Past lastNote + missGrace (4.18 on original relay chart): ignored cleanly (no post-chart ghost or double-miss)
  engine.sweepNotes(relay, 4.19, BEAT);
  assert.equal(relay.miss, 1);
  assert.equal(engine.evaluatePress(relay, 2, 4.20).kind, "ignore");
  assert.equal(relay.miss, 1);
  assert.equal(relay.ghost, 0);

  // Clash mode uses tighter window (0.15s) consistently for BOTH press and miss sweep
  const clash = engine.createSession({
    modeId: "clash",
    district: { stem: "lead", color: "#ffbd59" },
    chart: makeChart([{ time: 2.0, lane: 3 }, { time: 4.0, lane: 0 }]),
  });
  assert.equal(engine.evaluatePress(clash, 3, 2.165).kind, "ghost");
  assert.equal(clash.chart.notes[0].state, "pending");
  const clashSweep = engine.sweepNotes(clash, 2.165, BEAT);
  assert.equal(clashSweep.missedNotes.length, 1);
  assert.equal(clash.miss, 1);
});

test("chart builders: marathon & call-response charts derive timing from config", () => {
  const mCfg = engine.resolveModeConfig("marathon", config);
  const mar = engine.buildMarathonChart(
    4.0, BEAT, config.patterns.marathonStems, config.patterns.marathonPatterns, mCfg
  );
  assert.equal(mar.notes.length, mar.playerCount);
  assert.ok(mar.notes.length > 40);
  assert.equal(mar.travel, BEAT * mCfg.travelBeats);
  assert.equal(mar.endTime, 4.0 + 12 * BEAT * 4 + mCfg.endPadSec);

  const cCfg = engine.resolveModeConfig("clash", config);
  const clash = engine.buildCallResponseChart(
    4.0, BEAT, config.patterns.broadcastRiffs, config.patterns.broadcastRounds, cCfg
  );
  assert.equal(clash.phases.length, config.patterns.broadcastRounds.length * 2);
  assert.ok(clash.playerCount > 0);
  assert.equal(clash.notes.filter((n) => n.enemy).length, clash.playerCount);
});

test("missed notes & enemy cues: idempotent sweep, clarity floor, enemy immunity", () => {
  const chart = makeChart(
    [
      { time: 2.0, lane: 0, enemy: true },
      { time: 2.5, lane: 1, enemy: true },
      { time: 4.0, lane: 0, enemy: false },
      { time: 4.5, lane: 1, enemy: false },
    ],
    { phases: [{ enemy: true, time: 2.0 }, { enemy: false, time: 4.0 }] }
  );
  const s = engine.createSession({
    modeId: "skirmish",
    district: { stem: "chords", color: "#ffbd59" },
    chart,
  });

  // Pressing during enemy turn triggers ignore (no ghost penalty!)
  assert.equal(engine.evaluatePress(s, 0, 2.0).kind, "ignore");
  assert.equal(s.ghost, 0);

  // Sweeping enemy turn marks enemy notes done, never missed
  const swEnemy = engine.sweepNotes(s, 2.6, BEAT, 2.6);
  assert.equal(swEnemy.enemyCues.length, 2);
  assert.equal(swEnemy.enemyTurn, true);
  assert.equal(s.miss, 0);
  assert.equal(chart.notes[0].state, "done");
  assert.equal(chart.notes[1].state, "done");

  // Sweeping past player notes marks them missed exactly once
  const swMiss1 = engine.sweepNotes(s, 6.0, BEAT, 6.0);
  assert.equal(swMiss1.missedNotes.length, 2);
  assert.equal(s.miss, 2);
  assert.equal(s.combo, 0);
  const swMiss2 = engine.sweepNotes(s, 6.5, BEAT, 6.5);
  assert.equal(swMiss2.missedNotes.length, 0);
  assert.equal(s.miss, 2);
});

test("audio latency compensation: auto output+base, manual offset, negative, clamping, disabled", () => {
  const auto = engine.computeAudioLatency({ ctx: { outputLatency: 0.08, baseLatency: 0.02 } }, config, 0);
  assert.ok(Math.abs(auto.autoSec - 0.1) < 1e-9);
  assert.ok(Math.abs(auto.totalSec - 0.1) < 1e-9);

  // Bluetooth headphone delay (+120ms manual on top of 50ms hardware)
  const bt = engine.computeAudioLatency({ ctx: { outputLatency: 0.04, baseLatency: 0.01 } }, config, 0.12);
  assert.ok(Math.abs(bt.totalSec - 0.17) < 1e-9);

  // Press arriving at rawAudioTime = note.time + totalLatency evaluates as exact Perfect (offset 0)
  const chart = makeChart([{ time: 3.0, lane: 2 }]);
  const s = engine.createSession({ modeId: "relay", district: { stem: "arp", color: "#91e9ed" }, chart });
  const eff = engine.effectiveTime(3.17, bt.totalSec);
  const res = engine.evaluatePress(s, 2, eff);
  assert.equal(res.kind, "perfect");
  assert.ok(Math.abs(res.offset) < 1e-9);

  // Negative manual offset shifts earlier
  const neg = engine.computeAudioLatency({ ctx: { outputLatency: 0, baseLatency: 0 } }, config, -0.05);
  assert.ok(Math.abs(neg.totalSec - (-0.05)) < 1e-9);

  // Runaway / invalid values clamped safely
  const clamped = engine.computeAudioLatency({ ctx: { outputLatency: 2.5, baseLatency: NaN } }, config, 9.0);
  assert.equal(clamped.autoSec, config.defaults.maxAutoLatencySec);
  assert.equal(clamped.manualSec, config.defaults.maxManualOffsetSec);

  // Disabled auto-latency ignores hardware values
  const customCfg = { ...config, defaults: { ...config.defaults, useOutputLatency: false } };
  const noAuto = engine.computeAudioLatency({ ctx: { outputLatency: 0.15, baseLatency: 0.05 } }, customCfg, 0.03);
  assert.equal(noAuto.autoSec, 0);
  assert.ok(Math.abs(noAuto.totalSec - 0.03) < 1e-9);
});

test("closest pending note wins & wrong lane triggers ghost only on player turn", () => {
  const s = engine.createSession({
    modeId: "relay",
    district: { stem: "drums", color: "#d4ee91" },
    chart: makeChart([
      { time: 2.0, lane: 0 },
      { time: 2.25, lane: 0 },
    ]),
  });

  // Wrong lane during active window does NOT consume lane 0 note
  assert.equal(engine.evaluatePress(s, 1, 2.0).kind, "ghost");
  assert.equal(s.chart.notes[0].state, "pending");

  // Pressing at 2.15 is closer to 2.25 (0.10) than 2.0 (0.15)
  const hit = engine.evaluatePress(s, 0, 2.15);
  assert.equal(hit.note, s.chart.notes[1]);
  assert.equal(hit.kind, "early");
  assert.equal(s.chart.notes[0].state, "pending");
});

test("full-chart simulations: perfect S, early/late C, missed D, latency shift, and custom config", () => {
  const runSim = (notes, pressEvents, opts = {}) => {
    const chart = makeChart(notes);
    const s = engine.createSession({
      modeId: opts.modeId || "relay",
      district: { stem: "lead", color: "#91adff" },
      chart,
      config: opts.config || config,
      overrides: opts.overrides || null,
    });
    const latSec = opts.latencySec || 0;
    for (const [rawT, lane] of pressEvents) {
      const effT = engine.effectiveTime(rawT, latSec);
      engine.sweepNotes(s, effT, BEAT, rawT);
      engine.evaluatePress(s, lane, effT);
    }
    engine.sweepNotes(s, engine.effectiveTime(chart.endTime + latSec + 0.1, latSec), BEAT, chart.endTime + latSec + 0.1);
    return engine.finalizeSession(s);
  };

  const pattern = [
    { time: 2.0, lane: 0 },
    { time: 2.5, lane: 1 },
    { time: 3.0, lane: 2 },
    { time: 3.5, lane: 3 },
    { time: 4.0, lane: 0 },
    { time: 4.5, lane: 2 },
  ];

  // 1. All perfect -> 100%, S, passed
  const perfect = runSim(pattern, pattern.map((n) => [n.time, n.lane]));
  assert.equal(perfect.accuracy, 1);
  assert.equal(perfect.rank, "S");
  assert.equal(perfect.passed, true);
  assert.equal(perfect.bestCombo, 6);

  // 2. All early/late good -> 65%, C, passed
  const goods = runSim(pattern, pattern.map((n, i) => [n.time + (i % 2 === 0 ? -0.11 : 0.11), n.lane]));
  assert.ok(Math.abs(goods.accuracy - 0.65) < 1e-9);
  assert.equal(goods.rank, "C");
  assert.equal(goods.passed, true);

  // 3. All missed -> 0%, D, failed
  const missed = runSim(pattern, []);
  assert.equal(missed.accuracy, 0);
  assert.equal(missed.rank, "D");
  assert.equal(missed.passed, false);

  // 4. Simulated 100ms output latency: uncompensated degrades to Good Late; compensated achieves 100% S!
  const delayedPresses = pattern.map((n) => [n.time + 0.1, n.lane]);
  const uncomp = runSim(pattern, delayedPresses, { latencySec: 0 });
  const comp = runSim(pattern, delayedPresses, { latencySec: 0.1 });
  assert.ok(uncomp.accuracy < 0.7, `expected uncompensated accuracy < 0.7, got ${uncomp.accuracy}`);
  assert.equal(comp.accuracy, 1);
  assert.equal(comp.rank, "S");

  // 5. Custom config overrides alter windows cleanly without engine edits
  const tightRes = runSim(
    [{ time: 2.0, lane: 0 }],
    [[2.04, 0]],
    { overrides: { perfectWindow: 0.02, goodWindow: 0.1 } }
  );
  assert.ok(Math.abs(tightRes.accuracy - 0.65) < 1e-9);
});

test("NPC clue states: data-driven buckets, idempotency, positions, and priority ladder", () => {
  const state = { evidence: {}, posters: {}, exhibits: {}, landmarks: {}, quests: {}, broadcasted: false };
  const cEv = { id: "ev1", quest: { stem: "chords", itemColor: "#ff85bc" } };
  const cPost = { id: "p_plaza", source: "poster", quest: { stem: "lead", itemColor: "#91adff" } };
  const cEx = { id: "ex1", source: "exhibit", interiorId: "arcade", quest: { stem: "arp", itemColor: "#91e9ed" } };
  const cLm = { id: "lm1", source: "landmark", interviewNpc: "Mara", prompt: "Ask Mara", quest: { stem: "bass", itemColor: "#f5b17c" } };

  for (const c of [cEv, cPost, cEx, cLm]) {
    assert.equal(cluesApi.isClueFound(state, c), false);
    assert.equal(cluesApi.markClueFound(state, c), true);
    assert.equal(cluesApi.markClueFound(state, c), false, "second mark must be idempotent");
    assert.equal(cluesApi.isClueFound(state, c), true);
  }
  assert.equal(state.evidence.ev1, true);
  assert.equal(state.posters.p_plaza, true);
  assert.equal(state.exhibits.ex1, true);
  assert.equal(state.landmarks.lm1, true);

  const pos = cluesApi.cluePosition(cPost, { posters: [{ id: "p_plaza", x: 100, y: 200 }] });
  assert.deepEqual(pos, { id: "p_plaza", x: 100, y: 200 });
  const doorPos = cluesApi.cluePosition(cEx, { doors: [{ interiorId: "arcade", door: { x: 50, y: 60 } }] });
  assert.deepEqual(doorPos, { x: 50, y: 60 });

  // Priority ladder: turnIn > questStep > interviewClue > questStart > finale > ready > questActive > chatter
  const npc = { name: "Mara", color: "#5ce1d6", finaleLine: "Party!", readyLine: "Go!" };
  const bassQuest = { stem: "bass", itemColor: "#f5b17c", steps: [{ type: "investigation", clues: [cLm] }, { type: "turnIn", npc: "Mara", prompt: "Turn in" }] };
  const unfoundLm = { ...cLm, id: "lm2" };
  const st2 = { evidence: {}, posters: {}, exhibits: {}, landmarks: {}, quests: { bass: "active" }, broadcasted: false };
  const iv = cluesApi.resolveNpcState(npc, {
    state: st2,
    quests: [bassQuest],
    clues: [unfoundLm],
    activeStepFn: () => ({ idx: 0, step: bassQuest.steps[0] }),
    questForNpcFn: () => null,
  });
  assert.equal(iv.id, "interviewClue");
  assert.equal(iv.badge, "?");
  assert.equal(iv.prompt, "Ask Mara");

  const ti = cluesApi.resolveNpcState(npc, {
    state: st2,
    quests: [bassQuest],
    clues: [unfoundLm],
    activeStepFn: () => ({ idx: 1, step: bassQuest.steps[1] }),
    questForNpcFn: () => bassQuest,
  });
  assert.equal(ti.id, "turnIn");
  assert.equal(ti.badge, "★");

  // Once clue collected and quest powered, falls back to chatter / finale
  cluesApi.markClueFound(st2, unfoundLm);
  st2.quests.bass = "powered";
  st2.broadcasted = true;
  const fin = cluesApi.resolveNpcState(npc, {
    state: st2,
    quests: [bassQuest],
    clues: [unfoundLm],
    activeStepFn: () => null,
    questForNpcFn: () => bassQuest,
  });
  assert.equal(fin.id, "finale");
  assert.equal(fin.badge, null);
});

test("save compatibility: legacy relay/quest flags preserved and audioOffsetMs sanitized", () => {
  const legacy = {
    captured: { drums: true, chords: true },
    ranks: { drums: "S", chords: "A" },
    mutedStems: { drums: false, chords: true },
    quests: { drums: "powered", chords: "active", bass: "hasItem" },
    questProgress: { drums: 2, chords: 1, bass: 1 },
    evidence: { "chords-cctv": true },
    exhibits: { "east-archive": true },
    landmarks: { "quay-ledger": true },
    posters: { p_plaza: true },
    bearings: { "bass-quay": 175 },
    harborInvestigations: true,
    arpInvestigation: true,
    leadInvestigation: true,
    audioOffsetMs: 999,
  };
  const { save } = loadSaveSandbox({ pirate_radio_city_v3: JSON.stringify(legacy) });
  const loaded = save.loadState();
  assert.equal(loaded.captured.drums, true);
  assert.equal(loaded.captured.chords, true);
  assert.equal(loaded.ranks.drums, "S");
  assert.equal(loaded.mutedStems.chords, true);
  assert.equal(loaded.quests.drums, "powered");
  assert.equal(loaded.quests.chords, "powered"); // legacy capture auto-powers relay
  assert.equal(loaded.quests.bass, "hasItem");
  assert.equal(loaded.evidence["chords-cctv"], true);
  assert.equal(loaded.exhibits["east-archive"], true);
  assert.equal(loaded.landmarks["quay-ledger"], true);
  assert.equal(loaded.posters.p_plaza, true);
  assert.equal(loaded.bearings["bass-quay"], 175);
  assert.equal(loaded.audioOffsetMs, 250); // clamped safely

  // Missing offset defaults to 0 on older v2 saves
  const { save: save2 } = loadSaveSandbox({ pirate_radio_city_v2: JSON.stringify({ captured: { brass: true } }) });
  const old = save2.loadState();
  assert.equal(old.captured.brass, true);
  assert.equal(old.quests.brass, "powered");
  assert.equal(old.audioOffsetMs, 0);
});
