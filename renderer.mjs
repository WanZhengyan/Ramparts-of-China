import { PATH, SLOTS, WORLD, positionAt } from './engine.mjs';

const { width: W, height: H } = WORLD;
const TAU = Math.PI * 2;
const ink = '#394d3e';
const river = [[462,-15],[476,64],[522,112],[539,164],[535,210],[556,260],[552,313],[565,363],[559,403],[553,439],[527,474],[488,502],[428,521],[371,520],[323,512],[272,524],[222,537],[173,535],[128,523],[83,521],[38,531],[-16,516]];

function rng(seed) {
  let value = seed >>> 0;
  return () => ((value = (Math.imul(value,1664525) + 1013904223) >>> 0) / 4294967296);
}

function polygon(c, vertices, fill, stroke, width = 1) {
  c.beginPath();
  vertices.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function line(c, points, color, width = 1) {
  c.beginPath();
  points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

function ellipse(c,x,y,rx,ry,fill,stroke,width=1) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function block(c,x,y,w,h,d,front,side,top,stroke) {
  const k=d*.55;
  polygon(c,[[x,y],[x+w,y],[x+w,y-h],[x,y-h]],front,stroke);
  polygon(c,[[x+w,y],[x+w+d,y-k],[x+w+d,y-h-k],[x+w,y-h]],side,stroke);
  polygon(c,[[x,y-h],[x+d,y-h-k],[x+w+d,y-h-k],[x+w,y-h]],top,stroke);
}

function smooth(c, points, color, width) {
  c.beginPath(); c.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i], [xx,yy]=points[i+1];
    c.quadraticCurveTo(x,y,(x+xx)/2,(y+yy)/2);
  }
  c.lineTo(...points[points.length-1]); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

function pine(c,x,y,s,tone=0) {
  c.save(); c.translate(x,y); c.scale(s,s);
  const dark = ['#3f6557','#45695b','#517862'][tone%3];
  const mid = ['#62866a','#60816b','#72916e'][tone%3];
  const light = ['#88a47a','#86a384','#9bb38a'][tone%3];
  ellipse(c,4,1,13,3.4,'rgba(52,75,48,.16)');
  polygon(c,[[-2,0],[-1,-20],[2,-20],[2,0]],'#705e45');
  for (const [y0,w,h] of [[-5,13,15],[-13,10,14],[-21,7,13]]) {
    polygon(c,[[-w,y0-2],[-w*.52,y0-h*.56],[-w*.57,y0-h*.43],[0,y0-h],[w*.48,y0-h*.52],[w,y0-1],[w*.58,y0-2],[w*.42,y0],[0,y0-1],[-w*.43,y0]],dark);
    polygon(c,[[-w,y0-2],[0,y0-h],[w*.15,y0-h*.65],[-w*.17,y0-5],[-w*.51,y0-3]],mid);
    line(c,[[-w*.66,y0-4],[-w*.24,y0-h*.62]],light,.9);
  }
  c.restore();
}

function rock(c,x,y,s) {
  c.save(); c.translate(x,y); c.scale(s,s);
  ellipse(c,1,0,11,2.4,'rgba(64,75,48,.14)');
  polygon(c,[[-9,-1],[-6,-7],[0,-10],[6,-8],[10,-2],[5,1],[-5,1]],'#a2aa8f','#728775',.8);
  polygon(c,[[-7,-2],[-4,-7],[0,-9],[3,-8],[0,-5]],'#c6c7a6');
  polygon(c,[[2,-5],[6,-8],[10,-2],[4,0]],'#849684');
  c.restore();
}

function reeds(c,x,y,s) {
  for(let i=0;i<4;i++){
    const off=(i-1.5)*2.5*s, tip=(i%3-1)*3.3*s;
    line(c,[[x+off,y],[x+off+tip,y-(4+i%3*2.1)*s]],'#718b65',1.2*s);
  }
}

const pathPairs=PATH.map(p=>[p.x,p.y]);
function pointSegment(x,y,a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const u=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
  return (x-a[0]-u*dx)**2+(y-a[1]-u*dy)**2;
}

function nearLine(x,y,points,r) {
  const rr=r*r;
  for(let i=1;i<points.length;i++){
    if(pointSegment(x,y,points[i-1],points[i])<rr) return true;
  }
  return false;
}

function sceneryAllowed(x,y,r=25) {
  return !nearLine(x,y,pathPairs,r) && !nearLine(x,y,river,20) &&
    SLOTS.every(p=>(x-p.x)**2+(y-p.y)**2>(r+3)**2) &&
    !((x-943)**2/78**2+(y-264)**2/72**2<1);
}

function landscape(c) {
  const random=rng(422745);
  c.lineJoin='round'; c.lineCap='round';
  const meadow=c.createLinearGradient(0,0,180,H);
  meadow.addColorStop(0,'#afbc89'); meadow.addColorStop(.32,'#bdcc8b'); meadow.addColorStop(.63,'#aabd7e'); meadow.addColorStop(1,'#8ca97b');
  c.fillStyle=meadow; c.fillRect(0,0,W,H);

  for(let i=0;i<82;i++){
    const x=random()*W,y=random()*H,w=16+random()*69;
    c.save(); c.globalAlpha=.14+random()*.15;
    polygon(c,[[x-w,y],[x-w*.5,y-10],[x+w*.2,y-16],[x+w,y-7],[x+w*.66,y+5],[x-w*.56,y+6]],i%3?'#d2d093':'#7da276'); c.restore();
  }
  // Broken horizontal strokes suggest grass on a painted paper map.
  for(let i=0;i<1370;i++){
    const x=random()*W,y=random()*H,w=1+random()*4;
    line(c,[[x,y],[x+w,y-random()*1.2]],i%3?'rgba(81,115,73,.22)':'rgba(235,226,164,.47)',.8+random()*.5);
  }

  mountainRange(c,0,0,477,67,31);
  mountainRange(c,569,-9,466,78,295);
  mountainRange(c,-65,23,246,69,6);

  // A stream runs under the single timber bridge on the lower bend.
  smooth(c,river,'#9eaf79',35);
  smooth(c,river,'#d9d5a0',28);
  smooth(c,river,'#66998e',23);
  smooth(c,river,'#80b6ac',19);
  smooth(c,river.map(([x,y],i)=>[x+Math.sin(i*2.6)*3,y+Math.cos(i*2)*2]),'#a2c9b8',7);
  for(let i=1;i<river.length;i++){
    const [x,y]=river[i],[a,b]=river[i-1];
    for(let j=0;j<5;j++){
      const t=random(),xx=x*t+a*(1-t),yy=y*t+b*(1-t);
      line(c,[[xx-3,yy+2],[xx+1+random()*3,yy+2]],'#c2d8be',.9);
    }
    reeds(c,x+(i%2?13:-12),y+3,.8);
  }

  // Planted rows and stone terraces give the unoccupied corners a human scale.
  terrace(c,86,119,.78,1); terrace(c,32,148,.64,0);
  terrace(c,900,472,1.10,0); terrace(c,927,506,.94,1);
  terrace(c,829,527,.78,0); terrace(c,781,558,.68,1);
  fieldHouse(c,930,426,.86); fieldHouse(c,953,433,.68);
  fieldHouse(c,65,118,.56);
  crag(c,-16,457,1.22); crag(c,55,470,.69);
  crag(c,902,603,1.04); crag(c,963,585,1.25); crag(c,1011,561,1.15);
  crag(c,982,124,.75);

  const props=[];
  const groves=[
    [-5,218,70,39,15],[43,82,72,28,10],[151,76,88,31,11],[381,57,35,21,6],
    [672,75,76,33,12],[893,86,103,36,21],[979,197,40,35,11],
    [904,363,87,26,12],[728,466,53,33,11],[658,560,62,31,12],
    [347,573,75,36,23],[64,408,56,33,12],[173,416,44,36,9],
    [22,592,69,37,20],[372,273,20,21,4],[530,103,20,15,4]
  ];
  for(const [gx,gy,rx,ry,count] of groves) for(let i=0;i<count;i++){
    const a=random()*TAU,r=Math.sqrt(random()),x=gx+Math.cos(a)*r*rx,y=gy+Math.sin(a)*r*ry;
    if(sceneryAllowed(x,y,25)) props.push({x,y,s:.48+random()*.66,tree:true,tone:i%3});
  }
  for(let i=0;i<82;i++){
    const x=random()*W,y=70+random()*(H-70);
    if(sceneryAllowed(x,y,27)) props.push({x,y,s:.32+random()*.35,tree:false});
  }
  props.sort((a,b)=>a.y-b.y);
  props.forEach(p=>p.tree?pine(c,p.x,p.y,p.s,p.tone):rock(c,p.x,p.y,p.s));

  drawRoad(c,random);
  drawBridge(c);

  // Two flags mark the approach. The gate and its garrison are drawn separately.
  banner(c,11,318,.80,'#aa523a'); banner(c,27,373,.60,'#985036');
}

function mountainRange(c,x,y,w,h,seed) {
  const rand=rng(seed),interval=w/8;
  const tops=[];
  for(let i=0;i<=8;i++) tops.push([x+i*interval,y+rand()*h*.49]);
  polygon(c,[[x,y-15],[x+w,y-15],...tops.slice().reverse().map(([a,b])=>[a,b+h*.31])],'#91ab91');
  for(let i=0;i<tops.length-1;i++){
    const [a,b]=tops[i]; const width=interval*(1.35+rand()*.65),height=h*(.43+rand()*.36);
    const tx=a+width*.49,ty=b-height*.25;
    polygon(c,[[a-width*.18,b+height*.75],[tx-width*.23,ty+height*.24],[tx-width*.18,ty+height*.19],[tx,ty],[tx+width*.12,ty+height*.05],[a+width,b+height*.81],[a+width*.55,b+height*.9]],'#91aa86');
    polygon(c,[[tx,ty],[tx+width*.12,ty+height*.05],[a+width,b+height*.81],[a+width*.64,b+height*.67],[tx+width*.06,ty+height*.32]],'#7f9c81');
    line(c,[[tx-width*.33,ty+height*.40],[tx-width*.15,ty+height*.18],[tx,ty]],'#b5bd96',1.5);
  }
  const fog=c.createLinearGradient(0,y+h*.32,0,y+h*.82);
  fog.addColorStop(0,'rgba(187,198,148,0)'); fog.addColorStop(.68,'rgba(190,201,151,.43)'); fog.addColorStop(1,'rgba(190,201,151,0)');
  c.fillStyle=fog;c.fillRect(x-5,y+h*.20,w+20,h*.8);
}

function crag(c,x,y,s) {
  c.save(); c.translate(x,y); c.scale(s,s);
  polygon(c,[[-46,1],[-44,-17],[-32,-20],[-28,-29],[-3,-33],[11,-29],[33,-29],[46,-19],[42,-3],[24,4],[-11,7]],'#7f927a');
  polygon(c,[[-44,-17],[-27,-14],[-5,-18],[11,-15],[36,-20],[46,-19],[33,-29],[10,-29],[-4,-33],[-27,-28],[-31,-21]],'#a7b58a');
  line(c,[[-42,-15],[-27,-12],[-7,-17],[8,-14],[32,-18]],'#c0c394',2);
  for(const [a,b,d] of [[-28,-14,12],[-14,-15,8],[8,-13,19],[22,-13,12],[36,-17,10]]) line(c,[[a,b],[a-2,b+d*.6],[a-2,b+d]],'#667f70',1.5);
  c.restore();
}

function terrace(c,x,y,s,alternate) {
  c.save(); c.translate(x,y); c.scale(s,s);
  const p=[[-52,0],[-13,-18],[50,-12],[63,0],[13,20],[-40,16]];
  polygon(c,p,'#7f9669','#778d66',1.2);
  polygon(c,p.map(([x,y])=>[x,y-3]),alternate?'#c0b77a':'#a8ac70','#d1c48c',1.1);
  for(let i=0;i<7;i++){
    const u=i/6;
    line(c,[[-43+u*47,-2-u*13],[-20+u*33,1-u*10],[4+u*36,5-u*9],[16+u*32,8-u*10]],alternate?'#a39462':'#8e9b62',1.5);
  }
  c.restore();
}

function fieldHouse(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,3,1,17,4,'rgba(72,83,51,.18)');
  block(c,-13,0,20,11,6,'#cabb8f','#a79e7a','#d2c49a');
  polygon(c,[[-17,-10],[-5,-19],[12,-19],[17,-13],[8,-8]],'#827d66');
  line(c,[[-16,-10],[7,-8],[17,-13]],'#716d5b',1.4);
  c.fillStyle='#7c765b'; c.fillRect(-2,-7,4,7);
  c.restore();
}

