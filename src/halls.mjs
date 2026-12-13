// Architectural tower miniatures. Positions are in the same ground plane as
// the forts. The buildings are cached independently of their animated details.
import {roof} from './models.mjs';

const directions=[-1,1];
const periods=[
  // Foundation, plaster, timber, roof, eave, sash, window
  ['#927149','#c99659','#87472d','#c79950','#f5d48a','#106e76','#f8a43e'],
  ['#aa8052','#deb879','#9b4627','#367871','#eeaf59','#068a91','#ffd272'],
  ['#828581','#dfcb9d','#ab4226','#2c607a','#e2aa64','#198c99','#ffbe60'],
  ['#778082','#e2bd8f','#bd3e28','#138185','#f9b947','#1cc5bc','#ffbb37'],
  ['#8d7770','#ffca92','#bf3826','#34705a','#ffb735','#10918d','#ffae36'],
  ['#728083','#e1ddc6','#347073','#326479','#f5ab47','#179c99','#c6f4ff'],
  ['#344369','#c5dbe4','#304975','#3c6386','#39edff','#23dae0','#6affff']
];

function materials(age,level){
  const [stone,wall,wood,tile,trim,silk,light]=periods[age];
  return {stone,wall,wood,tile,trim,silk,light,age,level,
    modern:age>=5,neon:age===6,lit:age===3||age===4||age===6,
    core:age<5?'#532b22':'#21304c', recess:age<5?'#482622':'#162440'};
}

function terrace(m,p,w,d) {
  const finish=p.age===0?'plank':'stone';
  m.block(0,0,-2,w,d,2,p.stone,1.1,finish);
  m.block(0,0,-.1,w-1.2,d-1.2,1.05,p.age<=1?'#c69554':p.modern?'#9daeb8':'#dfbc83',.22,finish);
  m.block(0,-d/2,-1.9,w*.32,2.4,1.35,p.stone,.2,finish);
  m.block(0,-d/2+.7,-.55,w*.31,2.15,1.5,p.age<2?p.wood:p.wall,.25,finish);
  if(p.neon){
    m.front(0,-d/2+.64,.05,w*.83,.57,p.trim,'glow');
    m.side(w/2-.64,0,.05,d*.82,.57,p.trim,'glow');
  }
}

// Crossbars, silk folds, forked ends and an embroidered lozenge.
function standard(m,p,x,y,top,tint,dir=1,scale=1,start=1) {
  const s=scale;
  m.column(x,y,start,.58*s,.43*s,top-start,p.core,6);
  m.column(x,y,top-1,.92*s,.08,3.4*s,p.trim,6);
  m.beam([x-dir*s,y,top-.8*s],[x+dir*7.8*s,y,top-.8*s],.37*s,p.trim,4);
  const at=(u,v,fold=0)=>[x+dir*(u+v*.12)*s,y-dir*u*.24*s+fold*s,top-v*s];
  const strip=(a,b,u,v,c)=>m.face([a,b,u,v],c,.06,.03,true);
  strip(at(.3,1),at(3.7,1.3,-.65),at(3.7,8.3,-.7),at(.3,10.7),tint);
  strip(at(3.7,1.3,-.65),at(7,1),at(7,10),at(3.7,8.3,-.7),tint);
  for(const v of [1.2,2])m.beam(at(.35,v,-.09),at(6.8,v,-.15),.22*s,p.trim,4);
  strip(at(1.7,5,-1.05),at(3.7,3,-1.05),at(5.7,5,-1.05),at(3.7,7,-1.05),'#ffe7a3');
}

function lantern(m,p,x,y,z,tint=p.light){
  m.column(x,y,z-2.9,.48,.5,3.5,p.core,5);
  m.column(x,y,z-2.1,1,1.42,1.13,tint,7,'glow');
  m.column(x,y,z-.97,1.42,.95,.96,tint,7,'glow');
  if(p.lit)m.glow(x,y-.55,z-1.1,4.5,tint,.58);
}

