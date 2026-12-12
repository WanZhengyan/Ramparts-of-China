// Stage lighting belongs to the landscape, never to the HUD or combat sprites.
const atmospheres = new WeakMap();
const styles = [
  {en:'Hearthlands',zh:'原野炊烟',haze:['#e3a05438','#fdc35b0a','#385d4922'],light:'#ffae40'},
  {en:'Harvest terraces',zh:'黍田秋收',haze:['#c38b354e','#edba5a57','#9960384b'],light:'#ffca62'},
  {en:'Snowbound frontier',zh:'霜雪边关',haze:['#e7f1ffe6','#cbdfeda3','#a7c7df80'],light:'#ffad4b'},
  {en:'Lantern market',zh:'灯火夜市',haze:['#0b164fdb','#11275fc8','#172344d9'],light:'#ffaf45',night:true},
  {en:'Vermilion streets',zh:'朱墙暮色',haze:['#e6844a61','#bf584435','#66274975'],light:'#ff9544'},
  {en:'Riverside transit',zh:'滨河街区',haze:['#aabec269','#6193a049','#3f7e815e'],light:'#ebfaff'},
  {en:'Aurora city',zh:'极光新城',haze:['#101342ec','#0a315bcd','#171844e6'],light:'#54f4fc',night:true},
];
export function sceneryName(era,lang='en'){return styles[era][lang];}
const tau=Math.PI*2;
function seeded(n) {return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function stroke(c,points,color,width=1){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function poly(c,points,fill){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fillStyle=fill;c.fill();
}
function oval(c,x,y,w,h,fill) {
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill();
}
function halo(c,x,y,r,tone,alpha=1) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tone+'e8');g.addColorStop(.28,tone+'79');g.addColorStop(1,tone+'00');
  c.save();c.globalAlpha*=alpha;rect(c,x-r,y-r,r*2,r*2,g);c.restore();
}
function wash(c,tones){
  const g=c.createLinearGradient(0,0,116,600);
  [0,.5,1].forEach((s,i)=>g.addColorStop(s,tones[i]));
  rect(c,0,0,1000,600,g);
}