function drawRoad(c,rand) {
  c.save(); c.lineJoin='round';c.lineCap='round';
  line(c,pathPairs,'#899e6d',46); line(c,pathPairs,'#c6ba89',41);
  line(c,pathPairs,'#dfcb9b',36); line(c,pathPairs,'#e8d4a5',29);
  for(let i=1;i<PATH.length;i++){
    const a=PATH[i-1],b=PATH[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(!len)continue;
    const nx=-dy/len,ny=dx/len;
    for(let k=0;k<Math.ceil(len/2.8);k++){
      const u=rand(), off=(rand()-.5)*35, x=a.x+dx*u+nx*off,y=a.y+dy*u+ny*off;
      if(rand()<.50)continue;
      line(c,[[x,y],[x+1+rand()*2.5,y-rand()*.8]],Math.abs(off)>13?'#baa47b':'#cdb88f',.8);
    }
  }
  c.restore();
}

function drawBridge(c){
  c.save();c.translate(552,442);c.rotate(-.07);
  ellipse(c,0,10,34,16,'rgba(72,82,55,.2)');
  polygon(c,[[-31,-17],[31,-17],[31,16],[-31,16]],'#a88763','#8c7859',1.3);
  for(let i=-27;i<31;i+=6){
    polygon(c,[[i,-16],[i+4.8,-16],[i+5.5,16],[i,16]],i%3?'#c3a579':'#cfb084');
    line(c,[[i+1,-11],[i+3,-10]],'#a98e66',1);
  }
  for(const y of [-17,16]){
    line(c,[[-32,y-5],[-17,y-6],[12,y-6],[32,y-5]],'#846c50',2.4);
    for(const x of [-31,-13,13,31]){line(c,[[x,y+1],[x,y-9]],'#8e7454',2.7);ellipse(c,x,y-9,1.7,1,'#cfb58a');}
  }
  c.restore();
}

function banner(c,x,y,s,color) {
  c.save(); c.translate(x,y); c.scale(s,s);
  line(c,[[0,1],[0,-29]],'#655b45',2.2);
  polygon(c,[[1,-28],[14,-25],[10,-20],[13,-18],[1,-20]],color);
  line(c,[[2,-27],[10,-25]],'#e4bf7d',1);
  ellipse(c,0,-29,1.5,1.5,'#d2b98a'); c.restore();
}

const palettes=[
  {wall:'#ae8251',side:'#805d3b',top:'#d5b57e',wood:'#8d6040',roof:'#a78750',shade:'#765d39',trim:'#dfbf76'},
  {wall:'#bc9b65',side:'#987744',top:'#ddc18e',wood:'#875b3e',roof:'#917b54',shade:'#665c45',trim:'#d6b17b'},
  {wall:'#b4a582',side:'#8a816b',top:'#dbca9c',wood:'#915c3d',roof:'#6f7870',shade:'#4c5b54',trim:'#c7b283'},
  {wall:'#c3af89',side:'#958c74',top:'#e1ccaa',wood:'#a65a3f',roof:'#668379',shade:'#465c58',trim:'#d5ae71'},
  {wall:'#a9a499',side:'#7d8075',top:'#d0c8af',wood:'#ab5943',roof:'#577b71',shade:'#405b55',trim:'#d3b071'},
  {wall:'#a7b6ab',side:'#7a8d83',top:'#cbd3c0',wood:'#687b70',roof:'#6d857d',shade:'#485f57',trim:'#c6b67e'}
];

function tiledRoof(c,x,y,w,h,p,upturn=3) {
  polygon(c,[[x-w/2-2,y-upturn],[x-w*.32,y-h*.42],[x-w*.18,y-h],[x+w*.22,y-h-1],[x+w*.37,y-h*.29],[x+w/2+3,y-upturn-1],[x+w*.44,y+2],[x-w*.39,y+3]],p.shade,ink,.95);
  polygon(c,[[x-w/2-1,y-upturn],[x-w*.32,y-h*.40],[x-w*.18,y-h],[x+w*.22,y-h-1],[x+w*.07,y-h*.41],[x-w*.02,y-1],[x-w*.34,y+1]],p.roof);
  for(let i=1;i<=5;i++){
    const u=i/6;
    line(c,[[x-w*.18+u*w*.38,y-h+.3],[x-w*.42+u*w*.84,y]],p.trim,.52);
  }
  line(c,[[x-w/2-2,y-upturn],[x-w*.37,y+1],[x+w*.12,y+1],[x+w*.43,y],[x+w/2+3,y-upturn-1]],p.trim,1.15);
  line(c,[[x-w*.19-1,y-h-.4],[x+w*.22+1,y-h-1.4]],p.shade,1.8);
}

function thatch(c,x,y,w,h) {
  polygon(c,[[x-w*.56,y],[x-w*.13,y-h],[x+w*.2,y-h],[x+w*.56,y-2],[x+w*.37,y+2],[x-w*.41,y+3]],'#b59b60','#806f47',1);
  for(let i=1;i<8;i++){
    const u=i/8;
    line(c,[[x-w*.13+w*.32*u,y-h+1],[x-w*.48+w*.97*u,y+1]],i%2?'#d6b977':'#a48a56',.8);
  }
}

function flag(c,x,y,color,scale=1) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  line(c,[[0,0],[0,-17]],'#655e49',1.8);
  polygon(c,[[1,-17],[12,-15],[9,-11],[10,-9],[1,-11]],color,'#6c624a',.45);
  line(c,[[2,-15],[7,-14]],'#e7ca87',1);
  c.restore();
}

