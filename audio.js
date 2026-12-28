'use strict';
/* Synthesised game audio, your own recordings (kept in IndexedDB) and event chances. */
const rnd=Math.random.bind(Math),TAU=6.2832;
const SOUNDS={engine:['Engine',.55,1],road:['Road and tyres',.35,1],skid:['Tyre skid',.5,1],brake:['Braking',.35,1],mud:['Mud driving',.6,1],ambient:['Environment',.3,1],
 collision:['Collision',.8],suspension:['Suspension bump',.5],boost:['Boost',.7],grip:['Grip pad',.6],chicken:['Chicken',.6],child:['Pedestrian shout',.6],bridge:['Bridge planks',.5],countdown:['Countdown',.5],finish:['Finish',.7]};
let ac,master,made={},mine={},loops={},db,note='';
const vol=id=>(save.vol||{})[id]??SOUNDS[id][1];
/* ---- default sounds, built once ---- */
function make(sec,fn){const n=ac.sampleRate*sec|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let lp=0;
 const noise=k=>lp+=((rnd()*2-1)-lp)*k;for(let i=0;i<n;i++)d[i]=Math.max(-1,Math.min(1,fn(i/ac.sampleRate,noise,sec)));return b}
const tone=(f,t)=>Math.sin(TAU*f*t),fade=(t,len)=>Math.min(1,t*200,(len-t)*30);
const RECIPES={
 engine:()=>{const amp=Array.from({length:48},()=>.75+rnd()*.5);return make(1,(t,nz)=>{const k=t*48|0,p=t*48%1,pulse=Math.exp(-p*5)*amp[k%48];return .28*tone(48,t)+.2*tone(96,t)+.1*tone(144,t)+pulse*(.3*tone(192,t)+nz(.2)*.9)})},
 road:()=>make(3,(t,nz)=>nz(.04)*2.2),
 skid:()=>make(2,(t,nz)=>{const w=1+.015*tone(7,t)+.01*tone(13,t);return .16*tone(820*w,t)+.1*tone(1235*w,t)+nz(.35)*.45}),
 brake:()=>make(2,(t,nz)=>(rnd()*2-1-nz(.3))*.14+.05*tone(2300,t)*(1+tone(9,t))),
 mud:()=>make(2,(t,nz)=>nz(.08)*(1.2+2*Math.max(0,tone(5.5,t)*tone(3,t)))),
 ambient:()=>make(8,(t,nz)=>nz(.015)*(2+1.2*tone(.25,t)*tone(.125,t))),
 collision:()=>make(.6,(t,nz)=>(tone(70-40*t,t)*.8+nz(.25)*1.6)*Math.exp(-t*9)),
 suspension:()=>make(.3,(t,nz)=>(tone(95-120*t,t)+nz(.1))*Math.exp(-t*16)*.8),
 boost:()=>make(1.1,(t,nz)=>(nz(.03+t*.35)*1.3+.2*tone(120+260*t,t))*Math.sin(Math.PI*t/1.1)),
 grip:()=>make(.8,t=>[523,659,784].reduce((s,f,i)=>s+(t>i*.09?tone(f,t)*Math.exp(-(t-i*.09)*6):0),0)*.25),
 chicken:()=>make(.6,t=>{const c=[0,.12,.26].find(s=>t>=s&&t<s+(s>.2?.3:.07));if(c===undefined)return 0;const u=t-c,f=650+Math.sin(u*25)*260;return (tone(f,u)+.6*tone(f*2,u)+.4*tone(f*3,u))*.25*fade(u,c>.2?.3:.07)}),
 child:()=>make(.5,t=>(t<.2?tone(880,t)*fade(t,.2):t>.25?tone(660,t)*fade(t-.25,.25):0)*.35),
 bridge:()=>make(.18,(t,nz)=>(tone(180,t)+.6*tone(310,t)+nz(.3))*Math.exp(-t*30)*.6),
 countdown:()=>make(.18,t=>tone(700,t)*fade(t,.18)*.4),
 finish:()=>make(1.2,t=>{const i=Math.min(3,t/.16|0),f=[523,659,784,1047][i];return (tone(f,t)+.3*tone(f*2,t))*.3*fade(t,1.2)})};