// Layers of clipped boxwood break up the right angles of the terraces.
function garden(m,p,x,y,scale=1){
  const leaf=p.neon?'#0d918c':p.age===2?'#376d5d':'#437531';
  const tip=p.neon?'#68fbc1':p.age===2?'#90b6a7':'#9bbe4f';
  for(const [dx,dy,r,h] of [[.28,.41,2.36,3.1],[-1.83,-.74,1.45,2.08],[1.74,-.92,1.39,1.63]]){
    const u=x+dx*scale,v=y+dy*scale;
    m.column(u,v,.72,r*.66*scale,r*scale,h*.66*scale,leaf,6);
    m.column(u,v,.72+h*.66*scale,r*scale,r*.51*scale,h*.52*scale,tip,6);
  }
}

// Curved tile and reed roofs use the same geometry as the city gatehouses.
// Modern pavilions carry a clerestory, slim trim and roof-mounted collectors.
function canopy(m,p,x,y,z,w,d,h,color=p.tile,thatch=p.age===0){
  if(!p.modern){
    roof(m,x,y,z,w,d,h,color,{thatched:thatch,curve:thatch?.16:p.age<3?.7:1.22,edge:p.trim});
    if(thatch){
      // Weighted bindings over the reed bundles and crossed ridge poles.
      for(const s of directions){
        const xx=x+s*w*.162;
        m.beam([xx,y-d/2-.28,z-.55],[xx,y,z+h+.88],.34,p.wood,5);
        m.beam([xx,y,z+h+.88],[xx,y+d/2+.28,z-.55],.34,p.wood,5);
        for(const side of directions)m.beam([xx,y,z+h+.41],[xx,y+side*1.2,z+h+2],.33,p.wood);
      }
    }
    return;
  }
  m.block(x,y,z-1,w-.55,d-.55,1.6,p.core,.15);
  m.block(x,y,z+.3,w,d,1.3,p.wall,.67);
  m.block(x,y,z+1.6,w-3,d-3,1.6,color,.44,'glaze');
  m.front(x,y-d/2+.01,z+.25,w-1,.65,p.trim,'glow');
  const deck=z+3.18;
  for(let i=-1;i<=1;i++){
    m.block(x+i*w*.217,y,deck,w*.195,d*.61,.55,p.neon?'#387aab':'#437284',.08,'glass');
    m.block(x+i*w*.217,y,deck+.57,.25,d*.61,.08,p.neon?p.trim:'#accace');
  }
  if(p.neon){
    for(const sign of directions){
      m.block(x+sign*(w/2-.88),y,z+.55,2,d-1,1.9,'#636fa3',.45);
      m.block(x+sign*(w/2-.88),y,z+2.4,.9,d-2,.2,p.trim,0,'glow');
    }
  }
}

function portico(m,p,x,y,z,w,d,h,bays,open=false){
  const front=y-d/2,side=x+w/2,bay=w/bays;
  m.block(x,y,z,w,d,h,open?p.recess:p.wall,0,p.modern?'':'plank');
  const glass=p.lit?'glow':p.modern?'glass':'';
  for(let i=0;i<bays;i++){
    const xx=x-w/2+bay*(i+.5);
    const door=i===(bays>>1);
    const sill=door||open?0:h*.22;
    m.front(xx,front-.09,z+sill,bay*.86,h*.84-sill,p.recess);
    if(!door&&!open){
      m.front(xx,front-.16,z+sill+.5,bay*.68,h*.51,p.lit?p.light:p.modern?'#5ba9b9':'#dea052',glass);
      m.front(xx,front-.24,z+sill+.5,.43,h*.51,p.core);
      if(!p.modern)m.front(xx,front-.28,z+sill+h*.38,bay*.68,.45,p.core);
      if(p.lit)m.glow(xx,front-.38,z+h*.51,3.2,p.light,.37);
    }
    if(door&&!open){
      for(const sign of directions){
        m.front(xx+sign*bay*.19,front-.2,z,bay*.33,h*.76,p.age<5?'#73291d':p.wood,'plank');
        m.front(xx+sign*.48,front-.27,z+h*.37,.55,h*.14,p.trim);
      }
    }
  }
  m.side(side+.08,y,z+h*.26,d*.77,h*.45,p.recess);
  for(const k of [-1,0,1])m.side(side+.16,y+k*d*.24,z+h*.32,d*.19,h*.33,p.lit?p.light:p.modern?'#539aac':'#c58b49',glass);
  for(let i=0;i<=bays;i++){
    const xx=x-w/2+i*bay;
    m.block(xx,front-.32,z,.93,1.15,h,p.wood);
    m.block(xx,front-.32,z+h-1.9,1.65,1.48,.64,p.trim);
    m.block(xx,front-.32,z,1.37,1.55,1.01,p.stone);
  }
  m.block(x,y,z+h-1.2,w+1.9,d+2,1.2,p.wood);
  m.block(x,y,z+h-.24,w+2.5,d+2.5,.45,p.trim);
}

