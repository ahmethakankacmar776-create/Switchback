'use strict';
/* Polish layer: smoother driving, surface detail, weather and particles, detailed cars, swipe garage. */
const on_=k=>save[k]!==false;
/* ---------- driving ---------- */
const smoothStep=step;step=function(dt){const raw=wheel;wheel=Math.sign(raw)*Math.pow(Math.abs(raw),1.3);try{smoothStep(dt)}finally{wheel=raw}
 /* gentle assist: with the wheel centred the car settles along the road */
 if(state==='race'&&on_('assist')&&!raw&&!keys.left&&!keys.right&&!S.drift&&!S.slip&&S.v>8){const a=pts[S.i],b=pts[Math.min(S.i+5,pts.length-1)],d=Math.atan2(Math.sin(Math.atan2(b.x-a.x,b.z-a.z)-S.h),Math.cos(Math.atan2(b.x-a.x,b.z-a.z)-S.h));if(Math.abs(d)<.7)S.h+=d*Math.min(1,dt*.7)}};
/* lower the resolution a little if the phone cannot keep up */
let frameAvg=16,frameLast=0,ratio=Math.min(devicePixelRatio,1.75);
function watch(now){requestAnimationFrame(watch);const d=now-frameLast;frameLast=now;if(state!=='race'||d>200)return;frameAvg+=(d-frameAvg)*.02;if(frameAvg>26&&ratio>1){ratio=Math.max(1,ratio-.25);R.setPixelRatio(ratio);resize();frameAvg=18}}
requestAnimationFrame(watch);
/* ---------- surface detail: fine grain and broad patches on every object, no image files ---------- */
const grain=s=>{s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;');
 s.fragmentShader='varying vec3 vW;\nfloat h3(vec3 p){p=mod(p,289.0);return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}\nfloat n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=0.79+0.24*n3(vW*3.1)+0.18*n3(vW*0.19);')};
/* ---------- shiny paint and extra car parts ---------- */
const env=new THREE.CubeTexture([0,1,2,3,4,5].map(f=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,f===3?'#4a3a30':'#8fc4ff');g.addColorStop(.55,f===2?'#cfe6ff':f===3?'#3a2c26':'#fff4e0');g.addColorStop(1,'#4a3a30');x.fillStyle=g;x.fillRect(0,0,64,64);return c}));env.needsUpdate=true;
const plainCar=carModel;carModel=c=>{const m=plainCar(c),b=m.b,W=c.w,xs=c.body.map(p=>p[0]),front=Math.max(...xs),back=Math.min(...xs),low=c.body[0][1],chrome={metalness:.95,roughness:.15,flatShading:false},dark=0x121018;
 for(let k=0;k<4;k++)box(W*.42,.035,.05,0xc9cedb,0,low+.22+k*.08,front+.14,b,chrome);
 [-1,1].forEach(s=>{part(cyl(.13,.13,.1,14),0xffffff,s*W*.32,low+.36,front+.14,b,{emissive:0xfff0bb,emissiveIntensity:.7}).rotation.x=1.571;
  part(cyl(.11,.13,.4,12),0xd8dbe6,s*W*.26,low+.02,back-.14,b,chrome).rotation.x=1.571;
  box(.06,.07,.3,0xd8dbe6,s*(W/2+.02),low+.52,-.2,b,chrome);box(.03,.5,.04,dark,s*(W/2+.012),low+.36,.4,b);box(.03,.5,.04,dark,s*(W/2+.012),low+.36,-.7,b)});
 box(.72,.24,.04,0xfff6e8,0,low+.24,back-.14,b);box(.5,.05,.02,0x2b2140,0,low+.24,back-.17,b);
 m.brake=box(W*.5,.07,.06,0x881122,0,low+.62,back-.12,b,{emissive:0xff1133,emissiveIntensity:.15});
 part(cyl(.012,.012,.8,5),dark,W*.3,low+1.3,back+.5,b);
 m.wh.forEach(w=>{const s=Math.sign(w.hub.position.x),x=s*.25;
  part(new THREE.TorusGeometry(c.r*.83,c.r*.12,8,22),0x0c0a10,x*.85,0,0,w.spin).rotation.y=1.571;
  for(let k=0;k<5;k++){const a=k*1.2566,sp=box(.05,c.r*.6,c.r*.14,0xe4e7f0,x*1.05,Math.cos(a)*c.r*.3,Math.sin(a)*c.r*.3,w.spin,chrome);sp.rotation.x=a}
  part(cyl(c.r*.16,c.r*.16,.1,10),0x222026,x*1.12,0,0,w.spin,chrome).rotation.z=1.571;
  const arch=part(new THREE.TorusGeometry(c.r+.13,.09,6,18,Math.PI),dark,w.hub.position.x-s*.08,c.r,w.hub.position.z,m.g);arch.rotation.y=1.571});
 m.g.traverse(o=>{const t=o.material;if(t&&t.metalness>=.4){t.envMap=env;t.envMapIntensity=.9}});m.g.userData.brake=m.brake;return m};
