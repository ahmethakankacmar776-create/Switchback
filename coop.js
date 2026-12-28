'use strict';
/* 2-player online CO-OP over Firebase Realtime Database (REST + live stream) */
const NET={active:false},SV={'.sv':'timestamp'};
const DB_URL=(typeof FIREBASE_URL==='string'&&FIREBASE_URL.trim().replace(/\/+$/,''))||'https://switchback-f5cf1-default-rtdb.europe-west1.firebasedatabase.app';
const url=p=>`${DB_URL}/rooms/${p}.json`,sleep=ms=>new Promise(r=>setTimeout(r,ms)),now=()=>Date.now()+(NET.off||0);
async function req(method,path,body){const r=await fetch(url(path),{method,body:body&&JSON.stringify(body)});if(!r.ok)throw r.status;return r.json()}
const other=()=>NET.role==='host'?'guest':'host',me=()=>(NET.room||{})[NET.role]||{},peer=()=>(NET.room||{})[other()];
const send=data=>req('PATCH',NET.code+'/'+NET.role,data).catch(()=>{});
const cbtn=(a,t,cls='')=>`<button class="${cls}" data-c="${a}">${t}</button>`;
function apply(path,data,merge){const k=path.split('/').filter(Boolean);
 if(!k.length){if(merge)for(const x in data)apply(x,data[x]);else NET.room=data||{};return}
 let o=NET.room=NET.room||{};k.slice(0,-1).forEach(x=>o=o[x]=o[x]||{});const last=k[k.length-1];
 if(data===null)delete o[last];else o[last]=merge?Object.assign(o[last]||{},data):data}
function listen(){const es=NET.es=new EventSource(url(NET.code));['put','patch'].forEach(t=>es.addEventListener(t,e=>{if(NET.es!==es)return;const m=JSON.parse(e.data);apply(m.path,m.data,t==='patch');NET.rx=performance.now();update()}))}
/* sends my state: about 10 times a second while racing, slower in menus */
async function pump(session){while(NET.session===session){const d={ts:SV};
 if(state==='race'&&S)Object.assign(d,{r:NET.n,x:S.x,y:S.y,z:S.z,h:S.h,vx:S.vx,vz:S.vz,i:S.i});
 const t0=Date.now();try{const res=await req('PATCH',NET.code+'/'+NET.role,d);NET.off=res.ts-(t0+Date.now())/2}catch(e){}
 await sleep(state==='race'?Math.max(20,100-(Date.now()-t0)):1500);update()}}
function enter(role,code){Object.assign(NET,{active:true,role,code,room:{},n:0,session:Math.random(),lost:false});listen();pump(NET.session)}
async function create(cfg){const id=Math.random().toString(36).slice(2);
 for(let k=0;k<8;k++){const code=String(10000+Math.random()*90000|0);
  try{const old=await req('GET',code);if(old&&old.host){if(Date.now()-old.host.ts<6e5)continue;await req('DELETE',code)}
   const res=await req('PUT',code+'/host',{id,car:save.car,ts:SV,...cfg});NET.off=res.ts-Date.now();enter('host',code);return waiting()}catch(e){if(e!==401)break}}
 message('Could not create a room. Check your internet, the database URL and its rules.')}
async function join(code){const err=t=>{$('#err').textContent=t};if(!/^\d{5}$/.test(code))return err('Enter all 5 digits.');err('Joining…');
 try{const room=await req('GET',code),t=Date.now();if(!room||!room.host||t-room.host.ts>30000)return err('Room not found.');
  if(room.guest){if(t-room.guest.ts<30000)return err('Room is full.');await req('DELETE',code+'/guest')}
  await req('PUT',code+'/guest',{id:Math.random().toString(36).slice(2),car:save.car,ts:SV});enter('guest',code);message('Joined! Starting…')}
 catch(e){err(e===401?'Room is full or closed.':'Connection failed.')}}
