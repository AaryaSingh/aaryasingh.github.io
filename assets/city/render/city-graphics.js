/* Pirate Radio City — HD-2D / Octopath-inspired graphics cache engine.
 * - LRU-capped 512×512 lazy ground chunks (scaled to cover the widest camera)
 * - Tall multi-story 2.5D oblique buildings (balconies, fire escapes, blade signs, awnings, warm lit windows)
 * - Elevated stone cliff retaining walls & grand staircases
 * - Pre-baked glow sprites, canopy cutout shadow plane, angled god-ray shafts, single-blit post overlay
 */
"use strict";

(() => {
  const CHUNK = 512;
  const MAX_CHUNKS = 36;

  function hash(n) {
    let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function freeCanvas(c) {
    if (c) { c.width = 0; c.height = 0; }
    return null;
  }

  const POST_PROFILES = {
    peach: {
      id: "peach",
      label: "Peach Dusk",
      ambientWarm: "rgba(255, 206, 174, 0.07)",
      desatWash: "rgba(38, 28, 46, 0.03)",
      bloomAlpha: 1.24,
      bloomScale: 1.18,
      thresholdBloom: 0.26,
      tiltBlur: 0.45,
      shaftAlpha: 1.05,
      dofStrength: 0.16, // lighter shade now that real vertical tilt-shift blur runs!
      vignetteStrength: 0.88,
      vignetteColor: "rgba(18, 9, 20, 0.64)",
      grainAlpha: 0.18,
    },
    neon: {
      id: "neon",
      label: "Midnight Neon",
      ambientWarm: "rgba(195, 190, 255, 0.04)",
      desatWash: "rgba(16, 12, 34, 0.05)",
      bloomAlpha: 1.36,
      bloomScale: 1.24,
      thresholdBloom: 0.32,
      tiltBlur: 0.65,
      shaftAlpha: 0.9,
      dofStrength: 0.1,
      vignetteStrength: 1.0,
      vignetteColor: "rgba(7, 5, 16, 0.6)",
      grainAlpha: 0.2,
    },
  };

  class PirateGraphics {
    constructor(world) {
      this.W = world;
      this.rgbCache = new Map();
      this.glowCache = new Map();
      this.shaftCache = new Map();
      this.groundChunks = new Map();
      this.buildingSprites = new Map();
      this.buildingBytes = 0;
      this.headlight = null;
      this.lighthouseBeam = null;
      this.grain = null;
      this.canopyMask = null;
      this.vignette = null;
      this.dofMask = null;
      this.postOverlay = null;
      this.eco = false;
      this.post = POST_PROFILES.peach;

      this.patterns = {
        asphalt: this._makeNoiseTile("#171429", "#262040", "#0c0a17", 128, 1200, 11),
        sidewalk: CityArt.stone(),
        brick: this._makeBrickTile("#392e4a", "#473a5c", "#231c30", 64),
        park: this._makeNoiseTile("#20443e", "#255040", "#10211f", 128, 950, 37),
        wood: this._makeWoodTile("#3b282b", "#4f3638", "#221518", 64),
        stone: this._makeBrickTile("#2e2942", "#3a3352", "#161326", 64),
      };
      // Pre-filter Saltpine homes & precompute organic island coastlines once (avoids per-chunk scans & trig!)
      this._saltpineHomes = (world.BUILDINGS || []).filter((b) => b.x < 200 && b.y >= 4300 && b.y <= 7200);
      this._islandCache = (world.ISLANDS || [world.ISLAND]).map((isl, idx) => {
        const seed = (idx + 1) * 1.7 + isl.x * 0.001;
        const isRound = isl.id === "juniper" || isl.id === "needle" || isl.id === "far-lantern";
        const icx = isl.x + isl.w / 2, icy = isl.y + isl.h / 2;
        const irx = isl.id === "juniper" ? 660 : Math.max(isl.w, isl.h) * 0.52;
        const iry = isl.id === "juniper" ? 600 : Math.max(isl.w, isl.h) * 0.49;
        return {
          isl,
          haloPoly: isl.id === "driftwood"
            ? world.terrain.driftwoodHalo
            : isRound
              ? world.organicEllipsePoly(icx, icy, irx + 30, iry + 30, seed, 0.04, 48)
              : world.organicIslandPoly(isl.x, isl.y, isl.w, isl.h, seed, 30, 30),
          foamPoly: isl.id === "driftwood"
            ? world.terrain.driftwoodFoam
            : isRound
              ? world.organicEllipsePoly(icx, icy, irx + 14, iry + 14, seed, 0.04, 48)
              : world.organicIslandPoly(isl.x, isl.y, isl.w, isl.h, seed, 16, 26),
          landPoly: world.terrain.islandShapes.get(isl.id).points,
        };
      });
    }

    _clearChunks() {
      for (const old of this.groundChunks.values()) freeCanvas(old);
      this.groundChunks.clear();
    }

    _trimBuildings(limit) {
      while (this.buildingSprites.size && this.buildingBytes > limit) {
        const [key, old] = this.buildingSprites.entries().next().value;
        this.buildingBytes -= old.bytes;
        freeCanvas(old.canvas);
        this.buildingSprites.delete(key);
      }
    }

    setEco(on) {
      if (this.eco === !!on) return;
      this.eco = !!on;
      this._clearChunks();
      this.postOverlay = freeCanvas(this.postOverlay);
      if (this.eco) {
        this.bloomA = freeCanvas(this.bloomA); this.bloomCtxA = null;
        this.bloomB = freeCanvas(this.bloomB); this.bloomCtxB = null;
        this.dofTop = freeCanvas(this.dofTop); this.dofTopCtx = null;
        this.dofBot = freeCanvas(this.dofBot); this.dofBotCtx = null;
        this.dofRaw = freeCanvas(this.dofRaw); this.dofRawCtx = null;
        this._trimBuildings(6 * 1024 * 1024);
      }
    }

    setPostProfile(name) {
      this.post = POST_PROFILES[name] || POST_PROFILES.peach;
      this.vignette = null;
      this.postOverlay = null;
    }

    rgb(hex) {
      let arr = this.rgbCache.get(hex);
      if (arr) return arr;
      const h = hex.replace("#", "");
      arr = [parseInt(h.slice(0, 2), 16) || 255, parseInt(h.slice(2, 4), 16) || 255, parseInt(h.slice(4, 6), 16) || 255];
      this.rgbCache.set(hex, arr);
      return arr;
    }

    rgba(hex, a) {
      const [r, g, b] = this.rgb(hex);
      return `rgba(${r},${g},${b},${a.toFixed(3)})`;
    }

    getGlow(hex) {
      let c = this.glowCache.get(hex);
      if (c) return c;
      const S = 128;
      c = makeCanvas(S, S);
      const g = c.getContext("2d");
      const [r, gr, b] = this.rgb(hex);
      const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      grad.addColorStop(0, `rgba(${r},${gr},${b},1)`);
      grad.addColorStop(0.28, `rgba(${r},${gr},${b},0.55)`);
      grad.addColorStop(0.62, `rgba(${r},${gr},${b},0.16)`);
      grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, S, S);
      this.glowCache.set(hex, c);
      return c;
    }

    // West Gantry Pier. Render the lattice, winch and cab once in local
    // coordinates. The foot of the left rail is the depth sorting anchor.
    getGantry() {
      if (this.gantry) return this.gantry;
      const c = makeCanvas(525, 270), g = c.getContext("2d");
      g.translate(344, 234);
      const ink = "#100e21", shadow = "#66344a", rust = "#bf543b";
      const steel = "#ed8551", edge = "#ffc579", lamp = "#fff8c4";
      function box(x, y, w, h, color) {
        g.fillStyle = color;
        g.fillRect(x, y, w, h);
      }
      function line(ax, ay, bx, by, w, color) {
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by);
        g.strokeStyle = color; g.lineWidth = w; g.stroke();
      }
      function beam(ax, ay, bx, by, w) {
        line(ax, ay, bx, by, w + 4, ink);
        line(ax, ay, bx, by, w, rust);
        line(ax, ay - w / 3, bx, by - w / 3, 2, edge);
      }
      function stripes(x, y, w) {
        box(x, y, w, 9, ink);
        for (let i = 0; i < w - 10; i += 12) line(x+i+2, y+8, x+i+8, y+1, 5, edge);
      }
      // Suspended freight container and spreader
      for (const x of [-275,-259]) line(x,-126,x,-45,2,ink);
      line(-267,-45,-316,-14,2,"#a87f80");
      line(-267,-45,-218,-14,2,"#a87f80");
      box(-323,-14,113,41,ink);
      box(-320,-12,107,35,"#226178");
      for (let x=-317; x<-215; x+=7) {
        box(x,-10,2,31,"#15354a"); box(x+2,-10,1,31,"#37969d");
      }
      box(-320,-13,107,2,"#85dddd");
      box(-304,-5,72,20,"#163448");
      g.font = "bold 12px monospace";
      g.fillStyle = "#a0f7f2"; g.fillText("FM / 07",-293,9);
      stripes(-282,-50,31);
      // Braced support legs, service stair and machinery
      for (const x of [0,154]) {
        box(x-17,-8,36,18,ink); box(x-14,-6,30,4,steel);
        beam(x,0,x===0?28:117,-108,15);
        stripes(x-13,-18,28);
      }
      beam(2,-90,150,-90,12);
      for (let i=0; i<12; i++) box(135+i*1.8,-83+i*6,14,2,"#a493a1");
      box(62,-114,96,20,ink);
      for (let x=68; x<151; x+=6) box(x,-111,3,13,shadow);
      // Cable stays and tall lattice boom
      for (const x of [-309,-139,140]) {
        line(14,-210,x,-142,4,ink); line(14,-211,x,-143,1,"#ffc39e");
      }
      beam(-15,-119,14,-214,8); beam(49,-119,14,-214,8);
      for (let i=0; i<15; i++) {
        const x = -318+i*31;
        line(x,-114,x+16,-142,5,ink); line(x+16,-142,x+31,-114,5,ink);
        line(x,-114,x+16,-142,3,steel); line(x+16,-142,x+31,-114,3,shadow);
        box(x,-155,2,13,steel);
      }
      box(-318,-155,466,2,edge);
      beam(-325,-142,155,-142,7); beam(-325,-114,155,-114,7);
      box(-289,-132,44,23,ink); stripes(-286,-129,39);
      box(-47,-124,61,48,ink); box(-44,-121,55,40,rust);
      box(-46,-124,59,4,edge);
      for (let x=-41; x<0; x+=16) {
        box(x,-116,15,21,ink); box(x+2,-114,11,16,"#74ced6");
        box(x+2,-114,11,4,"#d2ffe7");
      }
      g.font = "bold 15px monospace"; g.fillStyle = lamp;
      g.fillText("WEST  •  07",43,-122);
      for (const [x,y] of [[14,-215],[-318,-156],[145,-156],[-323,-11],[-212,-11],[0,-82],[150,-82]]) {
        const color = y < -140 ? "#ff425e" : "#ffb058";
        g.drawImage(this.getGlow(color),x-20,y-20,40,40);
        box(x-2,y-2,5,4,lamp);
      }
      this.gantry = c;
      return c;
    }

    getHeadlight() {
      if (this.headlight) return this.headlight;
      const c = makeCanvas(128, 72);
      const g = c.getContext("2d");
      const grad = g.createLinearGradient(0, 36, 128, 36);
      grad.addColorStop(0, "rgba(255,244,205,0.72)");
      grad.addColorStop(0.45, "rgba(255,232,175,0.24)");
      grad.addColorStop(1, "rgba(255,220,160,0)");
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(0, 22); g.lineTo(128, 0); g.lineTo(128, 72); g.lineTo(0, 50); g.closePath(); g.fill();
      this.headlight = c;
      return c;
    }

    getLighthouseBeam() {
      if (this.lighthouseBeam) return this.lighthouseBeam;
      const c = makeCanvas(420, 140);
      const g = c.getContext("2d");
      const grad = g.createLinearGradient(0, 70, 420, 70);
      grad.addColorStop(0, "rgba(255, 232, 168, 0.72)");
      grad.addColorStop(0.45, "rgba(255, 220, 148, 0.22)");
      grad.addColorStop(1, "rgba(255, 220, 148, 0)");
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(0, 62); g.lineTo(420, 0); g.lineTo(420, 140); g.lineTo(0, 78); g.closePath(); g.fill();
      this.lighthouseBeam = c;
      return c;
    }

    // Reusable soft contact blob shadow sprite (1 drawImage per entity — crisp & ultra-cheap!)
    getBlobShadow() {
      if (this.blobShadow) return this.blobShadow;
      const c = makeCanvas(64, 32);
      const g = c.getContext("2d");
      g.save();
      g.translate(32, 16);
      g.scale(1, 0.5);
      const grad = g.createRadialGradient(0, 0, 2, 0, 0, 30);
      grad.addColorStop(0, "rgba(8, 5, 18, 0.68)");
      grad.addColorStop(0.45, "rgba(8, 5, 18, 0.42)");
      grad.addColorStop(1, "rgba(8, 5, 18, 0)");
      g.fillStyle = grad;
      g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill();
      g.restore();
      this.blobShadow = c;
      return c;
    }

    // Zero-readback sixth-res luminance threshold bloom (L^3 self-multiply + 2-tap tent blur!)
    drawThresholdBloom(ctx, srcCanvas, vw, vh) {
      if (this.eco || this.post.thresholdBloom <= 0) return;
      const bw = Math.max(64, Math.round(vw / 6));
      const bh = Math.max(40, Math.round(vh / 6));
      const hw = Math.max(32, Math.round(bw / 2));
      const hh = Math.max(20, Math.round(bh / 2));
      if (!this.bloomA || this.bloomA.width !== bw || this.bloomA.height !== bh) {
        this.bloomA = makeCanvas(bw, bh);
        this.bloomCtxA = this.bloomA.getContext("2d");
        this.bloomB = makeCanvas(hw, hh);
        this.bloomCtxB = this.bloomB.getContext("2d");
      }
      const ga = this.bloomCtxA, gb = this.bloomCtxB;
      ga.globalCompositeOperation = "source-over";
      ga.imageSmoothingEnabled = true;
      ga.clearRect(0, 0, bw, bh);
      ga.drawImage(srcCanvas, 0, 0, bw, bh);
      // Approximate luminance threshold via self-multiply (darks -> 0, bright neon -> glow!)
      ga.globalCompositeOperation = "multiply";
      ga.drawImage(this.bloomA, 0, 0);
      ga.drawImage(this.bloomA, 0, 0);
      ga.globalCompositeOperation = "source-over";
      // Soft pyramid downsample + upsample blur (only ~15k pixels total)
      gb.imageSmoothingEnabled = true;
      gb.clearRect(0, 0, hw, hh);
      gb.drawImage(this.bloomA, 0, 0, hw, hh);
      ga.clearRect(0, 0, bw, bh);
      ga.drawImage(this.bloomB, 0, 0, bw, bh);
      // Subtle additive bloom back over main canvas
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = this.post.thresholdBloom;
      ctx.drawImage(this.bloomA, 0, 0, vw, vh);
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }

    // Lightweight vertical screen-space tilt-shift DoF blur ONLY on top/bottom 23% strips!
    drawTiltShiftDoF(ctx, srcCanvas, vw, vh) {
      if (this.eco || this.post.tiltBlur <= 0) return;
      const bandFrac = 0.23;
      const sw = Math.max(80, Math.round(vw / 4));
      const sh = Math.max(24, Math.round((vh * bandFrac) / 4));
      if (!this.dofTop || this.dofTop.width !== sw || this.dofTop.height !== sh) {
        this.dofTop = makeCanvas(sw, sh); this.dofTopCtx = this.dofTop.getContext("2d");
        this.dofBot = makeCanvas(sw, sh); this.dofBotCtx = this.dofBot.getContext("2d");
        this.dofRaw = makeCanvas(sw, sh); this.dofRawCtx = this.dofRaw.getContext("2d");
      }
      const srcW = srcCanvas.width, srcH = srcCanvas.height;
      const bandSrcH = Math.round(srcH * bandFrac);
      const bandDstH = Math.round(vh * bandFrac);
      const blurOffsets = [-2.2, 0, 2.2];

      const renderBand = (outCanvas, og, sy, topFade) => {
        const rg = this.dofRawCtx;
        rg.imageSmoothingEnabled = true;
        rg.clearRect(0, 0, sw, sh);
        rg.drawImage(srcCanvas, 0, sy, srcW, bandSrcH, 0, 0, sw, sh);

        og.globalCompositeOperation = "source-over";
        og.imageSmoothingEnabled = true;
        og.clearRect(0, 0, sw, sh);
        og.globalAlpha = 0.36;
        for (const dy of blurOffsets) og.drawImage(this.dofRaw, 0, dy, sw, sh);
        // Feather seamlessly toward the crisp center band!
        og.globalCompositeOperation = "destination-in";
        og.globalAlpha = 1;
        const grad = og.createLinearGradient(0, 0, 0, sh);
        grad.addColorStop(0, topFade ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)");
        grad.addColorStop(topFade ? 0.45 : 0.55, "rgba(0,0,0,0.45)");
        grad.addColorStop(1, topFade ? "rgba(0,0,0,0)" : "rgba(0,0,0,1)");
        og.fillStyle = grad;
        og.fillRect(0, 0, sw, sh);
        og.globalCompositeOperation = "source-over";
      };

      renderBand(this.dofTop, this.dofTopCtx, 0, true);
      renderBand(this.dofBot, this.dofBotCtx, srcH - bandSrcH, false);

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = this.post.tiltBlur;
      ctx.drawImage(this.dofTop, 0, 0, vw, bandDstH);
      ctx.drawImage(this.dofBot, 0, vh - bandDstH, vw, bandDstH);
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }

    getGrain() {
      if (this.grain) return this.grain;
      const c = makeCanvas(160, 160);
      const g = c.getContext("2d");
      const img = g.createImageData(160, 160);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = hash(i * 3 + 91) > 0.5 ? 255 : 0;
        img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
        img.data[i + 3] = Math.floor(hash(i + 7) * 14);
      }
      g.putImageData(img, 0, 0);
      this.grain = c;
      return c;
    }

    getCanopyMask() {
      if (this.canopyMask) return this.canopyMask;
      const S = 256;
      const c = makeCanvas(S, S);
      const g = c.getContext("2d");
      g.fillStyle = "rgba(8, 6, 18, 0.74)";
      g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 42; i++) {
        const x = hash(i * 17 + 3) * S;
        const y = hash(i * 29 + 7) * S;
        const r = 10 + hash(i * 41 + 11) * 19;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, "rgba(0,0,0,1)");
        grad.addColorStop(0.6, "rgba(0,0,0,0.85)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        for (const [ox, oy] of [[-S, 0], [S, 0], [0, -S], [0, S]]) {
          if (x + ox + r > 0 && x + ox - r < S && y + oy + r > 0 && y + oy - r < S) {
            g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill();
          }
        }
      }
      g.globalCompositeOperation = "source-over";
      this.canopyMask = c;
      return c;
    }

    getShaft(hex) {
      let c = this.shaftCache.get(hex);
      if (c) return c;
      const W = 128, H = 256;
      c = makeCanvas(W, H);
      const g = c.getContext("2d");
      const [r, gr, b] = this.rgb(hex);
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, `rgba(${r},${gr},${b},0.0)`);
      grad.addColorStop(0.22, `rgba(${r},${gr},${b},0.88)`);
      grad.addColorStop(0.75, `rgba(${r},${gr},${b},0.35)`);
      grad.addColorStop(1, `rgba(${r},${gr},${b},0.0)`);
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(W * 0.34, 0); g.lineTo(W * 0.66, 0); g.lineTo(W * 0.96, H); g.lineTo(W * 0.04, H); g.closePath(); g.fill();
      this.shaftCache.set(hex, c);
      return c;
    }

    getVignette(vw, vh) {
      const col = this.post.vignetteColor;
      if (this.vignette && this.vigW === vw && this.vigH === vh && this.vigColor === col) return this.vignette;
      this.vigW = vw; this.vigH = vh; this.vigColor = col;
      const c = makeCanvas(Math.max(1, vw), Math.max(1, vh));
      const g = c.getContext("2d");
      const rad = Math.max(vw, vh) * 0.72;
      const grad = g.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.28, vw / 2, vh / 2, rad);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, col);
      g.fillStyle = grad; g.fillRect(0, 0, vw, vh);
      this.vignette = c;
      return c;
    }

    getDofMask(vw, vh) {
      if (this.dofMask && this.dofW === vw && this.dofH === vh) return this.dofMask;
      this.dofW = vw; this.dofH = vh;
      const c = makeCanvas(Math.max(1, vw), Math.max(1, vh));
      const g = c.getContext("2d");
      const grad = g.createLinearGradient(0, 0, 0, vh);
      grad.addColorStop(0, "rgba(30, 18, 38, 0.94)");
      grad.addColorStop(0.18, "rgba(30, 18, 38, 0.0)");
      grad.addColorStop(0.82, "rgba(30, 18, 38, 0.0)");
      grad.addColorStop(1, "rgba(22, 13, 28, 0.96)");
      g.fillStyle = grad; g.fillRect(0, 0, vw, vh);
      this.dofMask = c;
      return c;
    }

    getPostOverlay(vw, vh) {
      const pid = this.post.id;
      const scale = this.eco ? 0.25 : 0.5; // Half-res smooth gradients save 75–94% RAM with zero visual loss!
      const ow = Math.max(64, Math.round(vw * scale));
      const oh = Math.max(40, Math.round(vh * scale));
      if (this.postOverlay && this.poW === ow && this.poH === oh && this.poId === pid && this.poEco === this.eco) return this.postOverlay;
      freeCanvas(this.postOverlay);
      this.poW = ow; this.poH = oh; this.poId = pid; this.poEco = this.eco;
      const c = makeCanvas(ow, oh);
      const g = c.getContext("2d");
      g.fillStyle = this.post.ambientWarm;
      g.fillRect(0, 0, ow, oh);
      if (!this.eco) {
        g.fillStyle = this.post.desatWash;
        g.fillRect(0, 0, ow, oh);
        if (this.post.dofStrength > 0) {
          g.globalAlpha = this.post.dofStrength;
          const dm = this.getDofMask(ow, oh);
          g.drawImage(dm, 0, 0);
          this.dofMask = freeCanvas(this.dofMask);
          g.globalAlpha = 1;
        }
      }
      g.globalAlpha = this.post.vignetteStrength;
      const vg = this.getVignette(ow, oh);
      g.drawImage(vg, 0, 0);
      this.vignette = freeCanvas(this.vignette);
      g.globalAlpha = 1;
      this.postOverlay = c;
      return c;
    }

    _makeNoiseTile(base, light, dark, size, specks, seed) {
      const c = makeCanvas(size, size);
      const g = c.getContext("2d");
      g.fillStyle = base; g.fillRect(0, 0, size, size);
      for (let i = 0; i < specks; i++) {
        const x = Math.floor(hash(seed + i * 3) * size);
        const y = Math.floor(hash(seed + i * 5 + 1) * size);
        g.fillStyle = i % 2 === 0 ? light : dark;
        g.globalAlpha = 0.14 + hash(seed + i * 11) * 0.22;
        g.fillRect(x, y, hash(seed + i * 7 + 2) > 0.8 ? 2 : 1, 1);
      }
      g.globalAlpha = 1;
      return c;
    }

    _makeBrickTile(base, alt, seam, size) {
      const c = makeCanvas(size, size);
      const g = c.getContext("2d");
      g.fillStyle = seam; g.fillRect(0, 0, size, size);
      const bh = 16, bw = 32;
      for (let row = 0; row < size / bh; row++) {
        const off = (row % 2) * (bw / 2);
        for (let col = -1; col <= size / bw; col++) {
          g.fillStyle = hash(row * 31 + col * 17 + 5) > 0.45 ? base : alt;
          g.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
        }
      }
      return c;
    }

    _makeWoodTile(base, hi, seam, size) {
      const c = makeCanvas(size, size);
      const g = c.getContext("2d");
      g.fillStyle = base; g.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 12) {
        g.fillStyle = hash(y * 19 + 3) > 0.5 ? base : hi;
        g.fillRect(0, y, size, 11);
        g.fillStyle = seam;
        g.fillRect(0, y + 11, size, 1);
      }
      return c;
    }

    // Touch LRU cache order for an existing chunk
    // Reserve a row and column for fractional camera positions. Shrink tile
    // textures on wide displays to stay within the original pixel budget.
    fitGroundCache(width, height) {
      const minWX = this.W.WORLD.minX || 0, minWY = this.W.WORLD.minY || 0;
      const count = Math.min(Math.ceil((this.W.WORLD.w - minWX) / CHUNK), Math.ceil(width / CHUNK) + 1)
        * Math.min(Math.ceil((this.W.WORLD.h - minWY) / CHUNK), Math.ceil(height / CHUNK) + 1);
      this.chunkLimit = Math.max(MAX_CHUNKS, count);
      const target = this.eco ? CHUNK / 2 : CHUNK;
      const pixels = Math.floor(target * Math.sqrt(MAX_CHUNKS / this.chunkLimit));
      if (pixels !== this.chunkPixels) this._clearChunks();
      this.chunkPixels = pixels;
      while (this.groundChunks.size > this.chunkLimit) {
        const oldestKey = this.groundChunks.keys().next().value;
        freeCanvas(this.groundChunks.get(oldestKey));
        this.groundChunks.delete(oldestKey);
      }
    }

    peekGroundChunk(key) {
      const c = this.groundChunks.get(key);
      if (!c) return null;
      this.groundChunks.delete(key);
      this.groundChunks.set(key, c);
      return c;
    }

    getGroundChunk(cx, cy) {
      const key = cx + "," + cy;
      const hit = this.peekGroundChunk(key);
      if (hit) return hit;

      const scale = this.chunkPixels / CHUNK;
      const c = makeCanvas(CHUNK * scale, CHUNK * scale);
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.scale(scale, scale);

      const x0 = cx * CHUNK, y0 = cy * CHUNK;
      g.save();
      g.translate(-x0, -y0);

      // Base concrete terrace
      g.fillStyle = g.createPattern(this.patterns.sidewalk, "repeat") || "#171329";
      g.fillRect(x0, y0, CHUNK, CHUNK);
      g.fillStyle = "rgba(13, 10, 26, 0.25)";
      g.fillRect(x0, y0, CHUNK, CHUNK);

      const { RIDGE_Y, RIDGE_H, STAIRS, CANAL_Y, BRIDGES, PIER, WEST_PIER, ISLAND, ISLANDS, ROADS, CROSSWALKS,
        PLAZAS, PARK_COURT, FOUNTAIN, AMPHITHEATER, OBSERVATORY_SCOPE, TOWER, STEM_DISTRICTS,
        TRAIN_TRACKS, RAILYARD } = this.W;

      // Canal water base (south) + North Shore Ocean + Northeast Ocean!
      const { NORTH_SHORE_Y = -360, MOUNTAIN_X = -1760, LAKE } = this.W.WORLD;
      if (y0 + CHUNK > CANAL_Y) {
        const wg = g.createLinearGradient(0, CANAL_Y, 0, this.W.WORLD.h);
        wg.addColorStop(0, "#185263");
        wg.addColorStop(0.5, "#173350");
        wg.addColorStop(1, "#131c34");
        g.fillStyle = wg;
        g.fillRect(x0, Math.max(y0, CANAL_Y), CHUNK, CHUNK);
        for (let wy = Math.floor(Math.max(y0, CANAL_Y) / 64) * 64; wy < y0 + CHUNK; wy += 64) {
          for (let wx = Math.floor(x0 / 64) * 64; wx < x0 + CHUNK; wx += 64) {
            const h1 = hash(wx * 13 + wy * 37), h2 = hash(wx * 29 + wy * 11);
            const x = wx + Math.floor(h1 * 48), y = wy + Math.floor(h2 * 52);
            if (y < CANAL_Y || x < x0 - 16 || x >= x0 + CHUNK + 16 || y < y0 - 4 || y >= y0 + CHUNK + 4) continue;
            g.fillStyle = h1 > 0.3 ? "#08224142" : "#70ddde36";
            g.fillRect(x, y, 6 + Math.floor(h2 * 14), 2);
            if (h1 > 0.78) g.fillRect(x + 8, y + 4, 8, 2);
          }
        }
      }
      const { terrain, streets, organicIslandPoly, organicEllipsePoly, tracePoly } = this.W;
      const landscape = window.CityLandscape;
      landscape.groundTint(g, this.W.WORLD, CANAL_Y, x0, y0, CHUNK);
      // Keep the paving texture visible under the blended pigment.
      if (y0 < CANAL_Y) {
        g.globalAlpha = 0.26;
        g.fillStyle = g.createPattern(this.patterns.sidewalk, "repeat");
        g.fillRect(x0, y0, CHUNK, Math.min(CHUNK, CANAL_Y - y0));
        g.globalAlpha = 1;
      }

      // Rich mountain-adjacent terrain across West Foothills & Mirror Lake west bank (stepped granite ledges, scree, boulders, alpine trails!)
      if (x0 < 20 && y0 < CANAL_Y + 40 && y0 + CHUNK > NORTH_SHORE_Y + 80) {
        // Winding tan mountain hiking trail linking Lookout <-> Timberline <-> Foothills Road cleanly!
        if (y0 + CHUNK > 2100 && y0 < 3800 && x0 < -260) {
          g.save();
          g.strokeStyle = "rgba(168,142,108,0.48)"; g.lineWidth = 22; g.lineCap = "round"; g.lineJoin = "round";
          g.beginPath();
          g.moveTo(-1380, 2992); g.quadraticCurveTo(-1360, 2560, -1220, 2380);
          g.moveTo(-1380, 2992); g.quadraticCurveTo(-1180, 3048, -1080, 3082);
          g.moveTo(-1380, 2992); g.quadraticCurveTo(-1420, 3320, -1320, 3580);
          g.stroke();
          g.strokeStyle = "rgba(218,194,158,0.28)"; g.lineWidth = 4; g.setLineDash([8, 12]); g.stroke();
          g.restore();
        }
        // Scattered alpine boulders, mossy granite outcrops, scree pebbles & wildflowers
        const tx0 = Math.max(-1750, Math.floor(x0 / 72) * 72);
        const tx1 = Math.min(-20, x0 + CHUNK);
        const ty0 = Math.max(NORTH_SHORE_Y + 130, Math.floor(y0 / 72) * 72);
        const ty1 = Math.min(CANAL_Y - 24, y0 + CHUNK);
        for (let ty = ty0; ty <= ty1; ty += 72) {
          for (let tx = tx0; tx <= tx1; tx += 72) {
            if (LAKE && tx > LAKE.x - 42 && tx < LAKE.x + LAKE.w + 42 && ty > LAKE.y - 42 && ty < LAKE.y + LAKE.h + 42) continue;
            if (ty > RIDGE_Y - 20 && ty < RIDGE_Y + RIDGE_H + 20) continue;
            const hv = hash(tx * 37 + ty * 71);
            const bx = tx + Math.floor(hash(tx * 13 + ty) * 44), by = ty + Math.floor(hash(ty * 23 + tx) * 44);
            if (hv > 0.72) {
              // Granite boulder with highlight & shadow
              g.fillStyle = "rgba(12,16,24,0.42)"; g.beginPath(); g.ellipse(bx + 3, by + 6, 13, 6, 0, 0, Math.PI * 2); g.fill();
              g.fillStyle = "#525a70"; g.beginPath(); g.ellipse(bx, by, 12, 8, 0, 0, Math.PI * 2); g.fill();
              g.fillStyle = "#8590a8"; g.beginPath(); g.ellipse(bx - 3, by - 3, 6, 3.5, -0.2, 0, Math.PI * 2); g.fill();
              if (hv > 0.88) { g.fillStyle = "#5a8f6a"; g.fillRect(bx - 6, by + 2, 7, 3); }
            } else if (hv < 0.34) {
              // Scree pebbles & alpine moss tufts / tiny purple-yellow flowers
              g.fillStyle = "#7a8296"; g.fillRect(bx, by, 4, 3); g.fillRect(bx + 8, by + 5, 3, 2);
              g.fillStyle = hv < 0.14 ? "#d4ee91" : hv < 0.22 ? "#c2a8ff" : "#3f6e52";
              g.fillRect(bx - 6, by + 3, 3, 3);
            }
          }
        }
      }
      // Local paving details accent each district without tracing its boundary.
      for (const area of PLAZAS) {
        if (!["garden", "court", "market", "yard", "foundry"].includes(area.style)) continue;
        if (area.x > x0 + CHUNK || area.x + area.w < x0 || area.y > y0 + CHUNK ||
            area.y + area.h < y0) continue;
        const step = area.style === "yard" ? 132 : 91;
        for (let y = Math.floor(y0 / step) * step; y < y0 + CHUNK + step; y += step) {
          for (let x = Math.floor(x0 / step) * step; x < x0 + CHUNK + step; x += step) {
            const dx = (x - area.x - area.w / 2) / (area.w * 0.49);
            const dy = (y - area.y - area.h / 2) / (area.h * 0.49);
            const density = Math.max(0, 1 - dx * dx - dy * dy);
            if (hash(x * 113 + y * 271) > density * 0.8) continue;
            const a = hash(x * 17 + y * 51);
            const px = Math.round(x + a * 35), py = Math.round(y + a * 36);
            if (area.style === "market" || area.style === "court") {
              g.fillStyle = area.style === "market" ? "#eab28365" : "#b1cce35e";
              g.beginPath();
              g.moveTo(px, py - 12); g.lineTo(px + 16, py); g.lineTo(px, py + 12); g.lineTo(px - 16, py);
              g.closePath(); g.fill();
            } else if (area.style === "yard" || area.style === "foundry") {
              g.fillStyle = area.style === "yard" ? "#91bdb874" : "#df9c746b";
              g.fillRect(px, py, 22, 2); g.fillRect(px, py, 2, 13);
            } else {
              g.fillStyle = "#a4c6974b";
              g.fillRect(px, py, 21, 12); g.fillRect(px + 16, py + 13, 10, 7);
            }
          }
        }
      }

      // Lake and falls sit right at the foot of the continuous western mountain range.
      if (LAKE && x0 + CHUNK > LAKE.x - 80 && x0 < LAKE.x + LAKE.w + 80 && y0 + CHUNK > LAKE.y - 80 && y0 < LAKE.y + LAKE.h + 80) {
        const lcx = LAKE.x + LAKE.w / 2, lcy = LAKE.y + LAKE.h / 2;
        const shorePoly = terrain.lakeWater.points;
        const rimPoly = organicEllipsePoly(lcx, lcy, LAKE.w * 0.5 + 24, LAKE.h * 0.5 + 24, 2.1, 0.09, 56);
        const deepPoly = organicEllipsePoly(lcx, lcy, LAKE.w * 0.42, LAKE.h * 0.42, 2.1, 0.08, 48);
        tracePoly(g, rimPoly); g.fillStyle = "#c9bfa8"; g.fill();
        tracePoly(g, shorePoly); g.fillStyle = "#4fb4ca"; g.fill();
        g.save(); g.clip();
        g.fillStyle = "#1d6e87"; g.fillRect(LAKE.x - 80, LAKE.y - 80, LAKE.w + 160, LAKE.h + 160);
        tracePoly(g, deepPoly); g.fillStyle = "#164966"; g.fill();
        for (let i = 0; i < 160; i++) {
          const lx = LAKE.x + 30 + Math.floor(hash(i * 19 + 7) * (LAKE.w - 60));
          const ly = LAKE.y + 30 + Math.floor(hash(i * 29 + 11) * (LAKE.h - 60));
          if (lx > x0 - 20 && lx < x0 + CHUNK + 20 && ly > y0 - 20 && ly < y0 + CHUNK + 20) {
            if (i % 7 === 0) {
              g.fillStyle = "#4d9468"; g.beginPath(); g.arc(lx, ly, 7, 0, Math.PI * 2); g.fill();
              if (i % 14 === 0) { g.fillStyle = "#f7a8c4"; g.fillRect(lx - 2, ly - 2, 4, 4); }
            } else {
              g.fillStyle = "rgba(180,238,250,0.22)"; g.fillRect(lx, ly, 16, 2.5);
            }
          }
        }
        g.restore();
        // Rounded Echo Pine Islet centered in Mirror Lake
        const isl = LAKE.islet;
        const icx = isl.x + isl.w / 2, icy = isl.y + isl.h / 2;
        tracePoly(g, organicEllipsePoly(icx, icy, isl.w * 0.52 + 10, isl.h * 0.52 + 10, 5.4, 0.08, 32));
        g.fillStyle = "#d9c89f"; g.fill();
        tracePoly(g, terrain.lakeIslet.points);
        g.fillStyle = g.createPattern(this.patterns.park, "repeat") || "#2e5c4e"; g.fill();
        g.strokeStyle = "#8ee6a8"; g.lineWidth = 3; g.stroke();
        // Wooden arched footbridge spanning cleanly across Mirror Lake & Echo Pine Islet
        const walk = terrain.lakeBridge;
        g.fillStyle = "rgba(10,14,24,0.4)"; g.fillRect(walk.x, walk.y + 8, walk.w, walk.h);
        g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || "#6b4735";
        g.fillRect(walk.x, walk.y, walk.w, walk.h);
        g.strokeStyle = "#f0d3a1"; g.lineWidth = 3;
        g.strokeRect(walk.x, walk.y, walk.w, walk.h);
      }
      // Four smaller alpine ponds scattered across the NW Mirror Lake district
      for (const tarn of (terrain.subLakes || [])) {
        if (x0 + CHUNK < tarn.x - tarn.rx - 40 || x0 > tarn.x + tarn.rx + 40 || y0 + CHUNK < tarn.y - tarn.ry - 40 || y0 > tarn.y + tarn.ry + 40) continue;
        tracePoly(g, tarn.rim); g.fillStyle = "#b9b09c"; g.fill();
        tracePoly(g, tarn.water.points); g.fillStyle = "#4fb4ca"; g.fill();
        g.save(); g.clip();
        tracePoly(g, tarn.deep); g.fillStyle = "#1d6e87"; g.fill();
        for (let i = 0; i < 9; i++) {
          const ang = hash(i * 19 + tarn.x) * Math.PI * 2;
          const dist = 0.25 + hash(i * 31 + tarn.y) * 0.52;
          const lx = tarn.x + Math.cos(ang) * tarn.rx * dist;
          const ly = tarn.y + Math.sin(ang) * tarn.ry * dist;
          g.fillStyle = i % 3 === 0 ? "#8de6c566" : "#3a7d5c";
          g.beginPath(); g.arc(lx, ly, i % 3 === 0 ? 7 : 5, 0.2, Math.PI * 1.9); g.fill();
        }
        g.restore();
        tracePoly(g, tarn.water.points);
        g.strokeStyle = "rgba(184, 240, 236, 0.55)"; g.lineWidth = 2.5; g.stroke();
        // Shoreline cattail reeds & mossy river pebbles around every alpine pond
        for (let i = 0; i < 10; i++) {
          const ang = hash(i * 43 + tarn.x) * Math.PI * 2;
          const rx = tarn.x + Math.cos(ang) * (tarn.rx + 4);
          const ry = tarn.y + Math.sin(ang) * (tarn.ry + 4);
          g.fillStyle = i % 2 === 0 ? "#4e7c58" : "#6c877d";
          if (i % 2 === 0) {
            g.fillRect(rx - 1, ry - 9, 2, 10); g.fillRect(rx + 2, ry - 6, 2, 7);
            g.fillStyle = "#6e4631"; g.fillRect(rx - 1, ry - 10, 2, 4);
          } else {
            g.beginPath(); g.ellipse(rx, ry, 5, 3, ang, 0, Math.PI * 2); g.fill();
          }
        }
      }

      // Strokes keep bends and joined intersections consistent at every tile edge.
      const arterial = ROADS.filter((r) => r.x + r.w + 80 >= x0 && r.x - 80 <= x0 + CHUNK &&
        r.y + r.h + 80 >= y0 && r.y - 80 <= y0 + CHUNK)
        .map((r) => ({
          width: r.orient === "h" ? r.h : r.w,
          points: r.orient === "h" ? [[r.x, r.y + r.h / 2], [r.x + r.w, r.y + r.h / 2]]
            : [[r.x + r.w / 2, r.y], [r.x + r.w / 2, r.y + r.h]],
        }));
      const local = streets.paths.filter(({ bounds: [l, t, r, b] }) => r >= x0 && b >= y0 &&
        l <= x0 + CHUNK && t <= y0 + CHUNK);
      const roadPaint = [...arterial, ...local];
      g.save();
      g.lineCap = "round"; g.lineJoin = "round";
      const asphalt = g.createPattern(this.patterns.asphalt, "repeat") || "#211c30";
      // Draw cul-de-sac outer curbs & rims BEFORE road asphalt so incoming road mouths stay completely open!
      for (const end of streets.stops) {
        if (end.x + end.r + 12 < x0 || end.x - end.r - 12 > x0 + CHUNK || end.y + end.r + 12 < y0 || end.y - end.r - 12 > y0 + CHUNK) continue;
        g.beginPath(); g.arc(end.x, end.y, end.r + 10, 0, Math.PI * 2);
        g.fillStyle = "#414052"; g.fill();
        g.beginPath(); g.arc(end.x, end.y, end.r + 6, 0, Math.PI * 2);
        g.fillStyle = "#727078"; g.fill();
      }
      for (const [width, fill] of [[20, "#414052"], [12, "#727078"], [0, asphalt]]) {
        for (const road of roadPaint) {
          landscape.path(g, road.points);
          g.strokeStyle = fill; g.lineWidth = road.width + width; g.stroke();
        }
      }
      // Subtle dual tire-wear track sheen along wide arterial roads
      g.strokeStyle = "rgba(8, 6, 18, 0.16)";
      for (const road of arterial) {
        if (road.width < 90) continue;
        landscape.path(g, road.points);
        g.lineWidth = road.width * 0.62; g.stroke();
      }
      g.strokeStyle = asphalt;
      for (const road of arterial) {
        if (road.width < 90) continue;
        landscape.path(g, road.points);
        g.lineWidth = road.width * 0.34; g.stroke();
      }
      // Occasional curb storm-drain grates along arterial roads
      g.fillStyle = "#161426";
      for (const r of ROADS) {
        if (r.orient !== "h" || r.h < 90) continue;
        for (let gx = Math.floor(Math.max(x0, r.x + 80) / 360) * 360; gx < Math.min(x0 + CHUNK, r.x + r.w - 80); gx += 360) {
          if (r.y + r.h - 10 < y0 || r.y + r.h - 10 > y0 + CHUNK) continue;
          g.fillRect(gx, r.y + r.h - 10, 14, 5);
          g.fillStyle = "#484463"; g.fillRect(gx + 3, r.y + r.h - 10, 2, 5); g.fillRect(gx + 9, r.y + r.h - 10, 2, 5);
          g.fillStyle = "#161426";
        }
      }
      // Dashed centerlines across arterial and wide local roads
      for (const road of [...arterial, ...local.filter((road) => road.width >= 70)]) {
        landscape.path(g, road.points);
        g.strokeStyle = "#e2cf8b53"; g.lineWidth = 2;
        g.setLineDash([17, 25]); g.stroke(); g.setLineDash([]);
      }
      // Seamless rounded-fillet asphalt clearing over intersections & smooth merges
      for (const j of streets.junctions) {
        const [x, y, w, h, n = true, s = true, wArm = true, eArm = true] = j;
        if (x + w < x0 || x - w > x0 + CHUNK || y + h < y0 || y - h > y0 + CHUNK) continue;
        const r = Math.min(w, h) * 0.5;
        const tl = (!n && !wArm) ? r : 0;
        const tr = (!n && !eArm) ? r : 0;
        const br = (!s && !eArm) ? r : 0;
        const bl = (!s && !wArm) ? r : 0;
        const px = x - w / 2 + (wArm ? -10 : 0);
        const py = y - h / 2 + (n ? -10 : 0);
        const pw = w + (wArm ? 10 : 0) + (eArm ? 10 : 0);
        const ph = h + (n ? 10 : 0) + (s ? 10 : 0);
        g.fillStyle = asphalt;
        g.beginPath();
        g.roundRect(px, py, pw, ph, [tl, tr, br, bl]);
        g.fill();
      }
      // Clear stray dashes at every local path × arterial road merge
      for (const pj of (streets.pathJunctions || [])) {
        if (pj.x + pj.r < x0 || pj.x - pj.r > x0 + CHUNK || pj.y + pj.r < y0 || pj.y - pj.r > y0 + CHUNK) continue;
        g.fillStyle = asphalt;
        g.beginPath(); g.arc(pj.x, pj.y, pj.r * 0.92, 0, Math.PI * 2); g.fill();
      }
      // Cul-de-sac asphalt fills AFTER centerlines so zero curb ring or dash cuts across turnaround mouths!
      for (const end of streets.stops) {
        if (end.x + end.r < x0 || end.x - end.r > x0 + CHUNK || end.y + end.r < y0 || end.y - end.r > y0 + CHUNK) continue;
        g.beginPath(); g.arc(end.x, end.y, end.r, 0, Math.PI * 2);
        g.fillStyle = asphalt; g.fill();
        g.beginPath(); g.arc(end.x, end.y, end.r * 0.33, 0, Math.PI * 2);
        g.fillStyle = "#354342"; g.fill(); g.strokeStyle = end.color; g.lineWidth = 2; g.stroke();
      }
      g.restore();

      // Crosswalks
      g.fillStyle = "rgba(249,240,219,0.24)";
      for (const cw of CROSSWALKS) {
        if (cw.x + cw.w < x0 || cw.x > x0 + CHUNK || cw.y + cw.h < y0 || cw.y > y0 + CHUNK) continue;
        if (cw.orient === "h") { for (let x = cw.x + 6; x < cw.x + cw.w - 8; x += 14) g.fillRect(x, cw.y + 3, 7, cw.h - 6); }
        else { for (let y = cw.y + 6; y < cw.y + cw.h - 8; y += 14) g.fillRect(cw.x + 3, y, cw.w - 6, 7); }
      }

      // Plazas, terraces, park & boardwalk (skip island-matching rectangles so organic/circular islands have zero box artifacts!)
      for (const p of PLAZAS) {
        const isIslandBox = (ISLANDS || [ISLAND]).some((isl) => isl.x === p.x && isl.y === p.y && isl.w === p.w && isl.h === p.h);
        if (isIslandBox || ["garden", "court", "market", "yard", "foundry", "zen", "beach", "lake", "foothills", "shore", "promenade"].includes(p.style)) continue;
        if (p.x + p.w < x0 - 4 || p.x > x0 + CHUNK + 4 || p.y + p.h < y0 - 4 || p.y > y0 + CHUNK + 4) continue;
        if (p.style === "brick") g.fillStyle = g.createPattern(this.patterns.brick, "repeat") || p.color;
        else if (p.style === "park") g.fillStyle = g.createPattern(this.patterns.park, "repeat") || p.color;
        else if (p.style === "promenade") g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || p.color;
        else g.fillStyle = p.color;
        g.save();
        const round = Math.min(58, p.w * 0.18, p.h * 0.19);
        g.beginPath(); g.roundRect(p.x, p.y, p.w, p.h, round);
        g.fill();
        g.clip();
        if (p.style === "plaza" || p.style === "tile") {
          g.fillStyle = g.createPattern(this.patterns.sidewalk, "repeat");
          g.globalAlpha = 0.88; g.fillRect(p.x, p.y, p.w, p.h); g.globalAlpha = 1;
        }
        // Soft inner curb bevel + baked pixel grass tufts & wildflowers on parks!
        if (p.style === "tile" || p.style === "plaza") {
          g.fillStyle = "rgba(170, 155, 195, 0.14)";
          g.fillRect(p.x, p.y, p.w, p.h);
        }
        if (p.style === "park") {
          g.fillStyle = "rgba(8, 16, 14, 0.35)";
          g.fillRect(p.x + 2, p.y + 2, p.w - 4, 6);
          const count = Math.min(90, Math.floor((p.w * p.h) / 2600));
          for (let i = 0; i < count; i++) {
            const gx = p.x + 12 + hash(p.x * 3 + i * 17) * (p.w - 24);
            const gy = p.y + 12 + hash(p.y * 5 + i * 29) * (p.h - 24);
            const tint = i % 7 === 0 ? "#f7a8c4" : i % 5 === 0 ? "#d4ee91" : i % 3 === 0 ? "#4c8a6c" : "#224a40";
            g.fillStyle = tint;
            g.globalAlpha = i % 7 === 0 || i % 5 === 0 ? 0.55 : 0.48;
            g.fillRect(Math.floor(gx), Math.floor(gy), 2, 4);
            if (i % 3 === 0) g.fillRect(Math.floor(gx) + 3, Math.floor(gy) + 1, 2, 3);
          }
          g.globalAlpha = 1;
        }
        g.restore();
        g.strokeStyle = "rgba(249,240,219,0.12)"; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(p.x, p.y, p.w, p.h, round); g.stroke();
      }

      // Elevated Northern Ridge 2.5D Stone Retaining Wall + Grand Staircases!
      if (y0 < RIDGE_Y + RIDGE_H + 30 && y0 + CHUNK > RIDGE_Y - 24) {
        // Wall face cast shadow down into valley
        g.fillStyle = "rgba(4, 3, 12, 0.48)";
        g.fillRect(x0, RIDGE_Y + RIDGE_H, CHUNK, 18);
        // Stone masonry vertical face
        g.fillStyle = g.createPattern(this.patterns.stone, "repeat") || "#2d2842";
        g.fillRect(x0, RIDGE_Y, CHUNK, RIDGE_H);
        // Top sunlit stone coping & bottom mossy trim
        g.fillStyle = "rgba(249, 232, 200, 0.28)";
        g.fillRect(x0, RIDGE_Y - 4, CHUNK, 6);
        g.fillStyle = "rgba(54, 98, 76, 0.42)";
        g.fillRect(x0, RIDGE_Y + RIDGE_H - 6, CHUNK, 6);
        // Guardrail posts
        g.fillStyle = "#483f66";
        for (let px = Math.floor(x0 / 48) * 48; px < x0 + CHUNK + 48; px += 48) {
          if (STAIRS.some((s) => px > s.x - 4 && px < s.x + s.w + 4)) continue;
          g.fillRect(px - 2, RIDGE_Y - 12, 4, 10);
        }
        // Grand stone staircases
        for (const s of STAIRS) {
          if (s.x + s.w < x0 - 12 || s.x > x0 + CHUNK + 12) continue;
          g.fillStyle = "#2b2540";
          g.fillRect(s.x, RIDGE_Y - 6, s.w, RIDGE_H + 14);
          for (let y = RIDGE_Y - 2; y < RIDGE_Y + RIDGE_H + 6; y += 7) {
            g.fillStyle = "rgba(249,240,219,0.22)"; g.fillRect(s.x + 4, y, s.w - 8, 2);
            g.fillStyle = "rgba(0,0,0,0.34)"; g.fillRect(s.x + 4, y + 4, s.w - 8, 2);
          }
          // Stair side banisters
          g.fillStyle = "#6c618a";
          g.fillRect(s.x - 4, RIDGE_Y - 8, 8, RIDGE_H + 18);
          g.fillRect(s.x + s.w - 4, RIDGE_Y - 8, 8, RIDGE_H + 18);
        }
      }

      // Echo Park curved walkway, streetball half-court & fountain basin
      if (PARK_COURT.x + 360 > x0 && PARK_COURT.x - 60 < x0 + CHUNK && PARK_COURT.y + 220 > y0 && PARK_COURT.y - 260 < y0 + CHUNK) {
        g.strokeStyle = "rgba(188,175,148,0.24)"; g.lineWidth = 24;
        g.beginPath(); g.moveTo(PARK_COURT.x - 25, PARK_COURT.y - 135);
        g.quadraticCurveTo(PARK_COURT.x + 165, PARK_COURT.y - 205, PARK_COURT.x + 345, PARK_COURT.y - 15); g.stroke();

        const cx = PARK_COURT.x, cy = PARK_COURT.y, cw = PARK_COURT.w, ch = PARK_COURT.h;
        const hx = cx + cw / 2;
        const ix = cx + 8, iy = cy + 8, iw = cw - 16, ih = ch - 16;
        const hy = iy + 18; // hoop floor projection
        // Soft ground shadow + concrete apron border
        g.fillStyle = "rgba(10,16,22,0.42)";
        g.fillRect(cx - 5, cy - 3, cw + 12, ch + 11);
        g.fillStyle = "#313c47";
        g.fillRect(cx - 6, cy - 6, cw + 12, ch + 12);
        // Out-of-bounds teal-slate surround matching Echo Park
        g.fillStyle = "#26464f";
        g.fillRect(cx, cy, cw, ch);
        // Warm terracotta streetball playing surface with subtle center sheen
        const courtGrad = g.createLinearGradient(ix, iy, ix, iy + ih);
        courtGrad.addColorStop(0, "#9e5142");
        courtGrad.addColorStop(0.5, "#8f483b");
        courtGrad.addColorStop(1, "#7d3e34");
        g.fillStyle = courtGrad;
        g.fillRect(ix, iy, iw, ih);
        // Painted key / lane & half-court center semicircle
        g.fillStyle = "#2b5560";
        g.fillRect(hx - 24, iy, 48, 52);
        g.beginPath(); g.arc(hx, iy + ih, 20, Math.PI, Math.PI * 2); g.fill();
        // Crisp off-white regulation-ratio markings
        g.strokeStyle = "#f4e8d1"; g.lineWidth = 1.8;
        g.strokeRect(ix, iy, iw, ih);
        g.strokeRect(hx - 24, iy, 48, 52);
        // Free-throw circle: solid bottom half, dashed top half inside paint
        g.beginPath(); g.arc(hx, iy + 52, 18, 0, Math.PI); g.stroke();
        g.save(); g.setLineDash([4, 4]);
        g.beginPath(); g.arc(hx, iy + 52, 18, Math.PI, Math.PI * 2); g.stroke();
        g.restore();
        // Lane rebound hash marks (both sides)
        for (const ly of [iy + 16, iy + 26, iy + 36, iy + 45]) {
          g.beginPath(); g.moveTo(hx - 28, ly); g.lineTo(hx - 24, ly);
          g.moveTo(hx + 24, ly); g.lineTo(hx + 28, ly); g.stroke();
        }
        // Restricted area arc directly beneath rim
        g.beginPath(); g.arc(hx, hy, 13, 0, Math.PI); g.stroke();
        // Three-point line (straight corners + wide arc clearing free-throw circle)
        g.beginPath();
        g.moveTo(hx - 62, iy); g.lineTo(hx - 62, hy);
        g.arc(hx, hy, 62, Math.PI, 0, true);
        g.lineTo(hx + 62, iy);
        g.stroke();
        // Half-court center circle outline + inner dot
        g.beginPath(); g.arc(hx, iy + ih, 20, Math.PI, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(hx, iy + ih, 6, Math.PI, Math.PI * 2); g.stroke();
        // Subtle low back/side fence rail & corner posts (south side open to walk in)
        g.strokeStyle = "rgba(186,204,214,0.45)"; g.lineWidth = 2;
        g.beginPath();
        g.moveTo(cx - 5, cy + ch - 4); g.lineTo(cx - 5, cy - 5);
        g.lineTo(cx + cw + 5, cy - 5); g.lineTo(cx + cw + 5, cy + ch - 4);
        g.stroke();
        g.fillStyle = "#5a6875";
        for (const [px, py] of [
          [cx - 7, cy - 7], [hx - 2, cy - 7], [cx + cw + 3, cy - 7],
          [cx - 7, cy + ch / 2], [cx + cw + 3, cy + ch / 2],
          [cx - 7, cy + ch - 6], [cx + cw + 3, cy + ch - 6],
        ]) g.fillRect(px, py, 4, 4);
        // Contact shadow cast by the upright hoop stanchion across the top of the key
        g.fillStyle = "rgba(12,14,24,0.34)";
        g.beginPath();
        g.moveTo(hx - 2, iy - 4); g.lineTo(hx + 16, hy + 14);
        g.lineTo(hx + 22, hy + 12); g.lineTo(hx + 4, iy - 4);
        g.closePath(); g.fill();
        g.fillRect(hx - 4, hy + 6, 30, 8);

        g.fillStyle = "#2b384d"; g.beginPath(); g.arc(FOUNTAIN.x, FOUNTAIN.y, FOUNTAIN.r + 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#123447"; g.beginPath(); g.arc(FOUNTAIN.x, FOUNTAIN.y, FOUNTAIN.r, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#79d8f0"; g.lineWidth = 2; g.stroke();
      }

      // Rim Amphitheater curved stone tiers
      if (AMPHITHEATER.x + 220 > x0 && AMPHITHEATER.x - 220 < x0 + CHUNK && AMPHITHEATER.y + 220 > y0 && AMPHITHEATER.y - 220 < y0 + CHUNK) {
        for (let r = 175; r >= 65; r -= 26) {
          g.beginPath(); g.arc(AMPHITHEATER.x, AMPHITHEATER.y, r, Math.PI, Math.PI * 2);
          g.strokeStyle = r % 52 === 0 ? "#463663" : "#2d2344"; g.lineWidth = 18; g.stroke();
          g.strokeStyle = "rgba(194,168,255,0.22)"; g.lineWidth = 1; g.stroke();
        }
        g.fillStyle = "#231b3d"; g.beginPath(); g.arc(AMPHITHEATER.x, AMPHITHEATER.y + 4, 48, 0, Math.PI); g.fill();
        g.strokeStyle = "#c2a8ff"; g.lineWidth = 2; g.stroke();
      }

      // Starlight Observatory star-chart dial inlay
      if (OBSERVATORY_SCOPE.x + 220 > x0 && OBSERVATORY_SCOPE.x - 220 < x0 + CHUNK && OBSERVATORY_SCOPE.y + 220 > y0 && OBSERVATORY_SCOPE.y - 220 < y0 + CHUNK) {
        g.strokeStyle = "rgba(159,214,255,0.32)"; g.lineWidth = 1.5;
        for (const r of [62, 108, 146]) { g.beginPath(); g.arc(OBSERVATORY_SCOPE.x, OBSERVATORY_SCOPE.y, r, 0, Math.PI * 2); g.stroke(); }
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.beginPath(); g.moveTo(OBSERVATORY_SCOPE.x + Math.cos(a) * 62, OBSERVATORY_SCOPE.y + Math.sin(a) * 62);
          g.lineTo(OBSERVATORY_SCOPE.x + Math.cos(a) * 146, OBSERVATORY_SCOPE.y + Math.sin(a) * 146); g.stroke();
        }
      }

      // Westside Railyard steel rails
      const ryX = RAILYARD ? RAILYARD.x : 365, ryY = RAILYARD ? RAILYARD.y : 1900;
      if (x0 < ryX + 475 && x0 + CHUNK > ryX - 25 && y0 < ryY + 260 && y0 + CHUNK > ryY - 40) {
        for (const ry of [ryY, ryY + 40, ryY + 180]) {
          g.fillStyle = "rgba(120,104,90,0.4)"; g.fillRect(ryX, ry - 4, 430, 8);
          g.fillStyle = "#5c5368";
          for (let tx = ryX + 5; tx < ryX + 425; tx += 18) g.fillRect(tx, ry - 7, 5, 14);
        }
      }

      // NW Subway Grate
      const tr = TRAIN_TRACKS[0], gW = tr.x1 - tr.x0 - 40;
      if (x0 < tr.x1 + 40 && x0 + CHUNK > tr.x0 - 40 && y0 < tr.y + 70 && y0 + CHUNK > tr.y - 60) {
        g.fillStyle = "#0b0e14"; g.fillRect(tr.x0, tr.y - 24, gW, 48);
        g.strokeStyle = "#d4ee91"; g.lineWidth = 1.5; g.globalAlpha = 0.55; g.strokeRect(tr.x0, tr.y - 24, gW, 48);
        for (let gx = tr.x0 + 10; gx < tr.x0 + gW - 5; gx += 12) { g.fillStyle = "#1e2724"; g.fillRect(gx, tr.y - 22, 6, 44); }
        g.fillStyle = "#e8c456"; g.globalAlpha = 0.45;
        g.fillRect(tr.x0, tr.y - 32, gW, 5); g.fillRect(tr.x0, tr.y + 27, gW, 5);
        g.globalAlpha = 1;
      }

      // Mosaic compass and terraced flower beds. Bake each detail once per tile.
      if (x0 < TOWER.x+360 && x0+CHUNK > TOWER.x-360 && y0 < TOWER.y+325 && y0+CHUNK > TOWER.y-160) {
        g.save(); g.translate(TOWER.x,TOWER.y);
        for (const [i,r] of [126,120,101,92,74,61].entries()) {
          g.fillStyle = ["#28203c","#847074","#354156","#48475c","#323549","#443144"][i];
          g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.fill();
          g.strokeStyle = "#cf9764"; g.lineWidth=2; g.stroke();
        }
        for(let j=0;j<48;j++){
          g.rotate(Math.PI/24); g.fillStyle = j%4?"#bc8870":"#ffe398";
          g.fillRect(-2,102,4,j%4?6:16);
          if(j%4===0) {
            g.beginPath(); g.moveTo(0,62); g.lineTo(-6,82);g.lineTo(0,96);g.lineTo(6,82);g.fill();
          }
        }
        for(const side of [-1,1]){
          for(const y of [-80,165,268]){
            const x = side*217;
            g.fillStyle="#211831";g.fillRect(x-73,y-18,146,44);
            g.fillStyle="#996054";g.fillRect(x-71,y-18,142,39);
            g.fillStyle="#e3a06c";g.fillRect(x-71,y-18,142,32);
            g.fillStyle="#1d3237";g.fillRect(x-68,y-16,136,28);
            for(let i=0;i<180;i++){
              const fx=x-68+Math.floor(hash(i*71+y)*64)*2, fy=y-16+Math.floor(hash(i*17+y)*12)*2;
              g.fillStyle=["#266150","#193d40","#689552","#368364"][i%4];
              g.fillRect(fx,fy,8,6);
              if(i%5===0){g.fillStyle=i%10?"#ffa580":"#ffcc60";g.fillRect(fx,fy,4,4);}
            }
          }
        }
        g.restore();
      }

      // Canal beach, boardwalk, piers & Lighthouse Island (bridges draw live over water & boats!)
      const maxShoreY = terrain.maxShoreY || (CANAL_Y + 52);
      if (y0 + CHUNK > Math.min(CANAL_Y - terrain.deepestCove - 45, 3980)) {
        if (y0 < maxShoreY + 55) {
          // Warm sandy Grand Harbor beach clipped smoothly at Saltpine's NE headland & merging into SE cape!
          const harborBank = terrain.southBank.filter(([x]) => x >= 440 && x <= 13605);
          g.save();
          if (harborBank.length > 1) {
            g.save();
            g.beginPath(); g.rect(440, 4150, 13230, 380); g.clip();
            landscape.path(g, harborBank);
            g.lineCap = "round"; g.lineJoin = "round";
            g.strokeStyle = "#d9ba84"; g.lineWidth = 136; g.stroke();
            g.strokeStyle = "#c9a770"; g.lineWidth = 52; g.stroke();
            g.restore();
          }
          for (let wx = Math.floor(Math.max(x0, 380) / 48) * 48; wx < Math.min(x0 + CHUNK, 13605); wx += 48) {
            const sy = terrain.southShoreY(wx);
            const h1 = hash(wx * 29 + 17), h2 = hash(wx * 43 + 7);
            const by = Math.floor(sy - 6 - h2 * 56);
            if (by < y0 || by >= y0 + CHUNK) continue;
            g.fillStyle = h1 > 0.85 ? "#f7e6c4" : h1 > 0.45 ? "#ebd09f" : "#b8915c";
            g.fillRect(wx + Math.floor(h1 * 20), by, h2 > 0.7 ? 6 : 3, 2);
          }
          // Public timber boardwalk running smoothly south of Harbor Service Road
          if (streets.waterfront.length > 1) {
            landscape.path(g, streets.waterfront);
            g.strokeStyle = "#29243a7a"; g.lineWidth = 54; g.stroke();
            g.strokeStyle = g.createPattern(this.patterns.wood, "repeat") || "#694b48";
            g.lineWidth = 42; g.stroke();
            g.strokeStyle = "#b58f75"; g.lineWidth = 2; g.stroke();
          }
          tracePoly(g, terrain.southWater.points); g.clip();
          const wg = g.createLinearGradient(0, CANAL_Y, 0, this.W.WORLD.h);
          wg.addColorStop(0, "#185263");
          wg.addColorStop(0.5, "#173350");
          wg.addColorStop(1, "#131c34");
          g.fillStyle = wg;
          g.fillRect(x0, y0, CHUNK, CHUNK);
          for (let wy = Math.floor(y0 / 64) * 64; wy < y0 + CHUNK; wy += 64) {
            for (let wx = Math.floor(x0 / 64) * 64; wx < x0 + CHUNK; wx += 64) {
              const h1 = hash(wx * 47 + wy * 31), h2 = hash(wx * 19 + wy * 59);
              g.fillStyle = h1 > 0.25 ? "#08224142" : "#70ddde36";
              g.fillRect(wx + Math.floor(h1 * 40), wy + Math.floor(h2 * 40), 6 + Math.floor(h2 * 14), 2);
            }
          }
          if (harborBank.length > 1) {
            landscape.path(g, harborBank);
            g.strokeStyle = "#286c78"; g.lineWidth = 64; g.stroke();
            g.strokeStyle = "#a8dfd3"; g.lineWidth = 7; g.stroke();
          }
          g.restore();
        }
        if (WEST_PIER && WEST_PIER.x + WEST_PIER.w > x0 - 14 && WEST_PIER.x < x0 + CHUNK + 14) {
          g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(WEST_PIER.x + 8, WEST_PIER.y + 12, WEST_PIER.w, WEST_PIER.h);
          g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || "#3b282b";
          g.fillRect(WEST_PIER.x, WEST_PIER.y, WEST_PIER.w, WEST_PIER.h);
          g.strokeStyle = "#e8a87c"; g.lineWidth = 3; g.strokeRect(WEST_PIER.x + 1, WEST_PIER.y + 1, WEST_PIER.w - 2, WEST_PIER.h - 2);
          // Industrial gantry crane tracks across West Cargo Pier
          g.fillStyle = "rgba(232,168,124,0.34)";
          g.fillRect(WEST_PIER.x + 28, WEST_PIER.y + 14, 10, WEST_PIER.h - 28);
          g.fillRect(WEST_PIER.x + WEST_PIER.w - 38, WEST_PIER.y + 14, 10, WEST_PIER.h - 28);
          g.fillStyle = "#d99259";
          g.fillRect(WEST_PIER.x + 20, WEST_PIER.y + 72, WEST_PIER.w - 40, 14);
        }
        if (PIER.x + PIER.w > x0 - 14 && PIER.x < x0 + CHUNK + 14) {
          g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(PIER.x + 8, PIER.y + 12, PIER.w, PIER.h);
          g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || "#3b282b";
          g.fillRect(PIER.x, PIER.y, PIER.w, PIER.h);
          g.strokeStyle = "#8a685e"; g.lineWidth = 3; g.strokeRect(PIER.x + 1, PIER.y + 1, PIER.w - 2, PIER.h - 2);
        }
        // Smooth organic coastal district "Saltpine Reserve" + Driftwood Cove dune transition (ZERO interior border!)
        const sp = terrain.saltpine, spPoly = terrain.westIsthmus.points;
        const dwShape = terrain.islandShapes.get("driftwood");
        const inSp = sp && x0 < sp.x + sp.w + 180 && x0 + CHUNK > sp.x - 40 && y0 < sp.y + sp.h + 100 && y0 + CHUNK > sp.y - 60;
        const isSeaSaltpine = (px, py) => px > -1920 && py >= terrain.southShoreY(px) + 6 &&
          (py >= 7385 || !(dwShape && terrain.inShape(dwShape, px + 14, py)));
        const traceSaltpineOcean = (ctx) => {
          ctx.beginPath();
          let down = false;
          for (const [px, py] of spPoly) {
            if (isSeaSaltpine(px, py)) { if (!down) { ctx.moveTo(px, py); down = true; } else ctx.lineTo(px, py); }
            else down = false;
          }
        };
        if (inSp) {
          g.save();
          // Outer shallow teal shelf & surf foam matching Grand Harbor palette/widths seamlessly
          g.lineJoin = "round"; g.lineCap = "round";
          traceSaltpineOcean(g);
          g.strokeStyle = "#286c78"; g.lineWidth = 64; g.stroke();
          g.strokeStyle = "#a8dfd3"; g.lineWidth = 9; g.stroke();
          // Seamless gradient starting at alpha=0 (y=4040) across chunk cy=7..8 to opaque #2f473f before y=4280!
          tracePoly(g, spPoly);
          const nGrad = g.createLinearGradient(0, 4035, 0, 4278);
          nGrad.addColorStop(0, "rgba(47, 71, 63, 0)");
          nGrad.addColorStop(0.38, "rgba(47, 71, 63, 0.52)");
          nGrad.addColorStop(0.76, "rgba(47, 71, 63, 0.92)");
          nGrad.addColorStop(1, "#2f473f");
          g.fillStyle = nGrad; g.fill();
          g.save(); g.clip();
          // Feathered turf-to-sand rim strictly along open-water east/south curves (never on Driftwood border!)
          traceSaltpineOcean(g);
          g.strokeStyle = "rgba(155, 148, 102, 0.52)"; g.lineWidth = 42; g.stroke();
          g.strokeStyle = "#d9ba84"; g.lineWidth = 22; g.stroke();
          // Stepped coastal rock cliffs at South Pine Bluffs, tapering naturally into Saltpine grass/sand (x=60..340)!
          if (y0 + CHUNK > 7130 && y0 < 7520 && x0 < 520 && x0 + CHUNK > -1960) {
            const cliffTop = (bx) => 7300 + Math.sin(bx * 0.008) * 14 + Math.cos(bx * 0.021) * 7;
            const cliffFade = (bx) => bx <= 60 ? 1 : Math.max(0, 1 - (bx - 60) / 280);
            for (const [offY, h, col] of [[0, 28, "#858ea3"], [20, 42, "#596278"], [52, 54, "#394054"], [90, 96, "#232838"]]) {
              g.fillStyle = col;
              g.beginPath(); g.moveTo(-1980, cliffTop(-1980) + offY);
              for (let bx = -1980; bx <= 340; bx += 34) {
                const k = cliffFade(bx);
                g.lineTo(bx, cliffTop(bx) + offY + (1 - k) * 90);
              }
              for (let bx = 340; bx >= -1980; bx -= 34) {
                const k = cliffFade(bx);
                g.lineTo(bx, cliffTop(bx) + offY + h * k + (1 - k) * 90);
              }
              g.closePath(); g.fill();
            }
            g.strokeStyle = "rgba(18, 20, 30, 0.55)"; g.lineWidth = 2;
            for (let fx = -1920; fx < 260; fx += 68) {
              const fy = cliffTop(fx), k = cliffFade(fx);
              if (k < 0.25) continue;
              g.beginPath(); g.moveTo(fx, fy + 8); g.lineTo(fx + ((fx % 3) - 1) * 8, fy + 106 * k); g.stroke();
            }
            for (let gx = -1940; gx < 280; gx += 46) {
              g.fillStyle = gx % 92 === 0 ? "#4c7258" : "#355743";
              g.beginPath(); g.ellipse(gx, cliffTop(gx) + 4, 28, 10, 0, 0, Math.PI * 2); g.fill();
            }
            // Timber scenic overlook deck + safety railing at South Pine Bluffs (-920, 7250)
            g.fillStyle = "rgba(10,12,20,0.45)"; g.fillRect(-1070, 7222, 300, 96);
            g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || "#6b4c3b";
            g.fillRect(-1076, 7216, 300, 94);
            g.strokeStyle = "#f0d3a1"; g.lineWidth = 3; g.strokeRect(-1076, 7216, 300, 94);
            g.fillStyle = "#d9c29c";
            for (let rx = -1068; rx <= -784; rx += 32) g.fillRect(rx, 7304, 5, 10);
          }
          g.restore();
          // Organic rock sea stacks emerging cleanly in the ocean surf below South Pine Bluffs
          if (y0 + CHUNK > 7390 && y0 < 7560 && x0 < 520 && x0 + CHUNK > -1920) {
            for (const [sx, sy, srx, sry, seed] of [
              [-1580, 7462, 42, 19, 1.3], [-1180, 7482, 54, 24, 2.7], [-610, 7466, 36, 17, 4.1], [-120, 7478, 52, 23, 5.5], [290, 7468, 34, 16, 6.9],
            ]) {
              tracePoly(g, organicEllipsePoly(sx, sy + 2, srx + 12, sry + 8, seed, 0.16, 20));
              g.fillStyle = "rgba(194,242,238,0.40)"; g.fill();
              tracePoly(g, organicEllipsePoly(sx, sy, srx, sry, seed, 0.18, 20));
              g.fillStyle = "#2b3346"; g.fill();
              tracePoly(g, organicEllipsePoly(sx - 5, sy - 4, srx * 0.62, sry * 0.52, seed + 0.6, 0.18, 16));
              g.fillStyle = "#5d677e"; g.fill();
              tracePoly(g, organicEllipsePoly(sx - 8, sy - 6, srx * 0.28, sry * 0.24, seed + 1.2, 0.15, 12));
              g.fillStyle = "#8792aa"; g.fill();
            }
          }
          // Deterministic world-space moss/pine tufts & cozy stone yard walkways for Saltpine Reserve homes!
          for (const b of this._saltpineHomes) {
            if (b.x + b.w + 480 < x0 || b.x - 160 > x0 + CHUNK || b.y + b.h + 140 < y0 || b.y - 60 > y0 + CHUNK) continue;
            const doorX = b.x + b.w / 2, doorY = b.y + b.h + 6;
            const roadX = -820;
            // Warm cream garden patio mat + stepping stones leading toward the avenue
            g.fillStyle = "rgba(18, 28, 26, 0.35)";
            g.beginPath(); g.roundRect(doorX - 30, doorY - 4, 60, 22, 6); g.fill();
            g.fillStyle = "#c9bfa8";
            g.beginPath(); g.roundRect(doorX - 28, doorY - 6, 56, 20, 6); g.fill();
            const dir = doorX < roadX ? 1 : -1;
            const dist = Math.min(360, Math.abs(roadX - doorX) - 48);
            for (let s = 26; s < dist; s += 32) {
              const sx = doorX + dir * s, sy = doorY + 18 + Math.sin(s * 0.04) * 5;
              g.fillStyle = "#9da39a";
              g.beginPath(); g.ellipse(sx, sy, 10, 6, 0, 0, Math.PI * 2); g.fill();
              g.fillStyle = "#d9d1be";
              g.beginPath(); g.ellipse(sx - 1, sy - 1, 7, 4, 0, 0, Math.PI * 2); g.fill();
            }
            // Flanking low garden hedges with pastel wildflowers around each home
            for (const hx of [b.x + 18, b.x + b.w - 70]) {
              g.fillStyle = "#204036";
              g.beginPath(); g.roundRect(hx, doorY - 2, 52, 16, 7); g.fill();
              g.fillStyle = "#3f7556";
              g.beginPath(); g.roundRect(hx + 2, doorY - 1, 48, 12, 6); g.fill();
              g.fillStyle = (b.x + hx) % 2 === 0 ? "#ff9eb5" : "#ffd166";
              g.fillRect(hx + 10, doorY + 2, 4, 4); g.fillRect(hx + 34, doorY + 4, 4, 4);
            }
          }
          for (let gy = Math.floor(Math.max(y0, sp.y + 420) / 84) * 84; gy < Math.min(y0 + CHUNK, 7200); gy += 84) {
            for (let gx = Math.floor(Math.max(x0, sp.x + 40) / 84) * 84; gx < Math.min(x0 + CHUNK, sp.x + sp.w); gx += 84) {
              if (gx > 340 && gy > 5960) continue;
              const hv = hash(gx * 37 + gy * 53);
              if (hv < 0.35) continue;
              g.fillStyle = hv > 0.88 ? "#d4ee9188" : hv > 0.72 ? "#4d6b57" : hv > 0.52 ? "#385449" : "#253a33";
              g.fillRect(gx + Math.floor(hv * 30), gy + Math.floor((hv * 17 % 1) * 28), hv > 0.72 ? 10 : 5, 3);
            }
          }
          g.restore();
        }
        for (const { isl, haloPoly, foamPoly, landPoly } of this._islandCache) {
          if (isl.x + isl.w + 130 > x0 && isl.x - 130 < x0 + CHUNK && isl.y + isl.h + 130 > y0 && isl.y - 130 < y0 + CHUNK) {
            if (isl.id === "driftwood") {
              // Sunny organic sandy lagoon island blending seamlessly out of Saltpine Reserve (ZERO oval seam!)
              const traceDwOcean = (ctx, polyPts) => {
                ctx.beginPath();
                let down = false;
                for (const [px, py] of polyPts) {
                  const onSea = !terrain.inShape(terrain.westIsthmus, px - 12, py);
                  if (onSea) { if (!down) { ctx.moveTo(px, py); down = true; } else ctx.lineTo(px, py); }
                  else down = false;
                }
              };
              traceDwOcean(g, haloPoly); g.lineCap = "round"; g.lineJoin = "round";
              g.strokeStyle = "#286c78"; g.lineWidth = 64; g.stroke();
              if (x0 < 660 && x0 + CHUNK > 360 && y0 < 7560 && y0 + CHUNK > 7340) {
                g.beginPath(); g.moveTo(410, 7438); g.quadraticCurveTo(490, 7446, 566, 7464);
                g.strokeStyle = "#286c78"; g.lineWidth = 64; g.stroke();
                g.strokeStyle = "#a8dfd3"; g.lineWidth = 9; g.stroke();
              }
              traceDwOcean(g, foamPoly); g.strokeStyle = "#a8dfd3"; g.lineWidth = 9; g.stroke();
              tracePoly(g, landPoly);
              g.save(); g.clip();
              // Feathered alpha=0 pine -> moss -> dune -> opaque golden sand gradient + organic dune lobes (ZERO seam!)
              const dGrad = g.createLinearGradient(250, 0, 980, 0);
              dGrad.addColorStop(0, "rgba(47, 71, 63, 0)");
              dGrad.addColorStop(0.28, "rgba(68, 94, 68, 0.44)");
              dGrad.addColorStop(0.56, "rgba(148, 148, 96, 0.78)");
              dGrad.addColorStop(0.84, "rgba(206, 178, 118, 0.96)");
              dGrad.addColorStop(1, "#e0b878");
              g.fillStyle = dGrad;
              g.fillRect(220, 5580, 3360, 2000);
              // Organic feathered moss/dune tongues breaking up the linear blend band naturally!
              for (const [lx, ly, lr, col] of [
                [610, 6290, 155, "rgba(74,104,72,0.28)"],
                [530, 6610, 170, "rgba(196,174,114,0.28)"],
                [650, 6940, 165, "rgba(78,108,74,0.26)"],
                [560, 7240, 145, "rgba(196,174,114,0.26)"],
              ]) {
                const rg = g.createRadialGradient(lx, ly, 16, lx, ly, lr);
                rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)");
                g.fillStyle = rg; g.beginPath(); g.arc(lx, ly, lr, 0, Math.PI * 2); g.fill();
              }
              for (let by = Math.floor(Math.max(y0, 6020) / 52) * 52; by < Math.min(y0 + CHUNK, 7480); by += 52) {
                for (let bx = Math.floor(Math.max(x0, 260) / 52) * 52; bx < Math.min(x0 + CHUNK, 820); bx += 52) {
                  const hv = hash(bx * 41 + by * 67);
                  if (hv < 0.42) continue;
                  const t = Math.max(0, Math.min(1, (bx - 260) / 560));
                  g.globalAlpha = t * 0.85;
                  g.fillStyle = t < 0.45 ? "#385242" : t < 0.72 ? "#7f8c58" : "#d1b379";
                  g.fillRect(bx + Math.floor(hv * 22), by + Math.floor((hv * 13 % 1) * 20), 6, 3);
                }
              }
              g.globalAlpha = 1;
              for (let i = 0; i < 420; i++) {
                const sx = isl.x + 12 + Math.floor(hash(i * 19 + isl.x) * (isl.w - 24));
                const sy = isl.y + 12 + Math.floor(hash(i * 31 + isl.y) * (isl.h - 24));
                if (sx < 340) continue;
                if (sx < 760 && hash(i * 11) > (sx - 320) / 440) continue;
                g.fillStyle = i % 9 === 0 ? "#fff4dc" : i % 5 === 0 ? "#f2cfa0" : "#c79a5e";
                g.fillRect(sx, sy, i % 5 === 0 ? 10 : 4, 2);
              }
              // Gentle wind-swept sand dune contour ripples across Driftwood Cove!
              g.strokeStyle = "rgba(186, 142, 82, 0.28)"; g.lineWidth = 2.5;
              for (let dy = Math.floor(Math.max(y0, 6080) / 96) * 96; dy < Math.min(y0 + CHUNK, 7480); dy += 96) {
                for (let dx = Math.floor(Math.max(x0, 740) / 190) * 190; dx < Math.min(x0 + CHUNK, 3440); dx += 190) {
                  const rx = dx + (hash(dx * 7 + dy) * 50);
                  g.beginPath(); g.moveTo(rx, dy); g.quadraticCurveTo(rx + 42, dy - 7, rx + 88, dy + 2); g.stroke();
                }
              }
              // Striped beach umbrellas, woven towels, driftwood logs, seashells & dune sea-grass tufts!
              const beachProps = [
                [840, 7115, "#ff789a", "#fff3dc"], [1075, 7140, "#4ebdc4", "#fff3dc"],
                [1465, 7150, "#ffd166", "#fff3dc"], [1920, 7130, "#ff9166", "#fff3dc"],
                [2190, 6580, "#5ce1d6", "#fff3dc"], [2380, 7090, "#ff85bc", "#fff3dc"],
                [2820, 6660, "#ffd166", "#fff3dc"], [3180, 6620, "#68c7b8", "#fff3dc"],
                [900, 6360, "#ff97c2", "#fff3dc"], [1920, 6340, "#79d8f0", "#fff3dc"],
              ];
              for (const [ux, uy, c1, c2] of beachProps) {
                if (ux + 50 < x0 || ux - 50 > x0 + CHUNK || uy + 50 < y0 || uy - 50 > y0 + CHUNK) continue;
                // Woven beach towel beside umbrella
                g.fillStyle = c1; g.fillRect(ux - 26, uy + 4, 22, 12);
                g.fillStyle = c2; g.fillRect(ux - 26, uy + 8, 22, 3);
                // Umbrella shadow & 6-wedge striped canopy
                g.fillStyle = "rgba(92, 62, 32, 0.34)";
                g.beginPath(); g.ellipse(ux + 7, uy + 9, 20, 14, 0, 0, Math.PI * 2); g.fill();
                for (let s = 0; s < 6; s++) {
                  g.fillStyle = s % 2 === 0 ? c1 : c2;
                  g.beginPath(); g.moveTo(ux, uy); g.arc(ux, uy, 20, (s / 6) * Math.PI * 2, ((s + 1) / 6) * Math.PI * 2); g.closePath(); g.fill();
                }
                g.fillStyle = "#593e2e"; g.beginPath(); g.arc(ux, uy, 2.5, 0, Math.PI * 2); g.fill();
              }
              // Sun-bleached driftwood logs & sea-grass tufts near dunes
              for (const [lx, ly, ang] of [[780, 6190, 0.3], [1660, 6180, -0.2], [2580, 6200, 0.45], [2200, 7320, -0.35], [1460, 7360, 0.15]]) {
                if (lx + 40 < x0 || lx - 40 > x0 + CHUNK || ly + 30 < y0 || ly - 30 > y0 + CHUNK) continue;
                g.save(); g.translate(lx, ly); g.rotate(ang);
                g.fillStyle = "rgba(70,48,26,0.28)"; g.fillRect(-18, 2, 36, 6);
                g.fillStyle = "#8c6e58"; g.beginPath(); g.roundRect(-18, -3, 36, 7, 3); g.fill();
                g.fillStyle = "#c4a892"; g.fillRect(-15, -2, 28, 2);
                g.restore();
              }
              for (const [sx, sy] of [[860, 6250], [1160, 6240], [1780, 6240], [2180, 6250], [2860, 6240], [3260, 6460], [3240, 7040], [720, 7280], [2020, 7300]]) {
                if (sx + 20 < x0 || sx - 20 > x0 + CHUNK || sy + 20 < y0 || sy - 20 > y0 + CHUNK) continue;
                g.fillStyle = "#4d7a4f";
                g.fillRect(sx - 5, sy - 6, 2, 8); g.fillRect(sx, sy - 9, 2, 11); g.fillRect(sx + 5, sy - 5, 2, 7);
              }
              // Unified Driftwood boardwalk pass: outer cream trim first, then inner cedar fill (zero crossing lines!)
              g.save();
              g.lineCap = "round"; g.lineJoin = "round";
              const dwPaths = [
                [[470, 6790], [2020, 6790]],
                [[1300, 6148], [1300, 7432]],
                ...(terrain.driftwoodTrail ? [terrain.driftwoodTrail] : []),
              ];
              for (const [bw, col] of [[56, "#f7e6c4"], [48, "#a87954"]]) {
                g.strokeStyle = col; g.lineWidth = bw;
                for (const pts of dwPaths) { landscape.path(g, pts); g.stroke(); }
              }
              // Small timber overlook decks capping the north boardwalk & NE cape trail ends
              for (const [lx, ly, lw, lh] of [[1300, 6156, 86, 62], [3050, 5820, 88, 66]]) {
                g.fillStyle = "rgba(10,12,20,0.22)";
                g.beginPath(); g.roundRect(lx - lw / 2 + 4, ly - lh / 2 + 6, lw, lh, 16); g.fill();
                g.fillStyle = "#a87954";
                g.beginPath(); g.roundRect(lx - lw / 2, ly - lh / 2, lw, lh, 16); g.fill();
                g.strokeStyle = "#f7e6c4"; g.lineWidth = 4; g.stroke();
              }
              g.restore();
              g.fillStyle = "rgba(255,133,188,0.2)";
              g.beginPath(); g.arc(1210, 6810, 92, 0, Math.PI * 2); g.fill();
              g.strokeStyle = "#ff85bc"; g.lineWidth = 3; g.stroke();
              g.restore();
              // Paint thin sea-rim ONLY along open ocean edges (NEVER across the Saltpine dune transition!)
              g.save();
              g.strokeStyle = "#d9ba84"; g.lineWidth = 6; g.lineCap = "round"; g.lineJoin = "round";
              traceDwOcean(g, landPoly);
              g.stroke();
              g.restore();
            } else {
              // Organic rock ledges, surf foam and themed island ground!
              tracePoly(g, haloPoly); g.fillStyle = "rgba(96, 178, 178, 0.28)"; g.fill();
              tracePoly(g, foamPoly);
              g.fillStyle = isl.id === "needle" ? "#8c5c52" : isl.id === "far-lantern" ? "#6c6248" : "#639492";
              g.fill();
              tracePoly(g, landPoly);
              g.fillStyle = isl.id === "needle" ? "#4d2f34" : isl.id === "far-lantern" ? "#3a3126" : isl.id === "brass_isle" ? "#3b3222" : (g.createPattern(this.patterns.park, "repeat") || "#1c2e32");
              g.fill();
              g.save(); g.clip();
              if (isl.id === "needle") {
                g.fillStyle = g.createPattern(this.patterns.brick, "repeat"); g.globalAlpha = 0.28;
                g.fillRect(isl.x - 40, isl.y - 40, isl.w + 80, isl.h + 80); g.globalAlpha = 1;
                const cx = isl.x + isl.w / 2, cy = isl.y + isl.h / 2;
                for (let r = 80; r <= 520; r += 36) {
                  g.strokeStyle = r % 72 === 0 ? "rgba(255,177,133,0.18)" : "rgba(20,10,16,0.28)";
                  g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
                }
              } else if (isl.id === "far-lantern") {
                g.fillStyle = g.createPattern(this.patterns.stone, "repeat"); g.globalAlpha = 0.34;
                g.fillRect(isl.x - 40, isl.y - 40, isl.w + 80, isl.h + 80); g.globalAlpha = 1;
              } else if (isl.id === "brass_isle") {
                g.fillStyle = g.createPattern(this.patterns.brick, "repeat"); g.globalAlpha = 0.32;
                g.fillRect(isl.x - 40, isl.y - 40, isl.w + 80, isl.h + 80); g.globalAlpha = 1;
              }
              for (let i = 0; i < 240; i++) {
                const x = isl.x + 7 + Math.floor(hash(i + isl.x) * (isl.w - 17));
                const y = isl.y + 8 + Math.floor(hash(i + isl.y) * (isl.h - 16));
                g.fillStyle = isl.id === "needle" ? (i % 5 === 0 ? "#ffb185" : "#6b3f44") : (i % 7 === 0 ? "#fac16a" : i % 5 === 0 ? "#7ca869" : "#30604d");
                g.fillRect(x, y, 3, 5); g.fillRect(x + 4, y - 2, 2, 5);
              }
              g.fillStyle = "#dfb87536";
              g.fillRect(isl.x + isl.w / 2 - 27, isl.y, 54, isl.h);
              g.fillRect(isl.x, isl.y + isl.h / 2 - 18, isl.w, 36);
              g.restore();
              tracePoly(g, landPoly);
              g.strokeStyle = isl.id === "needle" ? "#ffb185" : isl.id === "far-lantern" ? "#f9d477" : "#b09d75";
              g.lineWidth = 4; g.stroke();
            }
          }
        }
      }

      // Paved Saltpine Reserve residential avenue + garden roundabout (curbs FIRST, asphalt SECOND, dashes THIRD!)
      if (terrain.westTrail && terrain.saltpine && x0 < 620 && x0 + CHUNK > -1060 && y0 < 6920 && y0 + CHUNK > 3040) {
        g.save();
        g.lineCap = "round"; g.lineJoin = "round";
        const asphalt = g.createPattern(this.patterns.asphalt, "repeat") || "#211c30";
        const wt = terrain.westTrail;
        const wtEnd = wt.at(-1);
        const pl = terrain.saltpinePlaza;
        // Pass 1: outer rims & curbs clipped strictly south of Foothills Rd and west of boardwalk mouth (no U-cap!)
        g.save();
        g.beginPath(); g.rect(-1200, 3112, wtEnd[0] - 48 + 1200, 4200); g.clip();
        g.lineCap = "butt";
        for (const [w, col] of [[78, "#414052"], [70, "#7c7985"]]) {
          landscape.path(g, wt); g.strokeStyle = col; g.lineWidth = w; g.stroke();
        }
        g.restore();
        if (pl) {
          g.fillStyle = "#414052"; g.beginPath(); g.arc(pl.x, pl.y, pl.r + 10, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#7c7985"; g.beginPath(); g.arc(pl.x, pl.y, pl.r + 6, 0, Math.PI * 2); g.fill();
        }
        // Pass 2: seamless asphalt fills clipped cleanly at boardwalk mouth (flat butt cap!)
        g.save();
        g.beginPath(); g.rect(-1200, 3040, wtEnd[0] - 40 + 1200, 4200); g.clip();
        g.lineCap = "butt";
        landscape.path(g, wt); g.strokeStyle = asphalt; g.lineWidth = 58; g.stroke();
        g.restore();
        if (pl) { g.fillStyle = asphalt; g.beginPath(); g.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = asphalt;
        g.beginPath(); g.arc(wt[0][0], wt[0][1], 29, 0, Math.PI * 2); g.fill();
        // Pass 3: centerline dashes cleanly clipped outside roundabout, Foothills Rd T-junction & boardwalk apron
        g.save();
        g.beginPath(); g.rect(-1200, 3040, wtEnd[0] - 90 + 1200, 4200); g.clip();
        landscape.path(g, wt);
        g.strokeStyle = "#e2cf8b66"; g.lineWidth = 2.5; g.setLineDash([16, 20]); g.stroke(); g.setLineDash([]);
        g.restore();
        g.fillStyle = asphalt;
        g.beginPath(); g.arc(wt[0][0], wt[0][1], 28, 0, Math.PI * 2); g.fill();
        if (pl) {
          g.fillStyle = asphalt; g.beginPath(); g.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#3c5e4b"; g.beginPath(); g.arc(pl.x, pl.y, pl.r * 0.48, 0, Math.PI * 2); g.fill();
          g.strokeStyle = "#d9ba84"; g.lineWidth = 3; g.stroke();
          g.strokeStyle = "rgba(249,240,219,0.22)"; g.lineWidth = 2;
          g.beginPath(); g.arc(pl.x, pl.y, pl.r * 0.48 - 10, 0, Math.PI * 2); g.stroke();
        }
        // Flush timber/sand apron bridging asphalt straight into the cedar Driftwood boardwalk (zero dark cap!)
        const apron = g.createLinearGradient(wtEnd[0] - 118, 0, wtEnd[0] - 34, 0);
        apron.addColorStop(0, "rgba(168,121,84,0)");
        apron.addColorStop(0.5, "rgba(168,121,84,0.88)");
        apron.addColorStop(1, "#a87954");
        g.fillStyle = apron;
        g.fillRect(wtEnd[0] - 120, wtEnd[1] - 29, 108, 58);
        g.restore();
      }
      // Scattered petals and a diagonal shadow anchor each tree to the paving.
      for (const tr of this.W.TREES) {
        if(tr.x < x0-110 || tr.x > x0+CHUNK+80 || tr.y < y0-64 || tr.y > y0+CHUNK+60) continue;
        g.fillStyle="#0c102649";
        g.beginPath();g.ellipse(tr.x+26,tr.y+12,tr.r*1.7,tr.r*.57,.34,0,2*Math.PI);g.fill();
        g.fillStyle=tr.kind==="sakura"?"#ffabc499":tr.kind==="gold"?"#ffbe6388":"#79ba8366";
        for(let i=0;i<42;i++){
          const a=hash(tr.x+i)*6.283,r=hash(tr.y+i)*66;
          g.fillRect(Math.round(tr.x+Math.sin(a)*r),Math.round(tr.y+Math.cos(a)*r*.55),4,2);
        }
      }
      for (const d of STEM_DISTRICTS) {
        if (d.booth.x + 120 < x0 || d.booth.x - 120 > x0 + CHUNK || d.booth.y + 120 < y0 || d.booth.y - 120 > y0 + CHUNK) continue;
        g.strokeStyle = this.rgba(d.color, 0.14); g.lineWidth = 1;
        g.beginPath(); g.arc(d.booth.x, d.booth.y, d.booth.r + 38, 0, Math.PI * 2); g.stroke();
      }

      // Cut roads and paving at the same sampled shoreline in every chunk.
      if (terrain.nearNorthWater(x0 + CHUNK, y0, 70)) {
        // Slice ordered polyline up to the SE headland junction (do NOT filter by x — that skipped the entire east coast!)
        const seIdx = terrain.northBank.findIndex(([x, y]) => y >= maxShoreY - 2 && x > 13500);
        const seaBank = seIdx > 0 ? terrain.northBank.slice(0, seIdx + 1) : terrain.northBank;
        g.save();
        g.save();
        g.beginPath(); g.rect(-2600, -1000, 17500, maxShoreY - 14 + 1000); g.clip();
        g.beginPath();
        for (const [x, y] of seaBank) g.lineTo(x, y);
        g.lineJoin = "round"; g.lineCap = "round";
        g.strokeStyle = "#746c66"; g.lineWidth = 28; g.stroke();
        g.strokeStyle = "#ccc09e"; g.lineWidth = 12; g.stroke();
        g.restore();
        tracePoly(g, terrain.northWater.points);
        g.clip();
        const sea = g.createLinearGradient(0, this.W.WORLD.minY, 0, CANAL_Y + 60);
        sea.addColorStop(0, "#142d47"); sea.addColorStop(0.55, "#17485d"); sea.addColorStop(1, "#185263");
        g.fillStyle = sea;
        g.fillRect(x0, y0, CHUNK, CHUNK);
        g.beginPath();
        for (const [x, y] of seaBank) g.lineTo(x, y);
        g.lineJoin = "round"; g.lineCap = "round";
        g.strokeStyle = "#287187"; g.lineWidth = 96; g.stroke();
        g.strokeStyle = "#4d9da4"; g.lineWidth = 32; g.stroke();
        g.strokeStyle = "#b1dacf"; g.lineWidth = 6; g.stroke();
        for (let y = Math.floor(y0 / 15) * 15; y < y0 + CHUNK; y += 15) {
          for (let x = Math.floor(x0 / 35) * 35; x < x0 + CHUNK; x += 35) {
            const value = hash(x * 7 + y * 19);
            g.fillStyle = value > 0.64 ? "#ade7df28" : "#12294a42";
            g.fillRect(x + value * 9, y + value * 9, 5 + value * 13, 2);
          }
        }
        g.restore();
      }
      // Continuous western Ironcrag Peaks mountain range spanning the entire map height (including up north!)
      landscape.mountains(g, terrain, { x: x0, y: y0, size: CHUNK, maxY: this.W.WORLD.h + 240 });

      // Closed East Highway Bridge extending OVERPASS HWY seamlessly across the SE ocean edge!
      const eb = terrain.eastBridge;
      if (eb && x0 < eb.x + eb.w + 20 && x0 + CHUNK > eb.x - 20 && y0 < eb.y + eb.h + 36 && y0 + CHUNK > eb.y - 24) {
        g.save();
        // Water shadow & concrete support piers beneath the eastern span
        g.fillStyle = "rgba(8, 12, 24, 0.45)";
        g.fillRect(eb.x + 250, eb.y + eb.h, eb.w - 250, 22);
        for (let px = eb.x + 310; px < eb.x + eb.w - 40; px += 150) {
          g.fillStyle = "#2f3348"; g.fillRect(px - 10, eb.y + eb.h - 2, 20, 28);
          g.fillStyle = "rgba(177,218,207,0.35)"; g.fillRect(px - 14, eb.y + eb.h + 22, 28, 4);
        }
        // Asphalt deck continuing OVERPASS HWY seamlessly east of QUAY LINK using the matching asphalt pattern!
        const bridgeAsphalt = g.createPattern(this.patterns.asphalt, "repeat") || "#211c30";
        const curbStart = eb.x + 58;
        g.fillStyle = bridgeAsphalt;
        g.fillRect(curbStart, eb.y, eb.w - 58, eb.h);
        // Side concrete curbs & steel guardrails start flush at the east edge of QUAY LINK
        g.fillStyle = "#524c6b";
        g.fillRect(curbStart, eb.y - 8, eb.w - 58, 12);
        g.fillRect(curbStart, eb.y + eb.h - 4, eb.w - 58, 12);
        g.fillStyle = "#8a859e";
        g.fillRect(curbStart, eb.y - 8, eb.w - 58, 3);
        g.fillRect(curbStart, eb.y + eb.h + 5, eb.w - 58, 3);
        // Expansion joints & dashed yellow highway centerline
        g.fillStyle = "rgba(12,10,20,0.42)";
        for (let jx = eb.x + 260; jx < eb.x + eb.w; jx += 92) g.fillRect(jx, eb.y + 4, 3, eb.h - 8);
        g.strokeStyle = "rgba(249,224,132,0.58)"; g.lineWidth = 3; g.setLineDash([20, 18]);
        g.beginPath(); g.moveTo(curbStart, eb.y + eb.h / 2); g.lineTo(eb.x + eb.w, eb.y + eb.h / 2); g.stroke();
        g.setLineDash([]);
        // Full-width yellow/black hazard jersey barrier & sawhorses closing the bridge!
        const bx = eb.barrierX;
        g.fillStyle = "rgba(0,0,0,0.45)";
        g.fillRect(bx + 4, eb.y + 6, 16, eb.h - 12);
        g.fillStyle = "#2b2833";
        g.fillRect(bx, eb.y + 4, 14, eb.h - 8);
        for (let sy = eb.y + 8; sy < eb.y + eb.h - 10; sy += 16) {
          g.fillStyle = "#ffbd59";
          g.fillRect(bx + 2, sy, 10, 8);
          g.fillStyle = "#1c1926";
          g.fillRect(bx + 2, sy + 8, 10, 8);
        }
        // Subtle "CLOSED" painted stencil on the approach deck
        g.save();
        g.translate(bx - 30, eb.y + eb.h / 2);
        g.rotate(-Math.PI / 2);
        g.font = "bold 16px monospace"; g.textAlign = "center"; g.fillStyle = "rgba(255,189,89,0.68)";
        g.fillText("CLOSED", 0, 5);
        g.restore();
        g.restore();
      }
      g.restore();

      // Enforce LRU cache cap and immediately release evicted canvas GPU backing stores!
      if (this.groundChunks.size >= this.chunkLimit) {
        const oldestKey = this.groundChunks.keys().next().value;
        freeCanvas(this.groundChunks.get(oldestKey));
        this.groundChunks.delete(oldestKey);
      }
      this.groundChunks.set(key, c);
      return c;
    }

    getBuildingSprite(b) {
      const hit = this.buildingSprites.get(b);
      if (hit) {
        this.buildingSprites.delete(b);
        this.buildingSprites.set(b, hit);
        return hit;
      }
      const sprite = CityArt.building(b);
      sprite.bytes = sprite.canvas.width * sprite.canvas.height * 4;
      const limit = (this.eco ? 6 : 18) * 1024 * 1024;
      this.buildingBytes += sprite.bytes;
      this.buildingSprites.set(b, sprite);
      this._trimBuildings(limit);
      return sprite;
    }

    getMemoryStats() {
      let chunkBytes = 0;
      for (const c of this.groundChunks.values()) chunkBytes += c.width * c.height * 4;
      const cBytes = (c) => c ? c.width * c.height * 4 : 0;
      const effectBytes = cBytes(this.postOverlay) + cBytes(this.vignette) + cBytes(this.dofMask)
        + cBytes(this.bloomA) + cBytes(this.bloomB) + cBytes(this.dofTop) + cBytes(this.dofBot) + cBytes(this.dofRaw);
      return {
        eco: this.eco,
        chunks: this.groundChunks.size,
        chunkMB: +(chunkBytes / 1048576).toFixed(2),
        buildings: this.buildingSprites.size,
        buildingMB: +(this.buildingBytes / 1048576).toFixed(2),
        effectMB: +(effectBytes / 1048576).toFixed(2),
      };
    }
  }

  window.PirateGraphics = PirateGraphics;
  window.PIRATE_CHUNK = CHUNK;
  window.PIRATE_POST_PROFILES = POST_PROFILES;
})();
