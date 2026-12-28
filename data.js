// Add a car: append to CARS. top = km/h, acc = m/s², turn = rad/s, brake = m/s²
const CARS=[
 {id:'pika',name:'Pika Hatch',type:'Rally',color:0x1fd1b5,top:160,acc:13,turn:2.3,brake:30,w:1.8,r:.48,body:[[-1.7,.5],[1.8,.5],[1.9,.95],[1,1.15],[-1.7,1.2]],cab:[[-1.65,1.2],[.75,1.15],[.15,1.9],[-1.5,1.9]],x:['lamps','stripe']},
 {id:'mule',name:'Mule 4x4',type:'Off-road',color:0x6f9a3e,top:165,acc:11,turn:2,brake:36,w:2.05,r:.68,body:[[-2,.75],[2,.75],[2.05,1.45],[.9,1.55],[-2,1.55]],cab:[[-1.8,1.55],[.7,1.55],[.45,2.45],[-1.8,2.45]],x:['rack','bar','spare']},
 {id:'kite',name:'Kite RS',type:'Rally',color:0xff6b35,top:200,acc:15,turn:1.95,brake:29,w:1.95,r:.52,body:[[-2,.45],[2.15,.45],[2.2,.8],[1,1.1],[-2,1.2]],cab:[[-1.3,1.15],[.8,1.1],[0,1.75],[-.9,1.75]],x:['wing','lamps','stripe']},
 {id:'comet',name:'Comet GT',type:'Sports',color:0x8d5cff,top:235,acc:13,turn:1.65,brake:28,w:2.05,r:.5,body:[[-2.2,.4],[2.4,.4],[2.45,.6],[.9,.95],[-1.6,1.05],[-2.25,.9]],cab:[[-1.5,1],[.8,.95],[-.1,1.45],[-.7,1.45]],x:['wing']},
 {id:'duke',name:'Duke 57',type:'Classic',color:0xc8233c,top:150,acc:9,turn:1.8,brake:24,w:1.9,r:.55,body:[[-2.4,.55],[2.2,.55],[2.4,.85],[2.1,1.25],[.6,1.3],[-1,1.25],[-2.5,1.35]],cab:[[-1.3,1.25],[.65,1.3],[.3,1.95],[-.9,1.95]],x:['fins','chrome']},
 {id:'bug',name:'Sand Flea',type:'Off-road',color:0xffc52e,top:145,acc:14,turn:2.5,brake:30,w:1.6,r:.72,body:[[-1.4,.7],[1.5,.7],[1.8,.95],[.6,1.15],[-1.4,1.15]],cab:[],x:['cage','lamps','spare']},
 {id:'brute',name:'Brute Pickup',type:'Off-road',color:0x2f6fd6,top:180,acc:12,turn:1.85,brake:32,w:2.1,r:.66,body:[[-2.5,.75],[2.2,.75],[2.3,1.4],[1.1,1.5],[-2.5,1.5]],cab:[[-.5,1.5],[1,1.5],[.55,2.3],[-.5,2.3]],x:['bar','lamps']},
 {id:'arrow',name:'Arrow 68',type:'Classic',color:0xf2efe6,top:210,acc:12,turn:1.75,brake:26,w:1.85,r:.5,body:[[-2,.45],[2.4,.45],[2.5,.8],[1.8,1],[0,1.05],[-1.9,.95]],cab:[[-1.2,1.02],[.1,1.05],[-.4,1.55],[-.9,1.55]],x:['stripe','chrome']}];
// every car drives the same: choosing one only changes how it looks
CARS.forEach(c=>Object.assign(c,{top:235,acc:13,turn:2,brake:30}));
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
// longer versions: keeps adding bends in the same style (mult = 1, 2 or 4)
function stretch(m,mult){if(mult===1)return m;const ix=m.x.slice(2,-2),iy=m.y.slice(2,-2),x=m.x.slice(0,-2),y=m.y.slice(0,-2),total=(m.x.length-1)*mult+1;
 for(let k=0;x.length<total-2;k++){const n=ix.length,r=Math.floor(k/n),j=k%n,back=r%2===0;x.push(ix[j]*(r%2?1:-1)*(1-.1*(r%3)));y.push(iy[back?n-1-j:j])}
 const e=y[y.length-1];x.push(0,0);y.push(e,e);return{...m,id:m.id+':'+mult,x,y}}
