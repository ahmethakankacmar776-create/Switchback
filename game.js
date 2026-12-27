'use strict';
const $=s=>document.querySelector(s),ui=$('#ui'),hud=$('#hud'),V=THREE.Vector3;
let save={car:'pika',best:{},recent:[],sound:true,sens:1};
try{Object.assign(save,JSON.parse(localStorage.getItem('switchback')))}catch(e){}
const store=()=>{try{localStorage.setItem('switchback',JSON.stringify(save))}catch(e){}};
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0');
const car=()=>CARS.find(c=>c.id===save.car)||CARS[0];

MAPS.forEach(m=>m.w*=1.35);
if(save.ver!==2){save.best={};save.ver=2;store()}
/* ---------- world ---------- */
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;

const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.5,1200);
scene.fog=new THREE.Fog(0xcfe8fa,120,500);
scene.add(new THREE.HemisphereLight(0xcfe8ff,0x9a6a48,.72));
const sun=new THREE.DirectionalLight(0xffe0b0,.75);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.001;
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:200});scene.add(sun,sun.target);
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85,flatShading:true,side:THREE.DoubleSide},o));
/* sky and far mesas follow the camera */
const sky=new THREE.Group();scene.add(sky);
{const g=new THREE.SphereGeometry(900,24,16),p=g.attributes.position,col=[],a=new THREE.Color(0xd6f0ff),b=new THREE.Color(0x2f86e0);
for(let i=0;i<p.count;i++){const c=a.clone().lerp(b,Math.min(1,Math.max(0,p.getY(i)/450)));col.push(c.r,c.g,c.b)}
g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
const flat=c=>new THREE.MeshBasicMaterial({color:c,fog:false,toneMapped:false});
sky.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,toneMapped:false})));
for(let k=0;k<28;k++){const a=k/28*6.283,h=120+(k*53%110),x=Math.sin(a)*620,z=Math.cos(a)*620,r=110+k%4*25;
 const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),flat([0x7f9fc4,0x6f8fb8,0x93b0cf][k%3]));m.position.set(x,h/2-40,z);
 const cap=new THREE.Mesh(new THREE.ConeGeometry(r*.3,h*.3,7),flat(0xf4f9ff));cap.position.set(x,h*.85-39,z);sky.add(m,cap)}
const cl=flat(0xffffff);cl.transparent=true;cl.opacity=.92;
for(let k=0;k<14;k++){const a=k*2.4,cx=Math.sin(a)*500,cz=Math.cos(a)*500,cy=170+k%4*45;
 for(let j=0;j<6;j++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(16+(j*7%14),1),cl);m.position.set(cx+(j-2.5)*20*Math.cos(a),cy+(j%3)*6,cz-(j-2.5)*20*Math.sin(a));m.scale.y=.55;sky.add(m)}}}
function canvasTex(n,draw){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
const speckle=(base,tracks)=>canvasTex(256,(x,n)=>{x.fillStyle=base;x.fillRect(0,0,n,n);
 if(tracks){x.fillStyle='#00000026';[60,88,160,188].forEach(u=>x.fillRect(u,0,14,n))}
 for(let i=0;i<2600;i++){x.fillStyle=Math.random()<.5?'#ffffff1c':'#0000002a';const s=1+Math.random()*3;x.fillRect(Math.random()*n,Math.random()*n,s,s)}});
const roadTex=speckle('#dcc7a2',true),sandTex=speckle('#e6e2da'),puff=canvasTex(64,x=>{const g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64)});
let world,pts=[],map,mesh,body,wheels,dust,skid,skidN=0,dustN=0,lastSkid=null,smoke=[],smokeN=0,smokeT=0,balloons=[];
const curve=m=>new THREE.CatmullRomCurve3(m.x.map((x,i)=>new V(x,m.y[i],i*m.step)),false,'centripetal');
const side=i=>{const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)];return new V(b.z-a.z,0,a.x-b.x).normalize()};
function ribbon(o1,o2,d1,d2,color,tex,stripe){const p=[],uv=[],col=[],ix=[],A=new THREE.Color(color),B=new THREE.Color(0xfff1dc);
 pts.forEach((c,i)=>{const s=side(i);p.push(c.x+s.x*o1,c.y+d1,c.z+s.z*o1,c.x+s.x*o2,c.y+d2,c.z+s.z*o2);uv.push(0,i*.25,1,i*.25);
  const t=stripe&&i%2?B:A;col.push(t.r,t.g,t.b,t.r,t.g,t.b);if(i){const k=i*2;ix.push(k-2,k-1,k,k-1,k+1,k)}});
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);
 if(stripe)g=g.toNonIndexed();g.computeVertexNormals();
 const m=new THREE.Mesh(g,mat(0xffffff,{vertexColors:true,map:tex||null}));m.receiveShadow=true;world.add(m)}
