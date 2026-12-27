'use strict';
/* Synthesised game audio, your own sound files (kept in IndexedDB) and event chances. */
const rnd=Math.random.bind(Math),TAU=6.2832;
const SOUNDS={engine:['Engine',.55,1],road:['Road and tyres',.35,1],skid:['Tyre skid',.5,1],brake:['Braking',.35,1],mud:['Mud driving',.6,1],ambient:['Environment',.3,1],
 collision:['Collision',.8],suspension:['Suspension bump',.5],boost:['Boost',.7],grip:['Grip pad',.6],chicken:['Chicken',.6],child:['Child warning',.6],bridge:['Bridge planks',.5],countdown:['Countdown',.5],finish:['Finish',.7]};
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
function play(id,force){if(!ac||(!save.sound&&!force))return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=mine[id]||made[id];g.gain.value=vol(id);s.connect(g).connect(master);s.start();if(force)s.stop(ac.currentTime+5)}
sound=()=>{init()};
beep=f=>play(f===200?'boost':f===500?'grip':f===900?'chicken':f===700?'child':'bridge');
addEventListener('pointerdown',()=>{if(ac&&ac.state!=='running')ac.resume()});
/* ---- custom files ---- */
const open_=new Promise(res=>{try{const r=indexedDB.open('switchback-sounds',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(db=r.result);r.onerror=()=>res()}catch(e){res()}});
const files=(mode,fn)=>open_.then(()=>new Promise((res,rej)=>{if(!db)return rej();const t=db.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>res(r.result);t.onerror=t.onabort=()=>rej()}));
const decode=data=>new Promise((res,rej)=>ac.decodeAudioData(data,res,rej));
function load(){Object.keys(SOUNDS).forEach(id=>files('readonly',s=>s.get(id)).then(v=>v&&decode(v.data.slice(0)).then(b=>{mine[id]=b;startLoop(id)})).catch(()=>{}))}
async function upload(id,file){if(!file||!init())return;if(file.size>8e6)return msg('That file is over 8 MB. Pick a shorter one.');let data,buf;
 try{data=await file.arrayBuffer();buf=await decode(data.slice(0))}catch(e){return msg('Your browser cannot read that file. Try MP3 or WAV.')}
 mine[id]=buf;startLoop(id);try{await files('readwrite',s=>s.put({name:file.name,data},id));msg('Saved.')}catch(e){msg('It works now, but could not be saved for next time.')}}
async function remove(id,all){delete mine[id];if(ac)startLoop(id);try{await files('readwrite',s=>s.delete(id))}catch(e){}if(all){const v={...save.vol};delete v[id];save.vol=v;store()}soundMenu()}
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
function soundMenu(){init();const y=ui.scrollTop;show(`<h2>Sound</h2><p>${note||'Upload MP3, WAV or OGG. Short files work best.'}</p>`+Object.entries(SOUNDS).map(([id,[name]])=>`<div class="box"><b>${name}</b> <small>${mine[id]?'your file':'default'}</small>
 <label>Volume <b id="v-${id}">${Math.round(vol(id)*100)}%</b><input type="range" data-vol="${id}" min="0" max="100" value="${Math.round(vol(id)*100)}"></label>
 <div class="row"><label class="up">Upload<input type="file" data-file="${id}" accept="audio/*,.mp3,.wav,.ogg" hidden></label>${sbtn('play',id,'Play')}${sbtn('reset',id,'Reset')}${mine[id]?sbtn('remove',id,'Remove file'):''}</div></div>`).join('')+btn('settings','Back'));ui.scrollTop=y}
/* ---- event chances ---- */
const NAMES={mud:'Mud (ice on snow)',chickens:'Chickens',child:'Child with candy',bridge:'Bridge',boost:'Speed boost',grip:'Grip protection'},DEFAULTS=Object.fromEntries(Object.entries(EVENTS).map(([k,v])=>[k,v.chance]));
const applyProb=()=>{for(const k in EVENTS)EVENTS[k].chance=(save.prob||{})[k]??DEFAULTS[k]};applyProb();
function probSection(){return `<div class="box"><h2>Random event probabilities</h2><p><small>Chance per Short-length stretch. Long tracks roll four times. No bridges on Frostfork.</small></p>`+Object.keys(NAMES).map(k=>`<label>${NAMES[k]}: <b id="p-${k}">${Math.round(EVENTS[k].chance*100)}%</b><input type="range" data-prob="${k}" min="0" max="100" value="${Math.round(EVENTS[k].chance*100)}"></label>`).join('')+'<button data-s="defaults">Reset defaults</button></div>'}
const mapsBase=maps;maps=()=>{const y=ui.scrollTop;mapsBase();ui.querySelector('.wrap').insertAdjacentHTML('beforeend',probSection());ui.scrollTop=y};
const settingsBase=settings;settings=()=>{note='';settingsBase();const b=ui.querySelector('[data-a="sound"]');b.textContent='All sound: '+(save.sound?'on':'off');b.insertAdjacentHTML('afterend','<button class="main" data-s="menu">Sound effects</button>')};
ui.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const{s,id}=b.dataset;
 if(s==='menu')soundMenu();else if(s==='play'){init();play(id,true)}else if(s==='reset')remove(id,true);else if(s==='remove')remove(id);else if(s==='defaults'){save.prob={};store();applyProb();maps()}});
ui.addEventListener('input',e=>{const d=e.target.dataset;if(d.vol){save.vol={...save.vol,[d.vol]:e.target.value/100};$('#v-'+d.vol).textContent=e.target.value+'%';store()}
 if(d.prob){save.prob={...save.prob,[d.prob]:e.target.value/100};$('#p-'+d.prob).textContent=e.target.value+'%';applyProb();store()}});
ui.addEventListener('change',e=>{const id=e.target.dataset.file;if(id)upload(id,e.target.files[0])});
document.head.insertAdjacentHTML('beforeend','<style>.box{border:2px solid #ffffff30;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px}.row{display:flex;flex-wrap:wrap;gap:6px}.row button,.up{font:700 15px Saira,system-ui;padding:10px 12px;border-radius:10px;border:2px solid #ffffff30}.up{background:var(--mint);color:var(--ink)}</style>');
