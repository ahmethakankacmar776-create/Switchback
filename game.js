'use strict';
const $=s=>document.querySelector(s),ui=$('#ui'),hud=$('#hud'),V=THREE.Vector3;
let save={car:'pika',best:{},recent:[],sound:true,sens:1};
try{Object.assign(save,JSON.parse(localStorage.getItem('switchback')))}catch(e){}
const store=()=>{try{localStorage.setItem('switchback',JSON.stringify(save))}catch(e){}};
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0');
const car=()=>CARS.find(c=>c.id===save.car)||CARS[0];

/* ---------- world ---------- */
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.5,600);
scene.background=new THREE.Color(0xf29a76);scene.fog=new THREE.Fog(0xf29a76,80,420);
scene.add(new THREE.HemisphereLight(0xffe6d0,0x5a3a55,.95));
const sun=new THREE.DirectionalLight(0xffc48a,.7);sun.position.set(-1,1,.4);scene.add(sun);
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:62;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const mat=c=>new THREE.MeshLambertMaterial({color:c,flatShading:true,side:THREE.DoubleSide});
let world,pts=[],map,mesh;
const curve=m=>new THREE.CatmullRomCurve3(m.x.map((x,i)=>new V(x,m.y[i],i*m.step)),false,'centripetal');
const side=i=>{const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)];return new V(b.z-a.z,0,a.x-b.x).normalize()};
function ribbon(o1,o2,d1,d2,color){const p=[],ix=[];
 pts.forEach((c,i)=>{const s=side(i);p.push(c.x+s.x*o1,c.y+d1,c.z+s.z*o1,c.x+s.x*o2,c.y+d2,c.z+s.z*o2);
  if(i){const k=i*2;ix.push(k-2,k-1,k,k-1,k+1,k)}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
 world.add(new THREE.Mesh(g,mat(color)))}
function box(w,h,d,c,x,y,z,parent){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);parent.add(m);return m}
function arch(i,c){const g=new THREE.Group(),w=map.w+1;box(1,7,1,c,-w,3.5,0,g);box(1,7,1,c,w,3.5,0,g);
 for(let k=0;k<12;k++)box(w/6,1.4,.6,k%2?c:0x2b2140,-w+w/12+k*w/6,6.5,0,g);
 g.position.copy(pts[i]);const s=side(i);g.rotation.y=Math.atan2(-s.z,s.x);world.add(g)}
function build(m){
 if(world){scene.remove(world);world.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}})}
 map=m;world=new THREE.Group();scene.add(world);
 const cv=curve(m);pts=cv.getSpacedPoints(Math.ceil(cv.getLength()/3));
 const w=m.w;
 ribbon(-w,w,0,0,0x6b5366);ribbon(w-.6,w,.03,.03,0xfff6e8);ribbon(-w,-w+.6,.03,.03,0xfff6e8);
 [-1,1].forEach(s=>{ribbon(s*w,s*(w+7),-.05,-.4,0xd99a62);ribbon(s*(w+7),s*(w+45),-.4,-14,0xb66a4f)});
 const types=[[new THREE.CylinderGeometry(.5,.6,4,6),0x3f8f6b,1.8],[new THREE.DodecahedronGeometry(1.8),0x8a4a58,.8],[new THREE.ConeGeometry(4,13,5),0xa9543f,3]];
 const o=new THREE.Object3D();
 types.forEach(([g,c,h],t)=>{const im=new THREE.InstancedMesh(g,mat(c),90);let n=0;
  for(let k=0;k<300&&n<90;k++){const i=Math.random()*pts.length|0,d=(Math.random()<.5?-1:1)*(w+6+t*5+Math.random()*12),s=side(i),p=pts[i].clone().addScaledVector(s,d);
   if(pts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<w+5))continue;
   o.position.set(p.x,p.y+h-1,p.z);o.rotation.y=Math.random()*6;o.updateMatrix();im.setMatrixAt(n++,o.matrix)}
  im.count=n;world.add(im)});
 arch(4,0x3ee0c5);arch(pts.length-6,0xff7a59);makeCar()}
function makeCar(){const c=car();mesh=new THREE.Group();mesh.rotation.order='YXZ';
 box(2,.6,3.8,c.color,0,.8,0,mesh);box(1.7,.6,1.7,0x2b2140,0,1.4,-.3,mesh);box(1.8,.12,1.3,c.color,0,1.75,-.4,mesh);box(2.1,.12,.5,c.color,0,1.45,-1.8,mesh);
 [-.7,.7].forEach(x=>box(.4,.2,.1,0xff3355,x,.9,-1.92,mesh));
 [-1,1].forEach(x=>[-1.3,1.3].forEach(z=>box(.45,.85,.85,0x15101f,x,.45,z,mesh)));
 world.add(mesh)}