function part(geo,c,x,y,z,parent,o){const m=new THREE.Mesh(geo,mat(c,o));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
const box=(w,h,d,c,x,y,z,p,o)=>part(new THREE.BoxGeometry(w,h,d),c,x,y,z,p,o);
function arch(i,c){const g=new THREE.Group(),w=map.w+1;box(1,7,1,c,-w,3.5,0,g);box(1,7,1,c,w,3.5,0,g);
 for(let k=0;k<12;k++)box(w/6,1.4,.6,k%2?c:0x2b2140,-w+w/12+k*w/6,6.5,0,g);
 g.position.copy(pts[i]);const s=side(i);g.rotation.y=Math.atan2(-s.z,s.x);world.add(g)}
function build(m){
 if(world){scene.remove(world);world.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}})}
 map=m;world=new THREE.Group();scene.add(world);
 const cv=curve(m);pts=cv.getSpacedPoints(Math.ceil(cv.getLength()/3));const w=m.w;
 ribbon(-w,w,0,0,0xffffff,roadTex);
 [-1,1].forEach(s=>{ribbon(s*(w-.1),s*(w+1),.04,.08,0xd9433f,null,true);ribbon(s*(w+1),s*(w+9),0,-.5,0x7fd14c,sandTex);ribbon(s*(w+9),s*(w+55),-.5,-15,0x5fae4c,sandTex)});
 const types=[[new THREE.DodecahedronGeometry(1.5),0x9aa0ad,.5,4,110],[new THREE.ConeGeometry(.5,.9,5),0x63b83f,.3,2,300]];
 const o=new THREE.Object3D();
 types.forEach(([g,c,h,gap,max])=>{const im=new THREE.InstancedMesh(g,mat(c),max);let n=0;im.castShadow=max<200;
  for(let k=0;k<max*3&&n<max;k++){const i=Math.random()*pts.length|0,d=(Math.random()<.5?-1:1)*(w+gap+Math.random()*9),p=pts[i].clone().addScaledVector(side(i),d);
   if(pts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<w+gap-.5))continue;
   const sc=.7+Math.random()*.7;o.position.set(p.x,p.y+h*sc-.5,p.z);o.scale.setScalar(sc);o.rotation.y=Math.random()*6;o.updateMatrix();im.setMatrixAt(n++,o.matrix)}
  im.count=n;world.add(im)});
 arch(4,0x3ee0c5);arch(pts.length-6,0xff7a59);makeCar();
 const buf=n=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-999),3));return g};
 dust=new THREE.Points(buf(160),new THREE.PointsMaterial({map:puff,color:0xf3c9a0,size:2.2,transparent:true,opacity:.55,depthWrite:false}));
 skid=new THREE.Mesh(buf(3600),new THREE.MeshBasicMaterial({color:0x1d1014,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}));
 decorate();dust.frustumCulled=skid.frustumCulled=false;world.add(dust,skid);skidN=dustN=0;lastSkid=null}