function archer(m,p) {
  terrace(m,p,20,14);
  const {level,age}=p;
  const ledge=level===1?15:level===2?13:12;
  if(age<2){
    for(const i of directions)for(const j of directions){
      m.beam([i*6.2,j*4.6,.9],[i*4.9,j*3.6,ledge],1.17,p.wood,7);
      if(j===-1)m.beam([i*5.5,-4.4,2.2],[-i*5,-4,ledge-2],.71,'#ae6c34');
      if(i===1)m.beam([5.6,j*4.5,2.2],[5.3,-j*4,ledge-2],.69,'#985939');
      m.column(i*5.8,j*4.25,6.8,1.31,1.3,1.75,p.trim,6);
    }
  }else{
    m.block(0,0,.8,14,10,ledge,p.stone,1.41,'stone');
    m.block(0,0,.7,15,11,1.86,p.modern?p.wall:'#c6ad88',.34,'stone');
    m.block(0,-4.7,2.45,4.3,1.05,5.9,p.core,.16);
    m.block(0,-5.12,7.64,6.2,1.7,1,p.trim,.18);
    for(const i of directions)m.block(6.25,i*2.2,5,.8,1.7,4.3,p.neon?p.light:p.core,.14,p.neon?'glow':'');
  }
  garden(m,p,6.8,-5.35,.78);
  m.block(0,0,ledge-.8,14,10,2,p.core,-1);
  m.block(0,0,ledge+1.1,18,14,1.7,p.wood);
  m.block(0,0,ledge+2.7,18.7,14.7,.85,p.trim);
  let z=ledge+3.55;
  const count=level===1?1:2;
  for(let i=0;i<count;i++){
    const w=i===1?10.8:13.5, d=i===1?8:10;
    const h=i===0&&count===1?8.5:level===3?6.7:5.7;
    portico(m,p,0,0,z,w,d,h,3,true);
    if(p.lit)m.front(0,-d/2-.11,z+1.25,w*.22,h*.4,p.light,'glow');
    if(i>0){
      m.block(0,0,z-.65,w+1.9,d+1.4,.95,p.trim);
      for(const s of directions)m.front(s*w/3,-d/2-.14,z+.31,w*.22,h*.36,p.wood);
    }
    if(i===0) {
      for(const s of directions){
        m.block(s*8.6,-6.4,z,.94,.94,3.7,p.wood);
        if(level===3)lantern(m,p,s*6.3,-6.75,z+h-1.1);
      }
      m.block(0,-6.4,z+2.3,18,.61,.72,p.trim);
      m.block(8.6,0,z+2.3,.61,13,.72,p.trim);
    }
    const last=i===count-1;
    const rise=last?6:3.7;
    canopy(m,p,0,0,z+h,w+7.8,d+5.7,rise);
    z+=h+(p.modern?3.65:rise);
  }
  if(p.modern){
    m.column(0,0,z-.2,.61,.32,4.7,p.core,6);
    m.column(0,0,z+4.25,.81,.5,1.2,p.neon?p.light:'#f44732',6,'glow');
    if(p.neon)m.glow(0,0,z+4.6,3,p.light);
  }else if(level===3){
    m.column(0,0,z,.82,.03,2.74,p.trim,6);
  }
  if(level>=2)standard(m,p,-8,-5.8,ledge+13,p.silk,-1,.62,ledge+3);
}

function rails(m,p,x,y,w,n){
  for(let i=0;i<=n;i++){
    const xx=x+w*i/n;
    m.column(xx,y,.85,.64,.57,4.2,p.modern?p.wall:p.wood,5);
    m.column(xx,y,5,.64,p.age===0?.08:.48,p.age===0?1.4:.75,p.trim,5);
  }
  for(const h of [2,4])m.block(x+w/2,y,h,w,.62,.66,p.modern?p.wood:'#b57039');
}

