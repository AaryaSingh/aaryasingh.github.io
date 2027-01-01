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
        brick: this._makeBrickTile("#271b34", "#352445", "#150f1e", 64),
        park: this._makeNoiseTile("#20443e", "#255040", "#10211f", 128, 950, 37),
        wood: this._makeWoodTile("#3b282b", "#4f3638", "#221518", 64),
        stone: this._makeBrickTile("#2e2942", "#3a3352", "#161326", 64),
      };
    }

    setEco(on) {
      if (this.eco === !!on) return;
      this.eco = !!on;
      this.groundChunks.clear();
      this.postOverlay = null;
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
      if (this.postOverlay && this.poW === vw && this.poH === vh && this.poId === pid && this.poEco === this.eco) return this.postOverlay;
      this.poW = vw; this.poH = vh; this.poId = pid; this.poEco = this.eco;
      const c = makeCanvas(Math.max(1, vw), Math.max(1, vh));
      const g = c.getContext("2d");
      g.fillStyle = this.post.ambientWarm;
      g.fillRect(0, 0, vw, vh);
      if (!this.eco) {
        g.fillStyle = this.post.desatWash;
        g.fillRect(0, 0, vw, vh);
        if (this.post.dofStrength > 0) {
          g.globalAlpha = this.post.dofStrength;
          g.drawImage(this.getDofMask(vw, vh), 0, 0);
          g.globalAlpha = 1;
        }
      }
      g.globalAlpha = this.post.vignetteStrength;
      g.drawImage(this.getVignette(vw, vh), 0, 0);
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
      if (pixels !== this.chunkPixels) this.groundChunks.clear();
      this.chunkPixels = pixels;
      while (this.groundChunks.size > this.chunkLimit) {
        this.groundChunks.delete(this.groundChunks.keys().next().value);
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
      const { NORTH_SHORE_Y = -360, NE_OCEAN_X = 9520, NE_OCEAN_Y = 720, MOUNTAIN_X = -1760, LAKE } = this.W.WORLD;
      if (y0 + CHUNK > CANAL_Y) {
        const wg = g.createLinearGradient(0, CANAL_Y, 0, this.W.WORLD.h);
        wg.addColorStop(0, "#185263");
        wg.addColorStop(0.5, "#173350");
        wg.addColorStop(1, "#131c34");
        g.fillStyle = wg;
        g.fillRect(x0, Math.max(y0, CANAL_Y), CHUNK, CHUNK);
        for (let i=0;i<450;i++){
          const x=x0+Math.floor(hash(i*47+x0)*244)*2;
          const y=y0+Math.floor(hash(i*31+y0)*256)*2;
          if (y<CANAL_Y) continue;
          g.fillStyle = i%4 ? "#08224142" : "#70ddde36";
          g.fillRect(x,y,4+(i%10)*2,2);
          if (i%5===0) g.fillRect(x+8,y+4,8,2);
        }
      }
      // Organic winding North Shore coastline, rocky pebble bluff & sweeping Northeast Ocean!
      const { coastWaveY, organicIslandPoly, organicEllipsePoly, tracePoly } = this.W;
      if (y0 < NORTH_SHORE_Y + 260 || (x0 + CHUNK > NE_OCEAN_X - 90 && y0 < NE_OCEAN_Y + 90) || (x0 + CHUNK > 13640 && y0 < RIDGE_Y + 40)) {
        // Organic North Shore Bluff cedar promenade & scalloped pebble coves!
        if (x0 < NE_OCEAN_X + 40 && y0 < 140 && y0 + CHUNK > NORTH_SHORE_Y - 80) {
          g.save();
          g.beginPath();
          g.moveTo(x0 - 20, 140);
          for (let fx = x0 - 20; fx <= x0 + CHUNK + 20; fx += 32) {
            g.lineTo(fx, coastWaveY(fx, NORTH_SHORE_Y, 2.3, 46));
          }
          g.lineTo(x0 + CHUNK + 20, 140); g.closePath();
          g.fillStyle = "#918c7d"; g.fill();
          g.clip();
          g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || "#6b5044";
          g.fillRect(x0 - 20, NORTH_SHORE_Y + 122, CHUNK + 40, 96);
          g.strokeStyle = "#f2dfb8"; g.lineWidth = 2;
          g.beginPath(); g.moveTo(x0 - 20, NORTH_SHORE_Y + 122); g.lineTo(x0 + CHUNK + 20, NORTH_SHORE_Y + 122); g.stroke();
          g.restore();
          // Scalloped sea-foam hugging the organic curve!
          g.strokeStyle = "rgba(220,248,255,0.68)"; g.lineWidth = 8;
          g.beginPath();
          for (let fx = x0 - 20; fx <= x0 + CHUNK + 20; fx += 24) {
            const sy = coastWaveY(fx, NORTH_SHORE_Y, 2.3, 46) - 4;
            if (fx === x0 - 20) g.moveTo(fx, sy); else g.lineTo(fx, sy);
          }
          g.stroke();
        }
        // Deep North Shore Ocean curving smoothly into the pebble shore
        if (y0 < NORTH_SHORE_Y + 70) {
          g.save();
          g.beginPath();
          g.moveTo(x0 - 20, y0 - 20);
          g.lineTo(x0 + CHUNK + 20, y0 - 20);
          for (let fx = x0 + CHUNK + 20; fx >= x0 - 20; fx -= 32) {
            g.lineTo(fx, coastWaveY(fx, NORTH_SHORE_Y, 2.3, 46));
          }
          g.closePath();
          const ng = g.createLinearGradient(0, -1500, 0, NORTH_SHORE_Y + 40);
          ng.addColorStop(0, "#0c2038"); ng.addColorStop(0.7, "#133a57"); ng.addColorStop(1, "#1e6178");
          g.fillStyle = ng; g.fill();
          g.clip();
          for (let i = 0; i < 200; i++) {
            const wx = x0 + Math.floor(hash(i * 41 + x0) * 240) * 2;
            const wy = y0 + Math.floor(hash(i * 23 + y0) * 250) * 2;
            g.fillStyle = i % 3 === 0 ? "rgba(182,235,248,0.28)" : "rgba(10,24,44,0.35)";
            g.fillRect(wx, wy, 14 + (i % 8) * 3, 2.5);
          }
          g.restore();
        }
        // Sweeping curved Northeast Ocean cape!
        if (x0 + CHUNK > NE_OCEAN_X - 70 && y0 < NE_OCEAN_Y + 80) {
          g.save();
          g.beginPath();
          g.moveTo(NE_OCEAN_X - 60, y0 - 20);
          g.lineTo(x0 + CHUNK + 20, y0 - 20);
          g.lineTo(x0 + CHUNK + 20, NE_OCEAN_Y + 60);
          for (let fx = x0 + CHUNK + 20; fx >= NE_OCEAN_X - 60; fx -= 48) {
            g.lineTo(fx, coastWaveY(fx, NE_OCEAN_Y - 12, 4.7, 34));
          }
          g.closePath();
          const eg = g.createLinearGradient(NE_OCEAN_X, -1500, NE_OCEAN_X, NE_OCEAN_Y);
          eg.addColorStop(0, "#0c2038"); eg.addColorStop(0.6, "#143c59"); eg.addColorStop(1, "#1e647a");
          g.fillStyle = eg; g.fill();
          g.strokeStyle = "rgba(220,248,255,0.62)"; g.lineWidth = 8; g.stroke();
          g.clip();
          for (let i = 0; i < 160; i++) {
            const wx = NE_OCEAN_X - 40 + Math.floor(hash(i * 37 + x0) * (CHUNK + 120));
            const wy = y0 + Math.floor(hash(i * 53 + y0) * CHUNK);
            g.fillStyle = i % 3 === 0 ? "rgba(182,235,248,0.26)" : "rgba(10,24,44,0.34)";
            g.fillRect(wx, wy, 16, 2.5);
          }
          g.restore();
        }
        if (x0 + CHUNK > 13640 && y0 < RIDGE_Y + 20) {
          g.save();
          g.beginPath();
          g.moveTo(x0 + CHUNK + 20, y0 - 20); g.lineTo(x0 + CHUNK + 20, RIDGE_Y + 20);
          for (let fy = RIDGE_Y + 20; fy >= y0 - 20; fy -= 44) {
            g.lineTo(13720 + Math.sin(fy * 0.008) * 28, fy);
          }
          g.closePath();
          g.fillStyle = "#15425e"; g.fill();
          g.strokeStyle = "rgba(218,248,255,0.58)"; g.lineWidth = 7; g.stroke();
          g.restore();
        }
      }

      // Distinct per-region ground biomes baked ONCE per cached chunk (fixes "samey" city feel at 0ms/frame!)
      const bi = (bx, by, bw, bh, tint, pat, patAlpha, gridCol, mode) => {
        if (bx > x0 + CHUNK || bx + bw < x0 || by > y0 + CHUNK || by + bh < y0) return;
        const rx = Math.max(bx, x0), ry = Math.max(by, y0);
        const rw = Math.min(bx + bw, x0 + CHUNK) - rx, rh = Math.min(by + bh, y0 + CHUNK) - ry;
        if (rw <= 0 || rh <= 0) return;
        g.fillStyle = tint; g.fillRect(rx, ry, rw, rh);
        if (pat) {
          g.save(); g.globalAlpha = patAlpha; g.fillStyle = g.createPattern(pat, "repeat");
          g.fillRect(rx, ry, rw, rh); g.restore();
        }
        if (mode === "zen") {
          // Pale zen flagstones & scattered sakura petals
          for (let x = Math.max(bx + 24, Math.floor(x0 / 64) * 64); x < Math.min(bx + bw - 20, x0 + CHUNK); x += 64) {
            for (let y = Math.max(by + 24, Math.floor(y0 / 64) * 64); y < Math.min(by + bh - 20, y0 + CHUNK); y += 64) {
              if (hash(x * 7 + y * 13) > 0.52) { g.fillStyle = "rgba(220,210,192,0.16)"; g.fillRect(x, y, 22, 14); }
              if (hash(x * 19 + y * 3) > 0.65) { g.fillStyle = "rgba(247,168,196,0.45)"; g.fillRect(x + 28, y + 20, 4, 4); }
            }
          }
        } else if (mode === "astrolabe") {
          g.strokeStyle = gridCol; g.lineWidth = 1;
          for (let x = Math.floor(rx / 72) * 72; x <= rx + rw; x += 72) { g.beginPath(); g.moveTo(x, ry); g.lineTo(x, ry + rh); g.stroke(); }
          for (let y = Math.floor(ry / 72) * 72; y <= ry + rh; y += 72) { g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + rw, y); g.stroke(); }
        } else if (mode === "foundry") {
          // Warm dockyard ochre safety stripes & dark plate seams
          g.fillStyle = "rgba(240,164,109,0.09)";
          for (let y = Math.floor(ry / 96) * 96; y <= ry + rh; y += 96) g.fillRect(rx, y, rw, 5);
          g.strokeStyle = "rgba(20,10,12,0.28)"; g.lineWidth = 1.5;
          for (let x = Math.floor(rx / 128) * 128; x <= rx + rw; x += 128) { g.beginPath(); g.moveTo(x, ry); g.lineTo(x, ry + rh); g.stroke(); }
        } else if (mode === "synth") {
          // Cool electric-plum synth grid
          g.strokeStyle = "rgba(179,142,255,0.16)"; g.lineWidth = 1.2;
          for (let x = Math.floor(rx / 64) * 64; x <= rx + rw; x += 64) { g.beginPath(); g.moveTo(x, ry); g.lineTo(x, ry + rh); g.stroke(); }
          for (let y = Math.floor(ry / 64) * 64; y <= ry + rh; y += 64) { g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + rw, y); g.stroke(); }
        }
      };
      bi(-1760, NORTH_SHORE_Y + 120, 1760, RIDGE_Y - (NORTH_SHORE_Y + 120), "#24433d", this.patterns.park, 0.36, "", "zen"); // Mirror Lake valley
      bi(-1760, RIDGE_Y, 1760, CANAL_Y - RIDGE_Y, "#263a33", this.patterns.park, 0.44, "", "");   // Ironcrag Foothills timberland
      // Rich mountain-adjacent terrain across West Foothills & Mirror Lake west bank (stepped granite ledges, scree, boulders, alpine trails!)
      if (x0 < 20 && y0 < CANAL_Y + 40 && y0 + CHUNK > NORTH_SHORE_Y + 80) {
        // Stepped alpine elevation strata tapering eastward off Ironcrag Peaks
        for (const [bx, bw, col] of [
          [-1760, 290, "rgba(74,80,98,0.42)"],
          [-1470, 280, "rgba(58,76,72,0.34)"],
          [-1190, 320, "rgba(46,72,62,0.22)"],
        ]) {
          const rx = Math.max(bx, x0), rw = Math.min(bx + bw, x0 + CHUNK) - rx;
          if (rw <= 0) continue;
          const ry = Math.max(NORTH_SHORE_Y + 110, y0), rh = Math.min(CANAL_Y, y0 + CHUNK) - ry;
          if (rh > 0) { g.fillStyle = col; g.fillRect(rx, ry, rw, rh); }
          // Jagged stone ridge ledge lip on east edge of each terrace
          const edgeX = bx + bw;
          if (edgeX >= x0 - 16 && edgeX <= x0 + CHUNK + 16) {
            for (let ly = Math.floor(Math.max(NORTH_SHORE_Y + 120, y0) / 36) * 36; ly < Math.min(CANAL_Y, y0 + CHUNK + 36); ly += 36) {
              if (LAKE && ly > LAKE.y - 30 && ly < LAKE.y + LAKE.h + 30 && edgeX > LAKE.x - 30) continue;
              const off = Math.floor(hash(ly * 19 + edgeX) * 12);
              g.fillStyle = "rgba(110,118,136,0.46)"; g.fillRect(edgeX - 8 + off, ly, 10, 28);
              g.fillStyle = "rgba(18,22,30,0.42)"; g.fillRect(edgeX + 2 + off, ly + 4, 6, 26);
            }
          }
        }
        // Winding tan mountain hiking trail linking Lookout <-> Timberline <-> Pine Cabin <-> Ranger Post
        if (y0 + CHUNK > 2100 && y0 < 3800 && x0 < -300) {
          g.save();
          g.strokeStyle = "rgba(168,142,108,0.48)"; g.lineWidth = 22; g.lineCap = "round"; g.lineJoin = "round";
          g.beginPath(); g.moveTo(-1480, 2960); g.quadraticCurveTo(-1360, 2560, -1220, 2380);
          g.moveTo(-1480, 2960); g.quadraticCurveTo(-1180, 3020, -820, 2980);
          g.moveTo(-1480, 2960); g.quadraticCurveTo(-1420, 3320, -1320, 3580);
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
      bi(0, 0, 3200, RIDGE_Y, "#213831", this.patterns.park, 0.34, "", "zen");                  // Bamboo Overlook / Zen Highlands
      bi(3200, 0, 2600, RIDGE_Y, "#1e1d3b", this.patterns.brick, 0.25, "", "");                 // Clocktower Royal Indigo
      bi(5800, 0, 3540, RIDGE_Y, "#16253b", this.patterns.sidewalk, 0.24, "rgba(159,214,255,0.13)", "astrolabe"); // Starlight Observatory
      bi(0, RIDGE_Y, 2240, CANAL_Y - RIDGE_Y, "#3a2528", this.patterns.brick, 0.28, "", "foundry"); // West Saltglass Foundry
      bi(7360, RIDGE_Y, 1980, CANAL_Y - RIDGE_Y, "#251c42", this.patterns.sidewalk, 0.25, "", "synth"); // East Midtown Synth Grid

      // Paint the distinct outer & expansion district surfaces BEFORE roads so crossings stay crisp!
      for (const area of PLAZAS) {
        if (!["garden", "court", "market", "yard"].includes(area.style)) continue;
        if (area.x > x0 + CHUNK || area.x + area.w < x0 ||
            area.y > y0 + CHUNK || area.y + area.h < y0) continue;
        g.fillStyle = area.color;
        g.fillRect(area.x, area.y, area.w, area.h);
        g.fillStyle = g.createPattern(area.style === "garden" ? this.patterns.park : area.style === "market" ? this.patterns.brick : this.patterns.sidewalk, "repeat");
        g.globalAlpha = 0.36;
        g.fillRect(area.x, area.y, area.w, area.h);
        g.globalAlpha = 1;
        // Distinct surface geometry per district style!
        if (area.style === "court") {
          // Prism Ward: iridescent diagonal glass bands!
          g.save(); g.beginPath(); g.rect(area.x, area.y, area.w, area.h); g.clip();
          for (let d = -area.h; d < area.w + area.h; d += 180) {
            g.fillStyle = (Math.floor(d / 180) % 2 === 0) ? "rgba(165,171,255,0.13)" : "rgba(136,255,223,0.08)";
            g.beginPath(); g.moveTo(area.x + d, area.y); g.lineTo(area.x + d + 64, area.y);
            g.lineTo(area.x + d - 140, area.y + area.h); g.lineTo(area.x + d - 204, area.y + area.h); g.closePath(); g.fill();
          }
          g.restore();
        } else if (area.style === "market") {
          // Copper Night Market: warm golden diamond bazaar medallions!
          g.fillStyle = "rgba(255,194,132,0.16)";
          for (let y = Math.max(area.y + 80, Math.floor(y0 / 160) * 160); y < Math.min(area.y + area.h - 40, y0 + CHUNK + 40); y += 160) {
            for (let x = Math.max(area.x + 80, Math.floor(x0 / 160) * 160); x < Math.min(area.x + area.w - 40, x0 + CHUNK + 40); x += 160) {
              g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 24, y); g.lineTo(x, y + 24); g.lineTo(x - 24, y); g.closePath(); g.fill();
            }
          }
        } else if (area.style === "yard") {
          // East Breakwater: crisp maritime shipping bay striping!
          g.strokeStyle = "rgba(129,222,216,0.22)"; g.lineWidth = 2;
          for (let x = Math.max(area.x + 40, Math.floor(x0 / 140) * 140); x < Math.min(area.x + area.w - 20, x0 + CHUNK); x += 140) {
            g.beginPath(); g.moveTo(x, Math.max(area.y + 12, y0)); g.lineTo(x, Math.min(area.y + area.h - 12, y0 + CHUNK)); g.stroke();
          }
        } else if (area.style === "garden") {
          // Rookery Heights: warm cedar boardwalk decks & moss specks!
          for (let y = area.y + 105; y < area.y + area.h - 60; y += 260) {
            if (y < y0 - 54 || y > y0 + CHUNK + 54) continue;
            g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || "#5c4238";
            g.fillRect(area.x + 20, y, area.w - 40, 46);
            g.strokeStyle = "rgba(165,217,149,0.35)"; g.lineWidth = 2; g.strokeRect(area.x + 20, y, area.w - 40, 46);
          }
        }
        g.strokeStyle = area.border;
        g.lineWidth = 3;
        g.strokeRect(area.x + 7, area.y + 7, area.w - 14, area.h - 14);
      }

      // Organic Northwest `Mirror Lake` alpine water basin + rounded `Echo Pine Islet` + wooden arched bridge!
      if (LAKE && x0 + CHUNK > LAKE.x - 80 && x0 < LAKE.x + LAKE.w + 80 && y0 + CHUNK > LAKE.y - 80 && y0 < LAKE.y + LAKE.h + 80) {
        const lcx = LAKE.x + LAKE.w / 2, lcy = LAKE.y + LAKE.h / 2;
        const shorePoly = organicEllipsePoly(lcx, lcy, LAKE.w * 0.52, LAKE.h * 0.52, 2.1, 0.09, 56);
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
        tracePoly(g, organicEllipsePoly(icx, icy, isl.w * 0.52, isl.h * 0.52, 5.4, 0.08, 32));
        g.fillStyle = g.createPattern(this.patterns.park, "repeat") || "#2e5c4e"; g.fill();
        g.strokeStyle = "#8ee6a8"; g.lineWidth = 3; g.stroke();
        // Wooden arched footbridge spanning cleanly across Mirror Lake & Echo Pine Islet
        g.fillStyle = "rgba(10,14,24,0.4)"; g.fillRect(LAKE.x - 16, LAKE.bridgeY + 8, LAKE.w + 32, LAKE.bridgeH);
        g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || "#6b4735";
        g.fillRect(LAKE.x - 16, LAKE.bridgeY, LAKE.w + 32, LAKE.bridgeH);
        g.strokeStyle = "#f0d3a1"; g.lineWidth = 3;
        g.strokeRect(LAKE.x - 16, LAKE.bridgeY, LAKE.w + 32, LAKE.bridgeH);
      }

      // Dramatic Western `Ironcrag Peaks` Mountain Range Natural Border + Carved Gorge Waterfalls!
      if (x0 < MOUNTAIN_X + 120 && y0 < CANAL_Y + 80) {
        g.fillStyle = "#262b3b";
        g.fillRect(x0, y0, Math.min(MOUNTAIN_X + 24, x0 + CHUNK) - x0, Math.min(CANAL_Y, y0 + CHUNK) - y0);
        for (let py = Math.floor(Math.max(-1400, y0 - 240) / 210) * 210; py < Math.min(CANAL_Y + 60, y0 + CHUNK + 260); py += 210) {
          const px = MOUNTAIN_X - 240 - Math.floor(hash(py * 13 + 7) * 220);
          const w = 310 + Math.floor(hash(py * 31) * 140), h = 230 + Math.floor(hash(py * 17) * 90);
          g.fillStyle = "#3c4359"; g.beginPath(); g.moveTo(px - w, py + h); g.lineTo(px, py - h * 0.45); g.lineTo(px + w * 0.86, py + h); g.closePath(); g.fill();
          g.fillStyle = "#545d78"; g.beginPath(); g.moveTo(px - w, py + h); g.lineTo(px, py - h * 0.45); g.lineTo(px - 24, py + h); g.closePath(); g.fill();
          g.fillStyle = "#e6eef8"; g.beginPath(); g.moveTo(px - w * 0.34, py + h * 0.08); g.lineTo(px, py - h * 0.45); g.lineTo(px + w * 0.28, py + h * 0.06); g.lineTo(px + 20, py - 10); g.lineTo(px - 32, py + 24); g.closePath(); g.fill();
          g.fillStyle = "#b9cee6"; g.beginPath(); g.moveTo(px, py - h * 0.45); g.lineTo(px + w * 0.28, py + h * 0.06); g.lineTo(px + 12, py - 16); g.closePath(); g.fill();
        }
        // Winding rocky cliff edge along `MOUNTAIN_X`
        for (let cy = Math.floor(y0 / 44) * 44; cy < Math.min(CANAL_Y, y0 + CHUNK + 44); cy += 44) {
          const sway = Math.round(Math.sin(cy * 0.011) * 14 + Math.cos(cy * 0.027) * 9);
          g.fillStyle = "#586077"; g.beginPath(); g.ellipse(MOUNTAIN_X - 18 + sway, cy + 20, 26, 28, 0.2, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#7a849c"; g.beginPath(); g.ellipse(MOUNTAIN_X - 24 + sway, cy + 12, 12, 14, -0.1, 0, Math.PI * 2); g.fill();
        }
        // Authentic alpine waterfalls carved DOWN THROUGH a mountain gorge ravine!
        for (const wy of [845, 4210]) {
          if (wy + 130 > y0 && wy - 240 < y0 + CHUNK) {
            // Deep shaded granite canyon notch descending from high snowfields
            g.fillStyle = "#191c2a";
            g.beginPath();
            g.moveTo(MOUNTAIN_X - 380, wy - 210); g.lineTo(MOUNTAIN_X - 230, wy - 210);
            g.lineTo(MOUNTAIN_X - 35, wy - 10); g.lineTo(MOUNTAIN_X - 25, wy + 72);
            g.lineTo(MOUNTAIN_X - 185, wy + 68); g.lineTo(MOUNTAIN_X - 320, wy - 110);
            g.closePath(); g.fill();
            // Upper snowmelt stream curving down into the vertical gorge curtain
            g.strokeStyle = "#3ba9c4"; g.lineWidth = 42; g.lineCap = "round";
            g.beginPath(); g.moveTo(MOUNTAIN_X - 315, wy - 190);
            g.quadraticCurveTo(MOUNTAIN_X - 210, wy - 110, MOUNTAIN_X - 110, wy - 95);
            g.stroke();
            g.strokeStyle = "#7de1f2"; g.lineWidth = 22; g.stroke();
            // Steep vertical falling waterfall sheet between jagged canyon boulders!
            g.fillStyle = "#2b8fac"; g.fillRect(MOUNTAIN_X - 134, wy - 110, 68, 134);
            g.fillStyle = "#62d0e6"; g.fillRect(MOUNTAIN_X - 126, wy - 110, 52, 134);
            g.fillStyle = "rgba(232,252,255,0.75)";
            for (const fx of [-120, -104, -88]) g.fillRect(MOUNTAIN_X + fx, wy - 104, 8, 122);
            // Twin wet mossy cliffside boulders framing the drop
            for (const [bx, by, br] of [[-144, -92, 22], [-56, -86, 20], [-148, 28, 20], [-42, 46, 18]]) {
              g.fillStyle = "#485168"; g.beginPath(); g.ellipse(MOUNTAIN_X + bx, wy + by, br, br * 0.72, 0.2, 0, Math.PI * 2); g.fill();
              g.fillStyle = "#6d7894"; g.beginPath(); g.ellipse(MOUNTAIN_X + bx - 5, wy + by - 5, br * 0.5, br * 0.35, -0.2, 0, Math.PI * 2); g.fill();
            }
            // Curved rocky spillway creek exiting organically into Mirror Lake / West Harbor!
            g.strokeStyle = "#3ba9c4"; g.lineWidth = 44; g.lineCap = "round";
            g.beginPath(); g.moveTo(MOUNTAIN_X - 96, wy + 22);
            g.quadraticCurveTo(MOUNTAIN_X + 60, wy + 12, wy === 845 && LAKE ? LAKE.x + 80 : MOUNTAIN_X + 260, wy + 28);
            g.stroke();
            g.strokeStyle = "#8fe8f5"; g.lineWidth = 18; g.stroke();
            // Billowing plunge-pool mist & white concentric ripples!
            g.fillStyle = "rgba(236,252,255,0.52)";
            g.beginPath(); g.ellipse(MOUNTAIN_X - 88, wy + 24, 52, 28, 0, 0, Math.PI * 2); g.fill();
            if (wy === 845 && LAKE) {
              g.strokeStyle = "rgba(220,248,255,0.72)"; g.lineWidth = 2.5;
              g.beginPath(); g.ellipse(LAKE.x + 48, wy + 26, 36, 42, 0, -Math.PI * 0.45, Math.PI * 0.45); g.stroke();
              g.strokeStyle = "rgba(170,235,250,0.42)"; g.lineWidth = 2;
              g.beginPath(); g.ellipse(LAKE.x + 64, wy + 26, 62, 66, 0, -Math.PI * 0.45, Math.PI * 0.45); g.stroke();
            }
          }
        }
      }

      // Roads with asphalt texture, curbs, district-tinted dashes & rounded street names
      const asphaltPat = g.createPattern(this.patterns.asphalt, "repeat");
      for (const r of ROADS) {
        if (r.x + r.w < x0 - 16 || r.x > x0 + CHUNK + 16 || r.y + r.h < y0 - 16 || r.y > y0 + CHUNK + 16) continue;
        g.fillStyle = "#292241";
        g.fillRect(r.x - 10, r.y - 10, r.w + 20, r.h + 20);
        g.fillStyle = asphaltPat || "#171429";
        g.fillRect(r.x, r.y, r.w, r.h);
        g.strokeStyle = "rgba(249,240,219,0.16)"; g.lineWidth = 2;
        g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        const stripeCol = r.x < 2240 && r.orient === "v" ? "rgba(240,164,109,0.36)"
          : r.x >= 11500 && r.orient === "v" ? "rgba(129,222,216,0.34)"
          : r.x >= 9300 && r.orient === "v" ? "rgba(255,194,132,0.34)"
          : r.y < RIDGE_Y && r.orient === "h" ? "rgba(165,171,255,0.28)"
          : "rgba(249,232,175,0.22)";
        g.strokeStyle = stripeCol; g.lineWidth = 2;
        g.setLineDash([20, 22]);
        g.beginPath();
        if (r.orient === "h") { g.moveTo(r.x, r.y + r.h / 2); g.lineTo(r.x + r.w, r.y + r.h / 2); }
        else { g.moveTo(r.x + r.w / 2, r.y); g.lineTo(r.x + r.w / 2, r.y + r.h); }
        g.stroke();
        g.setLineDash([]);
        g.save();
        g.font = "700 10px 'Arial Rounded MT Bold', 'Hiragino Maru Gothic ProN', ui-rounded, sans-serif";
        g.fillStyle = "rgba(249,240,219,0.22)"; g.textAlign = "center";
        if (r.orient === "h") {
          for (let lx = 680; lx < r.w; lx += 960) {
            if (lx > x0 - 120 && lx < x0 + CHUNK + 120) g.fillText(r.name, lx, r.y + r.h - 14);
          }
        } else {
          for (let ly = 440; ly < r.h; ly += 840) {
            if (ly > y0 - 120 && ly < y0 + CHUNK + 120) {
              g.save(); g.translate(r.x + 18, ly); g.rotate(-Math.PI / 2); g.fillText(r.name, 0, 0); g.restore();
            }
          }
        }
        g.restore();
      }

      // Crosswalks
      g.fillStyle = "rgba(249,240,219,0.24)";
      for (const cw of CROSSWALKS) {
        if (cw.x + cw.w < x0 || cw.x > x0 + CHUNK || cw.y + cw.h < y0 || cw.y > y0 + CHUNK) continue;
        if (cw.orient === "h") { for (let x = cw.x + 6; x < cw.x + cw.w - 8; x += 14) g.fillRect(x, cw.y + 3, 7, cw.h - 6); }
        else { for (let y = cw.y + 6; y < cw.y + cw.h - 8; y += 14) g.fillRect(cw.x + 3, y, cw.w - 6, 7); }
      }

      // Plazas, terraces, park & boardwalk
      for (const p of PLAZAS) {
        if (["garden", "court", "market", "yard", "foundry", "zen", "beach", "lake", "foothills", "shore"].includes(p.style)) continue;
        if (p.x + p.w < x0 - 4 || p.x > x0 + CHUNK + 4 || p.y + p.h < y0 - 4 || p.y > y0 + CHUNK + 4) continue;
        if (p.style === "brick") g.fillStyle = g.createPattern(this.patterns.brick, "repeat") || p.color;
        else if (p.style === "park") g.fillStyle = g.createPattern(this.patterns.park, "repeat") || p.color;
        else if (p.style === "promenade") g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || p.color;
        else g.fillStyle = p.color;
        g.fillRect(p.x, p.y, p.w, p.h);
        if (p.style === "plaza" || p.style === "tile") {
          g.fillStyle = g.createPattern(this.patterns.sidewalk, "repeat");
          g.globalAlpha = 0.88; g.fillRect(p.x, p.y, p.w, p.h); g.globalAlpha = 1;
        }
        // Soft inner curb bevel + baked pixel grass tufts & wildflowers on parks!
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
        g.strokeStyle = "rgba(249,240,219,0.12)"; g.lineWidth = 1;
        g.strokeRect(p.x + 3.5, p.y + 3.5, p.w - 7, p.h - 7);
        g.strokeStyle = p.border; g.lineWidth = 2; g.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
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

      // Canal seawall, wooden pier & Lighthouse Island (bridges draw live over water & boats!)
      if (y0 + CHUNK > CANAL_Y - 24) {
        g.fillStyle = "#3f385c"; g.fillRect(x0, CANAL_Y - 12, CHUNK, 12);
        g.fillStyle = "rgba(121, 216, 240, 0.28)"; g.fillRect(x0, CANAL_Y, CHUNK, 3);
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
        for (const [idx, isl] of (ISLANDS || [ISLAND]).entries()) {
          if (isl.x + isl.w + 90 > x0 && isl.x - 90 < x0 + CHUNK && isl.y + isl.h + 90 > y0 && isl.y - 90 < y0 + CHUNK) {
            const seed = (idx + 1) * 1.7 + isl.x * 0.001;
            const haloPoly = organicIslandPoly(isl.x, isl.y, isl.w, isl.h, seed, isl.id === "driftwood" ? 48 : 30, 30);
            const foamPoly = organicIslandPoly(isl.x, isl.y, isl.w, isl.h, seed, 16, 26);
            const landPoly = organicIslandPoly(isl.x, isl.y, isl.w, isl.h, seed, 6, 22);
            if (isl.id === "driftwood") {
              // Sunny organic sandy lagoon island (no sharp rectangle!)
              tracePoly(g, haloPoly); g.fillStyle = "rgba(86, 206, 208, 0.4)"; g.fill();
              tracePoly(g, foamPoly); g.fillStyle = "#c2f2ee"; g.fill();
              tracePoly(g, landPoly); g.fillStyle = "#e0b878"; g.fill();
              g.save(); g.clip();
              for (let i = 0; i < 420; i++) {
                const sx = isl.x + 12 + Math.floor(hash(i * 19 + isl.x) * (isl.w - 24));
                const sy = isl.y + 12 + Math.floor(hash(i * 31 + isl.y) * (isl.h - 24));
                g.fillStyle = i % 9 === 0 ? "#fff4dc" : i % 5 === 0 ? "#f2cfa0" : "#c79a5e";
                g.fillRect(sx, sy, i % 5 === 0 ? 10 : 4, 2);
              }
              g.fillStyle = "#a87954";
              g.fillRect(isl.x + 70, isl.y + isl.h / 2 - 26, isl.w - 140, 52);
              g.fillRect(isl.x + isl.w / 2 - 28, isl.y + 50, 56, isl.h - 100);
              g.strokeStyle = "#f7e6c4"; g.lineWidth = 2;
              g.strokeRect(isl.x + 70, isl.y + isl.h / 2 - 26, isl.w - 140, 52);
              g.fillStyle = "rgba(255,133,188,0.2)";
              g.beginPath(); g.arc(1210, 6810, 92, 0, Math.PI * 2); g.fill();
              g.strokeStyle = "#ff85bc"; g.lineWidth = 3; g.stroke();
              g.restore();
              tracePoly(g, landPoly); g.strokeStyle = "#f7e6c4"; g.lineWidth = 4; g.stroke();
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

      g.restore();

      // Enforce LRU cache cap for bounded memory
      if (this.groundChunks.size >= this.chunkLimit) {
        const oldestKey = this.groundChunks.keys().next().value;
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
      const limit = 24 * 1024 * 1024;
      while (this.buildingSprites.size && this.buildingBytes + sprite.bytes > limit) {
        const [key, old] = this.buildingSprites.entries().next().value;
        this.buildingBytes -= old.bytes;
        this.buildingSprites.delete(key);
      }
      this.buildingBytes += sprite.bytes;
      this.buildingSprites.set(b, sprite);
      return sprite;
    }
  }

  window.PirateGraphics = PirateGraphics;
  window.PIRATE_CHUNK = CHUNK;
  window.PIRATE_POST_PROFILES = POST_PROFILES;
})();
