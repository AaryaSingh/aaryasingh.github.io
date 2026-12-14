"use strict";
(()=>{
const palette=["#d4ee91","#ff85bc","#91adff","#f5b17c"];
// A fixed timing reference: only opacity changes, never the target geometry.
const pulseSpecs={arrival:[.23,.16],perfect:[.95,.24],good:[.62,.21],hold:[.70,.23],complete:[.82,.24],miss:[.32,.18],ghost:[.23,.14],press:[.22,.14]};
function createHitField(){return {pulses:[],arrivals:new Set()};}
function addPulse(field,lane,kind,at){const spec=pulseSpecs[kind];if(!spec||!Number.isInteger(lane)||lane<0||lane>3)return;field.pulses.push({lane,kind,at,amp:spec[0],life:spec[1]});if(field.pulses.length>36)field.pulses.splice(0,field.pulses.length-36);}
function stepField(field,run,t,now){for(const n of run.chart.notes){if(n.time>t)break;if(field.arrivals.has(n.id))continue;field.arrivals.add(n.id);if(t-n.time<=.16)addPulse(field,n.lane,"arrival",now);}for(const e of run.visualEvents.splice(0))addPulse(field,e.lane,e.kind,now);field.pulses=field.pulses.filter(p=>now-p.at<p.life);}
function laneState(field,lane,holding,now){
 let energy=holding?.45:0,error=0;
 for(const p of field.pulses){if(p.lane!==lane)continue;const a=Math.max(0,now-p.at),v=p.amp*Math.pow(Math.max(0,1-a/p.life),2);
  if(p.kind==="miss"||p.kind==="ghost")error=Math.max(error,v);else energy=Math.max(energy,v);
 }
 return {energy:Math.min(1,energy),error:Math.min(1,error)};
}
class HitLine{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext("2d");this.field=createHitField();this.reduced=matchMedia("(prefers-reduced-motion: reduce)");this.w=0;this.h=0;this.dpr=1;}
 reset(){this.field=createHitField();if(this.ctx)this.ctx.clearRect(0,0,this.w,this.h);}
 pause(){this.field.pulses=[];if(this.ctx)this.ctx.clearRect(0,0,this.w,this.h);}
 draw(run,t){
  const now=performance.now()/1000;stepField(this.field,run,t,now);if(!this.ctx)return;
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);if(!w||!h)return;
  const c=this.ctx;if(w!==this.w||h!==this.h||dpr!==this.dpr){this.w=w;this.h=h;this.dpr=dpr;this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);c.setTransform(dpr,0,0,dpr,0,0);}
  c.clearRect(0,0,w,h);const y=h*.85,reduce=this.reduced.matches,holding=new Set(run.chart.notes.filter(n=>n.state==="holding").map(n=>n.lane));
  for(let lane=0;lane<4;lane++){
   const x=(lane+.5)*w/4,half=w/8,{energy,error}=laneState(this.field,lane,holding.has(lane),now),color=error>energy?"#ff6a86":palette[lane],power=Math.max(energy,error)*(reduce?.55:1);
   // Restrained, lane-local glow; no waves, rings, particles, scaling or displacement.
   if(power>.008&&!reduce){
    const g=c.createLinearGradient(0,y-9,0,y+9);g.addColorStop(0,"transparent");g.addColorStop(.5,color);g.addColorStop(1,"transparent");
    c.globalAlpha=power*.27;c.fillStyle=g;c.fillRect(x-half+3,y-9,half*2-6,18);
   }
   c.strokeStyle=palette[lane];c.globalAlpha=.46;c.lineWidth=1.5;c.beginPath();c.moveTo(x-half+3,y);c.lineTo(x+half-3,y);c.stroke();
   if(power>.008){c.globalAlpha=power*.84;c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(x-half+3,y);c.lineTo(x+half-3,y);c.stroke();}
   c.globalAlpha=.46+power*.48;c.strokeStyle=color;c.lineWidth=1.2;c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.stroke();
   c.globalAlpha=.32+power*.55;c.fillStyle=color;c.beginPath();c.arc(x,y,1.8,0,Math.PI*2);c.fill();
  }
  c.globalAlpha=1;
 }
}
window.MidnightHitLine={HitLine,createHitField,addPulse,stepField,laneState};
})();
