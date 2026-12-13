// Grounded at (x, y). The landscape draws the back row first. Each prop
// seeds its own brushwork so changing detail never moves another landmark.
const turn = Math.PI * 2;
function brush(x,y,tone) {
  let h = Math.imul(Math.round(x*31),0x7feb352d)^Math.imul(Math.round(y*31),0x846ca68b)^tone;
  h = Math.imul(h^(h>>>16),0x45d9f3b);
  return ()=>((h=(Math.imul(h,1664525)+1013904223)>>>0)/4294967296);
}
function paint(c,color,...points) {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath(); c.fillStyle=color; c.fill();
}
function wash(c,x,y,u,v,a,b,d) {
  const g=c.createLinearGradient(x,y,u,v);
  g.addColorStop(0,a); g.addColorStop(.52,b); g.addColorStop(1,d);
  return g;
}
function spot(c,color,x,y,w,h,angle=0) {
  c.beginPath(); c.ellipse(x,y,w,h,angle,0,turn); c.fillStyle=color; c.fill();
}
function set(c,x,y,s) {
  c.save(); c.translate(x,y); c.scale(s,s);
}
function shadow(c,w,h,era) {
  // Cool contact shade with a longer, translucent projection to the east.
  const cold=era===2, night=era===3||era===6;
  const ink=night?'#091534':cold?'#365980':'#173e40';
  spot(c,ink+'26',h*.26,1+h*.063,w+h*.17,w*.37,.19);
  spot(c,ink+'39',h*.17,h*.05,w*.93,w*.29,.16);
  spot(c,ink+'55',1,.35,w*.57,w*.16);
}

const fir = ['#163e42','#20584e','#337264','#61975c','#95b867','#d5dc85'];
const cedar = ['#193b42','#265356','#36706c','#488b78','#88b876','#d8e79b'];
const jade = ['#154641','#236447','#388349','#6aa341','#a8c958','#e1ed89'];
const moss = ['#334a3c','#4c663a','#748d38','#a4aa3b','#cdc64e','#f8e490'];
const ochre = ['#683e32','#955033','#bd7224','#e09829','#f5be43','#ffea94'];
const amber = ['#703731','#963c27','#bd521e','#df7a27','#faa73e','#ffdf7c'];
const red = ['#582e3a','#802d32','#aa3425','#d25224','#ee8137','#ffc978'];
const winter = ['#173647','#274e65','#42778b','#80abb5','#cce5ed','#fcffff'];
const dusk = ['#102139','#123552','#225368','#28797d','#539d93','#8ac3b6'];
const moon = ['#121e3a','#1b3456','#254e73','#327396','#5aa6ba','#afe3e6'];
const orchid = ['#222048','#3d325a','#544279','#715c99','#a689be','#d6b8ed'];
const twilight = ['#33213a','#542d48','#763952','#ad5151','#da7f57','#efbb72'];
const sets = {
  pine:[fir,cedar,fir], poplar:[moss,ochre,jade], cypress:[cedar,fir,jade],
  bamboo:[jade,fir,jade], maple:[red,amber,ochre], willow:[jade,moss,fir]
};
function leaves(type,tone,era) {
  if(era===2)return winter;
  if(era===3)return type==='maple'?twilight:tone===1?moon:dusk;
  if(era===6)return type==='maple'||tone===2?orchid:moon;
  if(era===1&&type==='poplar')return [ochre,amber,moss][tone%3];
  if(era===4&&type==='maple')return tone===1?amber:red;
  return sets[type][tone%3];
}

