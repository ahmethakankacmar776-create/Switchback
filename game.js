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
}
function canvasTex(n,draw){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
const speckle=(base,tracks)=>canvasTex(256,(x,n)=>{x.fillStyle=base;x.fillRect(0,0,n,n);
 if(tracks){x.fillStyle='#00000026';[60,88,160,188].forEach(u=>x.fillRect(u,0,14,n))}
 for(let i=0;i<2600;i++){x.fillStyle=Math.random()<.5?'#ffffff1c':'#0000002a';const s=1+Math.random()*3;x.fillRect(Math.random()*n,Math.random()*n,s,s)}});
const roadTex=canvasTex(512,(x,n)=>{x.fillStyle='#cfae86';x.fillRect(0,0,n,n);
 [[0,50,'#8f9a5a66'],[462,50,'#8f9a5a66'],[105,70,'#9a735055'],[337,70,'#9a735055'],[128,22,'#6e4f3a55'],[360,22,'#6e4f3a55']].forEach(([u,w,c])=>{x.fillStyle=c;x.fillRect(u,0,w,n)});
 for(let i=0;i<7000;i++){x.fillStyle=['#fff2d955','#6b4a3555','#a9866566','#e8d2ae88'][i%4];const s=1+Math.random()**3*7;x.beginPath();x.arc(Math.random()*n,Math.random()*n,s/2,0,7);x.fill()}}),sandTex=speckle('#e6e2da'),puff=canvasTex(64,x=>{const g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64)});
let mult=1,world,pts=[],map,mesh,body,wheels,dust,skid,skidN=0,dustN=0,lastSkid=null,smoke=[],smokeN=0,smokeT=0,balloons=[];
const curve=m=>new THREE.CatmullRomCurve3(m.x.map((x,i)=>new V(x,m.y[i],m.z?m.z[i]:i*m.step)),false,'centripetal');
const side=i=>{const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)];return new V(b.z-a.z,0,a.x-b.x).normalize()};
function ribbon(o1,o2,d1,d2,color,tex,stripe){const p=[],uv=[],col=[],ix=[],A=new THREE.Color(color),B=new THREE.Color(0xfff1dc);
 pts.forEach((c,i)=>{const s=side(i);p.push(c.x+s.x*o1,c.y+d1-(tex===sandTex&&c.sink||0),c.z+s.z*o1,c.x+s.x*o2,c.y+(d2<-1&&d2>-20&&c.sink?-.5:d2)-(tex===sandTex&&c.sink||0),c.z+s.z*o2);uv.push(0,i*.25,1,i*.25);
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
 const cv=curve(m);pts=cv.getSpacedPoints(Math.ceil(cv.getLength()/3));const w=m.w;planEvents();makeTerrain(!!m.snow);
 ribbon(-w,w,0,0,0xffffff,roadTex);
 [-1,1].forEach(s=>{ribbon(s*(w-.1),s*(w+1),.04,.08,0xd9433f,null,true);ribbon(s*(w+1),s*(w+9),0,-1,0x7fd14c,sandTex);});
 arch(4,0x3ee0c5);arch(pts.length-6,0xff7a59);makeCar();
 const buf=n=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-999),3));return g};
 dust=new THREE.Points(buf(160),new THREE.PointsMaterial({map:puff,color:0xf3c9a0,size:2.2,transparent:true,opacity:.55,depthWrite:false}));
 skid=new THREE.Mesh(buf(3600),new THREE.MeshBasicMaterial({color:0x1d1014,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}));
 decorate();buildEvents();dust.frustumCulled=skid.frustumCulled=false;world.add(dust,skid);skidN=dustN=0;lastSkid=null}
