/* Pirate Radio City dialogue queue, portrait, and speech card controller. */
"use strict";

window.CityDialogue = (() => {
  const ARCHIVE_TERMS = [
    "ARCHIVE", "WORKROOM", "DISPATCH", "EXCHANGE", "LEDGER", "GROOVE",
    "PRESS", "ARCADE", "WHARF", "STAGE", "ARCH", "GATE", "BEACON",
    "STEPS", "GLASSHOUSE", "GARDEN", "COURT", "LOOKOUT",
  ];
  const FIXED_META = {
    mute:       { color: "#e2e6f0", role: "INSPECTOR · BUREAU HQ" },
    vale:       { color: "#ffbd59", role: "ENFORCEMENT · BUREAU" },
    siren:      { color: "#8ec5ff", role: "HARBOR SWEEP · BUREAU" },
    dj:         { color: "#ff85bc", role: "00.00 FM · HOST" },
    hornblower: { color: "#ffd166", role: "BELL ISLE · KEEPER" },
    fizz:       { color: "#5ce1d6", role: "DRIFTWOOD · CAPTAIN" },
    scoobert:   { color: "#f5b17c", role: "PLAZA · MASCOT" },
    archive:    { color: "#81ded8", role: "FIELD ARCHIVE" },
  };
  const DEFAULT_HINT = "ESC / CLICK · DISMISS";

  function create({ npcs, isPrologue, onAdvancePrologue, playFx, getArt, elements }) {
    const portraitCtx = elements.portrait?.getContext("2d") || null;
    if (portraitCtx) portraitCtx.imageSmoothingEnabled = false;

    let queue = [];
    let idx = 0;
    let onDone = null;
    let manual = false;
    let timer = 0;

    function portraitIdFor(speaker) {
      const s = String(speaker || "").toUpperCase();
      if (s.includes("VALE")) return "vale";
      if (s.includes("SIREN")) return "siren";
      if (s.includes("MUTE")) return "mute";
      if (s.includes("STATIC")) return "dj";
      if (s.includes("HORNBLOWER")) return "hornblower";
      if (s.includes("FIZZ")) return "fizz";
      if (s.includes("SCOOBERT")) return "scoobert";
      if (npcs.some((npc) => npc.name.toUpperCase() === s)) return "crew";
      if (ARCHIVE_TERMS.some((term) => s.includes(term))) return "archive";
      return "crew";
    }

    function metaFor(speaker, pid) {
      if (FIXED_META[pid]) return FIXED_META[pid];
      const s = String(speaker || "").toUpperCase();
      const npc = npcs.find((n) => n.name.toUpperCase() === s);
      return { color: npc?.color || "#8ee6a8", role: "CITY SIGNAL" };
    }

    function setHint(text) {
      if (elements.hint) elements.hint.textContent = text;
    }

    function renderCard(speaker, text, explicitPortrait, isManual, hintText) {
      timer = isManual ? 9999 : 6.2;
      const el = elements.dialogue;
      if (!el) return;
      const pid = explicitPortrait || portraitIdFor(speaker);
      const meta = metaFor(speaker, pid);
      const isBureau = pid === "vale" || pid === "siren" || pid === "mute";
      el.classList.toggle("bureau-voice", isBureau);
      el.style.setProperty("--dlg-c", meta.color);
      const art = getArt();
      if (portraitCtx && art?.portrait) {
        portraitCtx.clearRect(0, 0, 32, 32);
        portraitCtx.drawImage(art.portrait(pid, meta.color, speaker), 0, 0, 32, 32);
      }
      if (elements.speaker) elements.speaker.textContent = speaker;
      if (elements.role) elements.role.textContent = meta.role;
      if (elements.text) elements.text.textContent = text;
      if (hintText) setHint(hintText);
      if (elements.timerWrap) elements.timerWrap.hidden = !!isManual;
      const bar = elements.timerBar;
      if (bar && !isManual) {
        bar.classList.remove("run");
        void bar.offsetWidth;
        bar.classList.add("run");
      }
      el.hidden = false;
    }

    function reset(hide = false) {
      queue = [];
      idx = 0;
      onDone = null;
      manual = false;
      timer = 0;
      if (hide) {
        setHint(DEFAULT_HINT);
        if (elements.dialogue) elements.dialogue.hidden = true;
      }
    }

    function showConversation(cards, cb = null) {
      const list = (cards || []).filter((c) => c && c.text);
      if (!list.length) {
        if (cb) cb();
        return;
      }
      queue = list;
      idx = 0;
      onDone = cb;
      manual = true;
      const c = list[0];
      const hint = list.length > 1
        ? `1/${list.length} · E / CLICK · NEXT`
        : `E / CLICK · ${c.doneLabel || "CLOSE"}`;
      if (c.fx === "horn") playFx("horn");
      renderCard(c.speaker, c.text, c.portrait, true, hint);
    }

    function advance() {
      if (isPrologue()) {
        onAdvancePrologue();
        return;
      }
      if (queue.length) {
        idx++;
        if (idx < queue.length) {
          playFx("toggle");
          const c = queue[idx];
          const last = idx === queue.length - 1;
          const hint = last
            ? `${idx + 1}/${queue.length} · E / CLICK · ${c.doneLabel || "CLOSE"}`
            : `${idx + 1}/${queue.length} · E / CLICK · NEXT`;
          if (c.fx === "horn") playFx("horn");
          renderCard(c.speaker, c.text, c.portrait, true, hint);
          return;
        }
        const cb = onDone;
        reset(true);
        if (cb) cb();
        return;
      }
      dismiss(true);
    }

    function dismiss(skipCallback = true) {
      if (isPrologue()) {
        onAdvancePrologue();
        return;
      }
      queue = [];
      idx = 0;
      manual = false;
      if (skipCallback) onDone = null;
      timer = 0;
      setHint(DEFAULT_HINT);
      if (elements.dialogue) elements.dialogue.hidden = true;
    }

    function show(speaker, text, explicitPortrait) {
      queue = [];
      idx = 0;
      onDone = null;
      manual = false;
      renderCard(speaker, text, explicitPortrait, false, DEFAULT_HINT);
    }

    function tick(dt) {
      if (!manual && timer > 0 && (timer -= dt) <= 0 && elements.dialogue) {
        elements.dialogue.hidden = true;
      }
    }

    return {
      portraitIdFor,
      dialogueMeta: metaFor,
      setHint,
      renderCard,
      showConversation,
      advance,
      dismiss,
      show,
      reset,
      tick,
      holdManual: () => { timer = 9999; },
      isManual: () => manual,
      isVisible: () => !!elements.dialogue && !elements.dialogue.hidden,
    };
  }

  return { create };
})();
