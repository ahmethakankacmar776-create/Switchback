'use strict';
/* The five cars are your GLB models (models.js). All drive the same. */
const GARAGE=[['shoe','Clog Roadster','Novelty roadster',0x9b6bd6],['night','Black Sport Sedan','Sports sedan',0x22232a],['pocket','Red Microcar','City car',0xe0454f],['bubble','Blue Classic','Retro',0x9cc4e4],['streak','Silver Tuner','Tuner sedan',0xc9ced8]]
 .map(([id,name,type,color])=>({id,name,type,color,x:[],top:210,acc:13,turn:2,brake:30}));
CARS.splice(0,CARS.length,...GARAGE);
/* reads one GLB: every mesh with its positions, normals, indices and material */
function readGLB(text){const bytes=Uint8Array.from(atob(text),ch=>ch.charCodeAt(0)),dv=new DataView(bytes.buffer),len=dv.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len))),bin=28+len;
 const read=i=>{const a=json.accessors[i],v=json.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1,[get,size]={5126:['getFloat32',4],5125:['getUint32',4],5123:['getUint16',2],5121:['getUint8',1]}[a.componentType],step=v.byteStride||n*size,start=bin+(v.byteOffset||0)+(a.byteOffset||0),out=[];
  for(let k=0;k<a.count;k++)for(let j=0;j<n;j++)out.push(dv[get](start+k*step+j*size,true));return out};
 return json.nodes.filter(n=>n.mesh!==undefined).flatMap(n=>json.meshes[n.mesh].primitives.map(p=>{
  /* the files are Z-up and face +X; the game is Y-up and faces +Z */
  const turn=a=>{const o=[];for(let k=0;k<a.length;k+=3)o.push(a[k+1],a[k+2],a[k]);return o};
  return{pos:turn(read(p.attributes.POSITION)),nor:p.attributes.NORMAL!==undefined?turn(read(p.attributes.NORMAL)):null,index:p.indices!==undefined?read(p.indices):null,mat:(json.materials||[])[p.material]||{}}}))}
const box3of=a=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let k=0;k<a.length;k++){lo[k%3]=Math.min(lo[k%3],a[k]);hi[k%3]=Math.max(hi[k%3],a[k])}return{c:lo.map((v,i)=>(v+hi[i])/2),size:lo.map((v,i)=>hi[i]-v),lo,hi}};
const cache={};
function parts(id){if(cache[id])return cache[id];const list=readGLB(GLB[id]);list.forEach(p=>p.box=box3of(p.pos));
 const ground=Math.min(...list.map(p=>p.box.lo[1]));
 /* tyres: low, off centre and short. Anything sharing a tyre's centre belongs to that wheel */
 const tyres=list.filter(p=>p.box.lo[1]-ground<.12&&Math.abs(p.box.c[0])>.6&&p.box.size[2]<=1.1&&p.box.size[1]>.5);
 list.forEach(p=>p.wheel=tyres.findIndex(t=>Math.abs(p.box.c[0]-t.box.c[0])<.35&&Math.abs(p.box.c[1]-t.box.c[1])<.15&&Math.abs(p.box.c[2]-t.box.c[2])<.2&&p.box.size[2]<=1.1));
 return cache[id]={list,ground,tyres}}
const srgb=v=>Math.round(255*Math.pow(v,1/2.2));
carModel=c=>{const{list,ground,tyres}=parts(c.id),g=new THREE.Group(),b=new THREE.Group(),lift=new THREE.Group(),wh=[];g.add(b);lift.position.y=-ground;g.add(lift);b.position.y=-ground;
 tyres.forEach(t=>{const hub=new THREE.Group(),spin=new THREE.Group();hub.position.set(...t.box.c);hub.add(spin);lift.add(hub);wh.push({hub,spin,front:t.box.c[2]>0})});
 list.forEach(p=>{const geo=new THREE.BufferGeometry(),m=p.mat,pbr=m.pbrMetallicRoughness||{},col=pbr.baseColorFactor||[1,1,1,1],w=p.wheel>=0?tyres[p.wheel].box.c:[0,0,0];
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p.pos.map((v,k)=>v-w[k%3]),3));if(p.index)geo.setIndex(p.index);
  if(p.nor)geo.setAttribute('normal',new THREE.Float32BufferAttribute(p.nor,3));else geo.computeVertexNormals();
  const em=m.emissiveFactor||[0,0,0],red=col[0]>.3&&col[1]<col[0]*.35&&p.box.c[2]<-1.8;
  const mesh_=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:srgb(col[0])*65536+srgb(col[1])*256+srgb(col[2]),metalness:Math.min(.6,pbr.metallicFactor??1),roughness:Math.max(.2,pbr.roughnessFactor??1),
   emissive:red?0xff1133:srgb(em[0])*65536+srgb(em[1])*256+srgb(em[2]),emissiveIntensity:red?.2:1,envMap:env,envMapIntensity:.45,side:THREE.DoubleSide,transparent:col[3]<1,opacity:col[3]}));
  mesh_.castShadow=true;(p.wheel>=0?wh[p.wheel].spin:b).add(mesh_);if(red)g.userData.brake=mesh_});
 return{g,b,wh}};
if(!CARS.some(c=>c.id===save.car))save.car=CARS[0].id;if(save.max>210)save.max=210;store();
lobby=null;shown=null;build(MAPS[0]);