// Separate the sunlit face and cool side of the trunk, down to the root flare.
function bole(c,lean,h,era) {
  const left=era===2?'#879e9e':era===3||era===6?'#6d7a85':'#a8884f';
  const dark=era===2?'#243f4d':era===3||era===6?'#101d38':'#453733';
  paint(c,dark,-4.5,.65,-1.8,-2,lean-1,-h*.55,-1,-h,1,-h,lean+1.65,-h*.58,2,-2,4.1,-.2,.8,-.45,-.7,1);
  paint(c,left,-3.8,.3,-1.6,-2,lean-.65,-h*.55,-1,-h,lean+.65,-h*.57,-.4,-2);
  for(const sign of [-1,1])paint(c,dark,lean,-h*.48,sign*6.5,-h*.84,lean,-h*.65);
}
function fern(c,x,y,p,k) {
  c.save(); c.translate(x,y); c.scale(k,k);
  paint(c,p[1],-5,.3,-7,-2,-3,-1.7,-5,-4.7,-1,-2.9,.6,-6.4,2,-2.8,6,-4.2,4,-1.1,8,-1.9,4,.25,-1,1.2);
  paint(c,p[3],-4,.35,-7,-2,-2,-1.6,-4.6,-4.4,-.4,-1.8,.6,-6,1.35,-1.7,5,-4,2,0);
  paint(c,p[5],-4.9,-1.2,-7,-2.2,-3.2,-1.5,-2.6,-.9,-3.8,-3.7,-1.2,-2,-1.4,-.9);
  c.restore();
}

// Scalloped boughs. Three merging paint shapes give a whole crown volume
// at thumbnail size. Sparse highlights read as individual leaves up close.
function crown(c,x,y,w,h,p,r,lit,snow) {
  c.save(); c.translate(x,y); c.scale(w,h);
  c.rotate((r()-.5)*.45);
  paint(c,p[0],-1,.32,-.94,-.41,-.63,-.42,-.61,-.64,.37,-.77,.52,-.63,.91,-.54,.88,-.17,1.1,.12,.94,.27,1,.57,.55,.63,.34,.89,.13,.76,-.25,1,-.4,.73,-.77,.79,-.75,.49);
  paint(c,p[lit?2:1],-.96,.22,-1,-.11,-.79,-.42,-.84,-.57,-.44,-.67,-.17,-.92,.21,-.88,.38,-.68,.69,-.56,.68,-.26,.9,-.11,.65,.1,.57,.52,.27,.34,-.1,.76,-.28,.45,-.54,.56,-.51,.27);
  paint(c,p[snow?4:lit?3:2],-1.02,.13,-.89,-.54,-.61,-.57,-.63,-.81,-.26,-.86,-.09,-1.12,.1,-.87,.41,-.94,.45,-.62,.76,-.43,.32,-.39,.11,-.07,-.16,-.11,-.53,.3,-.64,.05);
  paint(c,p[snow?5:lit?4:3],-1,-.17,-.83,-.65,-.61,-.57,-.49,-.88,-.22,-.84,-.07,-1.05,.08,-.87,.36,-.83,.01,-.61,-.13,-.32,-.48,-.38,-.81,-.07);
  if(lit&&!snow){
    const a=r()*.32-.67;
    paint(c,p[5],a,-.47,a-.2,-.48,a-.09,-.72,a+.2,-.84,a+.15,-.62);
    paint(c,p[4],.11,.13,.22,-.22,.5,-.19,.33,.01);
  }
  c.restore();
}