const ico=(r,d=1)=>new THREE.IcosahedronGeometry(r,d),cone=(r,h,s=8,v=1)=>new THREE.ConeGeometry(r,h,s,v),cyl=(a,b,h,s=7,v=1)=>new THREE.CylinderGeometry(a,b,h,s,v);
function carModel(c){const paint={roughness:.28,metalness:.4,flatShading:false},g=new THREE.Group(),b=new THREE.Group(),wh=[],W=c.w,has=n=>c.x.includes(n);g.add(b);
 const side3=(pr,width,col,o)=>{const s=new THREE.Shape(pr.map(p=>new THREE.Vector2(p[0],p[1]))),e=new THREE.ExtrudeGeometry(s,{depth:width,bevelThickness:.12,bevelSize:.1,bevelSegments:3});e.translate(0,0,-width/2);e.rotateY(-Math.PI/2);return part(e,col,0,0,0,b,o)};
 side3(c.body,W-.24,c.color,paint);
 const z0=Math.min(...c.body.map(p=>p[0])),z1=Math.max(...c.body.map(p=>p[0])),mid=c.body[0][1]+.35;
 if(c.cab.length){side3(c.cab,W-.5,0x14203a,{roughness:.08,metalness:.8,flatShading:false});const top=c.cab.slice(2),ya=top[0][1];box(W-.4,.12,Math.abs(top[0][0]-top[1][0])+.15,has('chrome')?0xfff6e8:c.color,0,ya+.08,(top[0][0]+top[1][0])/2,b,paint)}
 [-1,1].forEach(s=>{box(.42,.2,.12,0xfff2c0,s*W*.32,mid,z1+.1,b,{emissive:0xffe9a0});box(.42,.18,.12,0xff2244,s*W*.32,mid+.1,z0-.1,b,{emissive:0xcc1133});box(.22,.16,.3,c.color,s*(W/2+.05),c.body[c.body.length-1][1]+.25,.6,b,paint);box(.1,.14,(z1-z0)*.45,0x15101f,s*W/2,c.body[0][1]+.08,0,b)});
 box(W,.22,.25,has('chrome')?0xdfe3ee:0x1b1724,0,c.body[0][1]+.1,z1,b,{metalness:has('chrome')?.9:.2,roughness:.3});box(W,.22,.25,has('chrome')?0xdfe3ee:0x1b1724,0,c.body[0][1]+.1,z0,b,{metalness:has('chrome')?.9:.2,roughness:.3});
 const roof=c.cab.length?c.cab[2][1]+.15:2;
 if(has('wing')){box(W,.09,.45,c.color,0,1.65,z0+.25,b,paint);[-.6,.6].forEach(x=>box(.1,.5,.14,0x15101f,x,1.38,z0+.28,b))}
 if(has('lamps'))[-.55,-.18,.18,.55].forEach(x=>part(cyl(.15,.15,.14,12),0xfff2c0,x,roof+.08,.1,b,{emissive:0x998855}).rotation.x=1.57);
 if(has('stripe'))[-.22,.22].forEach(x=>box(.2,.04,1.1,0x1d2a5c,x,c.body[2][1]+.17,z1-.8,b).rotation.x=.18);
 if(has('rack')){box(W-.5,.1,1.8,0x222222,0,roof+.2,-.6,b);box(1,.4,.9,0xc98a4b,0,roof+.45,-.7,b)}
 if(has('bar'))[-.5,.5].forEach(x=>{box(.12,.8,.12,0xcfd3df,x,mid,z1+.3,b);box(1.3,.12,.12,0xcfd3df,0,mid+x*.6,z1+.3,b)});
 if(has('spare'))part(cyl(c.r*.8,c.r*.8,.32,16),0x17121c,0,c.body[0][1]+.5,z0-.3,b).rotation.x=1.57;
 if(has('fins'))[-1,1].forEach(s=>box(.12,.5,1,c.color,s*(W/2-.15),1.55,z0+.5,b,paint).rotation.x=.22);
 if(has('cage'))[-1,1].forEach(s=>{[-1.1,.3].forEach(z=>box(.11,1.1,.11,0x222222,s*.65,1.65,z,b));box(.11,.11,1.5,0x222222,s*.65,2.2,-.4,b);box(1.4,.11,.11,0x222222,0,2.2,s*.7-.4,b);box(.5,.5,.2,0x333344,s*.35,1.4,-.7,b)});
 [z1-.75,z0+.75].forEach((z,f)=>[-1,1].forEach(s=>{const hub=new THREE.Group(),spin=new THREE.Group();hub.position.set(s*(W/2+.05),c.r,z);hub.add(spin);g.add(hub);
  part(cyl(c.r,c.r,.45,20),0x17121c,0,0,0,spin).rotation.z=1.57;part(cyl(c.r*.62,c.r*.62,.48,14),has('chrome')?0xf0f0f5:0x9a94a8,0,0,0,spin,{metalness:.8,roughness:.3}).rotation.z=1.57;
  [0,1.05,2.1].forEach(a=>box(.5,c.r*1.1,.09,0x44404f,0,0,0,spin).rotation.x=a);wh.push({hub,spin,front:!f})}));
 return{g,b,wh}}
