"use strict";
const tracks=[{"title":"Neon Window","bpm":96,"root":48,"style":"Bubblegum electropop","color":"#f58bbd","bars":12},{"title":"Cherry Static","bpm":112,"root":53,"style":"Glitch pop","color":"#f5b17c","bars":12},{"title":"Velvet FM","bpm":124,"root":55,"style":"Neon electro house","color":"#b0afff","bars":14},{"title":"2AM Side B","bpm":138,"root":50,"style":"Hyperpop breakbeat","color":"#d4ee91","bars":16},{"title":"Ghost Frequency","bpm":152,"root":46,"style":"Side C / hyper rave","color":"#91e9ed","bars":16}],difficulties={"chill":{"label":"Chill","window":0.19,"perfect":0.085,"travel":2.2},"club":{"label":"Club","window":0.145,"perfect":0.055,"travel":1.8},"after":{"label":"After hours","window":0.105,"perfect":0.038,"travel":1.45}};
function makeChart(track,index,difficulty){
 const beat=60/track.bpm, start=2.6, notes=[], occupied=[-1,-1,-1,-1]; let seed=1771+index*811+({"chill":7,"club":19,"after":37}[difficulty]);
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 function add(at,lane,len=0){const time=start+at*beat,end=time+len*beat;if(time<occupied[lane]+.075)return false;notes.push({id:notes.length,time,end,lane,hold:len>0,state:"pending",quality:0});occupied[lane]=end;return true;}
 for(let b=0;b<track.bars*4;b++){
  const phase=Math.floor(b/16), pos=b%4;let lane=(b+(phase%2?Math.floor(b/2):index)+Math.floor(rand()*3))%4;
  if(difficulty==="chill"&&b%8===7)continue;
  let length=(b>=8&&b%8===2&&difficulty!=="chill")?1.5:((b>=12&&b%16===12)?1:0);
  for(let k=0;k<4;k++)if(add(b,(lane+k)%4,length)){lane=(lane+k)%4;break;}
  if(difficulty!=="chill"&&b>=8&&((difficulty==="after"&&pos!==3)||pos===1||pos===3))add(b+.5,(lane+1+Math.floor(rand()*3))%4);
  if(difficulty!=="chill"&&b>=16&&b%8===0)add(b,(lane+2)%4);
  if(difficulty==="after"&&b>=24&&b%8===5){add(b+.25,(lane+2)%4);add(b+.75,(lane+3)%4);}
 }
 notes.sort((a,b)=>a.time-b.time||a.lane-b.lane);return {notes,start,beat,duration:start+track.bars*4*beat+1.4};
}
function createRun(chart,rules){
 return {chart,rules,held:new Set(),score:0,combo:0,best:0,perfect:0,good:0,miss:0,ghost:0,feedback:"GET READY",resumeGrace:0,visualEvents:[]};
}
function resolve(run,n,quality){
 if(n.state==="done"||n.state==="miss")return;
 if(!quality){run.visualEvents.push({lane:n.lane,kind:"miss"});n.state="miss";run.miss++;run.combo=0;run.feedback="MISS";return;}
 run.visualEvents.push({lane:n.lane,kind:n.hold?"complete":quality===2?"perfect":"good"});n.state="done";run.combo++;run.best=Math.max(run.best,run.combo);if(quality===2)run.perfect++;else run.good++;
 const multiplier=1+Math.min(3,Math.floor(run.combo/10));run.score+=(quality===2?100:65)*multiplier*(n.hold?2:1);run.feedback=(quality===2?"PERFECT":"GOOD")+(n.hold?" HOLD":"")+" ×"+multiplier;
}
function advance(run,t){
 for(const n of run.chart.notes){
  if(n.state==="holding"){
   if(t>=n.end){resolve(run,n,run.held.has(n.lane)||t<=run.resumeGrace?n.quality:0);}
   else if(!run.held.has(n.lane)&&t>run.resumeGrace)resolve(run,n,0);
  }else if(n.state==="pending"&&t>n.time+run.rules.window)resolve(run,n,0);
 }
}
function press(run,lane,t){
 advance(run,t);if(run.held.has(lane))return;run.held.add(lane);
 if(run.chart.notes.some(n=>n.state==="holding"&&n.lane===lane)){run.visualEvents.push({lane,kind:"press"});return;}
 let n=null;for(const v of run.chart.notes)if(v.state==="pending"&&v.lane===lane&&Math.abs(v.time-t)<=run.rules.window&&(!n||Math.abs(v.time-t)<Math.abs(n.time-t)))n=v;
 if(!n){run.visualEvents.push({lane,kind:"ghost"});run.ghost++;run.combo=0;run.feedback="OFF BEAT";return;}
 const q=Math.abs(n.time-t)<=run.rules.perfect?2:1;
 if(n.hold){run.visualEvents.push({lane,kind:"hold"});n.state="holding";n.quality=q;run.feedback="HOLD IT";}else resolve(run,n,q);
}
function release(run,lane,t){
 advance(run,t);run.held.delete(lane);for(const n of run.chart.notes)if(n.state==="holding"&&n.lane===lane)resolve(run,n,t>=n.end-.07?n.quality:0);
}
function accuracy(run){return Math.max(0,(run.perfect+run.good*.65-run.ghost*.2)/run.chart.notes.length);}
function rank(a){return a>=.97?"S":a>=.9?"A":a>=.8?"B":a>=.7?"C":"D";}
const $=id=>document.getElementById(id),intro=$("intro"),play=$("play"),result=$("result"),layer=$("note-layer"),deck=document.querySelector(".deck"),pads=[...document.querySelectorAll("[data-lane]")];
let difficulty="club",selected=0,run,mode="intro",startAt=0,elapsed=0,frame=0,scheduled=0,muted=false,audio=null,runNumber=0,records={};
try{const saved=JSON.parse(localStorage.getItem("midnight-remix-v1")||"{}");if(saved&&typeof saved==="object"&&!Array.isArray(saved))records=saved;}catch(e){}
const clock=()=>performance.now()/1000,time=()=>mode==="running"?(audioClock?player.currentTime:elapsed+clock()-startAt):elapsed;
const key=(d,i)=>d+":"+i;
function unlocked(i,d){if(i===0)return true;if(i===4)return ["club","after"].some(level=>(records[key(level,3)]?.accuracy||0)>=.7);return (records[key(d,i-1)]?.accuracy||0)>=.7;}
function saveRecord(){const k=key(difficulty,selected),a=accuracy(run),old=records[k]||{};records[k]={accuracy:Math.max(a,old.accuracy||0),score:Math.max(run.score,old.score||0)};try{localStorage.setItem("midnight-remix-v1",JSON.stringify(records));}catch(e){}}
function renderMenu(){if(!unlocked(selected,difficulty))selected=0;const root=$("track-list");root.replaceChildren();tracks.forEach((tr,i)=>{const b=document.createElement("button"),ok=unlocked(i,difficulty),r=records[key(difficulty,i)];b.className="record-choice";b.disabled=!ok;b.setAttribute("aria-pressed",String(i===selected));b.innerHTML='<span class="record-art"><span></span></span><span><b></b><small></small></span><span class="grade"></span>';b.querySelector(".record-art").style.setProperty("--record",tr.color);b.querySelector("b").textContent=i===4&&!ok?"??? / Side C":tr.title;b.querySelector("small").textContent=ok?tr.style+" · "+tr.bpm+" BPM":i===4?"Complete record 4 on Club or After hours.":"Complete the previous record.";b.querySelector(".grade").textContent=ok?(r?rank(r.accuracy)+" · "+r.score:"NEW"):"LOCKED";b.addEventListener("click",()=>{stopPreview();selected=i;renderMenu();root.children[i].focus();});root.append(b);});const c=makeChart(tracks[selected],selected,difficulty);$("selection").textContent=c.notes.length+" notes · "+c.notes.filter(n=>n.hold).length+" holds · "+Math.round(c.duration)+" seconds";}
let previewTimer=0,previewEnd=0,previewIndex=0,audioToken=0,audioClock=false;
const player=$("soundtrack");
const hitLine=new window.MidnightHitLine.HitLine($("hit-fx"));
function status(s){$("audio-status").textContent=s;}
function setVolume(){player.volume=Number($("volume").value)/100;player.muted=muted;}
function source(i){return "assets/mixtape/audio/track-"+(i+1)+".wav?v=20261214b";}
function loadTrack(i){const src=source(i);if(player.getAttribute("src")!==src){player.src=src;player.load();}setVolume();}
function stopVoices(){audioToken++;player.pause();audioClock=false;}
function stopPreview(){if(!previewTimer)return;clearInterval(previewTimer);previewTimer=0;stopVoices();$("preview").textContent="♫ Preview drop";$("preview").setAttribute("aria-pressed","false");status(muted?"Sound muted":"Sound ready · studio mix");}
function preview(){if(previewTimer){stopPreview();return;}loadTrack(selected);previewIndex=selected;const tr=tracks[previewIndex],offset=2.6+16*60/tr.bpm;previewEnd=offset+16*60/tr.bpm;const token=++audioToken;try{player.currentTime=offset;}catch(e){}
 $("preview").textContent="■ Stop preview";$("preview").setAttribute("aria-pressed","true");status("Loading drop…");previewTimer=setInterval(()=>{if(player.currentTime>=previewEnd||player.ended)stopPreview();},50);
 player.play().then(()=>{if(token!==audioToken)return;try{if(Math.abs(player.currentTime-offset)>.5)player.currentTime=offset;}catch(e){}status(muted?"Sound muted":"Playing · "+tr.title);}).catch(()=>{if(token===audioToken){stopPreview();status("Playback blocked — tap Preview to retry.");}});
}
function beginAudio(at){loadTrack(selected);const token=++audioToken;audioClock=false;try{player.currentTime=at;}catch(e){}status("Loading soundtrack…");player.play().then(()=>{if(token!==audioToken||mode!=="starting")return;audioClock=true;elapsed=at;startAt=clock();mode="running";status(muted?"Sound muted":"Playing · "+tracks[selected].title);frame=requestAnimationFrame(tick);}).catch(()=>{if(token!==audioToken||mode!=="starting")return;audioClock=false;elapsed=at;startAt=clock();mode="running";status("Audio unavailable — silent play. Tap Sound on to retry.");frame=requestAnimationFrame(tick);});}
function schedule(t){}
player.addEventListener("error",()=>{if(previewTimer){stopPreview();status("Audio file could not load. Refresh the page and retry.");}else if(mode==="running"&&audioClock){elapsed=player.currentTime;startAt=clock();audioClock=false;status("Audio interrupted — silent play.");}});
player.addEventListener("waiting",()=>{if(audioClock)status("Buffering soundtrack…");});player.addEventListener("playing",()=>{if(mode==="running"&&audioClock)status(muted?"Sound muted":"Playing · "+tracks[selected].title);});
$("preview").addEventListener("click",preview);