/* ---------- weather, tyre spray and speed lines ---------- */
let sparks,rain,weather='clear',pn=0;const PN=260,vel=new Float32Array(PN*3),life=new Float32Array(PN);
const lines=document.body.appendChild(document.createElement('div'));lines.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 55%,#fff0 0 5deg,#ffffff55 5.3deg,#fff0 5.7deg 11deg);-webkit-mask:radial-gradient(ellipse at 50% 55%,#0000 45%,#000 85%);mask:radial-gradient(ellipse at 50% 55%,#0000 45%,#000 85%)';
const cloud=(n,make)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).map((v,i)=>make(i)),3));return g};
const plainBuild=build;build=m=>{plainBuild(m);
 world.children.forEach(top=>{if(top===mesh)return;top.traverse(o=>{const t=o.material;if(o.isMesh&&t&&t.isMeshStandardMaterial&&!t.transparent&&!(t.vertexColors&&!o.isInstancedMesh)){t.onBeforeCompile=grain;t.needsUpdate=true}})});
 sparks=new THREE.Points(cloud(PN,()=>-999),new THREE.PointsMaterial({map:puff,size:.55,vertexColors:true,transparent:true,depthWrite:false}));sparks.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(PN*3),3));
 sparks.frustumCulled=false;world.add(sparks);life.fill(0);
 const roll=Math.random();weather=m.snow?'snow':roll<.22?'rain':roll<.5?'leaves':'clear';rain=null;if(!on_('weather'))return;
 if(weather==='rain'){const g=cloud(700,()=>0),a=g.attributes.position;for(let i=0;i<350;i++){const x=(Math.random()-.5)*50,y=Math.random()*22,z=(Math.random()-.5)*50;a.setXYZ(i*2,x,y,z);a.setXYZ(i*2+1,x+.08,y+.9,z)}rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xdbe8ff,transparent:true,opacity:.55}))}
 if(weather==='leaves')rain=new THREE.Points(cloud(140,i=>i%3===1?Math.random()*14:(Math.random()-.5)*50),new THREE.PointsMaterial({color:0xffb347,size:.22}));
 if(rain){rain.frustumCulled=false;world.add(rain)}};
function emit(x,y,z,c,vx,vy,vz){const i=pn++%PN,p=sparks.geometry.attributes.position;p.setXYZ(i,x,y,z);sparks.geometry.attributes.color.setXYZ(i,c.r,c.g,c.b);vel.set([vx,vy,vz],i*3);life[i]=.35+Math.random()*.4}
const COL={mud:new THREE.Color(0x5a3418),grass:new THREE.Color(0x6fbf3f),snow:new THREE.Color(0xffffff),wet:new THREE.Color(0xcfe0ff),spark:new THREE.Color(0xffc23d)};
let lastWall=false;
const plainTrail=trail;trail=dt=>{plainTrail(dt);const s=Math.sin(S.h),co=Math.cos(S.h),kind=S.slip?'mud':S.off?'grass':map.snow?'snow':weather==='rain'?'wet':null;
 if(on_('dust')&&kind&&S.v>6)for(let k=0;k<3;k++){const w=Math.random()<.5?-1:1;emit(S.x+co*w-s*1.7,S.y+.3,S.z-s*w-co*1.7,COL[kind],(Math.random()-.5)*4-s*S.v*.12,1+Math.random()*3,(Math.random()-.5)*4-co*S.v*.12)}
 const n=side(S.i),off=(S.x-pts[S.i].x)*n.x+(S.z-pts[S.i].z)*n.z,wall=Math.abs(off)>map.w+3.7;
 if(wall&&S.v>8){const k=Math.sign(off);for(let i=0;i<4;i++)emit(S.x+n.x*k*1.1,S.y+.6,S.z+n.z*k*1.1,COL.spark,(Math.random()-.5)*8,Math.random()*5,(Math.random()-.5)*8);if(!lastWall&&navigator.vibrate)navigator.vibrate(60)}lastWall=wall;
 const p=sparks.geometry.attributes.position;for(let i=0;i<PN;i++){if(life[i]<=0)continue;life[i]-=dt;vel[i*3+1]-=9*dt;if(life[i]<=0)p.setY(i,-999);else p.setXYZ(i,p.getX(i)+vel[i*3]*dt,p.getY(i)+vel[i*3+1]*dt,p.getZ(i)+vel[i*3+2]*dt)}
 p.needsUpdate=sparks.geometry.attributes.color.needsUpdate=true;
 if(rain){const a=rain.geometry.attributes.position,leaf=weather==='leaves',fall=(leaf?1.4:24)*dt;for(let i=0;i<a.count;i+=leaf?1:2){let y=a.getY(i)-fall;if(y<-3)y+=leaf?15:22;a.setY(i,y);if(!leaf)a.setY(i+1,y+.9);else a.setX(i,a.getX(i)+Math.sin(last/500+i)*dt*2)}a.needsUpdate=true;rain.position.set(cam.position.x,cam.position.y-6,cam.position.z)}
 lines.style.opacity=on_('weather')?Math.max(0,Math.min(.8,(S.v*3.6-110)/120))+(S.boostT>0?.3:0):0;
 const bl=mesh.userData.brake;if(bl)bl.material.emissiveIntensity=keys.brake?1.6:.15};