function makeCar(){const m=carModel(car());mesh=m.g;mesh.rotation.order='YXZ';body=m.b;wheels=m.wh;world.add(mesh)}
/* ---------- garage ---------- */
const stage=new THREE.Scene(),gcam=new THREE.PerspectiveCamera(40,1,.1,100);let show3,spinY=.7,held=null,shown;
stage.background=new THREE.Color(0x1d1838);stage.add(new THREE.HemisphereLight(0xdfe8ff,0x3a2a4a,.9));
[[5,8,6,1],[-7,4,-5,.7]].forEach(([x,y,z,i])=>{const l=new THREE.DirectionalLight(0xffffff,i);l.position.set(x,y,z);stage.add(l)});
part(cyl(3.6,3.9,.3,40),0x3b3360,0,-.15,0,stage,{flatShading:false});part(new THREE.TorusGeometry(3.6,.05,8,60),0x3ee0c5,0,.02,0,stage,{emissive:0x3ee0c5}).rotation.x=1.57;
function display(c){if(show3){stage.remove(show3);show3.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}})}show3=carModel(c).g;stage.add(show3);shown=c}
function drawGarage(dt){if(held===null)spinY+=dt*.35;show3.rotation.y=spinY;const a=innerWidth/innerHeight,tall=a<1;gcam.aspect=a;
 gcam.setViewOffset(innerWidth,innerHeight,tall?0:innerWidth*.23,tall?innerHeight*.27:0,innerWidth,innerHeight);
 const d=tall?Math.max(11,6.4/a):11;gcam.position.set(0,d*.34,d);gcam.lookAt(0,.9,0);R.render(stage,gcam)}
const cv0=$('#c');cv0.style.touchAction='none';cv0.addEventListener('pointerdown',e=>{held=e.clientX});
addEventListener('pointermove',e=>{if(held!==null){spinY+=(e.clientX-held)*.012;held=e.clientX}});['pointerup','pointercancel'].forEach(n=>addEventListener(n,()=>held=null));

function fx(){const s=Math.sin(S.h),c=Math.cos(S.h),P=dust.geometry.attributes.position,Q=skid.geometry.attributes.position;
 for(let i=0;i<P.count;i++)if(P.getY(i)>-900)P.setY(i,P.getY(i)+.03);
 const rear=[-1,1].map(k=>[S.x+c*k*1.05-s*1.35,S.y+.12,S.z-s*k*1.05-c*1.35]);
 if(S.v>6&&(S.drift||S.off))rear.forEach(r=>P.setXYZ(dustN++%P.count,r[0]+Math.random()-.5,r[1]+.4,r[2]+Math.random()-.5));
 else P.setY(dustN++%P.count,-999);
 if(S.drift&&S.v>6){if(lastSkid)rear.forEach((r,k)=>{const a=lastSkid[k],w=.2,q=[[a,-w],[a,w],[r,-w],[a,w],[r,w],[r,-w]];
    q.forEach(([p,d])=>Q.setXYZ(skidN++%Q.count,p[0]+c*d,p[1],p[2]-s*d))});lastSkid=rear}else lastSkid=null;
 P.needsUpdate=Q.needsUpdate=true}