function wallPost(c,x,y,h,w,p) {
  polygon(c,[[x-w/2,y],[x-w/2,y-h],[x-.6,y-h-3],[x+w/2,y-h],[x+w/2,y]],p.wall,p.side,.75);
  line(c,[[x-w*.23,y-h+.9],[x-w*.23,y-1]],p.top,.8);
}

function merlons(c,x,y,w,n,p) {
  const step=w/n;
  for(let i=0;i<n;i++)block(c,x+i*step,y,step*.52,3.5,1.4,p.wall,p.side,p.top);
}

function masonry(c,x,y,w,h,p) {
  for(let j=1;j<Math.ceil(h/4.3);j++){
    const yy=y-j*4.3;
    line(c,[[x+1,yy],[x+w-1,yy]],p.side,.42);
    for(let xx=x+2+(j%2)*4;xx<x+w-1;xx+=8.3)line(c,[[xx,yy+.3],[xx,Math.min(y,yy+3.3)]],p.side,.4);
  }
}

function arch(c,x,y,w,h) {
  c.beginPath(); c.moveTo(x-w/2,y);c.lineTo(x-w/2,y-h*.53);
  c.bezierCurveTo(x-w/2,y-h*1.02,x+w/2,y-h*1.02,x+w/2,y-h*.53);
  c.lineTo(x+w/2,y);c.closePath();c.fillStyle='#504d3e';c.fill();
  c.strokeStyle='#d0bb91';c.lineWidth=1.3;c.stroke();
  line(c,[[x+w*.29,y],[x+w*.29,y-h*.56],[x+w*.15,y-h*.7]],'#7d7052',1);
}

