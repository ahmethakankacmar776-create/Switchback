'use strict';
/* Five original cars. Profiles are [along, height]; four numbers make a curve: [bendAlong, bendHeight, along, height].
   body = lower shell, glass = windows, roof = painted roof. w = width, r = wheel radius, axle = wheel positions. */
const GARAGE=[
 {id:'bubble',name:'Bubble 62',type:'Retro',color:0x8fbfe0,w:1.9,r:.55,axle:[1.35,-1.3],
  body:[[-1.9,.55],[1.9,.55],[2.35,.6,2.15,.95],[1.7,1.35,.8,1.38],[-1.5,1.4],[-2.3,1.3,-2.2,.75]],glass:[[-1.45,1.38],[.85,1.36],[.5,2.25,-.35,2.25],[-1.35,2.2,-1.45,1.38]],roof:[[-1.15,2.05],[.35,2.05],[0,2.36,-.4,2.36],[-.9,2.36,-1.15,2.05]],x:['fenders','round','chrome','cream']},
 {id:'shoe',name:'Sole Speeder',type:'Novelty sneaker',color:0x8a5be0,w:2,r:.55,axle:[1.45,-1.35],
  body:[[-2.2,.55],[2.3,.55],[2.9,.8,2.35,1.25],[1.5,1.45,.7,1.55],[.1,1.15,-1,1.2],[-1.6,1.9,-2.15,1.85],[-2.4,1.3,-2.2,.55]],glass:[[.45,1.45],[.95,1.5],[.55,2.2],[.3,2.15]],x:['sole','laces','loop','open']},
 {id:'night',name:'Nightfall GT',type:'Fastback sedan',color:0x14141c,w:2.05,r:.55,axle:[1.55,-1.45],
  body:[[-2.4,.45],[2.45,.45],[2.65,.7,2.35,.92],[1.6,1.12,.85,1.18],[-1.9,1.3],[-2.55,1.25,-2.45,.7]],glass:[[-1.9,1.26],[.9,1.16],[.15,1.85,-.45,1.86],[-1.1,1.85,-1.9,1.26]],roof:[[-1.15,1.74],[.1,1.73],[-.2,1.93,-.55,1.93],[-.9,1.93,-1.15,1.74]],x:['strip','vents','lip']},
 {id:'pocket',name:'Pocket Pop',type:'City car',color:0xe02b35,w:1.85,r:.55,axle:[1.05,-1],
  body:[[-1.45,.55],[1.45,.55],[1.75,.65,1.6,1.05],[1.3,1.28,.8,1.35],[-1.35,1.45],[-1.7,1.3,-1.6,.6]],glass:[[-1.3,1.42],[.85,1.33],[.25,2.25,-.2,2.27],[-1.15,2.3,-1.3,1.42]],roof:[[-1.1,2.12],[.15,2.12],[-.1,2.38,-.4,2.38],[-1,2.38,-1.1,2.12]],x:['round','star','black']},
 {id:'streak',name:'Silver Streak',type:'Street tuner',color:0xc9ced8,w:2.05,r:.56,axle:[1.45,-1.4],
  body:[[-2.25,.42],[2.35,.42],[2.55,.62,2.3,.9],[1.5,1.08,.8,1.16],[-1.5,1.3],[-2.35,1.28,-2.3,.7]],glass:[[-1.4,1.28],[.85,1.15],[0,1.82],[-.85,1.82]],roof:[[-.95,1.72],[.1,1.72],[-.1,1.9],[-.75,1.9]],x:['wing','stripes','strip','splitter']}];