function makeCar(){const c=car(),paint={roughness:.3,metalness:.45,flatShading:false};mesh=new THREE.Group();mesh.rotation.order='YXZ';body=new THREE.Group();mesh.add(body);
 const shape=(pts2,width,color,o)=>{const s=new THREE.Shape(pts2.map(p=>new THREE.Vector2(p[0],p[1])));
  const g=new THREE.ExtrudeGeometry(s,{depth:width,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:3});g.translate(0,0,-width/2);g.rotateY(-Math.PI/2);return part(g,color,0,0,0,body,o)};
 shape([[-2,.5],[2,.5],[2.1,.85],[1.1,1.1],[-1.9,1.15],[-2.05,.9]],1.8,c.color,paint);
 shape([[-1.25,1.15],[.85,1.12],[.2,1.72],[-.8,1.74]],1.5,0x161a33,{roughness:.1,metalness:.7});
 box(1.5,.1,1,c.color,0,1.82,-.3,body,paint);box(.35,.04,1.2,0xfff6e8,0,1.22,1.45,body);box(2.1,.1,.5,c.color,0,1.55,-1.9,body,paint);
 [-.7,.7].forEach(x=>{box(.1,.35,.1,0x15101f,x,1.33,-1.9,body);box(.45,.18,.1,0xff2244,x,.92,-2.17,body,{emissive:0xff2244});box(.4,.18,.1,0xfff2c0,x,.82,2.2,body,{emissive:0xffe9a0})});
 wheels=[];[1.35,-1.35].forEach(z=>[-1.05,1.05].forEach(x=>{const hub=new THREE.Group(),spin=new THREE.Group();hub.position.set(x,.5,z);hub.add(spin);mesh.add(hub);
  part(new THREE.CylinderGeometry(.5,.5,.42,18),0x17121c,0,0,0,spin).rotation.z=Math.PI/2;
  [0,1.05,2.1].forEach(a=>box(.46,.62,.1,0xd8d2e0,0,0,0,spin,{metalness:.8,roughness:.3}).rotation.x=a);wheels.push({hub,spin,front:z>0})}));
 world.add(mesh)}
function fx(){const s=Math.sin(S.h),c=Math.cos(S.h),P=dust.geometry.attributes.position,Q=skid.geometry.attributes.position;
 for(let i=0;i<P.count;i++)if(P.getY(i)>-900)P.setY(i,P.getY(i)+.03);
 const rear=[-1,1].map(k=>[S.x+c*k*1.05-s*1.35,S.y+.12,S.z-s*k*1.05-c*1.35]);
 if(S.v>6&&(S.drift||S.off))rear.forEach(r=>P.setXYZ(dustN++%P.count,r[0]+Math.random()-.5,r[1]+.4,r[2]+Math.random()-.5));
 else P.setY(dustN++%P.count,-999);
 if(S.drift&&S.v>6){if(lastSkid)rear.forEach((r,k)=>{const a=lastSkid[k],w=.2,q=[[a,-w],[a,w],[r,-w],[a,w],[r,w],[r,-w]];
    q.forEach(([p,d])=>Q.setXYZ(skidN++%Q.count,p[0]+c*d,p[1],p[2]-s*d))});lastSkid=rear}else lastSkid=null;
 P.needsUpdate=Q.needsUpdate=true}

/* ---------- extra scenery ---------- */
function scatter(geo,colors,max,gap,spread,lift,shadow,spots){const im=new THREE.InstancedMesh(geo,mat(0xffffff),max),o=new THREE.Object3D(),out=[];let n=0;
 for(let k=0;k<max*3&&n<max;k++){let p,sc;
  if(spots){if(k>=spots.length)break;[p,sc]=spots[k]}else{const i=Math.random()*pts.length|0,d=(Math.random()<.5?-1:1)*(map.w+gap+Math.random()*spread);p=pts[i].clone().addScaledVector(side(i),d);sc=.7+Math.random()*.6;
   if(pts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<map.w+gap-.5))continue}
  o.position.set(p.x,p.y+lift*sc-.3,p.z);o.scale.setScalar(sc);o.rotation.y=k;o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,new THREE.Color(colors[k%colors.length]));out.push([p,sc]);n++}
 im.count=n;im.castShadow=!!shadow;world.add(im);return out}