/* ---------- swipe garage ---------- */
let leaving=null,slide=0,slideDir=1,press=null;
cars=()=>{if(state!=='garage'){view=CARS.indexOf(car());shown=null}state='garage';const c=CARS[view],n=CARS.length,sel=c.id===save.car,max=Math.min(c.top,save.max||c.top);
 if(shown!==c){if(leaving)stage.remove(leaving);leaving=shown&&show3;if(!shown&&show3)stage.remove(show3);slideDir=shown&&(CARS.indexOf(shown)-view+n)%n===1?-1:1;slide=1;show3=carModel(c).g;stage.add(show3);shown=c}
 show(`<div class="gtop"><small>${c.type}</small><h2>${c.name}</h2><div class="dots">${CARS.map((k,i)=>`<i class="${i===view?'on':''}${k.id===save.car?' mine':''}"></i>`).join('')}</div></div>
 <button class="arr l" data-a="view:${(view+n-1)%n}" aria-label="Previous car">‹</button><button class="arr r" data-a="view:${(view+1)%n}" aria-label="Next car">›</button>
 <div class="gbot"><small>Swipe to browse · drag slowly to rotate</small><label>Speed limit <b id="lim">${max}</b> KM/H<input id="slider" type="range" min="60" max="${c.top}" step="5" value="${max}"></label>
 <div class="grow">${btn('home','Back')}${btn('car:'+c.id,sel?'✓ Selected':'Select',sel?'on':'main')}${btn('maps','Race ›')}</div></div>`,false,'show');
 $('#slider').oninput=e=>{save.max=+e.target.value;$('#lim').textContent=save.max;store()}};
drawGarage=dt=>{const a=innerWidth/innerHeight,t=slide*slide*slide,d=a<1?Math.max(12,6.6/a):12;slide=Math.max(0,slide-dt*2.6);
 if(press===null)spinY+=dt*.45;show3.rotation.y=spinY+t*slideDir*1.5;show3.position.x=t*slideDir*d;
 if(leaving){leaving.position.x=(t-1)*slideDir*d;leaving.rotation.y+=dt*2;if(!slide){stage.remove(leaving);leaving=null}}
 gcam.clearViewOffset();gcam.aspect=a;gcam.fov=40;gcam.updateProjectionMatrix();gcam.position.set(0,d*.3,d);gcam.lookAt(0,.8,0);R.render(stage,gcam)};
cv0.addEventListener('pointerdown',e=>{press={x:e.clientX,t:performance.now()}});
addEventListener('pointerup',e=>{if(press&&state==='garage'){const dx=e.clientX-press.x;if(performance.now()-press.t<320&&Math.abs(dx)>45){view=(view+(dx<0?1:CARS.length-1))%CARS.length;cars()}}press=null});addEventListener('pointercancel',()=>press=null);
/* ---------- settings and styles ---------- */
const polishSettings=settings;settings=()=>{polishSettings();ui.querySelector('[data-a="wipe"]').insertAdjacentHTML('beforebegin',[['assist','Steering assist'],['weather','Weather and speed lines']].map(([k,t])=>`<button data-p="${k}">${t}: ${on_(k)?'on':'off'}</button>`).join(''))};
ui.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;const k=b.dataset.p;save[k]=!on_(k);store();if(!on_('weather'))lines.style.opacity=0;settings()});
const polishShow=show;show=(...a)=>{lines.style.opacity=0;polishShow(...a)};
document.head.insertAdjacentHTML('beforeend',`<style>#wheel i{transition:transform .09s ease-out}button{transition:transform .1s,background .2s}button:active{transform:scale(.96)}
#ui.show{background:none;pointer-events:none;padding:0;overflow:hidden}#ui.show .wrap{display:block;max-width:none}#ui.show button,#ui.show label{pointer-events:auto}
.gtop{position:fixed;top:calc(12px + env(safe-area-inset-top));left:0;right:0;text-align:center;text-shadow:0 2px 8px #000}.gtop small{color:var(--mint);letter-spacing:3px;text-transform:uppercase}
.dots{display:flex;gap:6px;justify-content:center;margin-top:4px}.dots i{width:8px;height:8px;border-radius:4px;background:#ffffff40;transition:width .25s}.dots i.on{width:24px;background:var(--coral)}.dots i.mine{box-shadow:0 0 0 2px var(--mint)}
.arr{position:fixed;top:46%;font-size:34px!important;line-height:1;width:48px;height:64px;padding:0!important}.arr.l{left:8px}.arr.r{right:8px}
.gbot{position:fixed;left:50%;transform:translateX(-50%);width:min(440px,94vw);bottom:calc(10px + env(safe-area-inset-bottom));text-align:center;background:#1d1838cc;border:1px solid #ffffff25;border-radius:18px;padding:8px 14px}
.gbot label{flex-direction:row;align-items:center;gap:8px;white-space:nowrap}.grow{display:flex;gap:8px}.grow button{flex:1}</style>`);
