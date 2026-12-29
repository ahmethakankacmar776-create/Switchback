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
const S_=(z,w,b,t)=>[z,w,b,t];
/* body stations: along, half width, underside, top. cab: along, bottom half width, top half width, base, top */
const SHAPE={
bubble:{b:[S_(-2.15,.45,.62,.9),S_(-1.95,.82,.45,1.22),S_(-1.3,.98,.36,1.42),S_(-.3,.9,.34,1.38),S_(.7,.9,.36,1.36),S_(1.35,.98,.36,1.34),S_(1.9,.82,.4,1.14),S_(2.2,.45,.55,.82)],cab:[[-1.75,.82,.5,1.3,1.5],[-1.2,.86,.6,1.33,2.12],[-.45,.86,.64,1.33,2.34],[.3,.84,.6,1.33,2.2],[.95,.78,.55,1.3,1.42]],roof:[-1.25,.35]},
shoe:{b:[S_(-2.3,.5,.55,1.5),S_(-2,.88,.5,1.95),S_(-1.4,1,.5,1.55),S_(-.5,1,.5,1.18),S_(.4,1,.5,1.35),S_(1.2,1.02,.5,1.55),S_(2,.98,.52,1.35),S_(2.6,.75,.6,1.12),S_(2.9,.4,.7,.92)],cab:null},
night:{b:[S_(-2.55,.72,.55,1.1),S_(-2.3,.98,.34,1.28),S_(-1.45,1.05,.3,1.3),S_(-.3,.99,.28,1.2),S_(.8,.99,.28,1.16),S_(1.55,1.05,.3,1.1),S_(2.2,.98,.3,.94),S_(2.65,.74,.36,.68)],cab:[[-2,.82,.6,1.2,1.34],[-1.2,.9,.66,1.18,1.78],[-.4,.9,.68,1.14,1.92],[.3,.88,.66,1.12,1.82],[1.1,.84,.62,1.08,1.18]],roof:[-1.15,.2]},
pocket:{b:[S_(-1.65,.65,.6,1.2),S_(-1.45,.9,.42,1.45),S_(-.9,.96,.36,1.42),S_(0,.9,.34,1.34),S_(.9,.94,.36,1.32),S_(1.45,.86,.4,1.12),S_(1.72,.6,.52,.86)],cab:[[-1.5,.82,.68,1.36,1.55],[-1.2,.86,.7,1.34,2.28],[-.4,.86,.72,1.3,2.4],[.3,.84,.68,1.28,2.22],[1.1,.78,.6,1.24,1.34]],roof:[-1.25,.2]},
streak:{b:[S_(-2.35,.78,.55,1.18),S_(-2.1,.99,.32,1.3),S_(-1.4,1.06,.28,1.28),S_(-.3,.98,.26,1.18),S_(.8,.98,.26,1.14),S_(1.45,1.05,.28,1.08),S_(2.15,.99,.27,.9),S_(2.52,.82,.3,.66)],cab:[[-1.55,.84,.62,1.2,1.3],[-.95,.88,.66,1.18,1.76],[-.3,.88,.68,1.13,1.86],[.3,.86,.64,1.11,1.76],[1,.82,.6,1.08,1.16]],roof:[-.95,.2]}};
/* smooth curve through the stations */
const spline=(st,n)=>Array.from({length:n+1},(_,k)=>{const z=st[0][0]+(st[st.length-1][0]-st[0][0])*k/n;let i=0;while(i<st.length-2&&st[i+1][0]<z)i++;
 const p0=st[Math.max(0,i-1)],p1=st[i],p2=st[i+1],p3=st[Math.min(st.length-1,i+2)],t=(z-p1[0])/(p2[0]-p1[0]);
 return p1.map((v,j)=>j?.5*(2*v+(p2[j]-p0[j])*t+(2*p0[j]-5*v+4*p2[j]-p3[j])*t*t+(3*v-p0[j]-3*p2[j]+p3[j])*t*t*t):z)});