/* ---------- natural shapes ---------- */
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
/* joins parts into one mesh; rough = random bumps, shade = colour by height */
function shape(parts){const P=[],C=[];parts.forEach(([geo,col,px=0,py=0,pz=0,rough=0,sy=1])=>{const g=geo.index?geo.toNonIndexed():geo,a=g.attributes.position;
 for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);const q=v=>Math.round(v*50)/50,n=(hash(q(x),q(y),q(z))-.5)*rough;x+=n*2;z+=(hash(q(z),q(x),q(y))-.5)*rough*2;y=y*sy+n;
  const c=new THREE.Color(typeof col==='function'?col(y,hash(q(x),q(z),1)):col).multiplyScalar(.9+hash(q(y),q(x),3)*.2);P.push(x+px,y+py,z+pz);C.push(c.r,c.g,c.b)}});
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(P,3));out.setAttribute('color',new THREE.Float32BufferAttribute(C,3));out.computeVertexNormals();return out}
/* instances are grouped along the road so off-screen groups are skipped */
/* one continuous ground under the whole track; every object is placed on this same surface */
let terra;
const nearestRoad=(x,z)=>{let best=1e18,n=null,s=0,ws=0;for(const q of pts){const d=(q.x-x)**2+(q.z-z)**2,k=1/(d*d+1);s+=q.y*k;ws+=k;if(d<best){best=d;n=q}}return{d:Math.sqrt(best),n,avg:s/ws}};
function makeTerrain(snow){const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z),C=6,x0=Math.min(...xs)-170,z0=Math.min(...zs)-220,nx=Math.ceil((Math.max(...xs)+170-x0)/C)+1,nz=Math.ceil((Math.max(...zs)+260-z0)/C)+1;
 const H=new Float32Array(nx*nz),P=[],col=[],ix=[],base=new THREE.Color(snow?0xe4ecf7:0x63b04a);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*C,z=z0+j*C,r=nearestRoad(x,z),t=Math.max(0,Math.min(1,(r.d-map.w-16)/24));
  const y=(r.n.y-(r.n.sink||0))*(1-t)+r.avg*t-1.1,k=j*nx+i,c=base.clone().multiplyScalar(.9+.16*hash(i,j,2));H[k]=y;P.push(x,y,z);col.push(c.r,c.g,c.b);
  if(i&&j)ix.push(k-nx-1,k-1,k-nx,k-nx,k-1,k)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
 const m=new THREE.Mesh(g,mat(0xffffff,{vertexColors:true}));m.receiveShadow=true;world.add(m);terra={H,x0,z0,nx,nz,C}}
function surface(x,z){const r=nearestRoad(x,z),w=map.w;if(r.d<w+9)return r.n.y-(r.n.sink||0)-Math.max(0,r.d-w-1)/8;
 const{H,x0,z0,nx,nz,C}=terra,u=Math.max(0,Math.min(nx-1.001,(x-x0)/C)),v=Math.max(0,Math.min(nz-1.001,(z-z0)/C)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*nx+i;
 return a+b<1?H[k]*(1-a-b)+H[k+1]*a+H[k+nx]*b:H[k+nx+1]*(a+b-1)+H[k+nx]*(1-a)+H[k+1]*(1-b)}
/* wide objects rest on the lowest point under them, so no edge hangs in the air */
function groundY(x,z,r){return Math.min(surface(x,z),surface(x+r,z),surface(x-r,z),surface(x,z+r),surface(x,z-r))}
function scatter(geo,max,gap,spread,lift,shadow){geo.computeBoundingBox();const reach=Math.max(geo.boundingBox.max.x,geo.boundingBox.max.z);const groups={},o=new THREE.Object3D(),total=max*mult;
 for(let k=0,n=0;k<total*3&&n<total;k++){const i=Math.random()*pts.length|0,d=(Math.random()<.5?-1:1)*(map.w+gap+Math.random()*spread),p=pts[i].clone().addScaledVector(side(i),d),sc=.65+Math.random()*.8;
  if(pts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<map.w+gap-.5||q.sink&&Math.hypot(q.x-p.x,q.z-p.z)<34))continue;n++;(groups[i/90|0]=groups[i/90|0]||[]).push([p,sc,k])}
 Object.values(groups).forEach(list=>{const g=geo.clone(),im=new THREE.InstancedMesh(g,mat(0xffffff,{vertexColors:true}),list.length),box3=new THREE.Box3();
  list.forEach(([p,sc,k],n)=>{o.position.set(p.x,groundY(p.x,p.z,reach*sc*.6)+lift*sc-.4,p.z);o.scale.set(sc,sc*(.8+hash(k,1,2)*.5),sc);o.rotation.y=k*2.4;o.updateMatrix();im.setMatrixAt(n,o.matrix);box3.expandByPoint(o.position)});
  g.boundingSphere=box3.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=45;im.castShadow=!!shadow;im.receiveShadow=true;world.add(im)});geo.dispose()}