/* ---------- race ---------- */
let S=null,state='menu',keys={},audio,osc,gain;
function sound(){if(audio){audio.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 audio=new A();osc=audio.createOscillator();gain=audio.createGain();osc.type='sawtooth';gain.gain.value=0;osc.connect(gain).connect(audio.destination);osc.start()}
function start(m){sound();build(m);
 save.recent=[m.id,...save.recent.filter(i=>i!==m.id)].slice(0,6);store();
 const p=pts[2],n=pts[3];S={x:p.x,z:p.z,y:p.y,h:Math.atan2(n.x-p.x,n.z-p.z),v:0,i:2,t:0,count:3,go:false};
 keys={};document.querySelectorAll('.pad button').forEach(b=>b.classList.remove('on'));
 ui.hidden=true;hud.hidden=false;state='race';place(1)}
function place(k){const b=new V(Math.sin(S.h),0,Math.cos(S.h)),a=pts[S.i],n=pts[Math.min(S.i+2,pts.length-1)];
 mesh.position.set(S.x,S.y,S.z);mesh.rotation.set(-Math.atan2(n.y-a.y,Math.hypot(n.x-a.x,n.z-a.z)||1),S.h,0);
 cam.position.lerp(new V(S.x,S.y+4.8,S.z).addScaledVector(b,-9.5),k);
 cam.lookAt(S.x+b.x*8,S.y+1.2,S.z+b.z*8)}
function step(dt){const c=car(),top=c.top/3.6;
 if(S.count>-.8){S.count-=dt;$('#count').textContent=S.count>0?Math.ceil(S.count):S.count>-.8?'GO!':''}
 if(S.count<=0){
  if(keys.gas)S.go=true;
  if(S.go)S.t+=dt;
  if(keys.gas)S.v+=c.acc*(1-S.v/top)*dt;else S.v-=4*dt;
  if(keys.brake)S.v-=c.brake*dt;
  const slope=(pts[Math.min(S.i+1,pts.length-1)].y-pts[S.i].y)/3;
  S.v=Math.max(0,S.v-(S.v>1?slope*7*dt:0));
  S.h+=((keys.left?1:0)-(keys.right?1:0))*c.turn*save.sens*Math.min(S.v/10,1)*(1-.3*S.v/top)*dt;
  S.x+=Math.sin(S.h)*S.v*dt;S.z+=Math.cos(S.h)*S.v*dt;
  let best=1e9,j=S.i;
  for(let i=Math.max(0,S.i-8);i<Math.min(pts.length,S.i+9);i++){const d=(pts[i].x-S.x)**2+(pts[i].z-S.z)**2;if(d<best){best=d;j=i}}
  S.i=j;const p=pts[j],s=side(j);let off=(S.x-p.x)*s.x+(S.z-p.z)*s.z;S.y=p.y;
  if(Math.abs(off)>map.w&&S.v>18)S.v-=22*dt;
  const lim=map.w+4;
  if(Math.abs(off)>lim){const e=off-Math.sign(off)*lim;S.x-=s.x*e;S.z-=s.z*e;S.v*=1-1.5*dt}
  if(j===0){S.x=p.x;S.z=p.z;S.v=0}
  if(j>=pts.length-6)finish()}
 $('#time').textContent=fmt(S.t);$('#speed b').textContent=Math.round(S.v*3.6);
 $('#prog').style.backgroundSize=(S.i/(pts.length-6)*100)+'% 100%';
 place(1-Math.exp(-9*dt))}
let last=0;
function loop(now){const dt=Math.min((now-last)/1000||0,.05);last=now;
 if(state==='race')step(dt);
 if(gain){gain.gain.value=save.sound&&state==='race'?.025:0;if(S)osc.frequency.value=45+(S.v*9)%90+S.v}
 R.render(scene,cam);requestAnimationFrame(loop)}

/* ---------- menus ---------- */
function show(html,over){hud.hidden=!over;ui.hidden=false;ui.className=over?'over':'';ui.innerHTML='<div class="wrap">'+html+'</div>';ui.scrollTop=0}
const btn=(a,label,cls='')=>`<button class="${cls}" data-a="${a}">${label}</button>`;
function home(){state='menu';show(`<h1>Switchback<br>Canyon Rally</h1><p>Beat the clock before sundown.</p>${btn('maps','Play','main')}${btn('cars','Cars')}${btn('settings','Settings')}`)}
function preview(m){const p=curve(m).getSpacedPoints(60),xs=p.map(q=>-q.x),zs=p.map(q=>-q.z);
 const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z;
 return `<svg viewBox="${x-20} ${z-20} ${w+40} ${h+40}"><polyline fill="none" stroke="#3ee0c5" stroke-width="4" vector-effect="non-scaling-stroke" points="${p.map((q,i)=>xs[i]+','+zs[i])}"/><circle cx="${xs[60]}" cy="${zs[60]}" r="${h/30}" fill="#ff7a59"/></svg>`}
let tab='Official';
function maps(){state='menu';
 const list=tab==='Recent'?save.recent.map(id=>MAPS.find(m=>m.id===id)).filter(Boolean):MAPS.filter(m=>m.cat===tab);
 show(`<h2>Choose a track</h2><div class="tabs">${['Official','Weekly','Community','Recent'].map(t=>btn('tab:'+t,t,t===tab?'on':'')).join('')}</div>
 <div class="grid">${list.map(m=>`<button class="card" data-a="go:${m.id}">${preview(m)}${m.name}<small>${save.best[m.id]?'Best '+fmt(save.best[m.id].t):'No time yet'}</small></button>`).join('')||'<p>Race a track and it will appear here.</p>'}</div>
 <p>Car: ${car().name}</p>${btn('cars','Change car')}${btn('home','Back')}`)}
function cars(){const bar=(n,v,max)=>`<small>${n}<div class="bar"><i style="width:${v/max*100}%"></i></div></small>`;
 show(`<h2>Choose a car</h2><div class="grid">${CARS.map(c=>`<button class="card" data-a="car:${c.id}" style="border-color:${c.id===save.car?'#ff7a59':'#ffffff30'}"><b style="color:#${c.color.toString(16).padStart(6,'0')}">${c.name}</b>${c.id===save.car?' ✓':''}<small>Top speed ${c.top} KM/H</small>${bar('Speed',c.top,225)}${bar('Acceleration',c.acc,15)}${bar('Handling',c.turn,2.3)}${bar('Braking',c.brake,36)}</button>`).join('')}</div>${btn('maps','Pick a track','main')}${btn('home','Back')}`)}
function settings(){show(`<h2>Settings</h2>${btn('sound','Engine sound: '+(save.sound?'on':'off'))}${btn('sens','Steering: '+({0.8:'gentle',1:'normal',1.25:'sharp'})[save.sens])}${btn('wipe','Erase all records')}${btn('home','Back')}`)}
function pause(){if(state!=='race')return;state='pause';keys={};show(`<h2>Paused</h2>${btn('resume','Resume','main')}${btn('retry','Restart')}${btn('maps','Change track')}${btn('home','Main menu')}`,true)}
function finish(){state='done';const old=save.best[map.id],rec=!old||S.t<old.t;
 if(rec){save.best[map.id]={t:S.t,car:car().name};store()}
 const b=save.best[map.id];
 show(`<h2>${rec?'New record!':'Finished'}</h2><h1>${fmt(S.t)}</h1><p>Best ${fmt(b.t)} in ${b.car}${rec&&old?'<br>'+(old.t-S.t).toFixed(3)+' s faster':''}</p>${btn('retry','Retry','main')}${btn('maps','Change track')}${btn('home','Main menu')}`,true)}

ui.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const [a,v]=el.dataset.a.split(':');
 if(a==='go')start(MAPS.find(m=>m.id===v));
 else if(a==='tab'){tab=v;maps()}
 else if(a==='car'){save.car=v;store();cars()}
 else if(a==='sound'){save.sound=!save.sound;store();settings()}
 else if(a==='sens'){save.sens=save.sens===1?1.25:save.sens>1?.8:1;store();settings()}
 else if(a==='wipe'){if(el.dataset.sure){save.best={};save.recent=[];store();el.textContent='Records erased'}else{el.dataset.sure=1;el.textContent='Tap again to erase'}}
 else if(a==='resume'){state='race';ui.hidden=true}
 else if(a==='retry')start(map);
 else ({home,maps,cars,settings})[a]()});
$('#pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.querySelectorAll('.pad button').forEach(b=>{const set=on=>{keys[b.dataset.k]=on;b.classList.toggle('on',on)};
 b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(x){}set(true)});
 ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>set(false)))});
const KEY={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right'};
['keydown','keyup'].forEach(n=>addEventListener(n,e=>{if(KEY[e.key])keys[KEY[e.key]]=n==='keydown';if(e.key==='Escape'&&n==='keydown')pause()}));
addEventListener('contextmenu',e=>e.preventDefault());
build(MAPS[0]);S={x:pts[8].x,y:pts[8].y,z:pts[8].z,h:0,i:8,v:0};place(1);S=null;
home();requestAnimationFrame(loop);
