'use strict';
/* Random road events. chance = odds per "short track length" of road
   (a Long track rolls four times). gap = 3 m road samples between events. */
const EVENTS={bridge:{chance:.35},mud:{chance:.45},boost:{chance:.5},grip:{chance:.2},chickens:{chance:.25},child:{chance:.08}};
const EVENT_GAP=30;
let items=[],tip,tipT=0;
/* every successful roll gets its own stretch of road, so none is dropped */
function planEvents(){items=[];const coop=typeof NET!=='undefined'&&NET.active&&NET.prob,rolls=[];
 Object.keys(EVENTS).forEach(type=>{const c=coop?coop[type]??EVENTS[type].chance:EVENTS[type].chance;if(type==='bridge'&&map.snow)return;for(let k=0;k<mult;k++)if(Math.random()<c)rolls.push(type)});
 rolls.sort(()=>Math.random()-.5);
 const near=(a,b)=>Math.hypot(pts[a].x-pts[b].x,pts[a].z-pts[b].z)<2.5,cross=map.snow?pts.map((p,i)=>i).filter(i=>pts.some((q,j)=>Math.abs(j-i)>20&&near(i,j))):[];
 const free=[];for(let i=25;i<pts.length-35;i++)if(cross.every(c=>c<i-8||c>i+18))free.push(i);
 if(!free.length)return;const part_=free.length/Math.max(1,rolls.length);
 rolls.forEach((type,n)=>items.push({type,i:free[Math.min(free.length-1,(n+Math.random()*Math.max(0,1-16/part_))*part_|0)]}));
 /* bridge: arch the road, lower the ground under it */
 items.filter(e=>e.type==='bridge').forEach(e=>{e.base=pts[e.i+7].y;for(let k=0;k<=14;k++){const a=Math.sin(Math.PI*k/14),p=pts[e.i+k],lift=1.8*a;p.y+=lift;p.sink=a>0.01?lift+3.5*Math.min(1,a*2.5):0}})}
function at(i,off,h){const p=pts[i].clone().addScaledVector(side(i),off);p.y+=h;return p}
function placed(i,off,h){const g=new THREE.Group(),s=side(i);g.position.copy(at(i,off,h));g.rotation.y=Math.atan2(-s.z,s.x);world.add(g);return g}
const ball=(r,c,x,y,z,g)=>part(new THREE.IcosahedronGeometry(r,1),c,x,y,z,g);
function chicken(){const g=new THREE.Group();ball(.55,0xffffff,0,.7,0,g);ball(.3,0xffffff,0,1.25,.4,g);box(.1,.2,.25,0xe63946,0,1.6,.4,g);box(.14,.1,.3,0xff9f1c,0,1.22,.75,g);
 [-.2,.2].forEach(x=>box(.08,.4,.08,0xff9f1c,x,.2,0,g));g.wings=[-1,1].map(k=>box(.1,.35,.6,0xf1f1f1,k*.55,.75,0,g));world.add(g);return g}
function kid(){const g=new THREE.Group();[-.18,.18].forEach(x=>box(.22,.6,.25,0x3557c9,x,.3,0,g));box(.7,.75,.42,0xffc52e,0,.98,0,g);ball(.34,0xf1b98c,0,1.68,0,g);ball(.36,0x6b3f2a,0,1.82,-.08,g);
 [-.11,.11].forEach(x=>box(.07,.07,.05,0x22182b,x,1.7,.32,g));box(.06,.7,.06,0xffffff,.52,1.3,.15,g);ball(.27,0xff4f9a,.52,1.75,.15,g);ball(.14,0x3ee0c5,.52,1.75,.36,g);world.add(g);return g}
