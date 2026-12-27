'use strict';
/* Frostfork Crossroads: snowy biome. Each section loops back and crosses its own road. */
const LOOP=[[0,0],[0,45],[0,90],[0,150],[0,180],[25,215],[62,220],[85,192],[72,162],[38,150],[0,150],[-40,150],[-72,167],[-80,203],[-60,240],[-25,262],[0,295],[0,335]];
function frost(mult){const x=[],z=[],y=[];for(let k=0;k<mult;k++)LOOP.slice(k?1:0).forEach(p=>{x.push(p[0]);z.push(p[1]+k*335);y.push(0)});
 return{id:'frost'+(mult>1?':'+mult:''),cat:'Official',name:'Frostfork Crossroads',snow:true,step:30,w:9,x,y,z}}
MAPS.splice(1,0,frost(1));
const flatStretch=stretch;stretch=(m,n)=>m.snow?frost(n):flatStretch(m,n);
const snowRoad=speckle('#b9c6d8',true),crossing=i=>pts.findIndex((q,j)=>j-i>20&&Math.hypot(q.x-pts[i].x,q.z-pts[i].z)<2.5);
const greenRibbon=ribbon;ribbon=(o1,o2,d1,d2,color,tex,stripe)=>{if(map.snow){color={0x7fd14c:0xeef4fc,0x5fae4c:0xd8e4f4,0xf0975a:0xd8e4f4,0xd9433f:0x2f6fb5}[color]||color;if(tex===roadTex)tex=snowRoad;if(tex===sandTex){d1-=.08;d2-=.08}}greenRibbon(o1,o2,d1,d2,color,tex,stripe)};
/* no bridges or objects on the junction; mud becomes ice */
const plan=planEvents;planEvents=()=>{const chance=EVENTS.bridge.chance;if(map.snow)EVENTS.bridge.chance=0;plan();EVENTS.bridge.chance=chance;
 if(map.snow){const cross=pts.map((p,i)=>i).filter(i=>crossing(i)>=0).flatMap(i=>[i,crossing(i)]);items=items.filter(e=>cross.every(i=>i<e.i-10||i>e.i+20))}};
const events=buildEvents;buildEvents=()=>{events();if(map.snow)world.traverse(o=>{const c=o.material&&o.material.color;if(c&&(c.getHex()===0x4a2c1c||c.getHex()===0x5c3822))c.setHex(0x8fd3f7)})};
const speak=say;say=t=>speak(map.snow?t.replace('mud','ice').replace('Mud','Ice'):t);
/* own sky, peaks and fog */
const winter=new THREE.Group();sky.add(winter);
{const flat=c=>new THREE.MeshBasicMaterial({color:c,fog:false,toneMapped:false});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(850,20,12),flat(0xaebfd8));dome.material.side=THREE.BackSide;winter.add(dome);
 for(let k=0;k<30;k++){const a=k/30*6.283,h=90+hash(k,7,1)*170,m=new THREE.Mesh(shape([[cone(h*1.1,h,18,7),(y,j)=>y>h*(j*.2-.05)?0xf4f8ff:j<.5?0x6c7f9f:0x8396b5,0,0,0,h*.14]]),new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false}));m.position.set(Math.sin(a)*560,h/2-40,Math.cos(a)*560);winter.add(m)}}
let flakes;
const theme=build;build=m=>{const snow=!!m.snow;sky.children.forEach(c=>c.visible=c===winter?snow:!snow);scene.fog.color.setHex(snow?0xc3d0e4:0xcfe8fa);scene.fog.near=snow?70:120;scene.fog.far=snow?360:500;theme(m);flakes=null;if(snow){
 const P=new Float32Array(1500);for(let i=0;i<1500;i++)P[i]=(Math.random()-.5)*(i%3===1?30:80);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
 flakes=new THREE.Points(g,new THREE.PointsMaterial({map:puff,size:.45,color:0xffffff,transparent:true,depthWrite:false}));flakes.frustumCulled=false;world.add(flakes)}};
