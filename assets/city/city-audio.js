/* Pirate Radio City — Euphoric Hyperpop 16-bar Web Audio engine.
 * Key: D Major (strictly diatonic: D E F# G A B C#).
 * Tempo: 120 BPM strictly quantized (robotic grid-lock, 32nd/64th trap hat rolls,
 * metallic SOPHIE-esque snares, clipped 808/acid bass, 16th-note trance/chiptune arps,
 * authentic sawtooth+chiff+vibrato synth-brass, and evolving wide-leap pentatonic lead).
 * Zero out-of-key clashes, zero minor-2nd/minor-9th chord rubs, zero pre-fader delay leaks.
 */
"use strict";

(() => {
  const BPM = 120;
  const BEAT = 60 / BPM;              // 0.5s
  const STEP = BEAT / 4;              // 0.125s (16th note)
  const STEPS_PER_BAR = 16;
  const LOOP_BARS = 24;
  const LOOP_STEPS = STEPS_PER_BAR * LOOP_BARS; // 384 steps = 48s (16 main-hook bars + 8 dual-counterhook bars!)
  const SWING = 0.0;                  // robotic quantized hyperpop grid-lock!

  const STEMS = ["drums", "chords", "bass", "arp", "lead", "brass"];
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // Strictly diatonic pitch classes for D Major: C# D E F# G A B
  const SCALE_PCS = [1, 2, 4, 6, 7, 9, 11];
  const PENTA_PCS = [2, 4, 6, 9, 11]; // D E F# A B

  function mod12(n) { return ((n % 12) + 12) % 12; }

  function diatonicStep(midi, steps) {
    const oct = Math.floor(midi / 12), pc = mod12(midi);
    let idx = SCALE_PCS.indexOf(pc);
    if (idx < 0) return midi;
    idx += steps;
    const shiftOct = Math.floor(idx / SCALE_PCS.length);
    const wrapIdx = ((idx % SCALE_PCS.length) + SCALE_PCS.length) % SCALE_PCS.length;
    return (oct + shiftOct) * 12 + SCALE_PCS[wrapIdx];
  }

  // Open, bright, zero-rub chord voicings in D Major (no adjacent semitone clusters!)
  const C = {
    Dadd9: [50, 54, 57, 64], // D3 F#3 A3 E4
    Dsus2: [50, 57, 62, 64], // D3 A3 D4 E4
    Aadd9: [45, 49, 52, 59], // A2 C#3 E3 B3
    Asus4: [45, 52, 57, 62], // A2 E3 A3 D4
    Bm7:   [47, 54, 57, 62], // B2 F#3 A3 D4
    Fsm7:  [42, 49, 52, 57], // F#2 C#3 E3 A3
    G6:    [43, 47, 50, 52], // G2 B2 D3 E3 (pure pentatonic warmth, zero F#-G rub!)
    Gadd9: [43, 47, 50, 57], // G2 B2 D3 A3
  };
  const R = {
    Dadd9: 38, Dsus2: 38, Aadd9: 33, Asus4: 33, Bm7: 35, Fsm7: 42, G6: 43, Gadd9: 43,
  };
  const FIFTH = {
    Dadd9: 45, Dsus2: 45, Aadd9: 40, Asus4: 40, Bm7: 42, Fsm7: 37, G6: 38, Gadd9: 38,
  };

  // Pick a lower harmony voice that is strictly consonant with the lead AND every active chord tone!
  function safeHarmonyNote(midi, chord) {
    const chordPcs = chord.map(mod12);
    const clashes = (candidate) => {
      const cpc = mod12(candidate);
      if (!SCALE_PCS.includes(cpc)) return true;
      for (const cp of chordPcs) {
        const d = Math.abs(cpc - cp);
        const iv = Math.min(d, 12 - d);
        if (iv === 1) return true; // zero minor-2nd / major-7th / minor-9th rubs!
      }
      const md = Math.abs(mod12(midi) - cpc);
      const miv = Math.min(md, 12 - md);
      return miv === 1 || miv === 6; // avoid m2 and tritone rubs against melody
    };
    // Prefer chord tones 3rd–6th below melody first, then octave below
    for (const off of [-4, -3, -5, -7, -8, -9, -12]) {
      const cand = midi + off;
      if (chordPcs.includes(mod12(cand)) && !clashes(cand)) return cand;
    }
    return midi - 12;
  }

  // Open horn-section voicing strictly in D3–A5 (never muddy close clusters!)
  function hornVoicing(chord) {
    const rootPc = mod12(chord[0]);
    const pcs = [...new Set(chord.map(mod12))];
    const fifthPc = mod12(rootPc + 7);
    const thirdPc = pcs.find((p) => p !== rootPc && p !== fifthPc && (mod12(p - rootPc) === 3 || mod12(p - rootPc) === 4));
    const rootMid = 50 + mod12(rootPc - 50); // D3..C#4
    const notes = [rootMid, rootMid + 7, rootMid + 12];
    if (thirdPc !== undefined) {
      let t = rootMid + 12 + mod12(thirdPc - rootPc);
      if (t > 78) t -= 12;
      notes.push(t);
    }
    return [...new Set(notes)].sort((a, b) => a - b);
  }

  // Build crisp 16-bar chord-locked progression + strictly consonant evolving melody!
  function buildArrangement(names, leadBars) {
    const chords = names.map((k) => C[k]);
    const bassRoot = names.map((k) => R[k]);
    const bassFifth = names.map((k) => FIFTH[k]);
    // Pure chord-tone arpeggio pool in upper sparkling octaves (F#4–F#6, zero cluster rubs!)
    const arpPool = chords.map((ch) => {
      const pcs = [...new Set(ch.map(mod12))];
      const out = [];
      for (const oct of [60, 72, 84]) {
        for (const pc of pcs) {
          const n = oct + pc;
          if (n >= 62 && n <= 88) out.push(n);
        }
      }
      out.sort((a, b) => a - b);
      return out.slice(0, 6);
    });
    const leadMelody = [];
    leadBars.forEach((notes, bar) => {
      for (const [s, n, d] of notes) leadMelody.push({ s: bar * 16 + s, n, d });
    });
    return { names, chords, bassRoot, bassFifth, arpPool, leadMelody };
  }

  // Arrangement A — "Skyline Pop" (24-bar form: 16 main-hook bars [67%] + 8 contrasting counterhook bars [33%]!)
  const SKYLINE_BARS = [
    "Dadd9", "Aadd9", "Bm7", "Gadd9",    // 0–3   A   Verse:   Classic I – V – vi – IV (Main Hook!)
    "G6",    "Asus4", "Fsm7", "Bm7",     // 4–7   B   Lift:    Royal Road IV – V – iii – vi (Hook Lift!)
    "Bm7", "Gadd9", "Dadd9", "Aadd9",    // 8–11  A'  Chorus:  vi – IV – I – V (Main Hook Climax!)
    "G6",    "Asus4", "Fsm7", "Bm7",     // 12–15 C1  Counterhook 1: syncopated arcade call-and-response!
    "Gadd9", "Dadd9", "Asus4", "Bm7",    // 16–19 C2  Counterhook 2: soaring half-bar synth anthem!
    "Bm7", "Gadd9", "Dadd9", "Aadd9",    // 20–23 A'' Final Hook + Turnaround -> bar 0!
  ];
  // Strictly consonant D Major pentatonic + chord-tone theme (0 minor-2nd/M7 clashes verified by Node!)
  const SKYLINE_LEAD = [
    // --- A: Verse (laid-back syncopated tease of the hook — room to breathe before the Chorus!) ---
    [[0, 78, 3], [4, 81, 2], [6, 86, 3], [10, 83, 2], [12, 81, 4]],                          // Dadd9: relaxed bounce hint
    [[0, 76, 3], [3, 81, 2], [7, 85, 2], [10, 83, 2], [14, 76, 2]],                          // Aadd9: offbeat call-back
    [[0, 78, 3], [4, 81, 2], [6, 86, 3], [10, 83, 2], [12, 81, 2], [14, 78, 2]],             // Bm7: gentle rise
    [[0, 79, 4], [6, 83, 2], [10, 86, 2], [12, 83, 2], [14, 79, 2]],                         // Gadd9: sunny breathing cadence
    // --- B: Lift (develop the 3-note rising cell step-by-step up the Royal Road!) ---
    [[0, 79, 2], [2, 81, 1], [3, 83, 3], [6, 86, 2], [8, 83, 3], [12, 81, 2], [14, 79, 2]],
    [[0, 81, 2], [2, 83, 1], [3, 86, 3], [6, 88, 2], [8, 86, 4], [12, 81, 4]],
    [[0, 78, 2], [2, 81, 1], [3, 85, 3], [6, 88, 2], [8, 85, 4], [12, 81, 4]],
    [[0, 74, 2], [2, 78, 2], [4, 81, 2], [6, 83, 2], [8, 86, 2], [10, 83, 2], [12, 81, 2], [14, 86, 2]],
    // --- A': Chorus (EXACT main theme returns BIGGER, higher peak & soaring 9th!) ---
    [[0, 78, 2], [2, 81, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 78, 2], [14, 86, 2]],
    [[0, 79, 2], [2, 83, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 79, 4]],
    [[0, 78, 2], [2, 81, 1], [3, 86, 3], [6, 88, 2], [8, 86, 3], [12, 83, 2], [14, 81, 2]],
    [[0, 76, 2], [2, 81, 1], [3, 85, 3], [6, 83, 2], [8, 81, 3], [12, 76, 2], [14, 81, 2]],
    // --- C1: Counterhook 1 (short contrasting syncopated arcade ping-pong!) ---
    [[0, 83, 1], [1, 86, 2], [4, 79, 1], [5, 83, 2], [8, 81, 1], [10, 79, 1], [11, 76, 2], [13, 74, 1], [15, 79, 1]], // G6
    [[0, 86, 1], [1, 88, 2], [4, 81, 1], [5, 86, 2], [8, 83, 1], [10, 81, 1], [11, 76, 2], [13, 81, 1], [15, 83, 1]], // Asus4
    [[0, 85, 1], [1, 88, 2], [4, 81, 1], [5, 85, 2], [8, 78, 1], [10, 81, 1], [11, 85, 2], [13, 81, 1], [15, 78, 1]], // Fsm7
    [[0, 86, 1], [2, 83, 1], [3, 81, 2], [6, 78, 2], [8, 74, 1], [9, 78, 1], [10, 81, 2], [12, 83, 2], [14, 86, 2]], // Bm7 -> lift!
    // --- C2: Counterhook 2 (soaring half-bar dotted synth anthem contrasting with main hook!) ---
    [[0, 83, 3], [4, 79, 2], [6, 81, 2], [8, 86, 3], [12, 83, 2], [14, 79, 2]],                                      // Gadd9
    [[0, 86, 3], [4, 81, 2], [6, 78, 2], [8, 88, 3], [12, 86, 2], [14, 81, 2]],                                      // Dadd9
    [[0, 81, 2], [2, 86, 2], [4, 88, 2], [6, 86, 2], [8, 83, 4], [12, 81, 4]],                                       // Asus4
    [[0, 74, 1], [1, 78, 1], [2, 81, 2], [4, 86, 2], [6, 83, 2], [8, 81, 2], [10, 83, 2], [12, 86, 2], [14, 81, 2]], // Bm7 -> back to hook!
    // --- A'': Final Main Hook Return + Turnaround (ties the whole 24-bar loop together!) ---
    [[0, 78, 2], [2, 81, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 78, 2], [14, 86, 2]],                          // Bm7
    [[0, 79, 2], [2, 83, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 79, 4]],                                       // Gadd9
    [[0, 78, 2], [2, 81, 1], [3, 86, 3], [6, 88, 2], [8, 86, 3], [12, 83, 2], [14, 81, 2]],                          // Dadd9
    [[0, 76, 2], [2, 81, 2], [4, 83, 2], [6, 85, 2], [8, 88, 4], [12, 83, 2], [14, 81, 2]],                          // Aadd9 -> Dadd9!
  ];
  const PROG_SKYLINE = buildArrangement(SKYLINE_BARS, SKYLINE_LEAD);

  // Arrangement B — "Side C Hyperdrive" (matching 24-bar form: 16 main-hook bars + 8 dual-counterhook bars!)
  const HYPER_BARS = [
    "Gadd9", "Asus4", "Fsm7", "Bm7",     // 0–3   A   Royal Road Hook!
    "Dsus2", "Aadd9", "Bm7", "G6",       // 4–7   B   Lifting variation
    "Bm7", "Gadd9", "Dsus2", "Asus4",    // 8–11  A'  Chorus Hook!
    "G6",    "Dadd9", "Asus4", "Bm7",    // 12–15 C1  Counterhook 1: octave arcade bounce!
    "Gadd9", "Asus4", "Fsm7", "Dadd9",   // 16–19 C2  Counterhook 2: rising dotted synth sequence!
    "G6",    "Dadd9", "Asus4", "Aadd9",  // 20–23 A'' Final Hook + Turnaround -> G!
  ];
  const HYPER_LEAD = [
    // --- A: Verse (syncopated laid-back tease of the Royal Road hook!) ---
    [[0, 79, 3], [4, 81, 2], [6, 86, 3], [10, 83, 2], [12, 79, 4]],
    [[0, 81, 3], [3, 83, 2], [7, 88, 2], [10, 86, 2], [14, 81, 2]],
    [[0, 78, 3], [4, 81, 2], [6, 85, 3], [10, 81, 2], [12, 78, 4]],
    [[0, 71, 4], [6, 78, 2], [10, 81, 2], [12, 83, 2], [14, 81, 2]],
    // --- B ---
    [[0, 74, 2], [2, 76, 1], [3, 81, 3], [6, 86, 2], [8, 81, 4], [12, 76, 4]],
    [[0, 76, 2], [2, 81, 1], [3, 85, 3], [6, 83, 2], [8, 81, 4], [12, 76, 4]],
    [[0, 74, 2], [2, 78, 1], [3, 81, 3], [6, 86, 2], [8, 83, 3], [12, 81, 2], [14, 78, 2]],
    [[0, 79, 2], [2, 81, 1], [3, 83, 3], [6, 86, 2], [8, 83, 3], [12, 86, 2], [14, 83, 2]],
    // --- A' ---
    [[0, 83, 2], [2, 81, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 78, 2], [14, 81, 2]],
    [[0, 79, 2], [2, 81, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 79, 2], [14, 83, 2]],
    [[0, 81, 2], [2, 86, 1], [3, 88, 3], [6, 86, 2], [8, 81, 3], [12, 76, 2], [14, 81, 2]],
    [[0, 81, 2], [2, 83, 1], [3, 88, 3], [6, 86, 2], [8, 83, 4], [12, 81, 4]],
    // --- C1: Counterhook 1 ---
    [[0, 86, 1], [1, 83, 1], [3, 79, 2], [5, 83, 1], [6, 86, 2], [8, 88, 1], [10, 86, 1], [12, 83, 2], [14, 79, 2]],
    [[0, 81, 1], [1, 86, 1], [3, 88, 2], [5, 86, 1], [6, 81, 2], [8, 78, 1], [10, 81, 1], [12, 86, 2], [14, 81, 2]],
    [[0, 83, 1], [1, 81, 1], [3, 76, 2], [5, 81, 1], [6, 86, 2], [8, 88, 1], [10, 86, 1], [12, 83, 2], [14, 81, 2]],
    [[0, 78, 2], [2, 81, 1], [4, 83, 2], [6, 86, 2], [8, 81, 2], [10, 78, 2], [12, 74, 2], [14, 81, 2]],
    // --- C2: Counterhook 2 ---
    [[0, 79, 3], [4, 83, 2], [6, 86, 2], [8, 83, 3], [12, 81, 2], [14, 79, 2]],
    [[0, 81, 3], [4, 86, 2], [6, 88, 2], [8, 86, 3], [12, 81, 2], [14, 76, 2]],
    [[0, 85, 3], [4, 81, 2], [6, 78, 2], [8, 81, 3], [12, 85, 2], [14, 81, 2]],
    [[0, 86, 2], [2, 81, 2], [4, 78, 2], [6, 81, 2], [8, 88, 4], [12, 81, 4]],
    // --- A'': Final Main Hook Return + Turnaround ---
    [[0, 79, 2], [2, 81, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 79, 4]],
    [[0, 78, 2], [2, 81, 1], [3, 86, 3], [6, 83, 2], [8, 81, 3], [12, 74, 4]],
    [[0, 81, 2], [2, 83, 1], [3, 86, 3], [6, 83, 2], [8, 81, 4], [12, 76, 4]],
    [[0, 73, 2], [2, 76, 2], [4, 81, 2], [6, 83, 2], [8, 85, 4], [12, 81, 2], [14, 79, 2]],
  ];
  const PROG_HYPER = buildArrangement(HYPER_BARS, HYPER_LEAD);

  function barSection(bar) {
    if (bar < 4) return "verse";
    if (bar < 8) return "lift";
    if (bar < 12) return "chorus";
    if (bar < 16) return "counter1";
    if (bar < 20) return "counter2";
    return "break";
  }

  function stepSwing(s) { return s % 2 === 1 ? STEP * SWING : 0; }

  // Distinct drum grooves per section: 2-step verse -> 4/4 lift -> hyperpop chorus -> garage breakbeat -> double-time rush -> climax!
  function drumKicksForBar(bar, finale) {
    const sec = barSection(bar);
    if (sec === "verse") return bar % 2 === 0 ? [0, 6, 10] : [0, 10];          // bouncy 2-step garage pocket
    if (sec === "lift") return [0, 4, 8, 12];                                   // driving 4-on-the-floor build
    if (sec === "counter1") return bar % 2 === 0 ? [0, 3, 10] : [0, 3, 8, 14]; // breakbeat halftime switch!
    if (sec === "counter2") return [0, 4, 6, 10, 12, 14];                       // double-time hyperpop rush!
    if (sec === "break") return bar === 23 ? [0, 4, 8] : [0, 4, 8, 10, 12];
    if (finale) return [0, 4, 8, 12, 14];
    return [0, 4, 8, 10, 12];                                                   // huge chorus drop
  }

  function drumSnaresForBar(bar) {
    const sec = barSection(bar);
    if (sec === "counter1") return bar % 2 === 0 ? [4, 11, 14] : [4, 12, 15];  // displaced breakbeat snare!
    if (sec === "counter2") return [4, 12];
    return [4, 12];
  }

  function bassStepsForBar(bar) {
    const sec = barSection(bar);
    if (sec === "counter1") return [0, 2, 4, 6, 8, 11, 14];
    if (sec === "counter2" || sec === "chorus" || sec === "break") return [0, 2, 3, 6, 8, 10, 12, 14];
    return [0, 3, 6, 8, 11, 14];
  }

  function chordStepsForBar(bar) {
    const sec = barSection(bar);
    if (sec === "counter1") return [0, 4, 10, 14];
    if (sec === "chorus" || sec === "counter2" || sec === "break") return [0, 6, 8, 14];
    return [0, 10];
  }

  // Rapid 16th-note trance/chiptune arpeggios during Lift, Chorus & Counterhooks!
  function arpStepsForBar(bar, finale) {
    const sec = barSection(bar);
    if (sec === "counter1") return [0, 1, 2, 3, 5, 6, 8, 9, 10, 12, 13, 15];
    if (sec === "chorus" || sec === "counter2" || sec === "break") return finale ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] : [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 15];
    if (sec === "lift") return [0, 1, 2, 4, 6, 7, 8, 10, 12, 14, 15];
    return [0, 2, 4, 6, 8, 10, 12, 14];
  }

  // Brass punches lock tightly to the theme's signature [0, 3, 8] rhythmic cell (echoing the main hook inside counter2!)
  function brassStepsForBar(bar, victory) {
    const sec = barSection(bar);
    if (sec === "counter1") return victory ? [0, 4, 8, 12] : [0, 8];
    if (sec === "counter2" || sec === "chorus" || sec === "break") return victory ? [0, 3, 6, 8, 12] : [0, 3, 8, 12];
    if (sec === "lift") return victory ? [0, 3, 8, 12] : [0, 3, 8];
    return victory ? [0, 3, 8] : [0, 8];
  }

  function makeDriveCurve(amount = 3.2) {
    const n = 256, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
  }

  class PirateAudio {
    constructor() {
      this.ctx = null;
      this.running = false;
      this.muted = false;
      this.volume = 0.65;
      this.shimmer = false;
      this.finale = false;
      this.victory = false;
      this.tapes = { drums: false, chords: false, bass: false, arp: false, lead: false, brass: false };

      this.buses = {};
      this.stemLevels = { drums: 0, chords: 0, bass: 0, arp: 0, lead: 0, brass: 0 };
      this.stemMeters = { drums: 0, chords: 0, bass: 0, arp: 0, lead: 0, brass: 0, kick: 0 };
      this.stepIndex = 0;
      this.nextStepTime = 0;
      this.originTime = 0;
      this.timer = null;
      this.noiseBuf = null;
      this.brassCurve = null;
      this.bassCurve = null;
      this.staticGain = null;
      this.canalGain = null;
      this.bureauGain = null;
      this.duck = null;
      this.master = null;
      this.masterFilter = null;
      this.delay = null;
      this.onStepCallbacks = [];
      this.totalSteps = 0;
      this._meterQueue = [];
      this._finaleShow = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      this.noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      let seed = 20261231;
      for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data[i] = (seed / 4294967296) * 2 - 1;
      }
      this.brassCurve = makeDriveCurve(2.2);
      this.bassCurve = makeDriveCurve(3.6);

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume * 0.72;
      this.masterFilter = ctx.createBiquadFilter();
      this.masterFilter.type = "lowpass";
      this.masterFilter.frequency.value = 16500;
      this.masterFilter.Q.value = 0.6;

      // Glue compressor + brickwall safety limiter prevent inter-sample clipping when all 6 stems + 6 tapes play!
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 3.5;
      comp.attack.value = 0.008; comp.release.value = 0.18;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -3; limiter.knee.value = 0; limiter.ratio.value = 20;
      limiter.attack.value = 0.002; limiter.release.value = 0.08;
      comp.connect(this.masterFilter);
      this.masterFilter.connect(limiter);
      limiter.connect(this.master);
      this.master.connect(ctx.destination);
      this.comp = comp;
      this.limiter = limiter;

      // Persistent shared waveshapers (zero per-note WaveShaperNode leaks!)
      this.bassShaper = ctx.createWaveShaper();
      this.bassShaper.curve = this.bassCurve;
      this.bassShaper.oversample = "none";
      this.bassShaperTrim = ctx.createGain();
      this.bassShaperTrim.gain.value = 0.72;
      this.bassShaper.connect(this.bassShaperTrim);

      this.brassShaper = ctx.createWaveShaper();
      this.brassShaper.curve = this.brassCurve;
      this.brassShaper.oversample = "none";
      this.brassShaperTrim = ctx.createGain();
      this.brassShaperTrim.gain.value = 0.85;
      this.brassShaper.connect(this.brassShaperTrim);

      this.duck = ctx.createGain();
      this.duck.gain.value = 1;
      this.duck.connect(comp);

      // Post-fader dotted-8th echo so muted/locked stems never bleed!
      this.delay = ctx.createDelay(1.0);
      this.delay.delayTime.value = STEP * 3;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = "lowpass"; delayFilter.frequency.value = 2400;
      const delayFb = ctx.createGain(); delayFb.gain.value = 0.22;
      const delayWet = ctx.createGain(); delayWet.gain.value = 0.2;
      this.delay.connect(delayFilter); delayFilter.connect(delayFb); delayFb.connect(this.delay);
      delayFilter.connect(delayWet); delayWet.connect(this.duck);

      const SEND_LEVELS = { drums: 0, bass: 0, chords: 0.2, arp: 0.36, lead: 0.38, brass: 0.22 };
      for (const name of STEMS) {
        const input = ctx.createGain(); input.gain.value = 1;
        const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 600; filter.Q.value = 0.7;
        const pan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
        const gain = ctx.createGain(); gain.gain.value = 0;
        const send = ctx.createGain(); send.gain.value = SEND_LEVELS[name] || 0;
        input.connect(filter);
        if (pan) { filter.connect(pan); pan.connect(gain); } else { filter.connect(gain); }
        gain.connect(name === "drums" ? comp : this.duck);
        if (send.gain.value > 0) { gain.connect(send); send.connect(this.delay); }
        this.buses[name] = { input, filter, pan, gain, send };
      }
      this.bassShaperTrim.connect(this.buses.bass.input);
      this.brassShaperTrim.connect(this.buses.brass.input);

      const staticSrc = ctx.createBufferSource(); staticSrc.buffer = this.noiseBuf; staticSrc.loop = true;
      const staticBp = ctx.createBiquadFilter(); staticBp.type = "bandpass"; staticBp.frequency.value = 1850; staticBp.Q.value = 0.7;
      this.staticGain = ctx.createGain(); this.staticGain.gain.value = 0.0;
      staticSrc.connect(staticBp); staticBp.connect(this.staticGain); this.staticGain.connect(comp); staticSrc.start();

      const waterSrc = ctx.createBufferSource(); waterSrc.buffer = this.noiseBuf; waterSrc.loop = true;
      const waterLp = ctx.createBiquadFilter(); waterLp.type = "lowpass"; waterLp.frequency.value = 460; waterLp.Q.value = 0.6;
      this.canalGain = ctx.createGain(); this.canalGain.gain.value = 0.0;
      waterSrc.connect(waterLp); waterLp.connect(this.canalGain); this.canalGain.connect(comp); waterSrc.start();

      const bOsc1 = ctx.createOscillator(); bOsc1.type = "sawtooth"; bOsc1.frequency.value = 84;
      const bOsc2 = ctx.createOscillator(); bOsc2.type = "triangle"; bOsc2.frequency.value = 86.8;
      const bLp = ctx.createBiquadFilter(); bLp.type = "lowpass"; bLp.frequency.value = 340; bLp.Q.value = 1.4;
      this.bureauGain = ctx.createGain(); this.bureauGain.gain.value = 0.0;
      bOsc1.connect(bLp); bOsc2.connect(bLp); bLp.connect(this.bureauGain); this.bureauGain.connect(comp);
      bOsc1.start(); bOsc2.start();

      this.originTime = ctx.currentTime + 0.08;
      this.nextStepTime = this.originTime;
      this.stepIndex = 0; this.totalSteps = 0;
      this.running = true;
      this.timer = setInterval(() => this.scheduler(), 25);
    }

    onStep(fn) { this.onStepCallbacks.push(fn); }
    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.72, this.ctx.currentTime, 0.025);
    }
    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.72, this.ctx.currentTime, 0.02);
    }
    setShimmer(on) { this.shimmer = !!on; }
    setFinale(on) { this.finale = !!on; }
    setVictory(on) { this.victory = !!on; }
    setTapeLayer(stem, active) { if (stem in this.tapes) this.tapes[stem] = !!active; }
    setIndoor(on) {
      if (!this.masterFilter || !this.ctx) return;
      this.masterFilter.frequency.setTargetAtTime(on ? 1750 : 16500, this.ctx.currentTime, 0.16);
    }

    updateStemMix(name, level, cutoffHz = 12000, panVal = 0) {
      const bus = this.buses[name]; if (!bus || !this.ctx) return;
      const t = this.ctx.currentTime;
      const clamped = Math.max(0, Math.min(1.12, level));
      this.stemLevels[name] = clamped;
      bus.gain.gain.setTargetAtTime(clamped, t, 0.07);
      bus.filter.frequency.setTargetAtTime(Math.max(220, Math.min(16500, cutoffHz)), t, 0.08);
      if (bus.pan) bus.pan.pan.setTargetAtTime(Math.max(-0.75, Math.min(0.75, panVal)), t, 0.09);
    }
    updateStatic(level) {
      if (this.staticGain && this.ctx) this.staticGain.gain.setTargetAtTime(Math.max(0, Math.min(0.055, level)), this.ctx.currentTime, 0.12);
    }
    updateCanal(level) {
      if (this.canalGain && this.ctx) this.canalGain.gain.setTargetAtTime(Math.max(0, Math.min(0.05, level)), this.ctx.currentTime, 0.18);
    }
    updateBureauHum(level) {
      if (this.bureauGain && this.ctx) this.bureauGain.gain.setTargetAtTime(Math.max(0, Math.min(0.075, level * 0.075)), this.ctx.currentTime, 0.12);
    }

    clockInfo() {
      if (!this.ctx || !this.running) return { time: 0, beat: 0, bar: 0, loopBar: 0, step: 0, beatPhase: 0, barPhase: 0, section: "verse" };
      const time = Math.max(0, this.ctx.currentTime - this.originTime);
      const beat = time / BEAT, bar = beat / 4, loopBar = Math.floor(bar) % LOOP_BARS;
      return {
        time, beat, bar, loopBar,
        step: (time / STEP) % LOOP_STEPS,
        beatPhase: beat % 1, barPhase: bar % 1,
        section: barSection(loopBar),
      };
    }

    currentChord() {
      const prog = this.shimmer ? PROG_HYPER : PROG_SKYLINE;
      const bar = this.running ? Math.floor(this.clockInfo().bar) % LOOP_BARS : 0;
      return prog.chords[bar];
    }

    nextBarTime(minLeadSec = 0.25) {
      if (!this.ctx || !this.running) return 0;
      const now = this.ctx.currentTime;
      const elapsed = Math.max(0, now - this.originTime);
      const barsElapsed = Math.ceil((elapsed + minLeadSec) / (BEAT * 4));
      return this.originTime + barsElapsed * BEAT * 4;
    }

    barIndexAt(t) {
      const elapsed = Math.max(0, t - this.originTime);
      return Math.floor(Math.round(elapsed / (BEAT * 4))) % LOOP_BARS;
    }

    // Shared single-source-of-truth stem chart matching live hyperpop audio!
    getStemChart(stem, startTime, totalBars = 4) {
      const prog = this.shimmer ? PROG_HYPER : PROG_SKYLINE;
      const startBar = this.barIndexAt(startTime);
      const notes = [];
      const push = (absTime, lane, label = "") => {
        if (notes.some((n) => n.lane === lane && Math.abs(n.time - absTime) < 0.11)) return;
        notes.push({ time: absTime, lane, state: "pending", label });
      };

      for (let b = 0; b < totalBars; b++) {
        const loopBar = (startBar + b) % LOOP_BARS;
        const barTime = startTime + b * BEAT * 4;
        if (stem === "drums") {
          for (const s of drumKicksForBar(loopBar, this.finale)) push(barTime + s * STEP, 0, "KICK");
          push(barTime + 4 * STEP, 1, "SNAP");
          push(barTime + 12 * STEP, 1, "SNAP");
          push(barTime + 6 * STEP, 2, "HAT");
          push(barTime + 14 * STEP, 2, "ROLL");
          push(barTime + (b === totalBars - 1 ? 11 : 7) * STEP, 3, "CLNG");
          if (b === totalBars - 1) push(barTime + 15 * STEP, 3, "ZAP");
        } else if (stem === "chords") {
          chordStepsForBar(loopBar).forEach((s, idx) => push(barTime + s * STEP, (b + idx * 2) % 4, "CHORD"));
          if (barSection(loopBar) === "break") push(barTime + 8 * STEP, (b + 1) % 4, "SWELL");
          else { push(barTime + 4 * STEP, (b + 1) % 4, "STAB"); push(barTime + 12 * STEP, (b + 3) % 4, "STAB"); }
        } else if (stem === "bass") {
          for (const s of bassStepsForBar(loopBar)) {
            const lane = s === 0 ? 0 : s === 8 ? 1 : (s === 6 || s === 14) ? 3 : 2;
            push(barTime + s * STEP, lane, "808");
          }
        } else if (stem === "arp") {
          const pool = prog.arpPool[loopBar];
          for (const s of arpStepsForBar(loopBar, this.finale)) {
            if (s % 2 !== 0) continue;
            const lane = ((s + loopBar * 2) % pool.length) % 4;
            push(barTime + s * STEP, lane, "ARP");
          }
        } else if (stem === "lead") {
          const base = loopBar * STEPS_PER_BAR, end = base + STEPS_PER_BAR;
          if (barSection(loopBar) === "break" && loopBar < 14) {
            push(barTime, 0, "HOLD");
            continue;
          }
          for (const note of prog.leadMelody) {
            if (note.s >= base && note.s < end) {
              const s = note.s - base;
              const lane = Math.max(0, Math.min(3, Math.floor((note.n - 71) / 4)));
              push(barTime + s * STEP, lane, "LEAD");
            }
          }
        } else if (stem === "brass") {
          brassStepsForBar(loopBar, this.victory).forEach((s, idx) => {
            push(barTime + s * STEP, (idx + (loopBar % 2)) % 4, "HORN");
          });
        }
      }
      notes.sort((a, b) => a.time - b.time || a.lane - b.lane);
      return {
        stem, startBar, startTime,
        countInStart: startTime - BEAT * 4,
        endTime: startTime + totalBars * BEAT * 4 + 0.45,
        totalBars, notes, travel: 1.75,
      };
    }

    triggerFinaleShow() {
      if (!this.ctx || !this.running) return null;
      const startTime = this.nextBarTime(0.35);
      const dropTime = startTime + BEAT * 8;
      const endTime = dropTime + BEAT * 16;
      const prog = this.shimmer ? PROG_HYPER : PROG_SKYLINE;
      const dropStartBar = this.barIndexAt(dropTime);
      this._finaleShow = { startTime, dropTime, endTime };

      const mf = this.masterFilter.frequency;
      mf.cancelScheduledValues(startTime);
      mf.setValueAtTime(14500, startTime);
      mf.exponentialRampToValueAtTime(750, startTime + BEAT * 4);
      mf.exponentialRampToValueAtTime(16500, dropTime - 0.04);

      // Bright laser-sweep noise riser + crisp accelerating metallic snare roll
      this.playNoise(startTime, BEAT * 8 - 0.06, 0.085, 2600, "bandpass", this.comp);
      const rollTimes = [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.25, 6.5, 6.75, 7, 7.25, 7.5, 7.75];
      for (const bt of rollTimes) {
        this.playMetallicSnare(startTime + bt * BEAT, 0.35 + (bt / 8) * 0.65, this.comp);
      }
      this.playDropImpact(dropTime);

      for (let i = 0; i < 4; i++) {
        const loopBar = (dropStartBar + i) % LOOP_BARS;
        const bt = dropTime + i * BEAT * 4;
        const ch = prog.chords[loopBar];
        const hv = hornVoicing(ch);
        this.playWarmPadHit(bt, [prog.bassRoot[loopBar] + 12, ...ch.slice(0, 3), ch[0] + 12], BEAT * 3.65, 0.85);
        [0, 6, 8, 14].forEach((s) => {
          this.playBrassHit(bt + s * STEP, hv, s === 6 || s === 14 ? STEP * 1.35 : STEP * 2.4, 0.72, this.comp);
        });
        [0, 1, 2, 3].forEach((k) => {
          const m = ch[k % ch.length] + 12;
          const o = this.ctx.createOscillator(); o.type = "sine";
          o.frequency.setValueAtTime(hz(m), bt + k * STEP * 2);
          const g = this.env(bt + k * STEP * 2, 0.42, 0.075, 0.005, 0.32);
          o.connect(g); g.connect(this.delay); g.connect(this.comp);
          o.start(bt + k * STEP * 2); o.stop(bt + k * STEP * 2 + 0.45);
        });
      }

      const delayMs = Math.max(0, (dropTime - this.ctx.currentTime) * 1000);
      setTimeout(() => { this.finale = true; this.victory = true; }, delayMs);
      return this._finaleShow;
    }

    playDropImpact(t) {
      const sub = this.ctx.createOscillator(); sub.type = "sine";
      sub.frequency.setValueAtTime(148, t);
      sub.frequency.exponentialRampToValueAtTime(36.7, t + 0.55); // D1!
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.001, t);
      sg.gain.exponentialRampToValueAtTime(0.42, t + 0.006);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.82);
      sub.connect(sg); sg.connect(this.comp); sub.start(t); sub.stop(t + 0.85);
      this.playNoise(t, 1.3, 0.14, 5800, "highpass", this.comp);
    }

    playWarmPadHit(t, midiNotes, dur, accent) {
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.7;
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(1150, t + dur);
      lp.connect(this.duck);
      for (const midi of midiNotes) {
        const o = this.ctx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(hz(midi), t);
        const o2 = this.ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.setValueAtTime(hz(midi), t); o2.detune.value = 5;
        const g = this.env(t, dur, 0.045 * accent, 0.025, dur * 0.45);
        const g2 = this.env(t, dur, 0.016 * accent, 0.025, dur * 0.45);
        o.connect(g); g.connect(lp); o2.connect(g2); g2.connect(lp);
        o.start(t); o2.start(t); o.stop(t + dur + 0.04); o2.stop(t + dur + 0.04);
      }
    }

    tickMeters(dt) {
      const decay = Math.exp(-dt * 7.5);
      for (const k of [...STEMS, "kick"]) this.stemMeters[k] *= decay;
      if (this.ctx && this._meterQueue.length) {
        const now = this.ctx.currentTime;
        let write = 0;
        for (let i = 0; i < this._meterQueue.length; i++) {
          const item = this._meterQueue[i];
          if (item.when <= now) { if (this.stemMeters[item.name] < item.val) this.stemMeters[item.name] = item.val; }
          else this._meterQueue[write++] = item;
        }
        this._meterQueue.length = write;
      }
    }

    get currentTime() { return this.ctx ? this.ctx.currentTime : 0; }

    scheduler() {
      if (!this.ctx || !this.running) return;
      // Guard against tab-switch / timer throttling bursts causing audio-popping step floods
      if (this.ctx.currentTime - this.nextStepTime > 0.35) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }
      const ahead = 0.14;
      while (this.nextStepTime < this.ctx.currentTime + ahead) {
        this.scheduleStep(this.stepIndex, this.nextStepTime);
        const absStep = this.totalSteps, stepTime = this.nextStepTime;
        for (const cb of this.onStepCallbacks) cb(this.stepIndex, absStep, stepTime);
        this.stepIndex = (this.stepIndex + 1) % LOOP_STEPS;
        this.totalSteps++;
        this.nextStepTime += STEP;
      }
    }

    // Disconnect every transient AudioNode once its source stops so the live graph stays tiny & click-free!
    disposeOnEnd(src, ...nodes) {
      src.onended = () => {
        for (const n of nodes) {
          if (n && typeof n.disconnect === "function") {
            try { n.disconnect(); } catch {}
          }
        }
        try { src.disconnect(); } catch {}
      };
    }

    scheduleStep(step, t) {
      const prog = this.shimmer ? PROG_HYPER : PROG_SKYLINE;
      const bar = Math.floor(step / STEPS_PER_BAR);
      const s = step % STEPS_PER_BAR;
      const sec = barSection(bar);
      const chord = prog.chords[bar];
      const root = prog.bassRoot[bar];
      const fifth = prog.bassFifth[bar];
      const barLeft = (STEPS_PER_BAR - s) * STEP - 0.03;

      if (s % 4 === 0) this.bumpMeter("kick", s === 0 ? 1.0 : 0.74, t);

      // ---- 1. DYNAMIC SECTION DRUMS (2-step verse -> 4/4 lift -> chorus -> breakbeat -> double-time -> climax!) ----
      if (drumKicksForBar(bar, this.finale).includes(s)) {
        this.playKick(t, s === 0 ? 1.0 : 0.86);
        this.bumpMeter("drums", s === 0 ? 1.0 : 0.8, t);
      }
      if (drumSnaresForBar(bar).includes(s)) {
        const heavy = sec === "chorus" || sec === "break";
        const displaced = sec === "counter1" && s > 12;
        this.playClap(t, heavy ? 0.84 : displaced ? 0.56 : 0.7);
        this.playMetallicSnare(t, heavy ? 0.7 : displaced ? 0.44 : 0.54, this.buses.drums.input);
        this.bumpMeter("drums", heavy ? 0.9 : 0.74, t);
      }
      // Subtle airy crash accents on Chorus drops (bars 8 & 20)
      if ((bar === 8 || bar === 20) && s === 0) {
        this.playNoise(t, 0.75, 0.085, 5800, "highpass", this.buses.drums.input);
      }
      // Hats adapt cleanly to each section groove
      if (sec === "verse" && (s === 2 || s === 10 || s === 6 || s === 14)) {
        this.playHat(t, s === 2 || s === 10, s === 2 || s === 10 ? 0.5 : 0.3);
      } else if (sec === "counter2") {
        this.playHat(t, s % 4 === 2, s % 2 === 0 ? 0.46 : 0.24);
      } else if (sec !== "verse" && s % 2 === 0) {
        const open = s % 4 === 2 && sec !== "counter1";
        this.playHat(t, open, open ? 0.58 : 0.34);
      }
      // Trap 32nd/64th rolls in chorus/counter1 + crisp lift & climax fills
      if ((sec === "chorus" || sec === "counter1") && bar % 2 === 1 && s === 14) {
        const sub = sec === "chorus" ? 4 : 3;
        for (let i = 0; i < sub; i++) this.playHat(t + i * (STEP / sub) * 1.35, false, 0.25 + i * 0.07);
      }
      if ((bar === 7 || bar === 23) && s >= 10) {
        this.playMetallicSnare(t, 0.22 + (s - 10) * 0.09, this.buses.drums.input);
      }
      if ((bar % 4 === 3) && s === 15) this.playLaserZap(t, 0.46);
      if (sec === "verse" && s === 7 && bar % 2 === 0) this.playMetallicSnare(t, 0.22, this.buses.drums.input);
      // TAPE 1 (drums): Rail Coupler glitch-IDM pitched rim/woodblock + shaker groove + blip fills!
      if (this.tapes.drums) {
        if (s % 2 === 1) this.playNoise(t, 0.026, 0.044, 6400, "highpass", this.buses.drums.input);
        if ([2, 5, 9, 13].includes(s)) this.playWoodRim(t, s === 5 || s === 13 ? 1180 : 880, 0.58);
        if (bar % 2 === 1 && (s === 7 || s === 15)) this.playLaserZap(t, 0.28);
      }

      // ---- 2. CHORDS (shiny bright add9/sus2/sus4/G6 electric keys + shimmering supersaw swell!) ----
      const cSteps = chordStepsForBar(bar);
      if (cSteps.includes(s)) {
        const nextHitStep = cSteps.find((cs) => cs > s) ?? STEPS_PER_BAR;
        const maxDur = Math.min(barLeft, (nextHitStep - s) * STEP - 0.025);
        const accent = s === 0 ? (sec === "chorus" || sec === "break" ? 0.9 : 0.8) : 0.58;
        this.playChord(t, chord, Math.max(0.18, maxDur), accent, sec === "chorus" || sec === "break" || this.finale);
        this.bumpMeter("chords", accent, t);
      }
      // TAPE 2 (chords): Sakura Rhodes sparkling cascading broken upper-structure FM bell chords!
      if (this.tapes.chords && (s === 2 || s === 6 || s === 10 || s === 14)) {
        const pool = prog.arpPool[bar];
        const b1 = pool[(s / 2) % pool.length];
        const b2 = safeHarmonyNote(b1, chord);
        this.playBellPluck(t, b1, Math.min(barLeft, STEP * 2.4), 0.52);
        this.playBellPluck(t + STEP * 0.5, Math.max(62, b2 + 12), Math.min(barLeft, STEP * 1.9), 0.36);
      }

      // ---- 3. BASS (clipped 808 + rubbery acid pop, strictly root/fifth/octave!) ----
      if (bassStepsForBar(bar).includes(s)) {
        let note = root;
        if (s === 6 || s === 14) note = (s === 14 && (sec === "chorus" || sec === "lift" || sec === "counter2")) ? fifth : root + 12;
        const dur = Math.min(barLeft, (s === 0 || s === 8) ? STEP * 2.0 : STEP * 1.35);
        this.playBass(t, note, Math.max(0.11, dur), s === 0 ? 0.92 : 0.72, s === 3 || s === 14);
        this.bumpMeter("bass", s === 0 ? 0.92 : 0.72, t);
      }
      // TAPE 3 (bass): Rubbery FM octave-counterbass bounce + warm low pedal swell on even bars!
      if (this.tapes.bass) {
        if (s === 0 && bar % 2 === 0) {
          const o = this.ctx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(hz(root + 12), t);
          const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 390;
          const g = this.env(t, barLeft, 0.072, 0.16, 0.38);
          o.connect(lp); lp.connect(g); g.connect(this.buses.bass.input);
          o.start(t); o.stop(t + barLeft + 0.03);
          this.disposeOnEnd(o, lp, g);
        }
        if (s === 5 || s === 13) {
          this.playBass(t, s === 5 ? fifth + 12 : root + 12, Math.min(barLeft, STEP * 1.25), 0.42, true);
        }
      }

      // ---- 4. ARP (rapid 16th-note trance/chiptune sparkle!) ----
      if (arpStepsForBar(bar, this.finale).includes(s)) {
        const pool = prog.arpPool[bar];
        const pat = (s + Math.floor(s / 4) + bar * 2) % pool.length;
        const midi = pool[pat];
        const pan = Math.sin(s * 0.9) * 0.42;
        this.playArp(t, midi, Math.min(barLeft, STEP * (sec === "chorus" || sec === "counter2" ? 0.95 : 1.4)), s % 4 === 0 ? 0.78 : 0.5, pan, sec === "chorus" || sec === "counter1" || this.victory);
        this.bumpMeter("arp", s % 4 === 0 ? 0.88 : 0.54, t);
      }
      // TAPE 4 (arp): Contrary-motion glistening stereo echo harp descending while main arp ascends!
      if (this.tapes.arp && (s === 1 || s === 5 || s === 9 || s === 13)) {
        const pool = prog.arpPool[bar];
        const idx = (pool.length - 1) - (Math.floor(s / 4) % pool.length);
        const hm = pool[idx] + 12 <= 93 ? pool[idx] + 12 : pool[idx];
        this.playBellPluck(t, hm, Math.min(barLeft, STEP * 1.8), 0.36, s % 8 === 1 ? -0.58 : 0.58);
      }

      // ---- 5. LEAD (hook + counterhooks + safe consonant harmony!) ----
      const melHit = prog.leadMelody.find((n) => n.s === step);
      if (melHit) {
        const isChorus = sec === "chorus" || sec === "break" || this.victory;
        const isLift = sec === "lift" || sec === "counter2" || this.finale;
        const harm = (isChorus || isLift) ? safeHarmonyNote(melHit.n, chord) : null;
        this.playLead(t, melHit.n, Math.min(barLeft, STEP * melHit.d * 0.92), isChorus ? 0.94 : 0.84, harm, isChorus, isLift);
        this.bumpMeter("lead", 0.94, t);
      }
      // TAPE 5 (lead): Singable flute/whistle countermelody answering inside breathing gaps of the lead!
      if (this.tapes.lead && !melHit && (s === 4 || s === 8 || s === 12 || (sec === "counter1" && s === 6))) {
        const pool = prog.arpPool[bar];
        const noteA = pool[(bar + Math.floor(s / 4)) % pool.length];
        const cm = noteA > 84 ? noteA - 12 : noteA;
        this.playBellPluck(t, cm, Math.min(barLeft, STEP * (sec === "verse" ? 2.6 : 1.7)), 0.48, s === 4 ? -0.25 : 0.25);
      }

      // ---- 6. BRASS (authentic multi-saw + chiff + resonant lip-sweep horn section!) ----
      const bSteps = brassStepsForBar(bar, this.victory);
      if (bSteps.includes(s)) {
        const nextBS = bSteps.find((bs) => bs > s) ?? STEPS_PER_BAR;
        const maxDur = Math.min(barLeft, (nextBS - s) * STEP - 0.025);
        const shortStab = s === 3 || s === 6 || s === 11 || s === 14;
        const bDur = Math.max(0.13, Math.min(maxDur, shortStab ? STEP * 1.4 : STEP * 2.9));
        const bAcc = sec === "chorus" || sec === "break" ? (this.victory ? 0.96 : 0.86) : (this.victory ? 0.82 : 0.72);
        this.playBrassHit(t, hornVoicing(chord), bDur, bAcc, this.buses.brass.input);
        this.bumpMeter("brass", bAcc, t);
      }
      // TAPE 6 (brass): Fanfare triple-tongue stabs & octave horn calls answering the end of 4-bar phrases!
      if (this.tapes.brass && ((bar % 2 === 1 && (s === 12 || s === 13 || s === 14)) || (sec === "counter2" && s === 10))) {
        const hv = hornVoicing(chord);
        this.playBrassHit(t, s === 14 ? [hv[1], hv[2] + 12] : [hv[0] + 12, hv[1] + 12], Math.min(barLeft, STEP * 0.95), 0.48, this.buses.brass.input);
      }
    }

    bumpMeter(name, val, when) {
      if (this._meterQueue.length < 160) this._meterQueue.push({ name, val, when });
    }

    env(t, dur, peak, attack = 0.005, release = 0.05) {
      const g = this.ctx.createGain();
      const a = Math.min(attack, dur * 0.35);
      const r = Math.max(a + 0.002, dur - Math.min(release, dur * 0.6));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
      g.gain.setValueAtTime(Math.max(0.0002, peak * 0.82), t + r);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      return g;
    }

    playKick(t, accent) {
      const bus = this.buses.drums.input;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(164, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.048);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.21);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.56 * accent, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.24);
      this.disposeOnEnd(o, g);
      this.playNoise(t, 0.014, 0.05 * accent, 2800, "highpass", bus);
      // Smooth click-free sidechain duck using setTargetAtTime (no instantaneous jump discontinuity!)
      const duckAmt = Math.min(1, this.stemLevels.drums);
      if (duckAmt > 0.15) {
        const dg = this.duck.gain, depth = Math.max(0.5, 1 - 0.36 * duckAmt * accent);
        dg.setTargetAtTime(depth, t, 0.005);
        dg.setTargetAtTime(1, t + 0.025, 0.085);
      }
    }

    // Glitch-IDM pitched woodblock/rimshot perc for Rail Coupler tape!
    playWoodRim(t, freq, accent) {
      const o = this.ctx.createOscillator(); o.type = "triangle";
      o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.62, t + 0.04);
      const bp = this.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = 3.2;
      const g = this.env(t, 0.055, 0.075 * accent, 0.001, 0.04);
      o.connect(bp); bp.connect(g); g.connect(this.buses.drums.input);
      o.start(t); o.stop(t + 0.065);
      this.disposeOnEnd(o, bp, g);
    }

    // Sparkling FM bell / counter-harp voice used by cassette tape countermelodies!
    playBellPluck(t, midi, dur, accent, panOffset = 0) {
      const f = hz(midi);
      const mod = this.ctx.createOscillator(); mod.type = "sine"; mod.frequency.setValueAtTime(f * 3, t);
      const mg = this.ctx.createGain();
      mg.gain.setValueAtTime(f * 0.85, t);
      mg.gain.exponentialRampToValueAtTime(1, t + Math.min(dur, 0.11));
      const car = this.ctx.createOscillator(); car.type = "sine"; car.frequency.setValueAtTime(f, t);
      const g = this.env(t, dur, 0.068 * accent, 0.003, dur * 0.72);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g);
      const nodes = [mod, mg, g];
      if (panOffset !== 0 && typeof this.ctx.createStereoPanner === "function") {
        const p = this.ctx.createStereoPanner(); p.pan.value = panOffset;
        g.connect(p); p.connect(this.buses.arp.input); nodes.push(p);
      } else {
        g.connect(this.buses.chords.input);
      }
      mod.start(t); car.start(t); mod.stop(t + dur + 0.02); car.stop(t + dur + 0.02);
      this.disposeOnEnd(car, ...nodes);
    }

    // SOPHIE-inspired pitched metallic snare ("pots & pans" crisp clang + tight body!)
    playMetallicSnare(t, accent, dest) {
      const body = this.ctx.createOscillator(); body.type = "triangle";
      body.frequency.setValueAtTime(410, t);
      body.frequency.exponentialRampToValueAtTime(195, t + 0.065);
      const bg = this.env(t, 0.085, 0.13 * accent, 0.002, 0.055);
      body.connect(bg); bg.connect(dest); body.start(t); body.stop(t + 0.095);
      this.disposeOnEnd(body, bg);

      const mod = this.ctx.createOscillator(); mod.type = "square"; mod.frequency.value = 695;
      const mg = this.ctx.createGain(); mg.gain.value = 260;
      const clang = this.ctx.createOscillator(); clang.type = "sine"; clang.frequency.setValueAtTime(1180, t);
      clang.frequency.exponentialRampToValueAtTime(840, t + 0.09);
      const cg = this.env(t, 0.095, 0.05 * accent, 0.001, 0.07);
      mod.connect(mg); mg.connect(clang.frequency); clang.connect(cg); cg.connect(dest);
      mod.start(t); clang.start(t); mod.stop(t + 0.1); clang.stop(t + 0.1);
      this.disposeOnEnd(clang, mod, mg, cg);
    }

    playLaserZap(t, accent) {
      const o = this.ctx.createOscillator(); o.type = "sawtooth";
      o.frequency.setValueAtTime(1760, t);
      o.frequency.exponentialRampToValueAtTime(293.66, t + 0.09); // snaps down to D4!
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3400; lp.Q.value = 2.0;
      const g = this.env(t, 0.095, 0.044 * accent, 0.002, 0.06);
      o.connect(lp); lp.connect(g); g.connect(this.buses.drums.input);
      o.start(t); o.stop(t + 0.11);
      this.disposeOnEnd(o, lp, g);
    }

    playClap(t, accent) {
      const bus = this.buses.drums.input;
      for (let i = 0; i < 3; i++) this.playNoise(t + i * 0.007, 0.036, 0.088 * accent, 1650 + i * 240, "bandpass", bus);
      this.playNoise(t + 0.018, 0.095, 0.1 * accent, 2400, "highpass", bus);
    }

    playHat(t, open, accent) {
      this.playNoise(t, open ? 0.1 : 0.026, (open ? 0.055 : 0.04) * accent, 7800, "highpass", this.buses.drums.input);
    }

    playNoise(t, dur, amp, freq, type, dest) {
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.9;
      const g = this.env(t, dur, amp, 0.002, dur * 0.8);
      src.connect(f); f.connect(g); g.connect(dest); src.start(t); src.stop(t + dur + 0.02);
      this.disposeOnEnd(src, f, g);
    }

    playChord(t, notes, dur, accent, wide = false) {
      const bus = this.buses.chords.input;
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.8;
      lp.frequency.setValueAtTime(wide ? 3200 : 2100, t);
      lp.frequency.exponentialRampToValueAtTime(860, t + dur);
      lp.connect(bus);
      let lastSrc = null;
      for (const [i, midi] of notes.entries()) {
        const f = hz(midi);
        const body = this.ctx.createOscillator(); body.type = "triangle"; body.frequency.setValueAtTime(f, t);
        const bg = this.env(t, dur, (i === 0 ? 0.068 : 0.052) * accent, 0.008, dur * 0.45);
        body.connect(bg); bg.connect(lp); body.start(t); body.stop(t + dur + 0.02);
        this.disposeOnEnd(body, bg);

        const pad = this.ctx.createOscillator(); pad.type = wide ? "sawtooth" : "sine";
        pad.frequency.setValueAtTime(f, t); pad.detune.value = i % 2 === 0 ? -7 : 7;
        const pg = this.env(t, dur, (wide ? 0.022 : 0.028) * accent, wide ? 0.018 : 0.016, dur * 0.48);
        pad.connect(pg); pg.connect(lp); pad.start(t); pad.stop(t + dur + 0.02);
        this.disposeOnEnd(pad, pg);
        lastSrc = pad;
      }
      if (lastSrc) {
        const prevEnd = lastSrc.onended;
        lastSrc.onended = () => {
          if (prevEnd) prevEnd();
          try { lp.disconnect(); } catch {}
        };
      }
    }

    // Hyperpop clipped 808 + rubbery acid-FM punch (routed into persistent shared bassShaper — zero leaks!)
    playBass(t, midi, dur, accent, acidPop = false) {
      const shaper = this.bassShaper;
      const sub = this.ctx.createOscillator(); sub.type = "sine";
      sub.frequency.setValueAtTime(hz(midi) * (acidPop ? 1.04 : 1.015), t);
      sub.frequency.exponentialRampToValueAtTime(hz(midi), t + 0.028);
      const sg = this.env(t, dur, 0.34 * accent, 0.003, 0.04);
      sub.connect(sg); sg.connect(shaper); sub.start(t); sub.stop(t + dur + 0.02);
      this.disposeOnEnd(sub, sg);

      const growl = this.ctx.createOscillator(); growl.type = acidPop ? "sawtooth" : "triangle";
      growl.frequency.setValueAtTime(hz(midi), t);
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = acidPop ? 3.5 : 1.6;
      lp.frequency.setValueAtTime(acidPop ? 1500 : 720, t);
      lp.frequency.exponentialRampToValueAtTime(220, t + dur);
      const g = this.env(t, dur, (acidPop ? 0.13 : 0.11) * accent, 0.003, 0.04);
      growl.connect(lp); lp.connect(g); g.connect(shaper);
      growl.start(t); growl.stop(t + dur + 0.02);
      this.disposeOnEnd(growl, lp, g);
    }

    // Sparkling 16th-note trance/chiptune arpeggio (auto-cleans every panner/filter/gain!)
    playArp(t, midi, dur, accent, panOffset = 0, chip = false) {
      const bus = this.buses.arp.input;
      const o = this.ctx.createOscillator(); o.type = chip ? "square" : "triangle"; o.frequency.setValueAtTime(hz(midi), t);
      const o2 = this.ctx.createOscillator(); o2.type = "sine"; o2.frequency.setValueAtTime(hz(midi) * 2, t);
      const g = this.env(t, dur, (chip ? 0.038 : 0.072) * accent, 0.002, dur * 0.72);
      const g2 = this.env(t, dur * 0.55, 0.024 * accent, 0.002, dur * 0.55);
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = chip ? 4200 : 6200;
      o.connect(g); o2.connect(g2); g.connect(lp); g2.connect(lp);
      const cleanList = [o2, g, g2, lp];
      if (typeof this.ctx.createStereoPanner === "function") {
        const p = this.ctx.createStereoPanner(); p.pan.value = panOffset;
        lp.connect(p); p.connect(bus); cleanList.push(p);
      } else { lp.connect(bus); }
      o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
      this.disposeOnEnd(o, ...cleanList);
    }

    // TRUE synth-brass horn section routed into persistent shared brassShaper (zero leaks!)
    playBrassHit(t, midiNotes, dur, accent, dest) {
      const out = dest === this.buses.brass.input ? this.brassShaper : dest;
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 2.6;
      const peakCut = Math.min(4800, 3200 + accent * 1200);
      lp.frequency.setValueAtTime(240, t);
      lp.frequency.exponentialRampToValueAtTime(peakCut, t + Math.min(0.036, dur * 0.28));
      lp.frequency.exponentialRampToValueAtTime(1450, t + dur);
      lp.connect(out);

      // Brass embouchure breath-chiff burst
      this.playNoise(t, Math.min(0.026, dur * 0.2), 0.08 * accent, 1650, "bandpass", lp);

      const cleanList = [lp];
      let vibGain = null;
      if (dur > 0.28) {
        const vib = this.ctx.createOscillator(); vib.type = "sine"; vib.frequency.value = 5.3;
        vibGain = this.ctx.createGain();
        vibGain.gain.setValueAtTime(0, t);
        vibGain.gain.setValueAtTime(0, t + 0.11);
        vibGain.gain.linearRampToValueAtTime(7, t + Math.min(dur, 0.34));
        vib.connect(vibGain); vib.start(t); vib.stop(t + dur + 0.03);
        cleanList.push(vib, vibGain);
      }

      const scale = 1 / Math.sqrt(Math.max(3, midiNotes.length));
      let lastSrc = null;
      for (const [i, midi] of midiNotes.entries()) {
        const f = hz(midi);
        for (const [j, det] of [-10, 0, 10].entries()) {
          const o = this.ctx.createOscillator(); o.type = "sawtooth";
          o.frequency.setValueAtTime(f * 0.986, t);
          o.frequency.exponentialRampToValueAtTime(f, t + 0.024);
          o.detune.value = det + (i % 2 === 0 ? -2 : 2);
          if (vibGain) vibGain.connect(o.detune);
          const g = this.env(t, dur, (j === 1 ? 0.05 : 0.03) * accent * scale, 0.016, dur * 0.38);
          o.connect(g); g.connect(lp);
          o.start(t); o.stop(t + dur + 0.03);
          this.disposeOnEnd(o, g);
          lastSrc = o;
        }
      }
      if (lastSrc) {
        const prevEnd = lastSrc.onended;
        lastSrc.onended = () => {
          if (prevEnd) prevEnd();
          for (const n of cleanList) try { n.disconnect(); } catch {}
        };
      }
    }

    // Hyperpop singing lead with auto-cleanup of every transient filter/gain/oscillator!
    playLead(t, midi, dur, accent, harmonyMidi = null, isChorus = false, isLift = false) {
      const bus = this.buses.lead.input;
      const f = hz(midi);
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = isChorus ? 1.8 : 1.0;
      lp.frequency.setValueAtTime(isChorus ? 5200 : 3800, t);
      lp.frequency.exponentialRampToValueAtTime(1750, t + dur);
      lp.connect(bus);
      let lastSrc = null;

      for (const det of (isChorus ? [-9, 0, 9] : [-5, 5])) {
        const saw = this.ctx.createOscillator(); saw.type = "sawtooth";
        saw.frequency.setValueAtTime(f, t); saw.detune.value = det;
        const sg = this.env(t, dur, (det === 0 ? 0.062 : 0.034) * accent, 0.008, 0.055);
        saw.connect(sg); sg.connect(lp); saw.start(t); saw.stop(t + dur + 0.02);
        this.disposeOnEnd(saw, sg);
        lastSrc = saw;
      }

      const mod = this.ctx.createOscillator(); mod.type = "sine"; mod.frequency.setValueAtTime(f * 2, t);
      const mg = this.ctx.createGain();
      mg.gain.setValueAtTime(f * 1.15, t);
      mg.gain.exponentialRampToValueAtTime(1, t + Math.min(dur, 0.14));
      const bell = this.ctx.createOscillator(); bell.type = "sine"; bell.frequency.setValueAtTime(f, t);
      const bg = this.env(t, Math.min(dur, 0.34), 0.06 * accent, 0.003, 0.12);
      mod.connect(mg); mg.connect(bell.frequency); bell.connect(bg); bg.connect(lp);
      mod.start(t); bell.start(t); mod.stop(t + dur + 0.02); bell.stop(t + dur + 0.02);
      this.disposeOnEnd(bell, mod, mg, bg);

      if (isChorus || isLift) {
        const sq = this.ctx.createOscillator(); sq.type = "square"; sq.frequency.setValueAtTime(f, t);
        const qg = this.env(t, dur, 0.02 * accent, 0.006, 0.05);
        sq.connect(qg); qg.connect(lp); sq.start(t); sq.stop(t + dur + 0.02);
        this.disposeOnEnd(sq, qg);
      }

      if (harmonyMidi !== null) {
        const hf = hz(harmonyMidi);
        const hOsc = this.ctx.createOscillator(); hOsc.type = "sawtooth";
        hOsc.frequency.setValueAtTime(hf, t); hOsc.detune.value = -4;
        const hg = this.env(t, dur, 0.028 * accent, 0.012, 0.065);
        hOsc.connect(hg); hg.connect(lp); hOsc.start(t); hOsc.stop(t + dur + 0.02);
        this.disposeOnEnd(hOsc, hg);
      }

      if (lastSrc) {
        const prevEnd = lastSrc.onended;
        lastSrc.onended = () => {
          if (prevEnd) prevEnd();
          try { lp.disconnect(); } catch {}
        };
      }
    }

    fx(kind, opts = 0) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime, dest = this.comp;
      if (kind === "step") { this.playNoise(t, 0.03, 0.02, 520, "bandpass", dest); return; }
      if (kind === "horn") {
        const ch = this.currentChord(), boat = opts === "boat";
        [ch[0], boat ? ch[2] - 12 : ch[1]].forEach((m) => {
          const o = this.ctx.createOscillator(); o.type = "triangle";
          o.frequency.setValueAtTime(hz(boat ? m - 12 : m), t);
          const g = this.env(t, boat ? 0.45 : 0.16, boat ? 0.11 : 0.065, boat ? 0.05 : 0.01, boat ? 0.2 : 0.06);
          o.connect(g); g.connect(dest); o.start(t); o.stop(t + (boat ? 0.48 : 0.18));
        });
        return;
      }
      if (kind === "bump") {
        const o = this.ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.14);
        const g = this.env(t, 0.16, 0.16, 0.004, 0.12);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.18);
        return;
      }
      if (kind === "jam") {
        this.playNoise(t, 0.24, 0.09, 1400, "bandpass", dest);
        [155, 165].forEach((f) => {
          const o = this.ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t);
          const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520;
          const g = this.env(t, 0.28, 0.06, 0.005, 0.18);
          o.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.3);
        });
        return;
      }
      if (kind === "tag") {
        this.playNoise(t, 0.08, 0.07, 4200, "highpass", dest);
        const ch = this.currentChord();
        [ch[0] + 12, ch[2] + 12].forEach((m, i) => {
          const o = this.ctx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(hz(m), t + 0.05 + i * 0.05);
          const g = this.env(t + 0.05 + i * 0.05, 0.18, 0.08, 0.004, 0.12);
          o.connect(g); g.connect(dest); o.start(t + 0.05 + i * 0.05); o.stop(t + 0.25 + i * 0.05);
        });
        return;
      }
      if (kind === "clash_enemy") {
        const ch = this.currentChord();
        const o = this.ctx.createOscillator(); o.type = "square";
        o.frequency.setValueAtTime(hz(ch[opts % ch.length] - 12), t);
        const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 780;
        const g = this.env(t, 0.11, 0.055, 0.003, 0.07);
        o.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.13);
        return;
      }
      if (kind === "door") {
        const ch = this.currentChord();
        [ch[0] + 12, ch[2] + 12].forEach((m, i) => {
          const at = t + i * 0.055, o = this.ctx.createOscillator();
          o.type = "sine"; o.frequency.setValueAtTime(hz(m), at);
          const g = this.env(at, 0.14, 0.06, 0.004, 0.1);
          o.connect(g); g.connect(dest); o.start(at); o.stop(at + 0.16);
        });
        return;
      }
      if (kind === "poweron") {
        const hv = hornVoicing(this.currentChord());
        [
          { dt: 0, dur: 0.14, notes: hv.slice(0, 3), acc: 0.85 },
          { dt: 0.15, dur: 0.14, notes: hv, acc: 0.9 },
          { dt: 0.3, dur: 0.52, notes: hv, acc: 1.05 },
        ].forEach((hit) => this.playBrassHit(t + hit.dt, hit.notes, hit.dur, hit.acc, dest));
        return;
      }
      if (kind === "item" || kind === "tape" || kind === "unlock" || kind === "broadcast") {
        const ch = this.currentChord();
        const notes = kind === "unlock" || kind === "broadcast"
          ? [...ch, ch[0] + 12, ch[2] + 12]
          : [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24];
        notes.forEach((m, i) => {
          const at = t + i * (kind === "tape" ? 0.05 : 0.065), o = this.ctx.createOscillator();
          o.type = "sine"; o.frequency.setValueAtTime(hz(m), at);
          const g = this.env(at, 0.34, 0.095, 0.006, 0.24);
          o.connect(g); g.connect(this.delay); g.connect(dest); o.start(at); o.stop(at + 0.38);
        });
        return;
      }
      if (kind === "count") {
        const down = opts === 0;
        const o = this.ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(down ? 1046 : 784, t);
        const g = this.env(t, 0.05, down ? 0.09 : 0.055, 0.002, 0.04);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.06);
        return;
      }
      if (kind === "hit") {
        const stem = typeof opts === "object" ? opts.stem : "lead";
        const lane = typeof opts === "object" ? opts.lane : opts;
        if (stem === "drums") { this.playNoise(t, 0.025, 0.04, 3400 + lane * 500, "highpass", dest); return; }
        const ch = this.currentChord();
        const midi = ch[lane % ch.length] + (stem === "bass" ? -12 : 12);
        const o = this.ctx.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(hz(midi), t);
        const g = this.env(t, 0.085, 0.065, 0.002, 0.065);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.1);
        return;
      }
      if (kind === "dash" || kind === "syncdash") {
        const sync = kind === "syncdash";
        this.playNoise(t, sync ? 0.18 : 0.11, sync ? 0.065 : 0.04, sync ? 1600 : 950, "bandpass", dest);
        if (sync) {
          const ch = this.currentChord();
          const o = this.ctx.createOscillator(); o.type = "sine";
          o.frequency.setValueAtTime(hz(ch[0] + 12), t);
          o.frequency.exponentialRampToValueAtTime(hz(ch[2] + 12), t + 0.11);
          const g = this.env(t, 0.16, 0.075, 0.004, 0.12);
          o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.18);
        }
        return;
      }
      if (kind === "portal") {
        const o = this.ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.22);
        o.frequency.exponentialRampToValueAtTime(320, t + 0.4);
        const g = this.env(t, 0.44, 0.12, 0.015, 0.28);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.46);
        this.playNoise(t, 0.3, 0.05, 800, "bandpass", dest);
        return;
      }
      if (kind === "cat") {
        const ch = this.currentChord();
        [ch[2] + 12, ch[0] + 24].forEach((m, i) => {
          const at = t + i * 0.09, o = this.ctx.createOscillator();
          o.type = "sine"; o.frequency.setValueAtTime(hz(m), at);
          const g = this.env(at, 0.14, 0.075, 0.008, 0.1);
          o.connect(g); g.connect(dest); o.start(at); o.stop(at + 0.16);
        });
        return;
      }
      if (kind === "miss") {
        const o = this.ctx.createOscillator(); o.type = "triangle";
        o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(88, t + 0.1);
        const g = this.env(t, 0.11, 0.045, 0.002, 0.08);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.12);
        return;
      }
      if (kind === "toggle") {
        const ch = this.currentChord();
        const o = this.ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(hz(ch[0] + 12), t);
        const g = this.env(t, 0.07, 0.06, 0.002, 0.05);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.08);
        return;
      }
      if (kind === "jump") {
        const o = this.ctx.createOscillator(); o.type = "triangle";
        o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(580, t + 0.14);
        const g = this.env(t, 0.18, 0.11, 0.004, 0.12);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.2);
      }
    }
  }

  window.PirateAudio = PirateAudio;
  window.PIRATE_CONSTS = { BPM, BEAT, STEP, LOOP_BARS, LOOP_STEPS, STEMS, barSection, PENTA_PCS };
})();