function drawPine(c,x,y,s,tone=0,era=0) {
  const r=brush(x,y,tone),p=leaves('pine',tone,era), snow=era===2;
  const lean=(r()-.5)*4.9;
  set(c,x,y,s); shadow(c,13,35,era);
  bole(c,lean*.3,16,era);
  fern(c,-4,1,p,.75);
  // Overlapping whorls. The lower shelves extend asymmetrically.
  const width=12.5+r()*3.4;
  for(let i=0;i<4;i++) {
    const w=width-i*2.32, a=-6-i*6.1, h=i===3?13:11+r()*2;
    c.save(); c.translate(lean*i*.3,a); c.scale(w,h);
    const left=.9+r()*.22, right=.86+r()*.27;
    paint(c,p[0],-left,-.09,-.68,-.25,-.75,-.3,-.38,-.5,-.47,-.5,0,-1,.46,-.52,.35,-.51,.83,-.31,.64,-.31,right,-.11,.8,-.06,.89,.05,.57,.02,.32,.17,.21,.09,-.07,.22,-.16,.09,-.48,.14,-.46,.04,-.89,.03);
    paint(c,p[1],-left,-.09,-.67,-.28,-.75,-.33,-.41,-.51,0,-1,.49,-.5,.37,-.48,.92,-.15,.58,-.2,.61,-.09,.29,-.14,.1,.044,-.33,-.07,-.6,.03,-.59,-.1);
    paint(c,p[2],-left,-.1,-.63,-.3,-.74,-.36,-.31,-.61,0,-1,.24,-.49,.41,-.37,.27,-.37,.51,-.21,.2,-.23,.08,-.07,-.18,-.2,-.41,.013,-.41,-.13,-.78,-.04,-.69,-.15);
    paint(c,p[snow?4:3],-left,-.1,-.58,-.36,-.76,-.34,-.34,-.63,-.39,-.65,0,-1.05,.37,-.61,.23,-.64,.62,-.4,.49,-.37,.85,-.2,.34,-.32,.22,-.47,.1,-.25,-.11,-.33,-.27,-.18,-.3,-.31,-.57,-.23,-.56,-.28);
    paint(c,p[snow?5:4],-left*.91,-.14,-.49,-.44,-.74,-.34,-.34,-.64,-.39,-.63,0,-1.04,.12,-.73,-.09,-.57,-.08,-.45,-.27,-.54,-.32,-.39,-.52,-.36);
    if(snow)paint(c,p[5],-.26,-.26,-.04,-.65,.36,-.51,.27,-.53,.64,-.38,.4,-.38,.31,-.3,.1,-.41,.06,-.28,-.03,-.36);
    else paint(c,p[5],-.69,-.36,-.33,-.65,-.15,-.71,-.3,-.55);
    c.restore();
  }
  c.restore();
}

function column(c,x,y,s,tone,era,type) {
  const r=brush(x,y,tone), p=leaves(type,tone,era), thin=type==='cypress', snow=era===2;
  const lean=(r()-.5)*4, width=thin?6.9:9.1, height=31+r()*5;
  set(c,x,y,s);shadow(c,width,32,era);
  bole(c,lean*.4,16,era);
  if(r()>.32)fern(c,-2,0,leaves('pine',tone,era),.7);
  // Staggered upright fans, narrowing towards the leading shoot.
  paint(c,p[0],-width*.7,-9,-width*.53,-21,lean,-height,width*.8,-13,width*.38,-7,0,-5);
  for(let i=0;i<5;i++){
    const dir=i%2?1:-1,k=1-i*.094;
    const xx=lean*.2*i+dir*width*.39*k;
    const yy=-10.8-i*(height-15)*.21;
    crown(c,xx,yy+(r()-.5)*1.8,width*.67*k,(thin?8.8:7.2)*k,p,r,dir===-1,snow);
  }
  crown(c,lean,-height+4,width*.49,thin?8:6,p,r,true,snow);
  c.restore();
}
function drawPoplar(c,x,y,s,tone=0,era=0) { column(c,x,y,s,tone,era,'poplar'); }
function drawCypress(c,x,y,s,tone=0,era=0) { column(c,x,y,s,tone,era,'cypress'); }

function drawMaple(c,x,y,s,tone=0,era=0) {
  const r=brush(x,y,tone),p=leaves('maple',tone,era), lean=(r()-.5)*5;
  set(c,x,y,s); shadow(c,15,28,era);
  bole(c,lean*.5,19,era);
  for (const sign of [-1,1]) {
    paint(c,'#453337',lean*.42,-6,sign*9,-14,sign*10,-19,sign*7,-14,lean*.46,-9);
  }
  for (const [a,b,w,h] of [[7,-16,9,7],[-7,-16,9,6],[6,-22,8,6],[.5,-15,8,6],[-6,-21,8,6],[0,-25,8,7]]) {
    crown(c,a+lean*.62+(r()-.5)*2,b+(r()-.5)*3,w*(.84+r()*.34),h,p,r,a<2,era===2);
  }
  if(era!==2)for(let j=0;j<6;j++)spot(c,p[j%3+2],r()*26-13,r()*3.8-.7,.9,.53,r()-.5);
  c.restore();
}