function timberWatch(c,x,y,s,p,age){
  c.save();c.translate(x,y);c.scale(s,s);
  for(const dx of [-7,6])line(c,[[dx,0],[dx,-24]],p.wood,3);
  line(c,[[-7,-4],[7,-17]],p.wood,1.6);line(c,[[7,-4],[-7,-17]],p.wood,1.6);
  block(c,-9,-17,17,6,3,p.wall,p.side,p.top,'#766747');
  for(const dx of [-7,6])line(c,[[dx,-22],[dx,-30]],p.wood,1.8);
  if(age===0)thatch(c,0,-28,25,7); else tiledRoof(c,0,-28,24,7,p,1.2);
  c.restore();
}

function hall(c,x,y,s,p,age) {
  c.save(); c.translate(x,y); c.scale(s,s);
  block(c,-18,0,35,5,5,p.wall,p.side,p.top,ink);
  block(c,-14,-4,26,12,5,p.wood,p.side,p.top,ink);
  for(const dx of [-12,-5,4,11])line(c,[[dx,-4],[dx,-16]],p.trim,1.4);
  c.fillStyle='#555d4d'; c.fillRect(-4,-13,6,8);
  tiledRoof(c,0,-16,41,12,p,age>=3?4:1.5);
  if(age>=3){
    block(c,-8,-25,15,6,3,p.wood,p.side,p.top);
    line(c,[[-5,-25],[-5,-30]],p.trim,1); line(c,[[4,-25],[4,-30]],p.trim,1);
    tiledRoof(c,0,-31,26,8,p,3);
  }
  c.restore();
}

