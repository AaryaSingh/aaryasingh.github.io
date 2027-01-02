/* Original pixel artwork. A sprite pixel spans two world units. Static details
   are built on first use. The renderer uses nearest-neighbor scaling. */
"use strict";
(() => {
  const ink = "#160f26", cream = "#fff2b5", gold = "#efac62";
  function painter(w, h, seed = 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w); canvas.height = Math.ceil(h);
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    function rnd(n) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return Math.floor(seed / 4294967296 * n);
    }
    function rect(x, y, width, height, c) {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    }
    function line(x, y, a, b, color, width = 1) {
      const steps = Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y))) || 1;
      for (let i = 0; i <= steps; i++) rect(x + (a-x)*i/steps, y + (b-y)*i/steps, width, width, color);
    }
    function oval(x, y, rx, ry, color) {
      for (let j = -ry; j <= ry; j++) {
        const r = Math.round(rx * Math.sqrt(1 - j*j/(ry*ry)));
        rect(x-r, y+j, 2*r+1, 1, color);
      }
    }
    function light(x, y, r, color) {
      const grad = g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,color); grad.addColorStop(1,color.slice(0,7)+"00");
      rect(x-r,y-r,2*r,2*r,grad);
    }
    return { canvas, g, rnd, rect, line, oval, light };
  }

  function tree(kind, variant) {
    const { canvas, rect, line, oval, rnd } = painter(64, 72, 312 + variant);
    const palette = {
      sakura: ["#422546","#833956","#be5474","#ec7a8c","#ffabb0","#ffdbbc"],
      gold: ["#452039","#793334","#bf5b33","#ef903d","#ffc969","#fff4ab"],
      pine: ["#121a34","#1a344b","#215463","#32827f","#68ae98","#b0ddad"],
      teal: ["#151932","#193446","#215853","#318364","#73af75","#c7d98b"]
    }[kind] || ["#1e1835","#283848","#30605a","#488363","#78ac70","#cbcc77"];
    oval(34,65,27,5,"#100d2170");
    for (let x=17;x<49;x+=6) line(31,50,x,64+rnd(3),"#2b1a2c",3);
    rect(27,32,10,33,ink); rect(28,35,7,29,"#563040");
    rect(29,42,2,21,"#a45849"); rect(32,49,1,13,"#773e39");
    for (let i=0;i<7;i++) line(31,56,9+rnd(44),28+rnd(18),"#3b2435",3);
    function leaves(x,y,r) {
      oval(x,y,r,Math.floor(r*.8),palette[0]);
      for(let i=0;i<23;i++){
        const a=i*2.4;
        oval(x+Math.cos(a)*(r-2),y+Math.sin(a)*r*.66,2+rnd(3),2+rnd(2),palette[1]);
      }
      for(let j=0;j<4;j++) {
        const radius = r-j*2;
        if (radius<1) break;
        for(let i=0;i<32;i++) {
          const a=i*2.4, d=Math.sqrt(rnd(100)/100)*radius;
          oval(x-j+Math.cos(a)*d,y-j*1.6+Math.sin(a)*d*.76,1+rnd(3),1+rnd(2),palette[j+1]);
        }
      }
      for(let i=0;i<42;i++) {
        const dx=rnd(2*r)-r, dy=rnd(r+3)-r;
        if (dx*dx+dy*dy<=r*r) rect(x+dx,y+dy,1+rnd(3),1,palette[dx+dy < -r*.6 ? 5 : 3]);
      }
    }
    if (kind === "palm") {
      // Breezy curved coastal palm with ringed bark, coconuts & layered drooping fronds!
      const lean = (variant % 2 === 0 ? 1 : -1) * (4 + rnd(5));
      const topX = 32 + lean, topY = 20 + rnd(4);
      for (let t = 0; t <= 26; t++) {
        const u = t / 26;
        const bx = 32 + lean * (u * u * 1.15 - u * 0.15);
        const by = 63 - u * (63 - topY);
        const tw = Math.max(3, Math.round(6 - u * 2.5));
        rect(bx - tw / 2, by, tw, 2, ink);
        rect(bx - tw / 2 + 1, by, Math.max(1, tw - 2), 2, t % 3 === 0 ? "#8e5f48" : "#674139");
        if (t % 3 === 1 && tw > 3) rect(bx - tw / 2 + 1, by, 1, 2, "#c28e67");
      }
      // 7 arched palm fronds radiating from crown (back layer dark, front layer bright sunlit teal-green)
      const fronds = [
        [-2.75, 22, "#193c42", "#2b6e66"], [-0.38, 22, "#193c42", "#2b6e66"],
        [-2.15, 24, "#1e4b4d", "#3d8c78"], [-0.95, 24, "#1e4b4d", "#3d8c78"],
        [2.85, 21, "#225750", "#55a87e"], [0.28, 21, "#225750", "#55a87e"],
        [-1.55, 19, "#2d6f5c", "#97cf8a"],
      ];
      for (const [ang, len, shadeCol, litCol] of fronds) {
        const dx = Math.cos(ang), dy = Math.sin(ang);
        for (let s = 0; s <= len; s++) {
          const u = s / len;
          const fx = topX + dx * s;
          const fy = topY + dy * s + u * u * (len * 0.56);
          const leafW = Math.max(1, Math.round((1 - Math.abs(u - 0.35) * 1.3) * 4.5));
          rect(fx, fy + 1, 2, leafW, shadeCol);
          rect(fx, fy, 2, Math.max(1, Math.ceil(leafW * 0.55)), u < 0.72 ? litCol : "#b8df9a");
        }
      }
      for (const [cx, cy] of [[-2, 2], [2, 2], [0, 4]]) {
        oval(topX + cx, topY + cy, 2, 2, "#4b2c25");
        rect(topX + cx - 1, topY + cy - 1, 1, 1, "#8d5846");
      }
    } else if (kind === "pine") {
      for(let i=0;i<4;i++) {
        const top=35-i*11, width=24-i*5;
        for(let j=0;j<width*2;j++){
          const dx=j-width, y=top+Math.abs(dx)*.64;
          rect(32+dx,y,1,9+rnd(5),palette[0]);
          rect(32+dx,y-3,1,9+rnd(4),palette[dx<0?2:1]);
          rect(32+dx,y-5,1,4+rnd(4),palette[dx<0?4:3]);
        }
      }
    } else {
      for (const [x,y,r] of [[31,42,12],[15,39,10],[48,38,11],[37,33,12],[20,25,12],[46,24,9],[33,16,11]]) {
        leaves(x+rnd(4)-2,y+rnd(4)-2,r);
      }
    }
    return canvas;
  }

  // Separate coat, scarf and headphone colors keep the crew readable at night.
  function person(o, phase, back) {
    const { canvas, rect, oval, line } = painter(24, 31);
    const skin = o.skin || "#ffd3a6", shade = o.skinShade || "#c37766", blush = o.blush || "#f4917e", hair = o.hair;
    const accent = o.accent, coat = o.coat;
    for (const s of [-1,1]) {
      const x = s<0?7:13, y=25+phase*s;
      rect(x,y,4,5,ink); rect(x+1,y+1,2,2,"#4d4463");
      rect(x,y+3,4,1,"#ac6358");
      rect(x-1,y+4,6,1,ink);
      const arm=s<0?4:17;
      rect(arm,20-phase*s,3,6,ink); rect(arm+1,21-phase*s,1,3,coat);
      rect(arm+1,24-phase*s,1,1,skin);
    }
    rect(6,17,12,10,ink); rect(7,18,10,8,coat);
    rect(7,19,2,7,"#ffffff35"); rect(14,20,3,6,"#38194566");
    rect(11,20,1,6,ink); rect(8,24,2,1,accent);
    rect(6,17,12,3,accent); rect(8,18,4,1,cream);
    if (back) {
      rect(8,20,8,6,ink); rect(9,21,6,4,"#925445"); rect(10,22,4,1,gold);
    }
    oval(11,11,8,7,ink);
    oval(11,11,7,6,hair);
    if(o.headphones) {
      oval(11,11,8,6,accent); oval(11,12,7,5,hair);
      rect(8,5,6,1,cream);
    }
    rect(8,8,6,1,"#725475"); rect(6,9,3,1,"#ad7180");
    if(!back) {
      rect(6,12,11,4,skin); rect(8,16,7,1,shade);
      rect(8,13,2,2,ink); rect(14,13,2,2,ink);
      rect(7,15,2,1,blush); rect(15,15,2,1,blush);
      rect(10,11,2,2,hair); rect(6,11,2,2,hair);
    }
    if(o.headphones) for(const x of [3,17]) {
      rect(x,11,4,6,ink); rect(x+1,12,2,4,accent); rect(x+1,12,2,1,cream);
    }
    if(o.umbrella) {
      line(19,7,19,23,gold);
      for (let y=0;y<9;y++) {
        const r = Math.round(Math.sqrt(1-((y-8)/8)**2)*11);
        rect(11-r,y,2*r+1,1,ink);
        if (r>1) rect(12-r,y+1,2*r-1,1,accent);
      }
      line(11,2,4,8,cream); line(11,2,18,8,cream);
      rect(1,9,21,1,ink);
    }
    return canvas;
  }

  function stone() {
    const {canvas, rect, rnd} = painter(192,192,47);
    rect(0,0,192,192,"#292538");
    for(let y=0;y<192;y+=12) for(let x=y%24?-16:0;x<192;x+=32){
      const c=["#42394e","#483f54","#3e394e","#494154","#403950"][rnd(5)];
      rect(x+1,y+1,31,11,c);
      rect(x+2,y+1,28,1,"#635569"); rect(x+1,y+2,1,8,"#53495d");
      rect(x+2,y+11,29,1,"#363246");
      for(let n=0;n<6;n++) rect(x+2+rnd(25),y+2+rnd(8),2+rnd(4),1,rnd(2)?"#fff5ce12":"#170f2b33");
    }
    return canvas;
  }

  function building(b) {
    if (b.kind === "skyscraper") {
      const w=Math.round(b.w/2), h=Math.round(b.h/2), wall=Math.max(48,Math.round(b.hgt/2));
      const padTop=34, base=h+wall, mid=Math.floor(w/2);
      const {canvas,g,rect,oval,line,rnd,light}=painter(w+36,base+padTop+18,b.x*17+b.y);
      g.translate(12,padTop);
      const accent=b.accent||"#91e9ed";
      const themes = [
        ["#141d33","#1f3152","#355582","#86b8e0"], // Midnight Sapphire
        ["#12242c","#1d3c47","#2d6370","#7fd0c9"], // Emerald Glass
        ["#1d162e","#2e234a","#4a3a70","#c2a8ff"], // Twilight Plum
        ["#231b24","#392a36","#59424d","#f0b88c"], // Warm Bronze
      ];
      const [glassDark, glassMid, glassHi, reflectCol] = themes[rnd(themes.length)];
      // Deep drop shadow grounding the skyscraper base
      rect(7,wall+6,w+5,h+2,"#0a091cb0");
      // Main glass curtain-wall shaft
      rect(0,h,w,wall,ink);
      rect(1,h,w-2,wall-2,glassDark);
      // Subtle vertical steel curtain mullions & sky reflection diagonal streaks
      for(let x=2;x<w-2;x+=7) {
        rect(x,h+1,5,wall-3,(x%14===2)?glassMid:glassDark);
        rect(x,h+1,1,wall-3,reflectCol+"44");
      }
      for(let i=0;i<6;i++){
        const sx=4+rnd(Math.max(8,w-20));
        for(let y=h+2;y<base-14;y+=3) rect(sx+Math.floor((y-h)*0.22),y,3,2,reflectCol+"28");
      }
      // Illuminated office window bands + dark moody floors + subtle warm sill reflection
      for(let y=h+5;y<base-18;y+=6){
        const bandLit=rnd(5)>0;
        for(let x=4;x<w-8;x+=8){
          const lit=bandLit && rnd(4)>0;
          const col=lit?(rnd(6)===0?accent:rnd(3)===0?"#ffefc2":reflectCol):"#101728";
          rect(x,y,5,3,col);
          if(lit && rnd(4)===0) light(x+2,y+1,9,accent+"44");
        }
      }
      // Ground-level ambient occlusion fade
      const baseSh = g.createLinearGradient(0, base-26, 0, base-14);
      baseSh.addColorStop(0, "#00000000"); baseSh.addColorStop(1, "#08061488");
      rect(1, base-26, w-2, 12, baseSh);
      // Double-height glowing lobby & glass entrance canopy at ground level
      rect(0,base-16,w,16,ink);
      rect(1,base-15,w-2,14,"#1c2742");
      for(let x=4;x<w-6;x+=10){
        rect(x,base-12,7,11,"#2f4c6e");
        rect(x+1,base-11,5,6,"#ffe7b8");
      }
      rect(mid-11,base-14,22,14,ink);
      rect(mid-9,base-12,18,12,accent);
      rect(mid-7,base-10,14,10,"#fff6dd");
      rect(mid,base-12,1,12,ink);
      rect(mid-14,base-15,28,2,ink); rect(mid-13,base-14,26,1,accent);
      light(mid,base-4,24,accent+"66");
      // Vertical neon trim ribs along corners
      rect(0,h,2,wall,accent); rect(w-2,h,2,wall,accent);
      // Setback glass crown roof terrace with gravel/membrane texture + parapet rim
      rect(-2,0,w+4,h+2,ink);
      rect(0,1,w,h-1,"#1e2944");
      rect(2,3,w-4,h-5,glassMid);
      for(let rx=5;rx<w-6;rx+=6) rect(rx,4,1,h-7,"#0d12242e");
      rect(-2,h-2,w+4,3,ink); rect(-1,h-1,w+2,1,accent);
      rect(-2,0,w+4,2,accent);
      // Corner parapet aviation lights
      for(const [cx,cy] of [[1,2],[w-3,2],[1,h-4],[w-3,h-4]]) {
        rect(cx,cy,2,2,"#ff7a70"); light(cx+1,cy+1,7,"#ff7a7055");
      }
      // Landscaped rooftop green terrace hedges along front parapet
      if(h>=44 && w>=80){
        for(const hx of [6,w-24]){
          rect(hx,h-10,18,6,ink); rect(hx+1,h-9,16,4,"#275447");
          rect(hx+2,h-8,6,2,"#68aa7c"); rect(hx+10,h-8,5,2,"#4f8f6b");
        }
      }
      // Recessed mechanical penthouse + illuminated skylight + dual HVAC fan chillers
      const pw=Math.max(20,Math.floor(w*0.56)), ph=Math.max(12,Math.floor(h*0.42));
      const px=Math.floor((w-pw)/2), py=Math.floor((h-ph)/2);
      rect(px-1,py-1,pw+2,ph+2,ink); rect(px,py,pw,ph,"#172138");
      rect(px+2,py+2,pw-4,ph-4,"#273859");
      for(let x=px+5;x<px+pw-6;x+=8) {
        rect(x,py+4,4,ph-8,glassHi);
        rect(x+1,py+5,2,Math.max(2,Math.floor((ph-10)*0.45)),cream+"aa");
      }
      // Dual rooftop HVAC cooling fan units on left roof deck
      if(px>=18){
        for(const fy of [Math.max(7,py-2), Math.min(h-20,py+12)]){
          rect(5,fy,12,10,ink); rect(6,fy+1,10,8,"#525d73");
          oval(11,fy+5,3,3,"#1b2234"); rect(10,fy+4,2,2,"#8d9db8");
        }
      }
      if (w >= 96 && h >= 58) {
        // Stylized rooftop helipad circle with painted H mark & ring lamps
        const hx=px+pw+Math.min(18,Math.floor((w-px-pw)/2));
        if (hx+12<w) {
          const hy=Math.floor(h/2);
          oval(hx,hy,10,10,ink); oval(hx,hy,9,9,"#2b344d"); oval(hx,hy,7,7,"#3a4663");
          oval(hx,hy,6,6,"#2b344d");
          rect(hx-3,hy-3,1,7,cream); rect(hx+2,hy-3,1,7,cream); rect(hx-3,hy,6,1,cream);
          for(const [lx,ly] of [[-9,0],[9,0],[0,-9],[0,9]]) rect(hx+lx,hy+ly,1,1,"#ffd166");
        }
      }
      // Tall twin rooftop communication spire & aviation beacon
      const sx=Math.floor(w*0.24), sx2=w-sx;
      line(sx,py,sx,-24,ink,3); line(sx,py,sx,-24,"#9fb3cc",1);
      rect(sx-5,-15,11,1,accent); rect(sx-3,-9,7,1,gold);
      oval(sx,-25,2,2,"#ff5d8f"); light(sx,-25,11,"#ff5d8f88");
      line(sx2,py+3,sx2,-12,ink,2); line(sx2,py+3,sx2,-12,"#86a2c2",1);
      rect(sx2-1,-13,2,2,accent);
      // Glowing rooftop skyscraper sign plaque
      if (b.sign) {
        const sw=Math.min(w-8,b.sign.length*5+14);
        rect(mid-sw/2,h-12,sw,11,ink); rect(mid-sw/2+1,h-11,sw-2,9,accent);
        rect(mid-sw/2+2,h-10,sw-4,7,"#12192e");
        g.font="bold 7px monospace";g.textAlign="center";g.fillStyle=cream;
        g.fillText(b.sign,mid,h-4,sw-5);
      }
      return {canvas,drawX:b.x-24,drawY:b.y+b.h-2*(base+padTop)};
    }
    const w=Math.round(b.w/2), h=Math.round(b.h/2), wall=Math.max(17,Math.round(b.hgt/2));
    const {canvas,g,rect,oval,line,rnd,light}=painter(w+36,h+wall+56,b.x*17+b.y);
    g.translate(12,22);
    const base=h+wall, mid=Math.floor(w/2), shop=!!b.sign;
    // Detect distinct regional architecture by world position (zero collision change!)
    const biome = (b.x < 250 && b.y > 4050) ? "saltpine"
      : (b.x > 300 && b.x < 3400 && b.y > 5900) ? "driftwood"
      : (b.x < -100 && b.y > 1950 && b.y <= 4100) ? "foothills"
      : "urban";

    const roofSets = {
      saltpine: [
        ["#233540","#365463","#4e7685","#87b0bd"], // Coastal slate blue
        ["#293c36","#3b5b4f","#537e6d","#8eb8a3"], // Standing-seam sea pine
        ["#3d302a","#63493e","#8d6856","#c79f84"], // Weathered cedar shake
      ],
      driftwood: [
        ["#1a3e47","#2b6f78","#449ea6","#8eddd9"], // Ocean corrugated tin
        ["#523029","#944a38","#c76d4f","#f2b185"], // Sun-baked terracotta
        ["#4c3d22","#806936","#b39552","#ebd58c"], // Woven golden thatch
      ],
      foothills: [
        ["#262e36","#3d4854","#5a6773","#9eb0b8"], // Frosted granite slate
        ["#21332c","#315244","#497561","#88b096"], // Mossy lodge shingle
      ],
      urban: [
        ["#292340","#433e62","#686087","#9b94ae"],
        ["#392138","#773849","#ae5856","#e98e69"],
        ["#182139","#23505e","#387782","#6eb3ab"],
        ["#2a1e33","#53374c","#8b5766","#c98277"],
        ["#282f30","#3f544f","#5c7a72","#97b8ac"],
      ],
    };
    const wallSets = {
      saltpine: [
        ["#cfd9d4","#e3ece8","#9fb0a9","#526961"], // Mist white clapboard
        ["#a8bfb0","#c1d6c8","#819c8b","#3e594a"], // Coastal sage siding
        ["#a4b7c9","#bfd2e3","#7d92a6","#3c4f63"], // Harbor slate blue
        ["#dfd4bc","#efe5ce","#b8aa8f","#665942"], // Warm buttercream
      ],
      driftwood: [
        ["#f0dfca","#fff2de","#c9b399","#7a6550"], // Sun-bleached plaster
        ["#e6a69d","#f7c4bc","#bf7e76","#754542"], // Coral bungalow
        ["#a4d6cc","#c4ebe3","#78ab9f","#3e6b63"], // Seafoam cottage
        ["#edd08e","#f9e4ad","#c4a263","#785f33"], // Sunflower shack
      ],
      foothills: [
        ["#5c4134","#755342","#422d23","#2e2019"], // Dark cedar log cabin
        ["#664d3e","#82624f","#4c382c","#36281f"], // Warm pine lodge
      ],
      urban: [
        ["#604051","#80505a","#704755","#52364c"], // Classic plum brick
        ["#704e46","#8f6356","#7c564a","#5a3c35"], // Warm terracotta
        ["#565369","#706d85","#625e75","#454257"], // Slate limestone
        ["#465366","#5d6e85","#506075","#364154"], // Indigo concrete
        ["#54615b","#6b7d75","#5e6e67","#404d47"], // Sage stucco
      ],
    };
    const rList = roofSets[biome];
    const roof = rList[(biome === "urban" && b.kind === "ramen") ? 1 : (biome === "urban" && b.kind === "arcade") ? 2 : rnd(rList.length)];
    const [wBase, wHi, wMid, wShade] = wallSets[biome][rnd(wallSets[biome].length)];
    rect(5,wall+5,w+4,h+1,"#0d0b20a6");
    rect(0,h,w,wall,ink);
    rect(1,h,w-2,wall-2,wBase);

    if (biome === "saltpine") {
      // Horizontal clapboard siding + stone foundation plinth
      for(let y=h+2;y<base-5;y+=3) { rect(1,y,w-2,1,wHi); rect(1,y+2,w-2,1,wMid+"aa"); }
      rect(1,base-5,w-2,4,"#6d717a");
      for(let x=2;x<w-4;x+=6) rect(x,base-4,5,2,"#8a909b");
    } else if (biome === "driftwood") {
      // Breeze stucco texture + weathered timber stilt base strip
      for(let y=h+3;y<base-5;y+=5) for(let x=2;x<w-4;x+=12) rect(x,y,8,1,wHi+"99");
      rect(1,base-5,w-2,4,"#8a6144");
      for(let x=3;x<w-4;x+=10) rect(x,base-6,3,5,"#593c2a");
    } else if (biome === "foothills") {
      // Interlocking cedar logs + heavy river-stone foundation
      for(let y=h+1;y<base-7;y+=4) { rect(1,y,w-2,3,wBase); rect(1,y,w-2,1,wHi); rect(1,y+3,w-2,1,wShade); }
      rect(1,base-7,w-2,6,"#575e6b");
      for(let x=2;x<w-4;x+=7) rect(x,base-6,6,4,rnd(2)?"#7b8494":"#677080");
    } else {
      // Varied masonry courses with subtle ground grime fade
      for(let y=h+1;y<base-4;y+=4) for(let x=2+(y%8);x<w-10;x+=10)
        rect(x,y,9,3,[wHi,wMid,wShade][rnd(3)]);
      const grime = g.createLinearGradient(0, base-14, 0, base-2);
      grime.addColorStop(0,"#00000000"); grime.addColorStop(1,"#0c081c66");
      rect(1,base-14,w-2,12,grime);
    }
    // Corner pilasters / notched log ends
    for(const x of (biome === "urban" ? [2, w-4] : [1, w-3])) {
      rect(x,h,2,wall-2,wShade); rect(x,h,1,wall-2,biome === "foothills" ? "#997057" : wHi);
    }
    // Windows with shutters & flower boxes (Saltpine), teal louvers (Driftwood), or warm firelight (Foothills)
    for(let x=6;x<w-12;x+=14){
      const lit = shop || rnd(4)>0, y=base-14;
      if(biome === "saltpine"){
        rect(x-3,y,2,10,roof[1]); rect(x+9,y,2,10,roof[1]);
      }
      rect(x-1,y-1,10,13,ink); rect(x,y,8,10,lit?"#ec9b52":biome==="driftwood"?"#2c6270":"#28344e");
      rect(x,y+1,8,6,lit?cream:biome==="driftwood"?"#4d96a6":"#385070");
      rect(x+3,y,1,10,"#4c2536"); rect(x,y+4,8,1,"#4c2536");
      rect(x-2,y+11,12,1,"#e0ccb0");
      if(biome === "saltpine" && rnd(2)===0){
        rect(x-1,y+10,10,3,"#59382e"); rect(x,y+9,8,2,"#3d7a58");
        rect(x+1,y+9,2,1,"#ff9eb5"); rect(x+5,y+9,2,1,"#ffd166");
      }
      if(lit) light(x+4,y+3,14,biome==="foothills"?"#ff994066":"#ffb54755");
      if(wall>=32) {
        rect(x-1,h+5,10,9,ink); rect(x,h+6,8,6,rnd(3)?gold:"#38425c");
        rect(x+3,h+6,2,6,ink);
      }
    }
    // Fire escape iron balcony on tall urban apartment/office walls
    if(biome==="urban" && wall>=34 && w>=76 && b.kind!=="container"){
      const fx = Math.floor(w*0.18);
      rect(fx,h+14,18,1,ink); rect(fx,h+10,18,1,"#8c95ad");
      for(let rx=fx;rx<=fx+16;rx+=4) rect(rx,h+10,1,5,"#5a6278");
      line(fx+14,h+15,fx+4,base-8,"#4b5369",1);
    }
    // Doorway & porch awning
    rect(mid-7,base-17,14,18,ink); rect(mid-5,base-15,10,15,biome==="saltpine"?roof[1]:"#63374a");
    rect(mid-4,base-14,8,8,shop?cream:"#bd714e"); rect(mid,base-15,1,14,ink);
    rect(mid-10,base,20,2,biome==="driftwood"?"#d9b382":"#c89779"); rect(mid-12,base+2,24,2,"#715163");
    light(mid,base+3,27,shop?"#ffbd5659":"#ff8b4338");
    // Foothills firewood stack & Saltpine warm porch lantern
    if(biome==="foothills" && w>=48){
      for(let row=0;row<3;row++) for(let lx=0;lx<4;lx++) oval(6+lx*3,base-2-row*2,1,1,row%2?"#9e6c4b":"#784d35");
    }
    if(biome==="driftwood" && w>=54){
      // Leaning pastel surfboard beside Driftwood shopfront!
      const sx = w-11, sc = b.accent || "#5ce1d6";
      oval(sx,base-9,2,8,ink); oval(sx,base-9,1,7,sc); rect(sx,base-11,1,5,cream);
    }
    if(shop) for(let x=1;x<w-5;x+=5) {
      rect(x,base-20,5,5,(x%10===1)?(b.accent||"#ff85bc"):"#ffe0aa");
      rect(x,base-17,5,3,"#5c294977"); rect(x,base-14,5,1,ink);
    }
    // Vertical hanging neon side blade-sign on urban shops!
    if(biome==="urban" && shop && wall>=28 && w>=58){
      rect(w-3,h+6,5,16,ink); rect(w-2,h+7,3,14,b.accent||"#ff85bc");
      rect(w-1,h+9,1,3,cream); rect(w-1,h+14,1,3,cream);
      light(w,h+14,12,(b.accent||"#ff85bc")+"66");
    }
    // Each course has a dark lip and a bright edge. The hips converge at the ridge.
    rect(-2,0,w+4,h+3,ink);
    const ridge=Math.round(h*.28);
    for(let y=1;y<h;y+=3){
      for(let x=-1;x<w;x+=6) {
        const side = Math.min(x,w-x)<(h-y)*.53;
        const color=side ? (x<mid?2:0) : y<ridge?0:1;
        rect(x,y,6,3,roof[color]); rect(x,y,6,1,roof[Math.min(3,color+rnd(2))]);
        rect(x,y,1,2,roof[Math.min(3,color+1)]); rect(x,y+2,6,1,"#100b2444");
      }
    }
    // Subtle alpine snow frosting along foothills ridge
    if(biome==="foothills") for(let x=4;x<w-6;x+=4) rect(x,ridge-1+(x%3),3,2,"#ddebf0bb");
    for(const s of [-1,1]){
      const edge=s<0?0:w;
      line(edge,h,edge-s*(h-ridge)*.53,ridge,ink,2);
      line(edge,h-1,edge-s*(h-ridge)*.53,ridge-1,roof[3]);
    }
    rect(-3,h-2,w+6,4,ink); rect(-3,h-2,w+6,1,roof[3]);
    rect(1,ridge-1,w-2,3,ink); rect(1,ridge-1,w-2,1,roof[3]);
    if(b.kind==="container"){
      rect(0,0,w,base,"#3b2a43");
      for(let x=2;x<w-2;x+=5){ rect(x,1,4,h,b.accent);rect(x,h,4,wall-2,roof[2]); }
      rect(0,0,w,h,"#190f3088");
    } else {
      for(let x=20;x<w-13;x+=34){
        const y=Math.floor(h*.66);
        if((b.kind==="vinyl"||b.kind==="laundromat") || h<30) break;
        if(biome==="urban" && rnd(3)===0){
          // Rooftop solar panel / skylight glass grid
          rect(x-8,y-5,16,10,ink); rect(x-7,y-4,14,8,"#203a59");
          for(let sx=x-5;sx<x+6;sx+=4) rect(sx,y-3,2,6,"#5ca0c9");
        } else {
          rect(x-7,y-5,15,11,ink); rect(x-5,y-4,11,8,"#b66c5e");
          rect(x-3,y-3,7,6,rnd(3)?cream:"#475a74"); rect(x,y-3,1,6,ink);
          for(let i=0;i<9;i++)rect(x-i,y-13+i,2*i+1,2,roof[0]);
          line(x-9,y-4,x,y-13,roof[3]); line(x,y-13,x+9,y-4,roof[3]);
          rect(x-8,y+5,17,1,gold);
        }
      }
      // Rooftop HVAC unit on urban buildings OR elevated wooden water tank on large apartments/towers
      if(biome==="urban" && w>=92 && h>=48 && rnd(2)===0){
        const tx=16, ty=Math.max(8,Math.floor(h*0.32));
        rect(tx-6,ty+6,12,5,ink); rect(tx-5,ty-5,10,11,"#6e4d41");
        rect(tx-5,ty-5,3,11,"#996d59"); rect(tx-6,ty-2,12,1,ink); rect(tx-6,ty+2,12,1,ink);
        for(let i=0;i<6;i++) rect(tx-i,ty-10+i,i*2+1,1,"#3b354d");
      } else if(biome==="urban" && w>=64 && h>=34){
        rect(10,Math.floor(h*0.42),11,8,ink); rect(11,Math.floor(h*0.42)+1,9,6,"#6c768c");
        oval(15,Math.floor(h*0.42)+4,2,2,"#21283b");
      }
      const chimney = w-19;
      rect(chimney-1,-6,10,19,ink); rect(chimney,-6,8,17,"#73424a");
      rect(chimney,-6,3,17,"#b27162"); rect(chimney-2,-7,12,3,ink); rect(chimney-2,-7,12,1,"#dda578");
      if(b.kind==="tower"){
        line(15,10,15,-19,ink,2); rect(9,-12,15,1,gold);rect(10,-7,12,1,gold);
        rect(15,-19,2,2,"#ff7165");
      }
      for (const x of [3,w-6]) {
        rect(x-2,base-7,7,7,"#853c38"); oval(x+1,base-8,5,4,"#20534b"); oval(x,base-10,4,2,"#8eb261");
        rect(x+1,base-12,2,2,"#ff986f");
      }
    }
    if (b.kind==="laundromat") {
      for(let i=0;i<4;i++){
        const x=18+i*27, y=Math.round(h/2);
        oval(x,y,10,10,ink);oval(x,y,8,8,b.accent);oval(x,y,7,7,"#332947");
        rect(x-4,y-3,3,2,cream);rect(x-2,y-5,4,2,cream);
      }
    }
    if (b.kind==="diner") {
      for(let x=0;x<w-4;x+=4){
        rect(x,2,4,4,x%8?cream:ink);
        rect(x,6,4,4,x%8?ink:cream);
      }
    }
    if(shop) {
      const width=Math.min(w-5, b.sign.length*5+12);
      rect(mid-width/2,h-10,width,11,ink); rect(mid-width/2+1,h-9,width-2,9,b.accent);
      rect(mid-width/2+2,h-8,width-4,7,"#24192e");
      g.font="bold 7px monospace";g.textAlign="center";g.fillStyle=cream;
      g.fillText(b.sign,mid,h-2,width-5);
      for(const x of [3,w-4]){
        rect(x,h,1,6,ink); oval(x,h+6,3,4,ink);oval(x,h+6,2,3,"#ff854c");
        rect(x-1,h+4,2,5,cream); light(x,h+6,12,"#ff984885");
      }
    }
    return {canvas,drawX:b.x-24,drawY:b.y+b.h-2*(base+22)};
  }

  function spire() {
    const {canvas,rect,oval,line,light}=painter(160,320);
    const cx=80, brass="#be6f46", berry="#973955", rose="#d84f6f", iron="#352944", dark="#21172f", copper="#a85e4c", teal="#387079";
    // Grounded contact shadow & grand 4-tier stepped marble/brass rotunda terrace
    oval(cx+3,306,58,13,"#0b091c78");
    for(let j=0;j<4;j++){
      const r=48-j*4, y=305-j*3;
      rect(cx-r,y,r*2,4,ink);
      rect(cx-r+1,y+1,r*2-2,2,j%2===0?"#6e5063":"#5c4155");
      rect(cx-r,y,r*2,1,j===3?gold:"#c48d72");
    }
    // Corner terrace brass braziers flanking the grand stairs
    for(const sx of [-38,38]){
      rect(cx+sx-2,289,5,13,ink); rect(cx+sx-1,291,3,10,brass); rect(cx+sx-1,291,1,9,gold);
      oval(cx+sx,287,3,3,"#ff9a68"); rect(cx+sx-1,286,2,2,cream);
      light(cx+sx,287,16,"#ff9e4a70");
    }
    // Grand front stair carpet & brass rails
    rect(cx-12,294,24,14,ink); rect(cx-10,294,20,13,"#7b334c"); rect(cx-8,294,16,13,"#9b3f5b");
    for(let y=296;y<307;y+=3) rect(cx-10,y,20,1,gold);
    for(const sx of [-12,11]) { rect(cx+sx,291,2,15,ink); rect(cx+sx,291,1,13,gold); }

    // Grand lower broadcast atrium hall (tall colonnade + arched glowing studio windows)
    rect(cx-34,247,68,48,ink); rect(cx-32,249,64,45,"#593142");
    rect(cx+8,249,24,45,"#402336");
    for(const px of [-32,-18,16,30]) {
      rect(cx+px,249,3,45,ink); rect(cx+px+1,250,1,43,gold);
    }
    for(const wx of [-27,-21,19,25]) {
      rect(cx+wx-1,257,5,24,ink); rect(cx+wx,258,3,22,teal);
      rect(cx+wx,260,3,14,gold); rect(cx+wx+1,263,1,9,cream);
      rect(cx+wx-2,280,7,2,brass);
    }
    // Monumental arched studio double-door entrance
    rect(cx-13,263,26,32,ink); oval(cx,264,12,9,ink);
    rect(cx-11,265,22,29,"#2c5b66"); oval(cx,265,10,7,"#3f828f");
    rect(cx-8,267,16,25,gold); rect(cx-6,269,12,21,cream);
    rect(cx-1,258,2,36,ink); rect(cx-11,273,22,2,ink);
    light(cx,278,28,"#ffbd6955");
    // Twin tall pedestal street lamps framing atrium hall
    for(const lx of [-37,36]) {
      rect(cx+lx,248,3,46,ink); rect(cx+lx+1,250,1,42,gold);
      oval(cx+lx+1,251,4,5,"#ffaa6e"); rect(cx+lx,249,2,5,cream);
      light(cx+lx+1,251,22,"#ff994588");
    }

    // Wide cantilevered Art-Deco mansard roof & observation deck
    for(let y=0;y<15;y++){
      const w=35+Math.round(y*0.95);
      rect(cx-w,234+y,w*2,1,y%3===0?rose:berry);
      rect(cx+2,234+y,w-2,1,y%4===0?"#7b3353":"#53213e");
      rect(cx-w,234+y,2,1,gold);
    }
    rect(cx-50,247,100,4,ink); rect(cx-50,247,100,1,gold);
    rect(cx-44,229,88,5,ink); rect(cx-44,229,88,1,gold);
    for(let x=cx-42;x<cx+43;x+=4) rect(x,223,1,6,brass);
    rect(cx-44,222,88,2,ink); rect(cx-44,222,88,1,gold);

    // Monumental clock & tuner belfry tower + stepped copper buttresses
    rect(cx-26,184,52,48,ink); rect(cx-24,186,48,44,iron);
    rect(cx+6,186,18,44,dark);
    for(const bx of [-27,23]){
      rect(cx+bx,192,4,38,ink); rect(cx+bx+1,194,2,35,copper); rect(cx+bx+1,194,1,34,gold);
    }
    for(const lx of [-21,17]){
      for(let y=192;y<224;y+=6){ rect(cx+lx,y,4,3,gold); rect(cx+lx+1,y+1,2,1,cream); }
    }
    // Flanking cantilevered angled parabolic broadcast dishes on steel trusses
    for(const side of [-1,1]){
      const dx=cx+side*43, dy=207;
      line(cx+side*25,217,dx,dy,ink); line(cx+side*25,216,dx,dy-1,gold);
      line(cx+side*25,199,dx-side*6,dy+2,brass);
      oval(dx,dy,11,12,ink); oval(dx-side*2,dy,9,10,"#cbd3e3");
      oval(dx-side*3,dy,7,8,"#636d82"); oval(dx-side*4,dy,4,5,gold);
      line(dx-side*3,dy,dx+side*8,dy-6,cream);
      oval(dx+side*8,dy-6,2,2,"#88ffdf");
    }
    // Giant ornate gilded clockface
    oval(cx,207,18,18,ink); oval(cx,207,16,16,gold); oval(cx,207,14,14,dark);
    oval(cx,207,13,13,cream);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      rect(cx+Math.round(Math.sin(a)*11),207+Math.round(Math.cos(a)*11),j%3===0?2:1,j%3===0?2:1,j%3===0?ink:berry);
    }
    line(cx,207,cx,197,ink); line(cx+1,207,cx+1,198,ink);
    line(cx,207,cx+8,211,ink); oval(cx,207,2,2,berry);
    light(cx,207,38,"#ffbd6942");

    // Mid-tower balcony separating Clock Belfry from the NEW Sky Observatory Loft!
    rect(cx-33,181,66,5,ink); rect(cx-33,181,66,1,gold);
    for(let x=cx-31;x<cx+32;x+=4) rect(x,175,1,6,brass);
    rect(cx-33,174,66,2,ink); rect(cx-33,174,66,1,gold);

    // NEW Sky Observatory & High Broadcast Loft (adds monumental vertical grandeur!)
    rect(cx-21,134,42,42,ink); rect(cx-19,136,38,38,"#44304d");
    rect(cx+5,136,14,38,dark);
    // Art-Deco vertical copper resonator fins
    for(const fx of [-25,-22,19,22]){
      rect(cx+fx,142,3,33,ink); rect(cx+fx+1,143,1,31,copper);
      if(fx===-25||fx===22) rect(cx+fx+1,140,1,4,gold);
    }
    // Panoramic glowing teal & cream observatory windows
    for(const wx of [-14,-6,2,10]){
      rect(cx+wx-1,142,6,22,ink); rect(cx+wx,143,4,20,teal);
      rect(cx+wx,146,4,13,gold); rect(cx+wx+1,148,2,8,cream);
    }
    // Glowing ticker frieze & amber side beacons
    rect(cx-19,167,38,4,ink); rect(cx-17,168,34,2,"#88ffdf");
    for(const sx of [-26,25]) { oval(cx+sx,142,2,2,"#ff9a68"); light(cx+sx,142,10,"#ff9a6866"); }

    // Upper stepped Art-Deco copper dome & crown gallery
    rect(cx-27,131,54,5,ink); rect(cx-27,131,54,1,gold);
    for(let x=cx-25;x<cx+26;x+=4) rect(x,125,1,6,brass);
    rect(cx-27,124,54,2,ink); rect(cx-27,124,54,1,gold);
    for(let y=0;y<24;y++){
      const r=Math.round(5+17*(y/23)**1.42);
      rect(cx-r,101+y,r*2+1,1,ink);
      rect(cx-r+1,101+y,r-1,1,y%4===0?rose:"#bf4c59");
      rect(cx,101+y,r-1,1,y%4===0?"#8e355b":"#682b4d");
      rect(cx-r+1,101+y,1,1,gold);
      if(y>4 && y<20 && y%3===0) rect(cx-Math.round(r*0.45),101+y,1,1,"#ffd9a8");
    }
    // Glowing glass cupola lantern chamber under mast
    rect(cx-9,90,18,12,ink); rect(cx-7,91,14,10,"#2e5d6b");
    rect(cx-5,92,10,8,gold); rect(cx-3,93,6,5,cream);
    rect(cx-11,88,22,3,ink); rect(cx-11,88,22,1,gold);

    // Massive soaring open-truss Eiffel-style radio mast (82px tall -> 164px screen height!)
    for(let y=8;y<89;y++){
      const hw=Math.round(1+7*((y-8)/80)**1.15);
      rect(cx-hw,y,1,1,gold); rect(cx+hw,y,1,1,copper);
      if(y%8===0){
        rect(cx-hw,y,hw*2+1,1,ink);
        const ny=Math.min(88,y+8);
        line(cx-hw,y,cx+hw,ny,"#d8c2a6");
        line(cx+hw,y,cx-hw,ny,"#8f7b8e");
      }
    }
    // 4 graduated dipole cross-arms with cyan/gold insulator caps
    for(const [ay,aw] of [[18,16],[34,21],[52,18],[70,14]]){
      rect(cx-aw,ay,aw*2+1,2,ink); rect(cx-aw+1,ay,aw*2-1,1,brass);
      rect(cx-aw-1,ay-1,2,3,gold); rect(cx+aw,ay-1,2,3,gold);
      rect(cx-aw-1,ay,1,1,"#88ffdf"); rect(cx+aw,ay,1,1,"#88ffdf");
    }
    // Aviation warning beacon collar halfway up mast
    rect(cx-6,43,13,3,ink); rect(cx-5,44,11,1,"#ff7868");
    // Finial mast spike tip
    rect(cx-1,0,3,10,ink); rect(cx,1,1,9,cream);

    // Twin guy-wired pirate pennant masts & long soaring cables
    for(const side of [-1,1]){
      const mx=cx+side*56;
      rect(mx,170,2,60,ink); rect(mx+(side<0?0:1),169,1,52,gold);
      rect(mx-1,167,4,3,cream);
      for(let j=0;j<14;j++){
        rect(mx+side*j,171+Math.floor(j/4),1,11-Math.floor(j/2),j<3?gold:j%2===0?"#ff6d9c":"#c43b61");
      }
      line(mx,170,cx,20,"#64435c");
      line(mx,198,cx,54,"#4d3650");
      line(cx+side*27,132,cx,34,"#6e4d66");
    }
    return canvas;
  }

  // The title scene has a fixed horizon. Its resolution depends on the
  // aspect ratio, not the display pixel ratio. No assets load over the network.
  function skyline(ctx, width, height) {
    const w=Math.min(1000,Math.round(320*width/height)), h=320;
    const {canvas,g,rnd,rect,oval,line,light}=painter(w,h,317);
    const sky=g.createLinearGradient(0,0,0,245);
    ["#111532","#443467","#b35374","#ff986c","#ffce86"].forEach((c,i)=>sky.addColorStop(i/4,c));
    rect(0,0,w,h,sky);
    for(let i=0;i<w;i++)rect(rnd(w),rnd(144),1,1,["#fce3bc","#ffdeb880","#b2d6ff62"][rnd(3)]);
    const mx=Math.round(w*.77);
    light(mx,87,89,"#ff9c78ca"); oval(mx,87,26,26,"#ffdf9e"); oval(mx,86,25,25,"#fff1bf");
    for(let i=0;i<37;i++){
      const x=rnd(w), y=48+rnd(120), c=y<96?"#805077":"#c96a7a";
      for(let j=0;j<9;j++)oval(x+rnd(79)-40,y-rnd(6),6+rnd(15),1+rnd(4),c);
      rect(x-48,y+3,90,1,"#ffb88080");rect(x-13,y+6,73,1,"#ffb88050");
    }
    for(let j=0;j<3;j++)for(let x=0;x<w;x++){
      const y=153+j*20+Math.sin(x*.031+j)*9+Math.sin(x*.083)*4+rnd(3);
      rect(x,y,1,100,["#af5a78","#77466c","#513555"][j]);
    }
    for(let j=0;j<3;j++){
      for(let x=-8;x<w;){
        const bw=9+rnd(24), y=181+j*24-rnd(47), c=["#77476b","#43305a","#241e40"][j];
        rect(x,y,bw,240-y,c); rect(x+3,y-4,bw/2,4,c);
        if(!rnd(3)){rect(x+5,y-17,1,17,c);rect(x+5,y-17,1,1,"#ffb98b");}
        rect(x,y,2,240-y,"#ffb47920");
        for(let a=3;a<bw-2;a+=4)for(let b=y+3;b<239;b+=5)
          if(!rnd(3))rect(x+a,b,2,2,["#ffdb84","#fb9061","#b67979","#71afb8"][rnd(4)]);
        x+=bw;
      }
    }
    rect(0,240,w,80,"#201d40");
    for(let i=0;i<w*2;i++)rect(rnd(w),240+rnd(77),1+rnd(17),1,"#8363a632");
    for(let x=1;x<w;x+=6+rnd(19)){
      const color=["#ffc180","#e37886","#7dd7d3"][rnd(3)];
      light(x,241,16,color+"55");rect(x-1,239,3,2,cream);
      for(let j=0;j<27;j++)rect(x-3+rnd(6),243+j*3,1+rnd(6),1,color+(j<9?"99":"48"));
    }
    const tx=Math.floor(w*.71);
    rect(tx-43,225,86,15,ink);
    for(let i=-40;i<42;i+=5)rect(tx+i,230,3,6,"#b55e58");
    g.drawImage(spire(),tx-50,105);
    light(tx,108,22,"#ff4e4980");rect(tx-1,106,3,3,cream);
    for(const s of [-1,1]){
      g.save();g.translate(s<0?0:w,0);g.scale(-s,1);
      const pole=Math.floor(w*.055);
      rect(pole,79,5,238,ink);
      for(const y of [94,107,171]){
        rect(pole-13,y,31,3,ink);
        for(let k=0;k<3;k++) rect(pole-10+k*11,y-4,2,4,ink);
        for(let x=-pole;x<=0;x++)rect(x+pole,y+Math.sin(-x/pole*2)*13+x*.57,1,1,ink);
      }
      for(let x=0;x<w*.34;x++) {
        const y=249+x*.46+rnd(3);
        rect(x,y,1,90,ink);rect(x,y,1,1,"#aa596d");
      }
      for(let i=0;i<36;i++)oval(rnd(Math.floor(w*.27)),302+rnd(26),10+rnd(12),10+rnd(12),"#0d0d20");
      g.restore();
    }
    if(w>370){
      const shade=g.createLinearGradient(0,0,w*.68,0);
      shade.addColorStop(0,"#100d25dc");shade.addColorStop(.53,"#21102b82");shade.addColorStop(1,"#21102b00");
      rect(0,0,w,h,shade);
    }
    ctx.drawImage(canvas,0,0,width,height);
  }

  const VEHICLE_CATALOG = {
    car: {
      title: "Neon Tune-Up Garage",
      tiers: [
        { id: 0, name: "Stock Cruiser", req: 0, stats: "1.0× speed · Base boost", look: "Classic cruiser coupe" },
        { id: 1, name: "Street Tuner", req: 2, stats: "1.17× speed · Quick steer", look: "Lip spoiler · twin pipes" },
        { id: 2, name: "Turbo Exhaust", req: 4, stats: "1.34× speed · Tight grip", look: "Hood scoop · rear wing · quad pipes" },
        { id: 3, name: "Overdrive V8", req: 6, stats: "1.51× speed · Long boost", look: "Supercharger · GT wing · underglow" },
      ],
      paints: [
        { id: "rose", name: "Rose Cruiser", req: 0, body: "#e85678", shade: "#a82d4d", trim: "#ffb3ce" },
        { id: "mint", name: "Mint Drift", req: 0, body: "#6ab87b", shade: "#3f7d52", trim: "#d4ee91" },
        { id: "cobalt", name: "Cobalt Night", req: 2, body: "#4b71d6", shade: "#2d4496", trim: "#91c2ff" },
        { id: "amber", name: "Sunset Amber", req: 2, body: "#e08444", shade: "#9f4d22", trim: "#ffe084" },
        { id: "gold", name: "Gold Mirage", req: 4, body: "#d4a83b", shade: "#8f691b", trim: "#fff4b0" },
        { id: "prism", name: "Prism Chrome", req: 6, body: "#8c6ce6", shade: "#4e339e", trim: "#79f2e6" },
      ],
      designs: [
        { id: "classic", name: "Clean", req: 0, desc: "Pure gloss coat" },
        { id: "stripe", name: "Twin Stripe", req: 1, desc: "Center racing stripes" },
        { id: "flames", name: "Side Flames", req: 2, desc: "Fender flame streaks" },
        { id: "checker", name: "Rally Check", req: 4, desc: "Checkered belt + hood star" },
        { id: "royal", name: "Radio Royal", req: 6, desc: "EQ bars + gold crown trim" },
      ],
    },
    boat: {
      title: "Lantern Drydock",
      tiers: [
        { id: 0, name: "Stock Hull", req: 0, stats: "1.0× speed · Single prop", look: "Classic cedar launch" },
        { id: 1, name: "Twin Prop", req: 2, stats: "1.18× speed · Nimble turn", look: "Dual outboards · brass rail" },
        { id: 2, name: "Hydrofoil Skim", req: 4, stats: "1.36× speed · Glide trim", look: "Hydrofoil wings · sleek canopy" },
        { id: 3, name: "Jetstream Hull", req: 6, stats: "1.54× speed · Max boost", look: "Twin jets · radio fin · glow hull" },
      ],
      paints: [
        { id: "lagoon", name: "Lagoon Teal", req: 0, body: "#4cb0b5", shade: "#2c737c", trim: "#9df0e8" },
        { id: "coral", name: "Coral Drift", req: 0, body: "#df7878", shade: "#9c4347", trim: "#ffd0c7" },
        { id: "navy", name: "Midnight Navy", req: 2, body: "#3a5a9e", shade: "#223466", trim: "#9ec4ff" },
        { id: "lantern", name: "Lantern Gold", req: 2, body: "#d6a238", shade: "#946818", trim: "#ffefa0" },
        { id: "sakura", name: "Sakura Pearl", req: 4, body: "#db7ca8", shade: "#99446e", trim: "#ffd8eb" },
        { id: "aurora", name: "Aurora Chrome", req: 6, body: "#4fb4d6", shade: "#2b6b94", trim: "#d4ee91" },
      ],
      designs: [
        { id: "classic", name: "Clean", req: 0, desc: "Warm cedar deck" },
        { id: "stripe", name: "Harbor Stripe", req: 1, desc: "Bow-to-stern pinstripe" },
        { id: "waves", name: "Wave Crest", req: 2, desc: "Foam chevrons along hull" },
        { id: "compass", name: "Compass Rose", req: 4, desc: "Brass star on bow deck" },
        { id: "royal", name: "Radio Royal", req: 6, desc: "Glowing EQ deck + gold crest" },
      ],
    },
  };

  function customVehicle(kind, opts = {}) {
    const cat = VEHICLE_CATALOG[kind] || VEHICLE_CATALOG.car;
    const tier = Math.max(0, Math.min(3, Math.floor(opts.tier || 0)));
    const paint = cat.paints.find((p) => p.id === opts.paint) || cat.paints[0];
    const design = cat.designs.find((d) => d.id === opts.design) || cat.designs[0];
    // High-fidelity 56x34 pixel canvas with strictly separated layering zones so ZERO tier/paint/design combos collide!
    const { canvas, rect, oval, line } = painter(56, 34);

    if (kind === "boat") {
      // Soft hull water shadow & subtle bow wake kiss
      oval(28, 19, 25, 11, "#0b142688");
      if (tier === 3 || design.id === "royal") {
        oval(26, 17, 23, 12, design.id === "royal" ? "#ffd16638" : "#79f2e63c");
      }
      // Tier 2+: sculpted swept-back hydrofoil wings anchored cleanly under mid-hull chines
      if (tier >= 2) {
        for (const side of [-1, 1]) {
          const wy = side < 0 ? 3 : 27;
          const foilCol = tier === 3 ? "#d4ee91" : paint.trim;
          rect(18, wy, 13, 4, ink);
          rect(19, wy + 1, 10, 2, foilCol);
          rect(17, wy + (side < 0 ? 0 : 2), 4, 2, ink);
          rect(18, wy + (side < 0 ? 1 : 2), 3, 1, foilCol);
          rect(22, side < 0 ? 5 : 26, 4, 3, "#5a6b82");
          rect(23, side < 0 ? 6 : 26, 2, 2, "#a9bbd1");
        }
      }
      // Tapered deep-V hull: dark outer ink -> crisp gunwale trim -> painted hull body
      for (let i = 0; i < 3; i++) {
        const col = [ink, i === 1 ? paint.trim : paint.body, paint.body][i];
        rect(7 + i, 6 + i, 24, 22 - i * 2, col);
        for (let x = 0; x < 23 - i; x++) {
          const r = Math.floor((11 - i) * Math.sqrt(Math.max(0, 1 - (x / (23 - i)) ** 2)));
          rect(x + 30, 17 - r, 1, r * 2, col);
        }
      }
      // Curved chine specular (top) & lower hull shadow band (bottom)
      rect(10, 7, 21, 2, "#fff7df44");
      rect(9, 22, 22, 4, paint.shade);
      for (let x = 0; x < 18; x++) {
        const r = Math.floor(8 * Math.sqrt(Math.max(0, 1 - (x / 18) ** 2)));
        if (r > 3) rect(x + 30, 19 + Math.max(0, r - 4), 1, 3, paint.shade);
      }
      // Mahogany stern transom cap & recessed cockpit deck (clear of bow livery!)
      rect(8, 8, 2, 18, "#4f2d34");
      rect(11, 9, 20, 16, "#5c3238");
      const deckFill = design.id === "royal" ? "#2e2040" : "#b87954";
      rect(12, 10, 18, 14, deckFill);
      if (design.id !== "royal") {
        for (const px of [15, 19, 23, 27]) rect(px, 10, 1, 14, "#8a5338");
        rect(12, 10, 18, 1, "#d9a074");
      }
      // Cushioned wraparound bench seat in aft cockpit + tiny brass helm wheel
      rect(13, 11, 4, 12, "#d8c8ae"); rect(14, 12, 2, 10, "#f2e7d3");
      rect(24, 14, 4, 6, "#2c3447"); rect(25, 15, 2, 4, gold);
      // Outer gunwale cleats
      for (const cx of [14, 24]) { rect(cx, 7, 2, 1, cream); rect(cx, 26, 2, 1, cream); }

      // Livery / design zones (kept strictly off stern motors & canopy!)
      if (design.id === "stripe") {
        rect(12, 16, 36, 2, cream);
        rect(12, 15, 34, 1, paint.trim);
      } else if (design.id === "waves") {
        line(11, 9, 22, 9, cream); line(18, 9, 30, 8, "#88ece6"); line(30, 9, 41, 11, cream);
        line(11, 24, 22, 24, cream); line(18, 24, 30, 25, "#88ece6"); line(30, 24, 41, 22, cream);
        rect(36, 14, 7, 6, "#7ce6df"); rect(38, 15, 5, 4, cream); rect(41, 16, 3, 2, paint.body);
      } else if (design.id === "compass") {
        rect(36, 16, 11, 2, gold); rect(40, 12, 3, 10, gold);
        rect(39, 14, 5, 6, cream); rect(40, 15, 3, 4, paint.shade); rect(41, 16, 1, 2, gold);
        rect(11, 9, 20, 1, gold); rect(11, 24, 20, 1, gold);
      } else if (design.id === "royal") {
        // Framed glowing EQ panel inside aft cockpit floor (never collides with planks/motors!)
        rect(17, 11, 11, 12, ink);
        for (const [bx, bh, bc] of [[18, 8, "#d4ee91"], [20, 6, "#ff85bc"], [22, 10, "#79d8f0"], [24, 7, "#ffd166"], [26, 9, "#d4ee91"]]) {
          rect(bx, 17 - Math.floor(bh / 2), 1, bh, bc);
        }
        // Royal gold crown crest on bow deck
        rect(37, 13, 8, 8, gold); rect(38, 14, 6, 6, "#3b2354"); rect(39, 15, 4, 4, cream); rect(43, 16, 4, 2, gold);
        rect(11, 8, 21, 1, gold); rect(11, 25, 21, 1, gold);
      }

      // Tier 1+: curved outer bow rail following the gunwale rim (zero overlap with bow livery!)
      if (tier >= 1) {
        line(31, 8, 41, 10, gold); line(41, 10, 48, 14, gold);
        line(31, 25, 41, 23, gold); line(41, 23, 48, 19, gold);
        rect(48, 15, 2, 4, gold);
      }
      // Port (red) & starboard (green) navigation lamps
      rect(34, 8, 2, 2, "#ff5c5c"); rect(34, 24, 2, 2, "#6df2a4");
      // Windshield / Tier 2+ swept glass canopy (drawn cleanly above stripe/trim!)
      if (tier >= 2) {
        rect(27, 9, 9, 16, ink);
        rect(28, 10, 7, 14, "#3b8fb0");
        rect(29, 11, 4, 12, "#5cbcd6");
        line(29, 11, 34, 16, cream); line(31, 10, 35, 14, "#dcfaff");
        rect(27, 12, 2, 10, "#1c3652");
      } else {
        rect(28, 10, 6, 14, ink);
        rect(29, 11, 4, 12, "#4ea9c4");
        line(29, 12, 32, 15, cream); line(31, 11, 33, 13, "#dcfaff");
      }
      // Stern propulsion mounted cleanly behind the transom (x=0..8, zero overlap with hull liveries!)
      if (tier === 0) {
        rect(3, 13, 6, 8, ink); rect(4, 14, 4, 6, "#695c68"); rect(5, 15, 2, 4, "#9aa6b5");
      } else if (tier === 1) {
        for (const oy of [9, 19]) {
          rect(2, oy, 7, 6, ink); rect(3, oy + 1, 5, 4, "#94a3b8"); rect(4, oy + 2, 3, 2, "#d8e2ee");
          rect(1, oy + 2, 2, 2, gold);
        }
      } else if (tier === 2) {
        for (const oy of [8, 20]) {
          rect(1, oy, 8, 6, ink); rect(2, oy + 1, 6, 4, paint.trim); rect(3, oy + 2, 4, 2, "#2f3d52");
          rect(0, oy + 2, 2, 2, cream);
        }
      } else {
        // Tier 3 Jetstream twin recessed turbine pods + glowing cyan exhausts + sleek stern radio fin
        for (const oy of [7, 20]) {
          rect(2, oy, 9, 7, ink); rect(3, oy + 1, 7, 5, "#2b3952");
          rect(4, oy + 1, 5, 1, "#d4ee91"); rect(4, oy + 4, 4, 1, "#79f2e6");
          rect(0, oy + 2, 3, 3, "#79f2e6"); rect(0, oy + 3, 2, 1, cream);
        }
        rect(11, 15, 8, 4, ink); rect(12, 16, 6, 2, gold); rect(12, 16, 3, 2, cream);
      }
      // Bow spotlight lamp bezel
      rect(47, 14, 4, 6, ink); rect(48, 15, 3, 4, cream);
      return canvas;
    }

    // Car (`kind === "car"`): crisp 56x34 sculpted 2.5D cruiser with zero-collision tier/livery zones!
    oval(28, 18, 24, 12, tier === 3 ? "#79f2e644" : "#0e0c1faa");
    if (tier === 3 || design.id === "royal") {
      rect(10, 3, 38, 1, design.id === "royal" ? "#ffd16699" : "#d4ee9199");
      rect(10, 30, 38, 1, design.id === "royal" ? "#ffd16699" : "#d4ee9199");
    }
    // Exhaust pipes tucked cleanly inside rear bumper band (y=11..13 & 20..22, never swallowed by GT wing!)
    if (tier === 1) {
      rect(4, 11, 4, 3, "#b8c3d4"); rect(4, 20, 4, 3, "#b8c3d4");
      rect(3, 12, 2, 1, "#455166"); rect(3, 21, 2, 1, "#455166");
    } else if (tier === 2) {
      for (const py of [10, 13, 19, 22]) rect(3, py, 5, 2, "#dce4f0");
    } else if (tier === 3) {
      for (const py of [10, 20]) {
        rect(4, py, 5, 4, "#3b4559");
        rect(0, py, 4, 4, "#ff7d3b"); rect(0, py + 1, 3, 2, "#ffd166"); rect(1, py + 1, 1, 2, "#fff9cc");
      }
    }
    // Wheels with tire treads & alloy rims aligned cleanly inside fenders regardless of tier!
    const wheelW = 8, wheelH = tier >= 2 ? 4 : 3;
    const topWY = 6 - wheelH, botWY = 28;
    for (const wx of [13, 36]) {
      rect(wx, topWY, wheelW, wheelH + 1, ink);
      rect(wx, botWY - 1, wheelW, wheelH + 1, ink);
      if (tier >= 1) {
        rect(wx + 2, topWY + 1, 4, 1, "#cbd5e1");
        rect(wx + 2, botWY + wheelH - 2, 4, 1, "#cbd5e1");
      }
    }
    // Front lip splitter (tier 1+) extending cleanly past nose bumper
    if (tier >= 1) {
      rect(48, 7, 4, 20, ink);
      rect(49, 8, 2, 18, tier === 3 ? "#d4ee91" : paint.trim);
    }
    // Sculpted main chassis body (rounded corners, fender bevels, specular crest, shaded skirt)
    rect(7, 8, 42, 18, ink); rect(9, 6, 38, 22, ink);
    rect(8, 9, 40, 16, paint.body); rect(10, 7, 36, 20, paint.body);
    rect(10, 8, 36, 2, paint.trim);
    rect(11, 8, 34, 1, "#fff6df44");
    rect(10, 24, 36, 3, paint.shade);
    // Side wing mirrors matching paint body
    rect(30, 4, 3, 3, ink); rect(31, 5, 2, 2, paint.trim);
    rect(30, 27, 3, 3, ink); rect(31, 27, 2, 2, paint.shade);
    // Tier 2+ sculpted widebody side skirts between wheels
    if (tier >= 2) {
      rect(21, 5, 14, 2, ink); rect(22, 6, 12, 1, paint.trim);
      rect(21, 27, 14, 2, ink); rect(22, 27, 12, 1, paint.shade);
    }
    // Panel seam lines framing hood & trunk
    rect(34, 8, 1, 18, "#00000038"); rect(15, 8, 1, 18, "#00000038");

    // Liveries / designs placed on fender flanks, hood edges & trunk (strictly clear of center hood scoop!)
    if (design.id === "stripe") {
      rect(9, 13, 38, 2, cream); rect(9, 19, 38, 2, cream);
      rect(9, 15, 38, 1, "#00000028"); rect(9, 18, 38, 1, "#00000028");
    } else if (design.id === "flames") {
      for (const fy of [8, 24]) {
        rect(36, fy, 9, 2, "#ff6536"); rect(28, fy, 10, 2, "#ffad42");
        rect(20, fy + (fy === 8 ? 0 : 1), 9, 1, "#fff1a0");
      }
      // Nose flames wrapping left/right of center scoop
      rect(42, 9, 5, 3, "#ff7638"); rect(44, 10, 3, 2, "#ffe184");
      rect(42, 22, 5, 3, "#ff7638"); rect(44, 22, 3, 2, "#ffe184");
    } else if (design.id === "checker") {
      for (let cx = 10; cx < 46; cx += 4) {
        rect(cx, 8, 2, 2, (cx % 8 === 2) ? cream : ink);
        rect(cx + 2, 8, 2, 2, (cx % 8 === 2) ? ink : cream);
        rect(cx, 24, 2, 2, (cx % 8 === 2) ? ink : cream);
        rect(cx + 2, 24, 2, 2, (cx % 8 === 2) ? cream : ink);
      }
      rect(41, 16, 4, 2, gold); rect(42, 11, 2, 3, gold); rect(42, 20, 2, 3, gold);
    } else if (design.id === "royal") {
      // Side fender EQ bars + gold trim (visible even with Tier 3 supercharger!)
      for (const [bx, bc] of [[11, "#d4ee91"], [13, "#ff85bc"], [37, "#79d8f0"], [39, "#ffd166"], [41, "#d4ee91"]]) {
        rect(bx, 9, 1, 4, bc);
        rect(bx, 21, 1, 4, bc);
      }
      rect(9, 7, 38, 1, gold); rect(9, 26, 38, 1, gold);
    }

    // Cabin greenhouse, slanted windshield, rear window & painted roof
    rect(16, 8, 20, 18, ink);
    rect(17, 9, 18, 16, "#243b59");
    rect(29, 10, 5, 14, "#3b7699"); line(30, 10, 33, 14, "#92d7e8"); line(32, 10, 34, 12, cream);
    rect(17, 10, 3, 14, "#1a2f47");
    rect(20, 9, 9, 16, design.id === "royal" ? "#3b2354" : paint.trim);
    rect(21, 10, 7, 14, design.id === "royal" ? "#4c2c6b" : paint.body);
    rect(21, 10, 7, 2, "#fff6df44");
    if (design.id === "stripe") { rect(20, 13, 9, 2, cream); rect(20, 19, 9, 2, cream); }
    if (design.id === "royal") { rect(22, 13, 5, 8, gold); rect(23, 14, 3, 6, "#3b2354"); rect(24, 15, 1, 4, cream); }
    // Subtle rear-seat headrest hints behind windshield
    rect(28, 12, 1, 3, "#132033"); rect(28, 19, 1, 3, "#132033");

    // Center-hood scoop / supercharger (strictly inside y=13..21, clear of side liveries!)
    if (tier === 2) {
      rect(36, 13, 7, 8, ink); rect(37, 14, 5, 6, "#46556b"); rect(41, 14, 1, 6, cream);
      rect(37, 15, 3, 4, "#243042");
    } else if (tier === 3) {
      rect(35, 13, 9, 8, ink); rect(36, 14, 7, 6, "#313b4f");
      rect(38, 15, 4, 4, "#79f2e6"); rect(42, 14, 1, 6, cream);
      rect(36, 14, 1, 6, "#d4ee91");
    }
    // Rear wing / GT spoiler anchored cleanly on outer trunk corners (keeps exhaust pipes unobstructed!)
    if (tier === 1) {
      rect(8, 9, 2, 16, ink); rect(8, 10, 2, 14, paint.trim);
    } else if (tier === 2) {
      rect(7, 7, 3, 20, ink); rect(8, 8, 2, 18, gold);
      rect(7, 7, 3, 2, ink); rect(7, 25, 3, 2, ink);
    } else if (tier === 3) {
      rect(6, 4, 4, 26, ink); rect(7, 5, 2, 24, "#d4ee91");
      rect(5, 4, 6, 2, ink); rect(5, 28, 6, 2, ink);
      rect(6, 5, 4, 1, cream); rect(6, 28, 4, 1, cream);
    }
    // Projector headlights & glowing LED taillights
    for (const ly of [9, 21]) {
      rect(47, ly, 2, 4, cream); rect(46, ly + 1, 1, 2, "#b5f2ff");
      rect(7, ly, 2, 4, "#ff4f47"); rect(7, ly + 1, 1, 2, "#ffc2b8");
    }
    return canvas;
  }

  function vehicle(kind, color) {
    const {canvas,rect,oval,line}=painter(34,20);
    oval(17,12,16,7,"#110f2499");
    if(kind==="boat"){
      for(let i=0;i<3;i++) {
        rect(2+i,2+i,17,15-i*2,[ink,cream,color][i]);
        for(let x=0;x<14-i;x++){
          const r=Math.floor((7-i)*Math.sqrt(1-(x/(14-i))**2));
          rect(x+18,9-r,1,r*2+1,[ink,cream,color][i]);
        }
      }
      rect(0,6,4,7,ink);rect(1,7,2,3,"#745a63");
      rect(5,5,13,9,"#744145");rect(6,6,11,7,"#b77552");
      rect(9,6,1,7,ink);rect(14,6,1,7,ink);
      rect(17,5,5,9,ink);rect(18,6,3,7,"#5cabc2");line(18,7,20,9,cream);
      rect(25,8,3,3,cream);
    } else if (kind === "jammer") {
      // Boxy charcoal Dead Air Bureau Jammer Van with amber strobe & roof dish!
      for (const x of [6, 22]) rect(x, 1, 6, 17, ink);
      rect(2, 2, 30, 15, ink);
      rect(3, 3, 28, 13, "#2b2a36");
      rect(3, 3, 28, 2, color);
      rect(3, 14, 28, 2, color);
      rect(24, 5, 5, 9, "#3d4a5e"); line(25, 5, 28, 9, "#cfd6e0");
      rect(7, 5, 13, 9, "#1c1b26");
      oval(13, 9, 4, 4, "#616475"); oval(13, 9, 2, 2, color);
      rect(31, 4, 2, 3, cream); rect(31, 12, 2, 3, cream);
      rect(2, 5, 1, 3, "#ff685c"); rect(2, 11, 1, 3, "#ff685c");
    } else if (kind === "sweep") {
      // Charcoal Bureau Patrol Sweep Boat with spotlight bow!
      for (let i = 0; i < 3; i++) {
        rect(2 + i, 2 + i, 17, 15 - i * 2, [ink, "#5e6270", "#2a2b36"][i]);
        for (let x = 0; x < 14 - i; x++) {
          const r = Math.floor((7 - i) * Math.sqrt(1 - (x / (14 - i)) ** 2));
          rect(x + 18, 9 - r, 1, r * 2 + 1, [ink, "#5e6270", "#2a2b36"][i]);
        }
      }
      rect(5, 5, 14, 9, "#3a3c4a");
      rect(9, 6, 7, 7, ink); rect(10, 7, 5, 5, color);
      rect(20, 6, 5, 7, "#1e202b"); rect(25, 8, 4, 3, cream);
    } else if (kind === "bus") {
      for (const x of [7, 23]) rect(x, 1, 5, 17, ink);
      rect(1, 3, 32, 14, ink);
      rect(3, 3, 27, 13, "#945649");
      rect(3, 3, 27, 2, color);
      rect(3, 13, 28, 2, color);
      rect(28, 5, 4, 8, "#a3d7dd");
      for (let x = 5; x < 25; x += 6) {
        rect(x, 5, 5, 7, "#1e3049");
        rect(x, 5, 5, 2, "#d8b882");
      }
      rect(3, 5, 1, 7, "#e76563");
      rect(31, 4, 2, 3, cream);
      rect(31, 12, 2, 3, cream);
      line(10, 8, 22, 8, "#bb957e");
      rect(12, 7, 10, 3, "#29213a");
      rect(17, 5, 1, 7, "#ffe0a0");
    } else {
      for(const x of [6,22])rect(x,1,6,17,ink);
      rect(2,4,30,12,ink);rect(4,2,26,15,ink);
      rect(3,5,28,9,color);rect(5,3,24,13,color);
      rect(4,4,26,1,"#fff6ce88");rect(4,13,26,3,"#45193566");
      rect(8,4,15,11,ink);rect(9,5,13,9,"#294361");
      line(17,5,21,9,"#76b1ba");line(20,5,21,6,cream);
      rect(12,4,7,11,kind==="taxi"?gold:cream);
      if(kind==="taxi")rect(14,7,3,5,ink);
      if(kind==="van")rect(4,4,14,11,"#b5c3bb");
      for(const y of [5,11]){
        rect(29,y,2,3,cream);rect(3,y,2,3,"#fc554c");
      }
    }
    return canvas;
  }

  function lighthouse() {
    const {canvas,rect,oval,light}=painter(60,77);
    oval(32,69,24,6,"#0d112973");
    for(let i=0;i<46;i++){
      const r=7+Math.floor(i/7),red=Math.floor(i/9)%2;
      rect(30-r,22+i,2*r+1,1,ink);
      rect(31-r,22+i,2*r-1,1,red?"#c34852":"#ffdfac");
      rect(32,22+i,r-2,1,red?"#772a46":"#aa8989");
      rect(32-r,22+i,2,1,red?"#ff8d63":cream);
    }
    for(const y of [26,42,58]){
      rect(26,y,6,10,ink);rect(27,y+1,4,6,gold);rect(28,y+2,2,4,cream);
    }
    for(let i=0;i<3;i++) rect(17-i*2,67+i*2,27+i*4,2,i%2?"#ab7351":ink);
    rect(22,12,17,10,ink); rect(24,13,13,8,cream);
    rect(29,2,2,8,gold);oval(30,3,2,1,cream);
    for(let i=0;i<8;i++) rect(27-i,5+i,7+i*2,1,i%3?"#973955":"#c96153");
    rect(17,22,27,3,ink);rect(17,21,27,1,gold);
    for(let x=18;x<44;x+=4)rect(x,18,1,4,ink);
    rect(17,17,27,1,ink);light(30,18,22,"#ffdd6b88");
    return canvas;
  }

  function receiver(accent) {
    const {canvas,rect,oval}=painter(44,38);
    rect(2,21,40,15,ink);rect(4,19,36,15,"#98543f");
    rect(4,19,36,2,gold);rect(5,22,34,10,"#3d283f");
    for(const x of [11,33]){
      oval(x,27,5,5,ink);oval(x,27,4,4,"#696079");oval(x,27,3,3,ink);oval(x,27,1,1,accent);
    }
    rect(17,23,11,5,ink);rect(18,24,9,3,accent);rect(20,29,5,2,gold);
    rect(21,2,2,17,ink);rect(21,2,1,17,gold);
    rect(15,8,14,1,cream);rect(17,4,10,1,cream);rect(20,1,4,2,accent);
    return canvas;
  }

  function landmark(kind, accent) {
    const { canvas, rect, line, oval, light } = painter(60, 67);
    oval(31, 59, 26, 6, "#120e26a8");
    rect(7, 54, 46, 7, ink);
    rect(9, 54, 42, 3, "#ba8469");
    rect(13, 50, 34, 5, "#795260");
    rect(13, 50, 34, 1, cream);
    if (kind === "tube-crate") {
      rect(9, 29, 42, 24, ink);
      rect(11, 30, 38, 20, "#694358");
      rect(11, 30, 38, 3, accent);
      rect(13, 34, 6, 16, "#aa7383");
      rect(41, 34, 6, 16, "#aa7383");
      rect(23, 35, 14, 11, "#352740");
      rect(28, 36, 4, 7, cream);
      rect(27, 42, 6, 2, gold);
      light(30, 35, 18, accent + "55");
    } else if (kind === "market-stall") {
      rect(8, 28, 44, 25, ink);
      rect(10, 30, 40, 21, "#713d4c");
      rect(11, 37, 38, 13, "#a66455");
      rect(12, 47, 36, 2, gold);
      for (let i = 0; i < 7; i++) {
        const x = 7 + i * 7;
        rect(x, 15, 7, 15, i % 2 ? accent : cream);
        rect(x, 27, 7, 4, i % 2 ? "#44273f" : gold);
      }
      rect(7, 15, 49, 1, ink);
      for (const [x, color] of [[17,"#e8845a"],[24,"#8ebd72"],[31,"#f7c06d"],[39,"#be5b75"]]) {
        oval(x, 37, 4, 3, ink);
        oval(x, 36, 3, 2, color);
        rect(x - 1, 34, 2, 1, cream);
      }
      light(39, 30, 22, "#ffa25d55");
    } else if (kind === "lens" || kind === "scope") {
      rect(26, 27, 10, 25, ink);
      rect(28, 29, 6, 21, "#916367");
      oval(30, 26, 18, 15, ink);
      oval(30, 24, 16, 13, accent);
      oval(30, 24, 13, 10, "#314660");
      line(20, 22, 33, 15, "#ebf4dc", 2);
      line(24, 30, 38, 17, "#bbd3d6", 2);
      rect(26, 38, 8, 3, gold);
    } else if (kind === "chimes" || kind === "bell") {
      for (const x of [9, 47]) {
        rect(x, 16, 5, 36, ink);
        rect(x + 1, 17, 2, 33, gold);
      }
      rect(4, 12, 52, 6, ink);
      rect(6, 12, 48, 2, accent);
      const bells = kind === "bell" ? [[18, 31, 6], [30, 36, 11], [41, 29, 5]]
        : [[15, 30, 2], [22, 37, 3], [30, 42, 3], [38, 32, 3], [45, 25, 2]];
      for (const [x, y, w] of bells) {
        line(x, 18, x, y, cream);
        oval(x, y + 4, w, 6, "#a9654a");
        oval(x - 1, y + 3, w - 1, 5, gold);
        rect(x - w, y + 6, w * 2 + 1, 2, cream);
        rect(x, y + 8, 2, 4, gold);
      }
    } else if (kind === "beacon") {
      for (let y = 24; y < 52; y++) {
        const width = Math.floor(y / 4);
        rect(30 - width, y, width * 2, 1, ink);
        rect(31 - width, y, 10 + width, 1, y % 9 < 4 ? "#c4735b" : "#5c4556");
      }
      rect(19, 10, 22, 15, ink);
      rect(22, 13, 16, 9, accent);
      rect(25, 12, 9, 11, cream);
      for (let i = 0; i < 7; i++) rect(27 - i, 5 + i, i * 2 + 6, 1, "#aa6354");
      light(30, 18, 27, accent + "99");
    } else {
      rect(11, 24, 38, 27, ink);
      rect(13, 25, 34, 23, "#8f555e");
      rect(14, 26, 32, 18, "#4c394e");
      oval(27, 34, 11, 8, "#1b1a2e");
      oval(27, 33, 8, 6, accent);
      oval(27, 33, 6, 4, "#231e36");
      rect(26, 32, 3, 3, cream);
      line(41, 25, 47, 12, gold);
      rect(39, 38, 4, 3, cream);
    }
    return canvas;
  }

  // True hand-pixeled 32×32 transparent-background dialogue portraits (zero downsampling, zero backdrop!)
  function plotGrid(rows, pal) {
    const c = document.createElement("canvas");
    c.width = 32; c.height = 32;
    const g = c.getContext("2d");
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === "." || ch === " ") continue;
        const col = pal[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  function withHeadphones(canvas, color, cushion) {
    const g = canvas.getContext("2d");
    const block = (x, y, w, h, fill) => {
      g.fillStyle = fill;
      g.fillRect(x, y, w, h);
    };
    block(10, 3, 12, 3, ink);
    block(10, 3, 12, 1, color);
    for (const [x, side] of [[4, 1], [27, -1]]) {
      const at = (offset) => x + offset * side;
      block(Math.min(at(4), at(6)), 4, 3, 2, color);
      block(Math.min(at(2), at(4)), 5, 3, 2, color);
      block(Math.min(at(1), at(2)), 7, 2, 5, color);
      const left = side > 0 ? x : x - 5;
      block(left, 11, 6, 9, ink);
      block(left + 1, 12, 4, 7, cushion);
      block(at(1), 13, 1, 5, color);
      block(at(2), 13, 1, 2, "#fff3d4");
    }
    return canvas;
  }

  const crewPalettes = [
    { S: "#ffd4b4", s: "#d59379", B: "#ec929e", H: "#392431", J: "#67404b" },
    { S: "#d39a75", s: "#a8685e", B: "#db828c", H: "#241d34", J: "#4d3b5b" },
    { S: "#98604c", s: "#70433e", B: "#bc726e", H: "#241c27", J: "#483240" },
  ];
  const NAMED_SKINS = {
    dj:         { S: "#bd805d", s: "#87504c", B: "#db858b", H: "#242138" },
    hornblower: { S: "#f0b68d", s: "#d39068", B: "#f08f9b", H: "#2b4d6d" },
    fizz:       { S: "#f1be96", s: "#d69d75", B: "#ff90a6", H: "#6e4631" },
    vale:       { S: "#dfd0c8", s: "#bdaaa2", B: "#c89a9e", H: "#262632" },
    mute:       { S: "#d9cecb", s: "#b3a5a4", B: "#c49c9e", H: "#242636" },
    siren:      { S: "#b8c7dc", s: "#7b89a1", B: "#8ec5ff", H: "#1a2030" },
  };
  function crewVariantFor(speaker = "") {
    let variant = 0;
    for (const letter of String(speaker).toUpperCase()) {
      variant = (variant * 31 + letter.codePointAt(0)) % crewPalettes.length;
    }
    return variant;
  }
  function skinForSpeaker(speaker = "") {
    const s = String(speaker).toUpperCase();
    if (s.includes("VALE")) return NAMED_SKINS.vale;
    if (s.includes("SIREN")) return NAMED_SKINS.siren;
    if (s.includes("MUTE")) return NAMED_SKINS.mute;
    if (s.includes("STATIC")) return NAMED_SKINS.dj;
    if (s.includes("HORNBLOWER")) return NAMED_SKINS.hornblower;
    if (s.includes("FIZZ")) return NAMED_SKINS.fizz;
    return crewPalettes[crewVariantFor(s)];
  }

  function portrait(id, accent, crewVariant) {
    const K = "#191229", W = "#fffaf0", C = "#f6e3c2", G = "#ffd166", T = "#5ce1d6", t = "#1d5d6e", R = "#ff6b81";
    const A = accent || (
      id === "mute" ? "#e2e6f0" : id === "vale" ? "#ffbd59" : id === "siren" ? "#8ec5ff" :
      id === "dj" ? "#ff85bc" : id === "hornblower" ? "#ffd166" : id === "fizz" ? "#5ce1d6" :
      id === "scoobert" ? "#f5b17c" : id === "archive" ? "#81ded8" : "#8ee6a8"
    );

    if (id === "archive") {
      return plotGrid([
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "....KKKKKKKKKKKKKKKKKKKKKKKK....",
        "...KJJJJJJJJJJJJJJJJJJJJJJJJK...",
        "..KJWWWWWWWWWWWWWWWWWWWWWWWWJK..",
        "..KJWWRRRRRRRRRRRRRRRRRRRRWWJK..",
        "..KJWWRRRRRRRRRRRRRRRRRRRRWWJK..",
        "..KJWWTTTTTTTTTTTTTTTTTTTTWWJK..",
        "..KJWWWWWWWWWWWWWWWWWWWWWWWWJK..",
        "..KJWWWWKKKKKKKKKKKKKKKKWWWWJK..",
        "..KJWWWKWKCCKWWWWWWKCCKWKWWWJK..",
        "..KJWWWKWCWWKCWWWWKCWWKCKWWWJK..",
        "..KJWWWKWCWKKCWWWWCKKWKCKWWWJK..",
        "..KJWWWKWCWWKCWWWWKCWWKCKWWWJK..",
        "..KJWWWKWKCCKWWWWWWKCCKWKWWWJK..",
        "..KJWWWWKKKKKKKKKKKKKKKKWWWWJK..",
        "..KJjjjjjjjjjjjjjjjjjjjjjjjjJK..",
        "..KJjjjKKKKKjjjjjjjjKKKKKjjjJK..",
        "..KJjjKuuKuuKjjjjjjKuuKuuKjjJK..",
        "..KjjjjKKKKKKKKKKKKKKKKKKKKjjK..",
        "...KJJJJJJJJJJJJJJJJJJJJJJJJK...",
        "....KKKKKKKKKKKKKKKKKKKKKKKK....",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
      ], { K, W, C, R: "#ff85bc", T: "#79d8f0", J: "#392e54", j: "#251d3a", u: "#130f22" });
    }

    if (id === "scoobert") {
      return plotGrid([
        "................................",
        "................................",
        ".....KKK................KKK.....",
        "....KCCCK..............KCCCK....",
        "....KCPCKK............KKCPCK....",
        "...KCCPPCCKKKKKKKKKKKKCCPPCCK...",
        "...KCCPPCCCppCCCCCCppCCCPPCCK...",
        "...KCCPPCCCCppCCCCppCCCCPPCCK...",
        "...KCCCCCCCCCCpCCpCCCCCCCCCCK...",
        "...KCCCCCCCCCCppppCCCCCCCCCCK...",
        "...KCCCCCCCCCCCCCCCCCCCCCCCCK...",
        "..KCCCCCCCCCCCCCCCCCCCCCCCCCCK..",
        "..KCCCCCCCCCCCCCCCCCCCCCCCCCCK..",
        "..KCCCCCCKKKCCCCCCCCKKKCCCCCCK..",
        "..KCCCCCKWWKKCCCCCCKKWWKCCCCCK..",
        "..KCCCCCKKKWKCCCCCCKWKKKCCCCCK..",
        "..KCCCCCKKKKKCCCCCCKKKKKCCCCCK..",
        "..KCCBBCCCCCCCCppCCCCCCCCBBCCK..",
        "..KCCCCCCCCCCCPPPPCCCCCCCCCCCK..",
        "..KCCCCCCCCCCCCPPCCCCCCCCCCCCK..",
        "..KCCssCCCCCKKCKKCKKCCCCCssCCK..",
        "...KCCCCCCCCCCCCCCCKCCCCCCCCK...",
        "....KCCCCCCCCCCCCCCCCCCCCCCK....",
        ".....KKKCCCCCCCCCCCCCCCCKKK.....",
        ".......KRRRRRRRRRRRRRRRRK.......",
        "......KRRRRRRKKGGKKRRRRRRK......",
        ".....KCCCCCKKGGWWGGKKCCCCCK.....",
        "....KCCCCCCKGGKKKKGGKCCCCCCK....",
        "....KCCCCCCCKGGGGGGKCCCCCCCK....",
        "....KCCCCCCCCKKKKKKCCCCCCCCK....",
        "................................",
        "................................",
      ], { K, W, C: "#fff1d0", p: "#f2a16b", P: "#ff9db0", B: "#ffb4bd", s: "#a8826e", R: "#e0566b", G });
    }

    if (id === "siren") {
      return plotGrid([
        "................................",
        "................................",
        ".......KKK............KKK.......",
        "......KAAAK..........KAAAK......",
        ".......KKK............KKK.......",
        "........Ku............uK........",
        ".........Ku..KKKKKK..uK.........",
        "..........KKuuuuuuuuKK..........",
        "........KKuuUUUUUUUUuuKK........",
        ".......KuUWWWWWWWWWWUUuK........",
        "......KuUUUuuuuuuuuuuUUuK.......",
        "......KuUuuKKKKKKKKKKuuUK.......",
        ".....KKuUKKTTTTTTTTTTKKuKK......",
        "....KuuUKKTWWWWWWTTTTTKUuuK.....",
        "....KuuUKKTWWTTTTTTTTTKUuuK.....",
        "....KuuUKKTTTTTttttTTTKuuuK.....",
        "....KuuUKKTTTTTTTTTTTTKUuuK.....",
        ".....KKuUKKttttttttttKKuKK......",
        "......KuUuuKKKKKKKKKKuuUK.......",
        "......KuUUUUuuuuuuuuUUUuK.......",
        ".......KuUUuKuKuKuKuUUuK........",
        "........KKuUuKuKuKuKuKK.........",
        "..........KKuuuuuuuuKK..........",
        "........KKKKUUUUUUUUKKKK........",
        "......KKuuuUUUUUUUUUUuuuKK......",
        "....KKuuuuuGGGGGGGGGGuuuuuKK....",
        "...KuuuuuuuGKKGKKGKKGuuuuuuuK...",
        "...KuuuuuuuGGGGGGGGGGuuuuuuuK...",
        "...KuuuuuuuuuuuuuuuuuuuuuuuuK...",
        "...KuuuuuuuuuuuuuuuuuuuuuuuuK...",
        "................................",
        "................................",
      ], { K, W, A: "#8ec5ff", U: "#7b89a1", u: "#343c4f", T: "#6eb6ff", t: "#376fb0", G: "#ffbd59" });
    }

    if (id === "vale") {
      return plotGrid([
        "................................",
        "................................",
        "..........KKKKKKKKKKKK..........",
        "........KKJJJJJJJJJJJJKK........",
        ".......KJJJJJJJJJJJJJJJJK.......",
        "......KJJJJJJJJJJJJJJJJJJK......",
        "......KJJJJJJJJJJJJJJJJJJK......",
        "......KGGGGGGGGGGGGGGGGGGK......",
        "....KKKKKKKKKKKKKKKKKKKKKKKK....",
        "...KuuuuuuuuuuuuuuuuuuuuuuuuK...",
        "....KKKKKKKSSSSSSSSSSKKKKKKK....",
        "......KSSKKKKKKKKKKKKKKSSK......",
        "......KSKGGGGWWGGGGGGGGKSK......",
        "......KSKGGGGWGGGGGGGGGKSK......",
        "......KSKggggggGGGGGGGGKSK......",
        "......KSKKKKKKKKKKKKKKKKSK......",
        "......KSSSSSSSSSSSSSSSSSSK......",
        "......KSSsssssSSSSsssssSSK......",
        "......KSSSSSSSSSSSSSSSSSSK......",
        ".......KSSSSKKKKKKKKSSSSK.......",
        ".......KSSSKSssssssSKSSSK.......",
        "........KSSSSSSSSSSSSSSK........",
        ".........KKKssssssssKKK.........",
        "......KKJJJJKWWGGWWKJJJJKK......",
        "....KKJJJJjjKWWGGWWKjjJJJJKK....",
        "...KJJJJJjjjKWWGGWWKjjjJJJJJK...",
        "...KJJJJjjjjKWWGGWWKjjjjJJJJK...",
        "...KJJGJKjjjKWWGGWWKjjjKJJJJK...",
        "...KJJJJjKKjKWWGGWWKjKKjJJJJK...",
        "...KJJJJjjjjKWWGGWWKjjjjJJJJK...",
        "................................",
        "................................",
      ], { K, W, S: "#dfd0c8", s: "#bdaaa2", J: "#393947", j: "#262632", u: "#181822", G: "#ffbd59", g: "#d9922b" });
    }

    if (id === "mute") {
      return plotGrid([
        "................................",
        "..........KKKKKKKKKKKK..........",
        ".........KJJJJJJJJJJJJK.........",
        "........KJJJJJJJJJJJJJJK........",
        ".......KJJJJJJJJJJJJJJJJK.......",
        ".......KJJJJJJJJJJJJJJJJK.......",
        ".......KCCCCCCCCCCCCCCCCK.......",
        "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
        "..KuuuuuuuuuuuuuuuuuuuuuuuuuuK..",
        "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
        "......KuuSSSSSSSSSSSSSSuuK......",
        "......KSKKKKKKKKKKKKKKKKSK......",
        "......KSKWWWWWCCCCWWWWWKSSK.....",
        "......KSKWWWWCCCCCCWWWWKSSK.....",
        "......KSKKKKKKKKKKKKKKKKSK......",
        "......KSSSSSSSSSSSSSSSSSSK......",
        "......KSSsssssSSSSsssssSSK......",
        "......KSSSSSSSSSSSSSSSSSSK......",
        ".......KSSSSKKKKKKKKSSSSK.......",
        ".......KSSSSSSSSSSSSSSSSK.......",
        "........KSSSSSSSSSSSSSSK........",
        ".........KKKssssssssKKK.........",
        "......KKJJJJKWWuuWWKJJJJKK......",
        "....KKJJjjjjKWWuuWWKjjjjJJKK....",
        "...KJJjjjjjjKWWuuWWKjjjjjjJJK...",
        "...KJJjjjKjjKWWuuWWKjjKjjjJJK...",
        "...KJJGjjKjjKWWuuWWKjjKjjJJJK...",
        "...KJJjjjKjjKWWuuWWKjjKjjjJJK...",
        "...KJJjjjjjjKWWuuWWKjjjjjjJJK...",
        "...KJJjjjjjjKWWuuWWKjjjjjjJJK...",
        "................................",
        "................................",
      ], { K, W, C: "#cfd5e2", S: "#d9cecb", s: "#b3a5a4", J: "#242636", j: "#171926", u: "#4d5366", G: "#ffd166" });
    }

    if (id === "hornblower") {
      return plotGrid([
        "................................",
        "...........KKKKKKKKKK...........",
        ".........KKJJJJJJJJJJKK.........",
        "........KJJJjjjjjjjjJJJK........",
        ".......KJJJjjjGGGGjjjJJJK.......",
        ".......KJJJjjGGWWGGjjJJJK.......",
        ".......KJJJjjjGGGGjjjJJJK.......",
        "......KKGGGGGGGGGGGGGGGGKK......",
        ".....KKKKKKKKKKKKKKKKKKKKKK.....",
        ".....KuuuuuuuuuuuuuuuuuuuuK.....",
        "......KKKSSSSssssssSSSSKKK......",
        "......KSSSSSSSSSSSSSSSSSSK......",
        "......KSSSWKKSSSSSSWKKSSSK......",
        "......KSSSKKKSSSSSSKKKSSSK......",
        "......KSSSKKKSSSSSSKKKSSSK......",
        "......KSSBBSSSSSSSSSSBBSSK......",
        ".....KCCSSgggssssssgggSSCCK.....",
        ".....KCCggGGGGggggGGGGggCCK.....",
        ".....KCCCggKKrrrrrrKKggCCCK.....",
        "......KCCCCccKKKKKKccCCCCK......",
        ".......KCCCCCccccccCCCCCK.......",
        "........KKCCCCCCCCCCCCKK........",
        ".......KKJKKCCCCCCCCKKJKK.......",
        ".....KKJJJJKRRRRRRRRKJJJJKK.....",
        "....KJJJJGGJKKKKKKKKJGGJJJJK.KK.",
        "....KJJJJJJJRRRRRRRRJJJJJJJKKGGK",
        "...KJJJJJJJJKRRGGRRKJJJJJJKKGWWK",
        "...KJJJJjjjjKRRRRRRKjjjjJKKGGGGK",
        "...KJJJJjjjjKJJJJJJKjjjjKKGGGKK.",
        "...KJJJJjjjjKJJGGJJKjjjjGGKKK...",
        "................................",
        "................................",
      ], { K, W, C: "#f7ecd0", c: "#d8c7a3", S: "#f0b68d", s: "#d39068", B: "#f08f9b", G: "#ffd166", g: "#d99d3b", J: "#2b4d6d", j: "#1c354c", u: "#132333", R: "#d94f56", r: "#a8333a" });
    }

    if (id === "fizz") {
      return plotGrid([
        "................................",
        "................................",
        "..........KKKKKKKKKKKK..........",
        "........KKWWWWWWWWWWWWKK........",
        ".......KWWWWWWGGGGWWWWWWK.......",
        "......KWWWWWWGWWWWGWWWWWWK......",
        "......KWWWWWWGGGGGGWWWWWWK......",
        ".....KKttttttttttttttttttKK.....",
        ".....KttttttttttttttttttttK.....",
        "....KKKKKKKKKKKKKKKKKKKKKKKK....",
        "...KuuuuuuuuuuuuuuuuuuuuuuuuK...",
        "....KKKHHHKKKKKKKKKKKKHHHKKK....",
        ".....KHHSSSSSSSSSSSSSSSSHHK.....",
        ".....KHSSSSSSSSSSSSSSSSSSHK.....",
        ".....KKTTTTTTKKKKKKTTTTTTKK.....",
        "....KttTWWTttKSSSSKttTWWTttK....",
        "....KttTTTTttKKKKKKttTTTTttK....",
        "....KttTTTTttKSSSSKttTTTTttK....",
        ".....KKttttKKSSSSSSKKttttKK.....",
        ".....KSSBBSSSSssssSSSSBBSSK.....",
        "......KSSSSSSSSSSSSSSSSSSK......",
        ".......KSSSSKKCCCCKKSSSSK.......",
        "........KSSSSKKKKKKSSSSK........",
        ".........KKKssssssssKKK.........",
        "......KKTTGGGGKWWKGGGGTTKK......",
        "....KKTTTTTGGGKWWKGGGTTTTTKK....",
        "...KTTTTTTTGGKWWWWKGTTTTTTTK....",
        "...KTTTTTTTtGKWWWWKGtTTTTTTK....",
        "...KTTTTTTttKWWWWWWKttTTTTTK....",
        "...KTTTTTTttKWWWWWWKttTTTTTK....",
        "................................",
        "................................",
      ], { K, W, C: "#fff5de", S: "#f1be96", s: "#d69d75", B: "#ff90a6", H: "#6e4631", G: "#ffd166", T: "#2fc0b8", t: "#1d5d6e", u: "#13293d" });
    }

    if (id === "dj") {
      const studio = plotGrid([
        "................................",
        "................................",
        "................................",
        "................................",
        "...........HHHHHHHHH............",
        "..........HHVVVVHHHHHH..........",
        ".........HHVVVVVVHHHHHH.........",
        "........HHHVVVHVVHHHHHHH........",
        "........HHHHHHVVVHHHHHHH........",
        "........HHSHHHHHSSHHHHHH........",
        "........HHSSHHHSSSSSHHHH........",
        "........HKTTTTTTTTTTTTKH........",
        "........HKGGTTTTTGGTTTKH........",
        "........HKTTTTDDTTTTTTKH........",
        "........HSSSTSSSSSSTSSSH........",
        "........HSSBBSSsSSBBSSSH........",
        "........HSSSSSssSSSSSSSH........",
        "........HSSSSSWWSSSSSSSH........",
        "........HHSSSSKKKSSSSSHH........",
        ".........HHSSSSSSSSSSHH.........",
        "..........HHssSSSSssHH..........",
        "..........KKsssssssKK...........",
        ".........KKMMsSSssMMKK..........",
        "......KKMMMMKKPCCPKKMMMMKK......",
        "....KKMMMMMMPPCCCCPPMMMMMMKK....",
        "....KMMMmMMMMPCCCCPMMMMmMMMK....",
        "....KMMmMMMMMPCTTCPMMMMMmMMK....",
        "....KMmMMmmMMPCTTCPMMmmMMmMK....",
        "....KMMmmMMMMPCCCCPMMMmmMMMK....",
        "....KKKKKKKKKKKKKKKKKKKKKKKK....",
        "................................",
        "................................",
      ], { K, S: "#bd805d", s: "#87504c", B: "#db858b", H: "#242138",
        V: "#685077", T: "#42627f", G: "#ffda87", D: "#2d3d60", W: "#fff3d4",
        M: "#8a3170", m: "#572954", P: "#ff85bc", C: "#272842" });
      return withHeadphones(studio, "#ffc888", "#4a375e");
    }

    const crew = plotGrid([
      "................................",
      "................................",
      "................................",
      "................................",
      "...........HHHHHHHHH............",
      "..........HHJJJJHHHHHH..........",
      ".........HHJJJJJJHHHHHH.........",
      ".........HHJJHHJJHHHHHH.........",
      ".........HHHHJJHHHHHHHH.........",
      ".........HHHSSHHSSSHHHH.........",
      ".........HHSSSSSSSSSSHH.........",
      "........HSSSSSSSSSSSSSSH........",
      ".........HSSEESSSSEESSH.........",
      ".........HSWESSSSWESSH..........",
      ".........HSWESSsSWESSH..........",
      ".........HBSSSSsSSSSBH..........",
      ".........HSSSSssSSSSSH..........",
      ".........HSSSSSSSSSSSH..........",
      "..........HSsSSKKSSSSH..........",
      "..........HSSSSSSSSSSH..........",
      "...........HHssSSssHH...........",
      "..........KKsssssssKK...........",
      ".........KKLLsSSssLLKK..........",
      ".......KKLLLLKAAccKLLLLKK.......",
      ".....KKLLLLLLKAaccKLLLLLLKK.....",
      "....KLLLLLLlKAaccAKlLLLLLLK.....",
      "....KLLLLLllKAAcAAKllLLLLLK.....",
      "....KLLLLlllKAAccAKlllLLLLK.....",
      "....KLLLllllKccccccKllllLLLK....",
      "....KKKKKKKKKKKKKKKKKKKKKKKK....",
      "................................",
      "................................",
    ], { ...crewPalettes[crewVariant], K, W: "#fff4df", E: "#281b29",
      A, a: "#546375", L: "#526780", l: "#2c3d56", c: "#d4c8b7" });
    return withHeadphones(crew, A, "#474155");
  }

  function inspector() {
    const { canvas, rect } = painter(27, 34);
    // Coat, silver badge, and the visor from Mute's portrait.
    rect(5, 17, 17, 13, ink);
    rect(7, 17, 13, 11, "#454559");
    rect(7, 19, 4, 8, "#2a293e");
    rect(16, 18, 4, 9, "#2a293e");
    rect(4, 20, 4, 8, ink);
    rect(20, 20, 4, 8, ink);
    rect(5, 21, 2, 5, "#6a6875");
    rect(21, 21, 2, 5, "#6a6875");
    rect(11, 19, 5, 9, "#ece1d5");
    rect(13, 21, 2, 7, "#8a5264");
    rect(8, 20, 2, 2, "#ffd166");
    rect(7, 28, 6, 4, ink);
    rect(15, 28, 6, 4, ink);
    rect(7, 29, 5, 1, "#686477");
    rect(15, 29, 5, 1, "#686477");
    rect(7, 7, 13, 12, ink);
    rect(8, 8, 11, 9, "#d9cecb");
    rect(8, 14, 11, 3, "#b3a5a4");
    rect(9, 10, 9, 4, "#27283b");
    rect(10, 11, 7, 1, "#bfccda");
    rect(14, 11, 3, 1, "#fbf6e7");
    rect(8, 2, 12, 5, ink);
    rect(9, 2, 10, 4, "#454657");
    rect(9, 5, 10, 2, "#b9bed0");
    rect(4, 7, 20, 3, ink);
    rect(5, 7, 18, 1, "#676679");
    return canvas;
  }

  function cargoShip() {
    const { canvas, rect, line } = painter(112, 210, 418);
    // Large heavy-lift ocean freighter: stepped hull, 4-row stacked containers, twin cranes, bridge & helipad!
    rect(18, 12, 76, 188, "#0e0c1d");
    rect(22, 8, 68, 186, "#1b2234");
    rect(28, 4, 56, 186, "#273549");
    rect(36, 0, 40, 186, "#34495c");
    // Hull draft & sunlit port rail
    rect(22, 20, 4, 158, "#70a3ad");
    rect(86, 20, 4, 158, "#0d1826");
    rect(28, 12, 56, 166, "#8c674f");
    rect(31, 16, 50, 158, "#c2925e");
    // Bow rust stripe & anchor deck markings
    rect(39, 4, 34, 4, "#e06d53");
    rect(46, 10, 20, 2, "#ffe5a3");
    // 4 rows x 4 columns of ribbed shipping containers
    const boxes = [
      "#a55155", "#4d7180", "#d08a49", "#76618e",
      "#4f8278", "#ba6255", "#4b657c", "#c49a5a",
      "#657c91", "#c96f4d", "#457d8a", "#8d6386",
      "#5b8c6e", "#a55863", "#506a91", "#d49a52",
    ];
    for (let i = 0; i < boxes.length; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const x = 33 + col * 12, y = 24 + row * 28;
      rect(x - 1, y - 1, 11, 24, "#1e192a");
      rect(x, y, 9, 22, boxes[i]);
      rect(x + 1, y + 2, 1, 18, "#ffffff3d");
      for (let rib = 5; rib < 20; rib += 5) rect(x + 1, y + rib, 7, 1, "#1e192a66");
    }
    // Twin yellow cargo gantry cranes midship
    for (const cy of [52, 108]) {
      rect(26, cy, 60, 5, "#1d1828");
      rect(27, cy + 1, 58, 3, "#f0bd59");
      rect(53, cy - 3, 6, 10, "#ffd885");
    }
    // Stacked superstructure bridge & lit wheelhouse windows
    rect(32, 140, 48, 28, "#182132");
    rect(35, 143, 42, 22, "#2a384e");
    rect(37, 145, 38, 12, "#d8d1c2");
    rect(39, 147, 34, 6, "#4d7894");
    for (let wx = 41; wx <= 67; wx += 6) rect(wx, 148, 4, 4, "#ffe29a");
    // Funnel stacks & radar mast
    rect(48, 159, 16, 10, "#b84f48");
    rect(50, 161, 12, 4, "#ffbd59");
    rect(55, 136, 2, 10, "#c8d0df");
    // Stern helipad ring
    rect(42, 174, 28, 16, "#2c3648");
    rect(46, 176, 20, 12, "#3a495c");
    rect(51, 178, 2, 8, "#ffd166"); rect(59, 178, 2, 8, "#ffd166"); rect(51, 181, 10, 2, "#ffd166");
    // Mooring hawser fairleads
    line(27, 184, 20, 196, "#d8b67f", 2); line(85, 184, 92, 196, "#d8b67f", 2);
    return canvas;
  }

  const sprites = new Map();
  function cached(key,paint) {
    if(!sprites.has(key)) sprites.set(key,paint());
    return sprites.get(key);
  }
  function cachedPortrait(id, accent, speaker = "") {
    const variant = id === "crew" ? crewVariantFor(speaker) : 0;
    return cached(`px32:${id}:${accent || ""}:${variant}`, () => portrait(id, accent, variant));
  }

  window.CityArt = {
    skyline, stone, building, VEHICLE_CATALOG,
    portrait: cachedPortrait,
    skinForSpeaker,
    inspector: () => cached("inspector-world", inspector),
    vehicle:(kind,color) => cached(kind+color,()=>vehicle(kind,color)),
    customVehicle: (kind, o = {}) => {
      const key = `cv:${kind}:${o.tier || 0}:${o.paint || ""}:${o.design || ""}`;
      return cached(key, () => customVehicle(kind, o));
    },
    landmark:(kind, color) => cached(kind+color, () => landmark(kind, color)),
    receiver:color => cached("radio"+color,()=>receiver(color)),
    lighthouse: () => cached("lighthouse",lighthouse),
    cargoShip: () => cached("west-cargo-ship", cargoShip),
    tower: () => cached("spire",spire),
    tree: (kind,i) => cached(kind+i,()=>tree(kind,i)),
    person(o,phase,back) {
      const key=[o.coat,o.hair,o.skin||"",o.skinShade||"",o.blush||"",o.accent,o.headphones,o.umbrella,phase,back].join("/");
      return cached(key,()=>person(o,phase,back));
    },
  };
})();
