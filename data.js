// Add a car: append to CARS. top = km/h, acc = m/s², turn = rad/s, brake = m/s²
const CARS=[
 {id:'pika',name:'Pika 90',color:0x3ee0c5,top:150,acc:13,turn:2.3,brake:30},
 {id:'mule',name:'Mule 4x4',color:0x8bbf5a,top:165,acc:11,turn:2.0,brake:36},
 {id:'kite',name:'Kite RS',color:0xff7a59,top:190,acc:15,turn:1.9,brake:27},
 {id:'comet',name:'Comet GT',color:0xb48cff,top:225,acc:12,turn:1.55,brake:24}];
// Add a map: x = sideways bends, y = heights, step = metres between points, w = half road width
const MAPS=[
 {id:'mesa',cat:'Official',name:'Mesa Warmup',step:60,w:8,x:[0,0,25,40,10,-25,-10,20,0,0],y:[0,0,2,5,4,2,0,3,2,2]},
 {id:'snake',cat:'Official',name:'Rattler Run',step:48,w:7,x:[0,0,40,-35,40,-40,35,-30,20,-15,0,0],y:[0,0,3,0,4,1,5,2,6,3,2,2]},
 {id:'ridge',cat:'Official',name:'Vulture Ridge',step:65,w:7,x:[0,0,10,60,95,70,20,-30,-55,-20,0,0],y:[0,0,8,18,26,22,28,16,8,12,4,4]},
 {id:'needle',cat:'Community',name:'The Needle',step:45,w:5.5,x:[0,0,-20,15,-15,25,5,-30,-5,10,0,0],y:[0,0,4,8,6,12,9,14,10,8,6,6]},
 {id:'drop',cat:'Community',name:'Long Drop',step:70,w:7.5,x:[0,0,-50,-70,-20,45,30,-20,0,0],y:[45,44,36,30,31,22,14,8,2,0]}];
// Weekly maps change by themselves every Thursday (UTC)
const WEEK=Math.floor(Date.now()/6048e5);
[1,2].forEach(n=>{let s=WEEK*31+n*977;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 MAPS.push({id:'w'+WEEK+'-'+n,cat:'Weekly',name:'Weekly Stage '+n,step:55,w:7,
 x:[0,0,...Array.from({length:8},()=>r()*90-45),0,0],y:[0,0,...Array.from({length:8},()=>r()*14),4,4]})});
