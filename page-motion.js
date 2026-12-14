"use strict";
(()=>{
const canvas=document.getElementById("page-ink"),hero=document.getElementById("field-mode"),toggle=document.getElementById("page-motion");if(!canvas||!hero||!toggle)return;
const ctx=canvas.getContext("2d");if(!ctx)return;
const reduce=matchMedia("(prefers-reduced-motion: reduce)"),fine=matchMedia("(hover: hover) and (pointer: fine)");
const main=document.getElementById("main"),sections=[...document.querySelectorAll("main .section")];let W=0,H=0,dpr=1,ink="#95432d",x=0,y=0,sx=0,sy=0,active=false,frame=0,last=0,trail=[],ripples=[],bounds=[],left=0,right=0,quiet=0;
const enabled=()=>!reduce.matches&&fine.matches&&hero.getAttribute("aria-pressed")!=="true"&&!document.hidden;
function geometry(){const r=main.getBoundingClientRect();left=r.left;right=r.right;bounds=sections.map(s=>({el:s,top:s.getBoundingClientRect().top}));}
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ink=getComputedStyle(document.body).getPropertyValue("--accent").trim()||"#95432d";geometry();queue();}
function queue(){if(!frame&&enabled())frame=requestAnimationFrame(draw);}
function clear(){if(frame)cancelAnimationFrame(frame);frame=0;trail=[];ripples=[];active=false;quiet=0;ctx.clearRect(0,0,W,H);sections.forEach(s=>{s.style.removeProperty("--rule-power");s.style.removeProperty("--rule-x");});}
function sync(){toggle.hidden=reduce.matches||!fine.matches;const off=hero.getAttribute("aria-pressed")==="true";toggle.textContent=off?"Motion off":"Motion on";toggle.setAttribute("aria-pressed",String(!off));if(!enabled())clear();else queue();}
function stroke(a,b,c,d,alpha){ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();}
function draw(now){frame=0;if(!enabled()){clear();return;}const dt=Math.min(48,now-(last||now));last=now;ctx.clearRect(0,0,W,H);ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=.8;sx+=(x-sx)*.19;sy+=(y-sy)*.19;const strength=active?1:Math.max(0,quiet-=dt/350);
const margin=Math.min(left,W-right);const step=36;
for(let gy=18;gy<H+step;gy+=step)for(let gx=18;gx<W+step;gx+=step){const dx=gx-sx,dy=gy-sy,d=Math.hypot(dx,dy),outside=gx<left-10||gx>right+10,near=d<155&&strength>0;if(!outside&&!near)continue;const force=near?Math.pow(1-d/155,2)*strength:0;const ang=Math.atan2(dy,dx)+Math.PI/2;const len=(outside?3.5:1.7)+force*13;const ox=gx+dx/(d+1)*force*16,oy=gy+dy/(d+1)*force*16;stroke(ox-Math.cos(ang)*len/2,oy-Math.sin(ang)*len/2,ox+Math.cos(ang)*len/2,oy+Math.sin(ang)*len/2,(outside?.15:.035)+force*(outside?.32:.16));}
for(let i=1;i<trail.length;i++){const p=trail[i],q=trail[i-1],age=(now-p.t)/750;if(age>=1||Math.hypot(p.x-q.x,p.y-q.y)>100)continue;stroke(q.x,q.y,p.x,p.y,(1-age)*.22);}
trail=trail.filter(p=>now-p.t<750);for(const r of ripples){const a=(now-r.t)/650;if(a>=1)continue;ctx.globalAlpha=(1-a)*.24;ctx.beginPath();ctx.arc(r.x,r.y,8+a*75,0,Math.PI*2);ctx.stroke();}ripples=ripples.filter(r=>now-r.t<650);
for(const b of bounds){const p=strength*Math.max(0,1-Math.abs(sy-b.top)/150);b.el.style.setProperty("--rule-power",p.toFixed(3));b.el.style.setProperty("--rule-x",Math.max(0,Math.min(100,(sx-left)/(right-left)*100))+"%");}
ctx.globalAlpha=1;if(trail.length||ripples.length||(!active&&quiet>0)||(active&&(Math.abs(x-sx)+Math.abs(y-sy)>.3)))queue();}
document.addEventListener("pointermove",e=>{if(!enabled()||e.pointerType!=="mouse")return;x=e.clientX;y=e.clientY;if(!active){sx=x;sy=y;trail=[];}active=true;quiet=1;trail.push({x,y,t:performance.now()});if(trail.length>40)trail.shift();queue();},{passive:true});
document.documentElement.addEventListener("pointerleave",()=>{active=false;queue();});document.addEventListener("pointerdown",e=>{if(!enabled()||e.pointerType!=="mouse"||e.target.closest("a,button,input,select,textarea,label"))return;ripples.push({x:e.clientX,y:e.clientY,t:performance.now()});if(ripples.length>4)ripples.shift();queue();},{passive:true});
window.addEventListener("scroll",()=>{geometry();queue();},{passive:true});window.addEventListener("resize",resize);if("ResizeObserver"in window)new ResizeObserver(()=>{geometry();queue();}).observe(main);hero.addEventListener("click",sync);toggle.addEventListener("click",()=>hero.click());reduce.addEventListener("change",sync);fine.addEventListener("change",sync);matchMedia("(prefers-color-scheme: dark)").addEventListener("change",resize);document.addEventListener("visibilitychange",sync);resize();sync();
})();