function drawWillow(c,x,y,s,tone=0,era=0) {
  const r=brush(x,y,tone),p=leaves('willow',tone,era), lean=r()*4-2;
  set(c,x,y,s); shadow(c,14,29,era);
  bole(c,-1.4,19,era); fern(c,-4,.35,p,.65);
  for(let j=0;j<13;j++){
    const x0=lean+(j-6)*2.1,y0=-21-Math.cos(x0*.1)*4;
    const curl=x0*.18+r()*1.3;
    const bottom=-3.8-r()*6-Math.max(0,7-Math.abs(x0));
    c.beginPath();c.moveTo(0,-16);
    c.quadraticCurveTo(x0+curl*1.25,y0-10,x0+curl,bottom);
    c.quadraticCurveTo(x0+curl*.6,bottom-2,x0*.87,y0+6);
    c.closePath();c.fillStyle=p[x0<5?2:1];c.fill();
    const dx=x0+curl;
    paint(c,p[j%3===0?1:x0>3?2:3],x0*.84,y0+2,dx+1,y0+6,dx-.2,bottom-.7,dx-1.1,bottom-4,dx-1.7,bottom-2,dx-2.3,bottom-3.8,dx-2.8,y0+7);
    if(j%2)paint(c,p[4],x0*.84,y0+2,dx-1.1,y0+6,dx-2,bottom-2);
  }
  for(const [a,b,w,h] of [[7,-20,8,6],[-6,-20,9,6],[1,-25,8,6],[-1,-19,6,7]]) {
    crown(c,a+lean,b+(r()-.5)*2,w,h,p,r,a<5,era===2);
  }
  c.restore();
}

function drawBamboo(c,x,y,s,tone=0,era=0) {
  const r=brush(x,y,tone),p=leaves('bamboo',tone,era);
  set(c,x,y,s); shadow(c,13,32,era);
  const wind=r()*3-1.5;
  for(const j of [-2,2,0,-1,1]){
    const dx=j*2.8, lean=wind+j*1.8;
    const h=28+r()*7-Math.abs(j)*2;
    paint(c,p[0],dx-1,0,dx+lean-.41,-h,dx+lean+.67,-h,dx+1,.3);
    paint(c,p[3],dx-.76,0,dx+lean-.18,-h,dx+lean+.46,-h,dx+.38,-1);
    for(let i=0;i<4;i++){
      const t=.26+.225*i, a=dx+lean*t,b=-t*h;
      paint(c,p[4],a-1,b,a+.91,b+.1,a+.8,b-.59,a-.88,b-.8);
      if(i===0||i===2&&Math.abs(j)===2)continue;
      const side=(i+j)%2?1:-1;
      const w=(6.8+r()*3.5)*side;
      c.save();c.translate(a,b);c.scale(w,.83+r()*.38);
      paint(c,p[0],0,.6,.24,-3,.82,-4.6,1.14,-2,.76,-2.9,.97,-.4,.53,-2,.59,.15,.32,-1.26,.06,1.16);
      paint(c,p[2],0,.6,.17,-2.6,.31,-6.5,.39,-3.8,.91,-6,.66,-4.4,.93,-4.5,1.28,-2.3,.75,-3.4,.97,-1.4,.56,-2.6,.62,.5,.34,-2);
      paint(c,p[4],.01,.2,.19,-3.2,.26,-6.6,.29,-3.1,.6,-6.2,.95,-6.1,.67,-4.9,.36,-2.7,.89,-4.7,.49,-2.5,.32,-2.1);
      if (era===2)paint(c,p[5],.08,-1.8,.29,-4.5,.6,-5.2,.75,-5.8,1.05,-5,.86,-4.4,.54,-4.3,.3,-3.36);
      c.restore();
    }
  }
  fern(c,-2,.2,p,.93);
  c.restore();
}