const vapor=trail;trail=dt=>{vapor(dt);if(!flakes)return;const a=flakes.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-4*dt;if(y<-6)y+=30;a.setY(i,y)}a.needsUpdate=true;flakes.position.set(cam.position.x,cam.position.y,cam.position.z)};
const summer=decorate;decorate=()=>{if(!map.snow)return summer();const w=map.w,white=0xf1f6ff;
 scatter(shape([[cyl(.25,.4,2),0x5a4032,0,1],[cone(2.2,3,9),0x2c5f55,0,3,0,.3],[cone(1.9,1,9),white,0,4,0,.2],[cone(1.6,2.6,9),0x34695c,0,5,0,.2],[cone(1.3,1,9),white,0,5.9,0,.15],[cone(1,2,9),0x3c7565,0,6.7,0,.15],[cone(.6,.9,9),white,0,7.5]]),170,6,32,0,true);
 scatter(shape([[ico(1.3),0x76839a,0,.4,0,.4,.7],[ico(1),white,0,1,0,.25,.45]]),80,3,18,0,true);
 scatter(shape([[ico(1.6),white,0,0,0,.3,.4]]),150,2.5,14,0);
 scatter(shape([[cone(.35,2,5),0x9fe3ff,0,.9],[cone(.25,1.3,5),0xc8f1ff,.5,.6,.2]]),40,2,12,0);
 scatter(shape([[ico(.8),white,0,.7],[ico(.55),white,0,1.75],[ico(.38),white,0,2.5],[cone(.1,.45,6),0xff8a1f,0,2.5,.5],[cyl(.3,.3,.45),0x22182b,0,2.95],[cyl(.45,.45,.12),0xd8363f,0,2.15]]),9,3,6,0,true);
 scatter(shape([[new THREE.BoxGeometry(5,3,4),0x8a5a38,0,1.5],[cone(4.2,2.4,4),white,0,4.2],[new THREE.BoxGeometry(1,1,.2),0xffd36b,-1.2,1.7,2.05],[new THREE.BoxGeometry(1,1,.2),0xffd36b,1.2,1.7,2.05],[new THREE.BoxGeometry(.6,1.6,.6),0x6d6470,1.5,4.6]]),7,14,14,0,true);
 scatter(shape([[ico(16,3),(y,j)=>j<.5?0xe6eefa:0xf6f9ff,0,0,0,2,.55]]),22,34,45,-3);
 for(let i=6;i<pts.length-6;i+=6)[-1,1].forEach(k=>{const p=pts[i].clone().addScaledVector(side(i),k*(w+1.6));if(pts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<w+1))return;box(.2,1.4,.2,0xff7a2f,p.x,.7,p.z,world).castShadow=false});
 /* the junctions: paved square, stop lines, lamps and signposts */
 pts.forEach((p,i)=>{if(crossing(i)<0||pts[i-1]&&crossing(i-1)>=0)return;const g=new THREE.Group();g.position.set(p.x,0,p.z);world.add(g);
  box(w*2+2.2,.04,w*2+2.2,0xb9c6d8,0,.09,0,g,{map:snowRoad}).castShadow=false;
  [-1,1].forEach(s=>{box(w*2-1,.02,.5,white,0,.13,s*(w+.6),g);box(.5,.02,w*2-1,white,s*(w+.6),.13,0,g);
   [-1,1].forEach(t=>{const x=s*(w+2.5),z=t*(w+2.5);box(.3,5,.3,0x3a3f55,x,2.5,z,g);box(.8,.8,.8,0xffd36b,x,5.2,z,g,{emissive:0xffb83d});box(1,.2,1,white,x,5.7,z,g);box(2.4,.7,.15,0x1f6f50,x,3.6,z,g)})})});
 fences();balloons=[];smoke=[];for(let k=0;k<50;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,opacity:0,depthWrite:false}));s.userData.life=0;world.add(s);smoke.push(s)}smokeN=smokeT=0};
build(MAPS[0]);