function shield(m,p,x,y,z){
  const rim=[[-2.25,1.6],[0,2.86],[2.25,1.6],[2.15,-1.2],[0,-3.45],[-2.15,-1.2]];
  const ring=(scale,off)=>rim.map(([u,v])=>[x+u*scale,y+off,z+v*scale]);
  m.face(ring(1,0),p.trim,.18,.3,true);
  m.face(ring(.82,-.13),p.silk,.14,.3,true);
  m.beam([x,y-.24,z+2],[x,y-.24,z-2.15],.29,'#e8debe');
  m.beam([x,y,z],[x,y-.62,z],.68,p.trim,6);
}

function garrison(m,p,stable){
  const {level,age}=p;
  terrace(m,p,stable?39:37,16);
  const x=stable?-8:-2, y=1.75, w=stable?17.8:23, h=stable?12:13;
  const raised=level===3;
  if(!stable) {
    // The gatehouse stands on a low brick plinth, with a watch room at rank III.
    m.block(x,y,.9,w+1,11,2.2,p.age===0?p.wood:p.stone,.35,p.age===0?'plank':'stone');
    for(let i=0;i<3;i++)m.block(x,-6.8+i*.95,.9,7,.97,.8+i*.7,p.wall,.06);
  }
  const rise=stable?1:3;
  portico(m,p,x,y,rise,w,10,h,3,stable);
  const eave=h+rise;
  if(stable){
    // A line of open stalls and a yellow feed bale leave the paddock free.
    m.block(x,-4,1,w,.9,2.75,p.wood);
    for(const i of [-1,0,1]) m.block(x+i*w/3,-3.84,2.9,3.1,1,1.1,p.age<5?'#f1b343':p.light,.28);
    if(level>1){
      m.block(2,5,1,14,5,7.5,p.wall,.2,'plank');
      m.front(2,2.32,1.5,11,5,p.recess);
      canopy(m,p,2,5,8.5,17,8,3.7);
    }
    rails(m,p,3,5.7,15,3);
    rails(m,p,-13.7,-6.25,12.8,3);
    garden(m,p,-15.3,-5.65);
    standard(m,p,-16.5,-4.6,22.3+level*1.65,'#ef7829',-1,.91);
    if(raised) standard(m,p,15,4.6,19,'#ee7c29',1,.78);
  }else{
    const banner=p.age===0?'#069b99':p.silk;
    standard(m,p,15.1,-.72,26+level*1.5,banner,1,1.13);
    rails(m,p,-16,-6.7,9.5,3);
    rails(m,p,3,-6.7,10.5,3);
    shield(m,p,-13,-7.5,3.4);
    shield(m,p,-8,-7.5,3.4);
    garden(m,p,14.35,-4.71,1.1);
    if(level>=2) {
      standard(m,p,-15,-2,22+level,banner,-1,.78);
      for(const i of directions)lantern(m,p,x+5.15*i,-4.95,11);
    }
  }
  const crest=age===0?p.tile:stable?'#477481':p.tile;
  canopy(m,p,x,y,eave,w+6.5,16,raised?5.4:age<2?8.6:7.4,crest);
  if(raised){
    const towerZ=eave+(p.modern?3.7:3.95);
    portico(m,p,x,y,towerZ,10.4,6.75,4.7,3,true);
    canopy(m,p,x,y,towerZ+4.7,16.4,11.3,4.55,crest);
  }
  if(p.modern){
    m.column(x+7.1,y+2,eave+1,.47,.22,9.9,p.wood,5);
    m.column(x+7.1,y+2,eave+10,.56,.34,1.65,p.light,6,'glow');
  }
}

// Circular medallions stand slightly turned toward the player. Each adjacent
// ring doubles as a bevel, including the raised copper hoop on the drum.
function medallion(m,x,y,z,face){
  const at=(u,v,d)=>[x+.962*u+.272*d,y+.272*u-.962*d,z+v];
  const disk=(d,r,color,d2=d+.22,r2=r)=>{
    const ring=(distance,radius)=>Array.from({length:20},(_,i)=>{
      const a=i*Math.PI/10;
      return at(Math.cos(a)*radius,Math.sin(a)*radius,distance);
    });
    m.rings(ring(d,r),ring(d2,r2),color,.12);
  };
  face(at,disk);
}

