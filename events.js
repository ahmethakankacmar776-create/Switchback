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
/* adult pedestrian: a jointed figure simulated with Verlet physics (cartoon style, no injuries) */
const POSE=[[0,1.95],[0,1.6],[0,1.05],[-.42,1.28],[-.5,.92],[.42,1.28],[.5,.92],[-.17,.56],[-.19,.08],[.17,.56],[.19,.08]];
const BONES=[[0,1,.14,0xd9a066],[1,2,.5,0x2f6f8f],[1,3,.17,0x2f6f8f],[3,4,.13,0xd9a066],[1,5,.17,0x2f6f8f],[5,6,.13,0xd9a066],[2,7,.22,0x39414f],[7,8,.18,0x39414f],[2,9,.22,0x39414f],[9,10,.18,0x39414f]];
const LINKS=[...BONES.map(b=>[b[0],b[1],1]),[0,2,.25],[3,2,.03],[5,2,.03],[7,9,.08]],STEP=1/60;
function pedestrian(i){const a=pts[i],s=side(i),p=POSE.map(([x,y])=>({x:a.x+s.x*x,y:a.y+y,z:a.z+s.z*x}));p.forEach(q=>Object.assign(q,{px:q.x,py:q.y,pz:q.z}));
 const rest=LINKS.map(([m,n])=>Math.hypot(p[m].x-p[n].x,p[m].y-p[n].y,p[m].z-p[n].z));
 const bones=BONES.map(([m,n,t,c])=>box(t,t*(t>.4?.65:1),1,c,0,0,0,world));
 const head=ball(.25,0xd9a066,0,0,0,world),hair=ball(.24,0x3b2a22,0,0,0,world);
 const P={p,rest,bones,head,hair,loose:false,acc:0,wait:0};pose(P);return P}
function pose(P){BONES.forEach(([m,n],k)=>{const a=P.p[m],b=P.p[n],o=P.bones[k];o.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.lookAt(b.x,b.y,b.z);o.scale.z=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)+.08});
 const h=P.p[0];P.head.position.set(h.x,h.y,h.z);P.hair.position.set(h.x,h.y+.1,h.z)}
/* impulse from the car: faster hits throw further and higher; legs are struck first, so the body tumbles */
function strike(P,vx,vz){P.loose=true;P.wait=.5;const v=Math.hypot(vx,vz),up=Math.min(11,1.5+v*.16);
 P.p.forEach((q,k)=>{const low=k>6||k===2,f=low?1.12:.75,r=()=>(Math.random()-.5)*(1+v*.08),h=(vx*f+r())*STEP,w=(vz*f+r())*STEP;q.px=q.x-h;q.pz=q.z-w;q.py=q.y-(up*(low?1.15:.85)+r()*.6)*STEP})}
function simulate(P,dt){P.wait-=dt;P.acc=Math.min(.1,P.acc+dt);while(P.acc>=STEP){P.acc-=STEP;
  P.p.forEach(q=>{const x=q.x,y=q.y,z=q.z;q.x+=(x-q.px)*.997;q.y+=(y-q.py)*.997-9.81*STEP*STEP;q.z+=(z-q.pz)*.997;q.px=x;q.py=y;q.pz=z});
  for(let n=0;n<4;n++)LINKS.forEach(([m,k,stiff],l)=>{const a=P.p[m],b=P.p[k],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1,f=(d-P.rest[l])/d*.5*stiff;a.x+=dx*f;a.y+=dy*f;a.z+=dz*f;b.x-=dx*f;b.y-=dy*f;b.z-=dz*f});
  P.p.forEach(q=>{const floor=surface(q.x,q.z)+.12;if(q.y<floor){const fall=q.y-q.py;q.y=floor;q.py=floor+(fall<-.03?fall*.3:0);q.px=q.x-(q.x-q.px)*.82;q.pz=q.z-(q.z-q.pz)*.82}})}
 pose(P)}
/* how far from the middle the car may go: narrows into the bridge and widens after it (k = samples from its start) */
function railAt(k){const t=k<-1?Math.min(1,(-1-k)/7):k>15?Math.min(1,(k-15)/7):0;return map.w-.4+4.4*t}
function guard(e){const p=pts[S.i],n=side(S.i),k=S.i-e.i+((S.x-p.x)*-n.z+(S.z-p.z)*n.x)/3;if(k<-8||k>22)return;
 const off=(S.x-p.x)*n.x+(S.z-p.z)*n.z,lim=railAt(k);if(Math.abs(off)<=lim)return;
 const s=Math.sign(off),push=off-s*lim,into=(S.vx*n.x+S.vz*n.z)*s;S.x-=n.x*push;S.z-=n.z*push;
 if(into>0){S.vx-=n.x*s*into;S.vz-=n.z*s*into;S.vx*=.98;S.vz*=.98}}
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
  else if(e.type==='child'){e.man=pedestrian(e.i)}
  else{const m=i+7;for(let k=0;k<=14;k++){const d=placed(i+k,0,.06);for(let z=-1;z<=1;z++)box(w*2+1.6,.1,.82,(k+z)%2?0xa8713f:0x93602f,0,0,z,d);
    }
    [-1,1].forEach(s=>{for(let k=-8;k<22;k++){const a=at(i+k,s*(railAt(k)+1.3),0),b=at(i+k+1,s*(railAt(k+1)+1.3),0);
     box(.3,1.6,.3,0x6b442e,a.x,a.y+.6,a.z,world);
     [[.55,.16,.3],[1.3,.2,.24],[-.1,.5,.35]].forEach(([h,thick,wide])=>{if(h<0&&(k<0||k>13))return;const r=box(wide,thick,a.distanceTo(b)+.15,h<0?0x8a5a34:0xb98352,(a.x+b.x)/2,(a.y+b.y)/2+h,(a.z+b.z)/2,world);r.lookAt(b.x,b.y+h,b.z)})}
     const end=at(i+22,s*(railAt(22)+1.3),0);box(.3,1.6,.3,0x6b442e,end.x,end.y+.6,end.z,world)});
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
  else if(e.type==='child'){const P=e.man,hip=P.p[2];
     if(!e.seen&&ahead>0&&ahead<30){e.seen=true;say('Pedestrian ahead!')}
     /* the car's own speed is never changed: it keeps its momentum */
     const fx=Math.sin(S.h),fz=Math.cos(S.h),struck=(!P.loose||P.wait<0)&&Math.hypot(S.vx,S.vz)>1&&P.p.some(q=>{const dx=q.x-S.x,dz=q.z-S.z;return Math.abs(dx*fx+dz*fz)<2.4&&Math.abs(dx*fz-dz*fx)<1.25&&q.y-S.y<1.8&&q.y-S.y>-.5});
     if(struck){strike(P,S.vx,S.vz);play('collision');beep(700,700,.35)}
     if(P.loose)simulate(P,dt)}
  else{guard(e);e.foam.forEach(f=>{f.position.x+=5*dt;if(f.position.x>map.w+40)f.position.x=-map.w-40});if(S.i>=e.i&&S.i<=e.i+14&&(e.knock=(e.knock||0)+S.v*dt)>3.5){e.knock=0;beep(130+Math.random()*50,60,.09,'triangle',.18)}}});
 /* boost pushes toward, never past, the selected speed limit */
 if(S.boostT){const v=Math.hypot(S.vx,S.vz);if(v<top)setSpeed(Math.min(top,v+18*dt))}
 S.v=Math.hypot(S.vx,S.vz)}