GARAGE.forEach(c=>Object.assign(c,{top:210,acc:13,turn:2,brake:30}));
CARS.splice(0,CARS.length,...GARAGE);
carModel=c=>{const g=new THREE.Group(),b=new THREE.Group(),wh=[],W=c.w,has=n=>c.x.includes(n);g.add(b);
 const paint={roughness:.22,metalness:.5,flatShading:false,envMap:env},chrome={roughness:.12,metalness:.95,flatShading:false,envMap:env},dark=0x111016;
 const slab=(pr,width,color,o,bevel=.16)=>{const s=new THREE.Shape();s.moveTo(pr[0][0],pr[0][1]);pr.slice(1).forEach(p=>p.length>2?s.quadraticCurveTo(...p):s.lineTo(...p));
  const e=new THREE.ExtrudeGeometry(s,{depth:width-bevel*2,curveSegments:14,bevelThickness:bevel,bevelSize:bevel*.7,bevelSegments:5});e.translate(0,0,-(width-bevel*2)/2);e.rotateY(-Math.PI/2);return part(e,color,0,0,0,b,o)};
 const ys=c.body.map(p=>p[1]),low=ys[0],front=Math.max(...c.body.map(p=>p[p.length-2])),back=Math.min(...c.body.map(p=>p[p.length-2]));
 slab(c.body,W,c.color,paint,.22);
 if(!has('open')){slab(c.glass,W-.32,0x101a30,{roughness:.05,metalness:.85,flatShading:false,envMap:env});slab(c.roof,W-.38,has('cream')?0xf4ead2:has('black')?dark:c.color,paint,.12);
  [-1,1].forEach(s=>box(.05,.62,.1,has('black')?dark:c.color,s*(W/2-.14),1.62,-.45,b,paint))}
 else{slab(c.glass,W-.4,0x9fd8ff,{transparent:true,opacity:.45,flatShading:false},.05);[-.4,.4].forEach(x=>box(.55,.8,.22,dark,x,1.35,-.65,b));box(W-.5,.1,1.5,dark,0,1.16,-.4,b)}
 [-1,1].forEach(s=>{const x=s*W*.32,mid=low+.42;
  if(has('round')){part(cyl(.2,.2,.14,20),0xfff4cc,x,mid+.08,front+.02,b,{emissive:0xffe9a0,emissiveIntensity:.8}).rotation.x=1.571;part(new THREE.TorusGeometry(.21,.035,8,24),0xe6e9f2,x,mid+.08,front+.09,b,chrome)}
  else if(!has('sole'))box(.55,has('strip')?.09:.18,.1,0xf4fbff,x,mid+.2,front-.03,b,{emissive:0xdff2ff,emissiveIntensity:1});
  box(.4,.13,.1,0xff2244,x,low+.55,back+.02,b,{emissive:0xcc1133});
  if(!has('open'))box(.26,.18,.2,has('black')?dark:c.color,s*(W/2+.12),1.45,.6,b,paint);
  if(has('vents'))box(.5,.28,.08,dark,s*W*.3,low+.14,front+.03,b)});
 const brake=box(W*.5,.06,.08,0x881122,0,low+.74,back+.01,b,{emissive:0xff1133,emissiveIntensity:.15});
 box(.66,.2,.05,0xfff6e8,0,low+.3,back-.06,b);
 if(has('chrome'))[front+.08,back-.1].forEach(z=>box(W+.1,.14,.16,0xe6e9f2,0,low+.12,z,b,chrome));
 if(has('vents'))box(W*.36,.34,.08,dark,0,low+.24,front+.05,b);
 if(has('splitter')){box(W*.6,.26,.08,dark,0,low+.18,front+.04,b);box(W+.05,.07,.4,dark,0,low-.04,front-.15,b)}
 if(has('lip'))box(W*.7,.07,.3,dark,0,1.45,back+.3,b,paint);
 if(has('wing')){box(W,.08,.45,c.color,0,1.75,back+.3,b,paint);[-.6,.6].forEach(x=>box(.09,.45,.16,dark,x,1.5,back+.32,b))}
 if(has('stripes')){[-1,1].forEach(s=>{box(.04,.12,2.6,0xff7a1a,s*(W/2+.02),low+.42,-.1,b);box(.04,.05,2,dark,s*(W/2+.02),low+.57,-.4,b)});box(.3,.03,1.5,0xff7a1a,-.45,1.33,1.45,b).rotation.x=.12}
 if(has('star'))[-1,1].forEach(s=>[0,1,2].forEach(k=>box(.03,.11,.72,0xfff6e8,s*(W/2+.02),low+.5,.1,b).rotation.x=k*1.047));
 if(has('sole')){const sole=[[-2.3,.3],[2.35,.3],[3.05,.45,2.75,.8],[2.3,.68],[-2.25,.68],[-2.5,.45,-2.3,.3]];slab(sole,W+.18,0xf4f1ea,{flatShading:false,roughness:.6},.1);
  for(let z=-2;z<2.4;z+=.42)box(W+.22,.12,.14,0xc9c4d8,0,.36,z,b);
  [-1,1].forEach(s=>box(.05,.1,3.4,0xffd23f,s*(W/2+.02),.98,0,b).rotation.x=.06);
  [-1,1].forEach(s=>part(cyl(.14,.14,.1,14),0xf4fbff,s*.55,1,2.55,b,{emissive:0xdff2ff}).rotation.x=1.571)}
 if(has('laces'))for(let k=0;k<4;k++){const z=1+k*.34,y=1.56-k*.055;[-1,1].forEach(s=>{box(1,.06,.09,0xfff6e8,0,y,z,b).rotation.y=s*.3;part(cyl(.07,.07,.07,10),0xd8dbe6,s*.55,y,z,b,chrome)})}
 if(has('loop'))part(new THREE.TorusGeometry(.32,.08,10,20),0xffd23f,0,2.02,-2.15,b,paint).rotation.y=1.571;
 c.axle.forEach((z,f)=>[-1,1].forEach(s=>{const hub=new THREE.Group(),spin=new THREE.Group(),x=s*(W/2-.02);hub.position.set(x,c.r,z);hub.add(spin);g.add(hub);
  part(new THREE.TorusGeometry(c.r-.16,.16,12,28),0x0d0c11,0,0,0,spin,{roughness:.9}).rotation.y=1.571;
  part(cyl(c.r*.66,c.r*.66,.26,24),has('lip')?dark:0xd9dce6,0,0,0,spin,chrome).rotation.z=1.571;
  if(has('chrome'))part(new THREE.TorusGeometry(c.r*.6,.05,8,24),0xfff6e8,s*.14,0,0,spin).rotation.y=1.571;
  for(let k=0;k<5;k++){const a=k*1.2566;box(.06,c.r*.56,.09,has('lip')?0x3a3944:0x8d909c,s*.15,Math.cos(a)*c.r*.3,Math.sin(a)*c.r*.3,spin,chrome).rotation.x=a}
  part(cyl(.11,.11,.1,12),has('lip')?0x55545f:0xf1f3f8,s*.19,0,0,spin,chrome).rotation.z=1.571;
  const arch=part(new THREE.TorusGeometry(c.r+.08,has('fenders')?.24:.1,10,24,Math.PI),has('fenders')?c.color:dark,x-s*.1,c.r,z,g,has('fenders')?paint:{});arch.rotation.y=1.571;wh.push({hub,spin,front:!f})}));
 g.userData.brake=brake;return{g,b,wh}};
if(!CARS.some(c=>c.id===save.car))save.car=CARS[0].id;if(save.max>210)save.max=210;store();
lobby=null;shown=null;build(MAPS[0]);