function drum(m,p){
  terrace(m,p,29,14);
  const {level}=p;
  m.block(0,0,.85,24,9,2.5,p.wood,.3,'plank');
  m.block(0,0,3.35,25,9.8,.87,p.trim,.25);
  for(const side of directions){
    m.column(10.4*side,0,4,1.4,1.1,19,p.wood,7);
    for(const z of [4.15,18,21])m.column(10.4*side,0,z,1.64,1.52,1.2,p.trim,7);
    m.beam([side*11,0,5],[side*7,0,10],.88,p.wood);
    m.beam([side*11,0,21],[side*7.4,0,17],.65,p.trim);
  }
  m.block(0,0,22,23,6,1.5,p.core);
  const tint=p.neon?'#be6bff':p.modern?'#5594aa':p.age===1?'#337563':'#c44222';
  canopy(m,p,0,0,23,29.9,12,level===3?4.2:6.3);
  if(level===3){
    m.block(0,0,26,14,6,3.2,p.wood);
    canopy(m,p,0,0,29.2,20,10,4.2);
  }
  medallion(m,-.8,.7,13.55,(at,disk)=>{
    disk(-3.45,7.8,tint,-.15,8.9);
    disk(-.15,8.9,tint,3.3,7.8);
    disk(2.71,8.3,p.core,3.58,8.5);
    disk(3.5,8.5,p.trim,4.4,8.1);
    disk(4.4,7.78,tint);
    disk(4.7,6.82,p.modern?'#c1f4ff':'#ffdb87');
    disk(4.92,5.76,p.modern?p.tile:'#d27f3f');
    disk(5.18,5.26,p.modern?p.light:'#ffe6a0');
    disk(5.45,2.1,tint);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const stud=d=>at(7.29*Math.cos(a),7.29*Math.sin(a),d);
      m.beam(stud(4.5),stud(5.04),.34,'#ffefba',5);
    }
  });
  if(level>=2)standard(m,p,-12,-2,17,tint,-1,.73);
  if(level===3)standard(m,p,12,.4,19,tint,1,.8);
}

function mint(m,p){
  terrace(m,p,30.5,14);
  const shade=p.modern||p.age===0?p.tile:'#e79423';
  portico(m,p,-2,1,1,19.4,9,11.2,3);
  canopy(m,p,-2,1,12.2,25.8,13,7.35,shade);
  if(p.level>=2){
    m.block(-2,1,16,14,7,2,p.wood);
    canopy(m,p,-2,1,18,19,9,4,shade);
  }
  if(p.level===3)standard(m,p,-13.1,-3.6,22,'#a94726',-1,.6);
  // Cowries at the early market give way to a square-holed cash seal.
  medallion(m,10.7,-4.2,8.4,(at,disk)=>{
    if(p.age<2){
      disk(-1,6.85,'#c47332',1.1,7.1);
      disk(1.1,7.1,'#ffe8bc',2.1,6.34);
      disk(2.11,6.28,'#9b4c20');
      for(const side of directions){
        const shape=[[.35,-5.9],[2.6,-4.8],[4.7,-2],[4.75,2],[3,4.48],[.6,5.88]];
        m.face(shape.map(([u,v])=>at(u*side,v,2.5)),'#fff4d4',.13,0,true);
        for(let i=-3;i<=3;i++){
          m.beam(at(.22*side,i,2.65),at(1.8*side,i+.16,2.65),.26,'#edb86f',4);
        }
      }
      return;
    }
    disk(-1.24,7.38,'#9f451b',1.1,7.38);
    disk(1.1,7.5,'#ffcb3d',1.94,7.03);
    disk(1.96,6.12,'#b45110');
    disk(2.23,5.62,'#f2ae20');
    for(const [r,d,color] of [[2.62,2.65,'#ffe482'],[1.9,2.9,'#643118']]){
      m.face([at(-r,-r,d),at(r,-r,d),at(r,r,d),at(-r,r,d)],color,.12);
    }
  });
  for(const [x,n] of [[-10.4,4],[-6.15,2],[-2.6,3]]) {
    for(let i=0;i<n;i++)m.column(x,-6.2,.95+i*1.25,2.28,2.15,1.2,i%2?'#ffe270':'#eb9123',9);
  }
}

