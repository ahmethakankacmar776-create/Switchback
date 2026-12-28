'use strict';
/* Best Run Ghost: records your own run and replays it beside you. It only draws: no collision, no events. */
const GHOST_HZ=30,GW=9; /* per sample: time,x,y,z,heading,speed,steer,brake,track position */
let gRun=null,gDb;
const gOpen=new Promise(res=>{try{const r=indexedDB.open('switchback-ghosts',1);r.onupgradeneeded=()=>r.result.createObjectStore('g');r.onsuccess=()=>res(gDb=r.result);r.onerror=()=>res()}catch(e){res()}});
const gFiles=(mode,fn)=>gOpen.then(()=>new Promise((res,rej)=>{if(!gDb)return rej();const t=gDb.transaction('g',mode),r=fn(t.objectStore('g'));t.oncomplete=()=>res(r&&r.result);t.onerror=t.onabort=()=>rej()}));
/* a ghost only plays on the exact same road it was driven on */
const gVersion=m=>{let h=0;const s=JSON.stringify([m.step,m.w,m.x,m.y,m.z,!!m.snow]);for(let i=0;i<s.length;i++)h=h*31+s.charCodeAt(i)|0;return h};
const gEl=(id,css)=>{let e=document.getElementById(id);if(!e){e=hud.appendChild(document.createElement('div'));e.id=id;e.style.cssText=css+';white-space:pre;pointer-events:none;font:italic 800 16px Saira,system-ui;text-shadow:0 2px 4px #000'}return e};
const gHide=()=>['gtag','gdiff'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=''});
const gSample=()=>[S.t,S.x,S.y,S.z,S.h,S.v,S.st||0,keys.brake?1:0,S.i];
function gShow(run,best){const c=CARS.find(c=>c.id===best.car)||CARS[0],m=carModel(c);m.g.rotation.order='YXZ';
 m.g.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.35;o.material.depthWrite=false}o.castShadow=false});world.add(m.g);
 const at=[];for(let k=0;k<best.data.length;k+=GW){const t=best.data[k],i=best.data[k+8];while(at.length<=i)at.push(t)}
 run.ghost={t:best.t,d:best.data,k:0,i:2,g:m.g,wh:m.wh,at};gPlay(0)}
/* moves the ghost to where the record run was at this moment of the race timer */
function gPlay(dt){const G=gRun.ghost,d=G.d,n=d.length/GW,T=S.t;while(G.k<n-2&&d[(G.k+1)*GW]<=T)G.k++;
 const a=G.k*GW,b=Math.min(n-1,G.k+1)*GW,u=Math.max(0,Math.min(1,(T-d[a])/(d[b]-d[a]||1))),mix=j=>d[a+j]+(d[b+j]-d[a+j])*u;
 const x=mix(1),z=mix(3),h=d[a+4]+Math.atan2(Math.sin(d[b+4]-d[a+4]),Math.cos(d[b+4]-d[a+4]))*u;
 /* height comes from today's road, so a bridge that is not there any more cannot leave it floating */
 G.i=Math.max(0,Math.min(pts.length-2,Math.round(mix(8))));const p=pts[G.i],q=pts[G.i+1],dx=q.x-p.x,dz=q.z-p.z,f=Math.max(-1,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1))),y=p.y+(q.y-p.y)*f;
 G.g.position.set(x,y,z);G.g.rotation.set(-Math.atan2(q.y-p.y,Math.hypot(dx,dz)||1),h,0);
 G.wh.forEach(w=>{w.spin.rotation.x+=mix(5)*dt*2;if(w.front)w.hub.rotation.y=-mix(6)*.45});
 const tag=gEl('gtag','top:0;left:0;text-align:center;transform:translate(-50%,-100%);color:#bfefff'),v=new V(x,y+3,z).project(cam),seen=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1;
 tag.textContent=seen?'BEST '+fmt(G.t):'';tag.style.left=(v.x+1)/2*innerWidth+'px';tag.style.top=(1-v.y)/2*innerHeight+'px';
 const el=gEl('gdiff','top:calc(10px + env(safe-area-inset-top));left:calc(10px + env(safe-area-inset-left));width:auto'),then=G.at[S.i];
 const gap=S.go&&then!==undefined?T-then:null;
 el.textContent='Best '+fmt(G.t)+'\n'+(gap===null?'±0.00 s':(gap>0?'+':'−')+Math.abs(gap).toFixed(2)+' s');el.style.color=gap>0?'#ff8a70':'#8dffb0'}
const soloStart=start;start=function(m){gRun=null;gHide();soloStart(m);if(NET.active)return;
 const run=gRun={key:m.id,ver:gVersion(m),data:gSample(),next:1/GHOST_HZ,ghost:null,old:null};
 run.ready=gFiles('readonly',s=>s.get(run.key)).then(best=>{if(best&&best.ver===run.ver){run.old=best;if(gRun===run&&save.ghost!==false&&state!=='done')gShow(run,best)}}).catch(()=>{})};
const ghostStep=step;step=function(dt){ghostStep(dt);const run=gRun;if(!run||NET.active||state!=='race')return;
 if(S.go&&S.t>=run.next){run.data.push(...gSample());run.next=(Math.floor(S.t*GHOST_HZ)+1)/GHOST_HZ}
 if(run.ghost)gPlay(dt)};
const ghostFinish=finish;finish=function(){const run=gRun;ghostFinish();gHide();if(!run||NET.active)return;gRun=null;
 run.data.push(...gSample());const t=S.t,data=new Float32Array(run.data),id=save.car,key=run.key,ver=run.ver;
 run.ready.then(()=>{if(!run.old||t<run.old.t)return gFiles('readwrite',s=>s.put({ver,t,car:id,data},key))}).catch(()=>{})};
/* ---------- setting ---------- */
const ghostSettings=settings;settings=()=>{ghostSettings();ui.querySelector('[data-a="wipe"]').insertAdjacentHTML('beforebegin',`<button data-g="1">Show Best Run Ghost: ${save.ghost!==false?'on':'off'}</button>`)};
ui.addEventListener('click',e=>{if(e.target.closest('[data-g]')){save.ghost=save.ghost===false;store();settings()}
 const w=e.target.closest('[data-a="wipe"]');if(w&&w.textContent==='Records erased')gFiles('readwrite',s=>s.clear()).catch(()=>{})});