function leave(){if(!NET.active)return;const path=NET.role==='host'?NET.code:NET.code+'/guest';NET.active=false;NET.session=0;NET.es.close();fetch(url(path),{method:'DELETE',keepalive:true}).catch(()=>{})}
/* reacts to every room change */
function update(){if(!NET.active||!NET.room.host)return NET.active&&NET.n&&lost();
 const h=NET.room.host,p=peer();
 if(p&&p.ts&&now()-p.ts<15000){
  if(NET.role==='host'&&!NET.starting&&(!h.race||(h.again>h.race.n&&p.again>h.race.n))){NET.starting=true;send({race:{n:(h.race?h.race.n:0)+1,at:SV,seed:1+Math.random()*1e9|0}}).then(()=>NET.starting=false)}
 }else if(NET.n)return lost();
 if(h.race&&h.race.at&&h.race.n>NET.n&&p&&p.car)race(h);
 if(state==='done'&&!NET.lost)results()}
function lost(){if(NET.lost)return;NET.lost=true;state='done';message('The other player left or lost connection.')}
/* both devices build the same road and events from the same seed */
function race(h){NET.n=h.race.n;NET.limit=h.limit;NET.prob=h.prob;NET.goAt=h.race.at+4500;const real=Math.random;let s=h.race.seed;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;
 try{start(stretch(MAPS.find(m=>m.id===h.map)||MAPS[0],h.len))}finally{Math.random=real}
 NET.ghost=carModel(CARS.find(c=>c.id===peer().car)||CARS[0]).g;NET.ghost.rotation.order='YXZ';
 NET.ghost.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.65}});NET.ghost.position.copy(mesh.position);world.add(NET.ghost)}
/* no collision code here: the other car is a ghost */
function ghostFrame(dt){const p=peer();if(!NET.active||!NET.ghost)return;let el=$('#peer');
 if(!el){el=hud.appendChild(Object.assign(document.createElement('div'),{id:'peer'}));el.style.cssText='top:calc(10px + env(safe-area-inset-top));left:calc(10px + env(safe-area-inset-left));right:auto;width:auto;text-align:left;white-space:pre;font-size:13px;line-height:1.4'}
 if(!p||p.r!==NET.n){el.textContent='Friend\nat the start';return}
 const age=Math.min(.35,(performance.now()-NET.rx)/1000),k=1-Math.exp(-10*dt),g=NET.ghost;
 g.position.x+=(p.x+p.vx*age-g.position.x)*k;g.position.y+=(p.y-g.position.y)*k;g.position.z+=(p.z+p.vz*age-g.position.z)*k;
 g.rotation.y+=Math.atan2(Math.sin(p.h-g.rotation.y),Math.cos(p.h-g.rotation.y))*k;
 el.textContent=`Friend\n${Math.round(Math.hypot(p.vx,p.vz)*3.6)} KM/H · ${Math.min(100,Math.round(p.i/(pts.length-6)*100))}%`}
const soloStep=step;step=function(dt){if(!NET.active)return soloStep(dt);const left=(NET.goAt-now())/1000;S.count=Math.min(S.count,Math.max(left,-1))+(left>0?dt:0);if(left<=0){S.go=true;S.t=-left}soloStep(dt);if(S.count<=-.8&&$('#count').textContent)$('#count').textContent=''};
const soloFinish=finish;finish=function(){if(!NET.active)return soloFinish();state='done';send({fin:{n:NET.n,t:S.t},r:NET.n,i:S.i,vx:0,vz:0});me().fin={n:NET.n,t:S.t};results()};
function results(){const row=(who,p)=>`<p>${who}: <b>${p&&p.fin&&p.fin.n===NET.n?fmt(p.fin.t):'still driving…'}</b></p>`,asked=me().again>NET.n,
 html=`<h2>Race results</h2>${row('You',me())}${row('Friend',peer())}${asked?'<p>Waiting for your friend to tap Again…</p>':''}${cbtn('again','Again','main')}${cbtn('exit','Exit')}`;
 if(html!==NET.shown||ui.hidden){NET.shown=html;show(html,true)}}