function infirmary(m,p){
  terrace(m,p,30,15);
  const jade=p.neon?'#38dac3':'#51b990';
  portico(m,p,-2.8,1.8,1,19.8,9.7,11.3,3);
  const roofColor=p.age===0?p.tile:jade;
  canopy(m,p,-2.8,1.8,12.3,26,15,7.45,roofColor);
  // A striped awning, apothecary drawers and a suspended calabash.
  for(let i=0;i<7;i++){
    const left=-14+i*2.61;
    m.face([[left,-9,7],[left+2.61,-9,7],[left+2.61,-3.7,10.2],[left,-3.7,10.2]],i%2===0?jade:'#fff5cd',.1);
    m.front(left+1.3,-9,5.95,2.61,1.1,i%2===0?jade:'#fff5cd');
  }
  for(const x of [-13.56,3.78])m.column(x,-8.9,.7,.47,.38,6.4,p.wood,5);
  m.block(-9,-6.4,.8,7.8,3.4,3.28,p.core);
  for(let i=0;i<3;i++)m.front(-11.6+i*2.6,-8.2,1.2,2.35,2.4,i===1?'#9d7755':p.trim);
  m.column(9.5,.85,.78,.75,.51,19,p.wood,6);
  m.beam([6.48,.85,18],[16,.85,18],.57,p.wood);
  m.column(14,.85,13,.27,.27,5,p.core,5);
  for(const [z,r] of [[7,4.2],[12,2.57]]){
    m.column(14,.85,z-.8*r,r*.4,r,r*.65,'#c58226',10);
    m.column(14,.85,z-.15*r,r,.91*r,.53*r,'#ecaa30',10);
    m.column(14,.85,z+.38*r,.91*r,.27*r,.6*r,'#ffd760',10);
  }
  m.column(14,.85,9.6,2.1,1.8,.9,'#ca3323',7);
  m.face([[14.1,.69,14],[18.9,.2,15.4],[20.6,.6,19],[16.35,.85,18.35]],jade,.13,0,true);
  garden(m,p,10,-4.4,1.12);
  if(p.level>1){
    lantern(m,p,8.1,-.56,16.9,jade);
    m.block(-2.8,1.8,16,13.4,6,3.6,p.wood);
    canopy(m,p,-2.8,1.8,19.45,18.2,9,4.2,roofColor);
  }
  if(p.level===3)standard(m,p,-13.35,-2.1,20,jade,-1,.8);
}

// A deployed infirmary occupies the front corner of its host's courtyard.
// It shares the garrison's depth and light so the horse can stand beside it.
function medicineTent(m,p,rank){
  const x=18.8,y=-5.8,front=y-3.6;
  const cotton='#fff0c5',jade=p.neon?'#23dfb5':'#2a9a73';
  m.block(x,y,-1.35,10.4,8.2,2.22,p.stone,.45,'stone');
  m.block(x,y,.85,8.6,7.2,4.5,cotton);
  for(const s of directions){
    const panel=(u,v)=>[x+s*u,y+v,9.3-u*.8];
    m.face([panel(0,-4.1),panel(5.35,-4.1),panel(5.35,4.1),panel(0,4.1)],jade,.17,0,true);
    m.face([[x,front,5.15],[x+4.85*s,front,5.15],[x,front,9.3]],cotton,.12,0,true);
    m.beam(panel(0,-4.18),panel(5.35,-4.18),.36,p.wood,4);
  }
  m.front(x,front-.13,1.94,1.36,4.76,jade,'glow');
  m.front(x,front-.13,3.64,4.76,1.36,jade,'glow');
  if(rank>1)lantern(m,p,x+4.6,front-.2,5.05,jade);
  if(rank>2)standard(m,p,x+3,front+6,12.7,jade,1,.49);
}

export function buildHall(m,type,age,level,infirmaryLevel=0){
  const p=materials(age,level);
  if(infirmaryLevel>0&&(type==='barracks'||type==='stable'))medicineTent(m,p,infirmaryLevel);
  switch(type){
    case 'archer': return archer(m,p);
    case 'barracks': return garrison(m,p,false);
    case 'stable': return garrison(m,p,true);
    case 'drum': return drum(m,p);
    case 'mint': return mint(m,p);
    case 'infirmary': return infirmary(m,p);
    default: throw new RangeError('Unknown hall: '+type);
  }
}