export function reeds(c,x,y,s,tone=0,era=0) {
  const p=leaves('willow',tone,era);
  set(c,x,y,s);
  spot(c,'#264b5245',1,0,7,1.56,.07);
  fern(c,-2,.6,p,1.19);fern(c,3,0,p,.9);
  for (const sign of [-1,1]) {
    const end=sign*3.6, h=-9-sign;
    paint(c,p[1],sign*2,0,end-.4,h,end+.35,h,sign*2+.9,0);
    spot(c,era===2?'#cce6f2':'#a16b35',end,h,.78,2.6,sign*.18);
  }
  c.restore();
}

const slate = ['#374d53','#566866','#848976','#b1ae8c','#dfd7ab','#f4e8be'];
const sandstone = ['#623d36','#8e5037','#ad6c40','#c28749','#e5b465','#f8d795'];
const frost = ['#28405d','#3c5a73','#627d8d','#91aebb','#c0d9e5','#f9ffff'];
function stone(era,dry=false) {
  if(era===2)return frost;
  if(era===3||era===6)return dry?orchid:moon;
  return dry?sandstone:slate;
}

function boulder(c,x,y,w,h,p,r) {
  const tilt=(r()-.5)*.54;
  c.save();c.translate(x,y);c.scale(w,h);
  paint(c,p[0],-1,-.11,-.77,-.74,tilt,-1,.67,-.78,1,-.18,.43,.06,-.53,.1);
  paint(c,p[1],tilt,-.52,.64,-.78,1,-.2,.46,-.14,.14,.021);
  paint(c,p[2],-1,-.12,-.76,-.72,-.18,-.57,.21,-.05,-.43,.05);
  paint(c,p[3],-1,-.12,-.75,-.71,-.39,-.54,-.63,-.35,-.64,-.17);
  paint(c,p[4],-.77,-.74,tilt,-1,.67,-.78,.15,-.49,-.53,-.53);
  paint(c,p[5],-.77,-.74,tilt,-1,.25,-.9,-.26,-.7,-.58,-.49);
  c.restore();
}
export function rock(c,x,y,s,tone=0,era=0) {
  const p=stone(era), r=brush(x,y,tone);
  set(c,x,y,s);
  shadow(c,11,11,era);
  boulder(c,0,-1,9.4,8+r()*5,p,r);
  boulder(c,-7.2,.2,5.8,4+r()*4,p,r);
  if(r()>.43)boulder(c,7.7,1,3.5,3.2,p,r);
  if(r()>.4)fern(c,-1,1,leaves('pine',tone,era),.82);
  c.restore();
}