function fort(c,age) {
  const p=palettes[age];
  c.save(); c.translate(945,285);
  ellipse(c,10,6,56,14,'rgba(66,75,49,.20)');
  polygon(c,[[-43,2],[-37,-17],[6,-35],[47,-28],[56,1],[25,12],[-24,10]],'#a39c76','#8e9671',1);
  polygon(c,[[-41,0],[-33,-17],[5,-31],[46,-25],[52,-2],[22,8],[-27,7]],'#c5b58b');
  // The end gate belongs to the same six periods as the player's towers.
  if(age===0){
    for(let i=0;i<11;i++)wallPost(c,-25+i*5,-14-Math.sin(i/10*Math.PI)*9,14+(i%3),5,p);
    thatch(c,10,-25,35,17);
    timberWatch(c,34,-3,.85,p,age);
    for(let i=0;i<17;i++){
      const xx=-43+i*4.7;
      if(xx>-22&&xx<-4)continue;
      wallPost(c,xx,3+(xx+43)*.036,16+(i%3),4.8,p);
    }
    for (const [a,b] of [[-43,-23],[-5,34]])for(const yy of [-4,-10])line(c,[[a,yy],[b,yy+.9]],'#796149',2);
    block(c,-24,3,4,23,2,p.wood,p.side,p.top);block(c,-5,4,4,23,2,p.wood,p.side,p.top);
    thatch(c,-12,-18,31,8);flag(c,-26,-17,'#ae6340',.76);
  } else if(age===5){
    block(c,-32,-7,68,14,11,p.wall,p.side,p.top,ink);
    block(c,-13,-21,38,12,7,p.wall,p.side,p.top,ink);
    block(c,5,-33,18,5,5,p.side,p.shade,p.top);
    for(let i=0;i<4;i++)block(c,-9+i*9,-22,6,4,1,'#5c7975','#415c58','#829b89');
    block(c,-41,3,25,19,6,p.wall,p.side,p.top,ink);
    block(c,-3,5,40,17,8,p.wall,p.side,p.top,ink);
    block(c,-18,4,17,18,4,p.side,p.shade,p.wall);
    c.fillStyle='#4a594e';c.fillRect(-15,-7,12,11);
    for(const x of [-37,-30,5,15,25]){line(c,[[x,-3],[x+4,-3]],p.shade,2);}
    line(c,[[15,-38],[17,-55]],'#63756a',2);
    ellipse(c,17,-54,3,1.8,'#c8b56f');flag(c,-31,-16,'#b35e45',.75);
  } else {
    // Periods differ first in massing and roof form, then masonry and trim.
    block(c,-31,-7,66,age===1?16:21,11,p.wall,p.side,p.top,ink);
    if(age>=2)merlons(c,-29,-26,62,10,p);
    if(age===1)timberWatch(c,21,-16,.82,p,age); else hall(c,10,-17,age===2?.73:1.02,p,age);
    const hh=age===1?19:age===2?21:24;
    block(c,-44,4,78,hh,9,p.wall,p.side,p.top,ink);
    if(age>=3)masonry(c,-44,4,78,hh,p);
    if(age>=2)merlons(c,-43,4-hh,76,14,p);
    arch(c,-13,5,16,age===1?14:18);
    for(const x of [-38,27]){
      block(c,x-5,5,12,hh+4,4,p.wall,p.side,p.top,ink);
      if(age===1)wallPost(c,x,-hh,5,3,p);
      else if(age===2)merlons(c,x-5,1-hh,12,3,p);
      else{block(c,x-5,-hh+2,11,6,3,p.wood,p.side,p.top); tiledRoof(c,x,-hh-4,19,6,p,2);}
    }
    if(age===1)thatch(c,-13,-16,27,8);
    else if(age===2)tiledRoof(c,-13,-18,24,7,p,1);
    else hall(c,-13,-18,.63,p,age);
    flag(c,age===1?-31:-41,-hh,'#ae533c',.76);
    if(age===4){line(c,[[-28,-19],[-26,-15]],p.trim,1);ellipse(c,-26,-14,1.7,2.4,'#be6241');}
  }
  c.restore();
}