// Project moving details from the same anchors as the cached building.
export function hallEffects(c,type,age,level,time=0,radians=0){
  const co=Math.cos(radians),si=Math.sin(radians);
  const at=(x,y,z)=>{
    const a=co*x-si*y,b=si*x+co*y;
    return [.87*a+.49*b,.235*a-.418*b-.877*z];
  };
  const glint=(pos,phase,color)=>{
    const flash=Math.max(0,Math.cos(phase))**6;
    if(flash<.025)return;
    c.save();c.translate(...pos);c.scale(.47+flash,.47+flash);
    c.globalAlpha*=flash;c.fillStyle=color;
    c.beginPath();c.moveTo(-1.66,0);c.lineTo(-.32,-.28);c.lineTo(0,-2.2);
    c.lineTo(.32,-.28);c.lineTo(1.66,0);c.lineTo(.32,.28);
    c.lineTo(0,2.2);c.lineTo(-.32,.28);c.closePath();c.fill();c.restore();
  };
  if(type==='archer'){
    if(age>=5){
      const top=level===1?35.5:level===2?39.85:40.85;
      glint(at(0,0,top),time*4.2,age===6?'#c2ffff':'#ff916a');
    }else{
      const ledge=level===1?15:level===2?13:12;
      glint(at(6.3,-6.75,ledge+6.12),time*1.7+level,'#fff1b9');
    }
  }else if(type==='barracks'||type==='stable'){
    // Fine silk ties unfurl beyond the banner pole.
    const mounted=type==='stable',dir=mounted?-1:1,s=mounted?.91:1.13;
    const x=mounted?-16.5:15.1,y=mounted?-4.6:-.72,top=mounted?22.3+level*1.65:26+level*1.5;
    const point=(u,v)=>at(x+dir*s*u,y-dir*s*u*.24,top+s*v);
    c.save();
    for(const k of [0,1]){
      const wind=Math.sin(time*4+k*.72+level);
      const a=point(.2,.1),b=point(2.8,.4+wind),d=point(4,wind-1.3),e=point(6.8-k*1.4,.2+wind-k);
      c.beginPath();c.moveTo(...a);c.bezierCurveTo(...b,...d,...e);
      c.bezierCurveTo(d[0],d[1]+.94,b[0],b[1]+.9,a[0],a[1]+.46);
      c.closePath();c.fillStyle=k?'#ffe08c':mounted?'#ff822a':periods[age][5];c.fill();
    }
    c.restore();
  }else if(type==='drum'&&.85*co+.25*si>.55){
    const stroke=(time*1.18)%1,lift=Math.sin(Math.PI*stroke)**.73;
    const pivot=at(10,-6.4,5),head=at(1.3+4.2*lift,-5.3-4*lift,13.45+.57*lift);
    c.save();c.lineCap='round';
    const modern=age>=5,decay=modern?1:.32;
    if(stroke<decay){
      c.save();c.globalAlpha*=.88*(1-stroke/decay);
      c.strokeStyle=modern?'#ffffff':'#fff8c9';c.lineWidth=modern?1.17:.74;
      const r=1.8+5.7*stroke/decay;
      c.beginPath();c.ellipse(...at(.74,-4.78,13.55),r,r*.83,.11,0,2*Math.PI);c.stroke();
      c.restore();
    }
    if(modern){c.restore();return;}
    c.beginPath();c.moveTo(...pivot);c.lineTo(...head);
    c.strokeStyle='#512926';c.lineWidth=1.87;c.stroke();
    c.strokeStyle=age===6?'#c4fdfd':'#f5c15d';c.lineWidth=.85;c.stroke();
    c.translate(...head);
    for(const [u,v,r,tint] of [[0,0,1.93,'#572222'],[0,-.12,1.5,age===6?'#bc89ff':'#da4429'],[-.45,-.68,.65,'#fff0a7']]){
      c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fillStyle=tint;c.fill();
    }
    c.restore();
  }else if(type==='mint'){
    glint(at(7.4,-7.1,13),time*2.3-1,'#fffbd6');
    glint(at(-10.5,-6.2,5.98),time*2.3+1.8,'#fff6bd');
  }else if(type==='infirmary'){
    glint(at(13,-2.62,8.44),time*1.9,'#fff9cb');
    if(level>1)glint(at(8.1,-1.72,15.93),time*2.31+1.5,'#a5ffe1');
  }
}
