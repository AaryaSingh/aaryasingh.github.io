/* Pirate Radio City — HD-2D / Octopath-inspired graphics cache engine.
 * - LRU-capped 512×512 lazy ground chunks (keeps RAM bounded on 5600×4000 world)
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
      desatWash: "rgba(38, 28, 46, 0.13)",
      bloomAlpha: 1.24,
      bloomScale: 1.18,
      thresholdBloom: 0.26,
      tiltBlur: 0.85,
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
        sidewalk: this._makeSlabTile("#241f3a", "#312a4f", "#151226", 64),
        brick: this._makeBrickTile("#271b34", "#352445", "#150f1e", 64),
        park: this._makeNoiseTile("#18322e", "#255040", "#10211f", 128, 950, 37),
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

    _makeSlabTile(base, hi, seam, size) {
      const c = makeCanvas(size, size);
      const g = c.getContext("2d");
      g.fillStyle = base; g.fillRect(0, 0, size, size);
      g.strokeStyle = seam; g.lineWidth = 1;
      for (let y = 0; y < size; y += 32) {
        for (let x = 0; x < size; x += 32) {
          g.strokeRect(x + 0.5, y + 0.5, 31, 31);
          g.fillStyle = hi; g.globalAlpha = 0.08 + hash(x * 13 + y * 29) * 0.08;
          g.fillRect(x + 2, y + 2, 28, 2);
        }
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

      const scale = this.eco ? 0.5 : 1;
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
      g.fillStyle = "rgba(13, 10, 26, 0.48)";
      g.fillRect(x0, y0, CHUNK, CHUNK);

      const { RIDGE_Y, RIDGE_H, STAIRS, CANAL_Y, BRIDGES, PIER, WEST_PIER, ISLAND, ISLANDS, ROADS, CROSSWALKS,
        PLAZAS, PARK_COURT, FOUNTAIN, AMPHITHEATER, OBSERVATORY_SCOPE, TOWER, STEM_DISTRICTS,
        TRAIN_TRACKS, RAILYARD } = this.W;

      // Canal water base
      if (y0 + CHUNK > CANAL_Y) {
        const wg = g.createLinearGradient(0, CANAL_Y, 0, this.W.WORLD.h);
        wg.addColorStop(0, "#0a1c33");
        wg.addColorStop(0.5, "#0b162e");
        wg.addColorStop(1, "#070e1d");
        g.fillStyle = wg;
        g.fillRect(x0, Math.max(y0, CANAL_Y), CHUNK, CHUNK);
      }

      // Roads with asphalt texture, curbs & painted street names
      const asphaltPat = g.createPattern(this.patterns.asphalt, "repeat");
      for (const r of ROADS) {
        if (r.x + r.w < x0 - 16 || r.x > x0 + CHUNK + 16 || r.y + r.h < y0 - 16 || r.y > y0 + CHUNK + 16) continue;
        g.fillStyle = "#292241";
        g.fillRect(r.x - 10, r.y - 10, r.w + 20, r.h + 20);
        g.fillStyle = asphaltPat || "#171429";
        g.fillRect(r.x, r.y, r.w, r.h);
        g.strokeStyle = "rgba(249,240,219,0.16)"; g.lineWidth = 2;
        g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        g.strokeStyle = "rgba(249,232,175,0.2)"; g.lineWidth = 2;
        g.setLineDash([20, 22]);
        g.beginPath();
        if (r.orient === "h") { g.moveTo(r.x, r.y + r.h / 2); g.lineTo(r.x + r.w, r.y + r.h / 2); }
        else { g.moveTo(r.x + r.w / 2, r.y); g.lineTo(r.x + r.w / 2, r.y + r.h); }
        g.stroke();
        g.setLineDash([]);
        g.save();
        g.font = "700 10px ui-monospace, SFMono-Regular, monospace";
        g.fillStyle = "rgba(249,240,219,0.18)"; g.textAlign = "center";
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
        if (p.x + p.w < x0 - 4 || p.x > x0 + CHUNK + 4 || p.y + p.h < y0 - 4 || p.y > y0 + CHUNK + 4) continue;
        if (p.style === "brick") g.fillStyle = g.createPattern(this.patterns.brick, "repeat") || p.color;
        else if (p.style === "park") g.fillStyle = g.createPattern(this.patterns.park, "repeat") || p.color;
        else if (p.style === "promenade") g.fillStyle = g.createPattern(this.patterns.wood, "repeat") || p.color;
        else g.fillStyle = p.color;
        g.fillRect(p.x, p.y, p.w, p.h);
        if (p.style === "plaza" || p.style === "tile") {
          g.fillStyle = g.createPattern(this.patterns.sidewalk, "repeat");
          g.globalAlpha = 0.44; g.fillRect(p.x, p.y, p.w, p.h); g.globalAlpha = 1;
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

      // Echo Park curved walkway, basketball half-court & fountain basin
      if (PARK_COURT.x + 360 > x0 && PARK_COURT.x - 60 < x0 + CHUNK && PARK_COURT.y + 220 > y0 && PARK_COURT.y - 260 < y0 + CHUNK) {
        g.strokeStyle = "rgba(188,175,148,0.24)"; g.lineWidth = 24;
        g.beginPath(); g.moveTo(PARK_COURT.x - 25, PARK_COURT.y - 135);
        g.quadraticCurveTo(PARK_COURT.x + 165, PARK_COURT.y - 205, PARK_COURT.x + 345, PARK_COURT.y - 15); g.stroke();
        g.fillStyle = "#1d2638"; g.fillRect(PARK_COURT.x, PARK_COURT.y, PARK_COURT.w, PARK_COURT.h);
        g.strokeStyle = "#8ee6a8"; g.lineWidth = 1.6;
        g.strokeRect(PARK_COURT.x + 4, PARK_COURT.y + 4, PARK_COURT.w - 8, PARK_COURT.h - 8);
        g.beginPath(); g.arc(PARK_COURT.x + PARK_COURT.w / 2, PARK_COURT.y + 22, 48, 0, Math.PI); g.stroke();
        g.strokeRect(PARK_COURT.x + 40, PARK_COURT.y + 4, PARK_COURT.w - 80, 46);
        g.strokeStyle = "#f5b17c"; g.beginPath(); g.arc(PARK_COURT.x + PARK_COURT.w / 2, PARK_COURT.y + 16, 6, 0, Math.PI * 2); g.stroke();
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

      // Center plaza cardinal dial markings
      if (x0 < TOWER.x + 280 && x0 + CHUNK > TOWER.x - 280 && y0 < TOWER.y + 240 && y0 + CHUNK > TOWER.y - 240) {
        g.font = "700 11px ui-monospace, SFMono-Regular, monospace"; g.textAlign = "center"; g.fillStyle = "rgba(249,240,219,0.28)";
        g.fillText("N · RIDGE & LEAD", TOWER.x, TOWER.y - 204);
        g.fillText("S · CANAL & LIGHTHOUSE", TOWER.x, TOWER.y + 184);
        g.fillText("W · METRO", TOWER.x - 220, TOWER.y + 4);
        g.fillText("E · PARK", TOWER.x + 220, TOWER.y + 4);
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
        for (const isl of (ISLANDS || [ISLAND])) {
          if (isl.x + isl.w > x0 - 16 && isl.x < x0 + CHUNK + 16 && isl.y + isl.h > y0 - 16 && isl.y < y0 + CHUNK + 26) {
            g.fillStyle = "#3a3548";
            g.fillRect(isl.x - 8, isl.y - 8, isl.w + 16, isl.h + 26);
            g.fillStyle = g.createPattern(this.patterns.park, "repeat") || "#1c2e32";
            g.fillRect(isl.x, isl.y, isl.w, isl.h);
            g.strokeStyle = "#8c7a6b"; g.lineWidth = 3; g.strokeRect(isl.x, isl.y, isl.w, isl.h);
          }
        }
      }

      for (const d of STEM_DISTRICTS) {
        if (d.booth.x + 120 < x0 || d.booth.x - 120 > x0 + CHUNK || d.booth.y + 120 < y0 || d.booth.y - 120 > y0 + CHUNK) continue;
        g.strokeStyle = this.rgba(d.color, 0.14); g.lineWidth = 1;
        g.beginPath(); g.arc(d.booth.x, d.booth.y, d.booth.r + 38, 0, Math.PI * 2); g.stroke();
      }

      g.restore();

      // Enforce LRU cache cap for bounded memory across the huge 5600×4000 world
      if (this.groundChunks.size >= MAX_CHUNKS) {
        const oldestKey = this.groundChunks.keys().next().value;
        this.groundChunks.delete(oldestKey);
      }
      this.groundChunks.set(key, c);
      return c;
    }

    // Tall Pokémon / Octopath HD-2D multi-story oblique building sprite baker
    getBuildingSprite(b) {
      let sp = this.buildingSprites.get(b);
      if (sp) return sp;

      const pad = 34; // extra side room for projecting neon blade signs
      const shX = 20, shY = 22;
      const cw = b.w + pad * 2 + shX;
      const ch = b.h + b.hgt + pad * 2 + shY;
      const c = makeCanvas(cw, ch);
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;

      const rx = pad, ry = pad, fy = pad + b.h, baseBottom = fy + b.hgt;

      // Cast drop shadow onto ground footprint
      g.fillStyle = "rgba(4, 3, 14, 0.54)";
      g.fillRect(rx + shX, ry + b.hgt + shY, b.w, b.h);

      // Tall vertical 2.5D south facade wall
      const wallGrad = g.createLinearGradient(0, fy, 0, baseBottom);
      wallGrad.addColorStop(0, b.wall || "#1a1430");
      wallGrad.addColorStop(0.7, b.wall || "#1a1430");
      wallGrad.addColorStop(1, "#0d0a1a");
      g.fillStyle = wallGrad;
      g.fillRect(rx, fy, b.w, b.hgt);

      // Subtle vertical masonry/panel seams
      g.fillStyle = "rgba(255,255,255,0.035)";
      for (let x = rx + 24; x < rx + b.w - 8; x += 28) g.fillRect(x, fy + 2, 1, b.hgt - 4);
      // Horizontal floor band moldings
      for (let y = fy + 13; y < baseBottom - 10; y += 14) {
        g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(rx + 2, y, b.w - 4, 1.5);
        g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(rx + 2, y + 1.5, b.w - 4, 1.5);
      }

      if (b.kind === "container") {
        // Corrugated steel freight container ribs
        for (let x = rx + 8; x < rx + b.w - 6; x += 10) {
          g.fillStyle = "rgba(0,0,0,0.24)"; g.fillRect(x, fy + 3, 3, b.hgt - 6);
        }
      } else {
        // Multi-story Octopath-warm lit windows (3–4 floors!)
        const cols = Math.max(2, Math.floor((b.w - 22) / 20));
        const gapX = (b.w - 22) / cols;
        const rows = Math.max(1, Math.floor((b.hgt - 16) / 14));
        for (let r = 0; r < rows; r++) {
          const wy = fy + 6 + r * 14;
          for (let col = 0; col < cols; col++) {
            const wx = rx + 11 + col * gapX;
            const rnd = hash(b.x * 7 + b.y * 13 + r * 43 + col * 19);
            if (rnd > 0.34) {
              const winCol = rnd > 0.87 ? b.accent : rnd > 0.56 ? "#ffdf9e" : "#ffe8c7";
              // Soft window spill glow on wall
              g.fillStyle = winCol; g.globalAlpha = 0.16; g.fillRect(wx - 2, wy - 2, 14, 12);
              // Lit pane
              g.globalAlpha = 0.65 + rnd * 0.32; g.fillRect(wx, wy, 10, 8);
              // Crisp dark window cross mullions
              g.fillStyle = "#161126"; g.globalAlpha = 0.65;
              g.fillRect(wx + 4.5, wy, 1, 8); g.fillRect(wx, wy + 4, 10, 1);
              g.globalAlpha = 1;
            } else {
              g.fillStyle = "#0b0816"; g.fillRect(wx, wy, 10, 8);
            }
            // Window sill
            g.fillStyle = "rgba(249,240,219,0.2)"; g.fillRect(wx - 1, wy + 8, 12, 1.5);
          }
        }

        // Fire-escape ladder & balcony landings on taller apartments/towers
        if (b.hgt >= 56 && b.w >= 170 && hash(b.x + b.y) > 0.35) {
          const fx = rx + b.w - 38;
          g.strokeStyle = "rgba(180,175,205,0.45)"; g.lineWidth = 1.4;
          for (let r = 0; r < rows; r++) {
            const by = fy + 15 + r * 14;
            g.fillStyle = "#130f22"; g.fillRect(fx, by, 26, 3);
            g.strokeRect(fx, by - 4, 26, 7);
          }
          g.beginPath(); g.moveTo(fx + 22, fy + 8); g.lineTo(fx + 22, baseBottom - 4); g.stroke();
        }

        // Ground-floor glowing storefront shopfront, striped 3D sloped awning & wet sidewalk spill!
        const hasShop = ["laundromat", "diner", "bodega", "ramen", "subway", "vinyl", "arcade"].includes(b.kind);
        if (hasShop) {
          // Baked sidewalk light-spill bounce pool directly below storefront (zero runtime cost!)
          const spill = g.createLinearGradient(0, baseBottom, 0, baseBottom + 36);
          spill.addColorStop(0, this.rgba(b.accent, 0.34));
          spill.addColorStop(0.45, this.rgba("#ffe4b8", 0.14));
          spill.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = spill;
          g.fillRect(rx + 6, baseBottom, b.w - 12, 36);

          g.fillStyle = "#130e24"; g.fillRect(rx + 8, baseBottom - 16, b.w - 16, 15);
          // Warm interior shop glass
          g.fillStyle = this.rgba(b.accent, 0.38); g.fillRect(rx + 12, baseBottom - 12, b.w - 24, 10);
          g.fillStyle = "#ffebc7"; g.globalAlpha = 0.55;
          for (let gx = rx + 18; gx < rx + b.w - 24; gx += 26) g.fillRect(gx, baseBottom - 11, 14, 8);
          g.globalAlpha = 1;
          // Recessed double door in center
          g.fillStyle = "#0e0a1a"; g.fillRect(rx + b.w / 2 - 9, baseBottom - 12, 18, 12);
          // Striped sloped awning overhang
          const awY = baseBottom - 19;
          for (let sx = rx + 6; sx < rx + b.w - 10; sx += 12) {
            g.fillStyle = ((sx / 12) | 0) % 2 === 0 ? b.accent : "#f9f0db";
            g.globalAlpha = 0.78;
            g.fillRect(sx, awY, 10, 6);
          }
          g.globalAlpha = 1;
        }
        // Subtle warm bounce glow even below apartment/tower entryways
        if (!hasShop && b.kind !== "container") {
          const entry = g.createLinearGradient(0, baseBottom, 0, baseBottom + 18);
          entry.addColorStop(0, this.rgba("#ffdcb8", 0.11));
          entry.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = entry;
          g.fillRect(rx + b.w * 0.28, baseBottom, b.w * 0.44, 18);
        }
      }

      // Roof slab
      const roofGrad = g.createLinearGradient(rx, ry, rx, fy);
      roofGrad.addColorStop(0, this.rgba("#4c4270", 0.34));
      roofGrad.addColorStop(1, "rgba(0,0,0,0.14)");
      g.fillStyle = b.roof; g.fillRect(rx, ry, b.w, b.h);
      g.fillStyle = roofGrad; g.fillRect(rx, ry, b.w, b.h);

      // Gravel speckles
      for (let i = 0; i < Math.min(200, Math.floor((b.w * b.h) / 140)); i++) {
        g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.18)";
        g.fillRect(rx + 4 + hash(b.x + i * 7) * (b.w - 8), ry + 4 + hash(b.y + i * 11) * (b.h - 8), 2, 2);
      }

      // Parapet bevel & cornice neon edge
      g.strokeStyle = "#0b0816"; g.lineWidth = 2; g.strokeRect(rx, ry, b.w, b.h);
      g.strokeStyle = "rgba(249,240,219,0.2)"; g.lineWidth = 1.4; g.strokeRect(rx + 2, ry + 2, b.w - 4, b.h - 4);
      g.strokeStyle = this.rgba(b.accent, 0.36); g.lineWidth = 1.2; g.strokeRect(rx + 8, ry + 8, b.w - 16, b.h - 16);
      g.fillStyle = this.rgba(b.accent, 0.65); g.fillRect(rx + 4, fy - 3, b.w - 8, 3);
      // Tiny baked rooftop AC units & antenna mast on larger roofs
      if (b.kind !== "container" && b.w >= 140 && b.h >= 95) {
        g.fillStyle = "#2b2540"; g.fillRect(rx + b.w - 32, ry + 14, 16, 12);
        g.fillStyle = "#161124"; g.fillRect(rx + b.w - 28, ry + 17, 8, 6);
        if (hash(b.x * 13 + b.y) > 0.55) {
          g.fillStyle = "#5c5378"; g.fillRect(rx + 14, ry + 12, 2, 14);
          g.fillStyle = b.accent; g.fillRect(rx + 13, ry + 10, 4, 3);
        }
      }

      // Architectural roof details
      if (b.kind === "tower") {
        g.fillStyle = "#18142b"; g.fillRect(rx + 18, ry + 18, 46, 38);
        g.strokeStyle = "rgba(249,240,219,0.22)"; g.strokeRect(rx + 18, ry + 18, 46, 38);
        if (b.w >= 170 && b.h >= 120) {
          const wtx = rx + b.w - 46, wty = ry + 44;
          g.fillStyle = "rgba(0,0,0,0.38)"; g.beginPath(); g.arc(wtx + 5, wty + 6, 20, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#593c36"; g.beginPath(); g.arc(wtx, wty, 19, 0, Math.PI * 2); g.fill();
          g.strokeStyle = "#9c786a"; g.lineWidth = 1.6; g.stroke();
          g.fillStyle = "#2c1e20"; g.beginPath(); g.arc(wtx, wty, 6, 0, Math.PI * 2); g.fill();
        }
        if (b.w >= 210) {
          g.fillStyle = "#16253f";
          for (let sx = rx + 82; sx < rx + b.w - 86; sx += 30) {
            g.fillRect(sx, ry + b.h - 46, 24, 28);
            g.strokeStyle = "rgba(145,233,237,0.32)"; g.strokeRect(sx, ry + b.h - 46, 24, 28);
          }
        }
      } else if (b.kind === "arcade") {
        g.fillStyle = "rgba(145,233,237,0.12)"; g.fillRect(rx + 18, ry + 18, b.w - 36, b.h - 36);
        g.strokeStyle = "rgba(145,233,237,0.44)"; g.lineWidth = 1;
        for (let x = rx + 18; x <= rx + b.w - 18; x += 28) { g.beginPath(); g.moveTo(x, ry + 18); g.lineTo(x, ry + b.h - 18); g.stroke(); }
        for (let y = ry + 18; y <= ry + b.h - 18; y += 28) { g.beginPath(); g.moveTo(rx + 18, y); g.lineTo(rx + b.w - 18, y); g.stroke(); }
      } else if (b.kind === "laundromat") {
        for (let i = 0; i < 4; i++) {
          const wx = rx + 36 + i * 54, wy = ry + b.h / 2;
          g.beginPath(); g.arc(wx, wy, 17, 0, Math.PI * 2); g.fillStyle = "#161026"; g.fill();
          g.strokeStyle = "#ff85bc"; g.lineWidth = 2; g.stroke();
        }
      } else if (b.kind === "diner") {
        for (let cx = rx + 12; cx < rx + b.w - 18; cx += 12) {
          g.fillStyle = ((cx / 12) | 0) % 2 ? "#f9f0db" : "#2b1922";
          g.fillRect(cx, ry + 12, 11, 8); g.fillRect(cx, fy - 20, 11, 8);
        }
      } else if (b.kind === "vinyl") {
        g.fillStyle = "#110d20"; g.beginPath(); g.arc(rx + b.w / 2, ry + b.h / 2, 42, 0, Math.PI * 2); g.fill();
      } else if (b.kind === "subway") {
        for (let y = ry + 14; y < fy - 14; y += 8) {
          g.fillStyle = "rgba(212,238,145,0.18)"; g.fillRect(rx + 14, y, b.w - 28, 3);
        }
      } else if (b.kind !== "container") {
        g.fillStyle = "#18142b"; g.fillRect(rx + 18, ry + 18, 28, 22);
        g.strokeStyle = "rgba(249,240,219,0.2)"; g.strokeRect(rx + 18, ry + 18, 28, 22);
        if (b.w > 180) {
          g.fillStyle = "#141c2f"; g.fillRect(rx + b.w - 58, ry + 22, 34, 24);
          g.strokeStyle = this.rgba(b.accent, 0.25); g.strokeRect(rx + b.w - 58, ry + 22, 34, 24);
        }
      }

      // Rooftop neon word sign plate + side projecting neon blade sign!
      if (b.sign) {
        const sw = Math.min(b.w - 28, b.sign.length * 10 + 18);
        const sx = rx + (b.w - sw) / 2, sy = fy - 15;
        g.fillStyle = "#140f24"; g.fillRect(sx, sy, sw, 18);
        g.strokeStyle = b.accent; g.lineWidth = 1.6; g.strokeRect(sx, sy, sw, 18);
        g.fillStyle = b.accent; g.font = "700 10px ui-monospace, SFMono-Regular, monospace";
        g.textAlign = "center"; g.fillText(b.sign, sx + sw / 2, sy + 12.5);

        // Projecting side blade sign (classic Octopath/Tokyo-night alley silhouette!)
        const bx = rx + b.w + 2, by = fy + 6;
        g.fillStyle = "#151026"; g.fillRect(bx, by, 12, Math.min(34, b.hgt - 12));
        g.strokeStyle = b.accent; g.lineWidth = 1.4; g.strokeRect(bx, by, 12, Math.min(34, b.hgt - 12));
        g.fillStyle = b.accent; g.fillRect(bx + 4, by + 5, 4, Math.min(24, b.hgt - 22));
      }

      // Crisp Octopath ink border around facade
      g.strokeStyle = "#0b0816"; g.lineWidth = 1.8; g.strokeRect(rx, fy, b.w, b.hgt);

      sp = {
        canvas: c,
        drawX: b.x - pad,
        drawY: b.y - pad - b.hgt,
      };
      this.buildingSprites.set(b, sp);
      return sp;
    }
  }

  window.PirateGraphics = PirateGraphics;
  window.PIRATE_CHUNK = CHUNK;
  window.PIRATE_POST_PROFILES = POST_PROFILES;
})();