/* ---- engine room ---- */
function init(){if(ac){if(ac.state!=='running')ac.resume();return true}const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;
 ac=new A();audio=ac;master=ac.createDynamicsCompressor();master.connect(ac.destination);
 Object.keys(SOUNDS).forEach(id=>{made[id]=RECIPES[id]();if(SOUNDS[id][2]){const g=ac.createGain(),f=ac.createBiquadFilter();g.gain.value=0;f.type='lowpass';f.frequency.value=id==='engine'?900:9000;f.connect(g).connect(master);loops[id]={g,f};startLoop(id)}});
 load();return true}
function startLoop(id){const L=loops[id];if(!L)return;if(L.src)L.src.stop();L.src=ac.createBufferSource();L.src.buffer=mine[id]||made[id];L.src.loop=true;L.src.connect(L.f);L.src.start()}
function play(id,force,buf){if(!ac||(!save.sound&&!force))return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf||mine[id]||made[id];g.gain.value=vol(id);s.connect(g).connect(master);s.start();if(force)s.stop(ac.currentTime+5)}
sound=()=>{init()};
beep=f=>play(f===200?'boost':f===500?'grip':f===900?'chicken':f===700?'child':'bridge');
addEventListener('pointerdown',()=>{if(ac&&ac.state!=='running')ac.resume()});
/* ---- custom files ---- */
const open_=new Promise(res=>{try{const r=indexedDB.open('switchback-sounds',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(db=r.result);r.onerror=()=>res()}catch(e){res()}});
const files=(mode,fn)=>open_.then(()=>new Promise((res,rej)=>{if(!db)return rej();const t=db.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>res(r.result);t.onerror=t.onabort=()=>rej()}));
const decode=data=>new Promise((res,rej)=>ac.decodeAudioData(data,res,rej));
function load(){Object.keys(SOUNDS).forEach(id=>files('readonly',s=>s.get(id)).then(v=>v&&decode(v.data.slice(0)).then(b=>{mine[id]=prepare(id,b);startLoop(id)})).catch(()=>{}))}
/* cuts silence, makes quiet recordings louder, and smooths the seam of looping sounds */
function prepare(id,b){const d=b.getChannelData(0),sr=b.sampleRate;let peak=0;for(const v of d)peak=Math.max(peak,Math.abs(v));if(peak<.01)return null;
 const loud=v=>Math.abs(v)>peak*.06;let a=d.findIndex(loud),z=d.length-1;while(z>a&&!loud(d[z]))z--;a=Math.max(0,a-(sr*.02|0));z=Math.min(d.length,z+(sr*.08|0));
 const fadeN=SOUNDS[id][2]?Math.min(sr*.08|0,(z-a)/3|0):0,out=ac.createBuffer(1,Math.max(1,z-a-fadeN),sr),o=out.getChannelData(0),k=.85/peak;
 for(let i=0;i<o.length;i++)o[i]=d[a+i]*k;for(let i=0;i<fadeN;i++){const t=i/fadeN;o[i]=o[i]*t+d[z-fadeN+i]*k*(1-t)}return out}
/* ---- microphone ---- */
let rec=null,asking=false;const pending={};
const BLOCKED='Microphone is blocked for this site. Tap the lock next to the address, open Permissions, allow Microphone, then reload.';
/* opening the sound menu asks for the microphone, so the browser's pop-up appears straight away */
async function askMic(){const md=navigator.mediaDevices;if(!md||!window.MediaRecorder||asking)return;
 try{const p=await navigator.permissions.query({name:'microphone'});if(p.state==='granted')return;if(p.state==='denied')return msg(BLOCKED)}catch(e){}
 asking=true;try{const s=await md.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop());asking=false;if(ui.querySelector('[data-s="record"]'))msg('Microphone allowed. Tap Record.')}
 catch(e){asking=false;if(ui.querySelector('[data-s="record"]'))msg(e.name==='NotAllowedError'?BLOCKED:'No microphone could be opened. Close other apps using it and try again.')}}