function buildEvents(){const w=map.w;
 items.forEach(e=>{const i=e.i,dir=Math.random()<.5?-1:1;
  if(e.type==='mud'){e.len=11;e.a=dir<0?-w:-w*.3;e.b=dir<0?w*.3:w;const P=[],ix=[];
   for(let k=0;k<=e.len;k++){const end=k===0||k===e.len?2.5:0,l=at(i+k,e.a+end+Math.random(),.07),r=at(i+k,e.b-end-Math.random(),.07);P.push(l.x,l.y,l.z,r.x,r.y,r.z);if(k){const n=k*2;ix.push(n-2,n-1,n,n-1,n+1,n)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();world.add(new THREE.Mesh(g,mat(0x4a2c1c,{roughness:.25,metalness:.25})));
   for(let k=0;k<45;k++)ball(.12+Math.random()*.25,0x5c3822,0,0,0,world).position.copy(at(i+1+(Math.random()*(e.len-2)|0),e.a+Math.random()*(e.b-e.a),0))}
  else if(e.type==='boost'||e.type==='grip'){e.off=(Math.random()-.5)*w;const g=placed(i,e.off,.12),boost=e.type==='boost',c=boost?0x19e6ff:0x7dff4f,glow={emissive:c,emissiveIntensity:.9};
   if(boost){box(4,.08,5,0x10294a,0,0,0,g);[-1.5,0,1.5].forEach(z=>[-1,1].forEach(k=>box(2,.1,.45,c,k*.75,.06,z,g,glow).rotation.y=k*.6))}
   else{part(new THREE.CylinderGeometry(2.4,2.4,.1,6),0x17331f,0,0,0,g);part(new THREE.TorusGeometry(2.1,.18,6,6),c,0,.1,0,g,glow).rotation.x=1.571;box(2,.1,.55,c,0,.1,0,g,glow);box(.55,.1,2,c,0,.1,0,g,glow)}}
  else if(e.type==='chickens'){e.dir=dir;e.birds=[0,1,2].map(k=>({m:chicken(),i:i+k,off:-dir*(w+2+k*1.5),h:0}))}
  else if(e.type==='child'){e.dir=dir;e.off=0;e.m=kid()}
  else{const m=i+7;for(let k=0;k<=14;k++){const d=placed(i+k,0,.06);for(let z=-1;z<=1;z++)box(w*2+1.6,.1,.82,(k+z)%2?0xa8713f:0x93602f,0,0,z,d);
     [-1,1].forEach(s=>{box(.3,1.4,.3,0x6b442e,s*(w+.9),.6,0,d);box(.18,.18,3.2,0xb98352,s*(w+.9),1.2,0,d);box(.6,.5,3.2,0x8a5a34,s*(w+.6),-.35,0,d)})}
    [3,7,11].forEach(k=>{const d=placed(i+k,0,0);[-1,1].forEach(s=>box(1.1,6,1.1,0x8c8490,s*w*.8,-3.3,0,d))});
    const s=side(m),g=new THREE.Group();g.position.set(pts[m].x,e.base-2.6,pts[m].z);g.rotation.y=Math.atan2(-s.z,s.x);world.add(g);
    box(w*2+90,2,15,0x2f9fe0,0,-1,0,g,{roughness:.15,metalness:.35});e.foam=[];for(let k=0;k<40;k++)e.foam.push(box(.5+Math.random(),.02,.12,0xdff6ff,(Math.random()-.5)*(w*2+80),.02,(Math.random()-.5)*13,g));
    [-1,1].forEach(s=>{for(let k=-8;k<=8;k++)ball(1+Math.random(),0x8d8791,k*(w+45)/8+Math.random()*3,-.6,s*8,g)})}});
 tip=$('#tip')||hud.appendChild(Object.assign(document.createElement('div'),{id:'tip'}));
 tip.style.cssText='top:120px;width:100%;text-align:center;font:italic 800 24px Saira,system-ui;text-shadow:0 2px 6px #000';tip.textContent='';tipT=0}
function beep(f,to,dur,type='square',vol=.08){if(!audio||!save.sound)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur)}
function say(text){tip.textContent=text;tipT=1.8}
function setSpeed(v){const now=Math.hypot(S.vx,S.vz);if(now<.1)return;const k=Math.max(0,v)/now;S.vx*=k;S.vz*=k;S.v=Math.max(0,v)}
/* runs every frame after the driving physics */
function updateEvents(dt){const c=car(),top=limit(c)/3.6,p=pts[S.i],n=side(S.i),lat=(S.x-p.x)*n.x+(S.z-p.z)*n.z,near=q=>Math.hypot(S.x-q.x,S.z-q.z);
 S.gripT=Math.max(0,(S.gripT||0)-dt);S.boostT=Math.max(0,(S.boostT||0)-dt);S.slip=false;if((tipT-=dt)<0)tip.textContent='';
 items.forEach(e=>{const ahead=e.i-S.i;
  if(e.type==='mud'){if(S.i>=e.i&&S.i<e.i+e.len&&lat>e.a&&lat<e.b){const slow=top*(S.gripT?.8:.45),v=Math.hypot(S.vx,S.vz);S.slip=!S.gripT;if(v>slow)setSpeed(Math.max(slow,v-(S.gripT?6:20)*dt));
     if(S.slip&&v>5)S.h+=Math.sin(S.t*11)*.35*dt;if(!e.in)say(S.gripT?'Grip holds in the mud':'Mud!');e.in=true}else e.in=false}
  else if(e.type==='boost'||e.type==='grip'){if(!e.used&&near(at(e.i,e.off,0))<3.4){e.used=true;if(e.type==='boost'){S.boostT=1.6;say('Boost!');beep(200,900,.6,'sawtooth')}else{S.gripT=8;say('Grip protection');beep(500,1000,.3,'sine')}}}
  else if(e.type==='chickens')e.birds.forEach(b=>{if(ahead<22||b.go)b.go=true;if(b.go&&Math.abs(b.off)<map.w+9)b.off+=e.dir*(b.hit?14:2.6)*dt;
     b.h=Math.max(0,b.h-6*dt);const q=at(b.i,b.off,b.h+(b.go?Math.abs(Math.sin(S.t*14+b.i))*.18:0));b.m.position.copy(q);b.m.rotation.y=Math.atan2(n.x*e.dir,n.z*e.dir);b.m.wings.forEach((w,k)=>w.rotation.z=b.hit?Math.sin(S.t*40)*1.2*(k?1:-1):0);
     if(!b.hit&&b.h<.1&&near(q)<2){b.hit=true;b.go=true;b.h=3;setSpeed(Math.hypot(S.vx,S.vz)-15/3.6);say('Cluck! -15 km/h');beep(900,300,.25)}})
  else if(e.type==='child'){const kid=at(e.i,e.off,0),dx=kid.x-S.x,dz=kid.z-S.z,dist=Math.hypot(dx,dz),v=Math.hypot(S.vx,S.vz);
     /* stays mid-road, then walks slowly to one side */
     if(!e.walk&&ahead>-3&&ahead<14){e.walk=true;e.dir=lat>0?-1:1;say('Child on the road!');beep(700,700,.35)}
     if(e.walk)e.off=e.dir*Math.min(map.w+4,Math.abs(e.off)+2*dt);
     /* automatic emergency braking: the car is held short of the child and can never reach them */
     const along=v>.1?(dx*S.vx+dz*S.vz)/v:0,beside=v>.1?Math.abs(dx*S.vz-dz*S.vx)/v:dist;
     if(along>0&&beside<3){const safe=Math.sqrt(2*30*Math.max(0,along-4.5));if(v>safe){setSpeed(safe);if(!e.braked){e.braked=true;say('Emergency stop!');beep(700,700,.35)}}}
     e.m.position.copy(at(e.i,e.off,0));e.m.rotation.y=Math.atan2(S.x-kid.x,S.z-kid.z)}
  else{e.foam.forEach(f=>{f.position.x+=5*dt;if(f.position.x>map.w+40)f.position.x=-map.w-40});if(S.i>=e.i&&S.i<=e.i+14&&(e.knock=(e.knock||0)+S.v*dt)>3.5){e.knock=0;beep(130+Math.random()*50,60,.09,'triangle',.18)}}});
 /* boost pushes toward, never past, the selected speed limit */
 if(S.boostT){const v=Math.hypot(S.vx,S.vz);if(v<top)setSpeed(Math.min(top,v+18*dt))}
 S.v=Math.hypot(S.vx,S.vz)}