// Buildings sit on a shallow axonometric ground plane. The lit side, eaves
// and ridge share a vanishing direction with the in-game fortress models.
function house(c,x,y,w,h,d,face,side,top){
  const l=x-w/2,r=x+w/2,a=d*.5,b=d*.34;
  poly(c,[[l,y],[r,y],[r,y-h],[l,y-h]],face);
  poly(c,[[r,y],[r+a,y-b],[r+a,y-b-h],[r,y-h]],side);
  poly(c,[[l,y-h],[l+a,y-h-b],[r+a,y-h-b],[r,y-h]],top);
}
function roof(c,x,y,w,h,top,eave,ridge) {
  const l=x-w/2,r=x+w/2;
  poly(c,[[l,y-3],[l+5,y-1],[l+10,y-h],[r-8,y-h],[r,y-3],[r+6,y-6],[r+1,y],[l+3,y+1]],top);
  poly(c,[[r-8,y-h],[r-2,y-h-2],[r+5,y-6],[r+2,y],[r-2,y-1]],eave);
  stroke(c,[[l,y-3],[l+5,y],[r-3,y],[r+5,y-5]],eave,2);
  stroke(c,[[l+5,y-h-2],[l+10,y-h],[r-6,y-h],[r-2,y-h-2]],ridge,1.55);
  for(let i=9;i<w-4;i+=4)stroke(c,[[l+8+(w-16)*i/w,y-h+1],[l+i,y-2]],ridge+'64',.85);
}
function lantern(c,x,y,r=2.4) {
  rect(c,x-.4,y-6,1,11,'#da9557');
  halo(c,x,y,5*r,'#ff8830',.63);
  oval(c,x,y,r*1.12,r*1.28,'#c34025');
  oval(c,x,y-.1,r*.87,r,'#ff9435');
  oval(c,x-.4,y-.5,r*.39,r*.9,'#ffed93');
  rect(c,x-r*.68,y-r*1.18,r*1.36,1.1,'#663229');
  rect(c,x-r*.68,y+r,r*1.36,1,'#8e331c');
}
function thatched(c,x,y,s) {
  c.save();c.translate(x,y);c.scale(s,s);
  oval(c,4,1,17,4,'#38422947');
  house(c,-1,0,18,11,9,'#b17a4b','#7a553e','#d09c63');
  for(let i=-9;i<9;i+=3)rect(c,i,-9,1,9,'#6f4d38');
  poly(c,[[-14,-8],[-2,-24],[7,-23],[15,-10],[6,-7]],'#a6713c');
  poly(c,[[-14,-8],[-3,-24],[6,-7]],'#e3b763');
  for(let i=0;i<7;i++)stroke(c,[[-3+i,-22],[i*4-12,-9]],'#f9dc8a8f',1);
  poly(c,[[-7,0],[-6,-8],[-3,-10],[0,-8],[1,0]],'#41342a');
  stroke(c,[[-6,-24],[3,-23],[8,-25]],'#715136',1.4);
  c.restore();
}
function village(c,s) {
  oval(c,0,0,39,13,'#a08a5350');
  for(let i=0;i<13;i++){
    const x=i*5-31,y=-9+Math.sin(i*.47)*2;
    rect(c,x,y-6,2.7,7,i%2?'#705035':'#91613b');
    poly(c,[[x,y-6],[x+1.4,y-9],[x+2.7,y-6]],'#d39d57');
  }
  thatched(c,-11,-3,1.08+s.rand()*.2);
  if(s.variant!==1)thatched(c,15,-4,.84+s.rand()*.2);
  if(s.variant!==2)thatched(c,-24,5,.71);
  if(s.variant===1){
    for(const y of [-1,-4,-7])house(c,16,y,16,2.65,7,'#d6a468','#5e4033','#976636');
  }
  const x=5,y=6;
  oval(c,x,y+1,8,3,'#40393195');
  stroke(c,[[x-4,y],[x+5,y+2]],'#523b27',2.5);
  stroke(c,[[x-4,y+2],[x+4,y-2]],'#785139',2.5);
  halo(c,x,y-3,20,'#ff932a',.86);
  poly(c,[[x-4,y],[x-4,y-6],[x-2,y-4],[x+1,y-12],[x+4,y-5],[x+4,y]],'#f17a25');
  oval(c,x,y-2,2.1,4.5,'#ffe89c');
  s.light(5,2,'fire');
}
function harvest(c,s) {
  for(let i=0;i<3;i++){
    const x=-32+i*5,y=-3+i*6;
    const plane=[[x,y],[x+20,y-10],[x+58,y-4],[x+39,y+7]];
    poly(c,plane,['#a17432','#bf813e','#bd933e'][i]);
    for(let k=0;k<9;k++){
      const a=k*4;
      stroke(c,[[x+a+2,y+a*.17],[x+a+19,y-8+a*.16]],k%2?'#ffe6a5':'#efd073',1.85);
    }
    stroke(c,plane,'#92733b',1.3);
  }
  if(s.variant===2){
    for(const x of [-15,4,15]) {
      const y=x===15?3:-2;
      oval(c,x,y,8,3,'#79532c');
      poly(c,[[x-8,y],[x-5,y-12],[x,y-17],[x+5,y-12],[x+8,y]],'#d29242');
      poly(c,[[x-8,y],[x,y-17],[x+1,y]],'#ffcd63');
      stroke(c,[[x-6,y-7],[x+6,y-7]],'#785131',1.6);
    }
    return;
  }
  house(c,9,-5,19,15,11,'#996034','#704735','#cea664');
  for(let i=-1;i<3;i++)rect(c,5+i*4,-18,1,12,'#ddb46a');
  roof(c,9,-17,30,9,'#885136','#5f4126','#f6d086');
  for(let i=0;i<3;i++){
    const x=-23+i*6;
    poly(c,[[x-3,-3],[x,-15],[x+4,-3]],'#c38c39');
    stroke(c,[[x-2,-9],[x+2,-9]],'#7c5033',1.3);
  }
}
function bastion(c,s) {
  if(s.variant===1) {
    for(const x of [-18,13]){
      const y=x<0?-6:4;
      house(c,x,y,24,14,10,'#728299','#4b5b67','#dde6ed');
      roof(c,x,y-12,31,13,'#e5f6ff','#839caf','#fff');
      for(const dx of [-8,6])rect(c,x+dx,y-10,3,5,'#fdcc73');
      rect(c,x-3,y-9,6,9,'#23384a');
    }
    return;
  }
  house(c,-2,4,65,11,10,'#8391a0','#545e68','#edfaff');
  for(let x=-34;x<30;x+=7)house(c,x,-6,4,4,3,'#8895a1','#4b5e72','#f4faff');
  house(c,-2,5,23,21,12,'#657581','#485b6d','#dbe6e5');
  for(let y=0;y>-15;y-=4)stroke(c,[[-13,y],[9,y]],'#46566878',.9);
  house(c,-2,-16,19,9,9,'#793f38','#442b32','#8993a0');
  for(let x=-9;x<=7;x+=5)rect(c,x,-24,2,6,'#e8b864');
  roof(c,-2,-23,31,10,'#547186','#304963','#e7f2fc');
  stroke(c,[[-16,-25],[-11,-24],[9,-24],[18,-28]],'#d8f2fc',1.6);
  rect(c,-7,-2,9,7,'#253746');oval(c,-2.5,-2,4.5,5,'#253746');
  stroke(c,[[18,-6],[18,-30]],'#694b3e',1.4);
  poly(c,[[19,-29],[32,-27],[27,-24],[32,-21],[19,-22]],'#bb4434');
  s.light(-9,-9,'torch');
}
function market(c,s) {
  poly(c,[[-36,9],[-26,-10],[37,-6],[27,12]],'#353458');
  const roofs=[['#345175','#192846','#9eb4c2'],['#246573','#152e48','#66b5be'],['#8f4740','#522d45','#d69e67']][s.variant];
  const fronts=s.variant===1?[-17,13]:[-23,-2,19];
  for(const [i,x] of fronts.entries()){
    const y=i===1?-4:0;
    house(c,x,y,19,13,7,'#79393a','#472537','#52405a');
    rect(c,x-8,y-10,16,8,'#ee9345');
    for(let j=-7;j<9;j+=4)rect(c,x+j,y-11,1.6,10,'#893c2b');
    roof(c,x,y-11,25,8,...roofs);
    if((s.variant===0 && i===1)||(s.variant===2 && i!==1)){
      house(c,x,y-19,13,7,6,'#97473b','#602d3a','#403452');
      rect(c,x-4,y-25,8,5,'#ffbc56');
      roof(c,x,y-25,24,8,...roofs);
    }
    for(const q of [-8,8])lantern(c,x+q,y-7,1.85);
  }
  for(const [x,h] of [[-29,14],[7,13],[27,19]])stroke(c,[[x,6],[x,-h]],'#33233e',1.1);
  stroke(c,[[-29,-14],[-9,-9],[7,-13],[18,-12],[27,-19]],'#f8bc75',.65);
  for(const [x,y] of [[-22,-8],[-11,-6],[0,-7],[12,-9],[23,-11]]) {
    lantern(c,x,y,2.35);
    s.light(x,y,'lamp');
  }
  for(let k=0;k<2;k++){
    const x=k*32-24;
    rect(c,x,0,16,6,'#974638');poly(c,[[x-2,0],[x+1,-5],[x+14,-5],[x+18,0]],k?'#417887':'#cf7847');
    for(let j=1;j<14;j+=4)rect(c,x+j,1,2,2,'#ffd289');
  }
}
function street(c,s) {
  poly(c,[[-37,9],[-27,-7],[37,-7],[27,10]],'#b99c7e');
  for(const x of (s.variant===1?[-23]:s.variant===2?[19]:[-23,19])){
    house(c,x,-4,21,15,8,'#913d30','#5d302c','#ab6b46');
    rect(c,x-8,-16,16,9,'#572c26');
    for(let j=-7;j<=7;j+=4)rect(c,x+j,-15,2,7,'#e69d47');
    roof(c,x,-17,27,10,'#425461','#263747','#cabe92');
    roof(c,x,-6,26,5,'#385062','#2d3545','#cda474');
  }
  if(s.variant!==0) {
    const x=s.variant===1?21:-24;
    rect(c,x-2,-17,4,18,'#67412e');
    for(const [dx,dy] of [[-6,-15],[6,-18],[-1,-23]]) {
      oval(c,x+dx,dy,10,8,'#af4125');
      oval(c,x+dx-2,dy-3,7,5,'#e38237');
    }
  }
  house(c,-3,4,22,15,9,'#a74532','#6c302a','#ab7543');
  rect(c,-8,-4,10,8,'#472530');oval(c,-3,-4,5,5,'#472530');
  roof(c,-3,-10,32,7,'#546358','#2d4139','#f3c676');
  for(const x of [-15,10]){
    lantern(c,x,-6,2.6);
    s.light(x,-6,'lamp');
  }
  for(let i=0;i<3;i++)rect(c,-10-i,5+i*2,15+i*2,1.4,'#76594e');
}
function district(c,s,modern){
  poly(c,[[-35,7],[-25,-9],[37,-8],[28,9]],modern?'#72878b':'#102541');
  stroke(c,[[-32,7],[27,8],[36,-6]],modern?'#dae0cc':'#58f5ee',1.55);
  const buildings=modern?[[-23,0,13,17],[-11,-4,12,26],[0,-3,14,23],[15,1,11,16]]
    :[[-26,1,9,22],[-12,-3,12,42],[3,0,10,32],[17,-3,8,26]];
  if(s.variant===1)buildings.splice(1,2,[-6,-4,21,modern?33:41]);
  if(s.variant===2)buildings.splice(1,3,[-9,-1,13,17],[6,-4,11,modern?29:34],[19,0,10,13]);
  const accent=['#56ecf0','#e28dff','#79aaff'][s.variant];
  halo(c,0,-12,42,modern?'#e7e3ce':accent,modern ? .23 : .38);
  for(const [x,y,w,h] of buildings) {
    const height=h*(.71+s.rand()*.5), tint=s.rand()>.25?accent:'#ffa5ae';
    const face=modern?'#c0cfcc':'#183659', side=modern?'#577687':'#182742';
    house(c,x,y,w,height,10,face,side,modern?'#e5e7d6':'#5095b1');
    for(let py=3;py<height-3;py+=4){
      for(let dx=2;dx<w-1;dx+=3.8){
        const light=modern?(s.rand()>.25?'#45738b':'#efbe83'):(s.rand()>.5?tint:'#326980');
        rect(c,x-w/2+dx-1,y-py-1,2.6,1.55,light);
      }
    }
    if(modern) {
      house(c,x+1,y-height-1,6,3,4,'#a0a89e','#656f72','#eeece0');
    } else {
      if(w>14){
        for(let i=4;i<height-2;i+=8)stroke(c,[[x-w/2,y-i],[x+w/2,y-i],[x+w/2+4,y-i-3]],accent,1.3);
        oval(c,x+1,y-height-2,12,3,'#183659');
        stroke(c,[[x-10,y-height-3],[x-3,y-height-1],[x+7,y-height-1],[x+13,y-height-4]],accent,1.9);
      }
      stroke(c,[[x+w/2,y],[x+w/2,y-height],[x+w/2+4,y-height-3]],tint,1.15);
      if(h>=32){
        rect(c,x,y-height-11,.8,10,tint);
        s.light(x,y-height-11,'neon');
        halo(c,x,y-height-10,8,tint,.7);
      }
    }
  }
  if(modern){
    const k=s.rand()>.5?'#ce6840':'#278f91';
    house(c,3,6,24,6,8,k,'#435767','#ddd8b5');
    for(let i=-7;i<13;i+=4)rect(c,i,1,3,2,'#314450');
    for(const x of [-4,11])oval(c,x,6,1.8,1.6,'#293535');
  }else{
    stroke(c,[[-25,-10],[-11,-7],[25,-15]],'#125c83',4);
    stroke(c,[[-25,-10],[-11,-7],[25,-15]],'#69f3fa',1.3);
  }
}
const neighborhoods=[village,harvest,bastion,market,street,(c,s)=>district(c,s,true),(c,s)=>district(c,s,false)];