/* skin over rings of points; ends are closed */
function skin(rings){const n=rings[0].length,P=[],ix=[];rings.forEach(r=>r.forEach(p=>P.push(...p)));
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,c=a+n;ix.push(a,c,a+1,a+1,c,c+1)}
 [[0,1],[rings.length-1,0]].forEach(([i,flip])=>{const r=rings[i],m=P.length/3,c=[0,0,0];r.forEach(p=>p.forEach((v,k)=>c[k]+=v/n));P.push(...c);r.forEach(p=>P.push(...p));
  for(let j=0;j<n-1;j++)flip?ix.push(m,m+2+j,m+1+j):ix.push(m,m+1+j,m+2+j)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();return g}
const mirror=half=>[...half,...half.slice(0,-1).reverse().map(p=>[-p[0],p[1],p[2]])];
/* solid of revolution round the axle: profile = [across, radius] */
const revolve=(prof,n=40)=>skin(prof.map(([x,r])=>Array.from({length:n+1},(_,k)=>{const a=k/n*6.28319;return[x,Math.cos(a)*r,Math.sin(a)*r]})));
const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
const sheen=new THREE.CubeTexture([0,1,2,3,4,5].map(f=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);
 (f===2?[[0,'#7fb2f0'],[1,'#dcecff']]:f===3?[[0,'#4a4038'],[1,'#211c1a']]:[[0,'#5d93dd'],[.45,'#e8f3ff'],[.52,'#fff6dc'],[.56,'#5a5048'],[1,'#26201e']]).forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,128,128);
 x.fillStyle='#ffffff';if(f===2){x.fillRect(18,30,92,12);x.fillRect(18,82,92,12)}else if(f!==3){x.globalAlpha=.7;x.fillRect(20,18,14,44);x.fillRect(82,26,26,9)}return c}));sheen.needsUpdate=true;