const soloPause=pause;pause=function(){if(!NET.active)return soloPause();if(state!=='race')return;keys={};setWheel(0);show(`<h2>Menu</h2><p>The race keeps running.</p>${cbtn('resume','Resume','main')}${cbtn('exit','Exit')}`,true)};
/* ---------- screens ---------- */
function message(text){show(`<h2>CO-OP</h2><p>${text}</p>${cbtn('exit','Exit','main')}`)}
function waiting(){show(`<h2>Room code</h2><h1>${NET.code}</h1><p>Waiting for the second player. The race starts when they join.</p>${cbtn('exit','Cancel')}`)}
function coopMenu(){state='menu';show(DB_URL?`<h2>CO-OP</h2><p>Your car: ${car().name}</p>${cbtn('setup','Create room','main')}${cbtn('joinform','Join room')}${cbtn('exit','Back')}`:`<h2>CO-OP is not set up yet</h2><p>Add your Firebase database URL to config.js.</p>${cbtn('exit','Back','main')}`)}
const select=(id,label,list)=>`<label>${label}<select id="${id}">${list.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`;
ui.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;const a=b.dataset.c;
 if(a==='open')coopMenu();
 else if(a==='setup')show(`<h2>Race settings</h2>${select('map','Map',MAPS.map(m=>[m.id,m.name]))}${select('len','Track length',[[1,'Short'],[2,'Medium'],[4,'Long']])}${select('max','Speed limit',[235,200,170,140,110,80].map(v=>[v,v+' KM/H']))}${cbtn('create','Create room','main')}${cbtn('open','Back')}`);
 else if(a==='create'){const cfg={map:$('#map').value,len:+$('#len').value,limit:+$('#max').value,prob:Object.fromEntries(Object.entries(EVENTS).map(([k,v])=>[k,v.chance]))};message('Creating room…');create(cfg)}
 else if(a==='joinform')show(`<h2>Join room</h2><input id="code" inputmode="numeric" maxlength="5" placeholder="00000" autocomplete="off"><p id="err"></p>${cbtn('join','Join','main')}${cbtn('open','Back')}`);
 else if(a==='join')join($('#code').value.trim());
 else if(a==='again'){me().again=NET.n+1;send({again:NET.n+1});results()}
 else if(a==='resume')ui.hidden=true;
 else home()});
addEventListener('pagehide',leave);
home=function(){leave();NET.ghost=null;const el=$('#peer');if(el)el.remove();state='home';
 show(`<h1>Switchback<br>Canyon Rally</h1>${btn('maps','Play','main')}${cbtn('open','CO-OP','main')}${btn('cars','Cars')}${btn('settings','Settings')}`,false,'home')};
/* ---------- showroom behind the main menu ---------- */
let lobby,turners;
function drawLobby(dt){if(!lobby){lobby=new THREE.Scene();lobby.background=new THREE.Color(0x151129);lobby.fog=new THREE.Fog(0x151129,22,45);
  lobby.add(new THREE.HemisphereLight(0xdfe8ff,0x3a2a4a,.9));const l=new THREE.DirectionalLight(0xfff0dd,.9);l.position.set(5,10,7);lobby.add(l);
  part(new THREE.PlaneGeometry(80,80),0x241e42,0,-.32,0,lobby,{roughness:.3,metalness:.5}).rotation.x=-Math.PI/2;
  for(let k=-4;k<=4;k++)box(.25,9,.1,k%2?0xff7a59:0x3ee0c5,k*3,4,-20,lobby,{emissive:k%2?0xff7a59:0x3ee0c5});
  turners=[[0,0,.5],[-3.4,-6.5,-.35],[3.4,-6.5,.28],[-4.8,-13,.42],[4.8,-13,-.55]].map(([x,z,speed],k)=>{const g=carModel(CARS[(k*3)%CARS.length]).g;g.position.set(x,0,z);g.rotation.y=k;lobby.add(g);
   part(new THREE.CylinderGeometry(2.9,3.1,.3,32),0x3b3360,x,-.16,z,lobby);part(new THREE.TorusGeometry(2.9,.05,6,48),0x3ee0c5,x,.02,z,lobby,{emissive:0x3ee0c5}).rotation.x=1.571;return{g,speed}})}
 turners.forEach(t=>t.g.rotation.y+=t.speed*dt);const a=innerWidth/innerHeight;gcam.aspect=a;gcam.fov=a<1?52:40;
 gcam.setViewOffset(innerWidth,innerHeight,a<1?0:innerWidth*.2,a<1?innerHeight*.2:0,innerWidth,innerHeight);gcam.position.set(0,6.5,15);gcam.lookAt(0,0,-4);R.render(lobby,gcam);gcam.fov=40}
home();