function decorate(){
 const cliffs=scatter(new THREE.CylinderGeometry(6,10,18,6),[0x6f6a7c,0x827a8a,0x9a7468],70,19,16,6,false);
 scatter(new THREE.CylinderGeometry(5,6.3,2.5,6),[0x6cc24a,0x58ad45],70,0,0,16,false,cliffs);
 scatter(new THREE.IcosahedronGeometry(13,1),[0x74c655,0x5cb050,0x8bd060],40,28,40,-4,false);
 const trees=scatter(new THREE.CylinderGeometry(.25,.4,2.4,6),[0x7a4a32],90,8,14,1.2,true);
 scatter(new THREE.IcosahedronGeometry(1.8,0),[0x4fbf5a,0x8fd14f,0xff8fb1,0xffc93c,0x2fae8f],90,0,0,3.2,true,trees);
 scatter(new THREE.ConeGeometry(1.5,5,7),[0x1f8a70,0x35a853],70,11,22,2.5,true);
 scatter(new THREE.OctahedronGeometry(.28),[0xff4f8b,0xffe14f,0xffffff,0x9b6bff,0xff7a2f],600,1.6,7,.35);
 scatter(new THREE.ConeGeometry(.45,.7,5),[0x5fbf3f,0x9bdc55],500,1.4,8,.35);
 /* flags and tents near start and finish */
 [8,14,20,pts.length-18,pts.length-12].forEach((i,k)=>[-1,1].forEach(s=>{const p=pts[i].clone().addScaledVector(side(i),s*(map.w+6)),c=[0xff4f8b,0xffc93c,0x3ee0c5,0x4f8bff,0xff7a2f][k];
  box(.12,4,.12,0xfff6e8,p.x,p.y+2,p.z,world);box(1.3,.8,.08,c,p.x+.7,p.y+3.6,p.z,world);
  if(k%2)part(new THREE.ConeGeometry(2,2.2,4),c,p.x+s*3,p.y+1,p.z,world)}));
 balloons=[];for(let k=0;k<7;k++){const i=(k+.5)/7*pts.length|0,p=pts[i].clone().addScaledVector(side(i),(k%2?1:-1)*(35+k*4)),g=new THREE.Group(),c=[0xff4f8b,0xffc93c,0x3ee0c5,0x9b6bff][k%4];
  part(new THREE.SphereGeometry(4,10,8),c,0,0,0,g,{emissive:c,emissiveIntensity:.25});box(1.4,1.1,1.4,0x7a4a32,0,-5.4,0,g);g.position.set(p.x,p.y+18+k%3*5,p.z);world.add(g);balloons.push(g)}
 fences();
 smoke=[];for(let k=0;k<70;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,opacity:0,depthWrite:false}));s.userData.life=0;world.add(s);smoke.push(s)}smokeN=smokeT=0}
/* fences only on some maps, and only on some stretches */
function fences(){if(['ridge','drop'].includes(map.id))return;const col=map.id==='snake'?0xfff6e8:0x9a5b34;
 const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(col),pts.length*3),o=new THREE.Object3D();let n=0;
 const add=(x,y,z,w,h,d,to)=>{o.position.set(x,y,z);o.rotation.set(0,0,0);if(to)o.lookAt(to);o.scale.set(w,h,d);o.updateMatrix();im.setMatrixAt(n++,o.matrix)};
 for(let i=10;i<pts.length-10;i++){const block=Math.floor(i/30);if(block%3===2)continue;const s=block%2?1:-1,at=j=>pts[j].clone().addScaledVector(side(j),s*(map.w+5)),a=at(i),b=at(i+1);
  if(pts.some(q=>Math.hypot(q.x-a.x,q.z-a.z)<map.w+3))continue;
  add(a.x,a.y+.4,a.z,.22,1.3,.22);[.45,.9].forEach(h=>add((a.x+b.x)/2,(a.y+b.y)/2+h,(a.z+b.z)/2,.1,.14,a.distanceTo(b),new V(b.x,b.y+h,b.z)))}
 im.count=n;world.add(im)}
/* vapor trail: starts at 80 km/h and thickens with speed */
function trail(dt){const k=Math.max(0,Math.min(1,(S.v*3.6-80)/90)),s=Math.sin(S.h),c=Math.cos(S.h);
 smokeT+=dt*55*k;while(smokeT>=1){smokeT--;const p=smoke[smokeN++%smoke.length],x=(smokeN%2?1:-1)*.6;
  p.position.set(S.x+c*x-s*2.4,S.y+.7,S.z-s*x-c*2.4);p.userData={life:1,k}}
 smoke.forEach(p=>{const u=p.userData;u.life=Math.max(0,u.life-dt*1.6);p.material.opacity=u.life*u.life*.6*(u.k||0);p.scale.setScalar(.6+(1-u.life)*3);p.position.y+=dt*.8});
 balloons.forEach((b,i)=>b.position.y+=Math.sin(last/900+i)*dt)}