function decorate(){const grass=(y,h)=>h<.5?0x5ea843:0x78bd4e,rock=y=>[0x8c7a78,0xa38b7c,0x77707e,0xb29a86][Math.abs(Math.floor(y/2.2))%4];
 scatter(shape([[cyl(.25,.4,2),0x6b442e,0,1],[cone(2,3,9),0x2f7d4f,0,3,0,.3],[cone(1.55,2.6,9),0x388f58,0,4.6,0,.25],[cone(1,2.2,9),0x45a35f,0,6.1,0,.2]]),90,7,30,0,true);
 scatter(shape([[cyl(.28,.45,2.6),0x74492f,0,1.3],[ico(1.8),0x55a845,0,3.6,0,.35],[ico(1.3),0x6fbe4a,1.1,3,.3,.3],[ico(1.2),0x86c84e,-.8,4.3,-.2,.3]]),45,7,26,0,true);
 scatter(shape([[ico(.8),0x4d9a42,0,.4,0,.3,.7],[ico(.55),0x79bb4b,.7,.3,.3,.2]]),130,2.5,14,0);
 scatter(shape([[ico(1),rock,0,.3,0,.45,.65],[ico(.5),0x9a949c,1.1,.1,.4,.2]]),80,2,18,0,true);
 scatter(shape([[cone(.12,.8,4),0x8fc94f,0,.4],[cone(.1,.6,4),0x6fb342,.25,.3],[cone(.1,.65,4),0xb3cf62,-.2,.3,.15]]),500,1.3,10,0);
 scatter(shape([[ico(.16,0),0xffe45c,0,.3],[ico(.14,0),0xff6f9e,.5,.25,.3],[ico(.13,0),0xffffff,-.3,.2,.5]]),160,1.5,8,0);
 /* layered cliffs with grassy tops, and rolling hills behind */
 scatter(shape([[cyl(5,10,18,13,7),(y,h)=>y>7.5?0x6cae46:rock(y),0,9,0,1.5],[cyl(3,6,9,9,4),rock,7,4,2,1.2],[ico(4.5),0x5fa844,0,18,0,1,.4]]),26,22,20,-2);
 scatter(shape([[ico(17,3),grass,0,0,0,2.2,.55]]),18,34,40,-3);
 /* roadside marker posts and bend signs give a sense of speed */
 for(let i=6;i<pts.length-6;i+=7){const s=side(i);[-1,1].forEach(k=>{const p=pts[i].clone().addScaledVector(s,k*(map.w+1.6));
   const m=box(.18,.9,.18,0xfff6e8,p.x,p.y+.4,p.z,world);m.castShadow=false;box(.2,.2,.2,0xe63946,p.x,p.y+.95,p.z,world).castShadow=false});
  const a=side(i-5),b=side(i+5),turn=a.x*b.z-a.z*b.x;if(Math.abs(turn)>.33&&i%2){const p=pts[i].clone().addScaledVector(s,(turn>0?1:-1)*(map.w+3.5)),g=new THREE.Group();
   box(2.2,1,.12,0xffc52e,0,1.5,0,g);[-.6,0,.6].forEach(x=>box(.22,.75,.14,0x22182b,x,1.5,0,g).rotation.z=.6);box(.14,1.2,.1,0x555555,0,.5,0,g);g.position.copy(p);g.rotation.y=Math.atan2(-s.z,s.x);world.add(g)}}
 fences();balloons=[];
 smoke=[];for(let k=0;k<50;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,opacity:0,depthWrite:false}));s.userData.life=0;world.add(s);smoke.push(s)}smokeN=smokeT=0}