// Project a broken ridge line onto the valley floor. Each ledge casts
// onto the one below, with exposed seams and chips on the sunward side.
function ridge(c,w,h,depth,p,grass,r,snow,dry) {
  const lip=[];
  for(let i=0;i<=9;i++){
    const x=(i/4.5-1)*w;
    const y=-h + depth*(Math.sin(Math.PI*i/9)*.55+(r()-.5)*.36);
    lip.push([x,y]);
  }
  const back=[[-w*.94,-h-depth*.37],[-w*.59,-h-depth*.91],[-w*.25,-h-depth],[w*.18,-h-depth*.84],[w*.56,-h-depth*.78],[w*.86,-h-depth*.5]];
  const cliff = wash(c,-w,-h,w,1,p[3],p[2],p[0]);
  paint(c,cliff,...lip.flat(),w*.93,1,w*.41,5,-w*.5,5,-w*.94,2);
  for(let i=0;i<9;i++){
    const [x,y]=lip[i],[b,z]=lip[i+1], foot=1+Math.sin(i*.38)*4;
    const seam=(r()-.54)*2.5;
    paint(c,p[1]+'ba',x,y,x+3.7,y+3,x+seam+1,foot,x-1,foot+1);
    paint(c,p[i<5?3:2]+'cb',x,y+1,b,z,b-4,z+h*.42,x+2.9,y+h*.71);
    paint(c,p[0]+'c0',x,y+1,x+1.3,y+2,x+seam,foot-1);
    paint(c,p[4]+'aa',x+1,y+1,x+2.6,y+2,x+seam+1,foot-2);
    if(!dry&&i%3!==1)boulder(c,x+1,foot,2.9+r()*4,2.9+r()*h*.34,p,r);
    if(dry&&r()>.7)boulder(c,x+1,foot,1.8+r()*3,1.5+r()*1.7,p,r);
  }
  const top=wash(c,-w,-h-depth,w,-h,snow?p[5]:grass[4],snow?p[4]:grass[3],snow?p[3]:grass[2]);
  paint(c,top,...lip.flat(),...back.reverse().flat());
  for(let i=0;i<9;i++){
    const [x,y]=lip[i],[b,z]=lip[i+1];
    paint(c,grass[2],x,y-.8,b,z-1,b,z+1.3,x+3,y+2.2,x,y+.65);
    paint(c,snow?p[5]:grass[4],x,y-1,b,z-1.1,b,z+.5,x+2,y+.8);
    const a=x+r()*(b-x);
    paint(c,grass[5]+'9c',a,y-3,a+1.1,y-4.5,a+4,y-4.6,a+2,y-3.5);
    if(!dry&&i%4===1)fern(c,x+1,y-2,grass,.85);
    if(dry&&r()>.44){
      const u=x+r()*(b-x);
      paint(c,p[4],u,y-4,u-3,y-6,u+2,y-5.8,u+4,y-5);
    }
  }
}

export function crag(c,x,y,s,tone=0,era=0) {
  set(c,x,y,s);
  const r=brush(x,y,tone), p=stone(era), grass=leaves('pine',tone,era);
  shadow(c,45,20,era);
  ridge(c,44,19+r()*3,12,p,grass,r,era===2,false);
  boulder(c,31,2,12,8,p,r);
  boulder(c,-20,6,8,7,p,r);
  fern(c,-13,7,grass,1.3); fern(c,25,4,grass,.85);
  c.restore();
}

export function loess(c,x,y,s,tone=0,era=0) {
  set(c,x,y,s);
  const r=brush(x,y,tone), p=stone(era,true);
  shadow(c,47,23,era);
  for(let i=0;i<3;i++) {
    ridge(c,46-i*10,8+r()*1.45,8,p,p,r,era===2,true);
    c.translate((r()-.5)*9,-6.8);
  }
  c.restore();
}

// A grove is often hundreds of tiny trees. Rasterize four silhouettes in
// each of the three leaf tones once per species and season. Keep just over
// one six-city gallery in memory, including a transparent gutter for filtering.
function species(draw) {
  const variants=4, w=56, h=62, left=24, top=46, density=2;
  return (c,x,y,s,tone=0,era=0)=>{
    const doc=c.canvas?.ownerDocument;
    if(!doc||!c.drawImage)return draw(c,x,y,s,tone,era);
    const key=draw.name+':'+era;
    let sheet=sheets.get(key);
    if(!sheet) {
      if(sheets.size>=8)sheets.delete(sheets.keys().next().value);
      sheet=doc.createElement('canvas');
      sheet.width=variants*w*density;
      sheet.height=3*h*density;
      const tc=sheet.getContext('2d');
      tc.scale(density,density);
      for(let row=0;row<3;row++)for(let v=0;v<variants;v++) {
        draw(tc,w*v+left,h*row+top,1,row,era);
      }
    } else sheets.delete(key);
    sheets.set(key,sheet);
    const variant=Math.floor(brush(x,y,tone)()*variants);
    c.drawImage(sheet,w*density*variant,h*density*(tone%3),w*density,h*density,
      x-left*s,y-top*s,w*s,h*s);
  };
}
const sheets=new Map();
export const pine=species(drawPine);
export const poplar=species(drawPoplar);
export const bamboo=species(drawBamboo);
export const willow=species(drawWillow);
export const maple=species(drawMaple);
export const cypress=species(drawCypress);