function pad(c,slot,emphasis=false) {
  const {x,y,id}=slot;
  const rand=rng(180+id);
  c.save();c.translate(x,y);
  ellipse(c,1,3,21,9,'rgba(68,79,49,.16)');
  polygon(c,[[-20,-3],[-14,-10],[-2,-13],[12,-10],[20,-4],[19,3],[8,9],[-7,10],[-19,4]],'#b9ad84','#8b926b',1.1);
  polygon(c,[[-18,-4],[-11,-10],[2,-11],[13,-8],[18,-3],[16,2],[6,7],[-8,7],[-16,2]],emphasis?'#eed39a':'#d0bc8f');
  for(let i=0;i<6;i++){
    const a=i*TAU/6,r=15+rand()*1.5;
    ellipse(c,Math.cos(a)*r,Math.sin(a)*r*.48-2,1.5,1, i%2?'#d9c9a2':'#af9e77');
  }
  line(c,[[0,-6],[0,3]],'#887347',2.6); line(c,[[-5,-1.5],[5,-1.5]],'#887347',2.6);
  if(emphasis)ellipse(c,0,-2,21,11,null,'#e8be69',2);
  c.restore();
}

function base(c,p,age,w=22) {
  ellipse(c,2,2,w*.70,4.5,'rgba(50,65,43,.22)');
  if(age<2){
    polygon(c,[[-w*.56,0],[-w*.5,-4],[w*.28,-7],[w*.63,-3],[w*.48,2],[-w*.31,3]],p.top,p.side,.8);
  } else block(c,-w*.49,1,w*.87,3.4,w*.2,p.wall,p.side,p.top,ink);
}

function archer(c,p,age,level) {
  base(c,p,age,25);
  if(age<=1){
    for(const x of [-6.8,5.8]){
      line(c,[[x,0],[x*.79,-20]],p.wood,2.8);
      line(c,[[x,-8],[x*-1,-17]],p.side,1.15);
    }
    block(c,-9,-16,16,5.7,3,p.wall,p.side,p.top,ink);
    for(const x of [-6.5,6])line(c,[[x,-22],[x,-28]],p.wood,1.5);
    if(age===0)thatch(c,0,-27,22,6);else tiledRoof(c,0,-27,24,7,p,1.2);
  } else if(age===5){
    block(c,-9,0,16,19,4,p.wall,p.side,p.top,ink);
    block(c,-10,-18,19,8,4,p.side,p.shade,p.top,ink);
    for(const x of [-7,-1,5])line(c,[[x,-22],[x+3,-22]],'#bbd8c8',1.6);
    block(c,-11,-26,21,2.3,4,p.wall,p.side,p.top,ink);
    line(c,[[5,-29],[6,-36]],p.shade,1.2);
  } else {
    block(c,-8,0,14,17,4,p.wall,p.side,p.top,ink);
    if(age===4)masonry(c,-8,0,14,17,p);
    block(c,-9,-14,17,6,3,p.wood,p.side,p.top,ink);
    for(const x of [-7,-.7,6])line(c,[[x,-19],[x,-26]],p.wood,1.8);
    tiledRoof(c,0,-25,25,age>=3?8:6,p,age>=3?3:1);
    if(age===4){line(c,[[0,-32],[0,-35]],p.trim,1.1);}
  }
  if(level>=2)flag(c,-9,-17,'#587f89',.66);
  if(level>=3)flag(c,10,-18,'#587f89',.65);
}

function artillery(c,p,age,level) {
  base(c,p,age,30);
  if(age<=2){
    block(c,-11,0,19,4,4,p.wood,p.side,p.top,ink);
    for(const x of [-8,6])ellipse(c,x,0,3.3,3.2,p.side,ink,.7);
    line(c,[[-7,-4],[-2,-16],[7,-4]],p.wood,3.8);
    line(c,[[-9,-6],[8,-22]],'#756447',3.4);
    ellipse(c,9,-23,4.7,3.2,'#918263',ink,1);
    ellipse(c,10,-24.5,2.8,2.5,'#a9a58a');
    if(age===2){block(c,-14,-2,4,7,1,p.wall,p.side,p.top);block(c,10,-2,4,7,1,p.wall,p.side,p.top);}
  } else {
    block(c,-12,1,21,7,5,p.wall,p.side,p.top,ink);
    if(age===4)masonry(c,-12,1,21,7,p);
    const barrel=age===5?'#667f75':'#646d60';
    ellipse(c,0,-6,7,4.7,barrel,ink,1);
    line(c,[[0,-8],[10,-17]],ink,7);
    line(c,[[0,-9],[10,-18]],barrel,4.7);
    ellipse(c,10.3,-18,3.2,2.4,'#45564c',ink,.8);
    if(age===5){
      polygon(c,[[-8,-6],[-7,-13],[0,-16],[7,-12],[5,-7]],p.roof,ink,.8);
      line(c,[[-9,-3],[-6,-3]],p.trim,1);
    } else {ellipse(c,-7,-3,3.3,3.2,p.wood,ink,.8);}
  }
  if(level>=2){ellipse(c,-11,-2,2.3,2,'#60685a');ellipse(c,-14,0,2.3,2,'#747766');}
  if(level>=3)flag(c,-13,-6,'#ad724d',.78);
}

