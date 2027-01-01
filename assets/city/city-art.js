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
    if (kind === "pine") {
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
    const skin = "#ffd3a6", shade = "#c37766", hair = o.hair;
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
      rect(7,15,2,1,"#f4917e"); rect(15,15,2,1,"#f4917e");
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
      const glassDark="#141d33", glassMid="#1f3152", glassHi="#355582";
      // Deep drop shadow grounding the skyscraper base
      rect(7,wall+6,w+5,h+2,"#0a091cb0");
      // Main glass curtain-wall shaft
      rect(0,h,w,wall,ink);
      rect(1,h,w-2,wall-2,glassDark);
      // Subtle vertical steel curtain mullions & sky reflection diagonal streaks
      for(let x=2;x<w-2;x+=7) {
        rect(x,h+1,5,wall-3,(x%14===2)?glassMid:glassDark);
        rect(x,h+1,1,wall-3,"#5e82ad55");
      }
      for(let i=0;i<5;i++){
        const sx=6+rnd(Math.max(8,w-24));
        for(let y=h+2;y<base-12;y+=3) rect(sx+Math.floor((y-h)*0.22),y,3,2,"#86b8e024");
      }
      // Illuminated office window bands + dark moody floors
      for(let y=h+5;y<base-18;y+=6){
        const bandLit=rnd(5)>0;
        for(let x=4;x<w-8;x+=8){
          const lit=bandLit && rnd(4)>0;
          const col=lit?(rnd(6)===0?accent:rnd(3)===0?"#ffefc2":"#7ec8e8"):"#101728";
          rect(x,y,5,3,col);
          if(lit && rnd(4)===0) light(x+2,y+1,9,accent+"44");
        }
      }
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
      // Setback glass crown roof terrace
      rect(-2,0,w+4,h+2,ink);
      rect(0,1,w,h-1,"#1e2944");
      rect(2,3,w-4,h-5,glassMid);
      rect(-2,h-2,w+4,3,ink); rect(-1,h-1,w+2,1,accent);
      rect(-2,0,w+4,2,accent);
      // Recessed mechanical penthouse + illuminated skylight OR rooftop helipad
      const pw=Math.max(20,Math.floor(w*0.58)), ph=Math.max(12,Math.floor(h*0.46));
      const px=Math.floor((w-pw)/2), py=Math.floor((h-ph)/2);
      rect(px-1,py-1,pw+2,ph+2,ink); rect(px,py,pw,ph,"#172138");
      rect(px+2,py+2,pw-4,ph-4,"#273859");
      for(let x=px+5;x<px+pw-6;x+=8) rect(x,py+4,4,ph-8,glassHi);
      if (w >= 96 && h >= 58) {
        // Stylized rooftop helipad circle with soft H mark
        const hx=px+pw+Math.min(18,Math.floor((w-px-pw)/2));
        if (hx+12<w) {
          const hy=Math.floor(h/2);
          oval(hx,hy,9,9,ink); oval(hx,hy,8,8,"#2b344d");
          rect(hx-3,hy-3,1,7,cream); rect(hx+2,hy-3,1,7,cream); rect(hx-3,hy,6,1,cream);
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
    const colors=[
      ["#292340","#433e62","#686087","#9b94ae"],
      ["#392138","#773849","#ae5856","#e98e69"],
      ["#182139","#23505e","#387782","#6eb3ab"],
      ["#2a1e33","#53374c","#8b5766","#c98277"]
    ];
    const roof=colors[b.kind==="ramen"?1:b.kind==="arcade"?2:rnd(4)];
    rect(5,wall+5,w+4,h+1,"#0d0b20a6");
    rect(0,h,w,wall,ink);
    rect(1,h,w-2,wall-3,"#604051");
    for(let y=h+1;y<base-4;y+=4) for(let x=2+(y%8);x<w-10;x+=10)
      rect(x,y,9,3,["#80505a","#704755","#52364c"][rnd(3)]);
    for(let x=2;x<w-3;x+=14){
      rect(x,h,2,wall-2,"#321f38"); rect(x,h,1,wall-2,"#b2735b");
    }
    for(let x=6;x<w-12;x+=14){
      const lit = shop || rnd(4)>0, y=base-14;
      rect(x-1,y-1,10,13,ink); rect(x,y,8,10,lit?"#ec8652":"#28344e");
      rect(x,y+1,8,6,lit?cream:"#385070");
      rect(x+3,y,1,10,"#4c2536"); rect(x,y+4,8,1,"#4c2536");
      rect(x-2,y+11,12,1,"#d89570");
      if(lit) light(x+4,y+3,14,"#ffb54755");
      if(wall>=32) {
        rect(x-1,h+5,10,9,ink); rect(x,h+6,8,6,rnd(3)?gold:"#38425c");
        rect(x+3,h+6,2,6,ink);
      }
    }
    rect(mid-7,base-17,14,18,ink); rect(mid-5,base-15,10,15,"#63374a");
    rect(mid-4,base-14,8,8,shop?cream:"#bd714e"); rect(mid,base-15,1,14,ink);
    rect(mid-10,base,20,2,"#c89779"); rect(mid-12,base+2,24,2,"#715163");
    light(mid,base+3,27,shop?"#ffbd5659":"#ff8b4338");
    if(shop) for(let x=1;x<w-5;x+=5) {
      rect(x,base-20,5,5,(x%10===1)?b.accent:"#ffe0aa");
      rect(x,base-17,5,3,"#5c294977"); rect(x,base-14,5,1,ink);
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
        rect(x-7,y-5,15,11,ink); rect(x-5,y-4,11,8,"#b66c5e");
        rect(x-3,y-3,7,6,rnd(3)?cream:"#475a74"); rect(x,y-3,1,6,ink);
        for(let i=0;i<9;i++)rect(x-i,y-13+i,2*i+1,2,roof[0]);
        line(x-9,y-4,x,y-13,roof[3]); line(x,y-13,x+9,y-4,roof[3]);
        rect(x-8,y+5,17,1,gold);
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
    const { canvas, rect, oval, line } = painter(42, 26);

    if (kind === "boat") {
      // Soft hull water shadow
      oval(21, 15, 19, 8, "#0c152888");
      // Tier 2+: swept hydrofoil side wings under the midship hull
      if (tier >= 2) {
        rect(14, 1, 10, 4, ink); rect(15, 2, 8, 2, tier === 3 ? "#d4ee91" : paint.trim);
        rect(14, 21, 10, 4, ink); rect(15, 22, 8, 2, tier === 3 ? "#d4ee91" : paint.trim);
        rect(18, 4, 3, 2, "#8c9bb0"); rect(18, 20, 3, 2, "#8c9bb0");
      }
      // Tapered outer hull + inner painted hull (3-layer outline/trim/paint)
      for (let i = 0; i < 3; i++) {
        rect(5 + i, 5 + i, 18, 16 - i * 2, [ink, i === 1 ? paint.trim : paint.body, paint.body][i]);
        for (let x = 0; x < 16 - i; x++) {
          const r = Math.floor((8 - i) * Math.sqrt(1 - (x / (16 - i)) ** 2));
          rect(x + 22, 13 - r, 1, r * 2, [ink, paint.trim, paint.body][i]);
        }
      }
      // Lower hull shadow band
      rect(7, 15, 16, 3, paint.shade);
      for (let x = 0; x < 11; x++) {
        const r = Math.floor(6 * Math.sqrt(1 - (x / 11) ** 2));
        if (r > 3) rect(x + 22, 14 + Math.max(0, r - 4), 1, 2, paint.shade);
      }
      // Cedar deck
      rect(8, 8, 15, 10, "#744145");
      rect(9, 9, 13, 8, design.id === "royal" ? "#3a284c" : "#b97954");
      if (design.id !== "royal") {
        rect(12, 9, 1, 8, "#8c5338"); rect(17, 9, 1, 8, "#8c5338");
      }
      // Designs / liveries
      if (design.id === "stripe") {
        rect(9, 12, 24, 2, cream);
      } else if (design.id === "waves") {
        line(11, 7, 18, 7, cream); line(15, 7, 23, 6, "#81ded8");
        line(11, 18, 18, 18, cream); line(15, 18, 23, 19, "#81ded8");
        rect(25, 11, 5, 4, "#81ded8"); rect(27, 12, 4, 2, cream);
      } else if (design.id === "compass") {
        rect(25, 12, 7, 2, gold); rect(28, 9, 2, 8, gold);
        rect(27, 11, 4, 4, cream); rect(28, 12, 2, 2, paint.shade);
        rect(9, 9, 13, 1, gold); rect(9, 16, 13, 1, gold);
      } else if (design.id === "royal") {
        for (const [bx, bh, bc] of [[10, 6, "#d4ee91"], [12, 4, "#ff85bc"], [14, 6, "#79d8f0"], [16, 5, "#ffd166"], [18, 6, "#d4ee91"]]) {
          rect(bx, 13 - Math.floor(bh / 2), 1, bh, bc);
        }
        rect(26, 10, 5, 6, gold); rect(27, 11, 3, 4, cream); rect(29, 12, 4, 2, gold);
        rect(8, 7, 16, 1, gold); rect(8, 18, 16, 1, gold);
      }
      // Tier 1+: brass bow rail
      if (tier >= 1) {
        line(24, 7, 34, 10, gold); line(24, 18, 34, 15, gold);
        rect(34, 11, 2, 4, gold);
      }
      // Windshield / Tier 2+ sleek canopy
      if (tier >= 2) {
        rect(20, 7, 8, 12, ink); rect(21, 8, 6, 10, "#4ea9c4");
        line(21, 9, 25, 13, cream); line(23, 8, 26, 11, "#d8f8ff");
      } else {
        rect(21, 8, 5, 10, ink); rect(22, 9, 3, 8, "#5cabc2"); line(22, 10, 24, 12, cream);
      }
      // Stern propulsion by tier
      if (tier === 0) {
        rect(2, 10, 4, 6, ink); rect(3, 11, 2, 4, "#745a63");
      } else if (tier === 1) {
        for (const oy of [7, 14]) { rect(1, oy, 5, 5, ink); rect(2, oy + 1, 3, 3, "#a8b3c2"); rect(0, oy + 2, 2, 1, gold); }
      } else if (tier === 2) {
        for (const oy of [6, 15]) { rect(1, oy, 5, 5, ink); rect(2, oy + 1, 3, 3, paint.trim); rect(0, oy + 2, 2, 1, cream); }
      } else {
        // Tier 3 Jetstream twin turbine pods + glowing cyan exhaust nozzles + gold radio fin!
        for (const oy of [5, 15]) {
          rect(1, oy, 7, 6, ink); rect(2, oy + 1, 5, 4, "#34445c");
          rect(2, oy + 1, 4, 1, "#d4ee91");
          rect(0, oy + 2, 2, 2, "#79f2e6");
        }
        rect(11, 12, 6, 2, gold); rect(11, 12, 3, 2, cream);
      }
      // Bow spotlight lamp
      rect(33, 11, 3, 4, cream);
      return canvas;
    }

    // Car (`kind === "car"`): 42×26 crisp top-down 2.5D cruiser with visual tier & livery mods!
    oval(21, 14, 18, 9, tier === 3 ? "#79f2e650" : "#110f2499");
    if (tier === 3 || design.id === "royal") {
      rect(6, 3, 30, 1, design.id === "royal" ? "#ffd16688" : "#d4ee9188");
      rect(6, 22, 30, 1, design.id === "royal" ? "#ffd16688" : "#d4ee9188");
    }
    // Wheels (wider on tier 2+)
    const wheelH = tier >= 2 ? 4 : 3;
    for (const wx of [10, 27]) {
      rect(wx, 4 - (wheelH - 3), 6, wheelH, ink);
      rect(wx, 19, 6, wheelH, ink);
      if (tier >= 1) { rect(wx + 2, 4, 2, 1, paint.trim); rect(wx + 2, 21, 2, 1, paint.trim); }
    }
    // Exhaust pipes sticking out rear (left edge x=1..4)
    if (tier === 1) {
      rect(2, 8, 3, 2, "#c8d0dc"); rect(2, 16, 3, 2, "#c8d0dc");
    } else if (tier === 2) {
      for (const py of [7, 10, 14, 17]) rect(1, py, 4, 2, "#dce4f0");
    } else if (tier === 3) {
      for (const py of [7, 16]) {
        rect(2, py, 4, 3, "#505a6e"); rect(0, py, 3, 3, "#ff914d"); rect(0, py + 1, 2, 1, "#fff6b8");
      }
    }
    // Front lip splitter (tier 1+)
    if (tier >= 1) rect(35, 6, 3, 14, tier === 3 ? "#d4ee91" : paint.trim);
    // Main chassis body
    rect(5, 6, 32, 14, ink); rect(7, 4, 28, 18, ink);
    rect(6, 7, 30, 12, paint.body); rect(8, 5, 26, 16, paint.body);
    rect(7, 6, 28, 2, paint.trim);
    rect(7, 18, 28, 3, paint.shade);
    // Tier 2+ sculpted side skirts
    if (tier >= 2) {
      rect(13, 4, 14, 2, paint.shade); rect(13, 20, 14, 2, paint.shade);
    }
    // Designs / liveries
    if (design.id === "stripe") {
      rect(7, 10, 28, 2, cream); rect(7, 14, 28, 2, cream);
    } else if (design.id === "flames") {
      for (const fy of [6, 18]) {
        rect(22, fy, 8, 2, "#ff6b3d"); rect(16, fy, 7, 2, "#ffb347");
        rect(11, fy, 6, 1, "#fff2a6");
      }
      rect(29, 10, 5, 6, "#ff7d40"); rect(31, 11, 4, 4, "#ffe28a");
    } else if (design.id === "checker") {
      for (let cx = 7; cx < 34; cx += 3) {
        rect(cx, 6, 2, 2, (cx % 6 === 1) ? cream : ink);
        rect(cx, 18, 2, 2, (cx % 6 === 1) ? ink : cream);
      }
      rect(29, 12, 5, 2, gold); rect(31, 10, 2, 6, gold);
    } else if (design.id === "royal") {
      for (const [bx, bh, bc] of [[8, 6, "#d4ee91"], [10, 8, "#ff85bc"], [12, 6, "#79d8f0"], [29, 6, "#ffd166"], [31, 8, "#d4ee91"]]) {
        rect(bx, 13 - Math.floor(bh / 2), 1, bh, bc);
      }
      rect(7, 5, 28, 1, gold); rect(7, 20, 28, 1, gold);
    }
    // Cabin / windshield / roof
    rect(12, 6, 16, 14, ink);
    rect(13, 7, 14, 12, "#294361");
    line(22, 7, 26, 11, "#79c2d0"); line(24, 7, 26, 9, cream);
    rect(16, 7, 7, 12, design.id === "royal" ? "#3b2354" : paint.trim);
    if (design.id === "stripe") { rect(16, 10, 7, 2, cream); rect(16, 14, 7, 2, cream); }
    if (design.id === "royal") { rect(18, 10, 3, 6, gold); rect(19, 11, 2, 4, cream); }
    // Hood scoop / supercharger (tier 2+)
    if (tier === 2) {
      rect(28, 10, 5, 6, ink); rect(29, 11, 3, 4, "#4b5a70"); rect(32, 11, 1, 4, cream);
    } else if (tier === 3) {
      rect(27, 9, 6, 8, ink); rect(28, 10, 4, 6, "#3a4559");
      rect(29, 11, 3, 4, "#79f2e6"); rect(32, 11, 1, 4, cream);
    }
    // Rear wing / spoiler (tier 1 lip, tier 2 wing, tier 3 wide GT wing!)
    if (tier === 1) {
      rect(5, 7, 2, 12, ink); rect(5, 8, 2, 10, paint.trim);
    } else if (tier === 2) {
      rect(4, 5, 3, 16, ink); rect(5, 6, 2, 14, gold);
    } else if (tier === 3) {
      rect(3, 3, 4, 20, ink); rect(4, 4, 2, 18, "#d4ee91");
      rect(3, 3, 4, 2, ink); rect(3, 21, 4, 2, ink);
    }
    // Headlights & taillights
    for (const ly of [7, 16]) { rect(35, ly, 2, 3, cream); rect(5, ly, 2, 3, "#ff554c"); }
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
        ".............KKKKKK.............",
        "............KWWWWWWK............",
        "............KWWWWWWK............",
        "..........KKKGGGGGGKKK..........",
        "........KKGGGGGGGGGGGGKK........",
        ".......KGGGGGggggggggGGGK.......",
        "......KGGGGggggggggggggGGK......",
        ".....KKGGGGGGGGGGGGGGGGGGKK.....",
        ".....KGGGggggGGGGggggGGGGGK.....",
        ".....KGGGGGGGGGGGGGGGGGGGGK.....",
        "......KKKKKKKKKKKKKKKKKKKK......",
        "......KSSCSSSSSSSSSSSSCSSK......",
        "......KSSsKKSSSSSSSSKKsSSK......",
        "......KSSKWKSSSSSSSSKWKSSK......",
        "......KSSKKKSSSSSSSSKKKSSK......",
        ".....KCCCBBBBSSssSSBBBBCCCK.....",
        ".....KCCCCCCCCCCCCCCCCCCCCK.....",
        ".....KCCCCCCCWWWWWWCCCCCCCK.....",
        ".....KCCCCCCCKKKKKKCCCCCCCK.....",
        "......KCCCCCCCCCCCCCCCCCCK......",
        ".......KCCCCCCCCCCCCCCCCK.......",
        "........KKCCCCCCCCCCCCKK........",
        "......KKJKKCCCCCCCCCCKKJKK..KKK.",
        "....KKJJJJKRRRRRRRRRRKJJJJKGGGGK",
        "...KJJJJJJKRRRRRRRRRRKJJJJKGWWGK",
        "...KJJJJJJJKKKKKKKKKKJJJJJKKGGK.",
        "...KJJJJJJJJJJJJJJJJJJJJJKKGGK..",
        "...KJJJJjjjjJJJJJJJJjjjjKGGKK...",
        "...KJJJJjjjjJJJJJJJJjjjjGGK.....",
        "................................",
        "................................",
      ], { K, W, C: "#f0d49e", S: "#eab088", s: "#cf8f69", B: "#e88b98", G: "#ffd166", g: "#d99d3b", J: "#2d4c66", j: "#1d354a", R: "#e05b5b" });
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

  const sprites = new Map();
  function cached(key,paint) {
    if(!sprites.has(key)) sprites.set(key,paint());
    return sprites.get(key);
  }
  function cachedPortrait(id, accent, speaker = "") {
    let variant = 0;
    if (id === "crew") {
      for (const letter of speaker.toUpperCase()) {
        variant = (variant * 31 + letter.codePointAt(0)) % crewPalettes.length;
      }
    }
    return cached(`px32:${id}:${accent || ""}:${variant}`, () => portrait(id, accent, variant));
  }

  window.CityArt = {
    skyline, stone, building, VEHICLE_CATALOG,
    portrait: cachedPortrait,
    vehicle:(kind,color) => cached(kind+color,()=>vehicle(kind,color)),
    customVehicle: (kind, o = {}) => {
      const key = `cv:${kind}:${o.tier || 0}:${o.paint || ""}:${o.design || ""}`;
      return cached(key, () => customVehicle(kind, o));
    },
    landmark:(kind, color) => cached(kind+color, () => landmark(kind, color)),
    receiver:color => cached("radio"+color,()=>receiver(color)),
    lighthouse: () => cached("lighthouse",lighthouse),
    tower: () => cached("spire",spire),
    tree: (kind,i) => cached(kind+i,()=>tree(kind,i)),
    person(o,phase,back) {
      const key=[o.coat,o.hair,o.accent,o.headphones,o.umbrella,phase,back].join("/");
      return cached(key,()=>person(o,phase,back));
    },
  };
})();