function backdrop(){const flat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});
 const haze=(c,a)=>new THREE.Color(c).lerp(new THREE.Color(0xcfe8fa),a).getHex();
 [[620,.45,26],[500,.2,18]].forEach(([dist,a,n],ring)=>{for(let k=0;k<n;k++){const an=(k+hash(k,ring,1)*.7)/n*6.283,h=(ring?55:110)+hash(k,ring,2)*(ring?60:130),r=h*(.9+hash(k,ring,3)*.8);
  const col=(y,j)=>haze(!ring&&y>h*(.18+j*.14)?0xf6faff:ring&&y<-h*.1+j*14?0x5d9a55:j<.5?0x6d7596:0x848aa8,a);
  const m=new THREE.Mesh(shape([[cone(r,h,22,9),col,0,0,0,r*.13],[cone(r*.55,h*.7,14,6),col,r*.6,-h*.15,r*.2,r*.09]]),flat);m.position.set(Math.sin(an)*dist,h/2-35,Math.cos(an)*dist);m.rotation.y=k;sky.add(m)}})}
function clouds(){for(let k=0;k<16;k++){const a=k*2.4,cx=Math.sin(a)*560,cz=Math.cos(a)*560,cy=150+hash(k,5,5)*180;
 for(let j=0;j<9;j++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,opacity:.85,fog:false,depthWrite:false,color:j%3?0xffffff:0xdfeaf8}));
  s.position.set(cx+(j-4)*17*Math.cos(a),cy+hash(j,k,1)*22,cz-(j-4)*17*Math.sin(a));s.scale.set(75+hash(j,k,2)*50,35+hash(j,k,3)*30,1);sky.add(s)}}}

/* fences only on some maps, and only on some stretches */
function fences(){if(['ridge','drop'].includes(map.id.split(':')[0]))return;const col=map.id.startsWith('snake')?0xfff6e8:0x9a5b34;
 const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(col),pts.length*3),o=new THREE.Object3D();let n=0;
 const add=(x,y,z,w,h,d,to)=>{o.position.set(x,y,z);o.rotation.set(0,0,0);if(to)o.lookAt(to);o.scale.set(w,h,d);o.updateMatrix();im.setMatrixAt(n++,o.matrix)};
 for(let i=10;i<pts.length-10;i++){const block=Math.floor(i/30);if(block%3===2)continue;const s=block%2?1:-1,at=j=>pts[j].clone().addScaledVector(side(j),s*(map.w+5)),a=at(i),b=at(i+1);
  if(pts.some(q=>Math.hypot(q.x-a.x,q.z-a.z)<map.w+3))continue;
  add(a.x,a.y+.1,a.z,.22,1.3,.22);[.25,.65].forEach(h=>add((a.x+b.x)/2,(a.y+b.y)/2+h,(a.z+b.z)/2,.1,.14,a.distanceTo(b),new V(b.x,b.y+h,b.z)))}
 im.count=n;world.add(im)}
/* vapor trail: starts at 80 km/h and thickens with speed */
function trail(dt){const k=Math.max(0,Math.min(1,(S.v*3.6-80)/90)),s=Math.sin(S.h),c=Math.cos(S.h);
 smokeT+=dt*55*k;while(smokeT>=1){smokeT--;const p=smoke[smokeN++%smoke.length],x=(smokeN%2?1:-1)*.6;
  p.position.set(S.x+c*x-s*2.4,S.y+.7,S.z-s*x-c*2.4);p.userData={life:1,k}}
 smoke.forEach(p=>{const u=p.userData;u.life=Math.max(0,u.life-dt*1.6);p.material.opacity=u.life*u.life*.6*(u.k||0);p.scale.setScalar(.6+(1-u.life)*3);p.position.y+=dt*.8});
 balloons.forEach((b,i)=>b.position.y+=Math.sin(last/900+i)*dt)}

