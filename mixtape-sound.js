/* Original Midnight Mixtape compositions. No samples or external dependencies. */
"use strict";
(()=>{
const hz=m=>440*2**((m-69)/12);
const profiles=[
 {chords:[[0,3,7,10],[8,12,15,19],[3,7,10,14],[10,14,17,21]],hook:[12,15,19,17,15,12,10,7,12,15,17,19,22,19,15,17],kick:[0,4,8,12],bass:[0,3,6,8,11,14],lead:[0,2,4,7,8,10,12,14],voice:"gloss",swing:0},
 {chords:[[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,17]],hook:[16,19,23,24,23,19,16,14,12,16,19,21,24,21,19,16],kick:[0,6,8,11,14],bass:[0,2,5,6,8,10,13,14],lead:[0,1,3,6,8,9,11,14],voice:"candy",swing:.07},
 {chords:[[0,3,7,10],[5,8,12,15],[8,12,15,19],[10,14,17,21]],hook:[19,22,24,22,19,15,17,19,22,24,27,24,22,19,17,15],kick:[0,4,8,12],bass:[2,6,10,14],lead:[0,2,4,6,8,10,12,14,15],voice:"house",swing:.025},
 {chords:[[0,3,7,10],[3,7,10,14],[8,12,15,19],[7,10,14,17]],hook:[19,15,12,15,17,19,22,24,19,17,15,12,10,12,15,19],kick:[0,3,7,8,10,14],bass:[0,3,5,7,8,10,13,14],lead:[0,2,3,5,8,10,11,13,14,15],voice:"break",swing:.035},
 {chords:[[0,3,7,10],[8,12,15,19],[5,8,12,15],[7,10,14,17]],hook:[24,19,15,22,24,27,22,19,17,22,24,27,29,27,24,22],kick:[0,4,7,8,12,15],bass:[0,2,4,6,8,10,12,14],lead:[0,1,2,4,6,7,8,9,10,12,14,15],voice:"glitch",swing:0}
];
function section(bar,bars){if(bar<2)return "intro";if(bar<4)return "build";if(bar<8)return "drop";if(bar<10)return "break";return "final";}
function phrase(track,index,step){
 const p=profiles[index],bar=Math.floor(step/16),s=step%16,part=section(bar,track.bars),beat=60/track.bpm,unit=beat/4,drop=part==="drop"||part==="final",build=part==="build",br=part==="break",ch=p.chords[bar%4],root=track.root+ch[0];
 const events=[];const add=(kind,extra={})=>events.push({kind,...extra});
 const kick=(drop?p.kick.includes(s):build?s%4===0:br?s===0||s===8:s===0||s===8);
 if(kick)add("kick",{accent:s===0?1:.87});
 if(s===4||s===12)add("clap",{accent:drop?1:.68});
 if((drop?s%2===0:s%4===2)||build&&bar===3&&s>=8)add("hat",{open:s%4===2,accent:s%4===2?.85:.55});
 if(drop&&((index>=3&&s%2===1)||s===15))add("hat",{open:false,accent:.32});
 if(build&&bar===3&&s>=8&&(s%2===0||s>=12))add("fill",{pitch:145+(s-8)*15,accent:.5+(s-8)*.045});
 if((drop&&p.bass.includes(s))||(!drop&&!br&&s%4===0)||br&&s%8===0)add("bass",{note:root+(drop&&s===14?12:0),dur:unit*(drop?1.65:3.4),accent:drop?1:.58});
 if(s===0||drop&&index===1&&s===10)add("chord",{notes:ch.map(n=>track.root+n+12),dur:drop?beat*1.65:beat*3.5,accent:drop?1:build?.65:.42});
 if(drop&&s===8)add("chord",{notes:ch.map(n=>track.root+n+12),dur:beat*1.35,accent:.8});
 if(drop&&p.lead.includes(s)||build&&s%4===2||br&&s%8===2||part==="intro"&&s%8===0){
  const motif=p.hook[(s+((bar%2)*5))%16],midi=track.root+12+motif;
  add("lead",{note:midi,dur:unit*(drop?1.6:3),accent:drop?1:br?.6:.45,voice:p.voice});
  if(drop&&s===0)add("spark",{note:midi+12,dur:unit*1.5,accent:.55});
 }
 if(s===0&&(bar===4||bar===10))add("impact");
 if(s===0&&(bar===3||bar===9))add("riser",{dur:beat*4-.04});
 if(drop&&s===15&&bar%4===3)add("spark",{note:root+36,dur:unit*.8,accent:.7});
 return {events,part,offset:s%2===1?p.swing*unit:0};
}
class Sound{
 constructor(ctx){
  this.ctx=ctx;this.sources=new Set();this.output=ctx.createGain();this.output.gain.value=.5;
  this.comp=ctx.createDynamicsCompressor();this.comp.threshold.value=-15;this.comp.knee.value=14;this.comp.ratio.value=5;this.comp.attack.value=.003;this.comp.release.value=.18;this.comp.connect(this.output);this.output.connect(ctx.destination);
  this.drums=ctx.createGain();this.drums.gain.value=.85;this.drums.connect(this.comp);
  this.music=ctx.createGain();this.music.gain.value=.85;this.music.connect(this.comp);
  this.duck=ctx.createGain();this.duck.gain.value=1;this.duck.connect(this.music);
  this.echo=ctx.createDelay(.7);this.echo.delayTime.value=.23;const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3600;this.wet=ctx.createGain();this.wet.gain.value=.14;this.echo.connect(lp);lp.connect(this.wet);this.wet.connect(this.duck);
  this.noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2.5),ctx.sampleRate);const d=this.noise.getChannelData(0);let seed=20261214;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=seed/4294967296*2-1;}
 }
 volume(v){this.output.gain.setTargetAtTime(Math.max(0,Math.min(1,v))*.85,this.ctx.currentTime,.015);}
 stop(){const t=this.ctx.currentTime;for(const s of this.sources){try{s.stop();}catch(e){}}this.sources.clear();this.duck.gain.cancelScheduledValues(t);this.duck.gain.setValueAtTime(1,t);}
 track(source,nodes,t,end){this.sources.add(source);source.onended=()=>{this.sources.delete(source);for(const node of [source,...nodes])try{node.disconnect();}catch(e){}};source.start(t);source.stop(end);}
 envelope(t,d,peak,attack=.006,release=.05){const g=this.ctx.createGain(),a=Math.min(attack,d*.3),r=Math.max(a+.001,d-release);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a);g.gain.setValueAtTime(Math.max(.0002,peak*.77),t+r);g.gain.exponentialRampToValueAtTime(.0001,t+d);return g;}
 route(node,bus,pan=0,send=0){const nodes=[];let out=node;if(typeof this.ctx.createStereoPanner==="function"){const p=this.ctx.createStereoPanner();p.pan.value=pan;node.connect(p);out=p;nodes.push(p);}out.connect(bus);if(send){const g=this.ctx.createGain();g.gain.value=send;out.connect(g);g.connect(this.echo);nodes.push(g);}return nodes;}
 osc({note,freq,t,d,kind="sine",amp=.1,bus=this.duck,pan=0,detune=0,cut=0,q=.7,attack=.006,release=.045,send=0,slide=0}){
  const o=this.ctx.createOscillator();o.type=kind;const f=freq||hz(note);o.frequency.setValueAtTime(slide?f*slide:f,t);if(slide)o.frequency.exponentialRampToValueAtTime(f,t+Math.min(.045,d*.3));o.detune.value=detune;
  const g=this.envelope(t,d,amp,attack,release),nodes=[g];if(cut){const lp=this.ctx.createBiquadFilter();lp.type="lowpass";lp.Q.value=q;lp.frequency.setValueAtTime(cut,t);lp.frequency.exponentialRampToValueAtTime(Math.max(140,cut*.53),t+d);o.connect(lp);lp.connect(g);nodes.push(lp);}else o.connect(g);nodes.push(...this.route(g,bus,pan,send));this.track(o,nodes,t,t+d+.012);
 }
 noiseHit(t,d,amp,cut,type="highpass",pan=0,bus=this.drums){const src=this.ctx.createBufferSource();src.buffer=this.noise;const f=this.ctx.createBiquadFilter();f.type=type;f.frequency.value=cut;f.Q.value=.8;const g=this.envelope(t,d,amp,.002,Math.min(d*.85,.08));src.connect(f);f.connect(g);const nodes=[f,g,...this.route(g,bus,pan)];this.track(src,nodes,t,t+d+.01);}
 kick(t,a,beat){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type="sine";o.frequency.setValueAtTime(152,t);o.frequency.exponentialRampToValueAtTime(47,t+.055);o.frequency.exponentialRampToValueAtTime(43,t+.21);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.68*a,t+.003);g.gain.exponentialRampToValueAtTime(.001,t+.23);o.connect(g);g.connect(this.drums);this.track(o,[g],t,t+.245);this.noiseHit(t,.026,.075*a,2300);const dg=this.duck.gain;dg.cancelScheduledValues(t);dg.setValueAtTime(.24,t);dg.exponentialRampToValueAtTime(1,t+Math.min(.31,beat*.75));}
 clap(t,a){for(let i=0;i<3;i++)this.noiseHit(t+i*.011,.045,.15*a,1150,"bandpass",i%2?.18:-.18);this.noiseHit(t+.027,.135,.18*a,1800,"highpass");this.osc({freq:178,t,d:.10,kind:"triangle",amp:.055*a,bus:this.drums,slide:1.55});}
 hat(t,open,a){this.noiseHit(t,open?.14:.045,.085*a,6700,"highpass",open?.33:-.26);this.osc({freq:7450,t,d:.025,kind:"square",amp:.008*a,bus:this.drums,pan:-.2});}
 bass(t,n,d,a){this.osc({note:n-12,t,d,amp:.23*a,kind:"sine",release:.06});this.osc({note:n,t,d,amp:.085*a,kind:"sawtooth",cut:1150,q:1.6,release:.065});this.osc({note:n,t,d,amp:.035*a,kind:"square",cut:650,detune:4});}
 chord(t,ns,d,a){for(const [i,n] of ns.entries()){this.osc({note:n,t,d,kind:"sawtooth",amp:.027*a,detune:-11,pan:-.52,cut:3100,attack:.035,release:.15,send:.16});this.osc({note:n,t,d,kind:"sawtooth",amp:.027*a,detune:12,pan:.52,cut:3300,attack:.04,release:.15,send:.16});if(i===0||i===2)this.osc({note:n+12,t,d,kind:"triangle",amp:.016*a,pan:i===0?-.2:.2,attack:.04,release:.15});}}
 lead(t,n,d,a,voice){const glitch=voice==="glitch"||voice==="break";this.osc({note:n,t,d,kind:"square",amp:.046*a,cut:glitch?3600:2500,q:1.5,slide:glitch?.78:.95,send:.55,release:.07});this.osc({note:n,t,d,kind:"sawtooth",amp:.041*a,detune:-9,pan:-.36,cut:4800,send:.30,release:.07});this.osc({note:n,t,d,kind:"triangle",amp:.055*a,detune:9,pan:.36,send:.3,release:.07});if(voice==="candy"||glitch)this.osc({note:n+12,t,d:d*.7,amp:.019*a,kind:"sine",pan:.16,send:.35,slide:1.16});}
 step(track,index,s,t){const beat=60/track.bpm,p=phrase(track,index,s);for(const e of p.events){const at=t+(e.kind==="kick"||e.kind==="clap"?0:p.offset);switch(e.kind){case "kick":this.kick(at,e.accent,beat);break;case "clap":this.clap(at,e.accent);break;case "hat":this.hat(at,e.open,e.accent);break;case "bass":this.bass(at,e.note,e.dur,e.accent);break;case "chord":this.chord(at,e.notes,e.dur,e.accent);break;case "lead":this.lead(at,e.note,e.dur,e.accent,e.voice);break;case "spark":this.osc({note:e.note,t:at,d:e.dur,kind:"sine",amp:.025*e.accent,send:.65,pan:.42});break;case "fill":this.noiseHit(at,.055,.10*e.accent,e.pitch*8,"bandpass");this.osc({freq:e.pitch,t:at,d:.05,kind:"triangle",amp:.055*e.accent,bus:this.drums});break;case "impact":this.noiseHit(at,.55,.15,2500,"highpass",.2);this.osc({freq:64,t:at,d:.48,amp:.14,bus:this.drums,slide:2});break;case "riser":this.noiseHit(at,Math.min(2.4,e.dur),.045,4800,"highpass",-.3);this.osc({note:track.root+36,t:at,d:e.dur,kind:"triangle",amp:.027,slide:.5,attack:e.dur*.28,send:.45});break;}}return p.part;}
}
window.MidnightSound={Sound,phrase,profiles};
})();