async function record(id){if(rec||asking||!init())return;if(!navigator.mediaDevices||!window.MediaRecorder)return msg('This browser cannot record. Try Chrome.');
 asking=true;let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){asking=false;return msg(e.name==='NotAllowedError'?BLOCKED:'No microphone could be opened.')}
 asking=false;const off=()=>stream.getTracks().forEach(t=>t.stop());if(!ui.querySelector('[data-s="record"]'))return off();
 try{const mr=new MediaRecorder(stream),chunks=[],me_=rec={id,mr};mr.ondataavailable=e=>chunks.push(e.data);
  mr.onstop=async()=>{off();if(rec===me_)rec=null;if(me_.cancel)return;try{const data=await new Blob(chunks,{type:mr.mimeType}).arrayBuffer(),buf=prepare(id,await decode(data.slice(0)));if(!buf)return msg('I heard only silence. Record again, closer to the mic.');pending[id]={data,buf};msg('Recorded. Tap Play to listen, then Save.')}catch(e){msg('That recording could not be read. Please try again.')}};
  mr.start();setTimeout(()=>{if(mr.state==='recording')mr.stop()},6000);msg('Recording… tap Stop when done (6 seconds at most).')}catch(e){rec=null;off();msg('Recording could not start.')}}
function cancelRec(){if(rec){rec.cancel=true;if(rec.mr.state==='recording')rec.mr.stop();rec=null}}
async function keep(id){const p=pending[id];if(!p)return;delete pending[id];mine[id]=p.buf;startLoop(id);
 try{await files('readwrite',s=>s.put({data:p.data},id));msg('Saved. Your sound is now used in the game.')}catch(e){msg('Applied, but your phone could not save it for next time.')}}
async function reset(id){delete pending[id];delete mine[id];if(ac)startLoop(id);try{await files('readwrite',s=>s.delete(id))}catch(e){}const v={...save.vol};delete v[id];save.vol=v;store();msg('Original sound restored.')}
function msg(t){note=t;soundMenu()}
/* ---- live mixing ---- */
let last_={},birds=0;
function mix(){requestAnimationFrame(mix);if(!ac)return;const on=save.sound&&state==='race'&&S&&!(typeof ui!=='undefined'&&!ui.hidden),t=ac.currentTime,set=(p,v)=>p.setTargetAtTime(v,t,.08);
 const v=on?Math.abs(S.v||0):0,kmh=v*3.6,gas=on&&keys.gas&&!keys.brake,gear=Math.min(4,kmh/45|0),rev=on?Math.min(1,kmh<2?(gas?.35:0):.25+(kmh-gear*45)/60):0;
 const level={engine:on?(gas?1:.55):0,road:Math.min(1,v/40),skid:on&&S.drift&&v>7?1:0,brake:on&&keys.brake&&S.f>6?Math.min(1,v/25):0,mud:on&&v>3&&items.some(e=>e.type==='mud'&&e.in)?1:0,ambient:on?1:0};
 for(const id in loops)set(loops[id].g.gain,level[id]*vol(id));
 if(loops.engine){set(loops.engine.src.playbackRate,.75+rev*1.35+gear*.07);set(loops.engine.f.frequency,gas?900+rev*2600:550+rev*700)}
 if(loops.road)set(loops.road.src.playbackRate,.7+v/60);
 const count=$('#count').textContent;if(on&&count&&count!==last_.count)play('countdown');last_.count=count;
 if(state==='done'&&last_.state==='race')play('finish');last_.state=state;
 if(on){const p=pts[S.i],n=side(S.i),wall=Math.abs((S.x-p.x)*n.x+(S.z-p.z)*n.z)>map.w+3.8;if(wall&&!last_.wall&&v>4)play('collision');last_.wall=wall;
  if(S.off!==last_.off&&v>8)play('suspension');last_.off=S.off;
  if((birds-=1/60)<0){birds=5+rnd()*9;if(!map.snow&&!mine.ambient){const o=ac.createOscillator(),g=ac.createGain(),f=2200+rnd()*1500;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.4,t+.12);g.gain.setValueAtTime(vol('ambient')*.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(master);o.start(t);o.stop(t+.17)}}}}