function barracks(c,p,age,level) {
  base(c,p,age,31);
  if(age===0){
    polygon(c,[[-13,0],[-11,-14],[-2,-20],[10,-16],[13,-2],[5,1]],p.wall,p.side,1);
    thatch(c,-1,-11,29,12);
    polygon(c,[[-4,0],[-2,-10],[3,0]],p.side);
  } else if(age===5){
    block(c,-13,0,23,12,5,p.wall,p.side,p.top,ink);
    block(c,-14,-12,26,3,5,p.side,p.shade,p.top,ink);
    c.fillStyle='#63736a';c.fillRect(-8,-8,5,8);c.fillStyle='#536c62';c.fillRect(2,-8,5,3);
  } else {
    block(c,-12,0,22,12,4,p.wall,p.side,p.top,ink);
    c.fillStyle=p.wood;c.fillRect(-5,-9,7,9);
    line(c,[[-2,-8],[-2,-1]],p.trim,.65);
    if(age===1)thatch(c,-1,-11,29,9); else tiledRoof(c,-1,-11,31,age>=3?10:7,p,age>=3?3:1);
    if(age===4){ellipse(c,6,-8,1.7,2.4,'#b65d46');}
  }
  flag(c,12,0,'#508787',.92);
  if(level>=2){
    line(c,[[-14,0],[-13,-10]],p.wood,1.7);
    line(c,[[-16,-1],[-11,-9]],p.wood,1.2);
  }
  if(level>=3)flag(c,-14,-3,'#508787',.68);
}

function tower(c,t,age){
  const p=palettes[age];
  c.save();c.translate(t.x,t.y);c.scale(1.24,1.24);
  if(t.type==='barracks')barracks(c,p,age,t.level);
  else if(t.type==='artillery')artillery(c,p,age,t.level);
  else archer(c,p,age,t.level);
  if(t.level>1){
    const n=Math.min(3,t.level);
    for(let i=0;i<n;i++)ellipse(c,(i-(n-1)*.5)*4,5.2,1.4,1.25,'#efc363','#7a704b',.6);
  }
  c.restore();
}

function unit(c,u,friendly,time,age) {
  if(u.hp<=0)return;
  const kind=friendly?'soldier':u.kind;
  const big=kind==='brute'||kind==='captain';
  const seed=typeof u.id==='number'?u.id:String(u.id).length;
  const beat=Math.sin(time*(kind==='runner'?12:7.2)+seed*2.13);
  const moving=friendly?.45:1;
  const step=beat*moving;
  c.save();c.translate(u.x,u.y);
  const size=kind==='captain'?1.62:kind==='brute'?1.42:kind==='runner'?1.04:1.18;
  c.scale(size,size);ellipse(c,1.2,1.5,4.8,1.65,'rgba(60,62,45,.28)');
  c.translate(0,-Math.abs(step)*.55);
  const road=positionAt(u.distance), ahead=positionAt(u.distance+3);
  const pose=(ahead.x<road.x?-1:1)*(friendly?-1:1);
  c.scale(pose,1);
  const coat=friendly?'#4b8384':kind==='captain'?'#833f42':kind==='brute'?'#8d664f':kind==='runner'?'#af724c':'#aa5345';
  const shade=friendly?'#355958':'#634b3e';
  line(c,[[-1.7,-2],[-2.1-step*1.2,1]],shade,1.85);
  line(c,[[1.2,-2],[1.2+step,1]],shade,1.85);
  if(kind==='captain')polygon(c,[[-2,-7],[-4.5,-8],[-6,0],[-1,-1]],'#9e4940',shade,.65);
  polygon(c,[[-2.7,-7],[-.5,-8],[2.3,-7],[3.2,-2.8],[-2.8,-2.1]],coat,shade,.7);
  line(c,[[-2,-3.6],[2,-3.9]],big?'#dfba77':'#c29469',.85);
  ellipse(c,.1,-9,2.6,2.8,'#d1a581',shade,.65);
  if((friendly&&age>=1)||big||age===5){
    polygon(c,[[-3.1,-9],[-2.4,-11.4],[.1,-12.3],[2.1,-11],[3.4,-9.9],[2.3,-9]],friendly?'#637c71':'#75665b',shade,.65);
    if(kind==='captain'&&age<5)polygon(c,[[-1,-12],[0,-14.7],[3,-15.7],[2,-13]],'#c88e54');
    if(friendly&&age===4)polygon(c,[[-3.1,-10],[-.4,-13.5],[2,-11.5],[3.5,-10.1]],'#a85d45',shade,.55);
  } else {
    polygon(c,[[-2.8,-9],[-2.1,-11.1],[-.4,-11.9],[2,-11],[2.6,-9.9],[1,-10],[-.6,-9.5]],'#655341');
    if(kind==='runner')line(c,[[-2.2,-9.8],[-4.4,-9]],coat,1.05);
  }
  if(friendly){
    line(c,[[2.6,-2.4],[5,-9.2]],'#7c6c4b',1.18);
    polygon(c,[[4.5,-8.5],[5.6,-11.2],[5.8,-8.6]],'#c7c8ac');
    ellipse(c,-2.2,-4.2,1.7,2.2,'#709499',shade,.6);
  }else if(kind==='brute'){
    line(c,[[2.5,-3.4],[5.1,-8.4]],'#766044',1.5);
    ellipse(c,5.3,-8.8,1.8,2.2,'#82796b',shade,.5);
  }else{
    line(c,[[2.5,-4.1],[4.4,-7]],'#b7b8a0',1.2);
  }
  c.restore();
  if(u.hp<u.maxHp*.97||kind==='captain'){
    const w=big?15:10, y=u.y-15*size;
    c.fillStyle='rgba(55,61,45,.75)';c.fillRect(u.x-w/2,y,w,2.4);
    c.fillStyle=friendly?'#94cba3':'#e2ab77';c.fillRect(u.x-w/2+.5,y+.4,(w-1)*Math.max(0,u.hp/u.maxHp),1.6);
  }
}

