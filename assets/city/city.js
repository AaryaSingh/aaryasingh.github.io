/* Pirate Radio City. Input, simulation, camera and Canvas 2D composition. */
"use strict";

(() => {
  const W = window.PIRATE_WORLD;
  const { WORLD, SPAWN, RIDGE_Y, CANAL_Y, BRIDGES, PIER, WEST_PIER, ISLAND, ISLANDS, LIGHTHOUSE, DISTRICTS, STEM_DISTRICTS,
    FOUNTAIN, PARK_COURT, SHRINE_ARCHES, OBSERVATORY_SCOPE, SUBWAY_PORTALS, TRAIN_TRACKS, BUILDINGS,
    TOWER, SECRET_CASSETTE, FIELD_TAPES, CAT, LAMPS, TREES, BENCHES, PROPS, VENDING,
    CABLES, CANOPY_ZONES, LIGHT_SHAFTS, PUDDLES, STRING_LIGHTS, BOATS, NPCS, PEDESTRIANS,
    CARS, QUESTS, INTERIORS, KOI_POND, DANCEFLOOR, LANDMARKS, FERRY_STOPS, DOORS,
    PLAYER_CAR_START, PLAYER_BOAT_START, pointOnDeck, resolveCircleCollisions, currentDistrict } = W;
  const { BPM, BEAT, LOOP_BARS } = window.PIRATE_CONSTS;
  const CHUNK = window.PIRATE_CHUNK;
  const challenges = window.CityChallenges;
  const bureau = window.CityBureau;
  const chamber = window.CityChamber;
  const motion = window.CityMotion;
  const clueLogic = window.CityClues;
  const tunerConfig = window.CityTunerConfig;
  const WIDEST_ZOOM = 0.72;
  const MARGIN_X = 70, MARGIN_Y = 90;

  const { defaultState, loadState, writeState } = window.CitySave;
  const LANE_KEYS = Object.fromEntries((tunerConfig?.lanes || []).map((l) => [l.key, l.id]));
  const $ = (id) => document.getElementById(id);

  const canvas = $("world");
  const ctx = canvas.getContext("2d", { alpha: false });
  const miniCanvas = $("minimap");
  const atlas = $("atlas");
  const atlasCanvas = $("atlas-canvas");
  const atlasDestination = $("atlas-destination");
  const chamberDialog = $("chamber-dialog");
  const chamberCanvas = $("chamber-canvas");
  const cityMap = new window.CityMap(W);

  const audio = new window.PirateAudio();
  const gfx = new window.PirateGraphics(W);
  const tuner = window.createCityTuner({
    audio,
    rgba: (color, alpha) => gfx.rgba(color, alpha),
    onFinish: finishTuning,
    config: tunerConfig,
    getLatencyOffsetSec: () => (state.audioOffsetMs || 0) / 1000,
  });
  const arcade = window.createCityArcade({
    getBest: () => state.arcadeBest,
    saveBest: (score) => { state.arcadeBest = score; saveState(); },
    playFx: (kind) => audio.fx(kind),
    onTrace: () => collectClue(arcadeClue),
    onClose: () => {
      mode = "roam";
      if (arcadeTrace && state.evidence[arcadeClue.id]) showClueNotice("Cabinet trace saved", "arp");
      arcadeTrace = false;
    },
  });
  const tasks = window.createCityTasks({
    playFx: (kind, arg) => audio.fx(kind, arg),
    onClose: () => { if (mode === "task") mode = "roam"; },
  });
  let deductionCooldownUntil = 0;
  const grainPattern = ctx.createPattern(gfx.getGrain(), "repeat");
  const canopyPattern = ctx.createPattern(gfx.getCanopyMask(), "repeat");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

  let state = loadState();
  function saveState() {
    mapDirty = true;
    updateWaypoint();
    writeState(state);
  }
  const questForStem = (stem) => QUESTS.find((q) => q.stem === stem);
  const questForNpc = (name) => QUESTS.find((q) => q.npc === name);
  const challengeEntries = QUESTS.flatMap((quest) => quest.steps
    .map((step, index) => ({ quest, step, index }))
    .filter((entry) => entry.step.type === "challenge"));
  const tubeRace = challengeEntries.find((entry) => entry.step.kind === "car-race");
  const tubeCrate = challenges.gatesFor("car-race").at(-1);
  let tubeDropAt = -Infinity;
  const chordsQuest = tubeRace.quest;
  const investigations = QUESTS.filter((q) => q.steps[0].type === "investigation");
  const clues = investigations.flatMap((quest) => quest.steps[0].clues.map((clue) => ({ ...clue, quest })));
  const streetClues = clues.filter((clue) => !clue.interiorId && !clue.source);
  const leadQuest = investigations.find((q) => q.stem === "lead");
  const annexDoor = DOORS.find((door) => door.interiorId === "bureau-annex");
  let annexRun = false;
  const chamberTouch = { x: 0, y: 0 };
  const arcadeClue = clues.find((clue) => clue.cabinet);
  let arcadeTrace = false;
  let mirrorPass = 0;
  let mirrorAngles = [false, false, true];
  let openDecoder = false;
  let decoderInput = [];
  const harborRecoveries = challengeEntries.filter(({ step }) => ["harbor", "boat-race"].includes(step.kind))
    .map((entry) => ({ ...entry, recovery: entry.quest.steps[entry.index + 1],
      float: challenges.gatesFor(entry.step.kind).at(-1) }));
  let openSalvage = false;
  let salvageInput = [];
  const isRelayPowered = (stem) => !!state.captured[stem] || state.quests[stem] === "powered";
  function activeStep(q) {
    const st = state.quests[q.stem] || "idle";
    if (st !== "active" && st !== "hasItem") return null;
    const idx = Math.max(0, Math.min(q.steps.length - 1, state.questProgress[q.stem] || 0));
    return { idx, total: q.steps.length, step: q.steps[idx] };
  }
  function canStartChallenge(entry) {
    if (entry === tubeRace && state.tubeAtFinish) return false;
    const active = activeStep(entry.quest);
    if (active?.step.type === "recovery") return false;
    return active?.idx >= entry.index || isRelayPowered(entry.quest.stem);
  }

  function beginQuest(q) {
    const first = q.steps[0];
    const skipPosters = first.type === "posters" && posterCount() >= first.count;
    state.quests[q.stem] = "active";
    state.questProgress[q.stem] = skipPosters ? 1 : 0;
    saveState(); syncDeckUI();
    if (skipPosters && first.doneCards) showConversation(first.doneCards);
    else if (skipPosters) showDialogue(q.npc, first.doneLine);
    else if (q.startCards?.length) showConversation(q.startCards);
    else showDialogue(q.npc, q.startLine);
    if (first.type === "investigation" && clueCount(q)) {
      showClueNotice(clueCount(q) === first.clues.length ? "Connection ready" : "Evidence on file", q.stem);
    }
  }

  function questTargetsDoor(doorInteriorId) {
    if (clues.some((clue) => clue.interiorId === doorInteriorId && !clueFound(clue) &&
        activeStep(clue.quest)?.step.type === "investigation")) return true;
    return QUESTS.some((q) => {
      const a = activeStep(q);
      return a && ["item", "switch", "decode", "roomBattle"].includes(a.step.type) && a.step.interiorId === doorInteriorId;
    });
  }
  function activeInteriorSteps(roomId) {
    const out = [];
    for (const q of QUESTS) {
      const a = activeStep(q);
      if (a && ["item", "switch", "decode", "roomBattle"].includes(a.step.type) && a.step.interiorId === roomId) {
        out.push({ quest: q, ...a });
      }
    }
    return out;
  }
  function activeNpcSteps(name) {
    return clueLogic.activeNpcSteps(QUESTS, activeStep, name);
  }
  function getNpcState(npc) {
    return clueLogic.resolveNpcState(npc, {
      state,
      quests: QUESTS,
      clues,
      activeStepFn: activeStep,
      questForNpcFn: questForNpc,
      allCaptured: capturedCount() === STEM_DISTRICTS.length,
    });
  }
  function advanceQuest(q, fxX, fxY, skipDialogue = false) {
    if (!q || state.quests[q.stem] === "powered") return;
    const curIdx = state.questProgress[q.stem] || 0;
    if (curIdx >= q.steps.length - 1) return;
    const doneStep = q.steps[curIdx];
    const nextIdx = Math.min(q.steps.length - 1, curIdx + 1);
    state.questProgress[q.stem] = nextIdx;
    const nextStep = q.steps[nextIdx];
    if (nextStep && nextStep.type === "turnIn") state.quests[q.stem] = "hasItem";
    saveState(); syncDeckUI();
    audio.fx(doneStep.type === "switch" ? "poweron" : "item");
    if (typeof fxX === "number") burstSparks(fxX, fxY, q.itemColor, 26);
    if (skipDialogue) return;
    if (doneStep.doneCards?.length) {
      showConversation(doneStep.doneCards);
    } else if (doneStep.doneLine) {
      const colon = doneStep.doneLine.indexOf(": ");
      if (doneStep.type === "npc" && colon > 0) {
        showDialogue(doneStep.doneLine.slice(0, colon), doneStep.doneLine.slice(colon + 2));
      } else {
        showToast(doneStep.doneLine, 4.4);
      }
    }
  }
  function isUnderBridge(x, y) {
    return BRIDGES.some((br) => x >= br.x - 6 && x <= br.x + br.w + 6 && y >= br.y && y <= br.y + br.h);
  }
  gfx.setEco(state.eco);
  gfx.setPostProfile(state.look);

  const capturedCount = () => STEM_DISTRICTS.filter((d) => state.captured[d.stem]).length;
  const tapeCount = () => FIELD_TAPES.filter((t) => state.tapes[t.id]).length;
  const posterCount = () => bureau.POSTERS.filter((p) => !!state.posters[p.id]).length;

  // City beat pulsing stays still when silent or muted, scaling from 0 to 1 as relays go live.
  function musicPulseScale() {
    if (!audio.running || audio.muted || audio.volume <= 0.001) return 0;
    const live = STEM_DISTRICTS.filter((d) => state.captured[d.stem] && !state.mutedStems[d.stem]).length;
    if (live <= 0) return 0;
    return Math.min(1, live / STEM_DISTRICTS.length);
  }
  function nearConnectedRelay(x, y) {
    if (state.broadcasted) return true;
    for (const d of STEM_DISTRICTS) {
      if (!state.captured[d.stem] || state.mutedStems[d.stem]) continue;
      if (Math.hypot(x - d.booth.x, y - d.booth.y) <= d.fadeRadius) return true;
    }
    return false;
  }

  // Expanded 15-beat panoramic Prologue cutscene (cutting off all 6 relays live) & 9-beat explosive Finale Bureau blast-off cutscene!
  let cutsceneKind = null; // "prologue" | "finale" | null
  let prologueIdx = -1;
  let prologueTarget = null;
  const prologueCutStems = new Set();
  const prologueCutFlash = Object.create(null);
  let finaleOpenSleeve = false;
  let finaleBoomed = false;
  let cineFlash = 0;
  const inspectorAtSpire = window.CityFinale.stage(TOWER);
  let inspectorBlast = null;
  const finaleUnits = [];
  const finaleBlasts = [];
  const twinkles = [];

  function relayBooth(stem) {
    const d = STEM_DISTRICTS.find((x) => x.stem === stem);
    return d ? d.booth : TOWER;
  }

  function broadcastReport() {
    if (!state.evidenceAired) return "This is 00.00 FM. All six stations are live. Each crew has its own frequency again.";
    if (state.evidence["lead-master-recording"]) {
      return "Here's the recording from Far Lantern. That's Inspector Mute authorizing the shutdown. Every relay has a copy of the order.";
    }
    return "Needle Island recorded the shutdown order. The harbor ledger shows where the Bureau sent the limiters. Every station has a copy.";
  }

  const { prologue: PROLOGUE_BEATS, finale: FINALE_BEATS } = window.CityCutscenes.create({
    relayBooth, TOWER, SPAWN, inspectorAtSpire, broadcastReport,
  });

  function stageFinaleUnits() {
    finaleUnits.length = 0;
    const spots = [
      { kind: "jammer", dx: -175, dy: 120, ang: -0.35 },
      { kind: "jammer", dx: 175, dy: 120, ang: Math.PI + 0.35 },
      { kind: "jammer", dx: -120, dy: 195, ang: -1.0 },
      { kind: "jammer", dx: 120, dy: 195, ang: -2.14 },
      { kind: "sweep",  dx: -245, dy: 175, ang: -0.15 },
      { kind: "sweep",  dx: 245, dy: 175, ang: Math.PI + 0.15 },
    ];
    for (const s of spots) {
      finaleUnits.push({
        sprite: s.kind, x: TOWER.x + s.dx, y: TOWER.y + s.dy,
        vx: 0, vy: 0, angle: s.ang, spin: 0, scale: 1, blasted: false, puffCd: 0,
      });
    }
  }

  function triggerBureauExplosion() {
    if (finaleBoomed) return;
    finaleBoomed = true;
    inspectorBlast = window.CityFinale.beginBlast(inspectorAtSpire, reduceMotion);
    cineFlash = reduceMotion ? 0 : 0.38;
    camShake = reduceMotion ? 0 : 1.1;
    finalePulse = 2.0;
    audio.fx("broadcast");
    // Launch the full Web Audio finale drop!
    launchFinaleDrop(false);
    // 6 massive rainbow sonic shockwaves + explosion sparks from the Spire!
    for (const d of reduceMotion ? STEM_DISTRICTS.slice(0, 1) : STEM_DISTRICTS) {
      ripples.push({ x: TOWER.x, y: TOWER.y, r: 30, maxR: 1350, speed: 420 + d.index * 65, color: d.color, alpha: 0.92 });
      if (!reduceMotion) burstSparks(TOWER.x, TOWER.y - 80, d.color, 12);
    }
    for (let i = 0; !reduceMotion && i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      finaleBlasts.push({
        x: TOWER.x + Math.cos(a) * 58, y: TOWER.y + 40 + Math.sin(a) * 34,
        r: 16, maxR: 135, life: 0.72, max: 0.72, color: i % 2 ? "#ffd166" : "#ff85bc",
      });
    }
    if (reduceMotion) finaleUnits.length = 0;
    // Send the staged Bureau vehicles out across the plaza.
    for (let i = 0; i < finaleUnits.length; i++) {
      const u = finaleUnits[i];
      const ang = Math.atan2(u.y - TOWER.y, u.x - TOWER.x);
      const spd = 460 + (i % 3) * 85;
      u.blasted = true;
      u.vx = Math.cos(ang) * spd;
      u.vy = Math.sin(ang) * spd - 140;
      u.spin = (i % 2 === 0 ? 1 : -1) * (8 + (i % 3) * 2.5);
      finaleBlasts.push({ x: u.x, y: u.y, r: 10, maxR: 88, life: 0.58, max: 0.58, color: "#ffbd59" });
      burstSparks(u.x, u.y, "#ffbd59", 24);
      burstSparks(u.x, u.y, "#fff4d8", 12);
    }
    // Clear live patrolling units only once the player has actually broadcast the finale!
    if (state.broadcasted) bureauState.units = [];
    mapDirty = true;
  }

  function spawnFireworks() {
    if (reduceMotion) return;
    for (let i = 0; i < 3; i++) {
      const fx = TOWER.x + (Math.random() - 0.5) * 520;
      const fy = TOWER.y - 160 + (Math.random() - 0.5) * 220;
      const col = STEM_DISTRICTS[Math.floor(Math.random() * STEM_DISTRICTS.length)].color;
      burstSparks(fx, fy, col, 22);
      finaleBlasts.push({ x: fx, y: fy, r: 8, maxR: 62, life: 0.52, max: 0.52, color: col });
    }
  }

  function activeCutsceneBeats() {
    return cutsceneKind === "finale" ? FINALE_BEATS : PROLOGUE_BEATS;
  }

  function cutsceneHint(beats) {
    return `${prologueIdx + 1}/${beats.length} · SPACE / E / CLICK · ${prologueIdx === beats.length - 1 ? "FINISH" : "NEXT"} · ESC · SKIP`;
  }

  function showCutsceneBeat() {
    const beats = activeCutsceneBeats();
    const beat = beats[prologueIdx];
    if (!beat) { endPrologue(); return; }
    prologueTarget = beat.cam();
    if (cutsceneKind === "finale") {
      cam.x = prologueTarget.x;
      cam.y = prologueTarget.y;
    }
    let stamp = beat.stamp;
    if (beat.cutoffStem) {
      const relay = STEM_DISTRICTS.find((d) => d.stem === beat.cutoffStem);
      stamp = `${stamp} · ${relay.relayLabel} CUT OFF · ${relay.label}`;
      prologueCutStems.add(beat.cutoffStem);
      prologueCutFlash[beat.cutoffStem] = 1.0;
      const b = relay.booth;
      finaleBlasts.push({ x: b.x, y: b.y - 24, r: 10, maxR: 112, life: 0.62, max: 0.62, color: beat.ripple || "#ff765c" });
      burstSparks(b.x, b.y - 26, "#ffbd59", 18);
    }
    const card = $("cine-card");
    if (card) { card.textContent = stamp || ""; card.hidden = !stamp; }
    if (beat.shake && !reduceMotion) camShake = Math.max(camShake, beat.shake);
    if (beat.ripple) ripples.push({ x: prologueTarget.x, y: prologueTarget.y, r: 24, maxR: 480, speed: 340, color: beat.ripple, alpha: 0.78 });
    if (beat.sparks && !reduceMotion) burstSparks(prologueTarget.x, prologueTarget.y, beat.sparks, 30);
    if (beat.fx === "explode") triggerBureauExplosion();
    else if (beat.fx === "fireworks") { audio.fx("unlock"); spawnFireworks(); }
    else if (beat.fx) audio.fx(beat.fx);
    const label = beat.fx === "explode" ? "SIGNAL BURST · ESC · SKIP" : cutsceneHint(beats);
    const body = typeof beat.text === "function" ? beat.text() : beat.text;
    renderDialogueCard(beat.speaker, body, beat.portrait, true, label);
    dialogue.holdManual();
  }

  function startPrologue() {
    if (challenge || activeInterior || mode === "chamber") return;
    toggleHelp(false);
    cutsceneKind = "prologue";
    inspectorBlast = null;
    prologueCutStems.clear();
    for (const k of Object.keys(prologueCutFlash)) delete prologueCutFlash[k];
    finaleBlasts.length = 0;
    mode = "prologue";
    prologueIdx = 0;
    keys.clear();
    $("toast").hidden = true;
    $("topbar").hidden = true;
    $("deck-bar").hidden = true;
    $("minimap-wrap").hidden = true;
    $("quest-chip").hidden = true;
    $("prompt").hidden = true;
    $("bureau-jam").hidden = true;
    $("app").classList.add("prologue-active");
    showCutsceneBeat();
  }

  function startFinaleCutscene(openSleeveAfter = false) {
    if (!state.broadcasted || (!openSleeveAfter && (challenge || activeInterior || mode !== "roam"))) return;
    toggleHelp(false);
    cutsceneKind = "finale";
    inspectorBlast = null;
    finaleOpenSleeve = openSleeveAfter;
    finaleBoomed = false;
    finaleBlasts.length = 0;
    twinkles.length = 0;
    cineFlash = 0;
    const cf = $("cine-flash"); if (cf) cf.style.opacity = "0";
    mode = "prologue";
    prologueIdx = 0;
    keys.clear();
    vehicle = null;
    activeInterior = null;
    audio.setIndoor(false);
    stageFinaleUnits();
    $("toast").hidden = true;
    $("topbar").hidden = true;
    $("deck-bar").hidden = true;
    $("minimap-wrap").hidden = true;
    $("quest-chip").hidden = true;
    $("prompt").hidden = true;
    $("bureau-jam").hidden = true;
    $("app").classList.add("prologue-active");
    showCutsceneBeat();
  }

  function advancePrologue() {
    if (inspectorBlast && inspectorBlast.elapsed < inspectorBlast.hold) return;
    prologueIdx++;
    if (prologueIdx >= activeCutsceneBeats().length) endPrologue();
    else showCutsceneBeat();
  }

  function endPrologue() {
    const wasFinale = cutsceneKind === "finale";
    const openSlv = finaleOpenSleeve;
    cutsceneKind = null;
    inspectorBlast = null;
    prologueIdx = -1;
    prologueTarget = null;
    prologueCutStems.clear();
    for (const k of Object.keys(prologueCutFlash)) delete prologueCutFlash[k];
    finaleUnits.length = 0;
    finaleBlasts.length = 0;
    twinkles.length = 0;
    cineFlash = 0;
    const cf = $("cine-flash"); if (cf) cf.style.opacity = "0";
    finaleOpenSleeve = false;
    if (!wasFinale) {
      state.prologueSeen = true;
      saveState();
    } else if (state.broadcasted) {
      finaleBoomed = true;
      bureauState.units = [];
    } else {
      bureau.syncPatrolCount(bureauState, capturedCount(), state.broadcasted);
    }
    mode = "roam";
    $("app").classList.remove("prologue-active");
    const cc = $("cine-card"); if (cc) cc.hidden = true;
    setDialogueHint("ESC / CLICK · DISMISS");
    dismissDialogue(true);
    $("topbar").hidden = false;
    $("deck-bar").hidden = false;
    updateRadarVisibility();
    if (isTouch) { $("touch-pad").hidden = false; $("touch-dash").hidden = false; }
    syncDeckUI();
    if (wasFinale) {
      if (openSlv) openSleeve();
      else showToast(state.broadcasted ? "★ ON AIR · Pirate Radio City is free! ★" : "★ Encore replay complete · Patrols still active ★", 4.0);
    } else {
      showToast("Start at Subway Grate (NW) or open the map (M) to pick any relay.", 4.2);
    }
  }

  const dialogueCursor = new Map();
  function nextLine(key, list, fallback) {
    if (!Array.isArray(list) || !list.length) return fallback;
    const idx = dialogueCursor.get(key) || 0;
    dialogueCursor.set(key, (idx + 1) % list.length);
    return list[idx];
  }

  function speakActor(actor) {
    if (!actor) return;
    const id = actor.name || "anon";
    if (state.broadcasted && (actor.finaleLines || actor.finaleLine)) {
      showDialogue(actor.name, nextLine(`${id}:finale`, actor.finaleLines, actor.finaleLine));
      return;
    }
    if (capturedCount() === STEM_DISTRICTS.length && !state.broadcasted && (actor.readyLines || actor.readyLine)) {
      showDialogue(actor.name, nextLine(`${id}:ready`, actor.readyLines, actor.readyLine));
      return;
    }
    const q = questForNpc(actor.name);
    if (q) {
      const st = state.quests[q.stem] || "idle";
      if (st === "idle") {
        if (q.startCards?.length) showConversation(q.startCards);
        else showDialogue(actor.name, q.startLine);
        return;
      }
      if (st === "active") {
        const a = activeStep(q);
        if (a?.step.remindCards?.length) showConversation(a.step.remindCards);
        else showDialogue(actor.name, a ? `Next step (${a.idx + 1}/${a.total}): ${a.step.hint}.` : q.activeLine);
        return;
      }
      if (st === "hasItem") {
        if (q.turnInCards?.length) showConversation(q.turnInCards);
        else showDialogue(actor.name, q.turnInLine);
        return;
      }
    }
    // Secondary quest NPCs repeat helpful stage-aware reminders until that quest is powered!
    for (const quest of QUESTS) {
      if (state.quests[quest.stem] !== "active" && state.quests[quest.stem] !== "hasItem") continue;
      const idxNow = state.questProgress[quest.stem] || 0;
      for (let i = 0; i <= idxNow && i < quest.steps.length; i++) {
        const stp = quest.steps[i];
        if (stp.type === "npc" && stp.npc === actor.name && stp.afterCards?.length) {
          showConversation(stp.afterCards);
          return;
        }
      }
    }
    showDialogue(actor.name, nextLine(`${id}:base`, actor.lines, actor.line));
  }
  function pickDialogue(actor) {
    if (!actor) return "";
    const id = actor.name || "anon";
    if (state.broadcasted && (actor.finaleLines || actor.finaleLine)) {
      return nextLine(`${id}:finale`, actor.finaleLines, actor.finaleLine);
    }
    if (capturedCount() === STEM_DISTRICTS.length && !state.broadcasted && (actor.readyLines || actor.readyLine)) {
      return nextLine(`${id}:ready`, actor.readyLines, actor.readyLine);
    }
    const q = questForNpc(actor.name);
    if (q) {
      const st = state.quests[q.stem] || "idle";
      if (st === "idle") return q.startLine;
      if (st === "active") {
        const a = activeStep(q);
        return a ? `Next step (${a.idx + 1}/${a.total}): ${a.step.hint}.` : q.activeLine;
      }
      if (st === "hasItem") return q.turnInLine;
    }
    return nextLine(`${id}:base`, actor.lines, actor.line);
  }

  let started = false;
  let mode = "title";
  let vw = window.innerWidth, vh = window.innerHeight, dpr = 1;

  const player = {
    x: SPAWN.x, y: SPAWN.y, z: 0, vz: 0, vx: 0, vy: 0, facing: -Math.PI / 2, r: 14,
    stepTimer: 0, walkPhase: 0, dashTime: 0, dashCooldown: 0, syncDash: false,
    bumpVx: 0, bumpVy: 0, bumpCooldown: 0,
    flying: false, thrust: false, fuel: 1, takeoffX: SPAWN.x, takeoffY: SPAWN.y,
  };
  let activeInterior = null; // null outdoors, or INTERIORS[id] object
  let returnDoor = null;
  let lastQuestText = "";
  let evidenceGuides = [];
  let camShake = 0;
  const inPlayer = { x: 330, y: 340, vx: 0, vy: 0, facing: -Math.PI / 2, r: 14, walkPhase: 0, stepTimer: 0 };

  // Drivable vehicles: Neon Cruiser car + Harbor Launch boat!
  let vehicle = null; // null | "car" | "boat"
  const playerCar = { x: PLAYER_CAR_START.x, y: PLAYER_CAR_START.y, angle: PLAYER_CAR_START.angle, speed: 0, boost: 0, hornCd: 0 };
  const playerBoat = { x: PLAYER_BOAT_START.x, y: PLAYER_BOAT_START.y, angle: PLAYER_BOAT_START.angle, speed: 0, boost: 0, hornCd: 0 };
  const wakes = [];       // boat foam rings
  const boatWakePts = []; // world-space Kelvin V-wake ribbon pairs
  const tireGlows = [];   // connected twin car boost ribbon nodes
  let tireRibbonBreak = true;
  let boatWakeBreak = true;
  let boatWakeTimer = 0;
  const carGhosts = [];   // faded custom-sprite dash afterimages
  const bureauFlee = [];  // retreating Bureau vehicles after defeated races/skirmishes
  let carGhostTimer = 0;
  const scarf = Array.from({ length: 10 }, () => ({ x: SPAWN.x, y: SPAWN.y - 12 }));
  const playerTrail = [];
  const stepDust = [];
  const cam = { x: SPAWN.x, y: SPAWN.y - Math.min(64, vh*.09/cameraZoom()) };
  const keys = new Set();
  const touchVec = { x: 0, y: 0, active: false };
  const touchGear = $("touch-gear");
  const touchJump = $("touch-jump");
  const touchFly = $("touch-fly");
  const fuelHud = $("fuel-hud");
  const fuelMeter = $("fuel-meter");
  const gearShop = DOORS.find((door) => door.interiorId === "boot-shop");
  const ripples = [];
  const particles = [];
  const steam = [];
  const renderables = [];
  const rain = Array.from({ length: 78 }, () => ({
    x: Math.random() * 1800, y: Math.random() * 1100,
    len: 10 + Math.random() * 16, speed: 250 + Math.random() * 180,
    alpha: 0.08 + Math.random() * 0.14,
  }));
  // Shifted 9200×6200 firefly groves (Echo Park, Bamboo Overlook, Plaza & Harbor Islands!)
  const fireflies = Array.from({ length: 42 }, (_, i) => {
    if (i < 16) return { x: 5190 + Math.random() * 360, y: 2840 + Math.random() * 410, phase: Math.random() * Math.PI * 2, c: i % 3 === 0 ? "#8ee6a8" : "#ffe6b0" };
    if (i < 24) return { x: 2340 + Math.random() * 560, y: 1310 + Math.random() * 290, phase: Math.random() * Math.PI * 2, c: "#f7a8c4" };
    if (i < 32) return { x: 4300 + Math.random() * 600, y: 2840 + Math.random() * 420, phase: Math.random() * Math.PI * 2, c: "#ffd8b0" };
    if (i < 37) return { x: 1000 + Math.random() * 440, y: 5470 + Math.random() * 280, phase: Math.random() * Math.PI * 2, c: "#ffcf87" };
    return { x: 7760 + Math.random() * 440, y: 5470 + Math.random() * 280, phase: Math.random() * Math.PI * 2, c: "#80f0d8" };
  });
  // Cheap pooled screen-space rain splash rings & fluttering ambient sakura/gold petals!
  const rainSplashes = Array.from({ length: 20 }, () => ({ x: Math.random() * 1400, y: Math.random() * 900, t: Math.random() * 0.4, max: 0.28 + Math.random() * 0.16 }));
  const petals = Array.from({ length: 22 }, (_, i) => ({
    x: Math.random() * 1400, y: Math.random() * 900,
    vx: 16 + Math.random() * 18, vy: 22 + Math.random() * 20,
    phase: Math.random() * Math.PI * 2,
    c: i % 3 === 0 ? "#f7a8c4" : i % 3 === 1 ? "#ffe5a3" : "#b8f4ff",
  }));

  let train = { x: 600, active: false, timer: 4 };
  let catPurr = 0;
  let bureauState = bureau.createState();
  let lastJamPct = -1;
  let chamberRun = null;
  let chamberLostRelay = null;
  let lastListenerText = "";
  let clueTab = false;
  let clueCase = "bureau";
  let clueNoticeCase = "chords";
  let clueNoticeTimer;
  let clueHits = [];
  let selectedClueId = "copper-exchange";

  let stemSlotRefs = [];
  let lastSignalText = "";
  let lastDistrictId = "";
  let lastClockChipText = "";
  let fpsFrames = 0, fpsAcc = 0, fpsValue = 60;
  let nearby = null;
  let toastTimer = 0;
  let mapDirty = true, mapX, mapY, mapHeading, lastMapFrame = -Infinity;
  if (state.questProgress.lead >= 3) removeMarketPatrol();
  let minimapOpen = true;
  let waypoint = null;
  let atlasZoom = false;
  let atlasMarkers = [];
  let atlasHits = [];
  let dialogOpener = null;
  let helpOpen = false;
  let lastFrame = performance.now();
  let finalePulse = 0;
  let finaleShow = null; // { startTime, dropTime, endTime, dropped }
  let warpBusy = false;
  let warpTimer = 0;
  function cancelWarp() {
    if (warpTimer) { clearTimeout(warpTimer); warpTimer = 0; }
    warpBusy = false;
    const flash = $("warp-flash");
    if (flash) { flash.classList.remove("active"); flash.hidden = true; }
  }
  let challenge = null;
  let previousBoat = null;
  let previousCar = null;

  audio.onStep((step, absStep) => {
    if (step % 4 === 0) {
      const c = capturedCount();
      if (ripples.length < 28 && (c > 0 || step % 8 === 0)) {
        ripples.push({
          x: TOWER.x, y: TOWER.y, r: TOWER.r,
          maxR: state.broadcasted ? 760 : 140 + c * 78,
          speed: state.broadcasted ? 270 : 175,
          color: state.shimmer ? "#91e9ed" : "#ff85bc",
          alpha: state.broadcasted ? 0.52 : 0.34,
        });
      }
      for (const d of STEM_DISTRICTS) {
        const isCap = !!state.captured[d.stem];
        if (ripples.length < 38 && (isCap || step % 8 === 0)) {
          ripples.push({
            x: d.booth.x, y: d.booth.y, r: 22,
            maxR: isCap ? 280 : 175, speed: isCap ? 158 : 118,
            color: d.color, alpha: isCap ? 0.4 : 0.28,
          });
        }
      }
      if (steam.length < 26) {
        steam.push({
          x: 790 + Math.random() * 540, y: 1260,
          vx: 14 + Math.random() * 14, vy: -24 - Math.random() * 18,
          r: 8 + Math.random() * 8, life: 1.5, maxLife: 1.5,
        });
      }
    }
    if (state.broadcasted && step % 2 === 0 && particles.length < 130) {
      const a = Math.random() * Math.PI * 2;
      particles.push({
        x: TOWER.x + Math.cos(a) * 20, y: TOWER.y - 110 + Math.sin(a) * 20,
        vx: Math.cos(a) * (80 + Math.random() * 150),
        vy: Math.sin(a) * (80 + Math.random() * 150) - 35,
        life: 1.1 + Math.random() * 0.6, maxLife: 1.7,
        color: ["#ff85bc", "#d4ee91", "#91adff", "#f5b17c", "#91e9ed"][absStep % 5],
        size: 3 + Math.random() * 2.5,
      });
    }
  });

  function resize() {
    const rawW = window.innerWidth, rawH = window.innerHeight;
    const capDpr = state.eco ? 1 : (rawW * rawH > 1920 * 1200 ? 1.5 : 1.75);
    dpr = Math.min(window.devicePixelRatio || 1, capDpr);
    vw = rawW; vh = rawH;
    gfx.fitGroundCache(vw / WIDEST_ZOOM + 2 * MARGIN_X, vh / WIDEST_ZOOM + 2 * MARGIN_Y);
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + "px"; canvas.style.height = vh + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (mode === "title") CityArt.skyline(ctx, vw, vh);

    tuner.resize(dpr);
  }
  window.addEventListener("resize", resize);
  resize();

  (function prewarm() {
    const cx0 = Math.max(0, Math.floor((SPAWN.x - vw * 0.6) / CHUNK));
    const cx1 = Math.min(Math.floor((WORLD.w - 1) / CHUNK), Math.floor((SPAWN.x + vw * 0.6) / CHUNK));
    const cy0 = Math.max(0, Math.floor((SPAWN.y - vh * 0.6) / CHUNK));
    const cy1 = Math.min(Math.floor((WORLD.h - 1) / CHUNK), Math.floor((SPAWN.y + vh * 0.6) / CHUNK));
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) gfx.getGroundChunk(cx, cy);
    }
  })();

  function showToast(msg, duration = 2.8) {
    const el = $("toast"); el.textContent = msg; el.hidden = false; toastTimer = duration;
  }

  function clueFound(clue) {
    return clueLogic.isClueFound(state, clue);
  }

  function coreClues(quest) {
    return quest.steps[0].clues.filter((clue) => !clue.optional);
  }

  function clueCount(quest) {
    return coreClues(quest).filter(clueFound).length;
  }

  function optionalClueCount(quest) {
    return quest.steps[0].clues.filter((clue) => clue.optional && clueFound(clue)).length;
  }

  function cluePosition(clue) {
    return clueLogic.cluePosition(clue, { doors: DOORS, posters: bureau.POSTERS, landmarks: LANDMARKS });
  }

  function notifyBureauClue(id, fallback) {
    const clue = leadQuest.steps[0].clues.find((item) => item.id === id);
    if (clue && activeStep(leadQuest)?.step.type === "investigation") {
      const count = clueCount(leadQuest);
      const total = coreClues(leadQuest).length;
      showClueNotice(count === total ? "Lead evidence is ready to review" : `${clue.label} · Lead ${count}/${total}`, "lead");
      return;
    }
    if (fallback) {
      selectedClueId = id;
      showClueNotice(fallback, "bureau");
    }
  }

  function showClueNotice(message, caseId) {
    clueNoticeCase = caseId;
    const notice = $("clue-notice");
    $("clue-notice-text").textContent = message;
    notice.hidden = false;
    clearTimeout(clueNoticeTimer);
    clueNoticeTimer = setTimeout(() => { notice.hidden = true; }, 9500);
  }

  function collectClue(clue) {
    if (!clueLogic.markClueFound(state, clue)) return;
    saveState();
    syncDeckUI();
    audio.fx("item");
    showDialogue(clue.label, clue.note, clue.interviewNpc ? portraitIdFor(clue.interviewNpc) : "archive");
    const { quest } = clue;
    const total = coreClues(quest).length;
    const count = clueCount(quest);
    const message = clue.optional ? `Bonus clue · ${clue.label}` : count === total ? "Connection ready" : clue.label;
    showClueNotice(`${message} · ${quest.stem} ${count}/${total}`, quest.stem);
  }

  function interviewClueForNpc(npcName) {
    return clueLogic.interviewClueForNpc(clues, state, activeStep, npcName);
  }

  function runClueTask(clue) {
    if (clueFound(clue)) {
      showDialogue(clue.label, clue.note, clue.interviewNpc ? portraitIdFor(clue.interviewNpc) : "archive");
      return;
    }
    if (!clue.task) {
      collectClue(clue);
      return;
    }
    keys.clear();
    mode = "task";
    const done = () => collectClue(clue);
    if (clue.task === "cctv") {
      tasks.openSlider({
        title: "Lantern Shop CCTV",
        subtitle: "Chords case · Scrub the alley recording",
        kind: "cctv", target: 68, tolerance: 7, labelText: "Camera timeline position",
        onSolve: done,
      });
    } else if (clue.task === "bearing") {
      tasks.openBearing({
        title: clue.label,
        subtitle: `Bass case · ${clue.where}`,
        targetDeg: clue.targetDeg,
        onSolve: (deg) => {
          state.bearings[clue.id] = deg;
          done();
        },
      });
    } else if (clue.task === "scope") {
      tasks.openSlider({
        title: "Starlight Observatory Scope",
        subtitle: "Arp case · Match the moving east-bound pulse",
        kind: "scope", target: 58, tolerance: 6, labelText: "Receiver frequency",
        onSolve: done,
      });
    } else if (clue.task === "shutter") {
      tasks.openSignalChoice({
        title: "Rookery Weather Lamp",
        subtitle: "Arp case · Filter the dual-band signal",
        visual: "shutter",
        prompt: "Toggle the optical filters above. What is riding the lamp?",
        options: [
          { value: "dual", label: "Two signals (Amber + Cyan)" },
          { value: "amber", label: "Only bus timing" },
          { value: "static", label: "Random weather static" },
        ],
        answer: "dual",
        hintWrong: "Try both Amber filter and Cyan filter to separate each wave.",
        onSolve: done,
      });
    } else if (clue.task === "telescope") {
      tasks.openSignalChoice({
        title: "Ironcrag Lookout Telescope",
        subtitle: "Brass case · Count the cutter's flash code",
        visual: "telescope",
        prompt: "Watch the amber cutter at West Cargo Pier. Which signal is it sending?",
        options: [
          { value: "3short", label: "Three short flashes" },
          { value: "2long", label: "Two long flashes" },
          { value: "steady", label: "Steady lamp" },
        ],
        answer: "3short",
        hintWrong: "Watch one full cycle—count each quick blink before the pause.",
        onSolve: done,
      });
    } else if (clue.task === "harbor-light") {
      tasks.openSignalChoice({
        title: "South Pine Bluffs Watch",
        subtitle: "Brass case · Read the cargo ship reply",
        visual: "harbor-light",
        prompt: "Watch the cyan reply east of West Lantern Atoll. What answered the cutter?",
        options: [
          { value: "2long", label: "Two long flashes" },
          { value: "3short", label: "Three short flashes" },
          { value: "strobe", label: "Rapid strobe" },
        ],
        answer: "2long",
        hintWrong: "Compare how long each cyan pulse stays lit before going dark.",
        onSolve: done,
      });
    } else if (clue.task === "foghorn") {
      tasks.openSignalChoice({
        title: "Shell Arcade Foghorn Tape",
        subtitle: "Brass case · Match the cutter's blast code",
        visual: "foghorn",
        prompt: "Compare the three recordings with Ranger Pike's three-short-flash code.",
        options: [
          { value: "recA", label: "Rec A (long · short · long)" },
          { value: "recB", label: "Rec B (short · short · short)" },
          { value: "recC", label: "Rec C (long · long)" },
        ],
        answer: "recB",
        hintWrong: "Match three short blasts to the cutter's three short flashes.",
        onSolve: done,
      });
    } else if (clue.task === "fizz-chart") {
      tasks.openSignalChoice({
        title: "Captain Fizz's Channel Chart",
        subtitle: "Brass case · Deep-draft cargo tow",
        visual: "harbor-light",
        prompt: "Fizz grins: 'Only one side of West Lantern Atoll lets a cargo ship take a tow without scraping keel. Which lane?'",
        options: [
          { value: "east", label: "East channel (deep)" },
          { value: "west", label: "West shoals" },
          { value: "north", label: "North sandbar" },
        ],
        answer: "east",
        hintWrong: "Think back to where the cargo ship's cyan reply came from.",
        onSolve: done,
      });
    } else {
      mode = "roam";
      done();
    }
  }
  const dialogue = window.CityDialogue.create({
    npcs: NPCS,
    isPrologue: () => mode === "prologue",
    onAdvancePrologue: advancePrologue,
    playFx: (name) => audio.fx(name),
    getArt: () => window.CityArt,
    elements: {
      dialogue: $("dialogue"),
      portrait: $("dialogue-portrait"),
      speaker: $("dialogue-speaker"),
      role: $("dialogue-role"),
      text: $("dialogue-text"),
      hint: document.querySelector(".dialogue-hint"),
      timerWrap: document.querySelector(".dialogue-timer"),
      timerBar: $("dialogue-timer-bar"),
    },
  });
  const portraitIdFor = dialogue.portraitIdFor;
  const setDialogueHint = dialogue.setHint;
  const renderDialogueCard = dialogue.renderCard;
  const showConversation = dialogue.showConversation;
  const advanceDialogue = dialogue.advance;
  const dismissDialogue = dialogue.dismiss;
  const showDialogue = dialogue.show;
  function spawnBureauFlee(kind, x, y, angle) {
    bureauFlee.push({
      kind, x, y, angle,
      sprite: kind === "boat" ? "sweep" : "jammer",
      speed: 220, life: 2.3, max: 2.3, puffTimer: 0,
    });
    if (kind === "car") audio.fx("horn");
  }

  function buildDeck() {
    const rack = $("stem-rack");
    rack.replaceChildren();
    stemSlotRefs = [];
    for (const d of STEM_DISTRICTS) {
      const ft = FIELD_TAPES.find((t) => t.stem === d.stem);
      const cell = document.createElement("div");
      cell.className = "stem-cell";
      cell.style.setProperty("--stem-c", d.color);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "stem-slot"; btn.dataset.stem = d.stem;
      btn.innerHTML = `<span class="vinyl-disc" aria-hidden="true"><span class="vinyl-label">${d.index + 1}</span></span><span class="slot-rank"></span><span class="slot-name">${d.label}</span>`;
      btn.addEventListener("click", () => toggleStem(d.stem));
      const tapeBtn = document.createElement("button");
      tapeBtn.type = "button"; tapeBtn.className = "tape-slot"; tapeBtn.dataset.tape = d.stem;
      tapeBtn.innerHTML = `<span class="tape-strip"><span class="tape-label">—</span></span><span class="tape-reels" aria-hidden="true"></span>`;
      tapeBtn.addEventListener("click", () => toggleTape(d.stem));
      cell.append(btn, tapeBtn);
      rack.appendChild(cell);
      stemSlotRefs.push({
        btn, stem: d.stem, rankEl: btn.querySelector(".slot-rank"), lastScale: -1,
        tape: ft, tapeBtn, tapeLabel: tapeBtn.querySelector(".tape-label"),
      });
    }
    syncDeckUI();
  }

  function syncDeckUI() {
    const c = capturedCount(), totalS = STEM_DISTRICTS.length, tc = tapeCount();
    $("clock-chip").textContent = `${BPM} BPM · ${c}/${totalS}`;
    $("replay-finale-btn").hidden = !state.broadcasted;
    lastClockChipText = "";
    $("tape-chip").textContent = `${tc}/${FIELD_TAPES.length} TAPES`;
    const listenerText = `${bureau.listenersCount(state, c).toLocaleString()} LIVE`;
    if (listenerText !== lastListenerText) { lastListenerText = listenerText; $("listener-chip").textContent = listenerText; }
    $("minimap-count").textContent = `${c}/${totalS}`;
    $("minimap-tapes").textContent = `${tc}/${FIELD_TAPES.length}`;
    $("victory-btn").hidden = !(state.broadcasted || c === totalS);
    $("victory-btn").setAttribute("aria-pressed", String(!!state.victory));
    $("victory-btn").textContent = state.victory ? "VICTORY · ON" : "VICTORY · OFF";
    $("chord-btn").hidden = !state.secretFound;
    $("chord-btn").setAttribute("aria-pressed", String(state.shimmer));
    $("chord-btn").textContent = state.shimmer ? "SIDE C · ON" : "SIDE C · OFF";
    $("quality-btn").textContent = `Quality: ${state.eco ? "Eco" : "High"}`;
    $("look-btn").textContent = `Look: ${gfx.post.label}`;
    $("fps-chip").hidden = !state.showFps;
    $("fps-toggle-btn").textContent = state.showFps ? "Hide FPS" : "Show FPS";
    const strikesEl = $("strikes-chip");
    const arrests = state.arrests || 0;
    if (strikesEl) {
      strikesEl.hidden = state.broadcasted || arrests <= 0;
      strikesEl.textContent = `STRIKES ${arrests}/3`;
    }
    bureau.syncPatrolCount(bureauState, c, state.broadcasted);
    // Simultaneous multi-quest tracker (shows ALL active quests sorted ready-to-turn-in first!)
    const activeList = QUESTS
      .map((q) => ({ q, a: activeStep(q) }))
      .filter((x) => !!x.a)
      .sort((x, y) => (x.a.step.type === "turnIn" ? -1 : 1) - (y.a.step.type === "turnIn" ? -1 : 1));
    const recRelay = capturedCount() < totalS ? STEM_DISTRICTS.find((d) => !state.captured[d.stem]) : null;
    const distTag = (tx, ty) => {
      const px = Math.hypot(tx - player.x, ty - player.y);
      const m = Math.round(px / 20 / 10) * 10;
      const shortcut = px > 2400 && !activeInterior ? " · [M] transit" : "";
      return m >= 15 ? ` · ${m}m${shortcut}` : "";
    };
    const qKey = `${started ? 1 : 0}|${posterCount()}|${state.tubeAtFinish}|${c}|${state.broadcasted ? 1 : 0}|${Math.round(player.x / 200)},${Math.round(player.y / 200)}|${investigations.map(clueCount).join(",")}|` +
      activeList.map((x) => `${x.q.stem}:${x.a.idx}`).join("|");
    if (qKey !== lastQuestText) {
      lastQuestText = qKey;
      evidenceGuides = [];
      const chip = $("quest-chip");
      if (started && activeList.length) {
        chip.innerHTML = activeList.map(({ q, a }) => {
          const clue = a.step.clues?.find((item) => !clueFound(item));
          const point = clue && cluePosition(clue);
          if (point) evidenceGuides.push({ x: point.x, y: point.y, c: q.itemColor, clue });
          const targetPt = point || (a.step.x !== undefined && !a.step.interiorId ? a.step : q.door);
          const dSuffix = targetPt ? distTag(targetPt.x, targetPt.y) : "";
          const hint = q === chordsQuest && state.tubeAtFinish ? "Collect the Vintage Tube"
            : a.step.type === "investigation" ? (clue
              ? `${clue.prompt} · ${clue.where}`
              : "Review the evidence on the Clue Board")
            : a.step.type === "posters"
            ? `${a.step.hint} (${Math.min(a.step.count, posterCount())}/${a.step.count})`
            : a.step.hint;
          return `<span class="quest-row" style="--qc:${q.itemColor}"><i></i><span class="quest-step">${q.stem.toUpperCase()} ${a.idx + 1}/${a.total}</span><span>${hint}${dSuffix}</span></span>`;
        }).join("");
        chip.hidden = false;
      } else if (started && !state.broadcasted && recRelay) {
        const dSuffix = distTag(recRelay.booth.x, recRelay.booth.y);
        chip.innerHTML = `<span class="quest-row" style="--qc:${recRelay.color}"><i></i><span class="quest-step">NEXT</span><span>${recRelay.relayLabel} · ${recRelay.label} (${recRelay.name})${dSuffix}</span></span>`;
        chip.hidden = false;
      } else if (started && !state.broadcasted && c === totalS) {
        const dSuffix = distTag(TOWER.x, TOWER.y);
        chip.innerHTML = `<span class="quest-row" style="--qc:#ff85bc"><i></i><span class="quest-step">FINALE</span><span>All 6 relays live! Return to 00.00 FM Spire${dSuffix}</span></span>`;
        chip.hidden = false;
      } else {
        chip.innerHTML = "";
        chip.hidden = true;
      }
    }
    for (const ref of stemSlotRefs) {
      const unlocked = !!state.captured[ref.stem], muted = !!state.mutedStems[ref.stem];
      ref.btn.disabled = !unlocked;
      ref.btn.classList.toggle("unlocked", unlocked);
      ref.btn.classList.toggle("captured", unlocked);
      ref.btn.classList.toggle("active", unlocked && !muted);
      ref.btn.classList.toggle("live", unlocked && !muted);
      ref.btn.classList.toggle("muted", unlocked && muted);
      if (!unlocked || muted) ref.btn.style.setProperty("--vu", "0");
      ref.rankEl.textContent = unlocked ? (muted ? "OFF" : (state.ranks[ref.stem] || "ON")) : "";

      const ft = ref.tape;
      const hasTape = !!(ft && state.tapes[ft.id]);
      const powered = isRelayPowered(ref.stem);
      const tapeMuted = !!state.mutedTapes[ref.stem];
      const canToggleTape = hasTape && powered;
      const tapeLive = canToggleTape && !muted && !tapeMuted;
      const tapeStandby = canToggleTape && muted && !tapeMuted;
      ref.tapeBtn.disabled = !canToggleTape;
      ref.tapeBtn.classList.toggle("found", hasTape);
      ref.tapeBtn.classList.toggle("live", tapeLive);
      ref.tapeBtn.classList.toggle("muted", canToggleTape && tapeMuted);
      ref.tapeBtn.classList.toggle("standby", tapeStandby);
      ref.tapeBtn.setAttribute("aria-pressed", String(canToggleTape && !tapeMuted));
      if (!hasTape) {
        ref.tapeLabel.textContent = "—";
        ref.tapeBtn.title = `Unfound cassette tape for ${ref.stem.toUpperCase()}`;
        ref.tapeBtn.setAttribute("aria-label", `${ref.stem} cassette tape not found`);
      } else if (!powered) {
        ref.tapeLabel.textContent = "LOCK";
        ref.tapeBtn.title = `${ft.label} — Turn on the ${ref.stem.toUpperCase()} relay to hear and toggle`;
        ref.tapeBtn.setAttribute("aria-label", `${ft.label} locked until ${ref.stem} relay is on`);
      } else if (tapeMuted) {
        ref.tapeLabel.textContent = "OFF";
        ref.tapeBtn.title = `${ft.label} (muted) — Click or press T to enable. ${ft.note}`;
        ref.tapeBtn.setAttribute("aria-label", `${ft.label} muted. Click to enable`);
      } else if (muted) {
        ref.tapeLabel.textContent = "HOLD";
        ref.tapeBtn.title = `${ft.label} (armed; unmute ${ref.stem.toUpperCase()} to hear) — ${ft.note}`;
        ref.tapeBtn.setAttribute("aria-label", `${ft.label} armed while ${ref.stem} is muted. Click to mute tape`);
      } else {
        ref.tapeLabel.textContent = "TAPE";
        ref.tapeBtn.title = `${ft.label} (live) — Click or press T to mute. ${ft.note}`;
        ref.tapeBtn.setAttribute("aria-label", `${ft.label} live. Click to mute`);
      }
    }
  }

  function toggleStem(stem) {
    if (!state.captured[stem]) return;
    state.mutedStems[stem] = !state.mutedStems[stem];
    saveState(); syncDeckUI(); audio.fx("toggle");
    showToast(`${stem.toUpperCase()} ${state.mutedStems[stem] ? "MUTED" : "LIVE"}`, 1.4);
  }
  function toggleTape(stem) {
    const ft = FIELD_TAPES.find((t) => t.stem === stem);
    if (!ft || !state.tapes[ft.id]) return;
    if (!isRelayPowered(stem)) {
      showToast(`Turn on the ${stem.toUpperCase()} relay to hear ${ft.label}.`, 2.2);
      return;
    }
    const nextMuted = !state.mutedTapes[stem];
    state.mutedTapes[stem] = nextMuted;
    audio.setTapeLayer(stem, !nextMuted && !state.mutedStems[stem]);
    saveState(); syncDeckUI(); audio.fx("toggle");
    showToast(
      nextMuted
        ? `TAPE · ${ft.label} MUTED`
        : state.mutedStems[stem]
          ? `TAPE · ${ft.label} ARMED (${stem.toUpperCase()} muted)`
          : `TAPE · ${ft.label} LIVE`,
      1.7
    );
  }
  function toggleAllTapes() {
    const ready = FIELD_TAPES.filter((ft) => state.tapes[ft.id] && isRelayPowered(ft.stem));
    if (!ready.length) {
      showToast(
        tapeCount() > 0 ? "Turn on a tape's relay to toggle it." : "No cassette tapes found yet.",
        1.8
      );
      return;
    }
    const anyOn = ready.some((ft) => !state.mutedTapes[ft.stem]);
    for (const ft of ready) {
      state.mutedTapes[ft.stem] = anyOn;
      audio.setTapeLayer(ft.stem, !anyOn && !state.mutedStems[ft.stem]);
    }
    saveState(); syncDeckUI(); audio.fx("toggle");
    showToast(anyOn ? `ALL ${ready.length} LIVE TAPES MUTED` : `ALL ${ready.length} READY TAPES LIVE`, 1.6);
  }
  function toggleShimmer() {
    if (!state.secretFound) return;
    state.shimmer = !state.shimmer;
    audio.setShimmer(state.shimmer); saveState(); syncDeckUI(); audio.fx("unlock");
    showToast(state.shimmer ? "SIDE C · SHIMMER CHORDS" : "SIDE B · NIGHT MINOR", 2.2);
  }
  function toggleVictory() {
    if (!(state.broadcasted || capturedCount() === STEM_DISTRICTS.length)) return;
    state.victory = !state.victory;
    audio.setVictory(state.victory); saveState(); syncDeckUI(); audio.fx(state.victory ? "poweron" : "toggle");
    showToast(state.victory ? "VICTORY GATE · BRASS ANTHEM MODE ON!" : "MIDNIGHT LO-FI MODE ON", 2.4);
  }
  function updateRadarVisibility() {
    $("minimap-wrap").hidden = !minimapOpen || !!activeInterior || helpOpen;
    mapDirty = true;
  }

  function toggleHelp(force) {
    helpOpen = typeof force === "boolean" ? force : !helpOpen;
    $("help-pop").hidden = !helpOpen;
    $("help-btn").setAttribute("aria-expanded", String(helpOpen));
    if (helpOpen && challenge) {
      keys.clear();
      touchVec.active = false;
      touchVec.x = touchVec.y = 0;
      $("touch-knob").style.transform = "";
    }
    updateRadarVisibility();
  }

  function openTravelDialog(dialog) {
    dialogOpener = document.activeElement;
    keys.clear();
    touchVec.active = false;
    touchVec.x = touchVec.y = 0;
    $("touch-knob").style.transform = "";
    mode = "navigation";
    dialog.showModal();
  }

  function leadFerryAvailable(id) {
    const stage = activeStep(leadQuest)?.idx;
    return (id === "ferry-needle" && stage === 0) || (id === "ferry-lantern" && stage === 1);
  }

  const INNER_SUBWAY_IDS = new Set(["sub-nw", "sub-n", "sub-ne", "sub-se", "sub-sw"]);

  function openTransit(origin, service) {
    if (!state.visitedStops[origin.id]) { state.visitedStops[origin.id] = true; saveState(); }
    const dialog = $("transit-dialog");
    const allStops = service === "ferry" ? FERRY_STOPS : SUBWAY_PORTALS;
    const hubLive = service === "subway" && isRelayPowered("drums") && INNER_SUBWAY_IDS.has(origin.id);
    const stops = allStops.filter((stop) => stop.id !== origin.id && (state.visitedStops[stop.id] ||
      (hubLive && INNER_SUBWAY_IDS.has(stop.id)) ||
      (service === "ferry" && ((origin.id === "ferry-east" && leadFerryAvailable(stop.id)) ||
        (stop.id === "ferry-east" && leadFerryAvailable(origin.id))))));
    $("transit-title").textContent = service === "ferry" ? "Harbor ferry" : "Subway";
    $("transit-location").textContent = stops.length
      ? `From ${origin.name}.${hubLive ? " Downtown loop linked by Relay 01!" : " Select a stop."}`
      : `From ${origin.name}. No other stops discovered yet — explore to unlock fast travel!`;
    const list = $("transit-stops");
    list.replaceChildren();
    for (const stop of stops) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip btn-chip";
      button.textContent = stop.name;
      button.addEventListener("click", () => {
        dialog.close();
        travelTo(stop, service);
      });
      list.append(button);
    }
    openTravelDialog(dialog);
    list.firstElementChild?.focus();
  }

  function updateSpatialAudio() {
    if (!audio.running) return;
    let closestLockedDist = Infinity, signalLabel = "NO LOCK";
    const tuningStem = mode === "tune" ? tuner.stem : undefined;
    const clarity = tuner.clarity;

    for (const d of STEM_DISTRICTS) {
      const dx = d.booth.x - player.x, dy = d.booth.y - player.y;
      const dist = Math.hypot(dx, dy);
      const prox = Math.max(0, 1 - dist / d.fadeRadius);
      const shaped = prox * prox * (3 - 2 * prox);
      const isUnlocked = !!state.captured[d.stem], isMuted = !!state.mutedStems[d.stem];
      const powered = isRelayPowered(d.stem);
      let targetGain = 0, cutoff = 500, pan = Math.max(-0.65, Math.min(0.65, dx / 620));

      if (tuningStem === d.stem) {
        targetGain = 0.45 + 0.58 * clarity; cutoff = 750 + 13000 * clarity; pan = 0;
      } else if (tuningStem) {
        targetGain = isUnlocked && !isMuted ? 0.34 : (powered ? shaped * 0.14 : 0);
        cutoff = isUnlocked && !isMuted ? 3800 : 900; pan = 0;
      } else if (state.broadcasted && !isMuted) {
        targetGain = 0.85 + shaped * 0.12; cutoff = 14000; pan *= 0.25;
      } else if (isUnlocked && !isMuted) {
        targetGain = 0.78 + shaped * 0.15; cutoff = 9500 + shaped * 4500; pan *= 0.15;
      } else if (isUnlocked && isMuted) {
        targetGain = shaped * 0.28; cutoff = 650 + shaped * 1600;
      } else if (powered) {
        // Relay is powered ON via NPC quest -> its full musical stem plays spatially!
        targetGain = shaped * 0.92; cutoff = 420 + shaped * shaped * 9800;
        if (dist < closestLockedDist) {
          closestLockedDist = dist;
          const pct = Math.round(prox * 100);
          if (pct > 8) signalLabel = `TUNE ${d.label} ${pct}%`;
        }
      } else {
        // Offline relay: silent until you complete the NPC's quest to turn it ON!
        targetGain = 0;
        if (dist < closestLockedDist) {
          closestLockedDist = dist;
          if (prox > 0.2) signalLabel = `${d.label} OFFLINE`;
        }
      }
      audio.updateStemMix(d.stem, targetGain, cutoff, pan);
    }

    // Each field tape needs power from its relay.
    // If you haven't found the tape OR its relay tower isn't lit yet, you won't hear it.
    for (const ft of FIELD_TAPES) {
      const hasTape = !!state.tapes[ft.id];
      const towerLit = isRelayPowered(ft.stem);
      const active = hasTape && towerLit && !state.mutedStems[ft.stem] && !state.mutedTapes[ft.stem];
      audio.setTapeLayer(ft.stem, active);
    }

    const canalDist = Math.max(0, CANAL_Y - player.y);
    const canalAmt = Math.max(0, 1 - canalDist / 480);
    audio.updateCanal(canalAmt * canalAmt * 0.04);

    if (tuningStem) audio.updateStatic(Math.max(0.002, (1 - clarity) * 0.03));
    else if (closestLockedDist < 480) audio.updateStatic((1 - closestLockedDist / 480) * 0.017);
    else audio.updateStatic(0.0014);

    if (state.broadcasted) signalLabel = "ON AIR · 00.00 FM";
    else if (capturedCount() === STEM_DISTRICTS.length) signalLabel = "RETURN TO SPIRE";
    else if (signalLabel === "NO LOCK" && capturedCount() > 0) signalLabel = `DECK · ${capturedCount()}/${STEM_DISTRICTS.length} LIVE`;

    if (signalLabel !== lastSignalText) { lastSignalText = signalLabel; $("signal-readout").textContent = signalLabel; }
  }

  function triggerDash() {
    if (mode !== "roam" || activeInterior || (challenge && (helpOpen || challenge.countdown > 0))) return;
    if (vehicle === "car") {
      if (playerCar.boost > 0.14) return;
      const bp = audio.clockInfo().beatPhase;
      const onBeat = audio.running && (bp < 0.24 || bp > 0.76);
      const tier = customVehicleOpts("car").tier;
      const dur = (onBeat ? 0.72 : 0.52) + tier * 0.12;
      playerCar.boost = dur;
      playerCar.boostMax = dur;
      playerCar.syncBoost = onBeat;
      camShake = Math.max(camShake, onBeat ? 0.55 : 0.3);
      audio.fx(onBeat ? "syncdash" : "dash");
      const rx = playerCar.x - Math.cos(playerCar.angle) * 26;
      const ry = playerCar.y - Math.sin(playerCar.angle) * 26;
      const bc = onBeat ? "#79f2e6" : "#ffd166";
      ripples.push({ x: rx, y: ry, r: 14, maxR: onBeat ? 115 : 82, speed: 340, color: bc, alpha: 0.8 });
      burstSparks(rx, ry, bc, onBeat ? 16 : 10);
      return;
    }
    if (vehicle === "boat") {
      if (challenge) return;
      if (playerBoat.boost > 0.1) return;
      playerBoat.boost = 0.65 + customVehicleOpts("boat").tier * 0.1;
      audio.fx("syncdash");
      wakes.push({ x: playerBoat.x, y: playerBoat.y, r: 12, life: 0.7, max: 0.7 });
      return;
    }
    if (player.flying) return;
    if (player.dashCooldown > 0) return;
    const bp = audio.clockInfo().beatPhase;
    const onBeat = audio.running && (bp < 0.22 || bp > 0.78);
    player.syncDash = onBeat;
    player.dashTime = onBeat ? 0.28 : 0.2;
    player.dashCooldown = onBeat ? 0.22 : 0.5;
    audio.fx(onBeat ? "syncdash" : "dash");
    if (onBeat) {
      ripples.push({ x: player.x, y: player.y, r: 14, maxR: 90, speed: 290, color: "#d4ee91", alpha: 0.75 });
      burstSparks(player.x, player.y, "#d4ee91", 9);
    }
  }

  function hasGlobalFastTravel() {
    return capturedCount() === STEM_DISTRICTS.length;
  }

  function fastTravelToMarker(marker) {
    if (!marker || !hasGlobalFastTravel() || warpBusy) return;
    if (challenge) {
      showToast("Finish or leave the active challenge before fast traveling.", 2.6);
      return;
    }
    if (activeInterior) return;
    if (atlas.open) atlas.close();
    if (marker.id === "boat") {
      W.terrain.resolveBoat(playerBoat);
      vehicle = "boat";
      player.x = playerBoat.x; player.y = playerBoat.y; player.facing = playerBoat.angle;
      wakes.length = 0;
      boatWakePts.length = 0;
      boatWakeBreak = true;
      resetPlayerTrail(player.x, player.y);
      cam.x = player.x; cam.y = player.y;
      showToast("Fast travel · Harbor Launch", 2.0);
      audio.fx("portal");
      return;
    }
    vehicle = null;
    wakes.length = 0;
    const candidates = [
      { x: marker.x, y: marker.y + 42 },
      { x: marker.x, y: marker.y },
      { x: marker.x, y: marker.y - 42 },
      { x: marker.x + 48, y: marker.y },
      { x: marker.x - 48, y: marker.y },
      { x: marker.x, y: marker.y + 72 },
    ];
    let land = candidates.find((pt) => pointOnDeck(pt.x, pt.y)) || { x: SPAWN.x, y: SPAWN.y };
    travelTo({ name: marker.label, x: land.x, y: land.y - 42, color: marker.color || "#d4ee91" }, "map");
  }

  function travelTo(dest, service) {
    if (warpBusy || challenge || chamberRun || mode === "tune" || mode === "task" || mode === "arcade" || mode === "prologue") return;
    warpBusy = true;
    vehicle = null;
    wakes.length = 0;
    const flash = $("warp-flash"); flash.hidden = false;
    requestAnimationFrame(() => flash.classList.add("active"));
    audio.fx("portal");
    warpTimer = setTimeout(() => {
      player.x = dest.x; player.y = dest.y + 42;
      resolveCircleCollisions(player, player.r);
      resetPlayerTrail(player.x, player.y);
      cam.x = player.x; cam.y = player.y;
      ripples.push({ x: dest.x, y: dest.y, r: 16, maxR: 160, speed: 260, color: dest.color, alpha: 0.72 });
      const via = service === "ferry" ? "Ferry" : service === "map" ? "Fast travel" : "Subway";
      showToast(`${via} · ${dest.name}`, 2.0);
      flash.classList.remove("active");
      warpTimer = setTimeout(() => { flash.hidden = true; warpBusy = false; warpTimer = 0; }, 220);
    }, 200);
  }

  function beginTuning() {
    mode = "tune";
    keys.clear();
    touchVec.active = false;
    touchVec.x = touchVec.y = 0;
  }

  function startTuning(district) {
    beginTuning();
    const bestRank = state.captured[district.stem] ? state.ranks[district.stem] || "C" : null;
    tuner.startRelay(district, bestRank);
  }

  function startSignalClash() {
    if (mode !== "roam") return;
    beginTuning();
    tuner.startClash();
  }

  function startSkirmish(entry) {
    if (mode !== "roam") return;
    beginTuning();
    if (entry.step.kind === "protocol") tuner.startProtocol(entry);
    else tuner.startSkirmish(entry);
  }

  function closeTuning() {
    tuner.close();
    mode = "roam";
  }

  function removeMarketPatrol() {
    bureauState.removedIds?.add("vale");
    bureauState.units = bureauState.units.filter((unit) => unit.def.id !== "vale");
    mapDirty = true;
  }

  function triggerChamberDecoy() {
    if (mode !== "chamber" || !chamberRun) return;
    if (chamber.knockDecoy(chamberRun)) {
      audio.fx("horn");
      $("chamber-status").textContent = "Knock echoed! Guard lured—slip past now!";
    } else if (chamberRun.decoyCd > 1.7) {
      audio.fx("step");
      $("chamber-status").textContent = "Too far from the guards—move closer before knocking.";
    }
  }

  function openChamber(caughtDef, lostRelay, hardMode, annex = false) {
    cancelWarp();
    dialogue.reset();
    annexRun = annex;
    chamberTouch.x = chamberTouch.y = 0;
    keys.clear();
    vehicle = null;
    activeInterior = null;
    audio.setIndoor(true);
    audio.updateBureauHum(0.45);
    chamberLostRelay = lostRelay;
    chamberRun = chamber.create(hardMode, annex);
    mode = "chamber";
    $("bureau-jam").hidden = true;
    $("prompt").hidden = true;
    $("dialogue").hidden = true;
    $("chamber-title").textContent = annex ? "Bureau Annex Security" : "Anechoic Chamber";
    chamberCanvas.setAttribute("aria-label", annex ? "Security room with guards and an access card" : "Anechoic Chamber escape room");
    $("annex-leave").hidden = !annex;
    $("chamber-strikes").hidden = annex;
    $("chamber-strikes").textContent = hardMode ? "STRIKE 3/3!" : `STRIKES ${state.arrests}/3`;
    $("chamber-sub").textContent = annex
      ? `North Highlands · Stage ${chamberRun.stage}/${chamberRun.totalStages}`
      : lostRelay
      ? `Caught by ${caughtDef.name} · Strike 3! ${lostRelay.label} unplugged! · Stage ${chamberRun.stage}/${chamberRun.totalStages}`
      : `Caught by ${caughtDef.name} · Stage ${chamberRun.stage}/${chamberRun.totalStages} · Slip out the east airlock`;
    $("chamber-status").textContent = annex ? "Take the access card from the north alcove. Reach the east door." : lostRelay
      ? `3rd arrest knocked ${lostRelay.label} to standby. Escape & re-tune it!`
      : "Hide behind foam wedges. Knock [E] to lure guards, reach EXIT →.";
    $("chamber-alert-fill").style.width = "0%";
    if (!chamberDialog.open) chamberDialog.showModal();
  }

  function finishChamber() {
    if (chamberDialog.open) chamberDialog.close();
    const gotGear = !!chamberRun?.gotHeadphones;
    if (annexRun) {
      leaveAnnex(true);
      return;
    }
    const lost = chamberLostRelay;
    chamberRun = null;
    chamberLostRelay = null;
    mode = "roam";
    audio.setIndoor(false);
    audio.updateBureauHum(0);
    audio.fx("unlock");
    // Respawn safely at 00.00 FM Plaza with brief stealth grace so you can't be insta-re-arrested!
    player.x = SPAWN.x;
    player.y = SPAWN.y + 44;
    player.facing = Math.PI / 2;
    resetPlayerTrail(player.x, player.y);
    bureauState.jam = 0;
    bureauState.hum = 0;
    bureauState.spottedName = "";
    bureauState.hitCd = 4.5;
    mapDirty = true;
    syncDeckUI();
    if (lost) {
      showConversation([
        { speaker: "DJ STATIC", text: gotGear ? "Smooth breakout AND you grabbed your spare phones!" : "Nice sneak job! You're back at 00.00 FM Plaza." },
        { speaker: "DJ STATIC", text: `Bad news: the Bureau knocked ${lost.label} back to standby on your 3rd arrest. Head back and re-tune it whenever you're ready!` },
      ]);
    } else {
      showDialogue("DJ STATIC", gotGear
        ? "Clean escape AND you snagged your spare headphones! Watch those amber patrol cones—honk [H] to lure them off!"
        : "Clean breakout from the Anechoic Chamber! Keep out of Bureau spotlights (or honk [H] to lure them off)—3 arrests shuts a relay down!");
    }
  }

  function leaveAnnex(completed = false) {
    if (!annexRun) return;
    annexRun = false;
    chamberRun = null;
    chamberTouch.x = chamberTouch.y = 0;
    keys.clear();
    if (chamberDialog.open) chamberDialog.close();
    mode = "roam";
    audio.setIndoor(false);
    audio.updateBureauHum(0);
    bureauState.hitCd = 4.5;
    if (completed && activeStep(leadQuest)?.step.type === "infiltration") {
      state.evidence["lead-annex-access"] = true;
      advanceQuest(leadQuest, null, null, true);
      enterInterior(annexDoor);
    }
  }

  function arrestPlayer(caughtDef) {
    if (state.broadcasted || chamberRun || warpBusy || mode !== "roam") return;
    state.bureauTickets++;
    state.arrests = (state.arrests || 0) + 1;
    let lostRelay = null;
    let hardMode = false;
    if (state.arrests >= 3) {
      hardMode = true;
      state.arrests = 0;
      const connected = STEM_DISTRICTS.filter((d) => state.captured[d.stem]);
      if (connected.length > 0) {
        lostRelay = connected[Math.floor(Math.random() * connected.length)];
        delete state.captured[lostRelay.stem];
        delete state.ranks[lostRelay.stem];
        state.quests[lostRelay.stem] = "powered";
      }
    }
    saveState();
    syncDeckUI();
    audio.fx("jam");
    camShake = 0.75;
    openChamber(caughtDef, lostRelay, hardMode);
  }

  function finishTuning({ district: d, boss: isBoss, skirmish, accuracy: acc, rank: r, passed, bestCombo }) {
    mode = "roam";
    const rankOrder = { D: 0, C: 1, B: 2, A: 3, S: 4 };
    if (skirmish) {
      if (passed) {
        audio.fx("unlock");
        const isQuestStep = activeStep(skirmish.quest)?.idx === skirmish.index;
        if (isQuestStep) {
          if (skirmish.step.kind === "skirmish") removeMarketPatrol();
          if (!activeInterior) spawnBureauFlee("car", skirmish.step.x + 18, skirmish.step.y + 8, 0.08);
          advanceQuest(skirmish.quest, null, null, true);
        }
        else showToast(`CLERK VALE routed · ${r} (${Math.round(acc * 100)}%)`, 3.2);
        if (skirmish.step.winCards?.length) showConversation(skirmish.step.winCards);
        else showDialogue("CLERK VALE", "Ugh, fine! Market jammer's off—sign the clipboard later. Inspector Mute still owns the Spire, you know.", "vale");
      } else {
        audio.fx("jam");
        if (skirmish.step.loseCards?.length) showConversation(skirmish.step.loseCards);
        else showDialogue("CLERK VALE", `Only ${Math.round(acc * 100)}%? Sorry, pal—Form 12-B says Copper Market stays quiet till you actually echo back.`, "vale");
      }
      return;
    }
    if (isBoss) {
      if (passed) {
        state.muteDefeated = true;
        saveState(); syncDeckUI(); audio.fx("broadcast");
        showDialogue("INSPECTOR MUTE", "Unacceptable. Six live stems exceed statutory compliance. Very well. The dial is yours for the evening.", "mute");
        if (!state.broadcasted || (!state.evidenceAired && bureau.hasBroadcastEvidence(state))) triggerBroadcast();
        else showToast(`SIGNAL CLASH WON · ${r} (${Math.round(acc * 100)}%)`, 3.6);
      } else {
        audio.fx("jam");
        showDialogue("INSPECTOR MUTE", `${Math.round(acc * 100)}% coherence does not meet municipal standards. The Spire remains silent.`, "mute");
      }
      return;
    }
    if (d.stem === "dancefloor") {
      if (passed) {
        const pct = Math.round(acc * 100);
        const prev = state.challengeBest.dancefloor || 0;
        if (pct > prev) { state.challengeBest.dancefloor = pct; saveState(); }
        audio.fx("broadcast");
        burstSparks(DANCEFLOOR.x + DANCEFLOOR.w / 2, DANCEFLOOR.y + DANCEFLOOR.h / 2, "#ff85bc", 40);
        showDialogue("DJ STATIC", `Encore marathon cleared · ${r} (${pct}%)! Best combo ${bestCombo}. Skyline Dancefloor is officially yours!`, "dj");
      } else {
        audio.fx("jam");
        showToast(`Dancefloor mix ended at ${Math.round(acc * 100)}% (need 72%). Step back on the floor to run it again!`, 3.6);
      }
      return;
    }
    if (passed) {
      const wasNew = !state.captured[d.stem];
      state.captured[d.stem] = true; state.mutedStems[d.stem] = false;
      if ((rankOrder[r] || 0) >= (rankOrder[state.ranks[d.stem] || "D"] || 0)) state.ranks[d.stem] = r;
      saveState(); syncDeckUI(); audio.fx("unlock");
      burstSparks(d.booth.x, d.booth.y, d.color, 34);
      ripples.push({ x: d.booth.x, y: d.booth.y, r: 30, maxR: 540, speed: 300, color: d.color, alpha: 0.8 });
      showToast(
        wasNew && capturedCount() === STEM_DISTRICTS.length
          ? `All ${STEM_DISTRICTS.length} tracks are ready! Fast travel unlocked on the map — return to the 00.00 FM Spire.`
          : `${wasNew ? "Captured" : "Ranked"} ${d.label} · ${r} · ${Math.round(acc * 100)}% · Best combo ${bestCombo}`,
        wasNew && capturedCount() === STEM_DISTRICTS.length ? 4.8 : 3.2
      );
    } else {
      audio.fx("miss"); showToast(`Signal lost (${Math.round(acc * 100)}%). Select the relay to try again.`, 3.0);
    }
  }

  function burstSparks(x, y, color, count = 20) {
    for (let i = 0; i < count && particles.length < 180; i++) {
      const a = Math.random() * Math.PI * 2, spd = 60 + Math.random() * 170;
      particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.65 + Math.random() * 0.55, maxLife: 1.2, color, size: 2.5 + Math.random() * 2.5 });
    }
  }

  function launchFinaleDrop(openSleeveAfter = false) {
    const show = audio.triggerFinaleShow();
    if (!show) return;
    finaleShow = { ...show, dropped: false, lastCountdown: -1, openSleeveAfter };
    if (mode !== "prologue") showToast("00.00 FM · All six relays are ready.", 3.6);
  }

  function triggerBroadcast() {
    state.evidenceAired ||= bureau.hasBroadcastEvidence(state);
    state.broadcasted = true;
    state.victory = true;
    audio.setVictory(true);
    for (const d of STEM_DISTRICTS) state.mutedStems[d.stem] = false;
    saveState(); syncDeckUI();
    startFinaleCutscene(true);
  }

  function renderSleeve() {
    window.CitySleeve.render({
      canvas: $("sleeve-canvas"),
      WORLD, CANAL_Y, ISLANDS, ROADS: W.ROADS, BUILDINGS,
      TOWER, STEM_DISTRICTS, FIELD_TAPES, BPM,
      state,
      capturedCount: capturedCount(),
      tapeCount: tapeCount(),
      elements: {
        dropBtn: $("sleeve-drop"),
        clashBtn: $("sleeve-clash"),
        caption: $("sleeve-caption"),
      },
    });
  }
  function openSleeve() { if (challenge) return; mode = "sleeve"; renderSleeve(); $("sleeve-overlay").hidden = false; $("prompt").hidden = true; }
  function closeSleeve() { $("sleeve-overlay").hidden = true; mode = "roam"; }

  function enterInterior(quest) {
    const room = INTERIORS[quest.interiorId];
    if (!room || warpBusy || chamberRun) return;
    warpBusy = true;
    vehicle = null;
    const flash = $("warp-flash"); flash.hidden = false;
    requestAnimationFrame(() => flash.classList.add("active"));
    audio.fx("door");
    warpTimer = setTimeout(() => {
      activeInterior = room;
      updateRadarVisibility();
      returnDoor = { x: quest.door.x, y: quest.door.y + 18 };
      inPlayer.x = room.spawn.x; inPlayer.y = room.spawn.y;
      inPlayer.vx = 0; inPlayer.vy = 0; inPlayer.facing = -Math.PI / 2;
      audio.setIndoor(true);
      $("district-name").textContent = room.name;
      $("district-dot").style.background = room.color;
      $("district-dot").style.color = room.color;
      lastDistrictId = "interior:" + room.id;
      flash.classList.remove("active");
      warpTimer = setTimeout(() => { flash.hidden = true; warpBusy = false; warpTimer = 0; }, 200);
    }, 180);
  }

  function exitInterior() {
    if (!activeInterior || warpBusy || chamberRun) return;
    warpBusy = true;
    const flash = $("warp-flash"); flash.hidden = false;
    requestAnimationFrame(() => flash.classList.add("active"));
    audio.fx("door");
    warpTimer = setTimeout(() => {
      activeInterior = null;
      updateRadarVisibility();
      if (returnDoor) {
        player.x = returnDoor.x; player.y = returnDoor.y;
        resolveCircleCollisions(player, player.r);
        resetPlayerTrail(player.x, player.y);
      }
      audio.setIndoor(false);
      lastDistrictId = "";
      flash.classList.remove("active");
      warpTimer = setTimeout(() => { flash.hidden = true; warpBusy = false; warpTimer = 0; }, 200);
    }, 180);
  }

  function resolveInteriorCollisions(room, entity, r) {
    entity.x = Math.max(28 + r, Math.min(room.w - 28 - r, entity.x));
    entity.y = Math.max(58 + r, Math.min(room.h - 24 - r, entity.y));
    for (const p of room.props) {
      if (p.kind === "board" || p.kind === "gate") continue;
      const cx = Math.max(p.x, Math.min(entity.x, p.x + p.w));
      const cy = Math.max(p.y, Math.min(entity.y, p.y + p.h));
      const dx = entity.x - cx, dy = entity.y - cy, d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        if (d2 > 0.0001) { const d = Math.sqrt(d2); entity.x += (dx / d) * (r - d); entity.y += (dy / d) * (r - d); }
        else { entity.y = p.y + p.h + r; }
      }
    }
  }

  function honkHorn() {
    if (vehicle === "car" && playerCar.hornCd <= 0) {
      playerCar.hornCd = 0.4;
      audio.fx("horn");
      ripples.push({ x: playerCar.x, y: playerCar.y, r: 18, maxR: 130, speed: 320, color: "#ffd86b", alpha: 0.6 });
      const lured = !state.broadcasted && bureau.lure(bureauState, playerCar.x, playerCar.y, 680);
      if (lured) showToast(`Horn echoed · ${lured.name} distracted!`, 2.2);
    } else if (vehicle === "boat" && playerBoat.hornCd <= 0) {
      playerBoat.hornCd = 0.75;
      audio.fx("horn", "boat");
      ripples.push({ x: playerBoat.x, y: playerBoat.y, r: 20, maxR: 210, speed: 240, color: "#79d8f0", alpha: 0.65 });
      const lured = !state.broadcasted && bureau.lure(bureauState, playerBoat.x, playerBoat.y, 760);
      if (lured) showToast(`Foghorn echoed · ${lured.name} diverted!`, 2.4);
    } else if (!vehicle && !activeInterior && mode === "roam" && (playerCar.hornCd <= 0)) {
      playerCar.hornCd = 0.7;
      audio.fx("horn");
      ripples.push({ x: player.x, y: player.y, r: 16, maxR: 150, speed: 280, color: "#d4ee91", alpha: 0.6 });
      const lured = !state.broadcasted && bureau.lure(bureauState, player.x, player.y, 640);
      if (lured) showToast(`Airhorn echoed · ${lured.name} distracted!`, 2.4);
    }
  }

  function canUseGear() {
    return mode === "roam" && !vehicle && !activeInterior && !warpBusy && !challenge && !helpOpen;
  }

  function triggerJump() {
    if (!canUseGear() || !state.hasJumpBoots || player.z > 0 || player.vz > 0) return;
    if (pointOnDeck(player.x, player.y)) {
      player.takeoffX = player.x;
      player.takeoffY = player.y;
    }
    player.vz = 430;
    audio.fx("jump");
    burstSparks(player.x, player.y, "#d4ee91", 8);
  }

  function startJetpack() {
    if (!canUseGear() || !state.hasJetpack || player.fuel < 0.06) return;
    if (!player.flying && player.z <= 0.5 && pointOnDeck(player.x, player.y)) {
      player.takeoffX = player.x;
      player.takeoffY = player.y;
    }
    const wasFlying = player.flying;
    player.flying = true;
    if (!wasFlying) {
      player.fuel = Math.max(0, player.fuel - 0.04);
      player.vz = Math.max(player.vz, 270);
      audio.fx("syncdash");
      if (!reduceMotion) burstSparks(player.x, player.y, "#79d8f0", 12);
    }
  }

  function updateAltitude(dt) {
    const boosting = keys.has("shift");
    player.thrust = player.flying && !helpOpen && keys.has("j") && player.fuel > 0;
    if (player.thrust) {
      player.fuel = Math.max(0, player.fuel - dt / (boosting ? 2.25 : 3.6));
      const maxVz = boosting ? 345 : 295;
      player.vz = Math.min(maxVz, player.vz + (boosting ? 980 : 840) * dt);
      player.z = Math.min(148, player.z + player.vz * dt);
      if (player.z >= 148) player.vz = 0;
      if (!reduceMotion && Math.random() < (boosting ? 0.72 : 0.42)) {
        burstSparks(
          player.x + (Math.random() - 0.5) * 14,
          player.y - player.z + 6,
          boosting ? "#ffdb99" : "#79d8f0",
          boosting ? 2 : 1
        );
      }
    } else if (player.z > 0 || player.vz > 0) {
      if (player.flying && player.vz < 0) player.fuel = Math.min(1, player.fuel + dt * 0.06);
      player.z = Math.max(0, player.z + player.vz * dt);
      // Gentle hover-glide descent when flying so releasing J feels silky instead of plunging!
      player.vz -= (player.flying ? 340 : 1080) * dt;
      if (player.flying && player.vz < -220) player.vz = -220;
    }
  }

  function finishLanding() {
    if (!player.flying && player.vz >= 0) return;
    if (player.z > 0 || player.vz > 0) return;
    if (player.flying && !pointOnDeck(player.x, player.y)) {
      player.x = player.takeoffX;
      player.y = player.takeoffY;
      resetPlayerTrail(player.x, player.y);
      showToast("Out over water. Returned to your launch point.", 3.1);
      return;
    }
    player.flying = false;
    player.thrust = false;
    player.vz = 0;
    if (!reduceMotion) burstSparks(player.x, player.y, state.hasJetpack ? "#9ceaf2" : "#d4ee91", 7);
  }

  function trailKind() {
    if (player.flying) return "jet";
    if (player.dashTime > 0) return player.syncDash ? "sync" : "dash";
    if (state.hasJumpBoots && (player.z > 0 || Math.hypot(player.vx, player.vy) > 32)) return "spring";
    return "";
  }

  function syncGearHud() {
    const usable = started && canUseGear();
    const gearHidden = !isTouch || !usable || (!state.hasJumpBoots && !state.hasJetpack);
    const fuelHidden = !usable || !state.hasJetpack || (!player.flying && player.fuel >= 1);
    if (touchGear.hidden !== gearHidden) touchGear.hidden = gearHidden;
    if (touchJump.hidden === state.hasJumpBoots) touchJump.hidden = !state.hasJumpBoots;
    if (touchFly.hidden === state.hasJetpack) touchFly.hidden = !state.hasJetpack;
    if (fuelHud.hidden !== fuelHidden) fuelHud.hidden = fuelHidden;
    const fuel = Math.round(player.fuel * 100);
    if (fuelMeter.value !== fuel) fuelMeter.value = fuel;
    fuelMeter.style.accentColor = fuel < 18 ? "#ff765c" : fuel < 35 ? "#ffbd59" : "#79d8f0";
  }

  function resetPlayerTrail(x, y) {
    player.vx = 0; player.vy = 0; player.z = 0; player.vz = 0; player.bumpVx = 0; player.bumpVy = 0;
    player.flying = false; player.thrust = false;
    playerTrail.length = 0;
    for (let i = 0; i < scarf.length; i++) { scarf[i].x = x - Math.cos(player.facing) * i * 2; scarf[i].y = y - 13; }
  }

  function resolveTrafficContacts(entity, driving) {
    for (const car of CARS) {
      if (trafficVisibility(car) < 0.45) continue;
      const isVan = car.kind === "van";
      if (!driving && player.z >= (isVan ? 42 : 30)) continue;
      const contact = motion.vehicleContact(entity, driving ? 20 : player.r, car, isVan ? 27 : 23, 13, car.angle || 0);
      if (!contact || player.bumpCooldown > 0) continue;
      player.bumpCooldown = 0.5;
      player.dashTime = 0;
      if (!reduceMotion) camShake = 0.55;
      audio.fx("bump");
      burstSparks(entity.x, entity.y - player.z, "#ffd86b", 10);
      if (driving) {
        entity.speed *= -0.35;
      } else {
        player.bumpVx = contact.x * 230 + car.dir * 85;
        player.bumpVy = contact.y * 250;
      }
      showToast("Watch for traffic.", 1.8);
    }
    if (!driving && player.z < 30) motion.vehicleContact(entity, player.r, playerCar, 25, 13, playerCar.angle);
    if (!driving && player.z < 23) {
      motion.vehicleContact(entity, player.r, playerBoat, 26, 13, playerBoat.angle);
    }
    // Moving NPCs (pedestrians) are solid and bounce the player/car like traffic!
    if (driving || player.z < 28) {
      const entityR = driving ? 20 : player.r;
      const minD = entityR + 13;
      for (const p of PEDESTRIANS) {
        const px = p.x + (p.bumpOx || 0), py = p.y + (p.bumpOy || 0);
        const dx = entity.x - px, dy = entity.y - py;
        const d = Math.hypot(dx, dy);
        if (d >= minD) continue;
        const nx = d > 0.01 ? dx / d : (p.dir ? -p.dir : 1);
        const ny = d > 0.01 ? dy / d : 0;
        const overlap = minD - d;
        entity.x += nx * overlap;
        entity.y += ny * overlap;
        p.bumpOx = (p.bumpOx || 0) - nx * 8;
        p.bumpOy = (p.bumpOy || 0) - ny * 8;
        p.bumpTimer = 0.55;
        if (player.bumpCooldown > 0) continue;
        player.bumpCooldown = 0.4;
        player.dashTime = 0;
        if (!reduceMotion) camShake = driving ? 0.35 : 0.25;
        audio.fx("bump");
        burstSparks((entity.x + px) * 0.5, (entity.y + py) * 0.5 - player.z, p.color || "#ffd86b", 7);
        if (driving) {
          entity.speed *= -0.35;
        } else {
          player.bumpVx = nx * 210 + (p.dir || 0) * 65;
          player.bumpVy = ny * 210;
        }
        showToast(driving ? "Watch the crosswalk!" : "Oop—excuse me!", 1.5);
      }
    }
    resolveCircleCollisions(entity, driving ? 20 : player.r);
  }

  const challengeHud = $("challenge-hud");
  const challengeHeading = $("challenge-heading");
  const challengeCount = $("challenge-count");
  const challengeTip = $("challenge-tip");
  const challengeMeter = $("challenge-meter").firstElementChild;
  const challengeCheckpoints = $("challenge-checkpoints");
  const challengeEvent = $("challenge-event");
  const raceProgress = $("race-progress");
  const playerRaceMeter = $("race-player");
  const rivalRaceMeter = $("race-rival");
  let checkpointKey = "";

  function resetChallengeHud() {
    checkpointKey = "";
    challengeEvent.hidden = true;
    challengeCheckpoints.replaceChildren();
    challengeCheckpoints.classList.toggle("long-route", challenges.gatesFor(challenge.kind).length > 10 && challenge.kind !== "bus");
    raceProgress.hidden = !challenge.rival;
    if (challenge.rival) audio.fx("count", 1);
    $("bus-band").hidden = challenge.kind !== "bus";
    const labels = challenge.kind === "bus"
      ? challenges.stops.map((stop) => stop.symbol + " " + stop.fragment)
      : challenges.gatesFor(challenge.kind).map((_, index, route) =>
        index === route.length - 1 ? "FIN" : String(index + 1));
    for (const label of labels) {
      const cell = document.createElement("span");
      cell.textContent = label;
      challengeCheckpoints.append(cell);
    }
    updateChallengeHud();
  }

  function placeChallengePlayer(position) {
    player.x = position.x;
    player.y = position.y;
    resetPlayerTrail(position.x, position.y);
    player.dashTime = 0;
    player.dashCooldown = 0;
    cam.x = player.x;
    cam.y = player.y;
    nearby = null;
    $("prompt").hidden = true;
    mapDirty = true;
  }

  function startChallenge(entry) {
    if (mode !== "roam" || warpBusy || vehicle || activeInterior || challenge) return;
    if (entry.step.kind === "skirmish") { startSkirmish(entry); return; }
    toggleHelp(false);
    const { step } = entry;
    challenge = challenges.start(step.kind);
    challenge.entry = entry;
    const accent = step.kind === "bus" ? challenges.busColor
      : step.kind === "car-race" ? challenges.carRaceColor
      : step.kind === "boat-race" ? challenges.boatRaceColor
      : challenges.buoyColor;
    challengeHud.style.setProperty("--challenge-color", accent);
    challengeHeading.textContent = step.label;
    const best = state.challengeBest[challenges.scoreKey(step.kind)];
    $("challenge-best").textContent = Number.isFinite(best) ? `Best · ${best} s` : "";
    challengeHud.hidden = false;
    $("app").classList.add("challenge-active");
    $("dialogue").hidden = true;
    $("toast").hidden = true;

    if (step.kind === "harbor" || step.kind === "boat-race") {
      previousBoat = { ...playerBoat };
      placeLoanBoat(step.kind === "boat-race" ? challenges.boatRaceLaunch : challenges.launch);
    } else if (step.kind === "car-race") {
      previousCar = { ...playerCar };
      placeLoanCar(challenges.carLaunch);
    } else if (step.kind === "bus") {
      previousCar = { ...playerCar };
      placeLoanCar(challenges.busLaunch);
    } else {
      placeChallengePlayer(step);
    }
    resetChallengeHud();
  }

  function placeLoanBoat(launchPoint = challenges.launch) {
    Object.assign(playerBoat, launchPoint, { speed: 0, boost: 0, hornCd: 0 });
    vehicle = "boat";
    player.facing = playerBoat.angle;
    wakes.length = 0;
    placeChallengePlayer(playerBoat);
  }

  function placeLoanCar(launchPoint = challenges.carLaunch) {
    Object.assign(playerCar, launchPoint, { speed: 0, boost: 0, hornCd: 0 });
    vehicle = "car";
    player.facing = playerCar.angle;
    placeChallengePlayer(playerCar);
  }

  function restartChallenge() {
    if (!challenge || mode !== "roam") return;
    const { entry } = challenge;
    challenge = challenges.start(entry.step.kind);
    challenge.entry = entry;
    if (challenge.kind === "harbor") placeLoanBoat(challenges.launch);
    else if (challenge.kind === "boat-race") placeLoanBoat(challenges.boatRaceLaunch);
    else if (challenge.kind === "car-race") placeLoanCar(challenges.carLaunch);
    else if (challenge.kind === "bus") placeLoanCar(challenges.busLaunch);
    else placeChallengePlayer(entry.step);
    resetChallengeHud();
  }

  function finishChallenge(completed = false, failedMsg = null) {
    if (!challenge) return;
    const run = challenge;
    challenge = null;
    challengeHud.hidden = true;
    $("app").classList.remove("challenge-active");
    const { quest, step, index } = run.entry;
    const isQuestStep = activeStep(quest)?.idx === index;
    if (run.kind === "harbor" || run.kind === "boat-race") {
      const keepLoan = completed && isQuestStep;
      const float = keepLoan ? harborRecoveries.find((entry) => entry.quest === quest)?.float : null;
      if (!keepLoan && previousBoat) Object.assign(playerBoat, previousBoat);
      previousBoat = null;
      wakes.length = 0;
      boatWakePts.length = 0;
      boatWakeBreak = true;
      if (keepLoan && float) {
        placeLoanBoat({ x: float.x, y: float.y, angle: Math.atan2(float.dy, float.dx) });
      } else {
        vehicle = null;
        placeChallengePlayer(step);
      }
    } else if (run.kind === "car-race" || run.kind === "bus") {
      if (previousCar) Object.assign(playerCar, previousCar);
      previousCar = null;
      vehicle = null;
      placeChallengePlayer(completed && isQuestStep && run.kind === "car-race" ? { x: tubeCrate.x, y: tubeCrate.y - 46 } : step);
    } else if (!completed) {
      placeChallengePlayer(step);
    }
    if (!completed) {
      if (failedMsg && step.loseCards?.length) {
        showConversation(step.loseCards);
      } else {
        showToast(failedMsg || "Run ended. Talk to the rival or marker to try again.", 3.6);
      }
      return;
    }

    const scoreKey = challenges.scoreKey(run.kind);
    const previous = state.challengeBest[scoreKey];
    const score = Math.round(run.elapsed * 10) / 10;
    const best = !Number.isFinite(previous) || score < previous;
    if (best) state.challengeBest[scoreKey] = score;
    const result = `${score.toFixed(1)} s`;
    if (run.kind === "car-race") spawnBureauFlee("car", tubeCrate.x + 20, tubeCrate.y + 32, 0);
    if (run.kind === "boat-race") spawnBureauFlee("boat", player.x + 56, player.y + 18, 0.25);
    if (isQuestStep && run.kind === "car-race") {
      tubeDropAt = performance.now() / 1000;
      state.tubeAtFinish = true;
      saveState();
      syncDeckUI();
      audio.fx("unlock");
      if (step.winCards?.length) showConversation(step.winCards);
    } else if (isQuestStep) {
      advanceQuest(quest, player.x, player.y, !!step.winCards?.length);
      if (step.winCards?.length) showConversation(step.winCards);
    } else {
      saveState();
      audio.fx("item");
      if (!["car-race", "boat-race"].includes(run.kind) && step.winCards?.length) showConversation(step.winCards);
    }
    const message = isQuestStep ? step.doneLine : best ? "New best." : "Practice complete.";
    showToast(`${result} · ${message}`, 5.2);
  }

  function updateChallengeHud() {
    const run = challenge;
    let count, tip, meter;
    if (run.kind === "bus") {
      count = run.countdown > 0 ? `Starts in ${Math.ceil(run.countdown)}`
        : `${run.recorded.size}/${challenges.stopCount} signals · ${Math.ceil(run.timeLeft ?? 58)} s`;
      const next = challenges.target(run);
      const band = challenges.busBands[run.band];
      const bandLabel = `Band: ${band} [F]`;
      if ($("bus-band").textContent !== bandLabel) $("bus-band").textContent = bandLabel;
      if (run.countdown > 0) {
        tip = "Draft beside the speeding Night Bus! Dodge jammer cones and match bands with [F].";
      } else if (next) {
        const need = challenges.busBands[next.band];
        tip = run.syncCd > 0
          ? `Signal locked! Stay with the bus — next uplink in ${run.syncCd.toFixed(1)} s (${need} [F]).`
          : run.wrongBand
          ? `Wrong band! Press [F] for ${need} to lock ${next.symbol} ${next.fragment}.`
          : run.lock > 0 ? `Locking ${next.symbol} ${next.fragment} — hold alongside the bus!`
          : `Catch the bus on ${need} band [F] for ${next.symbol} ${next.fragment}.`;
      } else {
        tip = "All four signals captured!";
      }
      meter = run.countdown > 0 ? 0 : Math.round(challenges.lockProgress(run) * 20) / 20;
    } else if (run.kind === "car-race" || run.kind === "boat-race") {
      const total = run.kind === "car-race" ? challenges.carGateCount : challenges.boatRaceGateCount;
      const mine = challenges.progress(run, player);
      const theirs = run.rival.progress;
      const gap = mine - theirs;
      const status = gap > 0.012 ? "Ahead" : gap < -0.012 ? "Behind" : "Even";
      count = run.countdown > 0 ? `Starts in ${Math.ceil(run.countdown)}`
        : `${run.elapsed.toFixed(1)} s · ${status}`;
      tip = run.kind === "car-race"
        ? "Reach West Cargo Impound before Vale. Follow the markers or take a shortcut."
        : run.countdown > 0 ? "Follow the buoys to the rendezvous. Reach the cargo ship before SIREN-4." : gateInstruction(run, total);
      meter = run.countdown > 0 ? 0 : mine;
      setChallengeMeter(playerRaceMeter, mine);
      setChallengeMeter(rivalRaceMeter, theirs);
    } else {
      count = `${run.crossed}/${challenges.gateCount} gates · ${run.elapsed.toFixed(1)} s`;
      tip = gateInstruction(run, challenges.gateCount);
      const node = challenges.target(run).node;
      meter = node ? run.nodeHold / 0.9 : challenges.progress(run, player);
    }
    if (challengeCount.textContent !== count) challengeCount.textContent = count;
    if (challengeTip.textContent !== tip) challengeTip.textContent = tip;
    setChallengeMeter(challengeMeter, meter);
    const key = run.kind === "bus" ? challenges.stops.map((stop) => run.recorded.has(stop.stop)).join(",")
      : String(run.crossed);
    if (key === checkpointKey) return;
    checkpointKey = key;
    for (const [i, cell] of Array.from(challengeCheckpoints.children).entries()) {
      const done = run.kind === "bus" ? run.recorded.has(challenges.stops[i].stop) : i < run.crossed;
      const next = run.kind === "bus" ? challenges.stops[i] === challenges.target(run) : i === run.crossed;
      cell.classList.toggle("done", done);
      cell.classList.toggle("next", next);
    }
  }

  function setChallengeMeter(el, value) {
    const scale = `scaleX(${Math.round(value * 100) / 100})`;
    if (el.style.transform !== scale) el.style.transform = scale;
  }

  function gateInstruction(run, total) {
    const gate = challenges.target(run);
    if (gate.node) {
      return run.nodeBlocked ? "The patrol is too close. Hold position until it passes."
        : `Node ${gate.node}/3. Slow down inside the ring to disconnect the buoy.`;
    }
    const pastGate = (player.x - gate.x) * gate.dx + (player.y - gate.y) * gate.dy > 54;
    if (pastGate) return `Missed gate ${run.crossed + 1}. Turn back and enter from the arrow side.`;
    return `Gate ${run.crossed + 1}/${total}. Pass between the markers in the direction of the arrow.`;
  }

  function updateChallenge(dt) {
    const countdown = Math.ceil(challenge.countdown || 0);
    const event = challenges.update(challenge, dt, player);
    const remaining = Math.ceil(challenge.countdown || 0);
    if (countdown > remaining) {
      audio.fx("count", remaining ? 1 : 0);
      if (remaining === 0) {
        challengeEvent.textContent = "Go!";
        challengeEvent.hidden = false;
        challenge.eventUntil = 0.85;
      }
    }
    if (challenge.eventUntil && challenge.elapsed >= challenge.eventUntil) {
      challengeEvent.hidden = true;
      challenge.eventUntil = 0;
    }
    if (event?.failed) {
      audio.fx("miss");
      const msg = event.timeout
        ? "The Night Bus escaped into the tunnel! Press E at the marker to retry the sprint."
        : `${event.rivalName} beat you to the drop! Press E at the marker for a rematch.`;
      finishChallenge(false, msg);
      return;
    }
    if (event?.hazard) {
      if (challenge.kind === "car-race" || challenge.kind === "bus") {
        playerCar.speed *= 0.42;
        camShake = Math.max(camShake, 0.5);
        audio.fx("bump");
        burstSparks(event.hazard.x, event.hazard.y, "#ffbd59", 14);
        challengeEvent.textContent = "Jammer hit! Speed dropped.";
      } else {
        playerBoat.speed *= 0.45;
        camShake = Math.max(camShake, 0.42);
        audio.fx("bump");
        wakes.push({ x: event.hazard.x, y: event.hazard.y, r: 18, life: 0.65, max: 0.65 });
        challengeEvent.textContent = "Caught in SIREN-4's wake!";
      }
      challengeEvent.hidden = false;
      challenge.eventUntil = challenge.elapsed + 1.1;
    }
    if (event && typeof event.x === "number") {
      const color = challenge.kind === "bus" ? challenges.busColor
        : challenge.kind === "car-race" ? challenges.carRaceColor
        : challenge.kind === "boat-race" ? challenges.boatRaceColor
        : challenges.buoyColor;
      burstSparks(event.x, event.y, color, 14);
      audio.fx("hit", { stem: challenge.entry.quest.stem, lane: event.lane ?? 0 });
      if (event.complete) {
        finishChallenge(true);
        return;
      }
      challengeEvent.textContent = event.fragment ? (challenge.kind === "bus" ? `${event.fragment} recorded` : event.fragment)
        : `Gate ${event.gate} clear`;
      challengeEvent.hidden = false;
      challenge.eventUntil = challenge.elapsed + 1.35;
      mapDirty = true;
    }
    updateChallengeHud();
  }

  function tryExitCar() {
    const a = playerCar.angle;
    const candidates = [
      { x: playerCar.x + Math.cos(a + Math.PI / 2) * 34, y: playerCar.y + Math.sin(a + Math.PI / 2) * 34 },
      { x: playerCar.x + Math.cos(a - Math.PI / 2) * 34, y: playerCar.y + Math.sin(a - Math.PI / 2) * 34 },
      { x: playerCar.x - Math.cos(a) * 38, y: playerCar.y - Math.sin(a) * 38 },
      { x: playerCar.x + Math.cos(a) * 38, y: playerCar.y + Math.sin(a) * 38 },
    ];
    let chosen = null;
    for (const cand of candidates) {
      if (!W.pointOnDeck(cand.x, cand.y)) continue;
      const test = { x: cand.x, y: cand.y };
      resolveCircleCollisions(test, player.r);
      if (Math.hypot(test.x - cand.x, test.y - cand.y) < 3 && W.pointOnDeck(test.x, test.y)) {
        chosen = test; break;
      }
    }
    if (!chosen) { chosen = { x: playerCar.x, y: playerCar.y }; resolveCircleCollisions(chosen, player.r); }
    vehicle = null;
    playerCar.speed = 0; playerCar.boost = 0;
    player.x = chosen.x; player.y = chosen.y;
    resetPlayerTrail(player.x, player.y);
    audio.fx("door");
  }

  const BOARDING_RANGE = 96;
  function tryExitBoat() {
    const dockAt = (x, y, label) => {
      const landing = { x, y };
      resolveCircleCollisions(landing, player.r);
      if (Math.hypot(landing.x - playerBoat.x, landing.y - playerBoat.y) >= BOARDING_RANGE) {
        showToast("Move closer to shore so you can board again.", 2.2);
        return false;
      }
      vehicle = null;
      playerBoat.speed = 0; playerBoat.boost = 0;
      player.x = landing.x; player.y = landing.y;
      resetPlayerTrail(player.x, player.y);
      audio.fx("door"); showToast(label, 1.8); return true;
    };
    const shore = W.terrain.southShoreY(playerBoat.x);
    if (playerBoat.y <= shore + 95) return dockAt(playerBoat.x, shore - 26, "DOCKED AT BOARDWALK");
    for (const [pr, name] of [[PIER, "CENTRAL PIER"], [WEST_PIER, "WEST GANTRY PIER"]]) {
      if (playerBoat.x >= pr.x - 65 && playerBoat.x <= pr.x + pr.w + 75 &&
          playerBoat.y >= pr.y - 25 && playerBoat.y <= pr.y + pr.h + 45) {
        const edgeX = playerBoat.x < pr.x + pr.w / 2 ? pr.x + 36 : pr.x + pr.w - 36;
        return dockAt(edgeX, Math.max(pr.y + 42, Math.min(pr.y + pr.h - 42, playerBoat.y)), `DOCKED AT ${name}`);
      }
    }
    for (const isl of ISLANDS) {
      const landing = W.terrain.islandLanding(isl, playerBoat.x, playerBoat.y);
      if (landing) return dockAt(landing.x, landing.y, `LANDED ON ${isl.name.toUpperCase()}`);
    }
    showToast("To dock, move closer to a pier, the seawall or an island.", 2.2);
    return false;
  }

  function findNearby() {
    if (challenge) return null;
    // Inside drivable vehicle -> prompt shows quick exit!
    if (vehicle === "car") {
      return { type: "exitCar", target: playerCar, key: "E", text: "Exit the cruiser" };
    }
    if (vehicle === "boat") {
      const recovery = harborRecoveries.find((entry) => activeStep(entry.quest)?.step === entry.recovery &&
        Math.hypot(player.x - entry.float.x, player.y - entry.float.y) < 100);
      if (recovery) return { type: "recoverCargo", target: recovery, key: "E", text: recovery.recovery.prompt };
      return { type: "exitBoat", target: playerBoat, key: "E", text: "Dock the boat" };
    }
    // Inside a building room (supports MULTIPLE simultaneous quests in the same shop!)
    if (activeInterior) {
      const roomSteps = activeInteriorSteps(activeInterior.id);
      for (const rs of roomSteps) {
        if (Math.hypot(inPlayer.x - rs.step.x, inPlayer.y - rs.step.y) < 58) {
          return { type: "roomStep", target: rs, key: "E", text: rs.step.prompt };
        }
      }
      const clue = clues.find((item) => !item.source && !item.cabinet && item.interiorId === activeInterior.id && !clueFound(item) &&
        Math.hypot(inPlayer.x - item.x, inPlayer.y - item.y) < 58);
      if (clue) return { type: "evidence", target: clue, key: "E", text: clue.prompt };
      for (const cabinet of activeInterior.props) {
        if (cabinet.game === "tape-runner" &&
            Math.hypot(inPlayer.x - cabinet.x - cabinet.w / 2, inPlayer.y - cabinet.y - cabinet.h) < 51) {
          const trace = activeStep(arcadeClue.quest)?.step.type === "investigation" && !state.evidence[arcadeClue.id];
          return { type: "arcade", target: trace, key: "E", text: trace ? "Trace the signal in Tape Runner" : "Play Tape Runner" };
        }
      }
      const exhibit = activeInterior.exhibits?.find((item) => Math.hypot(inPlayer.x - item.x, inPlayer.y - item.y) < 58);
      if (exhibit) {
        return { type: "exhibit", target: exhibit, key: "E", text: exhibit.label };
      }
      if (Math.hypot(inPlayer.x - activeInterior.exit.x, inPlayer.y - activeInterior.exit.y) < 52) {
        return { type: "exit", target: activeInterior, key: "E", text: "Exit to street" };
      }
      return null;
    }
    if (player.flying || player.z > 12) return null;
    const clue = streetClues.find((item) => !state.evidence[item.id] &&
      Math.hypot(player.x - item.x, player.y - item.y) < 44);
    if (clue) return { type: "evidence", target: clue, key: "E", text: clue.prompt };
    if (!state.secretFound && Math.hypot(player.x - SECRET_CASSETTE.x, player.y - SECRET_CASSETTE.y) < 58) {
      return { type: "secret", target: SECRET_CASSETTE, key: "E", text: "Pick up hidden Side C cassette" };
    }
    // Active outdoor quest landmarks (Lighthouse Island salvage, Rim Amphitheater mirror node!)
    for (const q of QUESTS) {
      const a = activeStep(q);
      if (a && a.step.type === "outdoor" && Math.hypot(player.x - a.step.x, player.y - a.step.y) < 58) {
        return { type: "outdoorStep", target: { quest: q, ...a }, key: "E", text: a.step.prompt };
      }
    }
    if (state.tubeAtFinish && Math.hypot(player.x - tubeCrate.x, player.y - tubeCrate.y) < 70) {
      return { type: "tubeCrate", target: tubeCrate, key: "E", text: "Collect the Vintage Tube" };
    }
    const recovery = harborRecoveries.find((entry) => activeStep(entry.quest)?.step === entry.recovery &&
      Math.hypot(player.x - entry.step.x, player.y - entry.step.y) < 82);
    if (recovery) return { type: "recoveryLaunch", target: recovery, key: "E", text: "Borrow the recovery launch" };
    let closestChallenge = null;
    let bestDistance = 78;
    let questFirst = false;
    for (const entry of challengeEntries) {
      if (!canStartChallenge(entry)) continue;
      const { quest, step, index } = entry;
      const distance = Math.hypot(player.x - step.x, player.y - step.y);
      const active = activeStep(quest)?.idx === index;
      if (distance > 78 || (!active && questFirst) || (active === questFirst && distance >= bestDistance)) continue;
      closestChallenge = {
        type: "challenge", target: entry, key: "E",
        text: step.rivalNpc ? (active ? step.prompt : `Rematch ${step.rivalNpc.name}`) : (active ? step.prompt : `Practice ${step.label}`),
      };
      bestDistance = distance;
      questFirst = active;
    }
    if (closestChallenge) return closestChallenge;
    const leadObjective = activeStep(leadQuest)?.step;
    if (leadObjective?.interiorId === "far-lantern-beacon") {
      const entrance = DOORS.find((door) => door.interiorId === leadObjective.interiorId);
      if (Math.hypot(player.x - entrance.door.x, player.y - entrance.door.y) < 42) {
        return { type: "door", target: entrance, key: "E", text: "Enter Far Lantern Signal House" };
      }
    }
    // Skyline Dancefloor: shut down by the Bureau pre-finale, 12-bar marathon minigame post-finale!
    if (DANCEFLOOR && Math.hypot(player.x - (DANCEFLOOR.x + DANCEFLOOR.w / 2), player.y - (DANCEFLOOR.y + DANCEFLOOR.h / 2)) < 145) {
      return {
        type: "dancefloor", target: DANCEFLOOR, key: "E",
        text: state.broadcasted ? "Dancefloor Marathon · 12-bar Mix" : "Skyline Dancefloor (Closed by Bureau)",
      };
    }
    // Discoverable outer-world landmark beacons
    if (LANDMARKS) {
      for (const lm of LANDMARKS) {
        if (!state.landmarks[lm.id] && Math.hypot(player.x - lm.x, player.y - lm.y) < 76) {
          return { type: "landmark", target: lm, key: "E", text: `Discover ${lm.label}` };
        }
      }
    }
    // Bureau "QUIET HOURS" slap-over posters (E to rip & tag with 00.00 FM sticker!)
    for (const p of bureau.POSTERS) {
      if (!state.posters[p.id] && Math.hypot(player.x - p.x, player.y - p.y) < 58) {
        return { type: "poster", target: p, key: "E", text: `Tag over "${p.label}" poster` };
      }
    }
    // Drivable Neon Cruiser car
    if (Math.hypot(player.x - playerCar.x, player.y - playerCar.y) < 62) {
      return { type: "enterCar", target: playerCar, key: "E", text: "Drive Neon Cruiser" };
    }
    // Drivable Harbor Launch boat (accessible from pier/seawall/island!)
    if (Math.hypot(player.x - playerBoat.x, player.y - playerBoat.y) < BOARDING_RANGE) {
      return { type: "enterBoat", target: playerBoat, key: "E", text: "Pilot Harbor Launch" };
    }
    // Enterable building doorways
    for (const q of DOORS) {
      if (Math.hypot(player.x - q.door.x, player.y - q.door.y) < 42) {
        if (q === annexDoor) {
          const step = activeStep(leadQuest)?.step;
          if (step?.type === "infiltration") return { type: "annex", key: "E", text: step.prompt };
          if (!(step?.interiorId === q.interiorId || state.evidence["lead-annex-access"])) {
            return { type: "annexLocked", key: "E", text: "Check annex access" };
          }
        }
        const star = questTargetsDoor(q.interiorId) ? " ★" : "";
        return { type: "door", target: q, key: "E", text: `Enter ${q.door.label}${star}` };
      }
    }
    for (const d of STEM_DISTRICTS) {
      if (Math.hypot(player.x - d.booth.x, player.y - d.booth.y) < d.booth.r + 36) {
        const powered = isRelayPowered(d.stem);
        const q = questForStem(d.stem);
        if (!powered && q) {
          const a = activeStep(q);
          return {
            type: state.quests[d.stem] === "hasItem" ? "powerup" : "offline",
            target: q, key: "E",
            text: state.quests[d.stem] === "hasItem"
              ? (q.itemName ? `Install ${q.itemName} to power ${d.label}` : `Restore power to ${d.label}`)
              : (a ? `Offline · ${a.step.hint}` : `Offline · Talk to ${q.npc}`),
          };
        }
        return { type: "booth", target: d, key: "E", text: state.captured[d.stem] ? `Replay ${d.label} (${state.ranks[d.stem] || "C"})` : `Tune ${d.label} relay` };
      }
    }
    if (Math.hypot(player.x - TOWER.x, player.y - TOWER.y) < TOWER.interactR) {
      if (capturedCount() === STEM_DISTRICTS.length && !state.broadcasted) {
        return {
          type: "tower", target: TOWER, key: "E",
          text: state.muteDefeated ? "Start the broadcast" : "Signal Clash · Inspector Mute",
        };
      }
      if (state.broadcasted && !state.evidenceAired && bureau.hasBroadcastEvidence(state)) {
        return { type: "tower", target: TOWER, key: "E", text: "Air the Bureau evidence" };
      }
      if (state.broadcasted) return { type: "sleeve", target: TOWER, key: "E", text: "View city mixtape sleeve" };
    }
    for (const p of SUBWAY_PORTALS) {
      if (Math.hypot(player.x - p.x, player.y - p.y) < p.r + 34) {
        return { type: "portal", target: p, key: "E", text: "Choose a subway stop" };
      }
    }
    for (const stop of FERRY_STOPS) {
      if (Math.hypot(player.x - stop.x, player.y - stop.y) < 68) {
        return { type: "ferry", target: stop, key: "E", text: "Choose a ferry stop" };
      }
    }
    if (Math.hypot(player.x - CAT.x, player.y - CAT.y) < 56) {
      return { type: "cat", target: CAT, key: "E", text: `Pet ${CAT.name}` };
    }
    for (const n of NPCS) {
      if (Math.hypot(player.x - n.x, player.y - n.y) < 64) {
        const npcState = getNpcState(n);
        return { type: "npc", target: n, key: "E", text: npcState.prompt };
      }
    }
    return null;
  }

  function powerOnRelay(q) {
    state.quests[q.stem] = "powered";
    state.questProgress[q.stem] = q.steps.length - 1;
    const d = STEM_DISTRICTS.find((dd) => dd.stem === q.stem);
    saveState(); syncDeckUI();
    audio.fx("poweron");
    if (d) {
      burstSparks(d.booth.x, d.booth.y, d.color, 36);
      ripples.push({ x: d.booth.x, y: d.booth.y, r: 24, maxR: 640, speed: 300, color: d.color, alpha: 0.85 });
      showToast(`${d.label} LIBERATED — Bureau limiter cleared! Step on to tune.`, 4.2);
    }
  }

  function interact() {
    if (mode !== "roam" || !nearby) return;
    mapDirty = true;
    if (nearby.type === "challenge") {
      const entry = nearby.target;
      if (entry.step.preRaceCards?.length) {
        showConversation(entry.step.preRaceCards, () => startChallenge(entry));
      } else {
        startChallenge(entry);
      }
    } else if (nearby.type === "arcade") {
      arcadeTrace = nearby.target;
      mode = "arcade";
      keys.clear();
      $("prompt").hidden = true;
      $("dialogue").hidden = true;
      arcade.open(arcadeTrace);
    } else if (nearby.type === "recoverCargo") {
      const { quest, recovery, float } = nearby.target;
      playerBoat.speed = 0;
      if (recovery.sequence) {
        openSalvage = true;
        salvageInput = [];
        openClueBoard(quest.stem);
      } else advanceQuest(quest, float.x, float.y);
    } else if (nearby.type === "recoveryLaunch") {
      const { step } = nearby.target;
      placeLoanBoat(step.kind === "boat-race" ? challenges.boatRaceLaunch : challenges.launch);
    } else if (nearby.type === "evidence") {
      runClueTask(nearby.target);
    } else if (nearby.type === "tubeCrate") {
      state.tubeAtFinish = false;
      advanceQuest(tubeRace.quest, tubeCrate.x, tubeCrate.y);
      showToast("Vintage Tube collected. Take it to TUMBLE.", 4.4);
    } else if (nearby.type === "enterCar") {
      vehicle = "car"; playerCar.speed = 0; resetPlayerTrail(playerCar.x, playerCar.y); audio.fx("door");
      showToast("Use the direction controls to steer. Select Exit to leave the car.", 3.0);
    } else if (nearby.type === "exitCar") {
      tryExitCar();
    } else if (nearby.type === "enterBoat") {
      vehicle = "boat"; playerBoat.speed = 0; resetPlayerTrail(playerBoat.x, playerBoat.y); audio.fx("door");
      showToast("Steer toward a pier or an island. Select Dock to leave the boat.", 3.2);
    } else if (nearby.type === "exitBoat") {
      tryExitBoat();
    } else if (nearby.type === "landmark") {
      const lm = nearby.target;
      state.landmarks[lm.id] = true; saveState(); audio.fx("item");
      burstSparks(lm.x, lm.y, lm.color, 30);
      ripples.push({ x: lm.x, y: lm.y, r: 20, maxR: 280, speed: 240, color: lm.color, alpha: 0.72 });
      showDialogue(lm.label, lm.note);
      const records = LANDMARKS.filter((place) => place.record);
      const found = records.filter((place) => state.landmarks[place.id]).length;
      if (lm.record && found === records.length) {
        showToast("Field log complete. Open the atlas to read the three records.", 4.8);
      } else if (lm.record) {
        showToast(`Record saved · ${found}/${records.length}`, 3.2);
      } else {
        showToast(`Place discovered · ${lm.label}`, 2.6);
      }
      if (bureau.CLUES.some((c) => c.source === "landmark" && c.id === lm.id)) {
        syncDeckUI();
        notifyBureauClue(lm.id, `New evidence · ${lm.label}`);
      }
    } else if (nearby.type === "poster") {
      const p = nearby.target;
      if (state.posters[p.id]) return;
      state.posters[p.id] = true; saveState(); syncDeckUI(); audio.fx("tag");
      burstSparks(p.x, p.y - 12, "#ff85bc", 20);
      ripples.push({ x: p.x, y: p.y, r: 12, maxR: 190, speed: 280, color: "#ff85bc", alpha: 0.72 });
      showToast(`Tagged ${p.label}! +${bureau.POSTER_LISTENERS.toLocaleString()} listeners tuned in.`, 3.0);
      notifyBureauClue(p.id);
      for (const q of QUESTS) {
        const a = activeStep(q);
        if (a?.step.type === "posters" && posterCount() >= a.step.count) {
          advanceQuest(q, p.x, p.y);
        }
      }
    } else if (nearby.type === "annex") {
      openChamber(null, null, false, true);
    } else if (nearby.type === "annexLocked") {
      showDialogue("Control Annex", "The service entrance is locked. The Clue Board can help you trace who sent the shutdown order.", "archive");
    } else if (nearby.type === "door") enterInterior(nearby.target);
    else if (nearby.type === "exit") exitInterior();
    else if (nearby.type === "exhibit") {
      const id = activeInterior.id;
      if (nearby.target.jetpack) {
        if (!state.broadcasted) {
          showDialogue("Cobbler Pip", "Bring the city back on air to unlock the jetpack.", "crew");
          return;
        }
        if (!state.hasJetpack) {
          state.hasJetpack = true;
          player.fuel = 1;
          saveState();
          audio.fx("unlock");
          burstSparks(inPlayer.x, inPlayer.y, "#79d8f0", 24);
        }
        showDialogue("Cobbler Pip", nearby.target.note, "crew");
        return;
      }
      if (nearby.target.boots) {
        const cap = capturedCount();
        if (!state.hasJumpBoots && cap < STEM_DISTRICTS.length) {
          audio.fx("toggle");
          showDialogue(
            activeInterior.name,
            `Spring Boots at Air & Sole are locked until the full broadcast is ready! Connect all ${STEM_DISTRICTS.length} relays (${cap}/${STEM_DISTRICTS.length}) to unlock them.`,
            "archive"
          );
          return;
        }
        if (!state.hasJumpBoots) {
          state.hasJumpBoots = true; saveState(); audio.fx("unlock");
          burstSparks(inPlayer.x, inPlayer.y, "#d4ee91", 28);
          showToast(isTouch ? "Spring Boots equipped. Tap Jump outside." : "Spring Boots equipped. Press Space outside.", 4.5);
        }
        showDialogue(activeInterior.name, nearby.target.note, "archive");
        return;
      }
      if (nearby.target.upgrade === "car" || nearby.target.upgrade === "boat") {
        openVehicleShop(nearby.target.upgrade, nearby.target.tab || "tier");
        return;
      }
      const isNew = !state.exhibits[id];
      if (isNew) { state.exhibits[id] = true; saveState(); }
      showDialogue(activeInterior.name, nearby.target.note);
      if (isNew) {
        syncDeckUI();
        notifyBureauClue(id, bureau.CLUES.some((c) => c.id === id) ? "New Bureau evidence" : "");
      }
    }
    else if (nearby.type === "roomStep") {
      const { quest, step } = nearby.target;
      if (step.type === "roomBattle") {
        const encounter = { quest, step, index: nearby.target.idx };
        showConversation(step.preRaceCards, () => startSkirmish(encounter));
        return;
      }
      if (step.type === "decode") {
        openDecoder = true;
        decoderInput = [];
        openClueBoard(quest.stem);
        return;
      }
      if (step.evidenceId) state.evidence[step.evidenceId] = true;
      if (quest.stem === "drums" && step.type === "switch") {
        keys.clear();
        mode = "task";
        tasks.openKeypad({
          title: "Ticket Hall Breaker",
          subtitle: "Relay 01 override · Enter the code from Railbird's receipt",
          code: "0412",
          onSolve: () => {
            if (state.quests[quest.stem] === "powered") return;
            advanceQuest(quest, step.x, step.y);
            powerOnRelay(quest);
          },
        });
        return;
      }
      advanceQuest(quest, step.x, step.y);
    } else if (nearby.type === "outdoorStep") {
      advanceQuest(nearby.target.quest, nearby.target.step.x, nearby.target.step.y);
    } else if (nearby.type === "powerup") {
      powerOnRelay(nearby.target);
    } else if (nearby.type === "offline") {
      const q = nearby.target;
      if ((state.quests[q.stem] || "idle") === "idle") {
        beginQuest(q);
      } else {
        speakActor(NPCS.find((npc) => npc.name === q.npc));
      }
      audio.fx("toggle");
    } else if (nearby.type === "booth") startTuning(nearby.target);
    else if (nearby.type === "tower") {
      if (!state.muteDefeated) startSignalClash();
      else triggerBroadcast();
    }
    else if (nearby.type === "sleeve") openSleeve();
    else if (nearby.type === "portal") openTransit(nearby.target, "subway");
    else if (nearby.type === "ferry") openTransit(nearby.target, "ferry");
    else if (nearby.type === "npc") {
      const n = nearby.target;
      const npcState = getNpcState(n);
      if (npcState.id === "turnIn") {
        const hit = npcState.turnInHit;
        if (hit.quest.turnInCards?.length) showConversation(hit.quest.turnInCards);
        else showDialogue(n.name, hit.quest.turnInLine);
        powerOnRelay(hit.quest);
      } else if (npcState.id === "questStep") {
        advanceQuest(npcState.npcStepHit.quest, n.x, n.y);
        if (npcState.ownQuest && (state.quests[npcState.ownQuest.stem] || "idle") === "idle") {
          showToast(`Talk to ${n.name} again to start the ${npcState.ownQuest.stem.toUpperCase()} relay quest!`, 3.2);
        }
      } else if (npcState.id === "interviewClue") {
        runClueTask(npcState.interviewClue);
      } else if (npcState.id === "questStart") {
        audio.fx("toggle");
        beginQuest(npcState.ownQuest);
      } else {
        audio.fx("toggle");
        speakActor(n);
      }
    } else if (nearby.type === "dancefloor") {
      if (!state.broadcasted) {
        audio.fx("jam");
        showDialogue("Skyline Dancefloor", "Shut down under Dead Air Bureau Statute 00-Q. Bring all six relays back on air to reopen the terrace dancefloor!", "archive");
      } else {
        beginTuning();
        tuner.startMarathon();
      }
    } else if (nearby.type === "cat") {
      catPurr = 1.8; audio.fx("cat");
      burstSparks(CAT.x, CAT.y - 10, "#ffbd80", 12);
      showDialogue(CAT.name, pickDialogue(CAT));
    } else if (nearby.type === "secret") {
      if (state.secretFound) return;
      state.secretFound = true; state.shimmer = true;
      audio.setShimmer(true); saveState(); syncDeckUI(); audio.fx("broadcast");
      burstSparks(SECRET_CASSETTE.x, SECRET_CASSETTE.y, "#91e9ed", 40);
      showToast("FOUND SECRET SIDE C CASSETTE · SHIMMER CHORDS UNLOCKED!", 4.2);
    }
  }

  function cameraZoom() {
    if (vehicle === "car") return WIDEST_ZOOM;
    if (vehicle === "boat") return 0.82;
    return Math.min(1.25, Math.max(1, vw/1050));
  }

  function samplePathCar(car) {
    const { path, lens } = car;
    const s = Math.max(0, Math.min(car.totalLen, car.s));
    let i = 1;
    while (i < lens.length - 1 && lens[i] < s) i++;
    const segLen = Math.max(0.001, lens[i] - lens[i - 1]);
    const t = Math.max(0, Math.min(1, (s - lens[i - 1]) / segLen));
    const [ax, ay] = path[i - 1], [bx, by] = path[i];
    car.x = ax + (bx - ax) * t;
    car.y = ay + (by - ay) * t;
    car.angle = Math.atan2((by - ay) * car.dir, (bx - ax) * car.dir);
  }

  function trafficVisibility(car) {
    if (car.path) {
      return Math.max(0, Math.min(1, car.s / 90, (car.totalLen - car.s) / 90));
    }
    return Math.max(0, Math.min(1, (car.x - car.minX) / 100, (car.maxX - car.x) / 100));
  }

  function update(dt, frameSeconds) {
    audio.tickMeters(dt);
    fpsFrames++; fpsAcc += frameSeconds;
    if (fpsAcc >= 0.5) {
      fpsValue = Math.round(fpsFrames / fpsAcc); fpsFrames = 0; fpsAcc = 0;
      if (state.showFps) $("fps-chip").textContent = `${fpsValue} FPS`;
    }

    const inMotion = mode === "roam" && !(challenge && (helpOpen || challenge.countdown > 0));

    // Interactive cars: brake + harmonic horn when player enters lane, gentle bumper knockback on contact!
    if (player.bumpCooldown > 0) player.bumpCooldown = Math.max(0, player.bumpCooldown - dt);
    if (camShake > 0) camShake = Math.max(0, camShake - dt * 3.8);
    for (const c of CARS) {
      if (c.hornTimer > 0) c.hornTimer = Math.max(0, c.hornTimer - dt);
      const hw = c.kind === "van" ? 25 : 20;
      let playerNear, parkedNear;
      if (c.path) {
        if (!c._init) { c._init = true; samplePathCar(c); }
        const cos = Math.cos(c.angle), sin = Math.sin(c.angle);
        const pdx = player.x - c.x, pdy = player.y - c.y;
        const fwd = pdx * cos + pdy * sin, lat = Math.abs(-pdx * sin + pdy * cos);
        playerNear = trafficVisibility(c) >= 0.45 && !activeInterior && mode === "roam" && vehicle !== "boat" &&
          player.z < (c.kind === "van" ? 42 : 30) && lat < 32 && fwd > hw && fwd < 165;
        const cdx = playerCar.x - c.x, cdy = playerCar.y - c.y;
        const cfwd = cdx * cos + cdy * sin, clat = Math.abs(-cdx * sin + cdy * cos);
        parkedNear = vehicle !== "car" && clat < 32 && cfwd > hw && cfwd < 165;
      } else {
        const ahead = (player.x - c.x) * c.dir;
        const dy = Math.abs(player.y - c.y);
        playerNear = trafficVisibility(c) >= 0.45 && !activeInterior && mode === "roam" && vehicle !== "boat" &&
          player.z < (c.kind === "van" ? 42 : 30) && dy < 32 && ahead > hw && ahead < 165;
        const carAhead = (playerCar.x - c.x) * c.dir;
        parkedNear = vehicle !== "car" && Math.abs(playerCar.y - c.y) < 32 && carAhead > hw && carAhead < 165;
      }
      c.braking = playerNear || parkedNear;
      const effSpeed = c.braking ? c.speed * 0.34 : c.speed;
      if (playerNear && (!c.hornTimer || c.hornTimer <= 0)) {
        c.hornTimer = 1.8;
        audio.fx("horn");
      }
      if (c.path) {
        c.s += c.dir * effSpeed * dt;
        if (c.s >= c.totalLen) { c.s = c.totalLen; c.dir = -1; }
        else if (c.s <= 0) { c.s = 0; c.dir = 1; }
        samplePathCar(c);
      } else {
        c.x += c.dir * effSpeed * dt;
        if (c.dir > 0 && c.x > c.maxX) c.x = c.minX;
        if (c.dir < 0 && c.x < c.minX) c.x = c.maxX;
      }
    }

    for (const p of PEDESTRIANS) {
      const len = Math.hypot(p.x1 - p.x0, p.y1 - p.y0) || 1;
      if (p.bumpTimer > 0) {
        p.bumpTimer = Math.max(0, p.bumpTimer - dt);
      } else {
        p.t += (p.speed / len) * dt;
        if (p.t > 2) p.t -= 2;
        const u = p.t <= 1 ? p.t : 2 - p.t;
        p.dir = p.t <= 1 ? 1 : -1;
        p.x = p.x0 + (p.x1 - p.x0) * u;
        p.y = p.y0 + (p.y1 - p.y0) * u;
        p.walk = (p.walk || 0) + dt * 7;
      }
      if (p.bumpOx || p.bumpOy) {
        const damp = Math.exp(-dt * 8);
        p.bumpOx = (p.bumpOx || 0) * damp;
        p.bumpOy = (p.bumpOy || 0) * damp;
        if (Math.hypot(p.bumpOx, p.bumpOy) < 0.2) { p.bumpOx = 0; p.bumpOy = 0; }
      }
    }

    if (train.active) {
      train.x += 460 * dt;
      if (train.x > TRAIN_TRACKS[0].x1 + 380) { train.active = false; train.timer = 13 + Math.random() * 5; }
    } else if ((train.timer -= dt) <= 0) {
      train.active = true; train.x = TRAIN_TRACKS[0].x0 - 340;
    }

    if (!reduceMotion && !state.eco) {
      for (const r of rain) {
        r.x -= r.speed * 0.18 * dt; r.y += r.speed * dt;
        if (r.y > vh + 24) { r.y = -24; r.x = Math.random() * (vw + 160); }
        if (r.x < -24) r.x = vw + 24;
      }
      for (const sp of rainSplashes) {
        sp.t += dt;
        if (sp.t >= sp.max) { sp.t = 0; sp.x = Math.random() * vw; sp.y = Math.random() * vh; }
      }
      for (const pt of petals) {
        pt.x += (pt.vx + Math.sin(pt.phase + performance.now() * 0.002) * 14) * dt;
        pt.y += pt.vy * dt;
        if (pt.x > vw + 16) pt.x = -16;
        if (pt.y > vh + 16) { pt.y = -16; pt.x = Math.random() * vw; }
      }
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      if ((ripples[i].r += ripples[i].speed * dt) >= ripples[i].maxR) ripples.splice(i, 1);
    }
    for (let i = steam.length - 1; i >= 0; i--) {
      const st = steam[i]; st.x += st.vx * dt; st.y += st.vy * dt; st.r += 11 * dt;
      if ((st.life -= dt) <= 0) steam.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.exp(-dt * 2.2); p.vy *= Math.exp(-dt * 2.2);
      if ((p.life -= dt) <= 0) particles.splice(i, 1);
    }
    motion.ageTrail(playerTrail, dt);
    for (let i = stepDust.length - 1; i >= 0; i--) {
      stepDust[i].x += stepDust[i].vx * dt; stepDust[i].y += stepDust[i].vy * dt;
      if ((stepDust[i].life -= dt) <= 0) stepDust.splice(i, 1);
    }
    for (let i = wakes.length - 1; i >= 0; i--) {
      wakes[i].r += 34 * dt;
      if ((wakes[i].life -= dt) <= 0) wakes.splice(i, 1);
    }
    for (let i = boatWakePts.length - 1; i >= 0; i--) {
      const wp = boatWakePts[i];
      wp.life -= dt;
      wp.lx += wp.plx * dt; wp.ly += wp.ply * dt;
      wp.rx += wp.prx * dt; wp.ry += wp.pry * dt;
      if (wp.life <= 0) boatWakePts.splice(i, 1);
    }
    for (let i = tireGlows.length - 1; i >= 0; i--) {
      if ((tireGlows[i].life -= dt) <= 0) tireGlows.splice(i, 1);
    }
    for (let i = carGhosts.length - 1; i >= 0; i--) {
      if ((carGhosts[i].life -= dt) <= 0) carGhosts.splice(i, 1);
    }
    if (playerCar.hornCd > 0) playerCar.hornCd = Math.max(0, playerCar.hornCd - dt);
    if (playerBoat.hornCd > 0) playerBoat.hornCd = Math.max(0, playerBoat.hornCd - dt);
    // Damped spring recoil for bumped moored boats!
    for (const bt of BOATS) {
      bt.vx = (bt.vx || 0) + (-(bt.ox || 0) * 18 - (bt.vx || 0) * 4.5) * dt;
      bt.vy = (bt.vy || 0) + (-(bt.oy || 0) * 18 - (bt.vy || 0) * 4.5) * dt;
      bt.ox = (bt.ox || 0) + bt.vx * dt;
      bt.oy = (bt.oy || 0) + bt.vy * dt;
    }

    for (let i = bureauFlee.length - 1; i >= 0; i--) {
      const f = bureauFlee[i];
      f.life -= dt;
      f.speed += 180 * dt;
      f.x += Math.cos(f.angle) * f.speed * dt;
      f.y += Math.sin(f.angle) * f.speed * dt;
      f.puffTimer -= dt;
      if (f.puffTimer <= 0) {
        f.puffTimer = 0.08;
        if (f.kind === "boat") wakes.push({ x: f.x - Math.cos(f.angle) * 26, y: f.y - Math.sin(f.angle) * 26, r: 9, life: 0.65, max: 0.65 });
        else burstSparks(f.x - Math.cos(f.angle) * 24, f.y - Math.sin(f.angle) * 24, "#ffbd59", 3);
      }
      if (f.life <= 0) bureauFlee.splice(i, 1);
    }

    if (inspectorBlast && inspectorBlast.elapsed < window.CityFinale.duration) {
      const { hold, elapsed } = inspectorBlast;
      inspectorBlast.elapsed += dt;
      if (elapsed < hold && inspectorBlast.elapsed >= hold) {
        setDialogueHint(cutsceneHint(FINALE_BEATS));
      }
    }

    // Update the finale's flash, vehicle debris, and distant twinkles.
    if (cineFlash > 0) {
      cineFlash = Math.max(0, cineFlash - dt * 1.9);
      const cf = $("cine-flash"); if (cf) cf.style.opacity = cineFlash.toFixed(3);
    }
    for (const k of Object.keys(prologueCutFlash)) {
      prologueCutFlash[k] -= dt * 0.9;
      if (prologueCutFlash[k] <= 0) delete prologueCutFlash[k];
    }
    for (let i = finaleBlasts.length - 1; i >= 0; i--) {
      const b = finaleBlasts[i];
      b.life -= dt;
      b.r += (b.maxR - b.r) * Math.min(1, dt * 6.5);
      if (b.life <= 0) finaleBlasts.splice(i, 1);
    }
    for (let i = finaleUnits.length - 1; i >= 0; i--) {
      const u = finaleUnits[i];
      if (!u.blasted) continue;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
      u.angle += u.spin * dt;
      u.scale = Math.max(0.25, u.scale - dt * 0.42);
      u.puffCd -= dt;
      if (u.puffCd <= 0) {
        u.puffCd = 0.06;
        burstSparks(u.x, u.y, "#ffbd59", 3);
      }
      if (u.scale <= 0.28 || Math.hypot(u.x - TOWER.x, u.y - TOWER.y) > 950) {
        twinkles.push({ x: u.x, y: u.y, life: 0.9, max: 0.9, color: "#fff4b8" });
        finaleUnits.splice(i, 1);
      }
    }
    for (let i = twinkles.length - 1; i >= 0; i--) {
      twinkles[i].life -= dt;
      if (twinkles[i].life <= 0) twinkles.splice(i, 1);
    }

    if (toastTimer > 0 && (toastTimer -= dt) <= 0) $("toast").hidden = true;
    dialogue.tick(dt);
    if (finalePulse > 0) finalePulse = Math.max(0, finalePulse - dt * 0.6);
    if (catPurr > 0) catPurr = Math.max(0, catPurr - dt);

    if (mode === "roam" && activeInterior) {
      // Interior room walking & collisions
      let ix = 0, iy = 0;
      if (keys.has("w") || keys.has("arrowup")) iy -= 1;
      if (keys.has("s") || keys.has("arrowdown")) iy += 1;
      if (keys.has("a") || keys.has("arrowleft")) ix -= 1;
      if (keys.has("d") || keys.has("arrowright")) ix += 1;
      if (touchVec.active) { ix += touchVec.x; iy += touchVec.y; }
      const mag = Math.hypot(ix, iy);
      if (mag > 0.05) {
        inPlayer.vx = (ix / Math.max(1, mag)) * 225;
        inPlayer.vy = (iy / Math.max(1, mag)) * 225;
        inPlayer.facing = Math.atan2(inPlayer.vy, inPlayer.vx);
        inPlayer.walkPhase += dt * 11;
        inPlayer.stepTimer -= dt;
        if (inPlayer.stepTimer <= 0) { inPlayer.stepTimer = 0.28; audio.fx("step"); }
      } else {
        inPlayer.vx *= Math.exp(-dt * 14);
        inPlayer.vy *= Math.exp(-dt * 14);
      }
      inPlayer.x += inPlayer.vx * dt;
      inPlayer.y += inPlayer.vy * dt;
      resolveInteriorCollisions(activeInterior, inPlayer, inPlayer.r);

      nearby = findNearby();
      if (nearby) {
        $("prompt").hidden = false;
        $("prompt-key").textContent = nearby.key;
        $("prompt-text").textContent = nearby.text;
      } else {
        $("prompt").hidden = true;
      }
    } else if (inMotion && vehicle === "car") {
      // Smooth arcade top-down Neon Cruiser driving physics!
      if (playerCar.boost > 0) playerCar.boost = Math.max(0, playerCar.boost - dt);
      const accel = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) + (touchVec.active ? -touchVec.y : 0);
      const steer = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + (touchVec.active ? touchVec.x : 0);
      const carT = customVehicleOpts("car").tier;
      const carMul = 1 + carT * 0.17;
      const maxSpd = (playerCar.boost > 0 ? 640 : 450) * carMul;
      if (Math.abs(accel) > 0.05) playerCar.speed += accel * 680 * (1 + carT * 0.2) * dt;
      else playerCar.speed *= Math.exp(-dt * 4.2);
      playerCar.speed = Math.max(-180 * carMul, Math.min(maxSpd, playerCar.speed));
      if (Math.abs(playerCar.speed) > 12) {
        const dirSign = playerCar.speed >= 0 ? 1 : -1;
        playerCar.angle += steer * (3.1 + carT * 0.25) * dirSign * Math.min(1, Math.abs(playerCar.speed) / 140) * dt;
      }
      const prevX = playerCar.x, prevY = playerCar.y;
      playerCar.x += Math.cos(playerCar.angle) * playerCar.speed * dt;
      playerCar.y += Math.sin(playerCar.angle) * playerCar.speed * dt;
      resolveTrafficContacts(playerCar, true);
      const movedCar = Math.hypot(playerCar.x - prevX, playerCar.y - prevY);
      if (movedCar < Math.abs(playerCar.speed * dt) * 0.35) {
        // Gentle rail slide instead of wedging dead on narrow bridges
        playerCar.speed *= 0.72;
        if (Math.abs(steer) < 0.05) playerCar.angle += (playerCar.x > WORLD.w / 2 ? -0.4 : 0.4) * dt;
      }
      player.x = playerCar.x; player.y = playerCar.y; player.facing = playerCar.angle;
      player.vx = Math.cos(playerCar.angle) * playerCar.speed;
      player.vy = Math.sin(playerCar.angle) * playerCar.speed;
      for (const s of scarf) { s.x = playerCar.x; s.y = playerCar.y - 12; }
      if (playerCar.boost > 0) {
        const ca = Math.cos(playerCar.angle), sa = Math.sin(playerCar.angle);
        const px = -sa, py = ca;
        const bx = playerCar.x - ca * 24, by = playerCar.y - sa * 24;
        const last = tireGlows[tireGlows.length - 1];
        if (tireRibbonBreak || !last || Math.hypot(bx - (last.lx + last.rx) * 0.5, by - (last.ly + last.ry) * 0.5) > 8) {
          tireGlows.push({
            lx: bx + px * -10, ly: by + py * -10,
            rx: bx + px * 10, ry: by + py * 10,
            life: 0.42, max: 0.42, sync: !!playerCar.syncBoost, brk: tireRibbonBreak,
          });
          tireRibbonBreak = false;
          if (tireGlows.length > 52) tireGlows.shift();
        }
        carGhostTimer -= dt;
        if (carGhostTimer <= 0 && carGhosts.length < 6) {
          carGhostTimer = 0.048;
          carGhosts.push({ x: playerCar.x, y: playerCar.y, angle: playerCar.angle, life: 0.24, max: 0.24, sync: !!playerCar.syncBoost });
        }
      } else {
        tireRibbonBreak = true;
        carGhostTimer = 0;
      }
      for (const ft of FIELD_TAPES) {
        if (state.tapes[ft.id]) continue;
        if (Math.hypot(player.x - ft.x, player.y - ft.y) < 42) collectFieldTape(ft);
      }
      const curD = currentDistrict(player.x, player.y);
      if (curD.id !== lastDistrictId) {
        lastDistrictId = curD.id;
        $("district-name").textContent = curD.name;
        $("district-dot").style.background = curD.color;
        $("district-dot").style.color = curD.color;
      }
      nearby = findNearby();
      if (nearby) { $("prompt").hidden = false; $("prompt-key").textContent = nearby.key; $("prompt-text").textContent = nearby.text; }
      else { $("prompt").hidden = true; }
    } else if (inMotion && vehicle === "boat") {
      // Silky gliding Harbor Launch sailing physics across the Grand Neon Canal!
      if (playerBoat.boost > 0) playerBoat.boost = Math.max(0, playerBoat.boost - dt);
      const accel = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) + (touchVec.active ? -touchVec.y : 0);
      const steer = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + (touchVec.active ? touchVec.x : 0);
      const boatT = challenge ? 0 : customVehicleOpts("boat").tier;
      const boatMul = 1 + boatT * 0.18;
      const maxSpd = (playerBoat.boost > 0 ? 440 : 300) * boatMul;
      if (Math.abs(accel) > 0.05) playerBoat.speed += accel * 420 * (1 + boatT * 0.2) * dt;
      else playerBoat.speed *= Math.exp(-dt * 2.1);
      playerBoat.speed = Math.max(-130 * boatMul, Math.min(maxSpd, playerBoat.speed));
      playerBoat.angle += steer * (2.5 + boatT * 0.22) * dt;
      playerBoat.x += Math.cos(playerBoat.angle) * playerBoat.speed * dt;
      playerBoat.y += Math.sin(playerBoat.angle) * playerBoat.speed * dt;
      if (W.terrain.resolveBoat(playerBoat)) playerBoat.speed *= 0.45;
      // Solid boat-vs-boat collision with moored canal boats!
      for (const bt of BOATS) {
        const bx = bt.x + (bt.ox || 0), by = bt.y + (bt.oy || 0);
        const dx = playerBoat.x - bx, dy = playerBoat.y - by;
        const d = Math.hypot(dx, dy);
        const minD = 44;
        if (d < minD) {
          const nx = d > 0.01 ? dx / d : 1, ny = d > 0.01 ? dy / d : 0;
          const overlap = minD - d;
          playerBoat.x += nx * overlap;
          playerBoat.y += ny * overlap;
          const impact = Math.max(40, Math.abs(playerBoat.speed));
          bt.vx = (bt.vx || 0) - nx * impact * 0.55;
          bt.vy = (bt.vy || 0) - ny * impact * 0.55;
          playerBoat.speed *= -0.3;
          if (player.bumpCooldown <= 0) {
            player.bumpCooldown = 0.5;
            camShake = 0.45;
            audio.fx("bump");
            wakes.push({ x: (playerBoat.x + bx) / 2, y: (playerBoat.y + by) / 2, r: 10, life: 0.65, max: 0.65 });
            burstSparks((playerBoat.x + bx) / 2, (playerBoat.y + by) / 2, bt.c, 10);
            showToast("WATCH THE MOORED BOATS!", 1.8);
          }
        }
      }
      player.x = playerBoat.x; player.y = playerBoat.y; player.facing = playerBoat.angle;
      player.vx = Math.cos(playerBoat.angle) * playerBoat.speed;
      player.vy = Math.sin(playerBoat.angle) * playerBoat.speed;
      for (const s of scarf) { s.x = playerBoat.x; s.y = playerBoat.y - 12; }
      if (Math.abs(playerBoat.speed) > 22) {
        boatWakeTimer -= dt;
        if (boatWakeTimer <= 0) {
          boatWakeTimer = 0.045;
          const ca = Math.cos(playerBoat.angle), sa = Math.sin(playerBoat.angle);
          const nx = -sa, ny = ca;
          const spd = Math.min(1, Math.abs(playerBoat.speed) / 260);
          const spread = 11 + spd * 4;
          const drift = 22 + spd * 26;
          boatWakePts.push({
            lx: playerBoat.x - ca * 22 - nx * spread, ly: playerBoat.y - sa * 22 - ny * spread,
            rx: playerBoat.x - ca * 22 + nx * spread, ry: playerBoat.y - sa * 22 + ny * spread,
            plx: -nx * drift, ply: -ny * drift, prx: nx * drift, pry: ny * drift,
            life: 0.85, max: 0.85, spd, brk: boatWakeBreak,
          });
          boatWakeBreak = false;
          if (boatWakePts.length > 42) boatWakePts.shift();
        }
        if (Math.abs(playerBoat.speed) > 55 && wakes.length < 36 && Math.random() < 0.28) {
          wakes.push({ x: playerBoat.x - Math.cos(playerBoat.angle) * 28, y: playerBoat.y - Math.sin(playerBoat.angle) * 28, r: 7, life: 0.65, max: 0.65 });
        }
      } else {
        boatWakeBreak = true;
        boatWakeTimer = 0;
        if (wakes.length < 24 && Math.random() < 0.03) {
          wakes.push({ x: playerBoat.x, y: playerBoat.y, r: 18, life: 1.0, max: 1.0 });
        }
      }
      const curD = currentDistrict(player.x, player.y);
      if (curD.id !== lastDistrictId) {
        lastDistrictId = curD.id;
        $("district-name").textContent = curD.name;
        $("district-dot").style.background = curD.color;
        $("district-dot").style.color = curD.color;
      }
      nearby = findNearby();
      if (nearby) { $("prompt").hidden = false; $("prompt-key").textContent = nearby.key; $("prompt-text").textContent = nearby.text; }
      else { $("prompt").hidden = true; }
    } else if (inMotion) {
      if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
      if (player.dashTime > 0) {
        player.dashTime = Math.max(0, player.dashTime - dt);
      }

      let ix = 0, iy = 0;
      if (keys.has("w") || keys.has("arrowup")) iy -= 1;
      if (keys.has("s") || keys.has("arrowdown")) iy += 1;
      if (keys.has("a") || keys.has("arrowleft")) ix -= 1;
      if (keys.has("d") || keys.has("arrowright")) ix += 1;
      if (touchVec.active) { ix += touchVec.x; iy += touchVec.y; }

      const mag = Math.hypot(ix, iy);
      const jetBoost = player.flying && player.thrust && keys.has("shift");
      const speed = player.dashTime > 0 ? (player.syncDash ? 540 : 470) : player.flying ? (jetBoost ? 565 : 445) : 290;
      if (mag > 0.05) {
        const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
        player.vx = nx * speed; player.vy = ny * speed;
        player.facing = Math.atan2(ny, nx);
        player.walkPhase += dt * (player.dashTime > 0 ? 18 : 11);
        player.stepTimer -= dt;
        if (player.stepTimer <= 0 && player.dashTime <= 0) {
          player.stepTimer = 0.25; audio.fx("step");
          if (stepDust.length < 16) stepDust.push({ x: player.x, y: player.y + 2, vx: -nx * 18 + (Math.random() - 0.5) * 18, vy: -ny * 18, life: 0.34, max: 0.34 });
        }
      } else {
        player.vx *= Math.exp(-dt * 14); player.vy *= Math.exp(-dt * 14);
      }

      updateAltitude(dt);
      player.x += (player.vx + player.bumpVx) * dt;
      player.y += (player.vy + player.bumpVy) * dt;
      player.bumpVx *= Math.exp(-dt * 9);
      player.bumpVy *= Math.exp(-dt * 9);
      finishLanding();
      resolveTrafficContacts(player, false);
      const trail = trailKind();
      if (!reduceMotion && trail) motion.sampleTrail(playerTrail, player, trail);

      // Auto-mark subway stations & ferry stops visited when approaching them!
      for (const s of [...SUBWAY_PORTALS, ...FERRY_STOPS]) {
        if (!state.visitedStops[s.id] && Math.hypot(player.x - s.x, player.y - s.y) < 115) {
          state.visitedStops[s.id] = true; saveState();
          showToast(`Discovered stop · ${s.name}`, 2.6);
        }
      }

      for (const ft of FIELD_TAPES) {
        if (state.tapes[ft.id]) continue;
        if (Math.hypot(player.x - ft.x, player.y - ft.y) < 36) collectFieldTape(ft);
      }

      // Silky 10-node wind-fluttering scarf physics ribbon!
      const nowSec = performance.now() / 1000;
      const spdMag = Math.hypot(player.vx, player.vy);
      const perpX = -Math.sin(player.facing), perpY = Math.cos(player.facing);
      scarf[0].x = player.x - Math.cos(player.facing) * 5;
      scarf[0].y = player.y - player.z - 20 - Math.sin(player.facing) * 3;
      for (let i = 1; i < scarf.length; i++) {
        const wave = Math.sin(nowSec * (spdMag > 20 ? 11 : 4.2) - i * 0.72) * (1.2 + i * 0.38);
        const targetX = scarf[i - 1].x - Math.cos(player.facing) * 3.2 + perpX * wave * 0.32;
        const targetY = scarf[i - 1].y - Math.sin(player.facing) * 2.1 + perpY * wave * 0.25 + (spdMag < 20 ? 0.8 : 0);
        const pull = Math.min(1, dt * (spdMag > 20 ? 22 : 12));
        scarf[i].x += (targetX - scarf[i].x) * pull;
        scarf[i].y += (targetY - scarf[i].y) * pull;
        // Clamp max segment length so the scarf stays crisp (~38px) instead of stretching long
        const dx = scarf[i].x - scarf[i - 1].x, dy = scarf[i].y - scarf[i - 1].y, d = Math.hypot(dx, dy);
        if (d > 4.6) { scarf[i].x = scarf[i - 1].x + (dx / d) * 4.6; scarf[i].y = scarf[i - 1].y + (dy / d) * 4.6; }
      }

      const curD = currentDistrict(player.x, player.y);
      if (curD.id !== lastDistrictId) {
        lastDistrictId = curD.id;
        $("district-name").textContent = curD.name;
        $("district-dot").style.background = curD.color;
        $("district-dot").style.color = curD.color;
      }

      nearby = findNearby();
      if (nearby) {
        $("prompt").hidden = false;
        $("prompt-key").textContent = nearby.key;
        $("prompt-text").textContent = nearby.text;
      } else {
        $("prompt").hidden = true;
      }
    } else if (mode === "tune") {
      tuner.update(dt);
    }

    if (challenge && mode === "roam" && !helpOpen) updateChallenge(dt);
    if (mode === "roam" && !player.flying && player.z === 0 && player.vz <= 0 && player.fuel < 1) {
      player.fuel = Math.min(1, player.fuel + dt * 0.78);
    }
    syncGearHud();

    // Anechoic Chamber stealth breakout minigame loop
    if (mode === "chamber" && chamberRun) {
      const input = {
        x: (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + chamberTouch.x,
        y: (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0) + chamberTouch.y,
        dash: keys.has("shift"),
      };
      const res = chamber.update(chamberRun, dt, input);
      chamber.draw(chamberCanvas, chamberRun, performance.now() / 1000);
      $("chamber-alert-fill").style.width = `${Math.round(chamberRun.alert * 100)}%`;
      if (res.gotGear) {
        audio.fx("item");
        $("chamber-status").textContent = annexRun ? "Access card collected. Reach the east door." : "Headphones recovered. Reach the east exit.";
      } else if (res.stageClear) {
        audio.fx("door");
        $("chamber-sub").textContent = annexRun
          ? `North Highlands · Stage ${chamberRun.stage}/${chamberRun.totalStages}`
          : `Dead Air Holding · Stage ${chamberRun.stage}/${chamberRun.totalStages} · Slip out the east airlock`;
        $("chamber-status").textContent = `Airlock cleared! Entering Stage ${chamberRun.stage}/${chamberRun.totalStages} — new layout ahead!`;
      } else if (res.caught) {
        audio.fx("jam");
        $("chamber-status").textContent = "Spotted! Back behind the foam wedges—try knocking [E] to lure them!";
      }
      if (res.escaped) finishChamber();
      return;
    }

    // Dead Air Bureau patrols, spotlight jam ramp & zero-GC AM hum
    if (!state.broadcasted && !helpOpen) {
      const hit = bureau.update(bureauState, dt, player, { activeInterior, mode, inChallenge: !!challenge, warpBusy, muted: audio.muted });
      audio.updateBureauHum(audio.running && !activeInterior && mode === "roam" ? bureauState.hum : 0);
      if (hit) {
        arrestPlayer(hit.caught);
        return;
      }
    } else if (bureauState.hum > 0 || bureauState.jam > 0) {
      bureauState.hum = 0; bureauState.jam = 0; bureauState.spottedName = ""; audio.updateBureauHum(0);
    }
    const jamPct = Math.round(bureauState.jam * 100);
    if (jamPct >= 20 && !jamTipShown && mode === "roam" && !activeInterior) {
      jamTipShown = true;
      showToast("Bureau scanner locked! Duck out of the ring or honk [H] to lure them off.", 3.6);
    }
    if (jamPct !== lastJamPct) {
      lastJamPct = jamPct;
      const jm = $("bureau-jam");
      if (jamPct > 1 && mode === "roam" && !activeInterior) {
        jm.hidden = false;
        const baseLabel = bureauState.spottedName ? `${bureauState.spottedName} · JAM` : "SIGNAL JAM";
        $("bureau-jam-label").textContent = jamPct >= 20 ? `${baseLabel} · [H] LURE` : baseLabel;
        $("bureau-jam-fill").style.width = `${jamPct}%`;
      } else {
        jm.hidden = true;
      }
    }

    if (mode === "prologue" && prologueTarget) {
      cam.x += (prologueTarget.x - cam.x) * Math.min(1, dt * 3.2);
      cam.y += (prologueTarget.y - cam.y) * Math.min(1, dt * 3.2);
    } else if (mode !== "title") {
      const lookX = mode === "roam" ? player.vx * 0.18 : 0;
      const lookY = mode === "roam" ? player.vy * 0.18 : 0;
      const zoom = cameraZoom();
      const halfW = vw / (2*zoom), halfH = vh / (2*zoom);
      const lead = vehicle ? 0 : Math.min(64,halfH*.18);
      const minWX = WORLD.minX || 0, minWY = WORLD.minY || 0;
      const tx = Math.max(minWX + halfW - 35, Math.min(WORLD.w - halfW + 35, player.x + lookX));
      const ty = Math.max(minWY + halfH - 66, Math.min(WORLD.h - halfH + 80, player.y + lookY - lead));
      cam.x += (((WORLD.w - minWX) < halfW * 2 ? (minWX + WORLD.w) * 0.5 : tx) - cam.x) * Math.min(1, dt * 7);
      cam.y += (((WORLD.h - minWY) < halfH * 2 ? (minWY + WORLD.h) * 0.5 : ty) - cam.y) * Math.min(1, dt * 7);
    }

    for (const ref of stemSlotRefs) {
      const val = Math.round(Math.max(0, Math.min(1, audio.stemMeters[ref.stem] * (audio.stemLevels[ref.stem] || 0))) * 100) / 100;
      if (val !== ref.lastScale) { ref.lastScale = val; ref.btn.style.setProperty("--vu", String(val)); }
    }

    // Drive Finale Build & Drop choreography strictly on the Web Audio clock!
    if (finaleShow) {
      const nowA = audio.currentTime;
      if (!finaleShow.dropped) {
        const rem = (finaleShow.dropTime - nowA) / BEAT;
        if (rem <= 4.05 && rem > 0.05) {
          const n = Math.ceil(rem);
          if (n !== finaleShow.lastCountdown) {
            finaleShow.lastCountdown = n;
            if (mode !== "prologue") showToast(`GOING LIVE IN ${n}…`, 0.9);
          }
        }
        if (nowA >= finaleShow.dropTime) {
          finaleShow.dropped = true;
          finalePulse = 1.6;
          if (state.evidenceAired && finaleShow.openSleeveAfter) {
            showDialogue("DJ STATIC", broadcastReport(), "dj");
            showToast("On air · Bureau evidence broadcast", 4.5);
          } else if (mode !== "prologue") {
            showToast("★ ON AIR · 00.00 FM ENCORE LIVE ★", 4.5);
          }
          // Send a second wave from the spire on the audio drop.
          for (const d of reduceMotion ? STEM_DISTRICTS.slice(0, 1) : STEM_DISTRICTS) {
            ripples.push({ x: TOWER.x, y: TOWER.y, r: 40, maxR: 1100, speed: 340 + d.index * 55, color: d.color, alpha: 0.85 });
            if (!reduceMotion) burstSparks(TOWER.x, TOWER.y - 120, d.color, 26);
          }
        }
      } else if (nowA >= finaleShow.endTime) {
        const shouldOpen = finaleShow.openSleeveAfter;
        finaleShow = null;
        if (shouldOpen && mode === "roam") openSleeve();
      }
    }

    // Dirty-checked 24-bar song position & section chip
    if (audio.running) {
      const ci = audio.clockInfo();
      const secLabel = state.broadcasted ? `ENCORE · ${ci.section.toUpperCase()}` : ci.section.toUpperCase();
      const chipText = `${BPM} BPM · B${ci.loopBar + 1}/${LOOP_BARS} ${secLabel} · ${capturedCount()}/${STEM_DISTRICTS.length}`;
      if (chipText !== lastClockChipText) {
        lastClockChipText = chipText;
        $("clock-chip").textContent = chipText;
      }
    }

    updateSpatialAudio();
  }

  const occlAlphas = new WeakMap();
  const gantryKey = {};
  let renderDt = 1 / 60;
  function stepOcclAlpha(key, occluded, minAlpha = 0.42) {
    const target = occluded ? minAlpha : 1;
    const prev = occlAlphas.has(key) ? occlAlphas.get(key) : 1;
    const next = Math.abs(target - prev) < 0.008 ? target : prev + (target - prev) * Math.min(1, 1 - Math.exp(-13 * renderDt));
    occlAlphas.set(key, next);
    return next;
  }
  function getFocusPoint() {
    if (vehicle === "car") return { x: playerCar.x, y: playerCar.y, z: 0 };
    if (vehicle === "boat") return { x: playerBoat.x, y: playerBoat.y, z: 0 };
    return { x: player.x, y: player.y, z: player.z || 0 };
  }
  function isBehindBox(fx, fy, x1, y1, x2, y2, sortY) {
    return fy < sortY && fx > x1 && fx < x2 && fy > y1 && fy < y2;
  }

  function render() {
    const pulseScale = musicPulseScale();
    const beatActive = pulseScale > 0;
    const kick = audio.stemMeters.kick * pulseScale;
    const now = performance.now() / 1000;
    const beatPhase = audio.clockInfo().beatPhase;

    ctx.fillStyle = "#0e0b1d";
    ctx.fillRect(0, 0, vw, vh);

    // Cozy standalone interior room renderer when inside an enterable building!
    if (activeInterior) {
      renderInterior(activeInterior, now, kick, beatPhase);
      return;
    }

    const shakeX = camShake > 0 ? Math.sin(now * 62) * camShake * 6 : 0;
    const shakeY = camShake > 0 ? Math.cos(now * 54) * camShake * 5 : 0;
    const baseZoom = cameraZoom();
    const zoom = (reduceMotion || state.eco ? 1 : 1 + kick * (state.broadcasted ? 0.015 : 0.005)) * baseZoom;
    const halfW = (vw / 2) / zoom + MARGIN_X, halfH = (vh / 2) / zoom + MARGIN_Y;
    const minX = cam.x - halfW, maxX = cam.x + halfW;
    const minY = cam.y - halfH, maxY = cam.y + halfH;

    ctx.save();
    ctx.translate(vw / 2 + shakeX, vh / 2 + shakeY);
    ctx.scale(zoom, zoom);
    ctx.translate(-cam.x, -cam.y);
    const challengeBounds = challenge ? { minX, maxX, minY, maxY } : null;

    // BAND 1: LRU chunk-cached ground tiles (supports negative minX/minY!)
    const cx0 = Math.max(Math.floor((WORLD.minX || 0) / CHUNK), Math.floor(minX / CHUNK));
    const cx1 = Math.min(Math.floor((WORLD.w - 1) / CHUNK), Math.floor(maxX / CHUNK));
    const cy0 = Math.max(Math.floor((WORLD.minY || 0) / CHUNK), Math.floor(minY / CHUNK));
    const cy1 = Math.min(Math.floor((WORLD.h - 1) / CHUNK), Math.floor(maxY / CHUNK));
    let bakesLeft = 2;
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = cx + "," + cy;
        let tile = gfx.peekGroundChunk(key);
        if (!tile && bakesLeft > 0) { tile = gfx.getGroundChunk(cx, cy); bakesLeft--; }
        if (tile) ctx.drawImage(tile, cx * CHUNK, cy * CHUNK, CHUNK + 1, CHUNK + 1);
      }
    }

    // The existing landmark flag switches on the quay. Only the local
    // beacons animate. Water reflections stay behind boats.
    const gx = WEST_PIER.x + 33, gy = WEST_PIER.y + 79;
    const pierVisible = gx + 240 > minX && gx - 400 < maxX &&
      gy + 340 > minY && gy - 240 < maxY;
    if (pierVisible) {
      ctx.save();
      ctx.translate(gx, gy);
      const live = state.landmarks.gantry;
      const light = live ? "#7af6dc" : "#ffae5b";
      ctx.fillStyle = "#16132c";
      ctx.fillRect(8, -5, 137, 20);
      ctx.font = "bold 11px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = light;
      ctx.fillText(live ? "07  /  ON AIR" : "07  /  STANDBY", 77, 9);
      for (const side of [-23, 176]) {
        for (let i = 0; i < 5; i++) {
          const y = 20 + i * 35;
          ctx.fillStyle = "#171428"; ctx.fillRect(side - 6, y - 4, 13, 18);
          ctx.fillStyle = "#594351"; ctx.fillRect(side - 4, y - 7, 9, 12);
          ctx.fillStyle = light; ctx.fillRect(side - 4, y - 9, 9, 4);
          ctx.globalAlpha = live && beatActive && !reduceMotion ? 0.52 + 0.35 * pulseScale * Math.cos(i - beatPhase * 6.283) : 0.45;
          ctx.drawImage(gfx.getGlow(light),side - 31,y - 38,62,62);
          ctx.globalAlpha = 1;
        }
      }
      if (!state.eco) {
        for (const [x,y,col] of [[-268,35,"#65c8e4"],[-21,185,light],[174,185,light]]) {
          ctx.fillStyle = col;
          for (let j=0; j<17; j++) {
            ctx.globalAlpha = (1-j/17)*0.38;
            const phase = j*8.7 + (reduceMotion ? 0 : now*1.8);
            const w = (x < -100 ? 76 : 26) * (0.65+Math.cos(phase)*0.32);
            ctx.fillRect(x - w/2 + 10*Math.sin(phase), y+j*8, w, 3);
          }
        }
      }
      ctx.restore();
    }

    // BAND 0: Animated Grand Canal reflections, moored boats, wakes, and player's Harbor Launch
    // Draw boats first so that they pass under bridge decks.
    if (maxY > CANAL_Y - 12) {
      renderCanalWater(now, kick, minX, maxX, minY, maxY);
      drawWestCargoShips(minX, maxX, minY, maxY);
      if (challenge?.kind === "harbor" || challenge?.kind === "boat-race") {
        challenges.drawBuoys(ctx, challenge, challengeBounds);
      }
      if (challenge?.kind === "boat-race") challenges.drawRival(ctx, challenge, challengeBounds, now);
      if (challenge?.kind === "harbor") challenges.drawTransmitterPatrol(ctx, challenge, challengeBounds, now);
      for (const wk of wakes) {
        ctx.globalAlpha = (wk.life / wk.max) * 0.35;
        ctx.strokeStyle = "#b8f4ff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(wk.x, wk.y, wk.r, 0, Math.PI * 2); ctx.stroke();
      }
      // World-space diverging Kelvin V-wake foam ribbons trailing behind the moving launch!
      if (boatWakePts.length > 1) {
        ctx.save();
        ctx.lineCap = "butt"; ctx.lineJoin = "round";
        for (let i = 1; i < boatWakePts.length; i++) {
          const a = boatWakePts[i - 1], b = boatWakePts[i];
          if (b.brk) continue;
          const t = Math.max(0, b.life / b.max);
          const outerW = 2 + (1 - t) * 5.5 + b.spd * 2;
          ctx.strokeStyle = `rgba(128, 224, 240, ${(t * 0.32).toFixed(3)})`;
          ctx.lineWidth = outerW;
          ctx.beginPath(); ctx.moveTo(a.lx, a.ly); ctx.lineTo(b.lx, b.ly); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(a.rx, a.ry); ctx.lineTo(b.rx, b.ry); ctx.stroke();
          ctx.strokeStyle = `rgba(232, 252, 255, ${(t * 0.56).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.1, outerW * 0.38);
          ctx.beginPath(); ctx.moveTo(a.lx, a.ly); ctx.lineTo(b.lx, b.ly); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(a.rx, a.ry); ctx.lineTo(b.rx, b.ry); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (playerBoat.x + 80 > minX && playerBoat.x - 80 < maxX && playerBoat.y + 80 > minY && playerBoat.y - 80 < maxY) {
        const bob = Math.sin(now * 2.2) * 2.2;
        const bOpts = customVehicleOpts("boat");
        ctx.save(); ctx.translate(playerBoat.x, playerBoat.y + bob); ctx.rotate(playerBoat.angle);
        if (bOpts.tier >= 3 || bOpts.design === "royal" || playerBoat.boost > 0) {
          ctx.fillStyle = playerBoat.boost > 0 ? "rgba(212,238,145,0.28)" : "rgba(121,242,230,0.2)";
          ctx.beginPath(); ctx.ellipse(-18, 0, 26 + Math.sin(now * 8) * 3, 16, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Soft curved bow spray whiskers slicing water at speed
        if (Math.abs(playerBoat.speed) > 35 && !reduceMotion) {
          const sp = Math.min(1, Math.abs(playerBoat.speed) / 260);
          ctx.strokeStyle = `rgba(226, 250, 255, ${(0.52 * sp).toFixed(3)})`;
          ctx.lineWidth = 2.4; ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(28, -2); ctx.quadraticCurveTo(8, -14 - sp * 4, -18, -19 - sp * 8);
          ctx.moveTo(28, 2); ctx.quadraticCurveTo(8, 14 + sp * 4, -18, 19 + sp * 8);
          ctx.stroke();
          // Crisp stern prop-wash froth
          ctx.fillStyle = `rgba(224, 248, 255, ${(0.34 * sp).toFixed(3)})`;
          ctx.beginPath(); ctx.ellipse(-34 - ((now * 28) % 6), 0, 9 + sp * 8, 4.5 + sp * 2, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.drawImage(CityArt.customVehicle("boat", bOpts), -42, -26, 84, 52);
        // Crisp bow nav lamps (red port / emerald starboard) + warm stern lantern
        ctx.fillStyle = "#ff5c6c"; ctx.beginPath(); ctx.arc(14, -13, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#5cf2a4"; ctx.beginPath(); ctx.arc(14, 13, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffe29a"; ctx.beginPath(); ctx.arc(-28, 0, 2.4, 0, Math.PI * 2); ctx.fill();
        if (vehicle === "boat") {
          ctx.fillStyle = "#f9f0db"; ctx.beginPath(); ctx.arc(-5, 0, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ff85bc"; ctx.fillRect(-7, -5, 3, 2.5); ctx.fillRect(-7, 2.5, 3, 2.5);
        }
        ctx.restore();
        if (vehicle !== "boat" && !isUnderBridge(playerBoat.x, playerBoat.y) && Math.hypot(player.x - playerBoat.x, player.y - playerBoat.y) < 160) {
          ctx.font = "700 9px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.fillStyle = "#79d8f0"; ctx.textAlign = "center";
          ctx.fillText("LAUNCH", playerBoat.x, playerBoat.y - 22);
        }
      }
      // Bridges render OVER water & boats so you genuinely sail underneath!
      drawBridges(minX, maxX, maxY);
    }

    // Underground subway train peeking through NW grates
    const tr0 = TRAIN_TRACKS[0], gW = tr0.x1 - tr0.x0 - 40;
    if (train.active && maxX > tr0.x0 && minX < tr0.x0 + gW && maxY > tr0.y - 35 && minY < tr0.y + 35) {
      ctx.save(); ctx.beginPath(); ctx.rect(tr0.x0, tr0.y - 24, gW, 48); ctx.clip();
      for (let car = 0; car < 5; car++) {
        const tx = train.x - car * 78;
        ctx.fillStyle = "#d4ee91"; ctx.globalAlpha = 0.25 + kick * 0.14; ctx.fillRect(tx, tr0.y - 18, 64, 34);
        ctx.fillStyle = "#fff4cf"; ctx.globalAlpha = 0.54;
        ctx.fillRect(tx + 8, tr0.y - 12, 16, 22); ctx.fillRect(tx + 36, tr0.y - 12, 16, 22);
      }
      ctx.restore();
    }

    // Each sector belongs to one relay; pulse the recommended next uncaptured spoke as a golden-path leading line!
    if (Math.abs(cam.x-TOWER.x)<halfW+150 && Math.abs(cam.y-TOWER.y)<halfH+150) {
      const nextRec = capturedCount() < STEM_DISTRICTS.length ? STEM_DISTRICTS.find((s) => !state.captured[s.stem]) : null;
      for (const d of STEM_DISTRICTS) {
        const a = Math.atan2(d.booth.y - TOWER.y, d.booth.x - TOWER.x);
        const lit = state.captured[d.stem];
        const isRec = nextRec && nextRec.stem === d.stem;
        ctx.save(); ctx.translate(TOWER.x,TOWER.y); ctx.rotate(a);
        const push = isRec && !reduceMotion ? Math.sin(now * 4.5) * 6 : 0;
        ctx.fillStyle = lit ? d.color : isRec ? d.color : "#28203c";
        ctx.strokeStyle = d.color; ctx.lineWidth = isRec ? 3 : 2;
        if (isRec && !lit) ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now * 4.5);
        ctx.beginPath(); ctx.moveTo(122 + push,0); ctx.lineTo(134 + push,-6); ctx.lineTo(146 + push,0); ctx.lineTo(134 + push,6);
        ctx.closePath(); ctx.fill();ctx.stroke();
        ctx.restore();
      }
    }

    // Precomputed valid Mirror Lake shimmer points (0 polygon ray-casts per frame!)
    if (!reduceMotion && W.terrain.lakeWater && maxX > W.terrain.lakeWater.minX && minX < W.terrain.lakeWater.maxX &&
        maxY > W.terrain.lakeWater.minY && minY < W.terrain.lakeWater.maxY) {
      ctx.save();
      ctx.fillStyle = "rgba(210, 248, 252, 0.32)";
      for (let i = 0; i < lakeRipplePoints.length; i++) {
        const [lx, ly] = lakeRipplePoints[i];
        if (lx < minX || lx > maxX || ly < minY || ly > maxY) continue;
        const wLen = 10 + Math.sin(now * 2.1 + i * 1.4) * 7;
        ctx.fillRect(lx + Math.sin(now * 0.9 + i) * 6, ly, wLen, 2);
      }
      ctx.restore();
    }
    for (const tarn of (W.terrain.subLakes || [])) {
      if (tarn.x + tarn.rx < minX || tarn.x - tarn.rx > maxX || tarn.y + tarn.ry < minY || tarn.y - tarn.ry > maxY || reduceMotion) continue;
      ctx.save();
      ctx.strokeStyle = `rgba(210, 248, 252, ${0.22 + Math.sin(now * 2 + tarn.x) * 0.1})`;
      ctx.lineWidth = 1.5;
      const rr = ((now * 16 + tarn.x) % (tarn.rx * 0.52)) + 8;
      ctx.beginPath(); ctx.ellipse(tarn.x, tarn.y, rr, rr * (tarn.ry / tarn.rx), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Echo Park fountain ripples
    if (maxX > FOUNTAIN.x - 56 && minX < FOUNTAIN.x + 56 && maxY > FOUNTAIN.y - 56 && minY < FOUNTAIN.y + 56) {
      const r1 = 10 + ((now * 24) % (FOUNTAIN.r - 12));
      const r2 = 10 + (((now * 24) + 16) % (FOUNTAIN.r - 12));
      ctx.strokeStyle = "#79d8f0"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(FOUNTAIN.x, FOUNTAIN.y, r1, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(FOUNTAIN.x, FOUNTAIN.y, r2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#c9f6ff"; ctx.beginPath(); ctx.arc(FOUNTAIN.x, FOUNTAIN.y, 6 + kick * 3, 0, Math.PI * 2); ctx.fill();
    }

    // Highland Koi Pond with swimming coral/gold koi & lily pads!
    if (KOI_POND && maxX > KOI_POND.x - 140 && minX < KOI_POND.x + 140 && maxY > KOI_POND.y - 90 && minY < KOI_POND.y + 90) {
      ctx.save(); ctx.translate(KOI_POND.x, KOI_POND.y);
      ctx.fillStyle = "#3a4a4e"; ctx.beginPath(); ctx.ellipse(0, 0, KOI_POND.rx + 8, KOI_POND.ry + 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#103242"; ctx.beginPath(); ctx.ellipse(0, 0, KOI_POND.rx, KOI_POND.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#80f0d8"; ctx.lineWidth = 1.5; ctx.stroke();
      // Lily pads
      for (const [lx, ly, lr] of [[-52, -18, 12], [44, 16, 10], [-20, 26, 9]]) {
        ctx.fillStyle = "#2b6e56"; ctx.beginPath(); ctx.arc(lx, ly, lr, 0.3, Math.PI * 2 - 0.2); ctx.lineTo(lx, ly); ctx.fill();
        if (lr >= 12) { ctx.fillStyle = "#f7a8c4"; ctx.beginPath(); ctx.arc(lx + 2, ly - 1, 3, 0, Math.PI * 2); ctx.fill(); }
      }
      // Animated swimming koi fish
      for (let i = 0; i < 3; i++) {
        const a = now * (0.65 + i * 0.12) + i * 2.1;
        const kx = Math.cos(a) * (34 + i * 16), ky = Math.sin(a * 1.1) * (18 + i * 8);
        ctx.fillStyle = i === 1 ? "#ffe5a3" : "#ff8d7a";
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(a + Math.PI / 2);
        ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Skyline Equalizer Dancefloor: shut down under Bureau tape pre-finale, live 120 BPM LED floor post-finale!
    if (DANCEFLOOR && maxX > DANCEFLOOR.x && minX < DANCEFLOOR.x + DANCEFLOOR.w && maxY > DANCEFLOOR.y && minY < DANCEFLOOR.y + DANCEFLOOR.h) {
      const dfCols = 9, dfRows = 5, tw = DANCEFLOOR.w / dfCols, th = DANCEFLOOR.h / dfRows;
      const palette = ["#ff85bc", "#91e9ed", "#d4ee91", "#ffd166", "#91adff"];
      const openFloor = !!state.broadcasted;
      const beatIdx = openFloor && beatActive && !reduceMotion ? Math.floor(audio.clockInfo().beat * 2) : 0;
      ctx.fillStyle = "#110d20"; ctx.fillRect(DANCEFLOOR.x - 4, DANCEFLOOR.y - 4, DANCEFLOOR.w + 8, DANCEFLOOR.h + 8);
      for (let r = 0; r < dfRows; r++) {
        for (let c = 0; c < dfCols; c++) {
          const lit = openFloor && (((r + c + beatIdx) % 3 === 0) || (kick > 0.45 && (r * dfCols + c) % 4 === 0));
          ctx.fillStyle = lit ? palette[(c + r + beatIdx) % palette.length] : openFloor ? "#1d1834" : "#181524";
          ctx.globalAlpha = lit ? (0.48 + kick * 0.4) : 0.8;
          ctx.fillRect(DANCEFLOOR.x + c * tw + 2, DANCEFLOOR.y + r * th + 2, tw - 4, th - 4);
        }
      }
      ctx.globalAlpha = 1;
      if (!openFloor) {
        // Bureau caution X-tape & CLOSED sign
        ctx.save();
        ctx.strokeStyle = "#ffbd59"; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(DANCEFLOOR.x + 8, DANCEFLOOR.y + 8); ctx.lineTo(DANCEFLOOR.x + DANCEFLOOR.w - 8, DANCEFLOOR.y + DANCEFLOOR.h - 8);
        ctx.moveTo(DANCEFLOOR.x + DANCEFLOOR.w - 8, DANCEFLOOR.y + 8); ctx.lineTo(DANCEFLOOR.x + 8, DANCEFLOOR.y + DANCEFLOOR.h - 8);
        ctx.stroke();
        ctx.strokeStyle = "#191322"; ctx.lineWidth = 3; ctx.setLineDash([12, 12]); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#1a1324"; ctx.fillRect(DANCEFLOOR.x + 48, DANCEFLOOR.y + 66, DANCEFLOOR.w - 96, 36);
        ctx.strokeStyle = "#ffbd59"; ctx.lineWidth = 2; ctx.strokeRect(DANCEFLOOR.x + 48, DANCEFLOOR.y + 66, DANCEFLOOR.w - 96, 36);
        ctx.fillStyle = "#ffbd59"; ctx.font = "700 11px 'Fredoka', ui-rounded, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("SHUT DOWN · BUREAU ORDER", DANCEFLOOR.x + DANCEFLOOR.w / 2, DANCEFLOOR.y + 88);
        ctx.restore();
      }
      ctx.strokeStyle = openFloor ? "#ff85bc" : "#ffbd59"; ctx.lineWidth = 2.5;
      ctx.strokeRect(DANCEFLOOR.x - 4, DANCEFLOOR.y - 4, DANCEFLOOR.w + 8, DANCEFLOOR.h + 8);
    }

    for (const stop of FERRY_STOPS) {
      if (stop.x + 70 < minX || stop.x - 70 > maxX || stop.y < minY || stop.y - 78 > maxY) continue;
      ctx.save(); ctx.translate(stop.x, stop.y);
      ctx.fillStyle = "rgba(8, 10, 22, 0.42)"; ctx.fillRect(-34, -8, 68, 12);
      // Timber support pilings & dock bollards
      ctx.fillStyle = "#5c3d38";
      ctx.fillRect(-26, -24, 6, 26); ctx.fillRect(20, -24, 6, 26);
      ctx.fillStyle = "#3c3556";
      ctx.fillRect(-32, -10, 6, 12); ctx.fillRect(26, -10, 6, 12);
      ctx.fillStyle = "#f0d19a"; ctx.fillRect(-32, -10, 6, 2); ctx.fillRect(26, -10, 6, 2);
      // Kiosk cabin + pitched shingle canopy
      ctx.fillStyle = "#261f38"; ctx.fillRect(-24, -44, 48, 26);
      ctx.strokeStyle = "#0e0b1d"; ctx.lineWidth = 1.5; ctx.strokeRect(-24, -44, 48, 26);
      ctx.fillStyle = stop.color; ctx.fillRect(-24, -44, 48, 3);
      ctx.fillStyle = "#3e304c";
      ctx.beginPath(); ctx.moveTo(-34, -44); ctx.lineTo(0, -60); ctx.lineTo(34, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.fillRect(-30, -45, 60, 2);
      // Glowing hanging amber pier lantern + red/cream lifebuoy ring
      ctx.fillStyle = "#ffe6a6"; ctx.beginPath(); ctx.arc(0, -18, 3.5, 0, Math.PI * 2); ctx.fill();
      if (!state.eco) ctx.drawImage(gfx.getGlow("#ffd166"), -18, -36, 36, 36);
      ctx.strokeStyle = "#d95b52"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(-16, -26, 4.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#fff4dc";
      ctx.font = "700 9.5px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FERRY", 4, -27);
      ctx.restore();
    }

    // Soft organic wet-asphalt reflection pools (no crisp floating oval border!)
    for (const pd of PUDDLES) {
      if (pd.x + pd.rx * 1.4 < minX || pd.x - pd.rx * 1.4 > maxX || pd.y + pd.ry * 1.4 < minY || pd.y - pd.ry * 1.4 > maxY) continue;
      ctx.save(); ctx.translate(pd.x, pd.y);
      ctx.fillStyle = "rgba(8, 10, 22, 0.24)";
      ctx.beginPath();
      ctx.ellipse(-pd.rx * 0.28, -2, pd.rx * 0.68, pd.ry * 0.72, -0.14, 0, Math.PI * 2);
      ctx.ellipse(pd.rx * 0.24, 3, pd.rx * 0.56, pd.ry * 0.62, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gfx.rgba(pd.c, 0.08 + kick * 0.055);
      ctx.beginPath();
      ctx.ellipse(-pd.rx * 0.18, 0, pd.rx * 0.45, pd.ry * 0.46, -0.1, 0, Math.PI * 2);
      ctx.ellipse(pd.rx * 0.2, 2, pd.rx * 0.32, pd.ry * 0.34, 0.12, 0, Math.PI * 2);
      ctx.fill();
      // Subtle expanding rain-drip ring inside wet sheen
      const rr = ((now * 16 + pd.x * 0.13) % 14) + 2;
      ctx.strokeStyle = gfx.rgba(pd.c, Math.max(0, 0.18 * (1 - rr / 16))); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(pd.rx * 0.1, 1, rr, rr * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    for (const rp of ripples) {
      if (rp.x + rp.r < minX || rp.x - rp.r > maxX || rp.y + rp.r < minY || rp.y - rp.r > maxY) continue;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = gfx.rgba(rp.color, rp.alpha * (1 - rp.r / rp.maxR)); ctx.lineWidth = 1.8; ctx.stroke();
    }

    // Charming HD-2D Metro / Subway station entrances (arched neon canopy, M emblem, descending tiled steps, iron rails & globe lamps!)
    for (const p of SUBWAY_PORTALS) {
      if (p.x + 64 < minX || p.x - 64 > maxX || p.y + 64 < minY || p.y - 68 > maxY) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      // Contact shadow + concrete apron surround
      ctx.fillStyle = "rgba(8,6,18,0.52)"; ctx.fillRect(-30, -24, 62, 54);
      ctx.fillStyle = "#3f3b54"; ctx.fillRect(-28, -22, 56, 48);
      ctx.fillStyle = "#5a5572"; ctx.fillRect(-28, -22, 56, 3);
      // Dark stairwell recess + descending concrete step treads!
      ctx.fillStyle = "#090b14"; ctx.fillRect(-20, -14, 40, 36);
      for (let s = 0; s < 5; s++) {
        const sy = -12 + s * 6;
        ctx.fillStyle = s === 0 ? "#383e56" : s === 1 ? "#2b3044" : s === 2 ? "#1e2234" : "#131624";
        ctx.fillRect(-18, sy, 36, 4);
      }
      // Subtle glow radiating upward out of the underground platform
      ctx.fillStyle = gfx.rgba(p.color, 0.16 + kick * 0.08);
      ctx.fillRect(-16, -12, 32, 16);
      // Flanking wrought-iron stair railings
      ctx.fillStyle = "#8a92a8";
      ctx.fillRect(-22, -16, 4, 38); ctx.fillRect(18, -16, 4, 38);
      ctx.fillStyle = "#d8dce8";
      ctx.fillRect(-22, -16, 4, 2); ctx.fillRect(18, -16, 4, 2);
      // Tall arched canopy signboard above the stairwell entrance!
      ctx.fillStyle = "#161326"; ctx.fillRect(-26, -42, 52, 24);
      ctx.fillStyle = "#26213d"; ctx.fillRect(-24, -40, 48, 20);
      ctx.fillStyle = p.color; ctx.fillRect(-26, -43, 52, 3);
      // Support posts & twin warm globe entrance lamps
      ctx.fillStyle = "#1c182c"; ctx.fillRect(-25, -20, 4, 18); ctx.fillRect(21, -20, 4, 18);
      ctx.fillStyle = "#ffe6a6"; ctx.beginPath(); ctx.arc(-23, -18, 3.5, 0, Math.PI * 2); ctx.arc(23, -18, 3.5, 0, Math.PI * 2); ctx.fill();
      // Rounded M emblem disc + crisp METRO marquee
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(-13, -30, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#141022";
      ctx.font = "700 9px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
      ctx.textAlign = "center"; ctx.fillText("M", -13, -27);
      ctx.fillStyle = "#fff5de";
      ctx.font = "700 7.5px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
      ctx.fillText("METRO", 9, -27.5);
      ctx.restore();
    }

    for (const d of STEM_DISTRICTS) {
      const inPrologue = cutsceneKind === "prologue";
      const cap = inPrologue ? !prologueCutStems.has(d.stem) : !!state.captured[d.stem];
      const powered = inPrologue ? !prologueCutStems.has(d.stem) : isRelayPowered(d.stem);
      const cutFlash = inPrologue ? (prologueCutFlash[d.stem] || 0) : 0;
      if (cap) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(d.booth.x, d.booth.y); ctx.lineTo(TOWER.x, TOWER.y);
        ctx.strokeStyle = gfx.rgba(d.color, inPrologue ? 0.36 : 0.22 + audio.stemMeters[d.stem] * pulseScale * 0.22); ctx.lineWidth = 2;
        ctx.setLineDash([8, 14]); ctx.lineDashOffset = (beatActive || inPrologue) && !reduceMotion ? -now * (inPrologue ? 42 : 30 * pulseScale) : 0; ctx.stroke(); ctx.restore();
      }
      if (d.booth.x + 120 < minX || d.booth.x - 120 > maxX || d.booth.y + 120 < minY || d.booth.y - 120 > maxY) continue;
      const lvl = powered ? audio.stemMeters[d.stem] * pulseScale : 0;
      const pulseR = d.booth.r + (powered && beatActive && !reduceMotion ? Math.sin(now * 3 + d.index) * 3.5 * pulseScale + lvl * 9 : 0);
      ctx.beginPath(); ctx.arc(d.booth.x, d.booth.y, pulseR, 0, Math.PI * 2);
      ctx.fillStyle = powered ? gfx.rgba(d.color, cap ? 0.16 : 0.1 + lvl * 0.12) : "rgba(40,36,56,0.22)";
      ctx.fill();
      ctx.strokeStyle = powered ? d.color : cutFlash > 0 ? "#ff765c" : "rgba(180,170,200,0.42)"; ctx.lineWidth = cap || cutFlash > 0 ? 2.5 : 1.8;
      if (!cap) ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
      ctx.drawImage(CityArt.receiver(powered ? d.color : "#6e6e7a"), d.booth.x-35, d.booth.y-59, 70,61);
      if (cutFlash > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, cutFlash * 1.1);
        ctx.strokeStyle = "#ff765c";
        ctx.lineWidth = 5.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(d.booth.x - 30, d.booth.y - 54); ctx.lineTo(d.booth.x + 30, d.booth.y + 2);
        ctx.moveTo(d.booth.x + 30, d.booth.y - 54); ctx.lineTo(d.booth.x - 30, d.booth.y + 2);
        ctx.stroke();
        ctx.font = "800 13px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff4d8";
        ctx.strokeStyle = "#3a1219";
        ctx.lineWidth = 4;
        const fy = d.booth.y - d.booth.r - 30 - (1 - cutFlash) * 20;
        ctx.strokeText("CUT OFF!", d.booth.x, fy);
        ctx.fillText("CUT OFF!", d.booth.x, fy);
        ctx.restore();
      }
      if (!powered && !state.eco && Math.sin(now * 27 + d.index * 5) > 0.35) {
        ctx.fillStyle = "rgba(216,220,230,0.65)";
        ctx.fillRect(d.booth.x - 16 + ((now * 89 + d.index * 13) % 28), d.booth.y - 42, 7, 2);
        ctx.fillRect(d.booth.x - 10 + ((now * 53 + d.index * 19) % 22), d.booth.y - 26, 9, 2);
      }
      ctx.font = "700 11px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = powered ? d.color : cutFlash > 0 ? "#ff765c" : "#ffbd59";
      const relayHeading = `${d.relayLabel} · ${d.label}`;
      const label = inPrologue
        ? (powered ? relayHeading : `${relayHeading} · CUT OFF`)
        : (cap ? `${relayHeading} ✓ ${state.ranks[d.stem] || ""}` : powered ? relayHeading : `${relayHeading} · QUIET HOURS`);
      ctx.fillText(label, d.booth.x, d.booth.y - d.booth.r - 12);
    }

    // Glowing welcome mats on enterable building doorways!
    for (const q of DOORS) {
      if (q.door.x + 60 < minX || q.door.x - 60 > maxX || q.door.y + 60 < minY || q.door.y - 60 > maxY) continue;
      const needed = questTargetsDoor(q.interiorId);
      const pulse = 0.55 + Math.sin(now * 4) * 0.25;
      ctx.fillStyle = gfx.rgba(q.itemColor, needed ? 0.5 + pulse * 0.28 : 0.25);
      ctx.fillRect(q.door.x - 20, q.door.y - 12, 40, 14);
      ctx.strokeStyle = q.itemColor; ctx.lineWidth = needed ? 2.2 : 1.2;
      ctx.strokeRect(q.door.x - 20, q.door.y - 12, 40, 14);
      if (needed) {
        const bob = Math.sin(now * 5) * 4;
        ctx.fillStyle = q.itemColor; ctx.font = "700 12px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
        ctx.textAlign = "center"; ctx.fillText("▼", q.door.x, q.door.y - 18 + bob);
      }
    }
    drawRecoveryFloats({ minX, maxX, minY, maxY }, now);
    if (challenge?.kind === "bus") challenges.drawBusGround(ctx, challenge, challengeBounds);
    if (state.tubeAtFinish && tubeCrate.x + 60 >= minX && tubeCrate.x - 60 <= maxX &&
        tubeCrate.y + 60 >= minY && tubeCrate.y - 60 <= maxY) {
      const { x, y } = tubeCrate;
      const t = reduceMotion ? 1 : Math.min(1, (now - tubeDropAt) / 0.58);
      const crate = CityArt.landmark("tube-crate", tubeRace.quest.itemColor);
      ctx.save();
      ctx.translate(x + 22 * (1 - t), y + 32 * (1 - t) - 27 * Math.sin(t * Math.PI));
      ctx.rotate(Math.sin(t * Math.PI) * (1 - t));
      ctx.drawImage(crate, -34, -58, 68, 68);
      ctx.restore();
      ctx.textAlign = "center"; ctx.font = "bold 12px monospace";
      ctx.fillStyle = "#f8d9e7";
      ctx.fillText("▼", x, y - 40);
    }
    for (const entry of challengeEntries) {
      if (challenge) break;
      const { step } = entry;
      if (step.x + 140 < minX || step.x - 140 > maxX || step.y + 70 < minY || step.y - 110 > maxY ||
          !canStartChallenge(entry)) continue;
      if (step.rivalNpc) {
        const rv = step.rivalNpc;
        const bobR = Math.sin(now * 3.4) * 1.4;
        if (rv.vehicle === "car") {
          ctx.save(); ctx.translate(step.x + 42, step.y + 10);
          ctx.drawImage(CityArt.vehicle("jammer", "#ffbd59"), -34, -20, 68, 40);
          ctx.restore();
        } else if (rv.vehicle === "boat") {
          const by = step.y + 20 + Math.sin(now * 2.2) * 2.5;
          ctx.save(); ctx.translate(step.x + 64, by);
          ctx.drawImage(CityArt.vehicle("sweep", "#ffbd59"), -34, -20, 68, 40);
          ctx.restore();
        } else if (rv.vehicle === "jammer") {
          // Compact Bureau field jammer box beside CLERK VALE (no random record player!)
          ctx.fillStyle = "#191326"; ctx.fillRect(step.x + 18, step.y - 24, 24, 26);
          ctx.strokeStyle = "#ffbd59"; ctx.lineWidth = 2; ctx.strokeRect(step.x + 18, step.y - 24, 24, 26);
          ctx.fillStyle = "#ffbd59"; ctx.fillRect(step.x + 29, step.y - 44, 2, 20);
          ctx.fillStyle = Math.sin(now * 8) > 0 ? "#ff5d8f" : "#ffbd59";
          ctx.beginPath(); ctx.arc(step.x + 30, step.y - 45, 4, 0, Math.PI * 2); ctx.fill();
        }
        drawStandingCharacter(step.x, step.y, {
          name: rv.name, coat: rv.coat, accent: rv.color, hair: "#1a1826", headphones: false,
          bob: bobR, walk: 0, dir: step.x > player.x ? -1 : 1,
        });
        const qb = Math.sin(now * 5) * 3;
        ctx.fillStyle = "#17142a";
        ctx.beginPath(); ctx.arc(step.x, step.y - 59 + qb, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffbd59"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#ffbd59";
        ctx.font = "700 12px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("!", step.x, step.y - 55 + qb);
        ctx.font = "700 10px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
        ctx.strokeStyle = "#1b1528"; ctx.lineWidth = 3;
        ctx.strokeText(rv.name, step.x, step.y + 18);
        ctx.fillStyle = "#ffbd59";
        ctx.fillText(rv.name, step.x, step.y + 18);
      } else if (step.kind === "bus") {
        // Sleek Night Bus signal stop pole
        ctx.fillStyle = "#1e2238"; ctx.fillRect(step.x - 3, step.y - 48, 6, 48);
        ctx.fillStyle = "#17142a"; ctx.fillRect(step.x - 16, step.y - 68, 32, 24);
        ctx.strokeStyle = "#91e9ed"; ctx.lineWidth = 2; ctx.strokeRect(step.x - 16, step.y - 68, 32, 24);
        ctx.fillStyle = "#91e9ed"; ctx.font = "700 9px 'Fredoka', 'Arial Rounded MT Bold', ui-rounded, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("BUS", step.x, step.y - 53);
        ctx.strokeStyle = "#1b1528"; ctx.lineWidth = 3;
        ctx.strokeText(step.label, step.x, step.y + 18);
        ctx.fillStyle = entry.quest.itemColor;
        ctx.fillText(step.label, step.x, step.y + 18);
      } else {
        // Harbor Run mooring buoy beacon (no floating radio box!)
        const bb = Math.sin(now * 2.6) * 2.5;
        ctx.fillStyle = "#1c1830"; ctx.fillRect(step.x - 12, step.y - 6 + bb, 24, 14);
        ctx.fillStyle = entry.quest.itemColor; ctx.fillRect(step.x - 9, step.y - 16 + bb, 18, 12);
        ctx.fillStyle = "#fcf1d7"; ctx.fillRect(step.x - 4, step.y - 28 + bb, 8, 12);
        ctx.fillStyle = "#ffbd59"; ctx.beginPath(); ctx.arc(step.x, step.y - 31 + bb, 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = "700 10px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.textAlign = "center";
        ctx.strokeStyle = "#1b1528"; ctx.lineWidth = 3;
        ctx.strokeText(step.label, step.x, step.y + 22);
        ctx.fillStyle = entry.quest.itemColor;
        ctx.fillText(step.label, step.x, step.y + 22);
      }
    }
    for (const f of bureauFlee) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.6));
      ctx.translate(f.x, f.y); ctx.rotate(f.angle);
      ctx.drawImage(CityArt.vehicle(f.sprite, "#ffbd59"), -34, -20, 68, 40);
      ctx.restore();
    }
    for (const u of finaleUnits) {
      ctx.save();
      ctx.translate(u.x, u.y); ctx.rotate(u.angle); ctx.scale(u.scale, u.scale);
      ctx.drawImage(CityArt.vehicle(u.sprite, "#ffbd59"), -34, -20, 68, 40);
      ctx.restore();
    }
    for (const b of finaleBlasts) {
      const a = Math.max(0, b.life / b.max);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = "#fff4d8";
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = b.color; ctx.lineWidth = 4 * a + 1;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const tw of twinkles) {
      const t = tw.life / tw.max;
      const sz = 18 * Math.sin(t * Math.PI);
      ctx.save();
      ctx.translate(tw.x, tw.y);
      ctx.fillStyle = tw.color;
      ctx.beginPath();
      ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.25, -sz * 0.25); ctx.lineTo(sz, 0);
      ctx.lineTo(sz * 0.25, sz * 0.25); ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.25, sz * 0.25);
      ctx.lineTo(-sz, 0); ctx.lineTo(-sz * 0.25, -sz * 0.25); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Active outdoor quest landmark beacons.
    for (const q of QUESTS) {
      const a = activeStep(q);
      if (!a || a.step.type !== "outdoor") continue;
      const sx = a.step.x, sy = a.step.y;
      if (sx + 70 < minX || sx - 70 > maxX || sy + 70 < minY || sy - 70 > maxY) continue;
      const bob = Math.sin(now * 4.5) * 4;
      const ringR = 20 + Math.sin(now * 3.5) * 5;
      ctx.strokeStyle = q.itemColor; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(sx, sy, ringR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = q.itemColor;
      ctx.beginPath(); ctx.arc(sx, sy + bob, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#0b0816"; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = "700 9px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
      ctx.fillStyle = "#f9f0db"; ctx.textAlign = "center";
      ctx.fillText(a.step.label.toUpperCase(), sx, sy - 20 + bob);
    }

    for (const clue of streetClues) {
      const { x, y } = clue;
      if (x < minX || x > maxX || y < minY || y > maxY) continue;
      const paint = clue.id === "chords-paint";
      ctx.fillStyle = "#17121f";
      ctx.fillRect(x - 10, y - 6, 20, 8);
      ctx.fillStyle = paint ? "#ffbd59" : "#8795b0";
      ctx.fillRect(x - 8, y - 5, 16, 3);
      ctx.fillRect(x - 5, y - 1, 9, 2);
      if (!state.evidence[clue.id]) {
        ctx.font = "700 12px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff85bc";
        ctx.fillText("◆", x, y - 14);
      }
    }

    for (const b of BENCHES) {
      if (b.x + 30 < minX || b.x - 30 > maxX || b.y + 30 < minY || b.y - 30 > maxY) continue;
      ctx.save();ctx.translate(b.x,b.y); if(b.orient!=="h")ctx.rotate(Math.PI/2);
      ctx.fillStyle="#150e23";ctx.fillRect(-22,-12,44,18);
      for(let y=-11;y<4;y+=5) {
        ctx.fillStyle="#965244";ctx.fillRect(-21,y,42,4);
        ctx.fillStyle="#e1a564";ctx.fillRect(-21,y,42,1);
      }
      ctx.fillStyle="#281f36";for(const x of [-17,14])ctx.fillRect(x,-13,3,21);
      ctx.restore();
    }

    // Smooth continuous Neon Cruiser twin boost ribbons & faded sprite dash ghosts
    if (tireGlows.length > 1) {
      ctx.save();
      ctx.lineCap = "butt"; ctx.lineJoin = "round";
      for (let i = 1; i < tireGlows.length; i++) {
        const a = tireGlows[i - 1], b = tireGlows[i];
        if (b.brk) continue;
        const t = Math.max(0, b.life / b.max);
        const rgb = b.sync ? "121, 242, 230" : "255, 189, 89";
        const core = b.sync ? "236, 255, 252" : "255, 246, 198";
        const ow = (b.sync ? 6.4 : 4.8) * t;
        ctx.strokeStyle = `rgba(${rgb}, ${(t * 0.56).toFixed(3)})`;
        ctx.lineWidth = ow;
        ctx.beginPath(); ctx.moveTo(a.lx, a.ly); ctx.lineTo(b.lx, b.ly); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(a.rx, a.ry); ctx.lineTo(b.rx, b.ry); ctx.stroke();
        ctx.strokeStyle = `rgba(${core}, ${(t * 0.72).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, ow * 0.36);
        ctx.beginPath(); ctx.moveTo(a.lx, a.ly); ctx.lineTo(b.lx, b.ly); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(a.rx, a.ry); ctx.lineTo(b.rx, b.ry); ctx.stroke();
      }
      ctx.restore();
    }
    const cOpts = customVehicleOpts("car");
    const carSprite = CityArt.customVehicle("car", cOpts);
    for (const gh of carGhosts) {
      ctx.save();
      ctx.globalAlpha = (gh.life / gh.max) * (gh.sync ? 0.34 : 0.24);
      ctx.translate(gh.x, gh.y); ctx.rotate(gh.angle);
      ctx.drawImage(carSprite, -38, -24, 76, 48);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Draw player's drivable Neon Cruiser car
    if (challenge?.kind === "car-race") {
      challenges.drawBuoys(ctx, challenge, challengeBounds);
      challenges.drawRival(ctx, challenge, challengeBounds, now);
    }
    if (playerCar.x + 80 > minX && playerCar.x - 80 < maxX && playerCar.y + 80 > minY && playerCar.y - 80 < maxY) {
      ctx.save(); ctx.translate(playerCar.x, playerCar.y); ctx.rotate(playerCar.angle);
      if (cOpts.tier >= 3 || cOpts.design === "royal" || playerCar.boost > 0) {
        ctx.fillStyle = playerCar.boost > 0
          ? (playerCar.syncBoost ? "rgba(121,242,230,0.34)" : "rgba(255,165,89,0.3)")
          : cOpts.design === "royal" ? "rgba(255,209,102,0.2)" : "rgba(121,242,230,0.2)";
        ctx.beginPath(); ctx.ellipse(0, 1, 36 + (playerCar.boost > 0 ? 5 : 0), 22, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Animated twin nitro exhaust flame cones during boost!
      if (playerCar.boost > 0) {
        const ratio = Math.min(1, playerCar.boost / (playerCar.boostMax || 0.55));
        const flicker = 0.8 + Math.sin(now * 62) * 0.22;
        const len = (18 + cOpts.tier * 6) * (0.55 + ratio * 0.6) * flicker;
        const spread = cOpts.tier >= 2 ? 10 : 8;
        for (const ey of [-spread, spread]) {
          ctx.fillStyle = playerCar.syncBoost ? "#79f2e6" : "#ff7e3d";
          ctx.beginPath(); ctx.moveTo(-30, ey - 4.5); ctx.lineTo(-30 - len, ey); ctx.lineTo(-30, ey + 4.5); ctx.closePath(); ctx.fill();
          ctx.fillStyle = playerCar.syncBoost ? "#f4fffd" : "#fff4ad";
          ctx.beginPath(); ctx.moveTo(-30, ey - 2); ctx.lineTo(-30 - len * 0.58, ey); ctx.lineTo(-30, ey + 2); ctx.closePath(); ctx.fill();
        }
        // Diegetic rear-bumper boost duration arc
        ctx.strokeStyle = playerCar.syncBoost ? "#79f2e6" : "#ffd166";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(-4, 0, 34, Math.PI - ratio * 0.72, Math.PI + ratio * 0.72); ctx.stroke();
      }
      ctx.drawImage(carSprite, -38, -24, 76, 48);
      ctx.restore();
      if (vehicle !== "car" && Math.hypot(player.x - playerCar.x, player.y - playerCar.y) < 160) {
        ctx.font = "700 9px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.fillStyle = "#ff85bc"; ctx.textAlign = "center";
        ctx.fillText("CRUISER", playerCar.x, playerCar.y - 20);
      }
    }
    if (!state.secretFound && SECRET_CASSETTE.x + 40 > minX && SECRET_CASSETTE.x - 40 < maxX && SECRET_CASSETTE.y + 40 > minY && SECRET_CASSETTE.y - 40 < maxY) {
      drawMiniCassette(SECRET_CASSETTE.x, SECRET_CASSETTE.y + Math.sin(now * 4) * 3.5, "#91e9ed", 1.2);
    }

    for (const c of CARS) {
      if (c.x + 120 < minX || c.x - 120 > maxX || c.y + 40 < minY || c.y - 40 > maxY) continue;
      ctx.save(); ctx.globalAlpha = trafficVisibility(c);
      ctx.translate(c.x, c.y);
      if (c.path) ctx.rotate(c.angle);
      else if (c.dir < 0) ctx.scale(-1, 1);
      const width = c.kind === "van" ? 56 : 46;
      ctx.drawImage(CityArt.vehicle(c.kind,c.color),-width/2,-14,width,28);
      ctx.restore();
      if (c.braking) {
        ctx.font = "700 12px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
        ctx.fillStyle = "#ffd86b"; ctx.textAlign = "center";
        ctx.fillText("!", c.x, c.y - 18);
      }
    }

    // Footstep dust
    for (const df of stepDust) {
      ctx.globalAlpha = (df.life / df.max) * 0.42; ctx.fillStyle = "#f9f0db";
      ctx.fillRect(Math.round(df.x) - 2, Math.round(df.y) - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // Dead Air Bureau ground/water radar ping fields sit beneath HD-2D buildings & tall props!
    const pBounds = { minX, maxX, minY, maxY };
    if (!state.broadcasted) {
      for (const u of bureauState.units) bureau.drawPatrolField(ctx, u, pBounds, now, state.eco);
    }

    // BAND 2: Y-SORTED HD-2D DEPTH PASS
    const focusPt = getFocusPoint();
    const focusVisY = focusPt.y - focusPt.z;
    let occluded = false;
    renderables.length = 0;
    if (challenge?.kind === "bus") {
      const bus = challenge.bus;
      if (bus.x + 65 >= minX && bus.x - 65 <= maxX && bus.y + 65 >= minY && bus.y - 65 <= maxY) {
        renderables.push({ type: "bus", y: bus.y, obj: bus });
      }
    }
    for (const site of LANDMARKS) {
      if (site.x + 88 < minX || site.x - 88 > maxX || site.y + 28 < minY || site.y - 150 > maxY) continue;
      if (site.icon) renderables.push({ type: "landmark", y: site.y - 15, obj: site });
    }
    if (pierVisible) renderables.push({ type: "gantry", y: gy });
    for (const b of BUILDINGS) {
      if (b.x + b.w + 54 < minX || b.x - 54 > maxX || b.y + b.h + b.hgt + 54 < minY || b.y - b.hgt - 96 > maxY) continue;
      renderables.push({ type: "bldg", y: b.y + b.h, obj: b });
    }
    if (TOWER.x + 240 > minX && TOWER.x - 240 < maxX && TOWER.y + 110 > minY && TOWER.y - 660 < maxY) {
      renderables.push({ type: "tower", y: TOWER.y + 18, obj: TOWER });
    }
    const showInspector = cutsceneKind === "finale"
      ? !finaleBoomed
      : mode === "roam" && !state.broadcasted && !state.muteDefeated && capturedCount() === STEM_DISTRICTS.length;
    if (showInspector && inspectorAtSpire.x + 26 > minX && inspectorAtSpire.x - 26 < maxX &&
        inspectorAtSpire.y + 12 > minY && inspectorAtSpire.y - 74 < maxY) {
      renderables.push({ type: "inspector", y: inspectorAtSpire.y, obj: inspectorAtSpire });
    }
    if (LIGHTHOUSE.x + 90 > minX && LIGHTHOUSE.x - 90 < maxX && LIGHTHOUSE.y + 80 > minY && LIGHTHOUSE.y - 160 < maxY) {
      renderables.push({ type: "lighthouse", y: LIGHTHOUSE.y + 10, obj: LIGHTHOUSE });
    }
    for (const sh of SHRINE_ARCHES) {
      if (sh.x + 80 < minX || sh.x - 80 > maxX || sh.y + 60 < minY || sh.y - 80 > maxY) continue;
      renderables.push({ type: "torii", y: sh.y, obj: sh });
    }
    if (OBSERVATORY_SCOPE.x + 80 > minX && OBSERVATORY_SCOPE.x - 80 < maxX && OBSERVATORY_SCOPE.y + 80 > minY && OBSERVATORY_SCOPE.y - 100 < maxY) {
      renderables.push({ type: "dome", y: OBSERVATORY_SCOPE.y + 10, obj: OBSERVATORY_SCOPE });
    }
    if (PARK_COURT.x + PARK_COURT.w + 40 > minX && PARK_COURT.x - 40 < maxX && PARK_COURT.y + PARK_COURT.h + 40 > minY && PARK_COURT.y - 80 < maxY) {
      renderables.push({ type: "hoop", y: PARK_COURT.y + 12, obj: PARK_COURT });
      renderables.push({ type: "bball", y: PARK_COURT.y + 108, obj: PARK_COURT });
    }
    for (const v of VENDING) {
      if (v.x + 26 < minX || v.x - 26 > maxX || v.y + 26 < minY || v.y - 26 > maxY) continue;
      renderables.push({ type: "vending", y: v.y, obj: v });
    }
    for (const pr of PROPS) {
      const margin = pr.kind === "market-stall" ? 84 : 24;
      if (pr.x + margin < minX || pr.x - margin > maxX || pr.y + margin < minY || pr.y - margin > maxY) continue;
      renderables.push({ type: "prop", y: pr.y, obj: pr });
    }
    for (const l of LAMPS) {
      if (l.x + 28 < minX || l.x - 28 > maxX || l.y + 28 < minY || l.y - 36 > maxY) continue;
      renderables.push({ type: "lamp", y: l.y, obj: l });
    }
    for (const tr of TREES) {
      if (tr.x + tr.r*2.3 < minX || tr.x - tr.r*2.3 > maxX || tr.y + tr.r + 22 < minY || tr.y - tr.r*4.5 > maxY) continue;
      renderables.push({ type: "tree", y: tr.y, obj: tr });
    }
    for (const n of NPCS) {
      if (n.x + 34 < minX || n.x - 34 > maxX || n.y + 34 < minY || n.y - 44 > maxY) continue;
      renderables.push({ type: "npc", y: n.y, obj: n });
    }
    for (const p of PEDESTRIANS) {
      if (p.x + 28 < minX || p.x - 28 > maxX || p.y + 28 < minY || p.y - 40 > maxY) continue;
      renderables.push({ type: "ped", y: p.y, obj: p });
    }
    if (CAT.x + 32 > minX && CAT.x - 32 < maxX && CAT.y + 32 > minY && CAT.y - 32 < maxY) {
      renderables.push({ type: "cat", y: CAT.y, obj: CAT });
    }
    renderables.push({ type: "player", y: player.y, obj: player });
    renderables.sort((a, b) => a.y - b.y);

    for (const item of renderables) {
      const o = item.obj;
      if (item.type === "bldg") {
        const sp = gfx.getBuildingSprite(o);
        const bw = sp.canvas.width * 2, bh = sp.canvas.height * 2;
        const padX = o.kind === "skyscraper" ? -14 : -10;
        const behindBldg = isBehindBox(focusPt.x, focusPt.y, sp.drawX - padX, sp.drawY + 8, sp.drawX + bw + padX, o.y + o.h, o.y + o.h);
        if (behindBldg) occluded = true;
        const ba = stepOcclAlpha(o, behindBldg, o.kind === "skyscraper" ? 0.5 : 0.43);
        if (ba < 0.995) { ctx.save(); ctx.globalAlpha = ba; }
        ctx.drawImage(sp.canvas, sp.drawX, sp.drawY, bw, bh);
        if (o.kind === "laundromat") {
          for (let i = 0; i < 4; i++) {
            const wx = o.x + 36 + i * 54, wy = o.y + o.h / 2 - o.hgt, a = now * 3.8 + i;
            ctx.beginPath(); ctx.arc(wx, wy, 9, a, a + 2.2);
            ctx.strokeStyle = "rgba(255,133,188,0.86)"; ctx.lineWidth = 2; ctx.stroke();
          }
        } else if (o.kind === "vinyl") {
          const vx = o.x + o.w / 2, vy = o.y + o.h / 2 - o.hgt;
          ctx.beginPath(); ctx.arc(vx, vy, 36, 0, Math.PI * 2); ctx.fillStyle = "#110d20"; ctx.fill();
          ctx.strokeStyle = "rgba(145,173,255,0.5)"; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.beginPath(); ctx.arc(vx, vy, 12, 0, Math.PI * 2); ctx.fillStyle = "#91adff"; ctx.fill();
          ctx.beginPath(); ctx.arc(vx, vy, 24, now * 2.2, now * 2.2 + 1.2); ctx.strokeStyle = "rgba(249,240,219,0.55)"; ctx.stroke();
        } else if (o.kind === "tower" && Math.sin(now * 4 + o.x) > 0.25) {
          ctx.fillStyle = "#ff5d8f"; ctx.beginPath(); ctx.arc(o.x + 28, o.y + 24 - o.hgt, 3.4, 0, Math.PI * 2); ctx.fill();
        } else if (o.kind === "skyscraper" && Math.sin(now * 3.5 + o.x * 0.01) > 0.1) {
          const sx = o.x - 24 + 2 * (12 + Math.floor(Math.round(o.w / 2) * 0.24));
          const baseY = o.y + o.h - 2 * Math.max(48, Math.round(o.hgt / 2)) - o.h - 50;
          ctx.fillStyle = "#ff5d8f"; ctx.beginPath(); ctx.arc(sx, baseY, 4.2, 0, Math.PI * 2); ctx.fill();
        }
        if (ba < 0.995) ctx.restore();
      } else if (item.type === "bus") {
        challenges.drawBus(ctx, o);
      } else if (item.type === "landmark") {
        const behindLm = isBehindBox(focusPt.x, focusPt.y, o.x - 42, o.y - 122, o.x + 42, o.y - 15, o.y - 15);
        if (behindLm) occluded = true;
        const la = stepOcclAlpha(o, behindLm, 0.48);
        if (la < 0.995) { ctx.save(); ctx.globalAlpha = la; }
        ctx.drawImage(CityArt.landmark(o.icon, o.color), o.x - 60, o.y - 132, 120, 134);
        if (la < 0.995) ctx.restore();
      } else if (item.type === "gantry") {
        const behindG = !vehicle && player.y < gy && player.y > gy - 225 && Math.abs(player.x - gx - 77) < 112;
        if (behindG) occluded = true;
        ctx.save();
        ctx.globalAlpha = stepOcclAlpha(gantryKey, behindG, 0.38);
        ctx.drawImage(gfx.getGantry(), gx - 344, gy - 234);
        ctx.restore();
      } else if (item.type === "tower") {
        if (isBehindBox(focusPt.x, focusPt.y, TOWER.x - 112, TOWER.y - 590, TOWER.x + 112, TOWER.y + 18, TOWER.y + 18)) occluded = true;
        drawBroadcastSpire(now, kick);
      } else if (item.type === "inspector") {
        ctx.drawImage(gfx.getBlobShadow(), o.x - 23, o.y - 6, 46, 16);
        window.CityFinale.drawInspector(ctx, CityArt, o);
        if (cutsceneKind === "finale" || Math.hypot(player.x - o.x, player.y - o.y) < 165) {
          ctx.font = "700 12px 'Fredoka', 'Arial Rounded MT Bold', ui-rounded, sans-serif";
          ctx.textAlign = "center";
          ctx.strokeStyle = "#21182c";
          ctx.lineWidth = 4;
          ctx.strokeText("INSPECTOR MUTE", o.x, o.y - 62);
          ctx.fillStyle = "#ffdd9e";
          ctx.fillText("INSPECTOR MUTE", o.x, o.y - 62);
        }
      } else if (item.type === "lighthouse") {
        const behindLh = isBehindBox(focusPt.x, focusPt.y, LIGHTHOUSE.x - 46, LIGHTHOUSE.y - 134, LIGHTHOUSE.x + 46, LIGHTHOUSE.y + 10, LIGHTHOUSE.y + 10);
        if (behindLh) occluded = true;
        ctx.save();
        ctx.globalAlpha = stepOcclAlpha(LIGHTHOUSE, behindLh, 0.45);
        drawLighthouse(now, kick);
        ctx.restore();
      } else if (item.type === "torii") {
        const behindTr = isBehindBox(focusPt.x, focusPt.y, o.x - 52, o.y - 62, o.x + 52, o.y, o.y);
        if (behindTr) occluded = true;
        ctx.save();
        ctx.globalAlpha = stepOcclAlpha(o, behindTr, 0.52);
        drawToriiGate(o.x, o.y);
        ctx.restore();
      } else if (item.type === "dome") {
        const behindDm = isBehindBox(focusPt.x, focusPt.y, o.x - 48, o.y - 76, o.x + 48, o.y + 10, o.y + 10);
        if (behindDm) occluded = true;
        ctx.save();
        ctx.globalAlpha = stepOcclAlpha(OBSERVATORY_SCOPE, behindDm, 0.46);
        drawObservatoryDome(o.x, o.y, kick);
        ctx.restore();
      } else if (item.type === "vending") {
        ctx.drawImage(gfx.getBlobShadow(), o.x - 18, o.y - 6, 36, 18);
        ctx.fillStyle = "#19132b"; ctx.fillRect(o.x - 11, o.y - 26, 22, 30);
        ctx.strokeStyle = "#0b0816"; ctx.lineWidth = 1.6; ctx.strokeRect(o.x - 11, o.y - 26, 22, 30);
        ctx.fillStyle = o.c; ctx.fillRect(o.x - 8, o.y - 22, 16, 15);
        ctx.fillStyle = "#ffebc7"; ctx.fillRect(o.x - 8, o.y - 4, 16, 3);
      } else if (item.type === "prop") {
        drawProp(o);
      } else if (item.type === "lamp") {
        ctx.drawImage(gfx.getBlobShadow(), o.x - 11, o.y - 5, 22, 11);
        ctx.save();ctx.translate(o.x,o.y);
        ctx.fillStyle="#1a132a";ctx.fillRect(-3,-41,6,44);ctx.fillRect(-7,-5,14,8);
        ctx.fillStyle="#b87649";ctx.fillRect(-2,-34,2,30);
        ctx.fillStyle="#23192b";ctx.fillRect(-9,-54,18,22);ctx.fillRect(-12,-54,24,4);
        ctx.fillStyle="#ffc15e";ctx.fillRect(-6,-50,12,15);
        ctx.fillStyle="#fffbd2";ctx.fillRect(-4,-49,7,12);
        ctx.fillStyle="#66394a";ctx.fillRect(-9,-43,18,1);ctx.fillRect(-6,-58,12,4);
        ctx.fillStyle=o.c;ctx.fillRect(-2,-61,4,3);ctx.restore();
      } else if (item.type === "hoop") {
        const hx = Math.round(o.x + o.w / 2), by = Math.round(o.y + 4);
        const sway = reduceMotion ? 0 : Math.sin(now * 2.4) * 1.4;
        // Grounded steel base pad & upright dark stanchion
        ctx.fillStyle = "#18202c"; ctx.fillRect(hx - 6, by - 4, 12, 8);
        ctx.fillStyle = "#39485a"; ctx.fillRect(hx - 3, by - 56, 6, 56);
        ctx.fillStyle = "#6c7f94"; ctx.fillRect(hx - 2, by - 55, 2, 54);
        // Forward overhang arm toward rim
        ctx.fillStyle = "#263240"; ctx.fillRect(hx - 2, by - 52, 4, 14);
        ctx.fillStyle = "#48596e"; ctx.fillRect(hx - 1, by - 42, 2, 6);
        // Crisp glass backboard with dark trim & orange shooter's square
        ctx.fillStyle = "#1b2432"; ctx.fillRect(hx - 18, by - 60, 36, 22);
        ctx.fillStyle = "#e8f2f7"; ctx.fillRect(hx - 16, by - 58, 32, 18);
        ctx.fillStyle = "rgba(121,216,240,0.22)"; ctx.fillRect(hx - 14, by - 56, 28, 7);
        ctx.strokeStyle = "#e86a38"; ctx.lineWidth = 1.6; ctx.strokeRect(hx - 5, by - 48, 10, 7);
        // Orange rim & diamond net gently swaying in the breeze
        ctx.strokeStyle = "#f4efe2"; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx - 6, by - 36); ctx.lineTo(hx - 4 + sway, by - 25);
        ctx.moveTo(hx + 6, by - 36); ctx.lineTo(hx + 4 + sway, by - 25);
        ctx.moveTo(hx - 2, by - 36); ctx.lineTo(hx - 1 + sway, by - 25);
        ctx.moveTo(hx + 2, by - 36); ctx.lineTo(hx + 1 + sway, by - 25);
        ctx.moveTo(hx - 5 + sway * 0.5, by - 31); ctx.lineTo(hx + 5 + sway * 0.5, by - 31);
        ctx.moveTo(hx - 4 + sway, by - 26); ctx.lineTo(hx + 4 + sway, by - 26);
        ctx.stroke();
        ctx.strokeStyle = "#ff6f3c"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(hx, by - 36, 7, 3, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (item.type === "bball") {
        const bx = o.x + o.w / 2 + 28, by = o.y + 108;
        ctx.drawImage(gfx.getBlobShadow(), bx - 8, by + 1, 16, 7);
        ctx.fillStyle = "#e8772e";
        ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffb168";
        ctx.beginPath(); ctx.arc(bx - 1.5, by - 1.5, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#3a1e14"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(bx - 4.5, by); ctx.lineTo(bx + 4.5, by);
        ctx.moveTo(bx, by - 4.5); ctx.lineTo(bx, by + 4.5); ctx.stroke();
      } else if (item.type === "tree") {
        const trR = o.r * 2.15;
        if (isBehindBox(focusPt.x, focusPt.y, o.x - trR * 0.9, o.y - trR * 2, o.x + trR * 0.9, o.y, o.y)) occluded = true;
        drawLayeredTree(o, now, kick);
      } else if (item.type === "npc") {
        const grooving = !reduceMotion && beatActive && nearConnectedRelay(o.x, o.y);
        const bob = grooving ? -Math.abs(Math.sin(beatPhase * Math.PI * 2)) * (2.6 + kick * 1.8) : 0;
        const tilt = grooving ? Math.sin(beatPhase * Math.PI) * 0.06 : 0;
        drawStandingCharacter(o.x, o.y, {
          name: o.name, coat: o.coat, accent: o.color, hair: "#1e162e", headphones: true,
          bob, tilt, walk: 0, dir: o.x > player.x ? -1 : 1,
        });
        const npcState = getNpcState(o);
        if (npcState.badge) {
          const qb = Math.sin(now * 5) * 3;
          ctx.fillStyle = "#17142a";
          ctx.beginPath(); ctx.arc(o.x, o.y - 57 + qb, 10, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = npcState.badgeColor; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = npcState.badgeColor;
          ctx.font = "700 12px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.textAlign = "center";
          ctx.fillText(npcState.badge, o.x, o.y - 53 + qb);
        } else if (Math.hypot(player.x - o.x, player.y - o.y) < 155) {
          ctx.font = "700 9px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.textAlign = "center";
          ctx.fillStyle = state.broadcasted ? "#ffe2a8" : o.color;
          ctx.fillText(o.name, o.x, o.y - 53 + bob);
        }
      } else if (item.type === "ped") {
        const px = o.x + (o.bumpOx || 0), py = o.y + (o.bumpOy || 0);
        const pedGroove = !reduceMotion && beatActive && nearConnectedRelay(px, py);
        const walkBob = o.bumpTimer > 0 ? 0 : Math.abs(Math.sin(o.walk)) * -1.8;
        const beatBob = pedGroove ? -Math.abs(Math.sin(beatPhase * Math.PI * 2)) * (1.8 + kick * 1.6) : 0;
        drawStandingCharacter(px, py, {
          coat: o.coat, accent: o.color, hair: "#171124", headphones: false,
          bob: walkBob + beatBob, tilt: pedGroove ? Math.sin(beatPhase * Math.PI) * 0.05 : 0,
          walk: o.bumpTimer > 0 ? 0 : o.walk, dir: o.dir || 1,
          umbrella: !!o.umb,
        });
      } else if (item.type === "cat") {
        drawScoobertCat(o.x, o.y, now);
      } else if (item.type === "player") {
        if (!vehicle) drawPlayer(beatPhase);
      }
    }

    for (const site of LANDMARKS) {
      if (site.x + 88 < minX || site.x - 88 > maxX || site.y + 64 < minY || site.y - 90 > maxY) continue;
      const discovered = state.landmarks[site.id];
      const near = Math.hypot(site.x - player.x, site.y - player.y) < 215;
      if (discovered && !near) continue;
      const y = site.y + (site.icon ? 24 : 0);
      ctx.fillStyle = discovered ? "#f9f0db" : site.color;
      if (!discovered) {
        ctx.beginPath();
        ctx.moveTo(site.x, y - 9);
        ctx.lineTo(site.x + 7, y);
        ctx.lineTo(site.x, y + 9);
        ctx.lineTo(site.x - 7, y);
        ctx.fill();
      }
      if (near) {
        ctx.font = "700 10px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#21182c";
        ctx.lineWidth = 4;
        ctx.strokeText(site.label, site.x, y + 24);
        ctx.fillText(site.label, site.x, y + 24);
      }
    }

    // Keep tape markers above the tree canopy and the rooftops.
    for (const ft of FIELD_TAPES) {
      if (state.tapes[ft.id]) continue;
      // Subtle dashed tether line toward its linked relay tower when nearby!
      const linked = STEM_DISTRICTS.find((dd) => dd.stem === ft.stem);
      if (linked && ft.x + 120 > minX && ft.x - 120 < maxX && ft.y + 120 > minY && ft.y - 120 < maxY) {
        const ang = Math.atan2(linked.booth.y - ft.y, linked.booth.x - ft.x);
        ctx.save(); ctx.strokeStyle = gfx.rgba(ft.color, 0.28); ctx.setLineDash([4, 6]); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(ft.x, ft.y); ctx.lineTo(ft.x + Math.cos(ang) * 46, ft.y + Math.sin(ang) * 46); ctx.stroke();
        ctx.restore();
      }
      if (ft.x + 40 < minX || ft.x - 40 > maxX || ft.y + 40 < minY || ft.y - 40 > maxY) continue;
      const bob = reduceMotion ? 0 : Math.sin(now * 3.5 + ft.x * 0.02) * 3;
      const shS = 1 - Math.max(0, bob) * 0.04;
      ctx.drawImage(gfx.getBlobShadow(), ft.x - 14 * shS, ft.y + 8, 28 * shS, 12 * shS);
      drawMiniCassette(ft.x, ft.y + bob, ft.color, 0.95);
      ctx.font = "700 8px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.fillStyle = ft.color; ctx.textAlign = "center";
      ctx.fillText(ft.stem.toUpperCase(), ft.x, ft.y - 14 + bob);
    }

    // Dead Air Bureau slap-over posters (rip & tag with 00.00 FM stickers!)
    const viewBounds = { minX, maxX, minY, maxY };
    for (const p of bureau.POSTERS) bureau.drawPoster(ctx, p, !!state.posters[p.id], viewBounds, now);

    // X-ray silhouette + directional foot ring when occluded behind tall HD-2D props/buildings/canopies
    if (occluded) {
      const ox = focusPt.x, oy = focusVisY;
      ctx.save();
      if (!vehicle) {
        ctx.fillStyle = "rgba(18, 12, 32, 0.42)";
        ctx.beginPath(); ctx.ellipse(ox, oy - 14, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
        if (CityArt?.person) {
          const sp = CityArt.person({ coat: "#ff9ed0", accent: "#f9f0db", hair: "#2b1c40", headphones: true }, 0, Math.sin(player.facing) < -0.6);
          ctx.save();
          ctx.globalAlpha = 0.56;
          ctx.translate(Math.round(ox), Math.round(oy));
          if (Math.cos(player.facing) < 0) ctx.scale(-1, 1);
          ctx.drawImage(sp, -20, -48, 40, 52);
          ctx.restore();
        }
        ctx.strokeStyle = "#f9f0db";
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.ellipse(ox, oy, 12, 6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        // Tiny facing chevron at feet
        const fx = ox + Math.cos(player.facing) * 16, fy = oy + Math.sin(player.facing) * 8;
        ctx.fillStyle = "#ff85bc";
        ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = vehicle === "boat" ? "#79d8f0" : "#ffd166";
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.ellipse(ox, oy, 28, 14, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    for (const sl of STRING_LIGHTS) {
      if (Math.max(sl.x1, sl.x2) < minX || Math.min(sl.x1, sl.x2) > maxX || Math.max(sl.y1, sl.y2) < minY || Math.min(sl.y1, sl.y2) > maxY) continue;
      ctx.strokeStyle = "rgba(249,240,219,0.22)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2); ctx.stroke();
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, bx = sl.x1 + (sl.x2 - sl.x1) * t, by = sl.y1 + (sl.y2 - sl.y1) * t + Math.sin(t * Math.PI) * 6;
        ctx.fillStyle = i % 2 === 0 ? sl.c : "#ffe9b8";
        ctx.beginPath(); ctx.arc(bx, by, 3 + kick * 1.1, 0, Math.PI * 2); ctx.fill();
      }
    }

    for (const st of steam) {
      if (st.x + st.r < minX || st.x - st.r > maxX) continue;
      ctx.globalAlpha = (st.life / st.maxLife) * 0.22; ctx.fillStyle = "#dce8d5";
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!state.eco) {
      for (const ff of fireflies) {
        const fx = ff.x + Math.sin(now * 0.8 + ff.phase) * 16, fy = ff.y + Math.cos(now * 1.1 + ff.phase) * 11;
        if (fx < minX || fx > maxX || fy < minY || fy > maxY) continue;
        ctx.globalAlpha = 0.28 + 0.45 * (0.5 + 0.5 * Math.sin(now * 2.5 + ff.phase));
        ctx.fillStyle = ff.c; ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    for (const p of particles) {
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // BAND 3: Cutout canopy shadow plane
    if (!state.eco && canopyPattern) {
      const driftX = reduceMotion ? 0 : Math.sin(now * 0.32) * 8;
      const driftY = reduceMotion ? 0 : Math.cos(now * 0.24) * 5;
      for (const cz of CANOPY_ZONES) {
        if (cz.x + cz.w < minX || cz.x > maxX || cz.y + cz.h < minY || cz.y > maxY) continue;
        ctx.save(); ctx.translate(driftX, driftY); ctx.globalAlpha = cz.alpha;
        ctx.fillStyle = canopyPattern; ctx.fillRect(cz.x - driftX, cz.y - driftY, cz.w, cz.h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // BAND 3: Lighting, lighthouse beam, god-ray shafts & additive blooms
    const post = gfx.post;
    if (!state.eco) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const bScale = post.bloomScale, bMul = post.bloomAlpha;

      for (const l of LAMPS) {
        if (l.x + 125 < minX || l.x - 125 > maxX || l.y + 125 < minY || l.y - 125 > maxY) continue;
        const rad = (84 + kick * 22) * bScale;
        ctx.globalAlpha = (0.22 + kick * 0.08) * bMul;
        ctx.drawImage(gfx.getGlow(l.c), l.x - rad, l.y - 26 - rad, rad * 2, rad * 2);
      }
      for (const d of STEM_DISTRICTS) {
        if (cutsceneKind === "prologue" && prologueCutStems.has(d.stem)) continue;
        const rad = (cutsceneKind === "prologue" || state.captured[d.stem] ? 170 : 125) * bScale;
        if (d.booth.x + rad < minX || d.booth.x - rad > maxX || d.booth.y + rad < minY || d.booth.y - rad > maxY) continue;
        ctx.globalAlpha = ((cutsceneKind === "prologue" || state.captured[d.stem] ? 0.25 : 0.16) + audio.stemMeters[d.stem] * pulseScale * 0.12) * bMul;
        ctx.drawImage(gfx.getGlow(d.color), d.booth.x - rad, d.booth.y - rad, rad * 2, rad * 2);
      }
      const tr = (state.broadcasted ? 225 : 130 + capturedCount() * 14) * bScale;
      ctx.globalAlpha = (0.22 + kick * 0.14) * bMul;
      ctx.drawImage(gfx.getGlow(state.shimmer ? "#91e9ed" : "#ff85bc"), TOWER.x - tr, TOWER.y - 115 - tr, tr * 2, tr * 2);

      // Rotating coastal lighthouse additive beam!
      if (maxX > LIGHTHOUSE.x - 450 && minX < LIGHTHOUSE.x + 450 && maxY > LIGHTHOUSE.y - 450 && minY < LIGHTHOUSE.y + 450) {
        const beamAngle = state.broadcasted ? (audio.clockInfo().bar * Math.PI * 2) % (Math.PI * 2) : now * 0.65;
        ctx.save(); ctx.translate(LIGHTHOUSE.x, LIGHTHOUSE.y - 98); ctx.rotate(beamAngle);
        ctx.globalAlpha = 0.52 + kick * 0.15;
        ctx.drawImage(gfx.getLighthouseBeam(), 0, -70, 420, 140);
        ctx.restore();
      }

      const hl = gfx.getHeadlight();
      ctx.globalAlpha = (0.4 + kick * 0.12) * Math.min(1.2, bMul);
      for (const c of CARS) {
        if (c.x + 140 < minX || c.x - 140 > maxX || c.y + 140 < minY || c.y - 140 > maxY) continue;
        ctx.save(); ctx.globalAlpha *= trafficVisibility(c);
        ctx.translate(c.x, c.y);
        if (c.path) ctx.rotate(c.angle);
        else if (c.dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(hl, 16, -36, 112, 72); ctx.restore();
      }
      // Player's Neon Cruiser bright headlights & Harbor Launch bow searchlight!
      if (playerCar.x + 220 > minX && playerCar.x - 220 < maxX && playerCar.y + 220 > minY && playerCar.y - 220 < maxY) {
        const boostK = playerCar.boost > 0 ? 1.28 : 1;
        ctx.save(); ctx.translate(playerCar.x, playerCar.y); ctx.rotate(playerCar.angle);
        ctx.globalAlpha = (vehicle === "car" ? 0.62 : 0.28) * Math.min(1.2, bMul);
        ctx.drawImage(hl, 18, -44, 175 * boostK, 88);
        ctx.restore();
      }
      if (playerBoat.x + 280 > minX && playerBoat.x - 280 < maxX && playerBoat.y + 280 > minY && playerBoat.y - 280 < maxY && !isUnderBridge(playerBoat.x, playerBoat.y)) {
        const bBoost = playerBoat.boost > 0 ? 1.24 : 1;
        const activeK = vehicle === "boat" ? 1 : 0.45;
        ctx.save(); ctx.translate(playerBoat.x, playerBoat.y); ctx.rotate(playerBoat.angle);
        // Wide harbor deck wash + brighter narrow bow spotlight cone
        ctx.globalAlpha = 0.36 * activeK * Math.min(1.2, bMul);
        ctx.drawImage(hl, 20, -64, 210 * bBoost, 128);
        ctx.globalAlpha = 0.64 * activeK * Math.min(1.2, bMul);
        ctx.drawImage(hl, 28, -28, 250 * bBoost, 56);
        // Port (red), Starboard (emerald) bow navigation lamp halos + warm stern lantern glow
        ctx.globalAlpha = 0.58 * activeK;
        ctx.drawImage(gfx.getGlow("#ff5c6c"), 14 - 20, -13 - 20, 40, 40);
        ctx.drawImage(gfx.getGlow("#5cf2a4"), 14 - 20, 13 - 20, 40, 40);
        ctx.globalAlpha = 0.62 * activeK;
        ctx.drawImage(gfx.getGlow("#ffd88a"), -28 - 28, -28, 56, 56);
        ctx.globalAlpha = 0.24 * activeK;
        ctx.drawImage(gfx.getGlow("#79d8f0"), -4, -36, 72, 72);
        ctx.restore();
      }
      for (const ls of LIGHT_SHAFTS) {
        if (ls.x + ls.h < minX || ls.x - ls.h > maxX || ls.y + ls.h < minY || ls.y - ls.h > maxY) continue;
        const breathe = 0.85 + 0.15 * Math.sin(now * 0.9 + ls.x * 0.01);
        ctx.save(); ctx.translate(ls.x, ls.y - ls.h * 0.45);
        ctx.rotate(-0.46 + Math.sin(now * 0.25 + ls.x) * 0.03);
        ctx.globalAlpha = ls.a * breathe * post.shaftAlpha * (1 + kick * 0.22);
        ctx.drawImage(gfx.getShaft(ls.c), -ls.w / 2, 0, ls.w, ls.h); ctx.restore();
      }
      ctx.restore();
    }

    // Dead Air Bureau unit sprites, rooftop-piercing alert rims & lock gauges (above shafts so readable!)
    if (!state.broadcasted) {
      for (const u of bureauState.units) bureau.drawPatrolUnit(ctx, u, pBounds, now, state.eco, focusPt, bureauState.jam);
    }

    if (!state.eco && !reduceMotion) {
      window.CityLandscape.drawCascadeMotion(ctx, now, { minX, maxX, minY, maxY });
      const eb = W.terrain.eastBridge;
      if (eb && maxX > eb.barrierX - 100 && minX < eb.barrierX + 120 && maxY > eb.y - 30 && minY < eb.y + eb.h + 30) {
        const blink = Math.sin(now * 5.2) > 0;
        for (const by of [eb.y + 12, eb.y + eb.h / 2, eb.y + eb.h - 12]) {
          ctx.fillStyle = blink ? "rgba(255,189,89,0.42)" : "rgba(255,120,64,0.12)";
          ctx.beginPath(); ctx.arc(eb.barrierX + 7, by, blink ? 14 : 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = blink ? "#ffe08a" : "#704228";
          ctx.beginPath(); ctx.arc(eb.barrierX + 7, by, 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.font = "700 10px 'Fredoka', 'Arial Rounded MT Bold', ui-rounded, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#1c162b";
        ctx.fillRect(eb.barrierX - 38, eb.y - 30, 90, 18);
        ctx.strokeStyle = "#ffbd59"; ctx.lineWidth = 1.5;
        ctx.strokeRect(eb.barrierX - 38, eb.y - 30, 90, 18);
        ctx.fillStyle = "#ffbd59";
        ctx.fillText("BRIDGE CLOSED", eb.barrierX + 7, eb.y - 18);
      }
    }

    if (inspectorBlast && inspectorBlast.elapsed < window.CityFinale.duration) {
      window.CityFinale.drawBlast(ctx, CityArt, inspectorBlast);
    }
    ctx.restore();

    // Foreground overhead parallax cables (1.08× scroll)
    if (!state.eco) {
      ctx.save(); ctx.strokeStyle = "rgba(8, 6, 18, 0.5)"; ctx.lineWidth = 2;
      const pMul = 1.08;
      for (const cb of CABLES) {
        const x1 = (cb.x1 - cam.x) * pMul + vw / 2, y1 = (cb.y1 - cam.y) * pMul + vh / 2 - 52;
        const x2 = (cb.x2 - cam.x) * pMul + vw / 2, y2 = (cb.y2 - cam.y) * pMul + vh / 2 - 52;
        if (Math.max(x1, x2) < -20 || Math.min(x1, x2) > vw + 20 || Math.max(y1, y2) < -60 || Math.min(y1, y2) > vh + 60) continue;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 24, x2, y2); ctx.stroke();
      }
      ctx.restore();
    }

    if (!reduceMotion && !state.eco) {
      ctx.strokeStyle = "#f9f0db"; ctx.lineWidth = 1;
      for (const r of rain) {
        ctx.globalAlpha = r.alpha; ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.len * 0.18, r.y + r.len); ctx.stroke();
      }
      // Subtle pixel rain-splash rings on wet pavement/canal!
      ctx.strokeStyle = "#cfe8ff";
      for (const sp of rainSplashes) {
        const u = sp.t / sp.max, rx = Math.round(2 + u * 8), ry = Math.round(1 + u * 3.5);
        ctx.globalAlpha = (1 - u) * 0.22;
        ctx.strokeRect(Math.round(sp.x) - rx, Math.round(sp.y) - ry, rx * 2, ry * 2);
      }
      // Fluttering ambient sakura/gold/mint bokeh motes!
      for (const pt of petals) {
        const drift = Math.sin(now * 2.2 + pt.phase) * 0.5 + 0.5;
        ctx.globalAlpha = 0.24 + drift * 0.28;
        ctx.fillStyle = pt.c;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), drift > 0.65 ? 3 : 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    // BAND 4: Lightweight threshold bloom -> vertical tilt-shift DoF -> pre-baked post overlay!
    // Lightweight radial speed lines during Neon Cruiser turbo boost!
    if (vehicle === "car" && playerCar.boost > 0 && !state.eco && !reduceMotion) {
      const strength = Math.min(1, playerCar.boost / (playerCar.boostMax || 0.55));
      ctx.save();
      ctx.strokeStyle = playerCar.syncBoost ? "rgba(121,242,230,0.34)" : "rgba(255,215,120,0.28)";
      ctx.lineWidth = 2;
      const cxS = vw / 2, cyS = vh / 2;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + Math.sin(now * 14 + i) * 0.08;
        const r0 = Math.min(vw, vh) * (0.34 + (i % 3) * 0.04);
        const r1 = r0 + 48 + strength * 58;
        ctx.beginPath();
        ctx.moveTo(cxS + Math.cos(ang) * r0, cyS + Math.sin(ang) * r0);
        ctx.lineTo(cxS + Math.cos(ang) * r1, cyS + Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }
    gfx.drawThresholdBloom(ctx, canvas, vw, vh);
    gfx.drawTiltShiftDoF(ctx, canvas, vw, vh);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(gfx.getPostOverlay(vw, vh), 0, 0, vw, vh);
    ctx.imageSmoothingEnabled = false;
    if (!state.eco && grainPattern && post.grainAlpha > 0) {
      ctx.globalAlpha = post.grainAlpha * 0.6; ctx.fillStyle = grainPattern; ctx.fillRect(0, 0, vw, vh); ctx.globalAlpha = 1;
    }
    ctx.imageSmoothingEnabled = false;

    if (mode === "roam") renderCompassPips(zoom);
    // Static while idle. The player marker and vehicles move during travel.
    if (minimapOpen && !helpOpen && mode === "roam" &&
        (mapDirty || (now - lastMapFrame >= 0.08 && (challenge || mapX !== player.x ||
        mapY !== player.y || mapHeading !== player.facing)))) renderMinimap(now);
  }

  const charSkinCache = new Map();
  const lakeRipplePoints = (() => {
    const pts = [];
    const lw = W.terrain.lakeWater;
    if (!lw) return pts;
    for (let i = 0; i < 14; i++) {
      const lx = lw.minX + 120 + ((i * 197 + 60) % 1180);
      const ly = lw.minY + 110 + ((i * 151 + 40) % 1020);
      if (W.terrain.inShape(lw, lx, ly)) pts.push([lx, ly]);
    }
    return pts;
  })();
  // Precomputed 96px open-water lookup grid for Grand Harbor stripes & sparkles (0 polygon ray-casts per frame!)
  const WATER_STEP = 96;
  const waterMinX = Math.floor((WORLD.minX || 0) / WATER_STEP) * WATER_STEP;
  const waterCols = Math.ceil((WORLD.w - waterMinX) / WATER_STEP) + 2;
  const waterRows = Math.ceil((WORLD.h - CANAL_Y) / WATER_STEP) + 2;
  const waterMask = new Uint8Array(waterCols * waterRows);
  for (let ry = 0; ry < waterRows; ry++) {
    const sy = CANAL_Y + ry * WATER_STEP;
    for (let rx = 0; rx < waterCols; rx++) {
      const sx = waterMinX + rx * WATER_STEP;
      waterMask[ry * waterCols + rx] = W.terrain.onDeck(sx, sy) ? 0 : 1;
    }
  }
  const isWaterCell = (sx, sy) => {
    const rx = Math.round((sx - waterMinX) / WATER_STEP);
    const ry = Math.round((sy - CANAL_Y) / WATER_STEP);
    if (rx < 0 || ry < 0 || rx >= waterCols || ry >= waterRows) return false;
    return waterMask[ry * waterCols + rx] === 1;
  };
  let spireGradLive = null, spireApronGrad = null, spireBeamL = null, spireBeamR = null, spireZenith = null;

  function drawStandingCharacter(x, y, opt) {
    const phase = opt.walk ? Math.round(Math.sin(opt.walk)) : 0;
    let charOpt = opt;
    if (opt.name && window.CityArt?.skinForSpeaker) {
      const key = opt.name + "|" + opt.coat + "|" + opt.accent;
      charOpt = charSkinCache.get(key);
      if (!charOpt) {
        const sk = CityArt.skinForSpeaker(opt.name);
        charOpt = { coat: opt.coat, accent: opt.accent, hair: sk.H || opt.hair, skin: sk.S, skinShade: sk.s, blush: sk.B, headphones: opt.headphones, umbrella: opt.umbrella };
        charSkinCache.set(key, charOpt);
      }
    }
    const sprite = CityArt.person(charOpt, phase, !!opt.back);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (opt.shadow !== false) ctx.drawImage(gfx.getBlobShadow(),-19,-6,38,16);
    if (opt.tilt) ctx.rotate(opt.tilt);
    if(opt.dir<0) ctx.scale(-1,1);
    ctx.drawImage(sprite,-20,-48+Math.round(opt.bob || 0),40,52);
    ctx.restore();
  }

  function drawPlayer(beatPhase) {
    if (playerTrail.length) {
      const drawEcho = state.eco ? null : (sample, color) => {
        const sprite = CityArt.person({ coat: color, accent: color, hair: "#37244a", headphones: true }, 0,
          Math.sin(sample.facing) < -0.6);
        ctx.save();
        ctx.translate(Math.round(sample.x), Math.round(sample.y - sample.z));
        if (Math.cos(sample.facing) < 0) ctx.scale(-1, 1);
        ctx.drawImage(sprite, -20, -48, 40, 52);
        ctx.restore();
      };
      motion.drawTrail(ctx, playerTrail, player, trailKind(), drawEcho);
    }
    const scColor = player.dashTime > 0 && player.syncDash ? "#d4ee91" : state.shimmer ? "#91e9ed" : "#ff85bc";
    const glowBoost = player.dashTime > 0 ? 1.4 : 1;
    for (let i = 0; i < scarf.length - 1; i++) {
      const t = i / (scarf.length - 1);
      ctx.beginPath();
      ctx.moveTo(scarf[i].x, scarf[i].y);
      ctx.lineTo(scarf[i + 1].x, scarf[i + 1].y);
      ctx.strokeStyle = scColor;
      ctx.globalAlpha = 0.96 - t * 0.45;
      ctx.lineWidth = (6.8 * (1 - t) + 1.4) * glowBoost;
      ctx.lineCap = "round"; ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const moving = Math.hypot(player.vx, player.vy) > 16;
    const bob = moving ? Math.abs(Math.sin(player.walkPhase)) * -2.8 : Math.sin(beatPhase * Math.PI * 2) * 1.4 * musicPulseScale();
    const facingX = Math.cos(player.facing) >= 0 ? 1 : -1;
    const lean = moving ? Math.max(-0.1, Math.min(0.1, player.vx / 2600)) : 0;

    // Draw the shadow at ground height and the sprite at its actual height.
    const jumpLift = player.z || 0;
    if (jumpLift > 0.5) {
      const shS = Math.max(0.42, 1 - jumpLift / 190);
      ctx.drawImage(gfx.getBlobShadow(), player.x - 16 * shS, player.y - 6 * shS, 32 * shS, 14 * shS);
      if (player.flying && player.thrust && !state.eco) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.08, 0.34 - jumpLift / 500);
        ctx.drawImage(gfx.getGlow(keys.has("shift") ? "#ffdb99" : "#79d8f0"), player.x - 32, player.y - 20, 64, 40);
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(player.x, player.y - jumpLift);
    ctx.rotate(lean);
    if (player.flying || (state.hasJetpack && jumpLift > 0.5)) {
      const packX = -facingX * 12;
      const fuelFrac = Math.max(0, Math.min(1, player.fuel));
      const coreCol = fuelFrac < 0.2 ? "#ff765c" : fuelFrac < 0.4 ? "#ffbd59" : "#79d8f0";
      const boosting = player.thrust && keys.has("shift");
      // Metallic dual-pod jetpack frame + live fuel core indicator
      ctx.fillStyle = "#181d34"; ctx.fillRect(packX - 7, -29, 14, 22);
      ctx.fillStyle = "#3c4a6b"; ctx.fillRect(packX - 6, -28, 5, 19); ctx.fillRect(packX + 1, -28, 5, 19);
      ctx.fillStyle = "#101424"; ctx.fillRect(packX - 2, -26, 4, 15);
      const fillH = Math.max(2, Math.round(13 * fuelFrac));
      ctx.fillStyle = coreCol; ctx.fillRect(packX - 1.5, -12 - fillH, 3, fillH);
      ctx.fillStyle = "#ebfaf3"; ctx.fillRect(packX - 1, -25, 1, Math.min(10, fillH));
      // Twin thruster nozzles
      ctx.fillStyle = "#5c6882"; ctx.fillRect(packX - 6, -8, 5, 3); ctx.fillRect(packX + 1, -8, 5, 3);
      if (player.thrust) {
        const baseLen = boosting ? 20 : 13;
        const height = reduceMotion ? baseLen : baseLen + Math.round(Math.abs(Math.sin(beatPhase * Math.PI * 6)) * (boosting ? 11 : 7));
        for (const nx of [-5.5, 1.5]) {
          ctx.fillStyle = boosting ? "#ff85bc" : "#5ac6e1";
          ctx.fillRect(packX + nx, -6, 4, height);
          ctx.fillStyle = "#ffdb99";
          ctx.fillRect(packX + nx + 0.5, -6, 3, Math.max(3, height - 4));
          ctx.fillStyle = "#fffbe6";
          ctx.fillRect(packX + nx + 1, -6, 2, Math.max(2, height - 8));
        }
      }
    }
    drawStandingCharacter(0, 0, {
      coat: "#f9f0db",
      accent: player.flying ? "#79d8f0" : state.hasJumpBoots && jumpLift > 0 ? "#d4ee91" : state.shimmer ? "#91e9ed" : "#ff85bc",
      hair: "#1a142d",
      headphones: true,
      bob: jumpLift > 0 ? 0 : bob,
      walk: moving && jumpLift <= 0 ? player.walkPhase : 0,
      dir: facingX, back: Math.sin(player.facing) < -0.6, shadow: jumpLift <= 0.5,
    });
    if (state.hasJumpBoots) {
      ctx.fillStyle = "#d4ee91";
      ctx.fillRect(-5, -3, 4, 3); ctx.fillRect(1, -3, 4, 3);
    }
    ctx.restore();
  }

  function drawScoobertCat(x, y, now) {
    const wag = Math.sin(now * 4 + (catPurr > 0 ? now * 8 : 0)) * 5;
    ctx.save(); ctx.translate(x, y);
    ctx.drawImage(gfx.getBlobShadow(), -13, -4, 26, 13);
    ctx.strokeStyle = "#f5b17c"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(6, -1); ctx.quadraticCurveTo(14, -5 + wag * 0.5, 16, -14 + wag * 0.3); ctx.stroke();
    ctx.fillStyle = "#fff1c9"; ctx.beginPath(); ctx.ellipse(0, -5, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0b0816"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -13, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff1c9";
    ctx.beginPath(); ctx.moveTo(-5.5, -16); ctx.lineTo(-4, -22); ctx.lineTo(-1, -18); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1, -18); ctx.lineTo(4, -22); ctx.lineTo(5.5, -16); ctx.fill();
    if (Math.sin(now * 1.2) > -0.92) {
      ctx.fillStyle = "#2b1d12"; ctx.fillRect(-3, -14, 1.8, 2); ctx.fillRect(1.2, -14, 1.8, 2);
    }
    if (catPurr > 0 || state.broadcasted) {
      ctx.font = "700 10px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif"; ctx.fillStyle = "#ffbd80"; ctx.textAlign = "center";
      ctx.fillText(state.broadcasted ? "♪" : "♥", 0, -26 - Math.sin(now * 5) * 3);
    }
    ctx.restore();
  }

  function drawLayeredTree(tr, now) {
    const sway = reduceMotion || state.eco ? 0 : Math.round(Math.sin(now*1.5+tr.x)*1.2);
    const r = tr.r * 2.15;
    const fp = getFocusPoint();
    const overlap = isBehindBox(fp.x, fp.y, tr.x - r * 0.9, tr.y - r * 2, tr.x + r * 0.9, tr.y, tr.y);
    const ta = stepOcclAlpha(tr, overlap, 0.4);
    if (ta < 0.995) ctx.globalAlpha = ta;
    ctx.drawImage(CityArt.tree(tr.kind, tr.x % 3), tr.x - r + sway, tr.y - r * 2, r * 2, r * 2.25);
    if (ta < 0.995) ctx.globalAlpha = 1;
  }

  function drawRecoveryFloats(bounds, now) {
    for (const { quest, recovery, float } of harborRecoveries) {
      if (activeStep(quest)?.step !== recovery) continue;
      const { x, y } = float;
      if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY) continue;
      const bob = reduceMotion ? 0 : Math.sin(now * 3) * 3;
      ctx.drawImage(CityArt.landmark("tube-crate", quest.itemColor), x - 28, y - 47 + bob, 56, 56);
      ctx.fillStyle = quest.itemColor;
      ctx.font = "700 12px monospace"; ctx.textAlign = "center";
      ctx.fillText("▼", x, y - 40 + bob);
    }
  }

  function drawBroadcastSpire(now, kick) {
    const { x, y } = TOWER;
    const live = state.broadcasted && (cutsceneKind !== "finale" || finaleBoomed);
    const color = live ? "#88ffdf" : "#ff6059";
    ctx.save();
    ctx.translate(x, y);

    // Grand rotunda ground compass halo + 6 radial stem conduit spokes
    if (spireGradLive !== live) {
      spireGradLive = live;
      spireApronGrad = ctx.createRadialGradient(0, -10, 12, 0, -10, 140);
      spireApronGrad.addColorStop(0, live ? "rgba(136,255,223,0.22)" : "rgba(255,156,120,0.16)");
      spireApronGrad.addColorStop(0.65, live ? "rgba(255,133,188,0.1)" : "rgba(255,112,96,0.06)");
      spireApronGrad.addColorStop(1, "rgba(0,0,0,0)");
      spireBeamL = ctx.createLinearGradient(0, 0, 0, -340);
      spireBeamL.addColorStop(0, live ? "rgba(136,255,223,1)" : "rgba(255,216,158,1)");
      spireBeamL.addColorStop(1, "rgba(0,0,0,0)");
      spireBeamR = ctx.createLinearGradient(0, 0, 0, -340);
      spireBeamR.addColorStop(0, live ? "rgba(255,133,188,1)" : "rgba(255,189,128,1)");
      spireBeamR.addColorStop(1, "rgba(0,0,0,0)");
      spireZenith = ctx.createLinearGradient(0, -596, 0, -820);
      spireZenith.addColorStop(0, color);
      spireZenith.addColorStop(1, "rgba(0,0,0,0)");
    }
    const baseR = 96 + (reduceMotion ? 0 : kick * 8 + finalePulse * 14);
    if (!state.eco) {
      ctx.fillStyle = spireApronGrad;
      ctx.beginPath(); ctx.ellipse(0, -4, baseR + 36, (baseR + 36) * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = live ? "rgba(136,255,223,0.45)" : "rgba(255,220,153,0.28)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 6, 98, 38, 0, 0, Math.PI * 2); ctx.stroke();
    for (const d of STEM_DISTRICTS) {
      const a = Math.PI * 0.14 + (d.index / 5) * Math.PI * 0.72;
      const sx = Math.cos(a) * 98, sy = 6 + Math.sin(a) * 38;
      const lit = !!state.captured[d.stem];
      ctx.strokeStyle = lit ? gfx.rgba(d.color, 0.75 + audio.stemMeters[d.stem] * 0.25) : "rgba(160,145,180,0.2)";
      ctx.lineWidth = lit ? 2.4 : 1.2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx * 0.56, sy * 0.5); ctx.stroke();
      ctx.fillStyle = lit ? d.color : "#3e334d";
      ctx.beginPath(); ctx.arc(sx, sy, lit ? 3.8 : 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Twin skyward broadcast / searchlight beams rising from the mid-tower dishes AND crown!
    if (!state.eco) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const beamAlpha = live ? 0.16 + kick * 0.1 + finalePulse * 0.08 : 0.065 + kick * 0.035;
      const sway = reduceMotion ? 0 : Math.sin(now * (live ? 1.1 : 0.45)) * 0.18;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 86, -190);
        ctx.rotate(side * (0.28 + sway * side));
        ctx.globalAlpha = beamAlpha;
        ctx.fillStyle = side < 0 ? spireBeamL : spireBeamR;
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-64, -340); ctx.lineTo(64, -340); ctx.lineTo(10, 0); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Tall center spire zenith beacon shaft soaring straight into the sky!
      ctx.globalAlpha = live ? 0.24 + kick * 0.12 : 0.11;
      ctx.fillStyle = spireZenith;
      ctx.beginPath(); ctx.moveTo(-8, -596); ctx.lineTo(-42, -820); ctx.lineTo(42, -820); ctx.lineTo(8, -596); ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // Smoothly fade if player/car moves north behind the soaring spire silhouette
    const spireFp = getFocusPoint();
    const behindSpire = isBehindBox(spireFp.x, spireFp.y, x - 112, y - 590, x + 112, y + 18, y + 18);
    const spireAlpha = stepOcclAlpha(TOWER, behindSpire, 0.42);
    ctx.globalAlpha = spireAlpha;
    ctx.drawImage(CityArt.tower(), -160, -604, 320, 640);
    ctx.globalAlpha = 1;

    // Expanding harmonic radio waves radiating from the soaring mast finial!
    if (!state.eco && !reduceMotion) {
      const waveCount = live ? 3 : 2;
      const speed = live ? 0.72 : 0.36;
      for (let i = 0; i < waveCount; i++) {
        const p = (now * speed + i / waveCount) % 1;
        const wr = 16 + p * (live ? 160 : 96);
        ctx.strokeStyle = gfx.rgba(live && i % 2 ? "#ff85bc" : color, (1 - p) * (live ? 0.62 : 0.36));
        ctx.lineWidth = live ? 2.4 : 1.6;
        ctx.beginPath(); ctx.arc(0, -596, wr, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // Crown beacon glow + mid-mast aviation strobe + twin dish accent lamps
    const radius = reduceMotion ? 28 : 34 + kick * 14 + finalePulse * 16;
    ctx.drawImage(gfx.getGlow(color), -radius, -596 - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#fff8c7"; ctx.fillRect(-4, -600, 8, 8);
    if (!state.eco) {
      const strobe = Math.sin(now * 5.2) > 0.2 ? 1 : 0.35;
      ctx.globalAlpha = strobe;
      ctx.drawImage(gfx.getGlow("#ff685c"), -18, -514 - 18, 36, 36);
      ctx.globalAlpha = 1;
      for (const side of [-1, 1]) {
        const dr = 11 + kick * 4;
        ctx.drawImage(gfx.getGlow(live ? "#88ffdf" : "#ffd166"), side * 102 - dr, -196 - dr, dr * 2, dr * 2);
      }
    }

    // Illuminated 6-stem live equalizer strip across the grand atrium frieze!
    ctx.fillStyle = "#181022"; ctx.fillRect(-52, -124, 104, 11);
    ctx.strokeStyle = "rgba(255,220,153,0.45)"; ctx.lineWidth = 1; ctx.strokeRect(-52, -124, 104, 11);
    for (const d of STEM_DISTRICTS) {
      const lit = !!state.captured[d.stem];
      const barH = lit ? Math.max(3, Math.round(3 + audio.stemMeters[d.stem] * 6)) : 3;
      ctx.fillStyle = lit ? d.color : "#3c2e46";
      ctx.fillRect(-46 + d.index * 16, -115 - barH, 12, barH);
    }

    // Gilded brass frequency marquee plaque
    ctx.fillStyle = "#1e1226"; ctx.fillRect(-62, -108, 124, 19);
    ctx.strokeStyle = live ? "#88ffdf" : "#f5c47a"; ctx.lineWidth = 1.4; ctx.strokeRect(-62, -108, 124, 19);
    ctx.font = "bold 10.5px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
    ctx.fillStyle = live ? "#88ffdf" : "#ffdc99";
    ctx.textAlign = "center";
    ctx.fillText(live ? "★ ON AIR · 00.00 ★" : `00.00 FM · ${capturedCount()}/6`, 0, -95);
    ctx.restore();
  }

  function drawLighthouse(now, kick) {
    const {x,y}=LIGHTHOUSE;
    ctx.drawImage(CityArt.lighthouse(),x-60,y-134,120,154);
    const r=18+(reduceMotion?0:Math.sin(now*2)*3+kick*6);
    ctx.drawImage(gfx.getGlow("#ffe28b"),x-r,y-98-r,r*2,r*2);
  }

  function drawToriiGate(x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.36)"; ctx.fillRect(-46, -2, 92, 10);
    // Stone pillar plinths
    ctx.fillStyle = "#3c3b50"; ctx.fillRect(-33, -10, 14, 12); ctx.fillRect(19, -10, 14, 12);
    // Vermilion tapered pillars with highlight edge
    ctx.fillStyle = "#b5425d"; ctx.fillRect(-30, -52, 8, 46); ctx.fillRect(22, -52, 8, 46);
    ctx.fillStyle = "#e8788a"; ctx.fillRect(-29, -50, 2, 42); ctx.fillRect(23, -50, 2, 42);
    // Lower tie beam (nuki) with black wedges
    ctx.fillStyle = "#c9506a"; ctx.fillRect(-40, -39, 80, 6);
    ctx.fillStyle = "#1c1428"; ctx.fillRect(-32, -40, 12, 8); ctx.fillRect(20, -40, 12, 8);
    // Curved overhanging kasagi top lintel
    ctx.fillStyle = "#c9506a"; ctx.fillRect(-48, -54, 96, 8);
    ctx.fillStyle = "#1c1428";
    ctx.beginPath();
    ctx.moveTo(-54, -59); ctx.quadraticCurveTo(0, -52, 54, -59);
    ctx.lineTo(50, -51); ctx.quadraticCurveTo(0, -46, -50, -51); ctx.closePath(); ctx.fill();
    // Gilded plaque tablet & warm hanging paper lantern
    ctx.fillStyle = "#1e1226"; ctx.fillRect(-6, -50, 12, 12);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 1.2; ctx.strokeRect(-6, -50, 12, 12);
    ctx.fillStyle = "#ffaa68"; ctx.beginPath(); ctx.ellipse(0, -29, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff4d8"; ctx.fillRect(-2, -33, 4, 8);
    if (!state.eco) ctx.drawImage(gfx.getGlow("#ff9d5c"), -24, -53, 48, 48);
    ctx.restore();
  }

  function drawObservatoryDome(x, y, kick) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.42)"; ctx.beginPath(); ctx.ellipse(6, 7, 48, 22, 0, 0, Math.PI * 2); ctx.fill();
    // Stepped stone rotunda plinth & glowing arched entry
    ctx.fillStyle = "#3a405c"; ctx.fillRect(-44, -4, 88, 8);
    ctx.fillStyle = "#283556"; ctx.fillRect(-38, -28, 76, 26);
    ctx.strokeStyle = "#0b0816"; ctx.lineWidth = 1.6; ctx.strokeRect(-38, -28, 76, 26);
    ctx.fillStyle = "#5c6d91"; ctx.fillRect(-38, -28, 76, 3);
    ctx.fillStyle = "#ffd899"; ctx.fillRect(-7, -18, 14, 16);
    ctx.fillStyle = "#172038"; ctx.fillRect(-1, -18, 2, 16);
    // Brass equatorial ring & ribbed copper-slate dome
    ctx.fillStyle = "#486894"; ctx.beginPath(); ctx.arc(0, -28, 38, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#799dc9"; ctx.beginPath(); ctx.arc(-6, -34, 24, Math.PI, -Math.PI * 0.3); ctx.fill();
    ctx.strokeStyle = "#d9a864"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-38, -28); ctx.lineTo(38, -28); ctx.stroke();
    ctx.strokeStyle = "rgba(18, 24, 42, 0.55)"; ctx.lineWidth = 1.2;
    for (const rx of [-22, -10, 10, 22]) {
      ctx.beginPath(); ctx.moveTo(rx, -28); ctx.quadraticCurveTo(rx * 0.4, -52, 0, -66); ctx.stroke();
    }
    // Telescope shutter slit & softly pulsing cyan zenith beacon
    ctx.fillStyle = "#0e1529"; ctx.fillRect(-5, -62, 10, 34);
    ctx.fillStyle = "#9fd6ff"; ctx.beginPath(); ctx.arc(0, -52, 3.8 + kick * 1.5, 0, Math.PI * 2); ctx.fill();
    if (!state.eco) ctx.drawImage(gfx.getGlow("#9fd6ff"), -20, -72, 40, 40);
    ctx.restore();
  }

  function drawProp(o) {
    if (o.kind === "market-stall") {
      ctx.drawImage(CityArt.landmark(o.kind, o.c), o.x - 54, o.y - 82, 108, 96);
      return;
    }
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    if (o.kind === "bollard") {
      ctx.beginPath(); ctx.ellipse(o.x + 1, o.y + 2, 5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2d2842"; ctx.fillRect(o.x - 3.5, o.y - 12, 7, 14);
      ctx.fillStyle = "#524a73"; ctx.fillRect(o.x - 2.5, o.y - 12, 2.5, 13);
      ctx.fillStyle = "#f9e3b4"; ctx.fillRect(o.x - 3.5, o.y - 10, 7, 2.5);
      ctx.fillStyle = "#d9a85b"; ctx.fillRect(o.x - 2.5, o.y - 14, 5, 2);
    } else if (o.kind === "hydrant") {
      ctx.beginPath(); ctx.ellipse(o.x + 1, o.y + 2, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b03e5a"; ctx.fillRect(o.x - 4, o.y - 12, 8, 14);
      ctx.fillStyle = "#e8708c"; ctx.fillRect(o.x - 3, o.y - 11, 2.5, 12);
      ctx.fillStyle = "#d95b7a"; ctx.fillRect(o.x - 6, o.y - 8, 12, 3);
      ctx.fillStyle = "#ffd8e2"; ctx.fillRect(o.x - 2.5, o.y - 14, 5, 2.5);
    } else if (o.kind === "planter") {
      ctx.fillRect(o.x - 11, o.y - 4, 24, 10);
      ctx.fillStyle = "#593d3f"; ctx.fillRect(o.x - 12, o.y - 10, 24, 14);
      ctx.fillStyle = "#8a625d"; ctx.fillRect(o.x - 12, o.y - 10, 24, 3);
      ctx.strokeStyle = "rgba(249,240,219,0.22)"; ctx.lineWidth = 1; ctx.strokeRect(o.x - 12, o.y - 10, 24, 14);
      ctx.fillStyle = "#265c47"; ctx.beginPath(); ctx.arc(o.x - 5, o.y - 10, 6, 0, Math.PI * 2); ctx.arc(o.x + 5, o.y - 11, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#569c6d"; ctx.beginPath(); ctx.arc(o.x - 6, o.y - 12, 3.5, 0, Math.PI * 2); ctx.arc(o.x + 4, o.y - 13, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = (o.x % 2 === 0) ? "#ff9eb5" : "#ffd166";
      ctx.fillRect(o.x - 6, o.y - 12, 2.5, 2.5); ctx.fillRect(o.x + 3, o.y - 11, 2.5, 2.5);
    } else if (o.kind === "box") {
      ctx.fillRect(o.x - 7, o.y - 2, 16, 7);
      ctx.fillStyle = o.c || "#7d96db"; ctx.fillRect(o.x - 7, o.y - 17, 14, 19);
      ctx.fillStyle = "rgba(255,255,255,0.2)"; ctx.fillRect(o.x - 7, o.y - 17, 14, 2);
      ctx.fillStyle = "#17142a"; ctx.fillRect(o.x - 5, o.y - 14, 10, 5);
      ctx.fillStyle = "#8ee6a8"; ctx.fillRect(o.x - 3, o.y - 12, 3, 2);
      ctx.fillStyle = "#ffd166"; ctx.fillRect(o.x + 1, o.y - 12, 2, 2);
    } else if (o.kind === "bin") {
      ctx.beginPath(); ctx.ellipse(o.x + 1, o.y + 2, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2b2940"; ctx.fillRect(o.x - 5, o.y - 13, 10, 14);
      ctx.fillStyle = "#3f3a59"; ctx.fillRect(o.x - 3, o.y - 11, 2, 10); ctx.fillRect(o.x + 1, o.y - 11, 2, 10);
      ctx.fillStyle = "#5c547a"; ctx.fillRect(o.x - 6, o.y - 14, 12, 3);
    }
  }

  function drawBridges(minX, maxX, maxY) {
    if (maxY < CANAL_Y - 36) return;
    for (const br of BRIDGES) {
      if (br.x + br.w < minX - 18 || br.x > maxX + 18) continue;
      // Soft dark water-tunnel shadow on either side of bridge span
      ctx.fillStyle = "rgba(5, 4, 14, 0.42)";
      ctx.fillRect(br.x - 12, CANAL_Y + 4, br.w + 24, br.h - 32);
      // The former bridge stubs are public fishing and lookout decks.
      ctx.fillStyle = br.walkway ? "#503a41" : "#1b172d";
      ctx.fillRect(br.x, br.y, br.w, br.h);
      if (br.walkway) {
        for (let y = br.y + 8; y < br.y + br.h; y += 14) {
          ctx.fillStyle = y % 4 ? "#9b6d58" : "#77534d";
          ctx.fillRect(br.x + 3, y, br.w - 6, 2);
        }
        ctx.fillStyle = "#bd8868";
        ctx.fillRect(br.x - 4, br.y + br.h - 11, br.w + 8, 11);
      }
      // Side concrete parapets with railing posts & warm periodic deck lamps
      ctx.fillStyle = "#4d456b";
      ctx.fillRect(br.x - 9, br.y, 11, br.h); ctx.fillRect(br.x + br.w - 2, br.y, 11, br.h);
      ctx.fillStyle = "#7c7599";
      for (let py = br.y + 18; py < br.y + br.h - 14; py += 68) {
        ctx.fillRect(br.x - 10, py, 12, 3);
        ctx.fillRect(br.x + br.w - 2, py, 12, 3);
        if (!state.eco && py % 136 === 18) {
          ctx.drawImage(gfx.getGlow("#ffd996"), br.x - 24, py - 20, 40, 40);
          ctx.drawImage(gfx.getGlow("#ffd996"), br.x + br.w - 16, py - 20, 40, 40);
        }
      }
      // Subtle transverse expansion joints on vehicle bridges
      if (!br.walkway) {
        ctx.fillStyle = "rgba(8, 6, 18, 0.35)";
        for (let jy = br.y + 92; jy < br.y + br.h - 24; jy += 120) ctx.fillRect(br.x + 2, jy, br.w - 4, 2);
      }
      // Dashed center road stripe
      if (!br.walkway) {
        ctx.strokeStyle = "rgba(249,232,175,0.28)"; ctx.setLineDash([18, 18]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(br.x + br.w / 2, br.y);
        ctx.lineTo(br.x + br.w / 2, br.y + br.h); ctx.stroke(); ctx.setLineDash([]);
      }
      // Cyan canal clearance lights + subtle shimmering water reflections along bridge edges!
      ctx.fillStyle = "rgba(121, 216, 240, 0.52)";
      ctx.fillRect(br.x - 10, CANAL_Y + 8, 4, 8);
      ctx.fillRect(br.x + br.w + 6, CANAL_Y + 8, 4, 8);
      ctx.fillRect(br.x - 10, br.y + br.h - 24, 4, 8);
      ctx.fillRect(br.x + br.w + 6, br.y + br.h - 24, 4, 8);
      ctx.fillStyle = "rgba(121, 216, 240, 0.14)";
      ctx.fillRect(br.x - 16, CANAL_Y + 18, 6, Math.min(80, br.h - 48));
      ctx.fillRect(br.x + br.w + 10, CANAL_Y + 18, 6, Math.min(80, br.h - 48));
    }
  }

  function renderCanalWater(now, kick, minX, maxX, minY, maxY) {
    const wx0 = Math.max(WORLD.minX || 0, minX), wx1 = Math.min(WORLD.w, maxX);
    if (minY < (W.terrain.maxShoreY || CANAL_Y) + 42) {
      ctx.beginPath();
      const swell = 9 + Math.sin(now * 2) * 3;
      for (let x = Math.floor(wx0 / 24) * 24; x <= wx1 + 24; x += 24) {
        ctx.lineTo(x, W.terrain.southShoreY(x) + swell);
      }
      ctx.strokeStyle = "#b9e0e03b"; ctx.lineWidth = 2.5; ctx.stroke();
    }
    const xStart = Math.max(WORLD.minX || 0, Math.floor(minX / 96) * 96), xEnd = Math.min(WORLD.w, maxX + 96);
    const colors = ["#ff85bc", "#79d8f0", "#f5b17c", "#91adff", "#d4ee91"];
    const firstStripe = Math.max(0, Math.ceil((minY - CANAL_Y - 34) / 140));
    const lastStripe = Math.min(Math.floor((WORLD.h - CANAL_Y - 48) / 140),
      Math.floor((maxY - CANAL_Y - 28) / 140));
    for (let x = xStart; x < xEnd; x += 96) {
      if (BRIDGES.some((br) => x > br.x - 10 && x < br.x + br.w + 10) ||
          (x > PIER.x - 10 && x < PIER.x + PIER.w + 10) ||
          (x > WEST_PIER.x - 10 && x < WEST_PIER.x + WEST_PIER.w + 10)) continue;
      const col = colors[Math.abs((x / 96) | 0) % colors.length];
      for (let i = firstStripe; i <= lastStripe; i++) {
        const y = CANAL_Y + 28 + i * 140;
        if (!isWaterCell(x + 12, y)) continue;
        const fade = Math.min(i, 8);
        if (y > WORLD.h - 20) break;
        const w = 36 + Math.sin(now * 1.8 + x * 0.02 + i) * 18 + kick * 12;
        const ox = Math.sin(now * 1.3 + i * 1.1) * 12;
        ctx.fillStyle = gfx.rgba(col, 0.15 - fade * 0.014); ctx.fillRect(x + ox - w * 0.25, y, w, 5);
        ctx.fillStyle = gfx.rgba(col, 0.23 - fade * 0.022); ctx.fillRect(x + ox, y + 1, w * 0.55, 2.5);
      }
    }
    // Subtle animated sun/moon diamond sparkles across open harbor water
    if (!reduceMotion && !state.eco) {
      ctx.fillStyle = "rgba(225, 248, 255, 0.38)";
      const spY0 = Math.max(CANAL_Y + 48, Math.floor(minY / 96) * 96);
      for (let sy = spY0; sy < Math.min(WORLD.h - 28, maxY); sy += 96) {
        for (let sx = xStart; sx < xEnd; sx += 96) {
          const phase = Math.sin(now * 2.4 + sx * 0.017 + sy * 0.023);
          if (phase < 0.72 || !isWaterCell(sx, sy)) continue;
          const sz = (phase - 0.72) * 14;
          ctx.fillRect(sx - sz, sy - 1, sz * 2, 2);
          ctx.fillRect(sx - 1, sy - sz * 0.6, 2, sz * 1.2);
        }
      }
    }
    for (const bt of BOATS) {
      const bx = bt.x + (bt.ox || 0), by = bt.y + (bt.oy || 0);
      if (bx + 40 < minX || bx - 40 > maxX) continue;
      const bob = Math.sin(now * 1.7 + bt.x * 0.03) * 3;
      if (!reduceMotion) {
        const wr = 24 + ((now * 12 + bt.x * 0.1) % 14);
        ctx.strokeStyle = `rgba(184, 244, 255, ${0.24 * (1 - (wr - 24) / 14)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(bx, by + bob + 2, wr * 1.15, wr * 0.62, bt.angle, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.save(); ctx.translate(bx, by + bob); ctx.rotate(bt.angle + Math.sin(now * 1.1 + bt.x) * 0.03);
      ctx.drawImage(CityArt.vehicle("boat",bt.c),-29,-17,58,34);
      ctx.restore();
    }
  }

  function drawWestCargoShips(minX, maxX, minY, maxY) {
    // 3 large ocean container freighters cleanly berthed around West Cargo Pier (ZERO overlap with West Dock Bridge 1156..1284!)
    const ships = [
      { x: 615, y: 4520, angle: 0, w: 168, h: 292, bounds: [520, 710, 4360, 4680] },
      { x: 890, y: 4655, angle: Math.PI / 2, w: 160, h: 296, bounds: [730, 1050, 4565, 4745] },
      { x: 1520, y: 4495, angle: Math.PI / 2, w: 168, h: 312, bounds: [1355, 1685, 4400, 4590] },
    ];
    const moorings = [
      [[780, 4375, 686, 4425], [780, 4495, 686, 4575]],
      [[810, 4505, 810, 4585], [970, 4505, 970, 4585]],
      [[1415, 4305, 1415, 4425], [1615, 4305, 1615, 4425]],
    ];
    const now = performance.now() / 1000;
    for (let i = 0; i < ships.length; i++) {
      const ship = ships[i];
      const [left, right, top, bottom] = ship.bounds;
      if (right < minX - 40 || left > maxX + 40 || bottom < minY - 40 || top > maxY + 40) continue;
      for (const [x1, y1, x2, y2] of moorings[i]) {
        ctx.strokeStyle = "#1a1625"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo((x1 + x2) / 2, (y1 + y2) / 2 + 4); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = "#d6b17e"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo((x1 + x2) / 2, (y1 + y2) / 2 + 4); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = "#f0d19a"; ctx.fillRect(x1 - 3, y1 - 3, 6, 6);
      }
      const swell = reduceMotion ? 0 : Math.sin(now * 1.15 + i * 2.1) * 2.4;
      ctx.save(); ctx.translate(ship.x, ship.y + swell); ctx.rotate(ship.angle);
      const lapR = reduceMotion ? 0 : Math.sin(now * 2.1 + i) * 4;
      ctx.strokeStyle = "rgba(184, 244, 255, 0.28)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, ship.w * 0.52 + lapR, ship.h * 0.51 + lapR * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.26; ctx.fillStyle = "#071423";
      ctx.beginPath(); ctx.ellipse(5, 6, ship.w * 0.53, ship.h * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.drawImage(CityArt.cargoShip(), -ship.w / 2, -ship.h / 2, ship.w, ship.h);
      // Live masthead strobe & port/starboard navigation lamps
      if (!state.eco) {
        const blink = Math.sin(now * 3.8 + i) > 0.25 ? 1 : 0.3;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(gfx.getGlow("#ff5c5c"), -ship.w * 0.34 - 16, -ship.h * 0.22 - 16, 32, 32);
        ctx.drawImage(gfx.getGlow("#6df2a4"), ship.w * 0.34 - 16, -ship.h * 0.22 - 16, 32, 32);
        ctx.globalAlpha = blink;
        ctx.drawImage(gfx.getGlow("#ffe29a"), -22, ship.h * 0.2 - 22, 44, 44);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  function drawMiniCassette(x, y, color, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = "#f7eed7"; ctx.fillRect(-13, -8, 26, 16);
    ctx.strokeStyle = "#0b0816"; ctx.lineWidth = 1.4; ctx.strokeRect(-13, -8, 26, 16);
    ctx.fillStyle = color; ctx.fillRect(-11, -6, 22, 5);
    ctx.fillStyle = "#292238"; ctx.beginPath(); ctx.arc(-5, 3, 2.5, 0, Math.PI * 2); ctx.arc(5, 3, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const roomDrawables = new WeakMap();

  function interiorDrawables(room) {
    if (!roomDrawables.has(room)) {
      const furniture = room.props.map((prop) => ({ y: prop.y + prop.h, prop }));
      const exhibits = (room.exhibits || []).map((item) => ({ y: item.y, item }));
      const evidence = clues.filter((clue) => clue.interiorId === room.id && !clue.cabinet && !clue.source)
        .map((item) => ({ y: item.y, item, clue: true }));
      const questObjects = QUESTS.flatMap((quest) => quest.steps
        .filter((step) => step.interiorId === room.id && (step.art || step.type === "roomBattle"))
        .map((step) => ({ y: step.y, item: step, color: quest.itemColor, quest })));
      const drawables = [...furniture, ...exhibits, ...evidence, ...questObjects];
      drawables.sort((a, b) => a.y - b.y);
      roomDrawables.set(room, drawables);
    }
    return roomDrawables.get(room);
  }

  function renderInterior(room, now, kick, beatPhase) {
    const scale = Math.min(1.25, (vw - 36) / room.w, Math.max(0.25, (vh - 148) / room.h));
    const art = window.CityInteriors;
    ctx.save();
    ctx.translate(vw / 2, vh / 2 - 6);
    ctx.scale(scale, scale);
    ctx.translate(-room.w / 2, -room.h / 2);
    ctx.fillStyle = "#0d0a19aa";
    ctx.fillRect(-9, -9, room.w + 18, room.h + 21);
    ctx.drawImage(art.backdrop(room), 0, 0);
    ctx.font = "700 11px monospace";
    ctx.fillStyle = room.color;
    ctx.textAlign = "left";
    ctx.fillText(room.name, 36, 40, 144);

    const guide = evidenceGuides.find(({ clue }) => clue.interiorId === room.id);
    let beforePlayer = true;
    for (const entry of interiorDrawables(room)) {
      if (beforePlayer && entry.y > inPlayer.y) {
        drawInteriorPlayer(beatPhase);
        beforePlayer = false;
      }
      if (entry.prop) {
        art.drawFurniture(ctx, room, entry.prop);
        if (guide?.clue.cabinet && entry.prop.game === "tape-runner") {
          drawEvidencePin(entry.prop.x + entry.prop.w / 2, entry.prop.y - 6, guide.c);
        }
        continue;
      }
      const { item, quest } = entry;
      const active = entry.clue ? !state.evidence[item.id] || activeStep(item.quest)?.step.type === "decode"
        : quest && activeStep(quest)?.step === item;
      // Equipment stays in place. A quest document appears when its step is active.
      if (quest && !active && (item.art === "paper" || item.type === "roomBattle" || item.label === "Master oscillator")) continue;
      if (item.type === "roomBattle") {
        if (item.portrait === "mute") window.CityFinale.drawInspector(ctx, CityArt, item);
        else drawStandingCharacter(item.x, item.y, { coat: "#453344", accent: "#ffbd59", hair: "#2e1c2a" });
        ctx.fillStyle = "#ffddac"; ctx.textAlign = "center"; ctx.font = "700 12px sans-serif";
        ctx.fillText(item.actor, item.x, item.y - 60);
        continue;
      }
      const color = entry.color || room.color;
      if (active || nearby?.target === item) {
        ctx.globalAlpha = reduceMotion ? 0.35 : 0.35 + kick * 0.22;
        ctx.drawImage(gfx.getGlow(color), item.x - 43, item.y - 61, 86, 86);
        ctx.globalAlpha = 1;
      }
      art.drawObject(ctx, item.art, item.x, item.y, color);
      if (guide?.clue.source === "exhibit" && room.exhibits?.[0] === item) {
        drawEvidencePin(item.x, item.y - 45, guide.c);
      }
      if (active) {
        ctx.font = "700 11px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = color;
        ctx.fillText("▼", item.x, item.y - 45 + (reduceMotion ? 0 : Math.sin(now * 4) * 2));
      }
    }
    if (beforePlayer) drawInteriorPlayer(beatPhase);
    // Exit guidance beacon: gently pulse EXIT when no active uncompleted step remains inside this room!
    const roomHasActive = QUESTS.some((q) => {
      const a = activeStep(q);
      if (!a) return false;
      if (a.step.interiorId === room.id) return true;
      if (a.step.clues?.some((cl) => cl.interiorId === room.id && !clueFound(cl))) return true;
      return false;
    });
    if (!roomHasActive) {
      const ex = room.exit.x, ey = room.exit.y - 38 + (reduceMotion ? 0 : Math.sin(now * 4.5) * 3);
      ctx.font = "800 10px 'Fredoka', ui-rounded, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#140e21"; ctx.lineWidth = 3;
      ctx.strokeText("EXIT ↓", ex, ey);
      ctx.fillStyle = room.color;
      ctx.fillText("EXIT ↓", ex, ey);
    }
    // Floating warm dust motes drifting across sunlit interior light pools!
    if (!reduceMotion && !state.eco) {
      ctx.fillStyle = "rgba(255, 236, 194, 0.55)";
      for (let i = 0; i < 14; i++) {
        const mx = (i * 83 + now * (8 + (i % 4) * 2)) % (room.w - 60) + 30;
        const my = (i * 59 + Math.sin(now * 0.9 + i) * 18) % (room.h - 100) + 60;
        ctx.globalAlpha = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(now * 2 + i * 1.7));
        ctx.fillRect(mx, my, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Lightweight radial speed lines during Neon Cruiser turbo boost!
    if (vehicle === "car" && playerCar.boost > 0 && !state.eco && !reduceMotion) {
      const strength = Math.min(1, playerCar.boost / (playerCar.boostMax || 0.55));
      ctx.save();
      ctx.strokeStyle = playerCar.syncBoost ? "rgba(121,242,230,0.34)" : "rgba(255,215,120,0.28)";
      ctx.lineWidth = 2;
      const cxS = vw / 2, cyS = vh / 2;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + Math.sin(now * 14 + i) * 0.08;
        const r0 = Math.min(vw, vh) * (0.34 + (i % 3) * 0.04);
        const r1 = r0 + 48 + strength * 58;
        ctx.beginPath();
        ctx.moveTo(cxS + Math.cos(ang) * r0, cyS + Math.sin(ang) * r0);
        ctx.lineTo(cxS + Math.cos(ang) * r1, cyS + Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Note: drawImage stretches half/quarter-res postOverlay seamlessly for zero visual loss & minimal RAM!
    gfx.drawThresholdBloom(ctx, canvas, vw, vh);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(gfx.getPostOverlay(vw, vh), 0, 0, vw, vh);
    ctx.imageSmoothingEnabled = false;
  }

  function drawInteriorPlayer(beatPhase) {
    const moving = Math.hypot(inPlayer.vx, inPlayer.vy) > 12;
    drawStandingCharacter(inPlayer.x, inPlayer.y, {
      coat: "#f9f0db", accent: state.shimmer ? "#91e9ed" : "#ff85bc", hair: "#1a142d", headphones: true,
      bob: moving ? Math.abs(Math.sin(inPlayer.walkPhase)) * -2 : Math.sin(beatPhase * Math.PI * 2) * 1.2 * musicPulseScale(),
      walk: moving ? inPlayer.walkPhase : 0,
      back: Math.sin(inPlayer.facing) < -0.6,
      dir: Math.cos(inPlayer.facing) >= 0 ? 1 : -1,
    });
  }

  function drawEvidencePin(x, y, color) {
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#171022";
    ctx.strokeText("▼", x, y);
    ctx.fillStyle = color;
    ctx.fillText("▼", x, y);
  }

  let jamTipShown = false;
  function renderCompassPips(zoom) {
    const targets = [];
    const objective = challenge ? challenges.target(challenge) : null;
    let guide = null;
    const recRelay = capturedCount() < STEM_DISTRICTS.length ? STEM_DISTRICTS.find((d) => !state.captured[d.stem]) : null;
    if (objective) {
      const oc = challenge.kind === "bus" ? challenges.busColor
        : challenge.kind === "car-race" ? challenges.carRaceColor
        : challenge.kind === "boat-race" ? challenges.boatRaceColor
        : challenges.buoyColor;
      targets.push({ ...objective, c: oc });
    } else if (waypoint) {
      targets.push({ ...waypoint, c: "#fff2ab" });
    } else if (evidenceGuides.length) {
      let best = Infinity;
      for (const candidate of evidenceGuides) {
        const distance = Math.hypot(player.x - candidate.x, player.y - candidate.y);
        if (distance < best) { best = distance; guide = candidate; }
      }
      targets.push(guide);
    } else if (capturedCount() < STEM_DISTRICTS.length) {
      for (const d of STEM_DISTRICTS) {
        if (!state.captured[d.stem]) {
          targets.push({ x: d.booth.x, y: d.booth.y, c: d.color, num: String(d.index + 1), primary: recRelay?.stem === d.stem });
        }
      }
    } else if (!state.broadcasted) {
      targets.push({ x: TOWER.x, y: TOWER.y, c: "#ff85bc", primary: true });
    }
    const pad = 42, minY = 66, maxY = vh - 86;
    const now = performance.now() / 1000;
    for (const t of targets) {
      const sx = (t.x - cam.x) * zoom + vw / 2, sy = (t.y - cam.y) * zoom + vh / 2;
      if (sx > pad && sx < vw - pad && sy > minY && sy < maxY) {
        if (t === guide) {
          drawEvidencePin(sx, sy - 32, t.c);
        } else if (!objective && waypoint && Math.hypot(player.x - t.x, player.y - t.y) > 70) {
          ctx.font = "bold 12px 'Fredoka', 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = t.c;
          ctx.fillText("▼", sx, sy - 28);
        }
        continue;
      }
      const angle = Math.atan2(sy - vh / 2, sx - vw / 2);
      const ex = Math.max(pad, Math.min(vw - pad, vw / 2 + Math.cos(angle) * (vw / 2 - pad)));
      const ey = Math.max(minY, Math.min(maxY, vh / 2 + Math.sin(angle) * (vh / 2 - pad)));
      ctx.save(); ctx.translate(ex, ey);
      if (t.primary && !reduceMotion) {
        const pr = 11 + Math.sin(now * 5) * 3;
        ctx.strokeStyle = t.c; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.rotate(angle);
      const sz = t.primary ? 11.5 : 9;
      ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath();
      if (t === guide || t.primary) { ctx.strokeStyle = "#171022"; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.fillStyle = t.c; ctx.fill();
      ctx.restore();
      if (t.num) {
        ctx.font = "800 9.5px 'Fredoka', ui-rounded, sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#140e21"; ctx.lineWidth = 3;
        const lx = ex - Math.cos(angle) * 16, ly = ey - Math.sin(angle) * 14 + 3;
        ctx.strokeText(t.num, lx, ly);
        ctx.fillStyle = t.c;
        ctx.fillText(t.num, lx, ly);
      }
    }
  }

  const markerGroups = {
    landmark: "Places", quest: "Active quests", relay: "Relays",
    subway: "Subway stations", ferry: "Ferry stops", tape: "Field tapes", vehicle: "Vehicles",
  };

  function getMapMarkers() {
    const markers = [];
    function add(id, type, position, label, color, extra = {}) {
      markers.push({ id, type, x: position.x, y: position.y, label, color, ...extra });
    }

    add("spire", "landmark", TOWER, "00.00 FM Spire", "#fff2ab");
    const arcadeDoor = questForStem("arp").door;
    add("tape-runner", "landmark", arcadeDoor, "Tape Runner · Sky Arcade", "#d4ee91",
      { detail: "Play the green cabinet inside Sky Arcade." });
    if (state.broadcasted && !state.hasJetpack && gearShop) {
      add("jetpack-shop", "landmark", gearShop.door, "Jetpack · Air & Sole", "#79d8f0",
        { detail: "Visit Air & Sole to collect your postgame jetpack." });
    }
    for (const place of LANDMARKS) {
      const done = !!state.landmarks[place.id];
      const island = ISLANDS.find((item) => !item.bridgeW && place.x >= item.x &&
        place.x <= item.x + item.w && place.y >= item.y && place.y <= item.y + item.h);
      const access = island ? " Take the ferry or use the Harbor Launch." : "";
      add(place.id, "landmark", place, place.label, place.color, {
        done, detail: done ? place.note : "Visit this place to add it to the field log." + access,
      });
    }
    for (const relay of STEM_DISTRICTS) {
      const done = !!state.captured[relay.stem];
      add(`relay-${relay.stem}`, "relay", relay.booth, `${relay.index + 1} · ${relay.name} · ${relay.label}`, relay.color, {
        done, number: relay.index + 1,
        detail: done ? "Track ready." : isRelayPowered(relay.stem) ? "Ready to tune." : "Relay offline.",
      });
    }
    for (const quest of QUESTS) {
      const active = activeStep(quest);
      if (!active) continue;
      const { step } = active;
      if (step.type === "recovery") {
        const entry = harborRecoveries.find((item) => item.recovery === step);
        add(`quest-${quest.stem}`, "quest", entry.float, step.hint, quest.itemColor, { travelable: false });
        add(`launch-${quest.stem}`, "quest", entry.step, "Borrow the recovery launch", quest.itemColor);
        continue;
      }
      if (step.type === "investigation") {
        for (const clue of step.clues) {
          const position = cluePosition(clue);
          if (!clueFound(clue) && position) add(clue.id, "quest", position, clue.where, quest.itemColor);
        }
        continue;
      }
      const isChallenge = step.type === "challenge";
      const target = isChallenge && challenge?.entry.step === step ? challenges.target(challenge) : null;
      const awaitingTube = quest === tubeRace.quest && state.tubeAtFinish;
      const point = awaitingTube ? tubeCrate : isChallenge || step.type === "outdoor" ? target || step
        : step.interiorId ? DOORS.find((door) => door.interiorId === step.interiorId)?.door
        : step.type === "posters"
          ? bureau.POSTERS.filter((p) => !state.posters[p.id]).sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0]
          : step.npc
            ? NPCS.find((npc) => npc.name === step.npc)
            : QUESTS.find((item) => item.interiorId === step.interiorId)?.door;
      if (point) add(`quest-${quest.stem}`, "quest", point,
        awaitingTube ? "Collect the Vintage Tube" : target?.stop || step.hint, quest.itemColor);
    }
    for (const entry of challengeEntries) {
      if (!canStartChallenge(entry) || activeStep(entry.quest)?.idx === entry.index) continue;
      add(`practice-${entry.step.kind}`, "landmark", entry.step, `Practice ${entry.step.label}`, entry.quest.itemColor);
    }
    if (challenge) {
      const next = challenges.target(challenge);
      const questId = `quest-${challenge.entry.quest.stem}`;
      if (next && !markers.some((marker) => marker.id === questId)) {
        add("active-challenge", "quest", next, next.stop || "Next buoy gate", challenge.entry.quest.itemColor, { pinnable: false });
      }
      if (challenge.kind === "bus") {
        add("night-bus", "vehicle", challenge.bus, "Night bus", challenges.busColor, { pinnable: false });
      }
      if (challenge.rival) {
        add("race-rival", "vehicle", challenge.rival, challenge.rival.name, "#ffbd59", { pinnable: false });
      }
    }
    for (const station of SUBWAY_PORTALS) {
      const visited = !!state.visitedStops[station.id];
      add(station.id, "subway", station, visited ? station.name : "Undiscovered stop", visited ? "#a9c5ff" : "#6c6e85",
        { visited, detail: visited ? "Visited subway stop — available for fast travel." : "Visit this station to unlock fast travel." });
    }
    for (const stop of FERRY_STOPS) {
      const visited = !!state.visitedStops[stop.id];
      add(stop.id, "ferry", stop, visited ? stop.name + " ferry" : "Undiscovered ferry", visited ? "#81ded8" : "#6c6e85",
        { visited, detail: visited ? "Visited ferry dock — available for fast travel." : "Visit this dock to unlock fast travel." });
    }
    for (const tape of FIELD_TAPES) {
      add(tape.id, "tape", tape, tape.label, tape.color,
        { done: !!state.tapes[tape.id], detail: state.tapes[tape.id] ? "Tape found." : "Look for a cassette at this location." });
    }
    add("car", "vehicle", playerCar, "Neon Cruiser", "#ff91bc");
    add("boat", "vehicle", playerBoat, "Harbor Launch", "#79d8f0");
    if (!state.broadcasted) {
      for (const u of bureauState.units) {
        add(`bureau-${u.def.id}`, "bureau", u, `${u.def.name} (Bureau)`, u.def.color, {
          pinnable: false, angle: u.scanAngle ?? u.angle, alert: !!u.alert, kind: u.def.kind, pingRadius: u.def.pingRadius,
        });
      }
    }
    return markers;
  }

  function updateWaypoint(markers) {
    waypoint = state.waypoint ? (markers || getMapMarkers()).find((item) => item.id === state.waypoint) || null : null;
  }

  function renderMinimap(now) {
    mapDirty = false;
    lastMapFrame = now;
    mapX = player.x; mapY = player.y; mapHeading = player.facing;
    const markers = getMapMarkers();
    updateWaypoint(markers);
    const caption = $("radar-destination");
    const name = waypoint?.label || (hasGlobalFastTravel() ? "Fast travel" : "Open map");
    if (caption.textContent !== name) caption.textContent = name;
    cityMap.draw(miniCanvas, cityMap.view(miniCanvas, player, vehicle ? 2800 : 2010), { player, markers, waypoint });
  }

  function renderAtlas() {
    const selected = atlasMarkers.find((marker) => marker.id === atlasDestination.value);
    const width = atlasZoom ? (WORLD.w - (WORLD.minX || 0)) / 1.75 : (WORLD.w - (WORLD.minX || 0));
    const view = cityMap.view(atlasCanvas, selected || player, width);
    atlasHits = cityMap.draw(atlasCanvas, view, {
      player, waypoint, markers: atlasMarkers, atlas: true, filter: $("atlas-layer").value,
    });
    $("atlas-pin").disabled = !selected || selected.pinnable === false;
    $("atlas-clear").disabled = !waypoint;
    const travelBtn = $("atlas-travel");
    const unlocked = hasGlobalFastTravel();
    travelBtn.hidden = !unlocked;
    travelBtn.disabled = !unlocked || !selected || selected.travelable === false || !!challenge;
    const travelNote = unlocked
      ? (challenge ? " Leave active challenge to fast travel." : " Fast travel unlocked!")
      : " Connect all 6 relays to unlock map fast travel.";
    $("atlas-detail").textContent = selected
      ? `${selected.detail || markerGroups[selected.type]}${selected.id === waypoint?.id ? " Waypoint set." : ""}${unlocked && !challenge ? " Ready to fast travel." : ""}`
      : `Select a marker or a destination. Set a waypoint to see its direction during travel.${travelNote}`;
  }

  function refreshAtlasDestinations() {
    atlasMarkers = getMapMarkers();
    updateWaypoint(atlasMarkers);
    atlasDestination.replaceChildren(new Option("Choose a destination", ""));
    for (const [type, label] of Object.entries(markerGroups)) {
      const group = document.createElement("optgroup");
      group.label = label;
      for (const marker of atlasMarkers.filter((item) => item.type === type)) {
        // Only list visited subway/ferry destinations in the destination dropdown!
        if ((type === "subway" || type === "ferry") && !marker.visited) continue;
        group.append(new Option(marker.label, marker.id));
      }
      if (group.children.length) atlasDestination.append(group);
    }
    atlasDestination.value = waypoint?.id || "";
  }

  function openAtlas() {
    if (mode !== "roam" || warpBusy) return;
    toggleHelp(false);
    refreshAtlasDestinations();
    $("atlas-location").textContent = currentDistrict(player.x, player.y).name;
    const found = LANDMARKS.filter((place) => state.landmarks[place.id]);
    const records = found.filter((place) => place.record);
    const totalRecords = LANDMARKS.filter((place) => place.record).length;
    $("field-log-title").textContent = `Field log · ${found.length}/${LANDMARKS.length} places · ${records.length}/${totalRecords} records`;
    const log = $("field-log-records");
    log.replaceChildren();
    for (const record of records) {
      const item = document.createElement("li");
      item.textContent = record.record;
      log.append(item);
    }
    if (!records.length) {
      const item = document.createElement("li");
      item.textContent = "Look for records at Copper Night Market, East Breakwater and Needle Island.";
      log.append(item);
    } else if (records.length === totalRecords) {
      const item = document.createElement("li");
      item.textContent = "The relay failures may be connected. Keep these records for the next broadcast.";
      log.append(item);
    }
    openTravelDialog(atlas);
    setAtlasTab(clueTab);
  }

  function renderClueBoard() {
    const quest = investigations.find((q) => q.stem === clueCase);
    $("relay-case").hidden = !quest;
    $("bureau-case").hidden = !!quest;
    for (const button of document.querySelectorAll(".clue-cases button")) {
      button.setAttribute("aria-pressed", String(button.id === "clue-case-" + clueCase));
    }
    if (quest) {
      renderRelayCase(quest);
      return;
    }
    clueHits = bureau.drawClueBoard($("clue-canvas"), state, selectedClueId);
    $("clue-count").textContent = `${bureau.clueCount(state)}/6 clues connected`;
    const sel = bureau.CLUES.find((c) => c.id === selectedClueId) || bureau.CLUES[0];
    const found = bureau.isClueFound(sel, state);
    $("clue-title").textContent = found ? sel.title : "Unknown lead";
    $("clue-where").textContent = found ? sel.where : "Undiscovered";
    $("clue-body").textContent = found ? sel.summary : sel.hint;
  }

  function drawBearings(investigation) {
    const board = $("case-bearings");
    const g = board.getContext("2d");
    const x = (point) => 36 + (point.x + 1000) / 25;
    const y = (point) => 35 + point.y / 40;
    g.fillStyle = "#162334";
    g.fillRect(0, 0, board.width, board.height);
    g.strokeStyle = "#2d4052"; g.lineWidth = 1;
    for (let i = 20; i < board.width; i += 20) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, board.height); g.stroke();
    }
    for (let i = 20; i < board.height; i += 20) {
      g.beginPath(); g.moveTo(0, i); g.lineTo(board.width, i); g.stroke();
    }
    g.font = "700 13px sans-serif";
    g.textAlign = "center";
    // Plot each player-recorded compass ray straight across the chart (no answer spoiler!).
    for (const clue of investigation.clues.filter((item) => item.bearing)) {
      const deg = Number.isFinite(state.bearings[clue.id]) ? state.bearings[clue.id] : clue.targetDeg;
      const rad = deg * Math.PI / 180;
      const vx = Math.cos(rad) / 25, vy = Math.sin(rad) / 40;
      const len = Math.hypot(vx, vy) || 1;
      const sx = x(clue), sy = y(clue);
      g.strokeStyle = "#9be2e4"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(sx, sy);
      g.lineTo(sx + (vx / len) * 800, sy + (vy / len) * 800);
      g.stroke();
      g.fillStyle = "#9be2e4";
      g.beginPath(); g.arc(sx, sy, 4.5, 0, Math.PI * 2); g.fill();
      g.fillText(`${Math.round(deg)}°`, sx, sy - 10);
    }
    for (const option of investigation.deduction.options) {
      g.strokeStyle = "#ffd49a";
      g.lineWidth = 1.8;
      g.beginPath(); g.arc(x(option), y(option), 8, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#ffd49a"; g.textAlign = x(option) > board.width - 75 ? "right" : "center";
      g.fillText(option.label, x(option), y(option) + 24);
    }
  }

  function addCaseAction(label, action) {
    const button = document.createElement("button");
    button.type = "button"; button.className = "chip btn-chip"; button.textContent = label;
    button.addEventListener("click", action);
    $("case-actions").append(button);
    return button;
  }

  function renderRelayCase(quest) {
    const investigation = quest.steps[0];
    $("relay-case").querySelectorAll(".salvage-gauges").forEach((n) => n.remove());
    const reqTotal = coreClues(quest).length;
    const count = clueCount(quest);
    const optCount = optionalClueCount(quest);
    const ready = count >= reqTotal;
    if (ready && !investigation.deduction && !investigation.mirrors && activeStep(quest)?.step === investigation) {
      advanceQuest(quest, null, null, true);
      refreshAtlasDestinations();
    }
    $("case-title").textContent = investigation.title || "The Missing Vintage Tube";
    $("case-clue-count").textContent = optCount
      ? `${count}/${reqTotal} core · +${optCount} optional`
      : `${count}/${reqTotal} pieces of evidence`;
    $("case-evidence").replaceChildren(...investigation.clues.map((clue) => {
      const found = clueFound(clue);
      const card = document.createElement("li");
      const title = document.createElement("strong");
      const place = document.createElement("small");
      const details = document.createElement("p");
      card.dataset.found = String(found);
      if (clue.optional) card.dataset.optional = "true";
      title.textContent = found ? clue.label : (clue.optional ? "Optional lead" : "Search for evidence");
      place.textContent = clue.where;
      details.textContent = found ? clue.note : clue.prompt + ".";
      card.append(title, place, details);
      return card;
    }));
    const step = activeStep(quest)?.step;
    const onRun = step?.type === "challenge";
    const leadObjective = quest === leadQuest && step && step !== investigation;
    const recovery = step?.type === "recovery";
    const recovered = state.quests[quest.stem] === "hasItem" || isRelayPowered(quest.stem);
    const deduction = ready && step === investigation && investigation.deduction;
    const salvage = recovery && openSalvage && step.sequence;
    const decoder = step?.type === "decode";
    const optics = ready && step === investigation && investigation.mirrors;
    const needsTube = quest === chordsQuest && state.tubeAtFinish;
    $("case-lead-title").textContent = salvage || decoder ? step.title : recovered
      ? (quest.stem === "arp" ? "Relay key rebuilt" : "Equipment recovered")
      : onRun ? investigation.lead || "Connection found · West Cargo Impound"
      : optics ? "Align the Mirror Court mirrors" : deduction ? deduction.title || "Triangulate the signal"
      : recovery ? "Recovery site marked" : "Next step";
    $("case-lead-text").textContent = salvage || (decoder && openDecoder) ? step.instruction
      : decoder ? step.hint + "."
      : leadObjective ? step.hint + "."
      : recovered && quest.stem === "arp" ? (isRelayPowered("arp")
        ? "The bus carried a timed order to put all six relays under one Bureau controller."
        : "The key contains an order to switch all six relays to Bureau control. Take it to Pix.")
      : recovered ? `${quest.itemName} recovered. ${isRelayPowered(quest.stem) ? "The relay is ready to tune." : "Return it to " + quest.npc + "."}`
      : needsTube ? "The crate is outside the impound gate. Collect it and return to Tumble."
      : onRun ? investigation.conclusion
      : recovery ? step.hint + ". Borrow a launch at the original pier if you are on land."
      : deduction ? deduction.prompt
      : optics ? "Turn the mirrors to send the beam to the receiver. Test each band."
      : step === investigation ? "Review the evidence to reveal the next objective." : `Talk to ${quest.npc} to start the investigation.`;
    $("case-track").textContent = leadObjective ? "Track the objective" : needsTube ? "Track the Vintage Tube" : recovery
      ? (vehicle === "boat" ? "Track the recovery site" : "Track the launch")
      : decoder ? "Track the sync terminal" : quest.stem === "arp" ? "Track the bus stop"
      : quest === chordsQuest ? "Track the pursuit" : "Track the launch";
    $("case-track").hidden = !onRun && !recovery && !decoder && !leadObjective;
    $("case-actions").replaceChildren();
    $("case-feedback").textContent = "";
    $("case-bearings").hidden = !deduction || !!deduction.title;
    $("case-mirrors").hidden = !optics;
    if (optics) renderMirrorControls(quest);
    if (decoder && openDecoder) renderDecoderControls(quest, step);
    if (deduction) {
      if (!deduction.title) drawBearings(investigation);
      for (const option of deduction.options) addCaseAction(option.label, () => {
        if (performance.now() < deductionCooldownUntil) {
          const left = Math.ceil((deductionCooldownUntil - performance.now()) / 1000);
          $("case-feedback").textContent = `Re-check the evidence before guessing again (${left}s).`;
          return;
        }
        if (option.label !== deduction.answer) {
          deductionCooldownUntil = performance.now() + 4000;
          $("case-feedback").textContent = deduction.title
            ? "Mismatch: neither the night ferry log nor the press notes point there. Re-read both cards (4s cooldown)."
            : `Not ${option.label}: follow the plotted compass rays from all three listening posts (4s cooldown).`;
          return;
        }
        deductionCooldownUntil = 0;
        advanceQuest(quest, null, null, true);
        refreshAtlasDestinations();
        renderRelayCase(quest);
      });
    }
    if (salvage) {
      const gaugeBar = document.createElement("div");
      gaugeBar.className = "salvage-gauges";
      salvage.forEach((stepName, i) => {
        const pill = document.createElement("span");
        pill.className = "salvage-pill";
        const ok = i < salvageInput.length;
        pill.dataset.ok = String(ok);
        pill.textContent = ok ? `${stepName} ✓` : `${stepName} · LOCKED`;
        gaugeBar.append(pill);
      });
      $("case-actions").before(gaugeBar);
      for (const control of step.controls) addCaseAction(control, () => {
        if (control !== salvage[salvageInput.length]) {
          salvageInput = [];
          gaugeBar.querySelectorAll(".salvage-pill").forEach((el, i) => {
            el.dataset.ok = "false"; el.textContent = `${salvage[i]} · LOCKED`;
          });
          $("case-feedback").textContent = state.evidence["bass-dispatch"]
            ? "Float reset — check East Breakwater's diagram (Vent → Clamp → Winch)."
            : "Float reset — bleed Pressure (Vent) before releasing Clamp and Winch.";
          return;
        }
        salvageInput.push(control);
        const pills = gaugeBar.querySelectorAll(".salvage-pill");
        if (pills[salvageInput.length - 1]) {
          pills[salvageInput.length - 1].dataset.ok = "true";
          pills[salvageInput.length - 1].textContent = `${control} ✓`;
        }
        if (salvageInput.length < salvage.length) {
          $("case-feedback").textContent = `${salvageInput.join(" · ")} · ${salvageInput.length}/${salvage.length}`;
          return;
        }
        openSalvage = false;
        gaugeBar.remove();
        advanceQuest(quest, player.x, player.y, true);
        refreshAtlasDestinations();
        renderRelayCase(quest);
        showDialogue("DJ STATIC", "The coil powered a Bureau transmitter. Take it back to Late Shift.", "dj");
      });
    }
  }

  function renderMirrorControls(quest) {
    const canvas = $("case-mirrors");
    const stage = window.CityOptics.stages[mirrorPass];
    const buttons = stage.mirrors.map((_, i) => addCaseAction("", () => {
      mirrorAngles[i] = !mirrorAngles[i];
      refresh();
    }));
    const send = addCaseAction(`Test ${stage.band.toLowerCase()} band`, () => {
      if (!window.CityOptics.trace(stage, mirrorAngles).connected) return;
      mirrorPass++;
      if (mirrorPass === window.CityOptics.stages.length) {
        mirrorPass = 0;
        mirrorAngles = [false, false, true];
        advanceQuest(quest, null, null, true);
        refreshAtlasDestinations();
      }
      renderRelayCase(quest);
    });
    function refresh() {
      const connected = window.CityOptics.draw(canvas, stage, mirrorAngles);
      buttons.forEach((button, i) => {
        button.textContent = `Mirror ${i + 1} ${mirrorAngles[i] ? "↘" : "↗"}`;
        button.setAttribute("aria-label", `Turn mirror ${i + 1}, now angled ${mirrorAngles[i] ? "down" : "up"}`);
      });
      send.disabled = !connected;
      $("case-feedback").textContent = `${stage.band} band (${mirrorPass + 1}/2) · ${connected ? "Beam reaches the receiver." : "Beam misses the receiver."}`;
    }
    refresh();
  }

  function renderDecoderControls(quest, step) {
    for (const control of step.controls) addCaseAction(control, () => {
      if (control !== step.sequence[decoderInput.length]) {
        decoderInput = [];
        $("case-feedback").textContent = "The key does not match. Check the bus symbol order (● → ◆ → ✦ → ▣) and try again.";
        return;
      }
      decoderInput.push(control);
      if (decoderInput.length < step.sequence.length) {
        $("case-feedback").textContent = decoderInput.join(" · ");
        return;
      }
      openDecoder = false;
      advanceQuest(quest, null, null, true);
      refreshAtlasDestinations();
      renderRelayCase(quest);
      showDialogue("Sync Terminal", "The key contains a timed order to switch all six relays to Bureau control.", "archive");
    });
  }

  function openClueBoard(caseId) {
    if (challenge || warpBusy || mode !== "roam") return;
    clueCase = caseId;
    clueTab = true;
    $("clue-notice").hidden = true;
    openAtlas();
  }

  function setAtlasTab(showClues) {
    clueTab = !!showClues;
    $("tab-atlas").setAttribute("aria-selected", String(!clueTab));
    $("tab-clues").setAttribute("aria-selected", String(clueTab));
    $("atlas-panel").hidden = clueTab;
    $("clue-panel").hidden = !clueTab;
    if (clueTab) renderClueBoard();
    else renderAtlas();
  }

  const vehicleDialog = $("vehicle-dialog");
  const vehiclePreviewCtx = $("vehicle-preview")?.getContext("2d") || null;
  if (vehiclePreviewCtx) vehiclePreviewCtx.imageSmoothingEnabled = false;
  let activeShopKind = "car";
  let activeShopTab = "tier";

  function customVehicleOpts(kind) {
    const isCar = kind === "car";
    const cat = CityArt.VEHICLE_CATALOG[kind];
    const maxTier = Math.min(3, Math.floor(capturedCount() / 2));
    const savedTier = Math.max(0, Math.min(3, Math.floor(state[isCar ? "carTier" : "boatTier"] || 0)));
    const tier = Math.min(savedTier, maxTier);
    const paint = cat.paints.some((p) => p.id === state[isCar ? "carPaint" : "boatPaint"]) ? state[isCar ? "carPaint" : "boatPaint"] : cat.paints[0].id;
    const design = cat.designs.some((d) => d.id === state[isCar ? "carDesign" : "boatDesign"]) ? state[isCar ? "carDesign" : "boatDesign"] : cat.designs[0].id;
    return { tier, paint, design };
  }

  function renderVehicleShop() {
    const kind = activeShopKind;
    const isCar = kind === "car";
    const cat = CityArt.VEHICLE_CATALOG[kind];
    const cap = capturedCount();
    const opts = customVehicleOpts(kind);
    const curTier = cat.tiers[opts.tier];
    const curPaint = cat.paints.find((p) => p.id === opts.paint) || cat.paints[0];
    const curDesign = cat.designs.find((d) => d.id === opts.design) || cat.designs[0];

    $("vehicle-title").textContent = cat.title;
    $("vehicle-eyebrow").textContent = isCar ? "00.00 FM / Neon Cruiser Bay" : "00.00 FM / Harbor Launch Drydock";
    $("vehicle-relays").textContent = `${cap}/${STEM_DISTRICTS.length} relays`;
    $("vehicle-loadout").textContent = `Tier ${curTier.id} · ${curTier.name} · ${curPaint.name} · ${curDesign.name}`;

    if (vehiclePreviewCtx) {
      vehiclePreviewCtx.clearRect(0, 0, 210, 130);
      vehiclePreviewCtx.imageSmoothingEnabled = false;
      vehiclePreviewCtx.drawImage(CityArt.customVehicle(kind, opts), 0, 0, 210, 130);
    }

    const showLook = activeShopTab === "look";
    $("veh-tab-tier").setAttribute("aria-selected", String(!showLook));
    $("veh-tab-look").setAttribute("aria-selected", String(showLook));
    $("veh-panel-tier").hidden = showLook;
    $("veh-panel-look").hidden = !showLook;

    const sparkCol = isCar ? "#ff85bc" : "#79d8f0";
    const tierKey = isCar ? "carTier" : "boatTier";
    const paintKey = isCar ? "carPaint" : "boatPaint";
    const designKey = isCar ? "carDesign" : "boatDesign";

    const tiersEl = $("veh-tiers");
    tiersEl.replaceChildren();
    for (const t of cat.tiers) {
      const unlocked = cap >= t.req;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "veh-card" + (opts.tier === t.id ? " selected" : "");
      btn.disabled = !unlocked;
      btn.innerHTML = `<strong>Tier ${t.id} · ${t.name}</strong><small>${t.stats}</small><small>${t.look}</small>` +
        (unlocked ? "" : `<small class="veh-req">Unlock at ${t.req} relays (${cap}/${t.req})</small>`);
      btn.addEventListener("click", () => {
        if (!unlocked) return;
        state[tierKey] = t.id;
        saveState();
        audio.fx("unlock");
        burstSparks(inPlayer.x, inPlayer.y, sparkCol, 18);
        renderVehicleShop();
        showToast(`${isCar ? "Cruiser" : "Launch"} set to Tier ${t.id}: ${t.name}`, 2.2);
      });
      tiersEl.append(btn);
    }

    const paintsEl = $("veh-paints");
    paintsEl.replaceChildren();
    for (const p of cat.paints) {
      const unlocked = cap >= p.req;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "veh-card" + (opts.paint === p.id ? " selected" : "");
      btn.disabled = !unlocked;
      btn.innerHTML = `<span class="veh-swatch-row"><i class="veh-dot" style="background:${p.body};border-color:${p.trim}"></i><strong>${p.name}</strong></span>` +
        (unlocked ? `<small>Ready</small>` : `<small class="veh-req">${p.req} relays (${cap}/${p.req})</small>`);
      btn.addEventListener("click", () => {
        if (!unlocked) return;
        state[paintKey] = p.id;
        saveState();
        audio.fx("toggle");
        burstSparks(inPlayer.x, inPlayer.y, p.trim, 14);
        renderVehicleShop();
      });
      paintsEl.append(btn);
    }

    const designsEl = $("veh-designs");
    designsEl.replaceChildren();
    for (const d of cat.designs) {
      const unlocked = cap >= d.req;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "veh-card" + (opts.design === d.id ? " selected" : "");
      btn.disabled = !unlocked;
      btn.innerHTML = `<strong>${d.name}</strong><small>${d.desc}</small>` +
        (unlocked ? "" : `<small class="veh-req">Unlock at ${d.req} relays (${cap}/${d.req})</small>`);
      btn.addEventListener("click", () => {
        if (!unlocked) return;
        state[designKey] = d.id;
        saveState();
        audio.fx("toggle");
        burstSparks(inPlayer.x, inPlayer.y, sparkCol, 14);
        renderVehicleShop();
      });
      designsEl.append(btn);
    }
  }

  function openVehicleShop(kind, initialTab = "tier") {
    activeShopKind = kind === "boat" ? "boat" : "car";
    activeShopTab = initialTab === "look" ? "look" : "tier";
    renderVehicleShop();
    openTravelDialog(vehicleDialog);
  }

  $("veh-tab-tier").addEventListener("click", () => { activeShopTab = "tier"; renderVehicleShop(); });
  $("veh-tab-look").addEventListener("click", () => { activeShopTab = "look"; renderVehicleShop(); });
  $("vehicle-close").addEventListener("click", () => vehicleDialog.close());
  $("atlas-close").addEventListener("click", () => atlas.close());
  $("transit-close").addEventListener("click", () => $("transit-dialog").close());
  for (const dialog of [atlas, $("transit-dialog"), vehicleDialog]) {
    dialog.addEventListener("close", () => {
      mode = "roam";
      if (dialog === atlas) {
        openSalvage = false;
        openDecoder = false;
      }
      if (dialogOpener?.isConnected && !warpBusy) dialogOpener.focus({ preventScroll: true });
      dialogOpener = null;
      mapDirty = true;
    });
  }

  function changeBusBand() {
    if (challenge?.kind !== "bus") return;
    challenge.band = 1 - challenge.band;
    challenge.lock = 0;
    audio.fx("toggle");
    updateChallengeHud();
  }

  $("bus-band").addEventListener("click", changeBusBand);
  $("atlas-layer").addEventListener("change", renderAtlas);
  $("tab-atlas").addEventListener("click", () => setAtlasTab(false));
  $("tab-clues").addEventListener("click", () => setAtlasTab(true));
  $("clue-notice-open").addEventListener("click", () => openClueBoard(clueNoticeCase));
  for (const caseId of [...investigations.map((q) => q.stem), "bureau"]) {
    $("clue-case-" + caseId).addEventListener("click", () => {
      clueCase = caseId;
      renderClueBoard();
    });
  }
  $("case-track").addEventListener("click", () => {
    const quest = questForStem(clueCase);
    state.waypoint = activeStep(quest)?.step.type === "recovery" && vehicle !== "boat"
      ? `launch-${clueCase}` : `quest-${clueCase}`;
    saveState();
    atlas.close();
  });
  $("clue-canvas").addEventListener("click", (event) => {
    const cc = $("clue-canvas"), bounds = cc.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * cc.width;
    const y = (event.clientY - bounds.top) / bounds.height * cc.height;
    for (const h of clueHits) {
      if (x >= h.rx && x <= h.rx + h.w && y >= h.ry && y <= h.ry + h.h) {
        selectedClueId = h.clue.id;
        renderClueBoard();
        break;
      }
    }
  });
  atlasDestination.addEventListener("change", renderAtlas);
  atlasCanvas.addEventListener("click", (event) => {
    const bounds = atlasCanvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * atlasCanvas.width;
    const y = (event.clientY - bounds.top) / bounds.height * atlasCanvas.height;
    const hitRadius = Math.max(14, 12 * atlasCanvas.width / bounds.width);
    let closest = hitRadius;
    let selection = null;
    for (const hit of atlasHits) {
      const distance = Math.hypot(hit.x - x, hit.y - y);
      if (distance < closest) {
        closest = distance;
        selection = hit.marker;
      }
    }
    if (selection) {
      atlasDestination.value = selection.id;
      renderAtlas();
    }
  });

  $("atlas-zoom").addEventListener("click", (event) => {
    atlasZoom = !atlasZoom;
    event.currentTarget.setAttribute("aria-pressed", String(atlasZoom));
    event.currentTarget.textContent = atlasZoom ? "Zoom out" : "Zoom in";
    renderAtlas();
  });
  $("atlas-pin").addEventListener("click", () => {
    state.waypoint = atlasDestination.value;
    saveState();
    if (waypoint) showToast(`Waypoint · ${waypoint.label}`, 2.5);
    renderAtlas();
  });
  $("atlas-travel").addEventListener("click", () => {
    const selected = atlasMarkers.find((marker) => marker.id === atlasDestination.value);
    if (selected && selected.travelable !== false) fastTravelToMarker(selected);
  });
  atlasCanvas.addEventListener("dblclick", (event) => {
    if (!hasGlobalFastTravel()) return;
    const bounds = atlasCanvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * atlasCanvas.width;
    const y = (event.clientY - bounds.top) / bounds.height * atlasCanvas.height;
    const hitRadius = Math.max(14, 12 * atlasCanvas.width / bounds.width);
    let closest = hitRadius;
    let selection = null;
    for (const hit of atlasHits) {
      const distance = Math.hypot(hit.x - x, hit.y - y);
      if (distance < closest) { closest = distance; selection = hit.marker; }
    }
    if (selection) fastTravelToMarker(selection);
  });
  $("atlas-clear").addEventListener("click", () => {
    state.waypoint = null;
    saveState();
    renderAtlas();
  });
  $("radar-visible").addEventListener("change", (event) => {
    minimapOpen = event.currentTarget.checked;
    updateRadarVisibility();
  });

  function collectFieldTape(ft) {
    state.tapes[ft.id] = true;
    state.mutedTapes[ft.stem] = false;
    saveState(); syncDeckUI();
    const lit = isRelayPowered(ft.stem);
    audio.fx("tape");
    burstSparks(ft.x, ft.y, ft.color, 22);
    showToast(
      lit
        ? `TAPE ${tapeCount()}/${FIELD_TAPES.length} · ${ft.label} LIVE! ${ft.note}`
        : `TAPE ${tapeCount()}/${FIELD_TAPES.length} · ${ft.label} — Turn on the ${ft.stem.toUpperCase()} relay to hear this tape.`,
      4.5
    );
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    const frameSeconds = (now - lastFrame) / 1000;
    lastFrame = now; renderDt = dt; update(dt, frameSeconds); render(); requestAnimationFrame(frame);
  }

  $("enter-btn").addEventListener("click", () => {
    if (started) return;
    audio.init(); audio.setVolume(Number($("vol-slider").value) / 100);
    audio.setShimmer(state.shimmer); audio.setFinale(state.broadcasted); audio.setVictory(state.victory);
    started = true; mode = "roam";
    lastFrame = performance.now();
    requestAnimationFrame(frame);
    $("title-overlay").hidden = true;
    if (!state.prologueSeen && capturedCount() === 0 && !state.broadcasted) {
      startPrologue();
      return;
    }
    $("topbar").hidden = false; $("deck-bar").hidden = false;
    updateRadarVisibility();
    if (isTouch) { $("touch-pad").hidden = false; $("touch-dash").hidden = false; }
    syncDeckUI();
    showToast(
      state.broadcasted
        ? "00.00 FM is on the air. Select VICTORY for the brass arrangement."
        : capturedCount() === 0
          ? "Talk to DJ Static beside the tower."
          : `Welcome back · ${capturedCount()}/${STEM_DISTRICTS.length} relays, ${tapeCount()}/${FIELD_TAPES.length} tapes.`,
      4.0
    );
  });

  $("prompt-btn").addEventListener("click", interact);
  $("map-btn").addEventListener("click", openAtlas);
  $("minimap-open").addEventListener("click", openAtlas);
  $("help-btn").addEventListener("click", () => toggleHelp());
  $("help-close").addEventListener("click", () => toggleHelp(false));
  $("chord-btn").addEventListener("click", toggleShimmer);
  $("victory-btn").addEventListener("click", toggleVictory);
  $("quality-btn").addEventListener("click", () => {
    state.eco = !state.eco; gfx.setEco(state.eco); resize(); saveState(); syncDeckUI();
    showToast(state.eco ? "Eco mode uses fewer graphics effects." : "High mode adds light effects.", 2.0);
  });
  $("look-btn").addEventListener("click", () => {
    state.look = state.look === "peach" ? "neon" : "peach";
    gfx.setPostProfile(state.look); saveState(); syncDeckUI();
    showToast(`Color mode · ${gfx.post.label}`, 2.0);
  });
  $("fps-toggle-btn").addEventListener("click", () => { state.showFps = !state.showFps; saveState(); syncDeckUI(); });
  $("mute-btn").addEventListener("click", () => {
    const next = !audio.muted; audio.setMuted(next);
    $("mute-btn").textContent = next ? "Sound off" : "Sound on";
    $("mute-btn").setAttribute("aria-pressed", String(next));
  });
  const offsetSlider = $("offset-slider");
  const offsetVal = $("offset-val");
  function syncOffsetUI() {
    const ms = Number.isFinite(state.audioOffsetMs) ? state.audioOffsetMs : 0;
    if (offsetSlider) offsetSlider.value = String(ms);
    if (offsetVal) offsetVal.textContent = `${ms > 0 ? "+" : ""}${ms} ms`;
  }
  syncOffsetUI();
  $("vol-slider").addEventListener("input", (e) => audio.setVolume(Number(e.target.value) / 100));
  if (offsetSlider) {
    offsetSlider.addEventListener("input", (e) => {
      state.audioOffsetMs = Math.max(-200, Math.min(250, Math.round(Number(e.target.value) || 0)));
      syncOffsetUI();
      saveState();
    });
  }
  $("sleeve-open-btn").addEventListener("click", () => { toggleHelp(false); openSleeve(); });
  $("replay-intro-btn").addEventListener("click", () => { toggleHelp(false); startPrologue(); });
  $("replay-finale-btn").addEventListener("click", () => { toggleHelp(false); startFinaleCutscene(false); });
  $("sleeve-close").addEventListener("click", closeSleeve);
  $("sleeve-drop").addEventListener("click", () => {
    closeSleeve();
    launchFinaleDrop(false);
  });
  $("sleeve-clash").addEventListener("click", () => {
    closeSleeve();
    startSignalClash();
  });
  $("sleeve-save").addEventListener("click", () => {
    const a = document.createElement("a"); a.download = "pirate-radio-city-sleeve.png";
    a.href = $("sleeve-canvas").toDataURL("image/png"); a.click();
  });
  $("reset-btn").addEventListener("click", () => {
    if (!confirm("Reset the city? This removes all progress and settings.")) return;
    cancelWarp();
    finishChallenge();
    closeTuning();
    for (const id of ["atlas", "transit-dialog", "vehicle-dialog", "arcade-dialog", "task-dialog", "chamber-dialog"]) {
      const el = $(id); if (el?.open) el.close();
    }
    dialogue.reset(true);
    activeInterior = null; vehicle = null; previousCar = null; previousBoat = null; audio.setIndoor(false);
    player.z = 0; player.vz = 0; player.flying = false; player.thrust = false;
    openDecoder = false; openSalvage = false; arcadeTrace = false; deductionCooldownUntil = 0; tubeDropAt = -Infinity; jamTipShown = false;
    mode = "roam";
    playerCar.x = PLAYER_CAR_START.x; playerCar.y = PLAYER_CAR_START.y; playerCar.angle = PLAYER_CAR_START.angle; playerCar.speed = 0; playerCar.boost = 0;
    playerBoat.x = PLAYER_BOAT_START.x; playerBoat.y = PLAYER_BOAT_START.y; playerBoat.angle = PLAYER_BOAT_START.angle; playerBoat.speed = 0; playerBoat.boost = 0;
    tireGlows.length = 0; tireRibbonBreak = true; carGhosts.length = 0;
    wakes.length = 0; boatWakePts.length = 0; boatWakeBreak = true;
    for (const bt of BOATS) { bt.ox = 0; bt.oy = 0; bt.vx = 0; bt.vy = 0; }
    lastQuestText = null;
    if (chamberDialog.open) chamberDialog.close();
    chamberRun = null; chamberLostRelay = null; annexRun = false;
    chamberTouch.x = chamberTouch.y = 0;
    cutsceneKind = null; prologueIdx = -1; prologueTarget = null; finaleBoomed = false; finaleOpenSleeve = false;
    inspectorBlast = null;
    prologueCutStems.clear();
    for (const k of Object.keys(prologueCutFlash)) delete prologueCutFlash[k];
    finaleUnits.length = 0; finaleBlasts.length = 0; twinkles.length = 0; cineFlash = 0; finaleShow = null;
    const cf = $("cine-flash"); if (cf) cf.style.opacity = "0";
    const cc = $("cine-card"); if (cc) cc.hidden = true;
    $("app").classList.remove("prologue-active");
    bureauState = bureau.createState(); lastJamPct = -1; $("bureau-jam").hidden = true; audio.updateBureauHum(0);
    mirrorPass = 0; mirrorAngles = [false, false, true];
    state = defaultState(); audio.setShimmer(false); audio.setFinale(false); audio.setVictory(false); gfx.setEco(false); gfx.setPostProfile("peach");
    syncOffsetUI();
    resize(); saveState(); syncDeckUI(); player.x = SPAWN.x; player.y = SPAWN.y;
    player.fuel = 1; resetPlayerTrail(player.x, player.y); toggleHelp(false);
    showToast("City reset. Talk to the people near each relay.", 3.2);
  });
  $("tuner-exit").addEventListener("click", closeTuning);
  $("dialogue").addEventListener("click", advanceDialogue);
  $("challenge-restart").addEventListener("click", restartChallenge);
  $("challenge-exit").addEventListener("click", () => finishChallenge());
  $("chamber-decoy").addEventListener("click", triggerChamberDecoy);
  $("annex-leave").addEventListener("click", () => leaveAnnex());
  for (const button of $("chamber-movement").querySelectorAll("button")) {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      chamberTouch.x = Number(button.dataset.x);
      chamberTouch.y = Number(button.dataset.y);
    });
    button.addEventListener("lostpointercapture", () => { chamberTouch.x = chamberTouch.y = 0; });
  }
  chamberDialog.addEventListener("cancel", (e) => e.preventDefault());

  $("touch-dash").addEventListener("pointerdown", (e) => { e.preventDefault(); triggerDash(); });
  touchJump.addEventListener("click", triggerJump);
  touchFly.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    touchFly.setPointerCapture(event.pointerId);
    keys.add("j");
    startJetpack();
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    touchFly.addEventListener(event, () => keys.delete("j"));
  }

  const touchPad = $("touch-pad"), touchKnob = $("touch-knob");
  let joyId = null;
  function updateJoy(cx0, cy0) {
    const rect = touchPad.getBoundingClientRect(), cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36, dx = cx0 - cx, dy = cy0 - cy, dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR), ang = Math.atan2(dy, dx);
    touchKnob.style.transform = `translate(${Math.cos(ang) * clamped}px, ${Math.sin(ang) * clamped}px)`;
    touchVec.x = (Math.cos(ang) * clamped) / maxR; touchVec.y = (Math.sin(ang) * clamped) / maxR;
    touchVec.active = dist > 6;
  }
  touchPad.addEventListener("pointerdown", (e) => { e.preventDefault(); joyId = e.pointerId; touchPad.setPointerCapture(e.pointerId); updateJoy(e.clientX, e.clientY); });
  touchPad.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) updateJoy(e.clientX, e.clientY); });
  const endJoy = (e) => { if (e.pointerId !== joyId) return; joyId = null; touchVec.active = false; touchVec.x = touchVec.y = 0; touchKnob.style.transform = "translate(0px, 0px)"; };
  touchPad.addEventListener("pointerup", endJoy); touchPad.addEventListener("pointercancel", endJoy);

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (mode === "arcade" || mode === "task") return;
    if (mode === "chamber") {
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "escape") { e.preventDefault(); if (annexRun) leaveAnnex(); return; }
      keys.add(k);
      if (!e.repeat && (k === "e" || k === "h")) triggerChamberDecoy();
      return;
    }
    if (mode === "navigation") {
      if (!e.repeat && (k === "escape" || (k === "m" && atlas.open))) {
        e.preventDefault();
        (atlas.open ? atlas : vehicleDialog.open ? vehicleDialog : $("transit-dialog")).close();
      }
      return;
    }
    if (!started && ["BUTTON", "A"].includes(e.target?.tagName)) return;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k) &&
        !e.target?.closest?.("button, a, input, select, summary")) e.preventDefault();
    if (mode === "prologue") {
      if (e.repeat) return;
      if (k === "escape") endPrologue();
      else if (k === "e" || k === " " || k === "enter") advancePrologue();
      return;
    }
    if (dialogue.isVisible() && dialogue.isManual()) {
      if (e.repeat) return;
      if (k === "escape") dismissDialogue(true);
      else if (k === "e" || k === " " || k === "enter") advanceDialogue();
      return;
    }
    if (mode === "tune") { if (e.repeat) return; if (k === "escape") closeTuning(); else if (k in LANE_KEYS) tuner.pressLane(LANE_KEYS[k]); return; }
    if (mode === "sleeve") { if (k === "escape") closeSleeve(); return; }
    if (!started) { if (k === "enter" || k === " ") $("enter-btn").click(); return; }
    if ((k === "enter" || k === " ") && e.target?.closest?.("button, a, input, select, summary")) return;
    keys.add(k); if (e.repeat) return;
    if (k === "c") openClueBoard($("clue-notice").hidden ? clueCase : clueNoticeCase);
    else if (challenge?.kind === "bus" && k === "f") changeBusBand();
    else if (challenge && k === "r") restartChallenge();
    else if (challenge && k === "escape" && !helpOpen) finishChallenge();
    else if (k === "shift") triggerDash();
    else if (k === "j" && state.hasJetpack) startJetpack();
    else if (k === "h") honkHorn();
    else if (k === " " && vehicle) honkHorn();
    else if (k === " " && state.hasJumpBoots && !activeInterior) triggerJump();
    else if (k === "e" || k === " " || k === "enter") interact();
    else if (k === "m") openAtlas();
    else if (k === "v") $("mute-btn").click();
    else if (k === "escape") { if (!$("dialogue").hidden) dismissDialogue(); else toggleHelp(false); }
    else if (k === "t") toggleAllTapes();
    else if (k >= "1" && k <= "6" && STEM_DISTRICTS[Number(k) - 1]) toggleStem(STEM_DISTRICTS[Number(k) - 1].stem);
  });
  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase(); keys.delete(k);
    if (mode === "tune" && k in LANE_KEYS) tuner.releaseLane(LANE_KEYS[k]);
  });
  window.addEventListener("blur", () => keys.clear());

  buildDeck();
  updateWaypoint();
})();