backdrop();clouds();
/* ---------- race ---------- */
let S=null,state='menu',keys={},audio,osc,gain;
function sound(){if(audio){audio.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 audio=new A();osc=audio.createOscillator();gain=audio.createGain();osc.type='sawtooth';gain.gain.value=0;osc.connect(gain).connect(audio.destination);osc.start()}
function start(m){sound();mult=+String(m.id).split(':')[1]||1;build(m);
 const base=m.id.split(':')[0];save.recent=[base,...save.recent.filter(i=>i!==base)].slice(0,6);store();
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
const limit=c=>Math.min(c.top,(typeof NET!=='undefined'&&NET.active&&NET.limit)||(save.limit||{})[c.id]||c.top);
function step(dt){const c=car(),top=limit(c)/3.6;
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
  else if(keys.gas)f=f<-.5?zero(f,c.brake*dt):f+c.acc*.6*Math.max(0,1-(f/(c.top/3.6))**2)*dt;
  else f=zero(f,(2.5+Math.abs(f)*.08)*dt);
  f-=(pts[Math.min(S.i+1,pts.length-1)].y-pts[S.i].y)/3*7*dt*(Math.abs(f)>1);
  /* tyre grip pulls sideways speed back; low grip means sliding */
  const nl=l*Math.exp(-(S.slip?2.2:S.drift?(S.gripT?6:3):S.gripT?14:9)*dt);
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
 $('#time').textContent=fmt(S.t);$('#dist').textContent=(S.i*.003).toFixed(2)+' / '+((pts.length-6)*.003).toFixed(2)+' km';$('#speed b').textContent=Math.round(S.v*3.6);
 $('#prog').style.backgroundSize=(S.i/(pts.length-6)*100)+'% 100%';
 updateEvents(dt);fx();trail(dt);place(0,dt)}
let last=0;
function loop(now){const dt=Math.min((now-last)/1000||0,.05);last=now;
 if(state==='race')step(dt);
 if(gain){gain.gain.value=save.sound&&state==='race'?.025:0;if(S)osc.frequency.value=45+(S.v*9)%90+S.v}
 if(typeof ghostFrame==='function'&&(state==='race'||state==='done'))ghostFrame(dt);
 if(state==='garage')drawGarage(dt);else if(state==='home')drawLobby(dt);else R.render(scene,cam);requestAnimationFrame(loop)}

/* ---------- menus ---------- */
function show(html,over,cls){hud.hidden=!over;ui.hidden=false;ui.className=cls||(over?'over':'');ui.innerHTML='<div class="wrap">'+html+'</div>';ui.scrollTop=0}
const btn=(a,label,cls='')=>`<button class="${cls}" data-a="${a}">${label}</button>`;
function home(){state='menu';show(`<h1>Switchback<br>Canyon Rally</h1><p>Beat the clock before sundown.</p>${btn('maps','Play','main')}${btn('cars','Cars')}${btn('settings','Settings')}`)}
function preview(m){const p=curve(m).getSpacedPoints(60),xs=p.map(q=>-q.x),zs=p.map(q=>-q.z);
 const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z;
 return `<svg viewBox="${x-20} ${z-20} ${w+40} ${h+40}"><polyline fill="none" stroke="#3ee0c5" stroke-width="4" vector-effect="non-scaling-stroke" points="${p.map((q,i)=>xs[i]+','+zs[i])}"/><circle cx="${xs[60]}" cy="${zs[60]}" r="${h/30}" fill="#ff7a59"/></svg>`}
let tab='Official';
function maps(){state='menu';const len=save.len||1;
 const list=tab==='Recent'?save.recent.map(id=>MAPS.find(m=>m.id===id)).filter(Boolean):MAPS.filter(m=>m.cat===tab);
 const sized=list.map(m=>stretch(m,len));
 show(`<h2>Choose a track</h2><div class="tabs">${['Official','Weekly','Community','Recent'].map(t=>btn('tab:'+t,t,t===tab?'on':'')).join('')}</div>
 <div class="tabs">${[[1,'Short'],[2,'Medium'],[4,'Long']].map(([n,t])=>btn('len:'+n,t,n===len?'on':'')).join('')}</div>
 <div class="grid">${sized.map(m=>`<button class="card" data-a="go:${m.id.split(':')[0]}">${preview(m)}${m.name}<small>${(curve(m).getLength()/1000).toFixed(1)} km</small><small>${save.best[m.id]?'Best '+fmt(save.best[m.id].t):'No time yet'}</small></button>`).join('')||'<p>Race a track and it will appear here.</p>'}</div>
 <p>Car: ${car().name}, limit ${limit(car())} KM/H</p>${btn('cars','Change car')}${btn('home','Back')}`)}
let view=0;
function cars(){if(state!=='garage')view=CARS.indexOf(car());state='garage';const c=CARS[view],sel=c.id===save.car,bar=(n,v,max,t)=>`<small>${n}: ${t}<div class="bar"><i style="width:${v/max*100}%"></i></div></small>`;
 if(shown!==c)display(c);
 show(`<div class="tabs">${CARS.map((k,i)=>btn('view:'+i,(k.id===save.car?'✓ ':'')+k.name,i===view?'on':'')).join('')}</div><h2>${c.name}</h2><p>${c.type}. Drag the car to rotate it.</p>
 ${bar('Acceleration',c.acc,15,c.acc+' / 15')}${bar('Max speed',c.top,235,c.top+' KM/H')}${bar('Handling',c.turn,2.5,c.turn+' / 2.5')}
 <label>Speed limit: <b id="lim">${limit(c)}</b> KM/H<input id="slider" type="range" min="60" max="${c.top}" step="5" value="${limit(c)}"></label>
 ${btn('car:'+c.id,sel?'Selected':'Select this car',sel?'on':'main')}${btn('maps','Pick a track')}${btn('home','Back')}`,false,'garage');
 $('.tabs .on').scrollIntoView({block:'nearest',inline:'center'});
 $('#slider').oninput=e=>{save.limit=Object.assign({},save.limit,{[c.id]:+e.target.value});$('#lim').textContent=e.target.value;store()}}
function settings(){show(`<h2>Settings</h2>${btn('sound','Engine sound: '+(save.sound?'on':'off'))}${btn('sens','Steering: '+({0.8:'gentle',1:'normal',1.25:'sharp'})[save.sens])}${btn('wipe','Erase all records')}${btn('home','Back')}`)}
function pause(){if(state!=='race')return;state='pause';keys={};show(`<h2>Paused</h2>${btn('resume','Resume','main')}${btn('retry','Restart')}${btn('maps','Change track')}${btn('home','Main menu')}`,true)}
function finish(){state='done';const old=save.best[map.id],rec=!old||S.t<old.t;
 if(rec){save.best[map.id]={t:S.t,car:car().name};store()}
 const b=save.best[map.id];
 show(`<h2>${rec?'New record!':'Finished'}</h2><h1>${fmt(S.t)}</h1><p>Best ${fmt(b.t)} in ${b.car}${rec&&old?'<br>'+(old.t-S.t).toFixed(3)+' s faster':''}</p>${btn('retry','Retry','main')}${btn('maps','Change track')}${btn('home','Main menu')}`,true)}

ui.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const [a,v]=el.dataset.a.split(':');
 if(a==='go')start(stretch(MAPS.find(m=>m.id===v),save.len||1));
 else if(a==='view'){view=+v;cars()}
 else if(a==='len'){save.len=+v;store();maps()}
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