// Choose sites once per cached terrain, away from roads, plots and the gate.
// A separate seed keeps silhouettes fixed while comparing difficulty settings.
function placeDistricts(c,scene,era,state){
  const {rand}=state;
  const desired=[6,7,6,9,8,8,10][era],sites=[];
  for(let n=0;n<190 && sites.length<desired;n++){
    const x=46+rand()*905;
    const y=n<62?(n%2 ? 78+rand()*58 : 508+rand()*70): 100+rand()*450;
    const k=(n<62 ? .86 : .74)+rand()*.36;
    if(sites.some(p=>Math.hypot(p.x-x,(p.y-y)*1.25)<112)) continue;
    const rad=32*k;
    if(!scene.allowsLandmark(x,y-8,rad+12) || !scene.allowsLandmark(x,y-29,rad)
      ||scene.map.slots.some(p=>Math.abs(x-p.x)<45*k+26 && Math.abs(y-p.y)<60))continue;
    if([-27,27].some(dx=>scene.isWater(x+dx*k,y)))continue;
    sites.push({x,y,k});
    scene.occupied.push({x,y,r:rad});
  }
  sites.sort((a,b)=>a.y-b.y);
  for(const [index,{x,y,k}] of sites.entries()){
    c.save();c.translate(x,y);c.scale(k,k);
    oval(c,3,0,38,11,styles[era].night?'#10133372':'#38382c39');
    const light=(dx,dy,kind)=>state.lights.push({x:x+dx*k,y:y+dy*k,kind,phase:rand()*tau});
    neighborhoods[era](c,{light,rand,variant:(index+scene.art.seed)%3});
    c.restore();
  }
}
function streetLights(c,scene,era,state) {
  if(era===0||era===1) return;
  const future=era===6, modern=era===5, dark=styles[era].night;
  for(const road of scene.roads) {
    let next=dark?47:82,side=1;
    for(let i=1;i<road.path.length;i++){
      const p=road.path[i],q=road.path[i-1],dx=p.x-q.x,dy=p.y-q.y;
      const len=Math.hypot(dx,dy);
      next-=len;
      if(next>0||!len)continue;
      const off=side*(scene.roadWidth*.5+7)/len;
      const x=p.x-dy*off,y=p.y+dx*off;
      next=dark?59:era===4?90:126;side=-side;
      if(x<7||x>984||y<27||y>593||scene.isWater(x,y))continue;
      if(!scene.allowsLandmark(x,y,17)||!scene.allowsLandmark(x,y-13,14)
        ||scene.map.slots.some(p=>Math.hypot(x-p.x,y-p.y)<48))continue;
      scene.occupied.push({x,y,r:11});
      const glow=styles[era].light;
      oval(c,x,y,5.4,2.1,'#21243963');
      if(future){
        house(c,x,y,5,9,5,'#28597d','#163d61','#6bc9e7');
        stroke(c,[[x-2,y-7],[x+3,y-7],[x+5,y-9]],glow,2);
        halo(c,x,y-8,13,glow,.65);
      }else{
        const h=modern?21:17;
        stroke(c,[[x,y],[x,y-h],[x+5,y-h-2]],modern?'#526372':'#513734',2);
        if(era===2){
          halo(c,x,y-h,10,glow,.83);
          poly(c,[[x-2,y-h+1],[x,y-h-6],[x+2,y-h+1]],'#ffbb4b');
        }else if(modern){
          rect(c,x+2,y-h-3,7,2,'#e5faff');
        }else lantern(c,x+5,y-h+3,2.6);
      }
      if(dark)state.lights.push({x:x+(future?0:5),y:y-(future?8:14),kind:future?'neon':'lamp',phase:state.rand()*tau});
    }
  }
}
function reflections(c,scene,state,era) {
  const {rand}=state;
  const color=era===6?'#5cf0fe':'#ffbf60';
  let budget=28;
  for(let i=0;i<620 && budget;i++){
    const x=rand()*1000,y=rand()*600;
    if(!scene.isWater(x,y)) continue;
    const lamp=state.lights.find(l=>Math.abs(l.x-x)<62 && y>l.y && y-l.y<104);
    if(!lamp && rand()>.32) continue;
    budget--;
    const tint=lamp?color:era===6?'#b084ff':'#97cbff';
    for(let j=0;j<11;j++){
      const px=x+rand()*6-3,py=y+2.8*j;
      if(scene.isWater(px,py))rect(c,px,py,1+(11-j)*rand()*.9,1.25,tint+(j<4?'a1':'61'));
    }
  }
}
function frost(c,scene,state){
  for(const {x,y,kind,s} of scene.props){
    if(kind==='rock')continue;
    for(const [dy,w] of [[-31,3],[-23,5],[-15,7]]){
      const z=y+dy*s;
      stroke(c,[[x-s*w,z+2],[x,z-1],[x+s*w*.8,z+1]],'#e7f6ffe0',1.3);
    }
  }
  for(let i=0;i<540;i++){
    const x=state.rand()*1000,y=state.rand()*600;
    oval(c,x,y,1+state.rand(),1.2,'#ffffffb0');
  }
}
function lightPaths(c,scene,state) {
  for(const {points} of scene.roads){
    // Blue guidance ticks follow both shoulders and stop at branch crossings.
    for(let i=3;i<points.length-3;i+=3) {
      const [x,y]=points[i], [ax,ay]=points[i-1], [bx,by]=points[i+1];
      const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;
      const u=dx/len,v=dy/len;
      for(const side of [-1,1]){
        const off=side*(scene.roadWidth/2-5),px=x-v*off,py=y+u*off;
        stroke(c,[[px-3*u,py-3*v],[px+3*u,py+3*v]],'#b4ffff',1.75);
        if(i%12===3)state.lights.push({x:px,y:py,kind:'beacon',phase:-i*.14});
      }
    }
  }
}
export function paintEraEnvironment(c,scene,era,pass) {
  const {map,art}=scene, theme=styles[era];
  c.save();
  if(pass==='land'){
    const state={rand:seeded(art.seed*379+era*2131),lights:[],particles:[]};
    atmospheres.set(map,state);
    wash(c,theme.haze);
    if(era===2)frost(c,scene,state);
    placeDistricts(c,scene,era,state);
    if(theme.night)reflections(c,scene,state,era);
    state.particles=Array.from({length:era===2?82:18},()=>[state.rand()*1000,state.rand()*600,state.rand()]);
  }else{
    const state=atmospheres.get(map);
    if(theme.night)wash(c,era===3?['#15102b3b','#29305f42','#13193940']:['#120b3838','#1f39765a','#0e0c454d']);
    if(era===6)lightPaths(c,scene,state);
    streetLights(c,scene,era,state);
    for(const l of state.lights) {
      if(l.kind==='beacon')continue;
      halo(c,l.x,l.y,l.kind==='neon'?9:15,theme.light,.42);
      oval(c,l.x,l.y,1.2,1.45,l.kind==='neon'?'#b7ffff':'#ffea93');
    }
  }
  c.restore();
}
export function paintEraAnimation(c,map,era,time) {
  const state=atmospheres.get(map);
  if(!state || time<=0)return;
  c.save();
  if(era===2)for(const [x,y,q] of state.particles){
    const v=12+18*q;
    const xx=(x+time*v*.6+4*Math.sin(time*1.7+q*15))%1000,yy=(y+time*v)%600;
    oval(c,xx,yy,.8+q,.8+q,'#f8fcffab');
  }
  for(const {x,y,phase,kind} of state.lights) {
    if(kind==='fire'){
      for(let i=0;i<3;i++){
        const f=(time*.74+i*.38+phase)%1;
        c.globalAlpha=1-f;
        oval(c,x+Math.sin(11*f+phase)*2+f*6,y-20*f,1.4-f,2-f,'#fff6a8');
      }
    }else{
      const n=.5+.5*Math.sin(time*(kind==='beacon'?2:1.7)+phase);
      c.globalAlpha=n*.6;
      oval(c,x,y,kind==='lamp'?3:2,2,kind==='lamp'?'#fff5a2':'#c1ffff');
    }
  }
  c.restore();
}
