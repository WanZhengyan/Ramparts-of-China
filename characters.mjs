// All silhouettes are drawn at miniature scale. Costume pieces and armaments
// are cached separately, so an attacking unit can move its weapon hand.
const ally={cloth:'#468d89',light:'#9ecab0',dark:'#315a60',deep:'#344a51',sash:'#dcaa68',steel:'#9daea0',signal:'#86fff0'};
const raider={cloth:'#bd6c4e',light:'#e1a16d',dark:'#7d4d49',deep:'#503f43',sash:'#d7aa70',steel:'#b5a194',signal:'#ffc67b'};
const runner={...raider,cloth:'#cc8656',light:'#edb878',dark:'#93573b'};
const brute={...raider,cloth:'#9c6251',dark:'#744d47',steel:'#a49b94'};
const captain={...raider,cloth:'#aa5150',light:'#da8768',sash:'#efd18b'};

function shape(c,p,fill,stroke,width=.55){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function line(c,p,color,width){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function oval(c,x,y,rx,ry,fill,edge,width=.5){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}

function crest(c,kind,p,age){
  if(kind==='captain'){
    // The tall command plume remains distinct above a crowd.
    if(age===6){
      shape(c,[-1.8,-12.4,-2.7,-17.1,-.4,-15.4,.5,-17.7,1.7,-13],p.sash,p.deep,.4);
    }else if(age===5){
      line(c,[-2.7,-7.1,-3.7,-14.8],p.deep,.83);
      shape(c,[-3.7,-14.8,-8.4,-14.2,-7.1,-12.9,-8.1,-11.9,-3.5,-12.9],p.cloth,p.dark,.35);
    }else{
      shape(c,[-.4,-12.4,-1.8,-14.5,-5.6,-15.3,-4.9,-16.6,-2.2,-16.4,.6,-14.3,1.5,-12.5],p.sash,p.dark,.4);
    }
  }
  if(kind==='runner'){
    // A single broad scarf reads clearly while the feet are in motion.
    shape(c,[-1.5,-8.8,-4.6,-9.2,-7.3,-8.1,-5.4,-7.6,-6.1,-6.8,-3.4,-7.5,-1.4,-7.3],age===6?p.signal:p.light,p.dark,.48);
  }
}

function headwear(c,kind,age,p){
  const heavy=kind==='brute',swift=kind==='runner';
  if(age===0){
    shape(c,[-2.6,-10.7,-2.2,-12.4,-.6,-13.4,1.2,-13,2.1,-12,1.8,-11.6,.4,-12.1,-.4,-10.8],p.deep);
    line(c,[-2.5,-11.5,-.5,-11.8,2.1,-11.6],p.light,.78);
    if(!swift)shape(c,[-1.7,-12.4,-2.7,-15.2,-.9,-14.4,.1,-12.6],p.sash);
  }else if(age===5){
    if(swift){
      shape(c,[-2.9,-10.9,-2.5,-12.4,-.9,-13.1,1.6,-12.8,3,-11.9,2.8,-11.4,-1.4,-11.6,-2.1,-10.2],p.cloth,p.deep,.5);
    }else{
      shape(c,[-2.9,-11,-2.7,-12.6,-1.2,-13.7,.8,-13.8,2.2,-13,2.7,-11.9,3.3,-11.5,1.9,-11.3,-1.2,-11.6,-2.4,-10.5],p.steel,p.deep,.52);
      line(c,[-1.4,-12.8,.1,-13.1,1.2,-12.9],p.light,.58);
    }
  }else if(age===6){
    shape(c,[-2.8,-10.3,-2.7,-12.4,-1.4,-13.7,1,-13.8,2.7,-12.6,3.2,-11,2.5,-9.6,1.3,-9.4,.3,-10.1,-1.4,-9.9],p.deep,p.dark,.46);
    shape(c,[-2.4,-12.2,-1.3,-13.3,.9,-13.35,1.7,-12.7,-.1,-12.2,-1.3,-11.8],p.steel);
    shape(c,[.1,-11.8,2.65,-12.05,2.9,-11.25,.4,-10.65,-.6,-11.05],p.signal);
    if(heavy)shape(c,[1,-10.6,2.8,-10.8,2.45,-9.55,1.6,-9.25],p.steel);
  }else if(age===4){
    shape(c,[-3.3,-11.7,-1.4,-13,.1,-14.8,1.3,-13.6,3.2,-11.9,2.7,-11.45,-.6,-11.1],p.cloth,p.deep,.52);
    line(c,[-2.9,-11.55,-.5,-11.35,2.8,-11.75],p.sash,.55);
    oval(c,.1,-14.5,.62,.65,p.sash);
  }else if(age===2 && !heavy && kind!=='captain'){
    shape(c,[-2.7,-10.6,-2.7,-12.3,-1.3,-13.05,1.2,-12.9,2.5,-12,1.8,-11.4,-.4,-11.4,-1.2,-10.1],p.deep,p.dark,.45);
    shape(c,[-1.2,-12.9,-1.35,-14.45,-.1,-15,.9,-14.35,.8,-12.8],p.dark,p.deep,.4);
    line(c,[-2.2,-12,-.6,-12.35,1.9,-12],p.light,.65);
  }else{
    const bronze=age===1;
    shape(c,[-2.8,-10.5,-2.55,-12.1,-1.1,-13.25,.2,-13.75,1.8,-12.9,2.5,-11.8,2.95,-11.45,1.6,-11.25,-1.3,-11.25,-1.5,-9.95],bronze?'#ae9162':p.steel,p.deep,.5);
    if(age===3){
      shape(c,[-1.1,-12.85,-2.6,-14.1,-3.5,-14.45,-2.1,-14.8,-.2,-13.3],p.cloth,p.dark,.33);
      line(c,[-2.4,-11.5,-1.6,-10.5,-1.5,-9.4],p.sash,.56);
    }else line(c,[-.85,-12.8,.2,-13.15,1.55,-12.5],'#e1c393',.55);
  }
  if(age!==6){
    line(c,[1.15,-10.42,2.05,-10.46],p.deep,.51);
    shape(c,[1.65,-9.96,2.35,-9.84,2.52,-9.48,1.74,-9.45],'#e6b38c');
  }
}

function armor(c,kind,age,p){
  const heavy=kind==='brute',leader=kind==='captain',scout=kind==='runner';
  if(leader){
    shape(c,[-1.8,-8.3,-3.6,-8,-4.9,-5.4,-6.3,-1.8,-2.6,-2.7,.2,-4.2,-.6,-7.8],p.dark,p.deep,.56);
    line(c,[-4.9,-2.8,-3.2,-3.6],p.sash,.72);
  }
  if(age===6){
    const x=heavy?-4.2:-3.3;
    shape(c,[x,-7.3,x+1.2,-8.7,-.1,-8.2,1.9,-8.3,2.65,-7.35,1.85,-5.5,.65,-4.55,-1.35,-4.8,-2.5,-5.55],p.deep,p.dark,.51);
    shape(c,[x,-7.4,x+1.15,-8.55,-.5,-8.16,-.85,-6.8,-2.1,-6.2,x,-6.65],p.steel);
    shape(c,[.05,-7.65,1.95,-7.85,1.65,-6.55,.6,-5.8,-.3,-6.4],p.steel);
    line(c,[-2.7,-6.72,-1.25,-6.38,-.82,-6.7],p.signal,.62);
  }else if(age===5){
    shape(c,[-2.2,-8.35,-1.1,-8.2,.85,-6.2,2.4,-5.6,1.65,-4.8,-.3,-5.75,-2.6,-7.65],p.deep);
    shape(c,[-2.7,-5.95,-1.1,-6.08,-.75,-4.25,-2.25,-3.8],p.steel,p.dark,.33);
    if(heavy||leader)shape(c,[-3.5,-7.65,-2.55,-8.5,-.8,-8.3,-.6,-7.25,-2.3,-6.6,-3.7,-6.78],p.steel,p.deep,.36);
  }else if(heavy||(!scout&&age>0)){
    shape(c,[-2.85,-7.55,-1.8,-8.5,-.45,-8.18,-.3,-6.65,-1.3,-5.92,-3.08,-6.45],age<2?p.sash:p.steel,p.dark,.48);
    if(heavy)shape(c,[.1,-7.65,1.65,-7.96,2.65,-7.4,2.1,-6,-.05,-5.6],p.steel,p.dark,.42);
    line(c,[-1.38,-7.72,.1,-6.4,1.7,-5.9],p.sash,.78);
  }else{
    shape(c,[-2.9,-7.55,-1.8,-8.22,2.2,-5.2,1.7,-4.4,-.15,-5.05],p.light,p.dark,.35);
  }
  if(age<5 && !scout){
    shape(c,[-2.4,-4.65,-.25,-4.18,1.2,-4.47,1.42,-2.5,-.72,-1.7,-2.1,-2.65],p.cloth,p.dark,.38);
    line(c,[-2.15,-4.53,-.35,-4.15,1.5,-4.44],p.sash,.69);
  }
}

function shield(c,kind,age,p){
  if(kind!=='guard' && kind!=='brute')return;
  const heavy=kind==='brute';
  c.save();c.translate(heavy?-3.1:-2.65,heavy?-4.75:-4.38);
  if(heavy)c.scale(1.24,1.15);
  if(age===0||age===3){
    oval(c,0,0,1.86,2.55,age===0?'#bc986a':p.cloth,p.deep,.52);
    line(c,[-.8,-1.65,-1.05,-.1,-.65,1.55],p.sash,.55);
    oval(c,.3,-.1,.55,.65,p.sash);
  }else{
    const futurist=age===6;
    shape(c,[-1.65,-2.26,-.45,-2.9,1.18,-2.2,1.68,-.9,1.15,1.7,-.58,2.92,-1.65,1.22,-1.92,-.58],
      futurist?p.deep:age===5?p.steel:p.cloth,p.deep,.55);
    shape(c,[-1.24,-1.9,-.42,-2.33,.15,-2.06,-.08,.75,-.65,1.95,-1.23,.65],futurist?p.signal:p.light);
    if(heavy||!futurist)line(c,[-.1,-.85,1.05,-.9],p.sash,.47);
  }
  c.restore();
}

const staffAges=[true,true,true,false,true,false,false];
function spear(c,kind,age,p){
  const metal=age===0?'#c7b899':age===1?'#d3b781':'#c7cabc';
  line(c,[-.55,2.25,3.55,-6.55],p.deep,1.24);
  line(c,[-.35,2.05,3.45,-6.35],'#b08e5d',.68);
  shape(c,[2.8,-5.7,3.3,-7.65,5.05,-10.0,4.72,-7.15,3.55,-5.85],metal,p.deep,.37);
  if(age===1){
    shape(c,[3.35,-6.8,.3,-7.5,2.05,-6.05,3.3,-5.9],metal,p.dark,.38);
  }else if(age===4||kind==='captain'){
    shape(c,[3.32,-6.3,1.85,-5.35,.1,-5.48,1.3,-4.65,2.6,-4.8,3.6,-5.65],p.cloth,p.dark,.37);
  }
}

function blade(c,kind,age,p){
  const tech=age===6,runner=kind==='runner';
  c.save();if(runner)c.scale(.78,.78);
  line(c,[-.45,1,.65,-1.3],p.deep,1.46);
  if(tech){
    shape(c,[-.1,-1.45,.8,-2.4,6.9,-7.85,6.35,-5.8,1.75,-1.55,1.45,-.75],p.signal,p.deep,.42);
    line(c,[.78,-1.9,5.45,-6.13],'#f0ffe8',.43);
    line(c,[-.5,-1.2,1.8,-.5],p.steel,.82);
  }else if(age===0){
    shape(c,[-.1,-1.2,.45,-2.75,3.6,-5.25,3.15,-3.25,1.24,-.65],'#aa9b82',p.deep,.54);
  }else{
    const point=age===3||age===4?[5.8,-7.7]:[4.9,-6.9];
    shape(c,[-.1,-1.1,.6,-2.5,point[0],point[1],point[0]-.62,point[1]+2.22,1.55,-.68],age===1?'#d3b477':'#c6c9bd',p.deep,.38);
    line(c,[-.55,-1.5,1.6,-.55],p.sash,.8);
  }
  c.restore();
}

function gauntlet(c,age,p){
  if(age===6){
    shape(c,[-1.3,-.7,-.5,-3.6,1.25,-5.15,3.1,-4.5,4.15,-2.65,2.2,-.45,.3,.65],p.steel,p.deep,.61);
    line(c,[.5,-3.62,1.43,-3.95,2.8,-3.25],p.signal,.85);
    return;
  }
  line(c,[-.6,1.2,3.2,-4.8],'#79624d',1.35);
  if(age<=1){
    shape(c,[1.65,-4.2,1.65,-5.6,3.12,-7.05,4.78,-6.72,5.37,-5.36,4.3,-3.6],age===0?'#a89f88':'#b79870',p.deep,.61);
  }else{
    shape(c,[1.22,-5.05,2,-6.65,4.01,-6.85,5.7,-5,5.45,-3.85,4.05,-3.32,1.9,-4.25],p.steel,p.deep,.6);
    line(c,[2.15,-5.66,3.65,-6.05,4.7,-5.3],p.sash,.55);
  }
}

function rifle(c,kind,p){
  if(kind==='runner'){blade(c,kind,4,p);return;}
  const tech=kind==='guard';
  shape(c,[-1.95,.92,-2.17,-.54,-.35,-1.46,1.8,-2.5,5.52,-4.65,5.98,-3.7,2.68,-1.56,1.46,-.32,.41,-.26,.24,.46,-.4,.58,-.32,-.52],
    tech?p.steel:p.dark,p.deep,.56);
  line(c,[3.85,-3.22,6.35,-4.85],p.deep,.84);
}

function paintWeapon(c,kind,age,p){
  if(age===5)rifle(c,kind,p);
  else if(kind==='brute')gauntlet(c,age,p);
  else if(kind!=='runner'&&staffAges[age]&&(kind!=='raider'||age===1||age===4))spear(c,kind,age,p);
  else blade(c,kind,age,p);
  oval(c,.02,0,.87,.76,age===6?p.steel:'#ce9e76',p.deep,.4);
}

const sprites=new Map();
function cached(c,key,box,paint){
  let entry=sprites.get(key);
  if(!entry){
    const scale=5,[x,y,width,height]=box;
    const canvas=c.canvas?.ownerDocument?.createElement?.('canvas') ??
      (typeof OffscreenCanvas==='function'?new OffscreenCanvas(width*scale,height*scale):null);
    if(!canvas){paint(c);return;}
    canvas.width=width*scale;canvas.height=height*scale;
    const ctx=canvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,-x*scale,-y*scale);
    ctx.lineJoin='round';ctx.lineCap='round';paint(ctx);
    entry={canvas,x,y,width,height};sprites.set(key,entry);
  }
  c.drawImage(entry.canvas,entry.x,entry.y,entry.width,entry.height);
}

const costumeBounds=[-9,-19,17,21],handBounds=[-4,-11,13,15];
/** Right-facing overlay. The caller paints the body and legs and controls world scale. */
export function paintCharacterGear(ctx,kind,friendly,age,time,scalePhase,attacking=false){
  const role=friendly?'guard':kind==='runner'||kind==='brute'||kind==='captain'?kind:'raider';
  const era=Math.max(0,Math.min(6,age|0));
  const p=friendly?ally:role==='runner'?runner:role==='brute'?brute:role==='captain'?captain:raider;
  const key=role+'/'+era;
  cached(ctx,key,costumeBounds,c=>{
    crest(c,role,p,era);armor(c,role,era,p);headwear(c,role,era,p);shield(c,role,era,p);
  });
  const phase=(time||0)*(role==='runner'?12:7.2)+(scalePhase||0);
  const gait=Math.sin(phase),thrust=attacking?Math.max(0,Math.sin(phase*1.32)):0;
  ctx.save();ctx.translate(2.25+thrust*1.6,-5.02+gait*.22);
  ctx.rotate(gait*.055+thrust*(era===5?.12:.54));
  cached(ctx,'hand/'+key,handBounds,c=>paintWeapon(c,role,era,p));
  ctx.restore();
}