function projectile(c,s) {
  const remaining=Math.max(0,Math.min(1,s.life/(s.maxLife||1))),t=1-remaining;
  const dx=s.toX-s.fromX,dy=s.toY-s.fromY;
  const start=s.type==='artillery'?11:21;
  const arc=s.type==='artillery'?Math.sin(t*Math.PI)*14:Math.sin(t*Math.PI)*3;
  const x=s.fromX+dx*t,y=s.fromY-start+(dy+start-5)*t-arc;
  const len=Math.hypot(dx,dy)||1;
  if(s.type==='artillery'){
    ellipse(c,x-dx/len*3,y-dy/len*3,2.9,2.4,'rgba(211,171,111,.72)');
    ellipse(c,x,y,2.1,2.1,'#706758','#534f45',.65);
  }else if(s.type==='barracks'){
    line(c,[[s.toX-2,s.toY-3],[s.toX+2,s.toY-8]],'rgba(248,216,147,.85)',1.4);
  }else{
    line(c,[[x-dx/len*7,y-dy/len*7],[x,y]],'#745d47',1.35);
    ellipse(c,x,y,1.3,1.15,'#e9d9ad');
  }
}

function rangeCircle(c,x,y,r) {
  if(!Number.isFinite(r)||r<=0)return;
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle='rgba(52,115,108,.11)';c.fill();
  c.setLineDash([5,5]);c.strokeStyle='rgba(56,105,87,.70)';c.lineWidth=1.5;c.stroke();c.restore();
}

function ring(c,x,y,selected) {
  c.save();
  ellipse(c,x,y-1,22.6,12.5,null,selected?'rgba(105,87,47,.75)':'rgba(115,103,58,.45)',3.1);
  ellipse(c,x,y-1,22.6,12.5,null,selected?'#f4d885':'#e9d89f',1.7);
  c.restore();
}

function resolveId(value) {
  if(value==null)return null;
  return typeof value==='object'?value.id:value;
}

export function createRenderer(canvas) {
  const c=canvas.getContext('2d');
  const terrain=canvas.ownerDocument.createElement('canvas');
  let scale=0;
  let stopped=false;

  function resize() {
    const rect=canvas.getBoundingClientRect();
    const density=Math.min(2,canvas.ownerDocument.defaultView?.devicePixelRatio||1);
    const next=Math.max(.55,Math.min(2.5,(rect.width||W)*density/W));
    if(Math.abs(next-scale)<.01)return;
    scale=next;
    canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
    terrain.width=canvas.width;terrain.height=canvas.height;
    const tc=terrain.getContext('2d');
    tc.setTransform(terrain.width/W,0,0,terrain.height/H,0,0);
    landscape(tc);
  }

  function draw(g,options={}) {
    if(stopped||!g)return;
    resize();
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    c.drawImage(terrain,0,0);
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    c.lineJoin='round';c.lineCap='round';
    const selected=resolveId(options.selectedSlot),hover=resolveId(options.hoverSlot);
    const active=SLOTS.find(p=>p.id===selected);
    const occupied=new Map(g.towers.map(t=>[t.slotId,t]));
    const age=Math.max(0,Math.min(palettes.length-1,g.era||0));
    if(active&&options.showRange!==false)rangeCircle(c,active.x,active.y,options.range??occupied.get(selected)?.range);
    for(const p of SLOTS){
      if(!occupied.has(p.id))pad(c,p,p.id===selected||p.id===hover);
      if(p.id===selected||p.id===hover)ring(c,p.x,p.y,p.id===selected);
    }
    const layer=[
      {y:285,kind:'fort'},
      ...g.towers.map(data=>({y:data.y,kind:'tower',data})),
      ...g.enemies.map(data=>({y:data.y,kind:'enemy',data})),
      ...g.soldiers.filter(s=>s.hp>0).map(data=>({y:data.y,kind:'soldier',data}))
    ];
    layer.sort((a,b)=>a.y-b.y);
    for(const item of layer){
      if(item.kind==='fort')fort(c,age);
      else if(item.kind==='tower')tower(c,item.data,age);
      else unit(c,item.data,item.kind==='soldier',g.time||0,age);
    }
    for(const shot of g.shots)projectile(c,shot);
  }

  function slotAt(clientX,clientY) {
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    const x=(clientX-rect.left)*W/rect.width,y=(clientY-rect.top)*H/rect.height;
    let nearest=null,best=Infinity;
    // Feet and roof share a target so a tap on a built tower selects its pad.
    for(const p of SLOTS){
      const dx=x-p.x,dy=y-p.y+5,d=dx*dx+dy*dy*.83;
      const radius=Math.min(42,Math.max(27,19*W/rect.width));
      if(d<=radius*radius&&d<best){nearest=p;best=d;}
    }
    return nearest;
  }

  return {draw,slotAt,destroy(){stopped=true;terrain.width=terrain.height=0;}};
}