requestAnimationFrame(mix);
/* ---- sound menu ---- */
const sbtn=(a,id,t)=>`<button data-s="${a}" data-id="${id}">${t}</button>`;
function soundMenu(){init();const y=ui.scrollTop;show(`<h2>Sound</h2><p>${note||'Record your own sounds with the microphone.'}</p>`+Object.entries(SOUNDS).map(([id,[name]])=>`<div class="box"><b>${name}</b> <small>${pending[id]?'not saved yet':mine[id]?'your recording':'original'}</small>
 <label>Volume <b id="v-${id}">${Math.round(vol(id)*100)}%</b><input type="range" data-vol="${id}" min="0" max="100" value="${Math.round(vol(id)*100)}"></label>
 <div class="row">${rec&&rec.id===id?sbtn('stop',id,'■ Stop recording'):(pending[id]?sbtn('save',id,'Save')+sbtn('play',id,'Play')+sbtn('record',id,'Record again'):sbtn('record',id,'● Record')+sbtn('play',id,'Play'))+sbtn('reset',id,'Reset')}</div></div>`).join('')+btn('settings','Back'));ui.scrollTop=y}
/* ---- event chances ---- */
const NAMES={mud:'Mud (ice on snow)',chickens:'Chickens',child:'Adult pedestrian',bridge:'Bridge',boost:'Speed boost',grip:'Grip protection'},DEFAULTS=Object.fromEntries(Object.entries(EVENTS).map(([k,v])=>[k,v.chance]));
const applyProb=()=>{for(const k in EVENTS)EVENTS[k].chance=(save.prob||{})[k]??DEFAULTS[k]};applyProb();
function probSection(){return `<div class="box"><h2>Random event probabilities</h2><p><small>Chance per Short-length stretch. Long tracks roll four times. No bridges on Frostfork.</small></p>`+Object.keys(NAMES).map(k=>`<label>${NAMES[k]}: <b id="p-${k}">${Math.round(EVENTS[k].chance*100)}%</b><input type="range" data-prob="${k}" min="0" max="100" value="${Math.round(EVENTS[k].chance*100)}"></label>`).join('')+'<button data-s="defaults">Reset defaults</button></div>'}
const mapsBase=maps;maps=()=>{const y=ui.scrollTop;mapsBase();ui.querySelector('.wrap').insertAdjacentHTML('beforeend',probSection());ui.scrollTop=y};
const settingsBase=settings;settings=()=>{note='';settingsBase();const b=ui.querySelector('[data-a="sound"]');b.textContent='All sound: '+(save.sound?'on':'off');b.insertAdjacentHTML('afterend','<button class="main" data-s="menu">Sound effects</button>')};
ui.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const{s,id}=b.dataset;
 if(s==='menu'){soundMenu();askMic()}else if(s==='record'){note='';record(id)}else if(s==='stop'){if(rec)rec.mr.stop()}else if(s==='save')keep(id);else if(s==='reset'){if(!rec)reset(id)}else if(s==='play'){init();play(id,true,pending[id]&&pending[id].buf)}else if(s==='defaults'){save.prob={};store();applyProb();maps()}});
ui.addEventListener('input',e=>{const d=e.target.dataset;if(d.vol){save.vol={...save.vol,[d.vol]:e.target.value/100};$('#v-'+d.vol).textContent=e.target.value+'%';store()}
 if(d.prob){save.prob={...save.prob,[d.prob]:e.target.value/100};$('#p-'+d.prob).textContent=e.target.value+'%';applyProb();store()}});
/* leaving the menu or the app switches the microphone off */
ui.addEventListener('click',e=>{if(e.target.closest('[data-a]'))cancelRec()},true);addEventListener('pagehide',cancelRec);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelRec()});
document.head.insertAdjacentHTML('beforeend','<style>.box{border:2px solid #ffffff30;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px}.row{display:flex;flex-wrap:wrap;gap:6px}.row button,.unused{font:700 15px Saira,system-ui;padding:10px 12px;border-radius:10px;border:2px solid #ffffff30}</style>');
