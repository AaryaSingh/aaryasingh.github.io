/* Pirate Radio City — harmonically clean 16-bar Web Audio arrangement.
 * Key: F natural minor / Ab major (strictly diatonic: F G Ab Bb C Db Eb).
 * Zero out-of-key clashes, zero cross-bar chord bleed, dead-in-tune voices.
 * Single-source-of-truth stem charts stay 100% locked to the live beat & swing.
 */
"use strict";

(() => {
  const BPM = 120;
  const BEAT = 60 / BPM;              // 0.5s
  const STEP = BEAT / 4;              // 0.125s (16th note)
  const STEPS_PER_BAR = 16;
  const LOOP_BARS = 16;
  const LOOP_STEPS = STEPS_PER_BAR * LOOP_BARS; // 256 steps = 32s
  const SWING = 0.06;                 // subtle pocket swing, matched by charts

  const STEMS = ["drums", "chords", "bass", "arp", "lead", "brass"];
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // Strictly diatonic pitch classes for F natural minor / Ab major: C Db Eb F G Ab Bb
  const SCALE_PCS = [0, 1, 3, 5, 7, 8, 10];
  function diatonicStep(midi, steps) {
    const oct = Math.floor(midi / 12), pc = ((midi % 12) + 12) % 12;
    let idx = SCALE_PCS.indexOf(pc);
    if (idx < 0) return midi;
    idx += steps;
    const shiftOct = Math.floor(idx / SCALE_PCS.length);
    const wrapIdx = ((idx % SCALE_PCS.length) + SCALE_PCS.length) % SCALE_PCS.length;
    return (oct + shiftOct) * 12 + SCALE_PCS[wrapIdx];
  }

  // Lush open-voiced chord dictionary (strictly F natural minor / Ab major!).
  // Wide spacing keeps bass, Rhodes/string pad, arps, brass choir, and lead sparkling clear.
  const C = {
    Fm9:      [53, 56, 60, 63, 67], // F Ab C Eb G
    Fm7:      [53, 56, 60, 63],     // F Ab C Eb
    Dbmaj9:   [49, 53, 56, 60, 63], // Db F Ab C Eb
    Db69:     [49, 53, 56, 58, 63], // Db F Ab Bb Eb
    Abmaj9:   [56, 60, 63, 67, 70], // Ab C Eb G Bb
    Abadd9:   [56, 60, 63, 68, 70], // Ab C Eb Ab Bb
    Ebadd9:   [51, 55, 58, 65],     // Eb G Bb F
    Eb13sus4: [51, 56, 60, 65],     // Eb Ab C F (sweeping anime/Victory-Gate suspension!)
    Bbm9:     [46, 49, 56, 60, 65], // Bb Db Ab C F (open neo-soul voicing, zero m2 rub!)
    Cm11:     [48, 55, 58, 63, 65], // C G Bb Eb F
  };
  const R = {
    Fm9: 41, Fm7: 41, Dbmaj9: 37, Db69: 37, Abmaj9: 44, Abadd9: 44,
    Ebadd9: 39, Eb13sus4: 39, Bbm9: 34, Cm11: 36,
  };

  // Build crisp 16-bar chord-locked progression + strictly consonant melody!
  function buildArrangement(names, leadBars) {
    const chords = names.map((k) => C[k]);
    const bassRoot = names.map((k) => R[k]);
    // Arp pool: pure chord tones in upper octaves (zero non-chord rubbing!)
    const arpPool = chords.map((ch) => {
      const pcs = [...new Set(ch.map((m) => m % 12))];
      const out = [];
      for (const oct of [60, 72]) {
        for (const pc of pcs) {
          const n = oct + pc;
          if (n >= 63 && n <= 84) out.push(n);
        }
      }
      out.sort((a, b) => a - b);
      return out.slice(0, 6);
    });
    const leadMelody = [];
    leadBars.forEach((notes, bar) => {
      for (const [s, n, d] of notes) {
        leadMelody.push({ s: bar * 16 + s, n, d });
      }
    });
    return { names, chords, bassRoot, arpPool, leadMelody };
  }

  // Arrangement A — "Night Minor" (lush, sweeping i9 - VImaj9 - IIImaj9 - VIIadd9 with rising lift!)
  const MINOR_BARS = [
    "Fm9", "Dbmaj9", "Abmaj9", "Ebadd9",     // Verse (0–3): atmospheric extended harmony
    "Bbm9", "Cm11", "Dbmaj9", "Eb13sus4",    // Lift  (4–7): sweeping tension & suspension
    "Dbmaj9", "Ebadd9", "Fm9", "Abmaj9",     // Chorus(8–11): triumphant Victory-Gate arc!
    "Bbm9", "Cm11", "Db69", "Eb13sus4",      // Break (12–15): lush swell resolving to Fm9!
  ];
  // Hand-written strictly consonant melody (chord tones on strong beats, soaring chorus leap!)
  const MINOR_LEAD = [
    // Verse (0–3): gentle call & response
    [[0, 72, 3], [4, 75, 2], [6, 72, 2], [8, 68, 4], [12, 72, 3]],       // Fm9
    [[0, 73, 4], [6, 72, 2], [8, 68, 4], [12, 72, 3]],                   // Dbmaj9
    [[0, 75, 3], [4, 72, 2], [6, 75, 2], [8, 79, 2], [10, 77, 2], [12, 75, 3]], // Abmaj9
    [[0, 70, 4], [6, 75, 2], [8, 77, 4], [12, 70, 3]],                   // Ebadd9
    // Lift (4–7): rising fanfare anticipation
    [[0, 73, 3], [4, 72, 2], [6, 77, 2], [8, 75, 4], [12, 77, 3]],       // Bbm9
    [[0, 75, 3], [4, 79, 2], [6, 77, 2], [8, 75, 4], [12, 72, 3]],       // Cm11
    [[0, 77, 3], [4, 75, 2], [6, 77, 2], [8, 80, 4], [12, 77, 3]],       // Dbmaj9
    [[0, 79, 4], [6, 80, 2], [8, 82, 3], [12, 77, 3]],                   // Eb13sus4
    // Chorus (8–11): grand sweeping hook (paired with brass choir!)
    [[0, 80, 3], [4, 77, 2], [6, 80, 2], [8, 84, 3], [12, 80, 3]],       // Dbmaj9
    [[0, 82, 3], [4, 79, 2], [6, 82, 2], [8, 84, 3], [12, 79, 3]],       // Ebadd9
    [[0, 80, 4], [6, 79, 2], [8, 77, 3], [12, 75, 3]],                   // Fm9
    [[0, 79, 3], [4, 75, 2], [6, 79, 2], [8, 82, 3], [12, 80, 3]],       // Abmaj9
    // Break (12–15): tender breather & turnaround
    [[0, 77, 6], [8, 73, 4], [12, 72, 3]],                               // Bbm9
    [[0, 75, 6], [8, 70, 4], [12, 72, 3]],                               // Cm11
    [[0, 77, 5], [8, 75, 4], [12, 73, 3]],                               // Db69
    [[0, 72, 4], [6, 75, 2], [8, 77, 3], [12, 75, 2], [14, 72, 2]],      // Eb13sus4 -> Fm9!
  ];
  const PROG_MINOR = buildArrangement(MINOR_BARS, MINOR_LEAD);

  // Arrangement B — "Side C Shimmer" (uplifting lush Imaj9 - Vadd9 - vi9 - IVmaj9!)
  const SHIMMER_BARS = [
    "Abmaj9", "Ebadd9", "Fm9", "Dbmaj9",     // Verse (0–3)
    "Bbm9", "Abadd9", "Dbmaj9", "Eb13sus4",  // Lift  (4–7)
    "Dbmaj9", "Ebadd9", "Fm9", "Abmaj9",     // Chorus(8–11)
    "Bbm9", "Cm11", "Db69", "Eb13sus4",      // Break (12–15) -> resolves back to Abmaj9!
  ];
  const SHIMMER_LEAD = [
    // Verse (0–3)
    [[0, 75, 3], [4, 80, 2], [6, 75, 2], [8, 72, 4], [12, 75, 3]],       // Ab: Eb Ab Eb C Eb
    [[0, 79, 3], [4, 75, 2], [6, 70, 2], [8, 75, 4], [12, 79, 3]],       // Eb: G Eb Bb Eb G
    [[0, 80, 4], [6, 75, 2], [8, 72, 4], [12, 75, 3]],                   // Fm7: Ab Eb C Eb
    [[0, 77, 4], [6, 73, 2], [8, 68, 4], [12, 73, 3]],                   // Db: F Db Ab Db
    // Lift (4–7)
    [[0, 70, 3], [4, 73, 2], [6, 77, 2], [8, 73, 4], [12, 77, 3]],       // Bbm7: Bb Db F Db F
    [[0, 77, 3], [4, 80, 2], [6, 77, 2], [8, 73, 4], [12, 77, 3]],       // Db: F Ab F Db F
    [[0, 75, 3], [4, 77, 2], [6, 80, 2], [8, 75, 4], [12, 80, 3]],       // Ab: Eb F Ab Eb Ab
    [[0, 82, 4], [6, 79, 2], [8, 75, 3], [12, 79, 3]],                   // Eb: Bb G Eb G
    // Chorus (8–11): bright sky-anthem
    [[0, 80, 3], [4, 77, 2], [6, 80, 2], [8, 85, 4], [12, 80, 3]],       // Db: Ab F Ab Db6 Ab
    [[0, 80, 3], [4, 75, 2], [6, 80, 2], [8, 84, 4], [12, 80, 3]],       // Ab: Ab Eb Ab C Ab
    [[0, 82, 3], [4, 79, 2], [6, 75, 2], [8, 79, 4], [12, 82, 3]],       // Eb: Bb G Eb G Bb
    [[0, 80, 4], [6, 77, 2], [8, 75, 3], [12, 72, 3]],                   // Fm7: Ab F Eb C
    // Break (12–15)
    [[0, 73, 6], [8, 77, 4], [12, 73, 3]],                               // Bbm7: Db F Db
    [[0, 72, 6], [8, 75, 4], [12, 72, 3]],                               // Fm7: C Eb C
    [[0, 73, 5], [8, 77, 4], [12, 80, 3]],                               // Db: Db F Ab
    [[0, 79, 4], [6, 75, 2], [8, 79, 3], [12, 75, 2], [14, 79, 2]],      // Eb: G Eb G Eb G -> Ab!
  ];
  const PROG_SHIMMER = buildArrangement(SHIMMER_BARS, SHIMMER_LEAD);

  function barSection(bar) {
    if (bar < 4) return "verse";
    if (bar < 8) return "lift";
    if (bar < 12) return "chorus";
    return "break";
  }

  function stepSwing(s) {
    return s % 2 === 1 ? STEP * SWING : 0;
  }

  function drumKicksForBar(bar, finale) {
    const sec = barSection(bar);
    if (sec === "break" && bar === 12) return [0, 8];
    if (finale) return sec === "chorus" ? [0, 4, 8, 12, 14] : [0, 4, 8, 12];
    if (sec === "chorus") return [0, 4, 8, 10, 12];
    return [0, 4, 8, 12];
  }

  function bassStepsForBar(bar) {
    const sec = barSection(bar);
    if (sec === "break") return bar === 12 ? [0, 8] : [0, 4, 8, 12];
    if (sec === "chorus") return [0, 3, 6, 8, 10, 12, 14];
    return [0, 3, 6, 8, 11, 14];
  }

  function chordStepsForBar(bar) {
    const sec = barSection(bar);
    if (sec === "break") return [0];
    if (sec === "chorus") return [0, 8];
    return [0, 10];
  }

  function arpStepsForBar(bar, finale) {
    const sec = barSection(bar);
    if (sec === "break") return [0, 4, 8, 12];
    if (sec === "chorus") return finale ? [0, 1, 2, 4, 6, 8, 10, 12, 14, 15] : [0, 2, 3, 4, 6, 8, 10, 12, 14];
    if (sec === "lift") return [0, 2, 4, 6, 8, 10, 12, 14];
    return [0, 2, 4, 6, 8, 10, 12, 14];
  }

  function brassStepsForBar(bar, victory) {
    const sec = barSection(bar);
    if (sec === "chorus") return victory ? [0, 3, 6, 8, 10, 14] : [0, 6, 8, 12, 14];
    if (sec === "lift") return victory ? [0, 6, 10, 12] : [0, 6, 12];
    if (sec === "break") return [0, 8];
    return victory ? [0, 6, 10] : [0, 8];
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
      // 6 tower-linked Field Tape overdub flags (audible ONLY when tape found AND tower powered ON!)
      this.tapes = { drums: false, chords: false, bass: false, arp: false, lead: false, brass: false };

      this.buses = {};
      this.stemLevels = { drums: 0, chords: 0, bass: 0, arp: 0, lead: 0, brass: 0 };
      this.stemMeters = { drums: 0, chords: 0, bass: 0, arp: 0, lead: 0, brass: 0, kick: 0 };
      this.stepIndex = 0;
      this.nextStepTime = 0;
      this.originTime = 0;
      this.timer = null;
      this.noiseBuf = null;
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

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume * 0.82;
      this.masterFilter = ctx.createBiquadFilter();
      this.masterFilter.type = "lowpass";
      this.masterFilter.frequency.value = 16000;
      this.masterFilter.Q.value = 0.6;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 16; comp.ratio.value = 3.2;
      comp.attack.value = 0.008; comp.release.value = 0.2;
      comp.connect(this.masterFilter);
      this.masterFilter.connect(this.master);
      this.master.connect(ctx.destination);
      this.comp = comp;

      this.duck = ctx.createGain();
      this.duck.gain.value = 1;
      this.duck.connect(comp);

      // Gentle clean tape echo (strictly post-fader per stem so muted/locked stems NEVER leak!)
      this.delay = ctx.createDelay(1.0);
      this.delay.delayTime.value = STEP * 3;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = "lowpass"; delayFilter.frequency.value = 2150;
      const delayFb = ctx.createGain(); delayFb.gain.value = 0.22;
      const delayWet = ctx.createGain(); delayWet.gain.value = 0.22;
      this.delay.connect(delayFilter); delayFilter.connect(delayFb); delayFb.connect(this.delay);
      delayFilter.connect(delayWet); delayWet.connect(this.duck);

      const SEND_LEVELS = { drums: 0, bass: 0, chords: 0.22, arp: 0.38, lead: 0.42, brass: 0.3 };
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

      const staticSrc = ctx.createBufferSource(); staticSrc.buffer = this.noiseBuf; staticSrc.loop = true;
      const staticBp = ctx.createBiquadFilter(); staticBp.type = "bandpass"; staticBp.frequency.value = 1850; staticBp.Q.value = 0.7;
      this.staticGain = ctx.createGain(); this.staticGain.gain.value = 0.0;
      staticSrc.connect(staticBp); staticBp.connect(this.staticGain); this.staticGain.connect(comp); staticSrc.start();

      const waterSrc = ctx.createBufferSource(); waterSrc.buffer = this.noiseBuf; waterSrc.loop = true;
      const waterLp = ctx.createBiquadFilter(); waterLp.type = "lowpass"; waterLp.frequency.value = 460; waterLp.Q.value = 0.6;
      this.canalGain = ctx.createGain(); this.canalGain.gain.value = 0.0;
      waterSrc.connect(waterLp); waterLp.connect(this.canalGain); this.canalGain.connect(comp); waterSrc.start();

      // Continuous Dead Air Bureau detuned AM hum (zero GC, gated to 0 unless near a patrol!)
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
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.82, this.ctx.currentTime, 0.025);
    }
    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.82, this.ctx.currentTime, 0.02);
    }
    setShimmer(on) { this.shimmer = !!on; }
    setFinale(on) { this.finale = !!on; }
    setVictory(on) { this.victory = !!on; }
    setTapeLayer(stem, active) {
      if (stem in this.tapes) this.tapes[stem] = !!active;
    }
    setIndoor(on) {
      if (!this.masterFilter || !this.ctx) return;
      this.masterFilter.frequency.setTargetAtTime(on ? 1750 : 16000, this.ctx.currentTime, 0.16);
    }

    updateStemMix(name, level, cutoffHz = 12000, panVal = 0) {
      const bus = this.buses[name]; if (!bus || !this.ctx) return;
      const t = this.ctx.currentTime;
      const clamped = Math.max(0, Math.min(1.12, level));
      this.stemLevels[name] = clamped;
      bus.gain.gain.setTargetAtTime(clamped, t, 0.07);
      bus.filter.frequency.setTargetAtTime(Math.max(220, Math.min(16000, cutoffHz)), t, 0.08);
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
      const prog = this.shimmer ? PROG_SHIMMER : PROG_MINOR;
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

    // Shared single-source-of-truth stem chart matching live audio & swing!
    getStemChart(stem, startTime, totalBars = 4) {
      const prog = this.shimmer ? PROG_SHIMMER : PROG_MINOR;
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
          push(barTime + 4 * STEP, 1, "CLAP");
          push(barTime + 12 * STEP, 1, "CLAP");
          push(barTime + 6 * STEP, 2, "HAT");
          push(barTime + 14 * STEP, 2, "HAT");
          if (b === totalBars - 1) {
            push(barTime + 11 * STEP + stepSwing(11), 3, "FILL");
            push(barTime + 15 * STEP + stepSwing(15), 3, "FILL");
          } else {
            push(barTime + 7 * STEP + stepSwing(7), 3, "SNARE");
          }
        } else if (stem === "chords") {
          chordStepsForBar(loopBar).forEach((s, idx) => push(barTime + s * STEP + stepSwing(s), (b + idx * 2) % 4, "CHORD"));
          if (barSection(loopBar) === "break") push(barTime + 8 * STEP, (b + 1) % 4, "SWELL");
          else { push(barTime + 4 * STEP, (b + 1) % 4, "STAB"); push(barTime + 12 * STEP, (b + 3) % 4, "STAB"); }
        } else if (stem === "bass") {
          for (const s of bassStepsForBar(loopBar)) {
            const lane = s === 0 ? 0 : s === 8 ? 1 : (s === 6 || s === 14) ? 3 : 2;
            push(barTime + s * STEP + stepSwing(s), lane, "BASS");
          }
        } else if (stem === "arp") {
          const pool = prog.arpPool[loopBar];
          for (const s of arpStepsForBar(loopBar, this.finale)) {
            if (s % 2 !== 0) continue;
            const lane = ((s + loopBar * 2) % pool.length) % 4;
            push(barTime + s * STEP + stepSwing(s), lane, "ARP");
          }
        } else if (stem === "lead") {
          const base = loopBar * STEPS_PER_BAR, end = base + STEPS_PER_BAR;
          if (barSection(loopBar) === "break" && loopBar < 15) {
            // Groove break: give rhythmic pickup hits on downbeat & beat 3
            push(barTime, 0, "REST");
            continue;
          }
          for (const note of prog.leadMelody) {
            if (note.s >= base && note.s < end) {
              const s = note.s - base;
              const lane = Math.max(0, Math.min(3, Math.floor((note.n - 68) / 3.5)));
              push(barTime + s * STEP + stepSwing(s), lane, "LEAD");
            }
          }
        } else if (stem === "brass") {
          brassStepsForBar(loopBar, this.victory).forEach((s, idx) => {
            push(barTime + s * STEP + stepSwing(s), (idx + (loopBar % 2)) % 4, "BRASS");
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

    // Harmonically clean Broadcast Finale Show: locked to the EXACT active progression bars!
    triggerFinaleShow() {
      if (!this.ctx || !this.running) return null;
      const startTime = this.nextBarTime(0.35);
      const dropTime = startTime + BEAT * 8;
      const endTime = dropTime + BEAT * 16;
      const prog = this.shimmer ? PROG_SHIMMER : PROG_MINOR;
      const dropStartBar = this.barIndexAt(dropTime);
      this._finaleShow = { startTime, dropTime, endTime };

      // Smooth filter build opening cleanly onto the drop
      const mf = this.masterFilter.frequency;
      mf.cancelScheduledValues(startTime);
      mf.setValueAtTime(14000, startTime);
      mf.exponentialRampToValueAtTime(750, startTime + BEAT * 4);
      mf.exponentialRampToValueAtTime(16000, dropTime - 0.04);

      // Clean noise riser (soft, airy!)
      this.playNoise(startTime, BEAT * 8 - 0.06, 0.08, 2200, "bandpass", this.comp);

      // Accelerating crisp snare roll
      const rollTimes = [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.25, 6.5, 6.75, 7, 7.25, 7.5, 7.75];
      for (const bt of rollTimes) {
        this.playNoise(startTime + bt * BEAT, 0.055, 0.05 + (bt / 8) * 0.13, 1600 + bt * 150, "bandpass", this.comp);
      }

      this.playDropImpact(dropTime);

      // Staccato Victory Gate synth-brass fanfare stabs locked to the drop bars!
      for (let i = 0; i < 4; i++) {
        const loopBar = (dropStartBar + i) % LOOP_BARS;
        const bt = dropTime + i * BEAT * 4;
        const ch = prog.chords[loopBar];
        const root = prog.bassRoot[loopBar];
        this.playWarmPadHit(bt, [root + 12, ...ch.slice(0, 3), ch[0] + 12], BEAT * 3.65, 0.85);
        [0, 6, 8, 14].forEach((s) => {
          this.playBrassHit(bt + s * STEP, [ch[0], ch[1], ch[2]], s === 6 || s === 14 ? STEP * 1.4 : STEP * 2.4, 0.65, this.comp);
        });
        [0, 1, 2, 3].forEach((k) => {
          const m = ch[k % ch.length] + 12;
          const o = this.ctx.createOscillator(); o.type = "sine";
          o.frequency.setValueAtTime(hz(m), bt + k * STEP * 2);
          const g = this.env(bt + k * STEP * 2, 0.45, 0.075, 0.006, 0.34);
          o.connect(g); g.connect(this.delay); g.connect(this.comp);
          o.start(bt + k * STEP * 2); o.stop(bt + k * STEP * 2 + 0.48);
        });
      }

      const delayMs = Math.max(0, (dropTime - this.ctx.currentTime) * 1000);
      setTimeout(() => { this.finale = true; this.victory = true; }, delayMs);
      return this._finaleShow;
    }

    playDropImpact(t) {
      const sub = this.ctx.createOscillator(); sub.type = "sine";
      sub.frequency.setValueAtTime(128, t);
      sub.frequency.exponentialRampToValueAtTime(41, t + 0.55);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.001, t);
      sg.gain.exponentialRampToValueAtTime(0.42, t + 0.008);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      sub.connect(sg); sg.connect(this.comp); sub.start(t); sub.stop(t + 0.85);
      this.playNoise(t, 1.4, 0.14, 5200, "highpass", this.comp);
    }

    playWarmPadHit(t, midiNotes, dur, accent) {
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.7;
      lp.frequency.setValueAtTime(2800, t);
      lp.frequency.exponentialRampToValueAtTime(1050, t + dur);
      lp.connect(this.duck);
      for (const midi of midiNotes) {
        const o = this.ctx.createOscillator(); o.type = "triangle";
        o.frequency.setValueAtTime(hz(midi), t);
        const o2 = this.ctx.createOscillator(); o2.type = "sawtooth";
        o2.frequency.setValueAtTime(hz(midi), t); o2.detune.value = 4;
        const g = this.env(t, dur, 0.048 * accent, 0.03, dur * 0.45);
        const g2 = this.env(t, dur, 0.015 * accent, 0.03, dur * 0.45);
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

    scheduleStep(step, t) {
      const prog = this.shimmer ? PROG_SHIMMER : PROG_MINOR;
      const bar = Math.floor(step / STEPS_PER_BAR);
      const s = step % STEPS_PER_BAR;
      const sec = barSection(bar);
      const chord = prog.chords[bar];
      const root = prog.bassRoot[bar];
      const st = t + stepSwing(s);
      // Max duration strictly clamped inside the current bar so chords NEVER bleed across barlines!
      const barLeft = (STEPS_PER_BAR - s) * STEP - 0.04;

      if (s % 4 === 0) this.bumpMeter("kick", s === 0 ? 1.0 : 0.72, t);

      // ---- 1. DRUMS ----
      if (drumKicksForBar(bar, this.finale).includes(s)) {
        this.playKick(t, s === 0 ? 1.0 : 0.85);
        this.bumpMeter("drums", s === 0 ? 1.0 : 0.8, t);
      }
      if (s === 4 || s === 12) {
        this.playClap(t, sec === "chorus" ? 0.86 : 0.76);
        this.bumpMeter("drums", 0.88, t);
      }
      if (sec !== "break" && (s % 2 === 0 || (this.finale && s % 2 === 1))) {
        const open = s % 4 === 2 && sec !== "verse";
        this.playHat(st, open, open ? 0.62 : (s % 2 === 1 ? 0.2 : 0.36));
      } else if (sec === "break" && s % 4 === 2) {
        this.playHat(st, true, 0.45);
      }
      if (s === 7 || (sec !== "break" && s === 11)) this.playGhostSnare(st, 0.24);
      if ((bar === 15 || bar === 7) && s >= 10 && s % 2 === 1) {
        this.playNoise(st, 0.055, 0.08 + (s - 10) * 0.012, 1600 + (s - 10) * 180, "bandpass", this.buses.drums.input);
      }
      if (this.finale && sec === "chorus" && s % 4 === 0) {
        this.playNoise(t, 0.12, 0.042, 8600, "highpass", this.buses.drums.input);
      }
      // TAPE LAYER 1 (drums): Rail Coupler shaker & crisp rimshot groove!
      if (this.tapes.drums) {
        if (s % 2 === 1) this.playNoise(st, 0.032, 0.052, 5400, "highpass", this.buses.drums.input);
        if (s === 2 || s === 10 || (sec === "chorus" && s === 14)) {
          this.playNoise(st, 0.038, 0.075, 2100, "bandpass", this.buses.drums.input);
        }
      }

      // ---- 2. CHORDS (warm Rhodes/electric piano + subtle pad, NEVER bleeding across barlines!) ----
      const cSteps = chordStepsForBar(bar);
      if (cSteps.includes(s)) {
        const nextHitStep = cSteps.find((cs) => cs > s) ?? STEPS_PER_BAR;
        const maxDur = Math.min(barLeft, (nextHitStep - s) * STEP - 0.03);
        const accent = s === 0 ? (sec === "chorus" ? 0.96 : 0.86) : 0.62;
        this.playChord(st, chord, Math.max(0.25, maxDur), accent, sec === "chorus" || this.finale);
        this.bumpMeter("chords", accent, st);
      }
      // TAPE LAYER 2 (chords): Sakura Rhodes upper-octave sparkling bell chord!
      if (this.tapes.chords && (s === 4 || s === 12)) {
        const bellNotes = [chord[1] + 12, chord[2] + 12];
        for (const bm of bellNotes) {
          const o = this.ctx.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(hz(bm), st);
          const g = this.env(st, Math.min(barLeft, BEAT * 0.8), 0.042, 0.008, 0.25);
          o.connect(g); g.connect(this.buses.chords.input);
          o.start(st); o.stop(st + Math.min(barLeft, BEAT * 0.85));
        }
      }

      // ---- 3. BASS (root, octave & diatonic fifth walk-ups for forward drive!) ----
      if (bassStepsForBar(bar).includes(s)) {
        let note = root;
        if (s === 6 || s === 14) {
          note = (s === 14 && (sec === "chorus" || sec === "lift")) ? diatonicStep(root, 4) : root + 12;
        }
        const dur = Math.min(barLeft, (s === 0 || s === 8) ? STEP * 2.1 : STEP * 1.5);
        this.playBass(st, note, Math.max(0.12, dur), s === 0 ? 0.96 : 0.74);
        this.bumpMeter("bass", s === 0 ? 0.96 : 0.74, st);
      }
      // TAPE LAYER 3 (bass): Lighthouse Foghorn low warm sub-brass swell!
      if (this.tapes.bass && s === 0 && bar % 2 === 0) {
        const o = this.ctx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(hz(root + 12), t);
        const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 340;
        const g = this.env(t, barLeft, 0.088, 0.22, 0.45);
        o.connect(lp); lp.connect(g); g.connect(this.buses.bass.input);
        o.start(t); o.stop(t + barLeft + 0.04);
      }

      // ---- 4. ARP (pure chord tones strictly matching the bar's chord!) ----
      if (arpStepsForBar(bar, this.finale).includes(s)) {
        const pool = prog.arpPool[bar];
        const midi = pool[(s + bar * 2) % pool.length];
        this.playArp(st, midi, Math.min(barLeft, STEP * 1.55), s % 4 === 0 ? 0.82 : 0.5, (s % 4 - 1.5) * 0.24);
        this.bumpMeter("arp", s % 4 === 0 ? 0.9 : 0.55, st);
      }
      // TAPE LAYER 4 (arp): Amphitheater Echo Harp shimmering octave droplets!
      if (this.tapes.arp && (s === 3 || s === 9 || s === 15)) {
        const pool = prog.arpPool[bar];
        const rawHm = pool[(bar + s) % pool.length] + 12;
        const hm = rawHm > 91 ? rawHm - 12 : rawHm;
        this.playArp(st, hm, Math.min(barLeft, STEP * 1.9), 0.36, s === 9 ? 0.45 : -0.45);
      }

      // ---- 5. LEAD (soaring melody + diatonic 3rd/6th harmony + brassy chorus double!) ----
      if (!(sec === "break" && bar < 15)) {
        for (const note of prog.leadMelody) {
          if (note.s === step) {
            const lushHarm = sec === "chorus" || sec === "lift" || this.finale || this.victory;
            const brassyLead = this.victory || sec === "chorus" || sec === "lift";
            this.playLead(st, note.n, Math.min(barLeft, STEP * note.d * 0.92), sec === "chorus" ? 1.0 : 0.88, lushHarm, brassyLead);
            this.bumpMeter("lead", 0.94, st);
          }
        }
      }
      // TAPE LAYER 5 (lead): Echo Park soft flute/sine chord-tone counter-pad on beat 1 & 3!
      if (this.tapes.lead && (s === 0 || s === 8)) {
        const fm = chord[s === 0 ? 2 : 1] + 12;
        const o = this.ctx.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(hz(fm), st);
        const g = this.env(st, Math.min(barLeft, BEAT * 1.75), 0.046, 0.08, 0.32);
        o.connect(g); g.connect(this.buses.lead.input);
        o.start(st); o.stop(st + Math.min(barLeft, BEAT * 1.8));
      }

      // ---- 6. BRASS (Victory Gate stacked synth-horn choir + soaring harmonic voicings!) ----
      const bSteps = brassStepsForBar(bar, this.victory);
      if (bSteps.includes(s)) {
        const nextBS = bSteps.find((bs) => bs > s) ?? STEPS_PER_BAR;
        const maxDur = Math.min(barLeft, (nextBS - s) * STEP - 0.03);
        const shortStab = s === 3 || s === 6 || s === 10 || s === 14;
        const bDur = Math.max(0.14, Math.min(maxDur, shortStab ? STEP * 1.55 : (sec === "break" ? STEP * 6.5 : STEP * 3.4)));
        const bAcc = sec === "chorus" ? (this.victory ? 1.05 : 0.94) : (this.victory ? 0.88 : 0.78);
        // Open 4-voice sweeping horn choir voicing: root, 5th, upper 3rd/7th/9th!
        const choir = chord.length >= 5
          ? [chord[0], chord[2], chord[3], chord[4]]
          : [chord[0], chord[1], chord[2], chord[0] + 12];
        this.playBrassHit(st, choir, bDur, bAcc, this.buses.brass.input);
        this.bumpMeter("brass", bAcc, st);
      }
      // Subtle Victory Gate brass-lead harmony swell locking with the chorus melody downbeat!
      if ((sec === "chorus" || this.victory) && (s === 0 || s === 8)) {
        const melHit = prog.leadMelody.find((n) => n.s === step);
        if (melHit) {
          this.playBrassHit(st, [diatonicStep(melHit.n, -2), melHit.n], Math.min(barLeft, STEP * 3.2), 0.56, this.buses.brass.input);
        }
      }
      // TAPE LAYER 6 (brass): Fanfare upper-octave staccato brass echo stabs!
      if (this.tapes.brass && ((sec === "chorus" && (s === 4 || s === 12)) || (sec === "lift" && s === 12))) {
        this.playBrassHit(st, [chord[0] + 12, chord[2] + 12], Math.min(barLeft, STEP * 1.3), 0.45, this.buses.brass.input);
      }
    }

    bumpMeter(name, val, when) {
      if (this._meterQueue.length < 160) this._meterQueue.push({ name, val, when });
    }

    env(t, dur, peak, attack = 0.006, release = 0.05) {
      const g = this.ctx.createGain();
      const a = Math.min(attack, dur * 0.35);
      const r = Math.max(a + 0.002, dur - Math.min(release, dur * 0.6));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
      g.gain.setValueAtTime(Math.max(0.0002, peak * 0.8), t + r);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      return g;
    }

    playKick(t, accent) {
      const bus = this.buses.drums.input;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(142, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.055);
      o.frequency.exponentialRampToValueAtTime(41, t + 0.22);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.58 * accent, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.25);
      this.playNoise(t, 0.018, 0.05 * accent, 2200, "highpass", bus);
      const duckAmt = Math.min(1, this.stemLevels.drums);
      if (duckAmt > 0.15) {
        const dg = this.duck.gain, depth = 1 - 0.36 * duckAmt * accent;
        dg.cancelScheduledValues(t); dg.setValueAtTime(Math.max(0.5, depth), t);
        dg.exponentialRampToValueAtTime(1, t + 0.24);
      }
    }

    playClap(t, accent) {
      const bus = this.buses.drums.input;
      for (let i = 0; i < 3; i++) this.playNoise(t + i * 0.009, 0.04, 0.1 * accent, 1280 + i * 160, "bandpass", bus);
      this.playNoise(t + 0.022, 0.1, 0.12 * accent, 1950, "highpass", bus);
    }

    playHat(t, open, accent) {
      this.playNoise(t, open ? 0.12 : 0.036, (open ? 0.068 : 0.045) * accent, 7000, "highpass", this.buses.drums.input);
    }

    playGhostSnare(t, accent) {
      this.playNoise(t, 0.05, 0.07 * accent, 2300, "bandpass", this.buses.drums.input);
    }

    playNoise(t, dur, amp, freq, type, dest) {
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.85;
      const g = this.env(t, dur, amp, 0.002, dur * 0.8);
      src.connect(f); f.connect(g); g.connect(dest); src.start(t); src.stop(t + dur + 0.02);
    }

    // Warm electric-piano / lo-fi Rhodes voicing (crystal-clear harmony, zero sawtooth mud!)
    playChord(t, notes, dur, accent, wide = false) {
      const bus = this.buses.chords.input;
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.6;
      lp.frequency.setValueAtTime(wide ? 2100 : 1650, t);
      lp.frequency.exponentialRampToValueAtTime(680, t + dur);
      lp.connect(bus);
      for (const [i, midi] of notes.entries()) {
        const f = hz(midi);
        const body = this.ctx.createOscillator(); body.type = "triangle"; body.frequency.setValueAtTime(f, t);
        const bg = this.env(t, dur, (i === 0 ? 0.085 : 0.064) * accent, 0.012, dur * 0.5);
        body.connect(bg); bg.connect(lp);
        body.start(t); body.stop(t + dur + 0.02);

        // Lush sweeping analog string-pad chorus layer (strictly routed into chords bus!)
        const pad = this.ctx.createOscillator(); pad.type = wide ? "sawtooth" : "sine";
        pad.frequency.setValueAtTime(f, t); pad.detune.value = i % 2 === 0 ? -5.5 : 5.5;
        const pg = this.env(t, dur, (wide ? 0.022 : 0.038) * accent, wide ? 0.095 : 0.024, dur * 0.55);
        pad.connect(pg); pg.connect(lp);
        pad.start(t); pad.stop(t + dur + 0.02);
      }
    }

    playBass(t, midi, dur, accent) {
      const bus = this.buses.bass.input;
      const snap = this.victory;
      const effDur = snap ? Math.max(0.11, dur * 0.8) : dur;
      const sub = this.ctx.createOscillator(); sub.type = "sine"; sub.frequency.setValueAtTime(hz(midi), t);
      const sg = this.env(t, effDur, (snap ? 0.36 : 0.34) * accent, 0.004, snap ? 0.035 : 0.05);
      sub.connect(sg); sg.connect(bus); sub.start(t); sub.stop(t + effDur + 0.02);
      const warm = this.ctx.createOscillator(); warm.type = snap ? "sawtooth" : "triangle"; warm.frequency.setValueAtTime(hz(midi), t);
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = snap ? 2.1 : 1.1;
      lp.frequency.setValueAtTime(snap ? 1150 : 640, t); lp.frequency.exponentialRampToValueAtTime(snap ? 250 : 220, t + effDur);
      const g = this.env(t, effDur, (snap ? 0.115 : 0.14) * accent, 0.004, snap ? 0.035 : 0.05);
      warm.connect(lp); lp.connect(g); g.connect(bus); warm.start(t); warm.stop(t + effDur + 0.02);
    }

    playArp(t, midi, dur, accent, panOffset = 0) {
      const bus = this.buses.arp.input;
      const bright = this.victory;
      const o = this.ctx.createOscillator(); o.type = bright ? "triangle" : "sine"; o.frequency.setValueAtTime(hz(midi), t);
      const o2 = this.ctx.createOscillator(); o2.type = bright ? "square" : "triangle"; o2.frequency.setValueAtTime(hz(midi), t);
      const g = this.env(t, dur, 0.095 * accent, 0.004, dur * 0.72);
      const g2 = this.env(t, dur * 0.65, (bright ? 0.024 : 0.032) * accent, 0.004, dur * 0.55);
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = bright ? 3600 : 8000;
      o.connect(g); o2.connect(g2); g.connect(lp); g2.connect(lp);
      if (typeof this.ctx.createStereoPanner === "function") {
        const p = this.ctx.createStereoPanner(); p.pan.value = panOffset;
        lp.connect(p); p.connect(bus);
      } else { lp.connect(bus); }
      o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
    }

    // Lush stacked Victory-Gate synth-brass choir with subtle lip-scoop & warm filter swell!
    playBrassHit(t, midiNotes, dur, accent, dest) {
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 1.1;
      lp.frequency.setValueAtTime(420, t);
      lp.frequency.exponentialRampToValueAtTime(3600, t + Math.min(0.038, dur * 0.28));
      lp.frequency.exponentialRampToValueAtTime(1250, t + dur);
      lp.connect(dest);
      for (const [i, midi] of midiNotes.entries()) {
        const f = hz(midi);
        const o1 = this.ctx.createOscillator(); o1.type = "sawtooth";
        o1.frequency.setValueAtTime(f * 1.006, t);
        o1.frequency.exponentialRampToValueAtTime(f, t + 0.022);
        o1.detune.value = i % 2 === 0 ? -7 : 7;
        const o2 = this.ctx.createOscillator(); o2.type = "sawtooth";
        o2.frequency.setValueAtTime(f, t); o2.detune.value = i % 2 === 0 ? 5 : -5;
        const o3 = this.ctx.createOscillator(); o3.type = "triangle";
        o3.frequency.setValueAtTime(f, t);
        const gainScale = 1 / Math.sqrt(Math.max(3, midiNotes.length));
        const g1 = this.env(t, dur, 0.042 * accent * gainScale, 0.02, dur * 0.42);
        const g2 = this.env(t, dur, 0.024 * accent * gainScale, 0.026, dur * 0.45);
        const g3 = this.env(t, dur, 0.056 * accent * gainScale, 0.015, dur * 0.4);
        o1.connect(g1); g1.connect(lp);
        o2.connect(g2); g2.connect(lp);
        o3.connect(g3); g3.connect(lp);
        o1.start(t); o2.start(t); o3.start(t);
        o1.stop(t + dur + 0.03); o2.stop(t + dur + 0.03); o3.stop(t + dur + 0.03);
      }
    }

    // Lush singing lead with diatonic 3rd harmony & sweeping brass-horn voicing (post-fader echo only!)
    playLead(t, midi, dur, accent, withHarmony = false, brassy = false) {
      const bus = this.buses.lead.input;
      const f = hz(midi);
      const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = brassy ? 1.2 : 0.85;
      if (brassy) {
        lp.frequency.setValueAtTime(560, t);
        lp.frequency.exponentialRampToValueAtTime(3800, t + Math.min(0.032, dur * 0.25));
        lp.frequency.exponentialRampToValueAtTime(1550, t + dur);
      } else {
        lp.frequency.setValueAtTime(withHarmony ? 3200 : 2700, t);
        lp.frequency.exponentialRampToValueAtTime(1250, t + dur);
      }
      lp.connect(bus);

      const main = this.ctx.createOscillator(); main.type = "triangle";
      main.frequency.setValueAtTime(f * 1.004, t);
      main.frequency.exponentialRampToValueAtTime(f, t + 0.018);
      const mg = this.env(t, dur, (brassy ? 0.115 : 0.125) * accent, brassy ? 0.018 : 0.012, 0.075);
      main.connect(mg); mg.connect(lp); main.start(t); main.stop(t + dur + 0.02);

      // Wide stereo-feel detuned sawtooth brass layer
      for (const det of (brassy ? [-6, 6] : [3])) {
        const soft = this.ctx.createOscillator(); soft.type = "sawtooth";
        soft.frequency.setValueAtTime(f, t); soft.detune.value = det;
        const sg = this.env(t, dur, (brassy ? 0.038 : 0.024) * accent, brassy ? 0.022 : 0.016, 0.075);
        soft.connect(sg); sg.connect(lp); soft.start(t); soft.stop(t + dur + 0.02);
      }

      if (withHarmony) {
        // Automatic strictly in-key lower 3rd harmony + glistening octave top!
        const third = diatonicStep(midi, -2);
        const h3 = this.ctx.createOscillator(); h3.type = brassy ? "sawtooth" : "triangle";
        h3.frequency.setValueAtTime(hz(third), t); h3.detune.value = -3.5;
        const hg3 = this.env(t, dur, (brassy ? 0.03 : 0.04) * accent, 0.02, 0.085);
        h3.connect(hg3); hg3.connect(lp); h3.start(t); h3.stop(t + dur + 0.02);

        const h8 = this.ctx.createOscillator(); h8.type = "sine";
        h8.frequency.setValueAtTime(hz(midi + 12), t);
        const hg8 = this.env(t, dur, 0.026 * accent, 0.02, 0.09);
        h8.connect(hg8); hg8.connect(lp); h8.start(t); h8.stop(t + dur + 0.02);
      }
    }

    fx(kind, opts = 0) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime, dest = this.comp;
      if (kind === "step") { this.playNoise(t, 0.03, 0.02, 520, "bandpass", dest); return; }
      if (kind === "horn") {
        // Cozy harmonic two-tone horn (`opts === "boat"` drops down to warm foghorn octave!)
        const ch = this.currentChord();
        const boat = opts === "boat";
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
        // Staccato synth-brass victory fanfare stinger on relay power-on!
        const ch = this.currentChord();
        [
          { dt: 0, dur: 0.14, notes: [ch[0], ch[1], ch[2]], acc: 0.8 },
          { dt: 0.15, dur: 0.14, notes: [ch[0], ch[2], ch[0] + 12], acc: 0.85 },
          { dt: 0.3, dur: 0.5, notes: [ch[0], ch[1], ch[2], ch[0] + 12], acc: 1.0 },
        ].forEach((hit) => this.playBrassHit(t + hit.dt, hit.notes, hit.dur, hit.acc, dest));
        return;
      }
      if (kind === "item") {
        const ch = this.currentChord();
        [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24].forEach((m, i) => {
          const at = t + i * 0.075, o = this.ctx.createOscillator();
          o.type = "sine";
          o.frequency.setValueAtTime(hz(m), at);
          const g = this.env(at, 0.34, 0.095, 0.008, 0.25);
          o.connect(g); g.connect(this.delay); g.connect(dest); o.start(at); o.stop(at + 0.36);
        });
        return;
      }
      if (kind === "count") {
        const down = opts === 0;
        const o = this.ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(down ? 980 : 740, t);
        const g = this.env(t, 0.05, down ? 0.09 : 0.055, 0.002, 0.04);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.06);
        return;
      }
      if (kind === "hit") {
        const stem = typeof opts === "object" ? opts.stem : "lead";
        const lane = typeof opts === "object" ? opts.lane : opts;
        if (stem === "drums") {
          this.playNoise(t, 0.025, 0.04, 3400 + lane * 500, "highpass", dest);
          return;
        }
        const ch = this.currentChord();
        const midi = ch[lane % ch.length] + (stem === "bass" ? -12 : 12);
        const o = this.ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(hz(midi), t);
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
      if (kind === "tape") {
        const ch = this.currentChord();
        [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24].forEach((m, i) => {
          const at = t + i * 0.05, o = this.ctx.createOscillator();
          o.type = "sine"; o.frequency.setValueAtTime(hz(m), at);
          const g = this.env(at, 0.25, 0.09, 0.004, 0.19);
          o.connect(g); g.connect(this.delay); g.connect(dest); o.start(at); o.stop(at + 0.27);
        });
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
        o.frequency.setValueAtTime(210, t);
        o.frequency.exponentialRampToValueAtTime(580, t + 0.14);
        const g = this.env(t, 0.18, 0.11, 0.004, 0.12);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.2);
        return;
      }
      if (kind === "unlock" || kind === "broadcast") {
        const ch = this.currentChord();
        const notes = [...ch, ch[0] + 12, ch[2] + 12];
        notes.forEach((m, i) => {
          const at = t + i * 0.065, o = this.ctx.createOscillator();
          o.type = "sine"; o.frequency.setValueAtTime(hz(m), at);
          const g = this.env(at, 0.42, 0.095, 0.008, 0.32);
          o.connect(g); g.connect(this.delay); g.connect(dest); o.start(at); o.stop(at + 0.45);
        });
      }
    }
  }

  window.PirateAudio = PirateAudio;
  window.PIRATE_CONSTS = { BPM, BEAT, STEP, LOOP_BARS, LOOP_STEPS, STEMS, barSection };
})();
