"use strict";
(()=>{
function createHitField(){return {pulses:[],arrivals:new Set()};}
function addPulse(field,lane,kind,at){const spec={arrival:[6,.32],perfect:[24,.62],good:[15,.45],hold:[17,.48],complete:[22,.52],miss:[-9,.38],ghost:[-5,.22],press:[5,.20]}[kind];if(!spec||!Number.isInteger(lane)||lane<0||lane>3)return;field.pulses.push({lane,kind,at,amp:spec[0],life:spec[1]});if(field.pulses.length>36)field.pulses.splice(0,field.pulses.length-36);}
function stepField(field,run,t,now){for(const n of run.chart.notes){if(n.time>t)break;if(field.arrivals.has(n.id))continue;field.arrivals.add(n.id);if(t-n.time<=.16)addPulse(field,n.lane,"arrival",now);}for(const e of run.visualEvents.splice(0))addPulse(field,e.lane,e.kind,now);field.pulses=field.pulses.filter(p=>now-p.at<p.life);}
function sampleField(field,run,x,w,now){let dy=0;for(const p of field.pulses){const age=Math.max(0,now-p.at),fade=Math.max(0,1-age/p.life),dx=x-(p.lane+.5)*w/4,spread=13+age*155;dy+=p.amp*fade*Math.exp(-dx*dx/(2*spread*spread))*Math.cos(dx/(9+age*34)-age*19);}for(const n of run.chart.notes)if(n.state==="holding"){const dx=x-(n.lane+.5)*w/4;dy+=5*Math.sin(now*15+dx*.09)*Math.exp(-dx*dx/1250);}return Math.max(-30,Math.min(30,dy));}
const palette=["#d4ee91","#ff85bc","#91adff","#f5b17c"];
class HitLine{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext("2d");this.field=createHitField();this.reduced=matchMedia("(prefers-reduced-motion: reduce)");this.w=0;this.h=0;this.dpr=1;}
 reset(){this.field=createHitField();if(this.ctx)this.ctx.clearRect(0,0,this.w,this.h);}
 pause(){this.field.pulses=[];if(this.ctx)this.ctx.clearRect(0,0,this.w,this.h);}
 draw(run,t){
  if(!this.ctx)return;const now=performance.now()/1000;stepField(this.field,run,t,now);
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);if(!w||!h)return;
  const c=this.ctx;if(w!==this.w||h!==this.h||dpr!==this.dpr){this.w=w;this.h=h;this.dpr=dpr;this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);c.setTransform(dpr,0,0,dpr,0,0);}
  c.clearRect(0,0,w,h);const y=h*.85,reduce=this.reduced.matches,holding=new Set(run.chart.notes.filter(n=>n.state==="holding").map(n=>n.lane));
  for(let lane=0;lane<4;lane++){
   const x=(lane+.5)*w/4,events=this.field.pulses.filter(p=>p.lane===lane),energy=Math.min(1,events.reduce((sum,p)=>sum+Math.max(0,1-(now-p.at)/p.life)*(p.kind==="arrival"?.4:p.kind==="ghost"?.22:.8),0)+(holding.has(lane)?.85:0)),color=palette[lane];
   c.globalAlpha=.12+energy*.35;const wash=c.createLinearGradient(0,y-32,0,y+22);wash.addColorStop(0,"transparent");wash.addColorStop(.65,color);wash.addColorStop(1,"transparent");c.fillStyle=wash;c.fillRect(lane*w/4+2,y-32,w/4-4,54);
   c.globalAlpha=.72+energy*.28;c.strokeStyle=color;c.lineWidth=1.4;c.beginPath();c.arc(x,y,8+(reduce?0:energy*3),0,Math.PI*2);c.stroke();
   c.fillStyle=color;c.globalAlpha=.45+energy*.45;c.beginPath();c.arc(x,y,2.2,0,Math.PI*2);c.fill();
   if(holding.has(lane)){c.globalAlpha=.8;c.lineWidth=3;c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.stroke();}
   for(const p of events){const age=Math.max(0,now-p.at),a=Math.max(0,1-age/p.life),hit=["perfect","good","complete","hold"].includes(p.kind),miss=p.kind==="miss"||p.kind==="ghost";c.strokeStyle=miss?"#ff6a86":color;c.fillStyle=c.strokeStyle;
    if(!reduce){c.globalAlpha=a*(hit?.85:.38);c.lineWidth=hit?1.7:1;c.beginPath();c.arc(x,y,10+age*(hit?60:38),0,Math.PI*2);c.stroke();if(hit){for(let j=0;j<(p.kind==="perfect"||p.kind==="complete"?8:4);j++){const theta=j*2.39996+p.lane*.8,dist=age*(47+j*8),px=x+Math.cos(theta)*dist,py=y+Math.sin(theta)*dist-age*22;c.globalAlpha=a*.8;c.fillRect(px,py,2+a*1.3,2+a*1.3);}}}
    if(miss){c.globalAlpha=a*.8;c.lineWidth=1.6;c.beginPath();c.moveTo(x-5,y-5);c.lineTo(x+5,y+5);c.moveTo(x+5,y-5);c.lineTo(x-5,y+5);c.stroke();}
   }
  }
  if(!reduce&&(this.field.pulses.length||holding.size)){c.globalAlpha=.78;c.lineWidth=1.8;c.strokeStyle="#fff0ed";c.shadowColor="#ff85bc";c.shadowBlur=7;c.beginPath();for(let i=0;i<=Math.ceil(w/3);i++){const x=Math.min(w,i*3),yy=y+sampleField(this.field,run,x,w,now);i?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();c.shadowBlur=0;}
  c.globalAlpha=1;
 }
}
window.MidnightHitLine={HitLine,createHitField,addPulse,stepField,sampleField};
})();