/* ---------- race ---------- */
let S=null,state='menu',keys={},audio,osc,gain;
function sound(){if(audio){audio.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 audio=new A();osc=audio.createOscillator();gain=audio.createGain();osc.type='sawtooth';gain.gain.value=0;osc.connect(gain).connect(audio.destination);osc.start()}
function start(m){sound();build(m);
 save.recent=[m.id,...save.recent.filter(i=>i!==m.id)].slice(0,6);store();
 const p=pts[2],n=pts[3];S={x:p.x,z:p.z,y:p.y,h:Math.atan2(n.x-p.x,n.z-p.z),v:0,vx:0,vz:0,r:0,st:0,drift:false,i:2,t:0,count:3,go:false};
 keys={};setWheel(0);document.querySelectorAll('.pad button').forEach(b=>b.classList.remove('on'));
 ui.hidden=true;hud.hidden=false;state='race';place(1)}
let camH=0,camY=0;
function place(k,dt=0){const a=pts[S.i],n=pts[Math.min(S.i+2,pts.length-1)],snap=dt===0;
 const pitch=-Math.atan2(n.y-a.y,Math.hypot(n.x-a.x,n.z-a.z)||1),ease=snap?1:1-Math.exp(-6*dt);
 mesh.position.set(S.x,S.y,S.z);mesh.rotation.set(mesh.rotation.x+(pitch-mesh.rotation.x)*ease,S.h,0);
 body.rotation.z+=(-(S.st||0)*Math.min((S.v||0)/30,1)*.07-body.rotation.z)*Math.min(1,dt*8);
 wheels.forEach(w=>{w.spin.rotation.x+=(S.f||0)*dt*2;if(w.front)w.hub.rotation.y=-(S.st||0)*.45});
 camH+=Math.atan2(Math.sin(S.h-camH),Math.cos(S.h-camH))*ease;camY+=(S.y-camY)*ease;
 const x=Math.sin(camH),z=Math.cos(camH),tall=cam.aspect<1,d=tall?9:8,fov=tall?72:58;
 cam.position.set(S.x-x*d,camY+(tall?4.2:3.4),S.z-z*d);cam.lookAt(S.x+x*9,camY+1.3,S.z+z*9);
 if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
 sky.position.copy(cam.position);sun.position.set(S.x-30,S.y+40,S.z+25);sun.target.position.set(S.x,S.y,S.z)}
function step(dt){const c=car(),top=c.top/3.6;
 if(S.count>-.8){S.count-=dt;$('#count').textContent=S.count>0?Math.ceil(S.count):S.count>-.8?'GO!':''}
 if(S.count<=0){
  if(keys.gas||keys.brake)S.go=true;if(S.go)S.t+=dt;
  const input=wheel||((keys.right?1:0)-(keys.left?1:0));
  S.st+=(Math.max(-1,Math.min(1,input*save.sens))-S.st)*Math.min(1,dt*12);
  let s=Math.sin(S.h),co=Math.cos(S.h),f=S.vx*s+S.vz*co,l=S.vx*co-S.vz*s;
  /* start a slide: drift button, braking into a turn, or hard lock at speed */
  if(f>10&&Math.abs(S.st)>.25&&((keys.brake&&Math.abs(S.st)>.7&&f>18)||(Math.abs(S.st)>.95&&f>top*.65)))S.drift=true;
  if(S.drift&&(f<7||(Math.abs(l)<2.5&&Math.abs(S.st)<.6)))S.drift=false;
  const yaw=-S.st*c.turn*Math.max(-1,Math.min(f/12,1))*(S.drift?1.05:1-.4*Math.min(f/top,1));
  S.r+=(yaw-S.r)*Math.min(1,dt*(S.drift?4:10));S.h+=S.r*dt;
  s=Math.sin(S.h);co=Math.cos(S.h);f=S.vx*s+S.vz*co;l=S.vx*co-S.vz*s;
  const zero=(v,d)=>Math.sign(v)*Math.max(0,Math.abs(v)-d);
  if(keys.brake)f=f>.5?Math.max(0,f-c.brake*(S.drift?.6:1)*dt):Math.max(-8,Math.min(f,0)-6*dt);
  else if(keys.gas)f=f<-.5?zero(f,c.brake*dt):f+c.acc*.6*Math.max(0,1-(f/top)**2)*dt;
  else f=zero(f,(2.5+Math.abs(f)*.08)*dt);
  f-=(pts[Math.min(S.i+1,pts.length-1)].y-pts[S.i].y)/3*7*dt*(Math.abs(f)>1);
  /* tyre grip pulls sideways speed back; low grip means sliding */
  const nl=l*Math.exp(-(S.drift?3:9)*dt);
  f=(f<0?-1:1)*Math.sqrt(f*f+(l*l-nl*nl)*(S.drift?.75:.85));l=nl;
  if(Math.abs(l)>Math.abs(f)*.85){l*=.96;S.r*=.9}
  if(S.off&&f>18)f-=18*dt;
  const sp=Math.hypot(f,l);if(sp>top){f*=top/sp;l*=top/sp}S.f=f;
  S.vx=s*f+co*l;S.vz=co*f-s*l;S.x+=S.vx*dt;S.z+=S.vz*dt;
  let best=1e9,j=S.i;
  for(let i=Math.max(0,S.i-8);i<Math.min(pts.length,S.i+9);i++){const d=(pts[i].x-S.x)**2+(pts[i].z-S.z)**2;if(d<best){best=d;j=i}}
  S.i=j;const p=pts[j],n=side(j),off=(S.x-p.x)*n.x+(S.z-p.z)*n.z,lim=map.w+4;const q=pts[Math.min(j+1,pts.length-1)],u=pts[Math.max(j-1,0)],ax=q.x-u.x,az=q.z-u.z,t=2*((S.x-p.x)*ax+(S.z-p.z)*az)/(ax*ax+az*az||1);
  S.y=p.y+(t>0?(q.y-p.y)*Math.min(t,1):(p.y-u.y)*Math.max(t,-1));S.off=Math.abs(off)>map.w+1;
  if(Math.abs(off)>lim){const e=off-Math.sign(off)*lim,into=(S.vx*n.x+S.vz*n.z)*Math.sign(off);S.x-=n.x*e;S.z-=n.z*e;
   if(into>0){S.vx-=n.x*Math.sign(off)*into*1.2;S.vz-=n.z*Math.sign(off)*into*1.2;S.vx*=.96;S.vz*=.96}}
  if(j===0){S.x=p.x;S.z=p.z;S.vx=S.vz=0}
  S.v=Math.hypot(S.vx,S.vz);
  if(j>=pts.length-6)finish()}
 $('#time').textContent=fmt(S.t);$('#speed b').textContent=Math.round(S.v*3.6);
 $('#prog').style.backgroundSize=(S.i/(pts.length-6)*100)+'% 100%';
 fx();trail(dt);place(0,dt)}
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
let wheel=0,grab=null;
function setWheel(v){wheel=v;$('#wheel i').style.transform=`rotate(${v*120}deg)`}
const W=$('#wheel');
W.addEventListener('pointerdown',e=>{e.preventDefault();grab=e.clientX;try{W.setPointerCapture(e.pointerId)}catch(x){}});
W.addEventListener('pointermove',e=>{if(grab!==null)setWheel(Math.max(-1,Math.min(1,(e.clientX-grab)/(W.offsetWidth*.36))))});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>W.addEventListener(n,()=>{grab=null;setWheel(0)}));
const KEY={' ':'drift',ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right'};
['keydown','keyup'].forEach(n=>addEventListener(n,e=>{if(KEY[e.key])keys[KEY[e.key]]=n==='keydown';if(e.key==='Escape'&&n==='keydown')pause()}));
addEventListener('contextmenu',e=>e.preventDefault());
build(MAPS[0]);S={x:pts[8].x,y:pts[8].y,z:pts[8].z,h:0,i:8,v:0,vx:0,vz:0};place(1);S=null;
home();requestAnimationFrame(loop);

['touchstart','touchmove'].forEach(n=>hud.addEventListener(n,e=>{if(e.target.closest('.pad,#wheel'))e.preventDefault()},{passive:false}));
