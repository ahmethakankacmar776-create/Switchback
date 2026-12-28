'use strict';
/* ---------- dust on/off ---------- */
const dustTrail=trail;trail=dt=>{dustTrail(dt);const on=save.dust!==false;dust.visible=on;smoke.forEach(s=>s.visible=on)};
const dustSettings=settings;settings=()=>{dustSettings();ui.querySelector('[data-a="wipe"]').insertAdjacentHTML('beforebegin',`<button data-x="dust">Dust behind car: ${save.dust!==false?'on':'off'}</button>`)};
ui.addEventListener('click',e=>{if(e.target.closest('[data-x="dust"]')){save.dust=save.dust===false;store();settings()}});
/* ---------- mud: weaker steering (the extra sliding comes from the low grip on mud) ---------- */
const mudStep=step;step=function(dt){const c=car(),turn=c.turn;if(S&&S.slip)c.turn=turn*.55;try{mudStep(dt)}finally{c.turn=turn}};
/* ---------- co-op: no replay ghost, and the friend's car is drawn solid ---------- */
const coopGhost=ghostFrame;ghostFrame=dt=>{coopGhost(dt);if(!NET.active)return;gRun=null;gHide();
 if(NET.ghost&&!NET.ghost.userData.solid){NET.ghost.userData.solid=true;NET.ghost.traverse(o=>{if(o.material){o.material.transparent=false;o.material.opacity=1}})}};
/* ---------- the uploaded picture as the pedestrian's face (file used as it is, cropped to its circle) ---------- */
const faceTex=new THREE.TextureLoader().load('face.jpg');faceTex.repeat.set(662/736,662/736);faceTex.offset.set(37/736,37/736);faceTex.anisotropy=4;
const facePose=pose;pose=P=>{facePose(P);
 if(!P.face){P.face=new THREE.Mesh(new THREE.CircleGeometry(.34,32),new THREE.MeshBasicMaterial({map:faceTex,toneMapped:false}));world.add(P.face)}
 const v=q=>new V(q.x,q.y,q.z),head=v(P.p[0]),up=head.clone().sub(v(P.p[1])).normalize(),right=v(P.p[5]).sub(v(P.p[3])),front=up.clone().cross(right).normalize(),x=up.clone().cross(front).normalize(),y=front.clone().cross(x);
 P.face.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,front));P.face.position.copy(head.addScaledVector(front,.27))};