function show(which){intro.hidden=which!=="intro";play.hidden=which!=="play";result.hidden=which!=="result";}
function updateStats(){const judged=run.perfect+run.good+run.miss;$("score").textContent=String(run.score).padStart(6,"0");$("combo").textContent=run.combo+" COMBO ×"+(1+Math.min(3,Math.floor(run.combo/10)));$("accuracy").textContent=judged?Math.round(Math.max(0,(run.perfect+run.good*.65-run.ghost*.2)/judged)*100)+"% ACC":"— ACC";$("feedback").textContent=run.feedback;}
function resetPads(){pads.forEach(p=>p.classList.remove("held"));}
function newRun(){if(!unlocked(selected,difficulty))return;stopPreview();cancelAnimationFrame(frame);stopVoices();runNumber++;run=createRun(makeChart(tracks[selected],selected,difficulty),difficulties[difficulty]);mode="starting";elapsed=0;startAt=clock();scheduled=0;hitLine.reset();resetPads();layer.replaceChildren();show("play");deck.classList.add("recording");$("track-number").textContent=tracks[selected].style.toUpperCase()+" / "+tracks[selected].bpm+" BPM";$("track-name").textContent=tracks[selected].title;$("pause").textContent="Ⅱ Pause";$("progress").style.width="0%";updateStats();beginAudio(0);pads[0].focus({preventScroll:true});}
function tick(){if(mode!=="running")return;const t=time(),travel=run.rules.travel;advance(run,t);schedule(t);updateStats();$("progress").style.width=Math.min(100,t/run.chart.duration*100)+"%";const fragment=document.createDocumentFragment(),pos=at=>85-(at-t)/travel*85;
for(const n of run.chart.notes){if(n.state!=="pending"&&n.state!=="holding")continue;if(n.time-t>travel||n.end-t<-.2)continue;const x=(n.lane+.5)*25,top=n.state==="holding"?85:pos(n.time);if(n.hold){const tail=document.createElement("span");tail.className="hold-tail l"+n.lane+(n.state==="holding"?" active":"");tail.style.left=x+"%";tail.style.top=Math.max(0,pos(n.end))+"%";tail.style.height=Math.max(0,Math.min(100,top)-Math.max(0,pos(n.end)))+"%";fragment.append(tail);}if(top>=0&&top<=100){const el=document.createElement("span");el.className="note l"+n.lane;el.style.left=x+"%";el.style.top=top+"%";el.textContent=["◆","●","✦","■"][n.lane];fragment.append(el);}}
layer.replaceChildren(fragment);hitLine.draw(run,t);if(t>=run.chart.duration-.015||(audioClock&&player.ended)){finish();return;}frame=requestAnimationFrame(tick);}
function down(lane){if(mode!=="running")return;const t=time();press(run,lane,t);pads[lane].classList.add("held");updateStats();hitLine.draw(run,t);}
function up(lane){pads[lane].classList.remove("held");if(mode==="running"){const t=time();release(run,lane,t);updateStats();hitLine.draw(run,t);}}
function pause(){if(mode!=="running"&&mode!=="starting")return;elapsed=time();advance(run,elapsed);mode="paused";hitLine.pause();run.visualEvents.length=0;run.held.clear();resetPads();cancelAnimationFrame(frame);stopVoices();deck.classList.remove("recording");$("feedback").textContent="PAUSED";$("pause").textContent="▶ Resume";}
function resume(){if(mode!=="paused")return;run.resumeGrace=elapsed+.35;mode="starting";deck.classList.add("recording");$("pause").textContent="Ⅱ Pause";run.feedback="Hold long notes again.";beginAudio(elapsed);}
function menu(){if(mode==="running"||mode==="starting")pause();cancelAnimationFrame(frame);stopVoices();deck.classList.remove("recording");mode="intro";hitLine.reset();resetPads();show("intro");renderMenu();$("difficulty").focus();}
function finish(){advance(run,run.chart.duration);elapsed=run.chart.duration;mode="result";hitLine.reset();stopVoices();deck.classList.remove("recording");resetPads();show("result");const wasBonus=unlocked(4,difficulty),a=accuracy(run);saveRecord();const tr=tracks[selected],letter=rank(a);$("result-title").textContent=a>=.7?"Record cleared.":"One more spin?";$("result-stats").innerHTML="<div><b>"+letter+"</b><span>GRADE</span></div><div><b>"+(a*100).toFixed(1)+"%</b><span>ACCURACY</span></div><div><b>"+run.score+"</b><span>SCORE</span></div>";$("result-copy").textContent=run.perfect+" perfect · "+run.good+" good · "+run.miss+" missed · "+run.ghost+" off beat · longest combo "+run.best;$("bonus").hidden=wasBonus||!unlocked(4,difficulty);$("next").hidden=selected>=tracks.length-1||!unlocked(selected+1,difficulty);drawCover(letter,a);$("save").focus();}
function drawCover(letter,a){const canvas=$("cover"),c=canvas.getContext("2d");if(!c)return;const tr=tracks[selected],p=tr.color;c.fillStyle="#232039";c.fillRect(0,0,640,640);c.strokeStyle=p;c.lineWidth=2;c.strokeRect(24,24,592,592);for(let i=0;i<10;i++){c.beginPath();c.arc(440,260,20+i*16,0,Math.PI*2);c.stroke();}c.fillStyle=p;c.beginPath();c.arc(440,260,13,0,Math.PI*2);c.fill();c.font="18px monospace";c.fillText("AFTER HOURS CLUB / 00.00 FM",42,60);c.fillStyle="#fff0dd";c.font="62px Georgia";c.fillText(tr.title,42,145,550);c.fillStyle=p;c.font="italic 55px Georgia";c.fillText("Side "+(selected===4?"C":"B")+" · "+letter,42,215);c.font="19px monospace";c.fillText(tr.style.toUpperCase(),42,425,550);c.fillText(difficulties[difficulty].label.toUpperCase()+" / "+tr.bpm+" BPM",42,465);c.fillStyle="#fff0dd";c.font="23px monospace";c.fillText("SCORE "+run.score,42,525);c.font="17px monospace";c.fillText((a*100).toFixed(1)+"% ACCURACY / "+run.best+" COMBO",42,568,550);canvas.setAttribute("aria-label",tr.title+" sleeve, grade "+letter+", score "+run.score);}
$("difficulty").addEventListener("change",e=>{stopPreview();difficulty=e.target.value;renderMenu();});$("start").addEventListener("click",newRun);$("again").addEventListener("click",newRun);$("next").addEventListener("click",()=>{if(selected+1<tracks.length&&unlocked(selected+1,difficulty)){selected++;newRun();}});$("menu").addEventListener("click",menu);$("quit").addEventListener("click",menu);$("pause").addEventListener("click",()=>mode==="paused"?resume():pause());
$("mute").addEventListener("click",()=>{muted=!muted;$("mute").textContent=muted?"Sound off":"Sound on";$("mute").setAttribute("aria-pressed",String(muted));setVolume();if(!muted&&mode==="running"&&!audioClock){elapsed=time();cancelAnimationFrame(frame);mode="starting";beginAudio(elapsed);}else status(muted?"Sound muted":(mode==="running"?"Playing · "+tracks[selected].title:"Sound ready · studio mix"));});$("volume").addEventListener("input",setVolume);
const pointerLanes=new Map();for(const pad of pads){const lane=Number(pad.dataset.lane);pad.addEventListener("pointerdown",e=>{if(e.button!==0||mode!=="running")return;e.preventDefault();pad.setPointerCapture(e.pointerId);pointerLanes.set(e.pointerId,lane);down(lane);});const end=e=>{if(pointerLanes.has(e.pointerId)){pointerLanes.delete(e.pointerId);up(lane);}};pad.addEventListener("pointerup",end);pad.addEventListener("pointercancel",end);pad.addEventListener("lostpointercapture",end);pad.addEventListener("click",e=>{if(e.detail===0&&mode==="running"){down(lane);up(lane);}});}
const mapping={d:0,f:1,j:2,k:3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};const laneFor=e=>mapping[e.key.length===1?e.key.toLowerCase():e.key];
document.addEventListener("keydown",e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches("input,textarea,select"))return;const lane=laneFor(e);if(mode==="running"&&lane!==undefined){e.preventDefault();down(lane);}else if(e.key==="Escape"&&(mode==="running"||mode==="starting")){e.preventDefault();pause();}});
document.addEventListener("keyup",e=>{const lane=laneFor(e);if(lane!==undefined&&mode==="running"){e.preventDefault();up(lane);}});
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopPreview();pause();}});window.addEventListener("blur",()=>{stopPreview();pause();});window.addEventListener("pagehide",()=>{stopPreview();pause();stopVoices();});
$("save").addEventListener("click",()=>{$("cover").toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="midnight-"+tracks[selected].title.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);},"image/png");});renderMenu();