let gridTex,shadeTex;
carModel=c=>{const g=new THREE.Group(),b=new THREE.Group(),wh=[],has=n=>c.x.includes(n),sh=SHAPE[c.id];g.add(b);
 gridTex=gridTex||tex(128,64,x=>{x.fillStyle='#0b0b0e';x.fillRect(0,0,128,64);x.strokeStyle='#6b6e78';x.lineWidth=2;for(let r=0;r<9;r++)for(let k=0;k<13;k++){x.beginPath();for(let a=0;a<7;a++)x.lineTo(k*11+(r%2)*5.5+6*Math.cos(a*1.047),r*9+6*Math.sin(a*1.047));x.stroke()}});
 shadeTex=shadeTex||tex(128,128,x=>{const gr=x.createRadialGradient(64,64,10,64,64,62);gr.addColorStop(0,'#000c');gr.addColorStop(1,'#0000');x.fillStyle=gr;x.fillRect(0,0,128,128)});
 const pbr=(color,o)=>new THREE.MeshStandardMaterial(Object.assign({color,envMap:sheen,roughness:.45,metalness:.1,side:THREE.DoubleSide},o));
 const paint=new THREE.MeshPhysicalMaterial({color:c.color,metalness:.45,roughness:.28,clearcoat:1,clearcoatRoughness:.05,envMap:sheen,side:THREE.DoubleSide});
 const chrome=pbr(0xf2f4fa,{metalness:1,roughness:.08}),trim=pbr(0x121216,{roughness:.55}),glass=pbr(0x4d6a8c,{metalness:.9,roughness:.02,transparent:true,opacity:.5,envMapIntensity:1.4}),rubber=pbr(0x0e0e11,{roughness:.92,envMapIntensity:.2}),leather=pbr(0x6b3a2a,{roughness:.65});
 const glow=(col,e=1)=>pbr(col,{emissive:col,emissiveIntensity:e,roughness:.1});
 const put=(geo,m,x=0,y=0,z=0,to=b,cast=true)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast;to.add(o);return o};
 const cube=(w,h,d,m,x,y,z,to)=>put(new THREE.BoxGeometry(w,h,d),m,x,y,z,to);
 const oval=(rx,ry,rz,m,x,y,z,to)=>put(skin(Array.from({length:9},(_,i)=>{const a=-1.5708+i*.3927;return Array.from({length:21},(_,k)=>[Math.cos(a)*Math.cos(k*.31416)*rx,Math.sin(a)*ry,Math.cos(a)*Math.sin(k*.31416)*rz])})),m,x,y,z,to);
 const st=spline(sh.b,64),R=c.r+.11;
 /* body with rounded shoulders and real wheel openings */
 const ring=([z,w,lo,hi])=>{let arch=0;c.axle.forEach(a=>{const d=Math.abs(z-a);if(d<R)arch=Math.max(arch,c.r+Math.sqrt(R*R-d*d))});const top=Math.max(hi,arch+.09),up=v=>Math.max(v,arch),H=top-lo;
  return mirror([[0,lo,z],[w*.6,lo,z],[w*.6,up(lo),z],[w*.95,up(lo+.02),z],[w,up(lo+H*.2),z],[w*1.015,up(lo+H*.5),z],[w*.955,up(lo+H*.62),z],[w*.985,up(lo+H*.76),z],[w*.93,top-.06,z],[w*.8,top,z],[w*.45,top+.045,z],[0,top+.07,z]])};
 put(skin(st.map(ring)),paint);
 const at=z=>st.reduce((p,q)=>Math.abs(q[0]-z)<Math.abs(p[0]-z)?q:p),front=st[st.length-1][0],back=st[0][0],nose=at(front-.18),tail=at(back+.18);
 /* sill and arch liners */
 [-1,1].forEach(s=>{const mid=(c.axle[0]+c.axle[1])/2,len=c.axle[0]-c.axle[1]-2*R;cube(.09,.14,len,trim,s*(at(mid)[1]-.02),at(mid)[2]+.05,mid)});
 if(sh.cab){const cab=spline(sh.cab,32);
  put(skin(cab.map(([z,wb,wt,lo,hi])=>mirror([[wb,lo-.08,z],[wb*.985,lo+(hi-lo)*.2,z],[wt*1.07,hi-(hi-lo)*.18,z],[wt*.9,hi-.02,z],[wt*.5,hi+.035,z],[0,hi+.05,z]]))),glass);
  const top=cab.filter(p=>p[0]>=sh.roof[0]&&p[0]<=sh.roof[1]),roofPaint=has('cream')?pbr(0xf4ead2,{roughness:.25,metalness:.2}):has('black')?trim:paint;
  put(skin(top.map(([z,wb,wt,lo,hi])=>mirror([[wt*1.06,hi-(hi-lo)*.14,z],[wt*.92,hi+.005,z],[wt*.5,hi+.06,z],[0,hi+.075,z]]))),roofPaint);
  /* pillars and window surrounds follow the glass edge */
  const beam=(p,q,m,t)=>{const o=cube(t,t,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])+t*.5,m,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);o.lookAt(q[0],q[1],q[2])};
  [-1,1].forEach(s=>{for(let i=0;i<cab.length-1;i++){const e=p=>[s*p[2]*1.07,p[4]-(p[4]-p[3])*.18,p[0]],l=p=>[s*p[1]*1.005,p[3]+.02,p[0]];beam(e(cab[i]),e(cab[i+1]),roofPaint,.075);beam(l(cab[i]),l(cab[i+1]),chrome,.035)}
   [sh.roof[0]+.05,-.25,sh.roof[1]].forEach((z,i)=>{const p=cab.reduce((u,v)=>Math.abs(v[0]-z)<Math.abs(u[0]-z)?v:u);beam([s*p[1],p[3],z+(i===2?.45:i?0:-.25)],[s*p[2]*1.07,p[4]-(p[4]-p[3])*.18,z],i===1?trim:roofPaint,i===1?.09:.11)})})}
 /* interior: dashboard, steering wheel, sport seats */
 const floor=at(0)[3]-.32;cube(1.5,.16,.3,trim,0,floor+.36,.75);put(new THREE.TorusGeometry(.2,.035,10,28),trim,.4,floor+.48,.55).rotation.x=-.35;
 [-.4,.4].forEach(x=>{oval(.29,.09,.3,leather,x,floor+.2,-.1);oval(.29,.38,.1,leather,x,floor+.52,-.42).rotation.x=-.18;oval(.15,.12,.08,leather,x,floor+.96,-.52)});
 /* doors, handles, mirrors, wipers, fuel cap */
 [-1,1].forEach(s=>{const m=at(.0),w=m[1]*1.02;[.85,-.75].forEach(z=>cube(.012,(at(z)[3]-at(z)[2])*.72,.018,trim,s*at(z)[1]*1.012,at(z)[2]+(at(z)[3]-at(z)[2])*.5,z));
  cube(.04,.05,.24,chrome,s*w,m[2]+(m[3]-m[2])*.7,-.5);const mz=.82,q=at(mz);cube(.22,.05,.07,trim,s*(q[1]+.05),q[3]+.02,mz);oval(.14,.11,.17,paint,s*(q[1]+.19),q[3]+.09,mz);cube(.18,.13,.02,chrome,s*(q[1]+.19),q[3]+.09,mz-.17)});
 [-.35,.3].forEach(x=>cube(.6,.02,.03,trim,x,at(1.05)[3]+.09,1.05).rotation.y=.22);
 /* lamps: housing, lens, bright element */
 const fz=front-.14,fy=nose[2]+(nose[3]-nose[2])*.68;
 [-1,1].forEach(s=>{const x=s*nose[1]*.64;
  if(has('round')){const fy2=nose[3]+.02,z=front-.3;oval(.23,.23,.16,chrome,x,fy2,z);oval(.18,.18,.1,glow(0xfff1c4,.8),x,fy2,z+.1);put(new THREE.TorusGeometry(.2,.028,10,30),chrome,x,fy2,z+.17)}
  else{oval(.34,.11,.14,trim,x,fy,fz);[-.14,.02,.18].forEach(k=>oval(.065,.065,.06,glow(0xf2f9ff,1.1),x+s*k,fy,fz+.12));cube(.56,.03,.04,glow(0xcfe9ff,1.3),x,fy+.1,fz+.09).rotation.z=s*.08;oval(.37,.13,.15,pbr(0xdfefff,{transparent:true,opacity:.25,metalness:1,roughness:0}),x,fy,fz+.03)}
  const bx=s*tail[1]*.62,by=tail[2]+(tail[3]-tail[2])*.72,bz=back+.09;oval(.3,.1,.1,trim,bx,by,bz);oval(.26,.07,.07,glow(0xe0142f,.75),bx,by,bz-.06)});
 const brake=cube(nose[1]*.8,.045,.05,glow(0x99101f,.15),0,tail[3]-.1,back+.03);
 /* bumpers, grille, splitter, diffuser, exhausts, plates */
 const bar=(z,y,w,m,t)=>{const o=put(revolve([[-w,t*.4],[-w*.9,t],[w*.9,t],[w,t*.4]],14),m,0,y,z);return o};
 if(has('chrome')){bar(front+.02,nose[2]+.02,nose[1]*1.25,chrome,.09);bar(back-.02,tail[2],tail[1]*1.2,chrome,.09);[-.45,.45].forEach(x=>{oval(.05,.19,.07,chrome,x,nose[2]+.1,front+.07);oval(.05,.19,.07,chrome,x,tail[2]+.1,back-.07)})}
 else if(!has('sole')){bar(front-.12,nose[2]+.04,nose[1]*.93,trim,.1);bar(back+.1,tail[2]+.05,tail[1]*.93,trim,.1)}
 if(!has('round')&&!has('sole'))cube(nose[1]*1.05,(nose[3]-nose[2])*.38,.06,pbr(0xffffff,{map:gridTex,metalness:.6}),0,nose[2]+(nose[3]-nose[2])*.3,front+.02);
 if(has('splitter')||has('vents')){cube(nose[1]*1.9,.05,.34,trim,0,nose[2]-.03,front-.14);[-.45,-.15,.15,.45].forEach(x=>cube(.04,.16,.34,trim,x,tail[2]-.02,back+.14))}
 [-.55,.55].forEach(x=>{const e=put(revolve([[-.2,.07],[-.2,.105],[.2,.105],[.2,.07]],20),chrome,x,tail[2]+.02,back+.02);e.rotation.y=1.5708});
 const plate=pbr(0xffffff,{map:tex(128,40,x=>{x.fillStyle='#fdfaf0';x.fillRect(0,0,128,40);x.fillStyle='#1d1838';x.font='bold 26px sans-serif';x.textAlign='center';x.fillText(c.id.toUpperCase().slice(0,6),64,30)})});
 cube(.64,.2,.03,plate,0,tail[2]+(tail[3]-tail[2])*.42,back-.04).rotation.y=3.14159;
 if(has('wing')){const y=tail[3]+.42;oval(1,.045,.24,paint,0,y,back+.28);[-1,1].forEach(s=>{cube(.05,.42,.18,trim,s*.6,y-.22,back+.32);cube(.04,.22,.5,paint,s*.99,y,back+.28)})}
 if(has('lip'))oval(tail[1]*.82,.04,.13,trim,0,tail[3]+.07,back+.3);
 if(has('stripes'))[-1,1].forEach(s=>{const o=pbr(0xff6a10,{metalness:.3,roughness:.25});cube(.02,.11,2.2,o,s*at(0)[1]*1.025,at(0)[2]+.36,-.02);[-.26].forEach(x=>cube(.2,.014,1.2,o,x+s*.11,at(1.7)[3]+.115,1.7).rotation.x=.17)});
 if(has('star'))[-1,1].forEach(s=>[0,1,2].forEach(k=>cube(.02,.09,.62,pbr(0xfff8ea),s*at(.05)[1]*1.025,at(0)[2]+.45,.05).rotation.x=k*1.047));
 if(has('sole')){const cream=pbr(0xf6f2ea,{roughness:.6}),lace=pbr(0xfffaf0,{roughness:.8}),gold=pbr(0xffcc33,{roughness:.35,metalness:.4});
  put(skin(st.map(([z,w,lo])=>mirror([[0,lo-.3,z],[w*.6,lo-.3,z],[w*.6,lo-.05,z],[w*1.1,lo-.05,z],[w*1.13,lo+.09,z],[w*1.06,lo+.2,z],[w*.9,lo+.2,z]]))),cream);
  for(let z=-2.1;z<2.7;z+=.3){const q=at(z);if(!c.axle.some(a=>Math.abs(a-z)<R))cube(q[1]*2.3,.09,.11,cream,0,q[2]-.24,z)}
  for(let k=0;k<5;k++){const z=.95+k*.27,y=at(z)[3]+.09;[-1,1].forEach(s=>{const l=oval(.45,.035,.05,lace,0,y,z);l.rotation.y=s*.32;oval(.075,.05,.075,chrome,s*.45,y-.01,z+s*.12)})}
  [-1,1].forEach(s=>{for(let z=-1.9;z<2.4;z+=.13)cube(.02,.025,.07,lace,s*at(z)[1]*1.02,at(z)[2]+(at(z)[3]-at(z)[2])*.6,z);const l=oval(.2,.03,.09,lace,s*.22,at(.95)[3]+.13,.9);l.rotation.z=s*.5});
  put(new THREE.TorusGeometry(.34,.07,12,28),gold,0,at(-2)[3]+.14,-2.05).rotation.y=1.5708;
  put(skin([-.62,0,.62].map(x=>[[x,at(.45)[3],.42],[x*.9,at(.45)[3]+.62,.14],[x*.85,at(.45)[3]+.66,.08]])),glass);
  cube(1.5,.12,1.5,trim,0,at(-.6)[3]+.02,-.6)}
 /* wheels: treaded tyre, deep rim, split spokes, brake disc and caliper */
 const rr=c.r*.68;
 c.axle.forEach((z,f)=>[-1,1].forEach(s=>{const hub=new THREE.Group(),spin=new THREE.Group(),x=s*(at(z)[1]-.17);hub.position.set(x,c.r,z);hub.add(spin);g.add(hub);
  const R0=c.r;put(revolve([[-.2,rr],[-.23,R0*.85],[-.19,R0*.97],[-.12,R0],[-.1,R0*.965],[-.07,R0],[-.02,R0],[0,R0*.965],[.02,R0],[.07,R0],[.1,R0*.965],[.12,R0],[.19,R0*.97],[.23,R0*.85],[.2,rr]],44),rubber,0,0,0,spin);
  const dark=has('lip'),metal=dark?pbr(0x2a2a31,{metalness:.95,roughness:.22}):chrome;
  put(revolve([[-s*.18,rr],[s*.19,rr*1.02],[s*.23,rr*.96],[s*.19,rr*.88],[-s*.12,rr*.86]],40),metal,0,0,0,spin);
  put(revolve([[-s*.02,.08],[-s*.02,rr*.7],[s*.04,rr*.7],[s*.04,.08]],32),pbr(0x8a8d95,{metalness:.9,roughness:.45}),0,0,0,spin);
  cube(.12,rr*.34,rr*.55,pbr(0xd8202c,{roughness:.3}),s*.07,0,-rr*.55,hub);
  if(has('round'))oval(.09,rr*.55,rr*.55,chrome,s*.19,0,0,spin);
  else for(let k=0;k<10;k++){const a=Math.floor(k/2)*1.25664+(k%2?.17:-.17),sp=cube(.055,rr*.8,.065,metal,s*.17,Math.cos(a)*rr*.47,Math.sin(a)*rr*.47,spin);sp.rotation.x=a}
  oval(.07,.11,.11,metal,s*.22,0,0,spin);for(let k=0;k<5;k++)oval(.03,.022,.022,trim,s*.27,Math.cos(k*1.25664)*.07,Math.sin(k*1.25664)*.07,spin);
  if(has('cream'))put(revolve([[s*.225,R0*.72],[s*.245,R0*.75],[s*.228,R0*.84]],40),pbr(0xf6f2e6),0,0,0,spin);
  wh.push({hub,spin,front:!f})}));
 const shade=put(new THREE.PlaneGeometry(3.6,6.4),new THREE.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false}),0,.03,0,g,false);shade.rotation.x=-1.5708;
 g.userData.brake=brake;return{g,b,wh}};
if(!CARS.some(c=>c.id===save.car))save.car=CARS[0].id;if(save.max>210)save.max=210;store();
lobby=null;shown=null;build(MAPS[0]);
