// Miniatures share a world-space mesh. X and Y span the ground, Z is height.
// Each miniature is projected at the local elevation of the battlefield camera.
const cityPlans = {
  jinzhou: { bounds:[-32,26,34], stone:'#a09783', earth:'#b99a72', wood:'#875e43', tile:'#506e70', trim:'#bc8760', accent:'#ad5040' },
  xian: { bounds:[-40,30,28], stone:'#a69783', earth:'#c5a078', wood:'#946244', tile:'#526977', trim:'#bc945e', accent:'#a34e39' },
  chengdu: { bounds:[-28,29,36], stone:'#a5a68d', earth:'#b2a579', wood:'#896c46', tile:'#488477', trim:'#a98753', accent:'#ac6847' },
  hangzhou: { bounds:[-29,31,30], stone:'#bfc0a9', earth:'#c3b698', wood:'#83694f', tile:'#556c70', trim:'#bba279', accent:'#9e5644' },
  nanjing: { bounds:[-35,29,36], stone:'#8c8790', earth:'#a98c75', wood:'#875f4c', tile:'#596c76', trim:'#9c7061', accent:'#a35342' },
  beijing: { bounds:[-33,32,37], stone:'#b1a894', earth:'#b99c78', wood:'#976149', tile:'#597979', trim:'#b58b5d', accent:'#a95341' }
};
const FULL=Math.PI*2;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const offset=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const normal=([x,y,z])=>{
  const d=Math.sqrt(x*x+y*y+z*z)||1;
  return [x/d,y/d,z/d];
};
// Horizontal azimuth is fixed. Elevation varies with distance on the battlefield.
// Omitted pitch preserves the original portrait framing and softer short shadow.
const dx=.87/Math.hypot(.87,.49),dy=.49/Math.hypot(.87,.49);
function camera(pitch){
  const field=Number.isFinite(pitch);
  const sin=field?Math.sin(pitch):.48,cos=field?Math.cos(pitch):.877;
  const right=field?[dx,dy,0]:[.87,.49,0];
  const down=field?[dy*sin,-dx*sin,-cos]:[.235,-.418,-.877];
  const eye=field?[dy*cos,-dx*cos,sin]:[.43,-.76,.48];
  const sunDir=field?[-.94,-.05,1]:[-.63,-.4,1];
  // Inverse columns reconstruct a point from pixel coordinates and depth.
  // The first two rows alone give the ground transform for the cast shadow.
  const det=dot(right,cross(down,eye));
  const inverse=[cross(down,eye),cross(eye,right),cross(right,down)].map(v=>v.map(n=>n/det));
  const groundDet=right[0]*down[1]-right[1]*down[0];
  const ground=[down[1],-right[1],-down[0],right[0]].map(n=>n/groundDet);
  const project=p=>[dot(p,right),dot(p,down)];
  const depth=p=>dot(p,eye);
  const view=p=>[dot(p,right),dot(p,down),dot(p,eye)];
  const sun=([x,y,z])=>[x-sunDir[0]*z,y-sunDir[1]*z,z];
  return {field,right,down,eye,sunDir,inverse,ground,project,depth,view,sun};
}

// Animation anchors must use the same axial rotation and projection as the
// solid. Keep a small set of quantized bases for active battle effects.
const bases=new Map();
function cameraAt(pitch){
  if(!bases.has(pitch)){
    bases.set(pitch,camera(pitch));
    trim(bases,24);
  }
  return bases.get(pitch);
}
export function projectedPoint(x,y,z,radians=0,pitch){
  const cs=Math.cos(radians),sn=Math.sin(radians);
  return cameraAt(pitch).project([x*cs-y*sn,x*sn+y*cs,z]);
}

const circles=new Map();
function ringVertices(n,halfStep=false){
  const key=halfStep?-n:n;
  if(!circles.has(key))circles.set(key,Array.from({length:n},(_,i)=>{
    const a=(i+(halfStep?.5:0))*FULL/n;
    return [Math.cos(a),Math.sin(a)];
  }));
  return circles.get(key);
}
const shadeCache=new Map();
function shade(hex,amount){
  const step=Math.round(amount*72),key=hex+step;
  if(shadeCache.has(key))return shadeCache.get(key);
  const rgb=[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*step/72))));
  const value='rgb('+rgb.join(',')+')';shadeCache.set(key,value);return value;
}

class Mesh {
  constructor(castShadow,radians,pivotY,pitch){
    this.camera=cameraAt(pitch);
    const {eye}=this.camera;
    this.faces=[];this.shadowFaces=castShadow?[]:null;this.lights=[];
    this.cos=Math.cos(radians);this.sin=Math.sin(radians);
    this.pivot=pivotY;
    this.showRear=eye[1]*this.cos-eye[0]*this.sin>0;
    this.showLeft=eye[0]*this.cos+eye[1]*this.sin<0;
    this.rotate=radians?([x,y,z])=>[x*this.cos-(y-pivotY)*this.sin,
      x*this.sin+(y-pivotY)*this.cos+pivotY,z]:null;
  }
  glow(x,y,z,r,color,opacity=.5){
    const pt=this.rotate?this.rotate([x,y,z]):[x,y,z];
    this.lights.push([...this.camera.project(pt),r,color,opacity,this.camera.depth(pt)]);
  }
  face(pts,material,edge=.38,bias=0,twoSided=false,finish=null){
    const {eye,sunDir}=this.camera;
    if(this.rotate)pts=pts.map(this.rotate);
    let n=normal(cross(offset(pts[1],pts[0]),offset(pts[2],pts[0])));
    if(this.shadowFaces&&(twoSided||dot(n,sunDir)>0))this.shadowFaces.push({vertices:pts});
    if(dot(n,eye)<0){if(!twoSided)return;n=n.map(v=>-v);}
    const lit=Math.max(0,-.64*n[0]-.46*n[1]+.72*n[2]);
    const side=Math.abs(this.cos*n[0]+this.sin*n[1])>Math.abs(this.cos*n[1]-this.sin*n[0]);
    if(this.palette){
      if(material===this.palette.light)finish='glow';
      else if(material===this.palette.glass)finish='glass';
      else if(material===this.palette.shell)finish??='enamel';
    }
    const face={vertices:pts,normal:n,lit,bias,finish,rgb:rgb(material),material,side,width:edge,
      slope:.66/Math.max(.28,dot(n,sunDir))};
    this.faces.push(face);
    return face;
  }
  rings(bottom,top,color,edge=.35,pattern=null,finish=null){
    for(let i=0;i<bottom.length;i++){
      const j=(i+1)%bottom.length;
      const vertices=[bottom[i],bottom[j],top[j],top[i]];
      const face=this.face(vertices,color,edge,0,false,finish);
      if(!this.shadowFaces&&face&&pattern&&(i===1||i===3))pattern(face,vertices);
    }
    this.face(top,color,edge,0,false,finish);
  }
  block(x,y,z,w,d,h,color,taper=0,finish=null){
    const ring=(a,b,height)=>[[x-a,y-b,height],[x+a,y-b,height],[x+a,y+b,height],[x-a,y+b,height]];
    this.rings(ring(w/2,d/2,z),ring(w/2-taper,d/2-taper,z+h),color,.35,null,finish);
  }
  column(x,y,z,r,rt,h,material,n=8,finish=null){
    const circle=ringVertices(n,true);
    const ring=(v,height)=>circle.map(([dx,dy])=>[x+dx*v,y+dy*v,height]);
    this.rings(ring(r,z),ring(rt,z+h),material,.28,null,finish);
  }
  beam(a,b,r,material,sides=5){
    const dir=normal(offset(b,a));
    const u=normal(cross(dir,Math.abs(dir[2])>.8?[0,1,0]:[0,0,1]));
    const v=cross(dir,u);
    const start=[],end=[];
    for(const [cs,sn] of ringVertices(sides)){
      const dx=r*(u[0]*cs+v[0]*sn),dy=r*(u[1]*cs+v[1]*sn),dz=r*(u[2]*cs+v[2]*sn);
      start.push([a[0]+dx,a[1]+dy,a[2]+dz]);
      end.push([b[0]+dx,b[1]+dy,b[2]+dz]);
    }
    this.rings(start,end,material,.14);
  }
  // Reverse the width to draw on the opposite wall.
  front(x,y,z,w,h,material,finish=null){
    this.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],material,.12,.22,false,finish);
  }
  side(x,y,z,w,h,material,finish=null){
    this.face([[x,y-w/2,z],[x,y+w/2,z],[x,y+w/2,z+h],[x,y-w/2,z+h]],material,.13,.25,false,finish);
  }
}

// The palette follows the city's roof glaze, time of day and soil.
function finishPlan(plan,city,age){
  const timber=['#995337','#95442a','#91332b','#b83828','#bc3526','#466476','#21587e'];
  const trim=['#e4aa57','#e89b43','#d79043','#fbb945','#f3a334','#f0ad44','#40f3ff'];
  const glaze={jinzhou:'#246378',xian:'#31516b',chengdu:'#1c876d',hangzhou:'#256579',
    nanjing:'#305171',beijing:'#188486'};
  return {...plan,age,wood:timber[age],trim:trim[age],
    accent:age===5?'#168998':age===6?'#16d5e0':'#db3e22',
    tile:age===4&&city==='beijing'?'#db8b25':glaze[city]};
}

function lantern(m,x,y,z,h=2.5){
  const r=h*.48;
  m.column(x,y,z-h*.85,r*.42,r*.42,h*1.66,'#552931',5);
  m.column(x,y,z-h*.52,r*.62,r,h*.57,'#ff7935',6,'glow');
  m.column(x,y,z+h*.05,r,r*.65,h*.5,'#ffb836',6,'glow');
  m.column(x,y,z-h*.25,r*1.06,r*1.06,h*.5,'#ffdc6f',6,'glow');
  m.glow(x,y-.3,z,h*2.45,'#ff7820',.81);
}

export function roof(m,x,y,z,w,d,h,color,{thatched=false,curve=1,edge='#a58b63'}={}){
  // Each eave has its own upturned corner vertices. Four hip slopes narrow
  // separately to the ridge, with a raised rim and a darker exposed fascia.
  const perSide=[8,4,8,4], corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const perimeter=[];
  for(let j=0;j<4;j++){
    const a=corners[j],b=corners[(j+1)%4];
    for(let k=0;k<perSide[j];k++){
      const t=k/perSide[j];perimeter.push([a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t]);
    }
  }
  const ring=(t,height)=>perimeter.map(([u,v])=>[x+u*(w*(1-t)+w*(thatched?.42:.53)*t)/2,
    y+v*(d*(1-t)+1.2*t)/2,z+h*height+curve*2.2*(1-t)**2*Math.abs(u*v)**2.5]);
  const a=ring(0,0),ap=a.map(([xx,yy,zz])=>[xx,yy,zz-.85]),b=ring(.53,thatched?.52:.37),c=ring(1,1);
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    m.face([ap[i],ap[j],a[j],a[i]],thatched?'#75472d':edge,.15);
    if(!thatched&&curve>.3){
      const lower=k=>[ap[k][0],ap[k][1],ap[k][2]-.45];
      m.face([lower(i),lower(j),ap[j],ap[i]],'#522b28',.08);
    }
    m.face([a[i],a[j],b[j],b[i]],color,thatched?.15:.19,0,true,thatched?'thatch':'glaze');
    m.face([b[i],b[j],c[j],c[i]],color,thatched?.16:.21,0,true,thatched?'thatch':'glaze');
  }
  // A gold-edged hip seam and a swept tip catch the sun on each corner.
  for(const index of [0,8,12,20]){
    const corner=a[index],bend=b[index],top=c[index];
    const trim=thatched?'#975932':edge;
    const r=thatched?.22:.31;
    m.beam(corner,bend,r,trim,4);
    m.beam(bend,top,r,trim,4);
    if(!thatched&&curve>=1){
      const [xx,yy,zz]=corner;
      m.column(xx,yy,zz-.35,.42,.05,1.38,edge,5);
    }
  }
  m.face([c[0],c[8],c[12],c[20]],color,.12);
  const l=w*(thatched?.42:.53)/2;
  m.beam([x-l,y,z+h+.1],[x+l,y,z+h+.1],thatched?.42:.7,thatched?color:edge,4);
  if(!thatched&&curve>.8){
    m.beam([x-l,y,z+h+.1],[x-l-1.1,y,z+h+1.3],.52,edge,4);
    m.beam([x+l,y,z+h+.1],[x+l+1.1,y,z+h+1.3],.52,edge,4);
  }
}

function stiltHall(m,x,y,z,w,d,h,p,{stilt=1,round=false,thatched=false,tile=p.tile,tier=false,curve=1,doors=true}={}){
  if(stilt>0){
    for(const dx of [-1,1])for(const dy of [-1,1])m.column(x+dx*(w/2-1),y+dy*(d/2-1),z,1.1,1,stilt+1,p.wood,4);
    m.block(x,y,z+stilt-.2,w+1,d+1,1,p.wood);
  }
  const bottom=z+stilt+.5;
  if(round){
    m.column(x,y,bottom,Math.min(w,d)*.55,Math.min(w,d)*.53,h,'#c4ad84',10);
    const r=Math.min(w,d)*.73;
    m.column(x,y,bottom+h-.7,r*.95,r,.75,'#7a452d',10);
    m.column(x,y,bottom+h-.05,r,.6,h*.91,thatched?'#c38232':tile,10,'thatch');
    for(const v of [.26,.66]){
      const rad=(1-v)*(r-.6)+.85;
      m.column(x,y,bottom+h+v*h*.91,rad,rad-.16,.28,'#946030',10);
    }
    m.front(x,y-Math.min(w,d)*.525,bottom,3.4,h*.81,'#422c27');
    m.column(x,y,bottom+h*1.86,.55,.15,1.4,p.wood,6);return;
  }
  m.block(x,y,bottom,w,d,h,thatched?'#c18851':p.wood,0,'plank');
  const front=y-d/2-.1,night=p.age===3;
  if(doors){
    const cols=w>=17?5:3,spacing=w/cols;
    for(let i=0;i<cols;i++){
      const xx=x-w/2+(i+.5)*spacing;
      const open=thatched&&i===(cols>>1);
      m.front(xx,front,bottom+.1,spacing-.63,h*.80,'#3b2630');
      if(!open){
        const warm=night?'#ffb03a':p.age===2?'#f6a933':'#eebb62';
        m.front(xx,front-.08,bottom+h*.18,spacing*.66,h*.49,warm,night?'glow':null);
        m.front(xx,front-.17,bottom+h*.16,.25,h*.56,'#49252a');
        if(night&&i%2===0)m.glow(xx,front-.52,bottom+h*.44,3.92,'#ff931d',.62);
        if(m.showRear){
          const rear=y+d/2+.1;
          m.front(xx,rear,bottom+h*.15,-spacing*.81,h*.63,'#312532');
          m.front(xx,rear+.12,bottom+h*.26,-spacing*.59,h*.41,warm,night?'glow':null);
          if(night&&i%2===1)m.glow(xx,rear+.37,bottom+h*.46,4.2,'#ff9226',.48);
        }
      }
    }
    for(const side of [-1,1]){
      m.column(x+side*(w*.5-.21),front,bottom,.57,.49,h,p.wood,5);
      m.column(x+side*(w*.5-.21),front,bottom+h*.71,.65,1.16,h*.23,p.trim,5);
    }
    m.side(x+w/2+.1,y,bottom+.25,d*.68,h*.70,'#2a2831');
    for(const t of [-.2,0,.2])m.side(x+w/2+.19,y+t*d,bottom+h*.24,d*.15,h*.42,night?'#ffb74c':'#c47838',night?'glow':null);
    if(m.showLeft){
      m.side(x-w/2-.1,y,bottom+.25,-d*.68,h*.70,'#2a2831');
      for(const t of [-.2,0,.2])m.side(x-w/2-.19,y+t*d,bottom+h*.24,-d*.15,h*.42,night?'#ffb74c':'#c47838',night?'glow':null);
    }
    m.block(x,y,bottom+h*.82,w+1.1,d+.92,.64,p.trim);
    m.block(x,y,bottom-.21,w+.84,d+.7,.61,thatched?'#8e4b2b':'#742828');
    if(!thatched&&w>11&&h>3.35){
      for(const sign of [-1,1]){
        const xx=x+sign*(w*.5+.68);
        if(night)lantern(m,xx,front-.62,bottom+h*.57,Math.min(2.6,h*.51));
        else m.column(xx,front-.5,bottom+.55,.32,.46,h*.77,'#eaa134',5);
      }
    }
  }
  roof(m,x,y,bottom+h,w+4.7,d+4.7,h*.63+1.5,thatched?'#be7334':tile,{thatched,edge:p.trim,curve:thatched?.29:curve});
  if(tier)stiltHall(m,x,y,bottom+h*1.49,w*.59,d*.57,h*.63,p,{stilt:0,tile,tier:false,curve:1.2});
}

export function pennant(m,x,y,z,height,p,shape=0){
  m.column(x,y,z,.5,.32,height,'#8d754f',5);
  const h=z+height;
  const points=shape?[[x,y,h-.25],[x+7,y+.5,h-1.15],[x+4.1,y+.65,h-3],[x+6,y+.9,h-4.4],[x,y,h-3.25]]:
    [[x,y,h],[x+6.5,y+.5,h-2.2],[x,y,h-4]];
  m.face(points,p.accent,.35,.1,true);
  m.column(x,y,h-.27,.73,.13,1.6,p.trim,5);
  m.beam([x,y-.1,h-.1],[x+3,y+.1,h-.77],.25,p.trim,4);
}

function picketLine(m,a,b,height,p,step=4){
  const count=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
  for(let i=0;i<=count;i++){
    const t=i/count,x=a[0]*(1-t)+b[0]*t,y=a[1]*(1-t)+b[1]*t,h=height+(i%3)*.56;
    m.column(x,y,0,1.57,1.38,h,i%3===1?'#743f29':p.wood,5,'plank');
    m.column(x,y,h,1.38,.12,1.8,p.trim,5);
  }
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const rail=(v,sign,z)=>[v[0]+Math.sin(angle)*1.33*sign,v[1]-Math.cos(angle)*1.33*sign,z];
  for(const z of [height*.28,height*.74])for(const sign of [-1,1]){
    m.beam(rail(a,sign,z),rail(b,sign,z),.42,p.trim,4);
  }
}

function wall(m,a,b,width,height,material,{battlements=false,earth=false}={}){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
  const n=Math.max(1,Math.ceil(len/7.6)),at=t=>[a[0]+dx*t,a[1]+dy*t];
  const rect=(pa,pb,half,h)=>[[pa[0]+nx*half,pa[1]+ny*half,h],[pa[0]-nx*half,pa[1]-ny*half,h],[pb[0]-nx*half,pb[1]-ny*half,h],[pb[0]+nx*half,pb[1]+ny*half,h]];
  // A coping and battered plinth stand proud of each curtain wall.
  const half=width/2,lip=half-(earth?.52:.01);
  const trim=m.era===2?'#d9edec':m.era===3?'#74889e':m.era===5?'#859ca0':'#cba578';
  m.rings(rect(a,b,half+.46,0),rect(a,b,half+.25,1.41),m.era===5?'#496174':'#655348',.14);
  m.rings(rect(a,b,lip,height-.27),rect(a,b,lip+.12,height+.31),trim,.13);
  for(let i=0;i<n;i++){
    const p0=at(i/n),p1=at((i+1)/n);
    m.rings(rect(p0,p1,width/2,0),rect(p0,p1,width/2-(earth?.9:.2),height),material,.13,(face,vertices)=>{
      const point=(u,v)=>m.camera.project(vertices[0].map((p,k)=>(p*(1-u)+vertices[1][k]*u)*(1-v)+(vertices[3][k]*(1-u)+vertices[2][k]*u)*v));
      const lines=[];
      for(const v of (earth?[.30,.75]:battlements?[.19,.43,.67,.88]:[.34,.70])){
        lines.push([point(.02,v),point(.98,v)]);
        if(battlements&&!earth){const u=(i+lines.length)%2?.32:.69;lines.push([point(u,v),point(u,v-.16)]);}
      }
      face.lines=lines;face.lineColor=shade(material,earth?.66:.62);face.lineWidth=earth?.31:.28;
    },earth?'earth':'stone');
    if(battlements){
      const q=at((i+.50)/n);
      const along=Math.abs(dx)>Math.abs(dy),mw=along?3.5:1.42,md=along?1.42:3.5;
      for(const sign of [-1,1]){
        const x=q[0]+sign*nx*(half-1),y=q[1]+sign*ny*(half-1);
        m.block(x,y,height,mw,md,2.2,material);
        m.block(x,y,height+2.16,mw+.27,md+.27,.45,trim,.08);
      }
    }
  }
}

function port(m,x,y,w,d,h,p,color,{arch=true}={}){
  const half=w/2,opening=w*(arch?.28:.25),spring=h*.39,cy=y+d/2;
  for(const side of [-1,1]){
    const ww=half-opening;
    m.block(x+side*(opening+ww/2),cy,0,ww,d,h,color,0,'stone');
    if(arch)for(const zz of [h*.25,h*.58])m.front(x+side*(opening+ww/2),y-.05,zz,ww*.66,.42,p.trim);
  }
  if(arch){
    const steps=9;
    for(let i=0;i<steps;i++){
      const a=Math.PI-Math.PI*i/steps,b=Math.PI-Math.PI*(i+1)/steps;
      const u=x+opening*Math.cos(a),v=x+opening*Math.cos(b);
      const za=spring+opening*Math.sin(a),zb=spring+opening*Math.sin(b);
      m.face([[u,y,za],[v,y,zb],[v,y,h],[u,y,h]],color,.21,.13,false,'stone');
      if(m.showRear)m.face([[v,y+d,zb],[u,y+d,za],[u,y+d,h],[v,y+d,h]],color,.21,.13,false,'stone');
      const r=opening+(i===4?1.82:1.16);
      const edge=(t,r)=>[x+r*Math.cos(t),y-.34,spring+r*Math.sin(t)];
      m.face([edge(a,opening),edge(b,opening),edge(b,r),edge(a,r)],
        i===4?p.trim:i%2?'#dabe93':'#bca881',.12,.16,true);
      m.face([[u,y,za],[u,y+d,za],[v,y+d,zb],[v,y,zb]],p.wood,.15,0,true);
    }
    m.block(x,cy,h-.3,w,d,1.05,color);
  }else m.block(x,cy,h*.73,w,d,h*.27,p.wood);
  const modern=m.era===5;
  for(const sign of [-1,1]){
    const xx=x+sign*(opening+.59);
    m.block(xx,y-.06,0,1.24,1.11,arch?spring:h*.75,arch?'#ceb799':p.wood);
    m.block(xx,y-.06,.02,1.7,1.56,1.19,'#655149');
    const post=x+sign*(half-.98);
    if(m.era===3||m.era===4){
      m.beam([post,y-.51,h*.7],[post,y-2,h*.69],.35,p.wood);
      lantern(m,post,y-1.64,h*.54,2.6);
    }else if(modern){
      m.front(post,y-.29,h*.16,.73,h*.57,'#66e1ea','glow');
    }else{
      m.front(post,y-.16,h*.21,1.24,h*.41,p.accent);
      m.front(post,y-.29,h*.29,1.3,.52,p.trim);
    }
  }
  if(!arch){
    m.front(x,y-.13,h*.76,w*.99,1.21,modern?'#193a55':'#6a2421');
    m.front(x,y-.21,h*.83,w*.82,.42,modern?'#85edff':p.trim,'glow');
  }else{
    m.block(x,cy,h+.30,w+.92,d+.83,.62,'#c9aa7e');
    m.front(x,y-.47,h-1.73,5,1.54,'#56252a');
    m.front(x,y-.64,h-1.28,3.35,.55,p.trim,'glow');
  }
  const back=y+d*.83;
  m.front(x,back,0,opening*1.96,arch?spring+opening:h*.72,'#231e27');
  m.front(x,back-.05,0,.42,arch?spring+opening:h*.72,'#927a52');
  if(m.showRear){
    m.front(x,back,0,-opening*1.96,arch?spring+opening:h*.72,'#251d26');
    m.front(x,back+.06,0,-.42,arch?spring+opening:h*.72,'#927a52');
  }
}

function watch(m,x,y,w,d,h,p,{roofed=false,battlements=false,earth=false,material=p.stone}={}){
  m.block(x,y,0,w,d,h,material,earth?1.4:.46,earth?'earth':'stone');
  m.front(x,y-d/2+.1,h*.5,w*.29,2,'#65665b');
  if(battlements){
    for(const dx of [-1,1])for(const dy of [-1,1])m.block(x+dx*(w/2-1.4),y+dy*(d/2-1.4),h,2,2,2.2,material);
  }
  if(roofed)stiltHall(m,x,y,h,w*.76,d*.75,4.3,p,{stilt:0});
}

function riverStrip(m,x1,x2,y1,y2){
  const profile=[[x1,y1-1],[x1+7,y1-2],[x2-9,y1+1],[x2,y1-.8],[x2,y2],[x2-10,y2+.8],[x1+6,y2-.5],[x1,y2]];
  m.face(profile.map(([x,y])=>[x,y,-.9]),'#84b3ae',0,-18);
  for(let i=0;i<5;i++){
    const x=x1+5+i*(x2-x1-12)/5,y=y1+1+i%2*1.1;
    m.beam([x,y,-.5],[x+2+i%2,y,-.5],.21,'#cae0cc',4);
  }
  for(const x of [-3.8,3.8])m.beam([x,y1-1,-.35],[x,y2+1,0],.43,'#977f57',4);
  m.block(0,(y1+y2)/2,-.7,8.6,y2-y1+1,.9,'#bd9c70');
}
function cypressTree(m,x,y,height){
  const frost=m.era===2;
  m.column(x,y,0,.68,.48,height*.37,'#715033',5);
  for(const i of [0,1,2]){
    const base=height*(.17+.21*i),radius=height*(.243-.046*i);
    m.column(x,y,base,radius,.12,height*.44,['#20544a','#29745c','#5a974f'][i],7);
    if(frost)m.column(x,y,base+height*.105,radius*.82,.1,height*.36,'#bde0e3',7);
  }
}
function gateGarden(m,id,p,age){
  const [l,r,d]=p.bounds;
  if(id==='jinzhou'){
    for(const [dx,dy,h] of [[0,-1,5.5],[2.4,2.9,7.3],[-1.5,5.6,6]])m.column(l+dx,dy+7,-.4,3.9,2.2,h,'#919587',5);
  }else if(id==='chengdu'){
    for(const [dx,dy,height] of [[0,0,9.4],[1.3,3.4,13],[3.5,.8,12.2]]){
      const x=l+dx,y=dy+4;
      m.beam([x,y,0],[x-.5,y+.3,height],.4,'#74865f',5);
      for(const t of [.6,.84])m.face([[x,y,height*t],[x-2.2,y+.5,height*t+2.4],[x-4.5,y+.4,height*t+2.2],[x-2,y+.2,height*t+.5]],'#78966a',.16,.1,true);
    }
  }else if(id==='hangzhou'){
    const x=l+1,y=-3;
    m.column(x,y,-.7,2.4,2,1.2,'#b0b49b',7);
    m.beam([x,y,0],[x+1,y-.5,7.8],.55,'#83775e');
    for(const [dx,dy] of [[3.4,1],[1.5,-1.5],[-2,1.4],[-3.5,.3]])m.beam([x+.7,y-.3,7.4],[x+dx,y+dy,4.8],.8,'#88a17f');
  }else if(id==='beijing'&&age>0){
    for(const x of [-18,18])cypressTree(m,x,-2.8,8.5);
  }else if(id==='nanjing'){
    cypressTree(m,l+.5,d+2,14);cypressTree(m,l+6,d+2.4,10);
  }
}
function terrain(m,id,p,age){
  const [l,r,d]=p.bounds;
  const edge=id==='jinzhou'?'#9b9c84':id==='nanjing'?'#8c8983':p.earth;
  const base=[[l-3,0],[l+2,-4],[r-1,-4],[r+3,1],[r+3,d-3],[r-1,d+4],[l+3,d+4],[l-3,d-2]];
  m.rings(base.map(([x,y])=>[x,y,-2.2]),base.map(([x,y])=>[x*.986,y,-.25]),edge,.23);
  m.face(base.map(([x,y])=>[x*.965,y*.98,.02]),id==='chengdu'?'#a1ad82':id==='jinzhou'?'#b3ae90':p.earth,.13);
  if(id==='hangzhou')riverStrip(m,l-3,r+4,-9,-3);
  else if(id==='chengdu')riverStrip(m,l-3,r*.50,-6,-2);
  else if(id==='xian')m.block(0,-3.9,-1.3,r-l-7,4,1.05,'#bfab82',.32);
  else if(id==='jinzhou'||id==='nanjing'){
    for(const [x,y,radius,h] of [[l-1,5,3.8,2.8],[r+2,7,3,2],[r+2,d-3,4.5,3.8],[l,d+1,4.2,2]]){
      m.column(x,y,-1.2,radius,radius*.69,h,edge,6);
    }
  }else if(id==='beijing'&&age>=2)m.block(0,-3,-.6,17,5,.8,'#d0bc96');
  gateGarden(m,id,p,age);
  if(age<6){
    const x=id==='nanjing'?r-3:l+5;
    cypressTree(m,x,-2.45,age>2?8:6.8);
    cypressTree(m,x+2.92,-2.85,4.75);
    if(age===0)cypressTree(m,r+1,d-8,12.8);
  }
}

function tribal(m,id,p){
  const [l,r,d]=p.bounds;
  const outlines={
    jinzhou:[[l+3,0],[-17,0],[-15,-2],[-8,-2]],
    xian:[[l+1,0],[-22,1],[-8,1]],
    chengdu:[[l+4,4],[-17,1],[-7,1]],
    hangzhou:[[l+1,1],[-13,1],[-7,1]],
    nanjing:[[l+2,1],[-20,-1],[-7,-1]],
    beijing:[[l+5,4],[-23,1],[-8,1]]
  }[id];
  for(let i=1;i<outlines.length;i++)picketLine(m,outlines[i-1],outlines[i],7,p);
  picketLine(m,[7,0],[r-1,2],7.2,p);
  picketLine(m,[r-1,2],[r-1,d-2],6.7,p);
  picketLine(m,[l+2,2],[l+2,d-1],6,p);
  picketLine(m,[l+2,d-1],[r-1,d-2],5,p);
  const frame=(x,y,w,h)=>{
    for(const side of [-1,1]){
      const xx=x+side*w/2;
      m.column(xx,y,0,1.42,1.12,h+2,p.wood,6,'plank');
      m.column(xx,y,h+2,1.13,.15,2.2,p.trim,6);
      for(const t of [.16,.72])m.column(xx,y,h*t,1.64,1.62,1.12,p.trim,6);
      m.front(xx,y-1.55,h*.28,2.2,h*.36,p.accent);
      m.front(xx,y-1.64,h*.43,1.3,.67,p.trim);
      m.beam([xx,y-1,h*.68],[xx,y-3,h*.81],.48,'#572b20');
      m.column(xx,y-3,h*.81,.61,1.29,1.04,'#492439',6);
      m.column(xx,y-3,h*.81+1,.94,.14,2.9,'#ff9333',6,'glow');
      m.glow(xx,y-3.46,h*.81+1.8,4.4,'#ff8d25',.71);
    }
    m.beam([x-w/2-1,y,h],[x+w/2+1,y,h+.5],1.2,p.wood,6);
    roof(m,x,y,h+1.25,w+3.4,4.8,1.52,'#cb8233',{thatched:true,curve:.13});
  };
  frame(0,1,13,id==='xian'?12:10);
  if(id==='jinzhou'){
    stiltHall(m,5,21,0,16,14,6.2,p,{round:true,thatched:true});
    stiltHall(m,-15,12,0,11,9,4.6,p,{thatched:true});
    stiltHall(m,17,10,0,7.5,7,3.6,p,{stilt:10,thatched:true});
    pennant(m,17,10,15,7,p);
  }else if(id==='xian'){
    m.block(-7,18,0,32,14,2.7,p.earth,1);
    stiltHall(m,-7,18,2.7,19,12,6.3,p,{thatched:true});
    stiltHall(m,17,19,0,9,9,5,p,{round:true,thatched:true});
    stiltHall(m,-26,10,0,8,8,4,p,{round:true,thatched:true});
  }else if(id==='chengdu'){
    for(const [x,y,w,h] of [[-12,26,14,7],[12,22,14,6.2],[-14,9,8,4.5]])stiltHall(m,x,y,0,w,9,h,p,{stilt:4.3,thatched:true});
  }else if(id==='hangzhou'){
    stiltHall(m,-10,18,0,20,10,5.2,p,{stilt:5,thatched:true});
    stiltHall(m,16,18,0,10,10,4.3,p,{stilt:4.3,round:true,thatched:true});
    m.block(18,2,.3,12,4,.9,p.wood);
    for(const x of [14.2,21])m.column(x,2,1,.5,.4,4,p.wood,5);
  }else if(id==='nanjing'){
    m.column(10,21,0,11,8,4.3,p.earth,7);
    stiltHall(m,10,21,4.3,12,12,7,p,{round:true,thatched:true});
    stiltHall(m,-16,22,0,11,10,5,p,{round:true,thatched:true});
    stiltHall(m,-23,8,0,7,6,2.5,p,{stilt:6,thatched:true});
  }else{
    stiltHall(m,0,26,0,16,14,7,p,{round:true,thatched:true});
    for(const x of [-18,17])stiltHall(m,x,13,0,10,8,4.6,p,{thatched:true});
    for(const x of [-6,6])m.column(x,4,0,1,.7,12,p.trim,5);
  }
}

function enclosure(m,p,height,color,{battlements=false,earth=false,depth=p.bounds[2],front=2,wing=8,thick=4}={}){
  const [l,r]=p.bounds,options={battlements,earth};
  wall(m,[l,depth],[r,depth],thick,height*.72,color,options);
  wall(m,[l,front],[l,depth],thick,height*.86,color,options);
  wall(m,[r,front],[r,depth],thick,height*.84,color,options);
  wall(m,[l,front],[-wing+.25,front],thick,height,color,options);
  wall(m,[wing-.25,front],[r,front],thick,height,color,options);
}
function ancient(m,id,p,age){
  const [l,r,d]=p.bounds,early=age===1,stockColor=early?p.earth:id==='xian'?p.earth:p.stone;
  const h=(early?8.4:12.2)+(id==='xian'||id==='nanjing'?2:id==='hangzhou'?-2:0);
  enclosure(m,p,h,stockColor,{battlements:!early,earth:early||id==='xian',thick:id==='xian'?6:4});
  port(m,0,-.25,15,6,h+1.5,p,stockColor,{arch:false});
  if(id==='jinzhou'){
    const hill=early?3:6;
    m.column(14,20,0,10,8.3,hill,p.earth,7);
    watch(m,16,23,10,9,h+8,p,{roofed:!early,material:stockColor,battlements:!early,earth:early});
    pennant(m,16,23,h+7,early?8:13,p,1);
    stiltHall(m,-16,18,0,14,10,6,p,{thatched:early,stilt:2});
    stiltHall(m,0,3,h+1.8,12,6,4,p,{stilt:0,thatched:early});
  }else if(id==='xian'){
    for(const x of [-10.3,10.3]){
      watch(m,x,3,7.2,8,h+(early?4:6),p,{material:stockColor,earth:true});
      stiltHall(m,x,3,h+(early?4:6),5,5,3,p,{stilt:0,thatched:early});
    }
    m.block(-4,18,0,34,15,6.4,p.earth,1.2);
    stiltHall(m,-4,18,6.4,25,12,early?5.2:7,p,{stilt:0,thatched:early});
  }else if(id==='chengdu'){
    for(const [x,y] of [[-13,23],[12,19]])stiltHall(m,x,y,0,early?14:17,9,5.7,p,{stilt:early?7:9,thatched:early,curve:.9});
    stiltHall(m,0,3,h+2,12,6,3.3,p,{stilt:0,thatched:early});
    for(const x of [l+1,r-2])pennant(m,x,4,h-1,7,p);
  }else if(id==='hangzhou'){
    stiltHall(m,-9,19,0,22,10,6,p,{stilt:early?5:7,thatched:early});
    stiltHall(m,17,13,0,9,8,4.5,p,{stilt:early?7:10,thatched:early});
    stiltHall(m,0,3,h+1.7,12,5.6,3.4,p,{stilt:0,thatched:early});
  }else if(id==='nanjing'){
    watch(m,l+1,7,11,11,h+5,p,{material:stockColor,earth:true,battlements:!early});
    watch(m,r-3,16,11,11,h+8,p,{material:stockColor,roofed:!early,earth:early});
    m.block(1,21,0,24,13,4,p.earth,.9);
    stiltHall(m,1,21,4,17,10,6.6,p,{thatched:early});
    pennant(m,l+1,7,h+5,8,p,1);
  }else{
    for(const x of [-19,19]){watch(m,x,4,7,7,h+2,p,{material:stockColor,earth:early,roofed:!early});}
    m.block(0,21,0,27,16,4.7,p.earth,.8);
    stiltHall(m,0,21,4.8,22,12,6.8,p,{stilt:0,thatched:early,curve:.65});
    for(const x of [-8,8])pennant(m,x,2,h+1,7.5,p,1);
  }
}

function tiledFort(m,id,proto,age){
  const late=age===4, [l,r,d]=proto.bounds;
  const p=proto;
  const height=({jinzhou:12,xian:15,chengdu:10,hangzhou:9,nanjing:17,beijing:13}[id])+(late?2.2:0);
  const mat=late?p.stone:id==='xian'||id==='beijing'?p.earth:p.stone;
  enclosure(m,p,height,mat,{battlements:true,wing:9,thick:id==='nanjing'||id==='xian'?5.6:4.2});
  port(m,0,-.5,18,8,height+1.8,p,mat);
  const gateHall=(w,gh,tier=false)=>stiltHall(m,0,3.5,height+2,w,7,gh,p,{stilt:0,tier,curve:late?1.42:1});
  if(id==='jinzhou'){
    gateHall(17,4.8);
    watch(m,r-5,19,12,12,height+10,p,{battlements:true,material:mat});
    if(late)stiltHall(m,r-5,19,height+10,8,7,4,p,{stilt:0});
    pennant(m,r-6,20,height+10+(late?7:0),7,p,1);
    stiltHall(m,-13,21,0,18,9,7,p,{stilt:3.2});
  }else if(id==='xian'){
    gateHall(23,6.5,late);
    for(const x of [l+5,r-4])watch(m,x,4,11,9,height+1,p,{battlements:true,roofed:late,material:mat});
    m.block(-3,17,0,32,15,6,p.earth,.7);
    stiltHall(m,-3,17,6,25,10,6.8,p,{stilt:0,curve:late?1.1:.68});
  }else if(id==='chengdu'){
    gateHall(15,4.5);
    stiltHall(m,-13,22,0,17,10,6.4,p,{stilt:6,tier:late});
    stiltHall(m,11,21,0,18,10,6.2,p,{stilt:8.4,tier:!late});
    watch(m,r-2,4,7,7,height+1,p,{roofed:true,material:mat});
  }else if(id==='hangzhou'){
    gateHall(17,4.0);
    const white={...p,wood:'#c4bdad',trim:'#a5947c'};
    stiltHall(m,-13,19,0,21,10,6.7,white,{stilt:5.5});
    m.column(17,21,0,7,6.3,7,p.stone,8);
    stiltHall(m,17,21,7,10,8,5.2,p,{stilt:0,tier:true});
    if(late)stiltHall(m,17,21,23,5.2,4.4,2.9,p,{stilt:0,curve:1.5});
  }else if(id==='nanjing'){
    // Two offset gatehouses and a terraced bastion suggest a barbican.
    gateHall(16,5.5,late);
    wall(m,[l+1,15],[r-3,15],5,height*.9,mat,{battlements:true});
    watch(m,l+4,9,12,14,height+4,p,{battlements:true,material:mat});
    watch(m,r-3,17,10,11,height+7,p,{roofed:!late,battlements:true,material:mat});
    stiltHall(m,7,18,height*.92,15,7,4.7,p,{stilt:0,curve:1.15});
    pennant(m,r-2,17,height+7+(late?0:6),7,p,1);
  }else{
    gateHall(21,5.5,late);
    m.block(0,23,0,28,16,7,p.stone,.5);
    stiltHall(m,0,23,7,24,12,7.7,p,{stilt:0,tier:true,curve:late?1.55:1});
    for(const x of [-23,23])watch(m,x,4,9,8,height+1,p,{roofed:true,material:mat});
  }
}

function serviceBlock(m,x,y,z,w,d,h,concrete,glazing,roof='#617b8c'){
  m.block(x,y,z,w,d,h,concrete,.25);
  const front=y-d*.5-.12,side=x+w*.5+.1;
  const windowRow=z+h*.41,windowHeight=Math.max(1.32,h*.30);
  const n=Math.max(2,Math.floor(w/4.7));
  m.front(x,front,windowRow-.18,w-1.04,windowHeight+.41,'#182e43');
  for(let i=0;i<n;i++){
    const xx=x+(i+.5-n/2)*(w-2)/n;
    m.front(xx,front-.12,windowRow,(w-2)/n-.51,windowHeight,glazing,'glass');
  }
  m.side(side,y,windowRow,d*.72,windowHeight,glazing,'glass');
  if(m.showLeft)m.side(x-w*.5-.1,y,windowRow,-d*.72,windowHeight,glazing,'glass');
  if(m.showRear)m.front(x,y+d*.5+.12,windowRow,-w*.8,windowHeight,glazing,'glass');
  m.block(x,y,z+h-.61,w+.45,d+.45,.62,'#234055');
  m.block(x,y,z+h,w+.7,d+.7,.9,roof);
  m.front(x,front-.31,z+h-.55,w*.82,.42,'#ff9b21','glow');
  m.block(x,y,z+h+.84,w-1.1,d-1.1,.24,'#365067');
  if(w>14){
    for(let i=0;i<4;i++)m.block(x-w*.32,y+(i-1.5)*1.05,z+h+1.09,w*.21,.67,.34,'#b5cbd2');
  }
}
function mast(m,x,y,z,h,p){
  for(const [dx,dy] of [[-2.8,-1.9],[2.8,-1.9],[0,2.9]])m.beam([x+dx,y+dy,z],[x,y,z+h],.43,p.tile,5);
  for(const t of [.35,.66]){
    const z0=z+h*t,f=1-t;
    m.beam([x-2.8*f,y-1.9*f,z0],[x+2.8*f,y-1.9*f,z0],.32,p.tile,4);
  }
  m.column(x,y,z+h,.35,.18,3.3,'#ff9e31',5);
  m.column(x,y,z+h+3,.62,.36,1.1,'#ff4927',6,'glow');
  m.glow(x,y,z+h+3.42,3.3,'#ff561e',.63);
}
function modern(m,id,p){
  const [l,r,d]=p.bounds,slab=id==='xian'?'#c2b397':id==='nanjing'?'#a5a8a6':id==='hangzhou'?'#b1bcb5':'#aeb4a9';
  const glass=id==='hangzhou'?'#22829e':id==='beijing'?'#217480':'#276088';
  const h=({jinzhou:8,xian:11,chengdu:7.5,hangzhou:7.4,nanjing:12,beijing:9}[id]);
  enclosure(m,p,h,slab,{wing:8.2,thick:3.6});
  port(m,0,-.25,16.4,6,h+1.25,p,slab,{arch:false});
  for(const sign of [-1,1]){
    m.front(sign*11,-.04,h*.47,3.2,1.3,glass,'glass');
    for(const i of [0,1]){
      const xx=sign*(14+i*6.1);
      m.block(xx,1.8,.6,2,4.65,h-.44,'#536577',.12);
      m.front(xx,-.59,h*.64,1.9,1.38,'#fc9a33');
    }
  }
  facetedDeck(m,0,2,h+1.25,17.9,6.8,1.08,'#41627a',-.23,.8);
  m.block(0,2,h+2.33,11.6,4.2,.47,'#eda441');
  if(id==='jinzhou'){
    serviceBlock(m,-12,18,0,25,12,10,slab,glass);
    m.column(14,22,0,6.7,5.8,19,slab,10);
    m.column(14,22,15.7,6.3,6.55,1.35,'#e96322',10);
    m.column(14,22,17.05,6.55,7.1,2,'#496071',10);
    m.column(14,22,19,6.4,6.3,4.6,glass,10,'glass');
    for(let i=0;i<10;i++){
      const a=FULL*(i+.5)/10;
      m.column(14+6.2*Math.cos(a),22+6.2*Math.sin(a),19,.29,.28,4.65,'#d8c4a5',5);
    }
    m.column(14,22,23.6,7.3,6.6,1.5,'#4c6474',10);
    m.column(14,22,25,1,.3,6.4,'#c7ba8f',6);
    meshDish(m,-15,18,13.92,4.2,p);
  }else if(id==='xian'){
    m.block(-3,18,0,39,19,8,p.earth,1);
    serviceBlock(m,-3,18,8,30,14,8.8,slab,glass);
    serviceBlock(m,-4,20,17.6,17,9,4.4,slab,glass);
    for(const x of [l+6,r-5])serviceBlock(m,x,4,0,10,9,13,slab,glass);
    mast(m,4,20,22.7,8,p);
  }else if(id==='chengdu'){
    for(const [x,y,w] of [[-12,19,16],[10,24,15]]) {
      serviceBlock(m,x,y,0,w,13,12,slab,glass,'#889e83');
      for(const yy of [-3,2])roof(m,x,y+yy,12.7,w+1,5.3,1.7,'#246286',{curve:0,edge:'#a4bbc8'});
    }
    for(const x of [-18,-13])m.column(x,6,0,2.5,2.45,6.4,'#a1b4a7',8);
    mast(m,13,24,14,8,p);
  }else if(id==='hangzhou'){
    for(const x of [-17,16]){
      serviceBlock(m,x,13,0,8,9,15.4,slab,glass);
      serviceBlock(m,x,13,16.2,9.1,10.2,3.2,'#a3b2aa',glass);
    }
    m.block(0,13,13,25,4,2.4,'#2a6480',0,'glass');
    m.front(0,10.9,14,26,.53,'#f28c38');
    serviceBlock(m,0,23,0,20,10,9.7,slab,glass);
    m.column(15.5,13,20,.5,.28,5,'#b7b39c',5);
  }else if(id==='nanjing'){
    for(const [x,y,w,hh] of [[l+5,8,15,15],[r-4,15,13,20],[-2,24,22,12]]){
      m.block(x,y,0,w+3,13,hh-3,slab,1.8);
      serviceBlock(m,x,y,hh-3,w,10,3.7,'#a3aaa6',glass);
    }
    serviceBlock(m,-6,13,0,16,8,6.2,slab,glass);
    mast(m,r-3,15,21.7,8,p);
  }else{
    serviceBlock(m,0,24,0,25,13,12.5,slab,glass);
    serviceBlock(m,0,24,13.3,15,9,5.5,slab,glass);
    for(const x of [-22,22]){
      serviceBlock(m,x,9,0,10,14,10.4,slab,glass);
      mast(m,x,12,11.1,9,p);
    }
    meshDish(m,-22,6,13.87,4.9,p);mast(m,3,24,19.5,9,p);
  }
}

// These six game-world designs carry the older city plans into the future.
// Dark glazing set between light structural shells keeps the shapes readable
// at the same scale as a troop or tower.
const futureFinish={
  jinzhou:{shell:'#91c6de',alloy:'#356280',glass:'#102e55',light:'#2cfbf8',accent:'#ffaa51'},
  xian:{shell:'#efb878',alloy:'#855875',glass:'#402c61',light:'#ffc029',accent:'#eb4757'},
  chengdu:{shell:'#8cd7c0',alloy:'#207673',glass:'#123c51',light:'#76ff7b',accent:'#faa43f'},
  hangzhou:{shell:'#e4badc',alloy:'#6568ac',glass:'#2a2d67',light:'#4ffcff',accent:'#fa4e9b'},
  nanjing:{shell:'#adbeda',alloy:'#735176',glass:'#362e54',light:'#ff854d',accent:'#f04428'},
  beijing:{shell:'#ffc25c',alloy:'#ab425a',glass:'#481b59',light:'#ffdc4b',accent:'#de2526'}
};

function facetedDeck(m,x,y,z,w,d,h,material,flare=0,cut=2){
  const ring=(a,b,zz)=>{
    const k=Math.min(cut,a*.45,b*.45);
    return [[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]]
      .map(([xx,yy])=>[x+xx,y+yy,zz]);
  };
  m.rings(ring(w/2,d/2,z),ring(w/2+flare,d/2+flare,z+h),material,.29);
}

function crystalSpire(m,x,y,z,r,height,f){
  m.column(x,y,z,r*.8,r,1.5,f.alloy,6);
  m.column(x,y,z+1.5,r,r*.74,height*.48,f.light,6);
  m.column(x,y,z+1.5+height*.48,r*.74,.12,height*.52,f.shell,6);
  m.glow(x,y-r*.73,z+1.5+height*.38,7.4,f.light,.8);
}

function futureCurtain(m,a,b,height,f){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  const parts=Math.ceil(length/11),ux=dx/length,uy=dy/length;
  wall(m,a,b,4.3,height*.67,f.glass);
  for(let i=0;i<parts;i++){
    const along=(i+.5)*length/parts,x=a[0]+along*ux,y=a[1]+along*uy;
    const sx=Math.abs(ux),sy=Math.abs(uy),lengthPanel=length/parts-.44;
    const width=sx*lengthPanel+sy*4.8,depth=sy*lengthPanel+sx*4.8;
    facetedDeck(m,x,y,height*.45,width,depth,height*.53,f.alloy,-.15,.9);
    facetedDeck(m,x,y,height*.98,width+.6,depth+.6,1.1,f.shell,.1,.8);
    if(sx>.8){
      const span=Math.min(6,width*.6);
      m.front(x,y-depth/2-.12,height*.63,span,.76,f.light);
      if(m.showRear)m.front(x,y+depth/2+.12,height*.63,-span,.76,f.light);
    }else{
      const span=Math.min(6,depth*.6);
      m.side(x+width/2+.12,y,height*.63,span,.76,f.light);
      if(m.showLeft)m.side(x-width/2-.12,y,height*.63,-span,.76,f.light);
    }
  }
}

function moonGate(m,p,f,id){
  const [l,r,d]=p.bounds,h=id==='nanjing'?10:id==='xian'?9.5:7.2;
  futureCurtain(m,[l,d-1],[r,d-1],h*.8,f);
  futureCurtain(m,[l,2],[l,d-1],h*.86,f);
  futureCurtain(m,[r,2],[r,d-1],h*.86,f);
  futureCurtain(m,[l,2],[-8,2],h,f);
  futureCurtain(m,[8,2],[r,2],h,f);
  for(const x of [-7.9,7.9]){
    facetedDeck(m,x,2,0,4.4,7.3,h+1.7,f.shell,-.18,.9);
    m.front(x,-1.7,2.2,1.7,h-1.5,f.glass);
    m.front(x,-1.8,3,1.1,h-3.1,f.light);
    m.glow(x,-2,h*.68,5.2,f.light,.64);
  }
  facetedDeck(m,0,2.1,h+1.15,19.8,7.5,2.75,f.glass,.55,1.6);
  m.front(0,-2.22,h+2.4,13.6,.85,f.light);
  facetedDeck(m,0,2.1,h+3.8,21.4,8.7,.95,f.shell,-.4,1.8);
  m.front(0,5.5,0,11.1,h+.9,f.glass);
  m.front(0,5.42,0,.5,h+.9,f.light);
  facetedDeck(m,0,2,h+4.77,15,5.2,.59,f.alloy,-.3,.9);
  for(let i=-1;i<=1;i++)m.block(i*3,2,h+5.33,1.4,3.8,.24,f.light);
  m.glow(0,-2.4,h+2.7,7.5,f.light,.51);
}

function beaconFort(m,p,f){
  const x=10,y=22;
  facetedDeck(m,-13,17,0,23,12,8,f.alloy,-.6);
  facetedDeck(m,-13,17,8,22,11,3.3,f.glass);
  facetedDeck(m,-13,17,11.2,24,13,2.1,f.shell,-1.2);
  m.column(x,y,0,10.1,7.4,6.3,f.alloy,8);
  m.column(x,y,6.3,6.8,4.2,15.8,f.shell,8);
  for(const sign of [-1,1]){
    m.face([[x+sign*6,y-3,7],[x+sign*13,y-2,4.5],[x+sign*5.7,y+.5,23.4]],
      f.alloy,.42,0,true);
    m.beam([x+sign*11.6,y-2,5.3],[x+sign*5.8,y,21.6],.68,f.light,5);
  }
  // A broad lighthouse lantern sits inside the cantilevered signal deck.
  m.column(x,y,21.7,4.6,10.2,3.7,f.glass,10);
  m.column(x,y,25.4,10.4,10.4,1.2,f.light,10);
  m.column(x,y,26.6,10.4,7.8,1.5,f.shell,10);
  m.column(x,y,28.1,7.1,6.0,4.4,f.glass,10);
  m.column(x,y,32.5,7.9,4.7,2.45,f.shell,10);
  for(let i=0;i<8;i++){
    const a=i*FULL/8;
    m.beam([x+6.91*Math.cos(a),y+6.91*Math.sin(a),28.15],
      [x+5.93*Math.cos(a),y+5.93*Math.sin(a),32.48],.32,f.light);
  }
  m.glow(x,y-9.8,26.1,7,f.light,.69);
  crystalSpire(m,x,y,34.9,2.4,5.8,f);
}

function terraceFort(m,p,f){
  facetedDeck(m,-2,18,0,48,19,7.2,f.alloy,-1.5,3.2);
  facetedDeck(m,-2,18,7.2,41,16,3.9,f.glass,0,2.3);
  facetedDeck(m,-2,18,11.1,45,17,2.8,f.shell,-1.2,2.3);
  m.front(-2,9.8,8.2,30,1.15,f.light);
  // The twin que towers hold an aerial lintel above the terraced citadel.
  for(const sign of [-1,1]){
    const x=sign*18-2,inside=x-sign*4;
    facetedDeck(m,x,18,13.9,8.6,10.4,7.2,f.accent,-.6,1.4);
    m.beam([x,18,17],[inside,18,29.4],3.3,f.shell,4);
    m.beam([x,15.45,17.4],[inside,15.45,29],.68,f.light,5);
    facetedDeck(m,inside,18,28.9,10.4,9,2.7,f.alloy,.5,1.8);
  }
  facetedDeck(m,-2,18,31.5,40,8.2,1.9,f.accent,.5,1.4);
  roof(m,-2,18,33.75,45,10.5,2.7,f.shell,{edge:f.alloy,curve:1.33});
  facetedDeck(m,-2,18,19,33,5.4,2.4,f.glass,.5,1.2);
  m.front(-2,14.75,20,24,1,f.light);
  for(const dx of [-12,12])m.glow(dx-2,14.4,20.35,6.1,f.light,.62);
}

function bambooBlade(m,root,dx,dy,rise,width,f){
  const [x,y,z]=root,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
  const p=(t,w,h)=>[x+dx*t+w*nx,y+dy*t+w*ny,z+rise*t+h];
  const center=p(.58,0,2.6),tip=p(1,0,0);
  const left=p(.49,width,.7),right=p(.51,-width,.7);
  m.face([root,left,tip,center],f.alloy,.27,.9,true);
  m.face([root,center,tip,right],f.shell,.27,.9,true);
  m.beam(center,tip,.28,f.light,4);
}

function bambooFort(m,p,f){
  for(const [x,y,r,h,lean] of [[-14,17,4.8,24,-2.8],[6,25,6.2,36,2.6],[19,15,3.8,19,2.8]]){
    const point=t=>[x+lean*t,y,h*t];
    m.column(x,y,0,r+1.6,r+.8,3.5,f.alloy,8);
    for(let i=0;i<3;i++){
      const a=point(i/3+.045),b=point((i+1)/3),size=r*(1-i*.095);
      m.beam(a,b,size,f.glass,8);
      m.column(b[0],y,b[2]-1.3,size+1.05,size+1.2,1.3,f.shell,8);
      m.column(b[0],y,b[2],size+.7,size+.55,.95,f.light,8);
      m.beam([a[0]-size*.3,y-size*.92,a[2]+.4],[b[0]-size*.3,y-size*.92,b[2]-1.3],.45,f.alloy,4);
    }
    const top=point(1),node=[top[0],y,h+3.6];
    m.column(top[0],y,h+.85,1.6,1.15,2.75,f.alloy,6);
    m.glow(top[0],y-r*.8,h+.62,6.5,f.light,.52);
    bambooBlade(m,node,-12,-3.8,5.2,2.1,f);
    bambooBlade(m,node,6.7,8.8,8.6,2.35,f);
    bambooBlade(m,node,8.1,-5.9,2.9,2.2,f);
  }
  facetedDeck(m,-4,20,13.7,25,4.5,2,f.shell,.23,.7);
  m.front(-4,17.45,14.3,20,.71,f.light);
}

function lotusFort(m,p,f){
  const x=0,y=21,h=14.8;
  m.column(x,y,0,10.3,7.2,7.3,f.shell,10);
  m.column(x,y,7.3,7.2,9.9,5.6,f.glass,10);
  m.column(x,y,12.9,10,10.8,1.9,f.light,10);
  for(let i=0;i<7;i++){
    const theta=FULL*i/7,dir=[Math.cos(theta),Math.sin(theta)];
    const pt=(r,w,z)=>[x+dir[0]*r-dir[1]*w,y+dir[1]*r+dir[0]*w,z];
    const a=pt(5,-2,h),b=pt(5,2,h),left=pt(13.2,-4.5,h+5.6),right=pt(13.2,4.5,h+5.6);
    const tip=pt(19,0,h+15.3),ridge=pt(13.3,0,h+8.6);
    m.face([a,left,tip,ridge],i%2?f.shell:'#d6cfde',.35,0,true);
    m.face([b,ridge,tip,right],f.alloy,.35,0,true);
    m.face([a,ridge,b],f.accent,.22,0,true);
    m.beam(ridge,tip,.42,f.light,4);
    m.glow(...tip,4.2,f.light,.51);
  }
  m.column(x,y,h,4.6,3.4,13.2,f.glass,8);
  crystalSpire(m,x,y,h+12.4,3.1,7.8,f);
  for(const sign of [-1,1]){
    facetedDeck(m,sign*23,10,0,6,15,7.9,f.shell,-.25,1.2);
    facetedDeck(m,sign*23,10,7.9,6.1,15.5,1.2,f.glass,.2);
  }
}

function barbicanFort(m,p,f){
  for(const [x0,y0,w,h] of [[-24,9,13,13],[22,13,14,16],[-1,24,29,10]]){
    facetedDeck(m,x0,y0,0,w+3,12.5,h-2.2,f.alloy,-.55,2.4);
    facetedDeck(m,x0,y0,h-2.2,w+1,12,1.4,f.glass,0,2);
    facetedDeck(m,x0,y0,h-.8,w+2.3,13,1.5,f.shell,-.45,2);
    m.front(x0,y0-6.04,h-1.85,w*.63,.7,f.light);
  }
  // The separated bridge ribs leave an open triangular sky window.
  const y=20;
  for(const sign of [-1,1]){
    const a=[sign*21,y,7],b=[sign*14,y,23],tip=[sign*2.2,y,35.6];
    m.beam(a,b,3.9,f.glass,4);
    m.beam(b,tip,3.4,f.shell,4);
    m.beam([a[0],y-2.4,a[2]],[b[0],y-2.4,b[2]],.82,f.light,5);
    m.beam([b[0],y-2.4,b[2]],[tip[0],y-2.4,tip[2]],.82,f.light,5);
    m.beam([sign*25,y+7,9],[sign*11,y+1,28.9],.8,f.accent,5);
  }
  facetedDeck(m,0,y,35.3,7,7,2.6,f.accent,-.6,1);
  facetedDeck(m,0,y,22.2,24.5,4.3,2.1,f.glass,0,1.4);
  m.front(0,y-2.22,22.9,17.1,.8,f.light);
  for(const dx of [-2.2,2.2])m.glow(dx,y-2.8,35.6,5.5,f.light,.61);
}

function axialFort(m,p,f){
  const x=0,y=22;
  for(const sign of [-1,1]){
    const a=sign*21;
    facetedDeck(m,a,9,0,10.5,14.3,10.4,f.accent,-.4,1.2);
    facetedDeck(m,a,9,10.4,12.2,14.9,2.1,f.shell,-.5,1.6);
    m.front(a,1.75,4.3,6.5,2.25,f.glass);
    m.front(a,1.72,5,4.8,.7,f.light);
  }
  m.column(x,y,0,16.5,15,7,f.accent,8);
  for(const [height,r,h] of [[7,14,8.5],[18.8,10.1,6.9],[28.7,6.8,4.6]]){
    m.column(x,y,height,r*.76,r*.69,h,f.glass,8);
    m.column(x,y,height+h-.9,r*.7,r*1.05,1.2,f.light,8);
    m.column(x,y,height+h*.48,r*.74,r*.74,.69,f.light,8);
    for(const sign of [-1,1]){
      m.column(x+sign*r*.45,y-r*.57,height+.1,.42,.4,h-1,f.accent,5);
      m.glow(x+sign*r*.45,y-r*.64,height+h*.52,r*.42,f.light,.51);
    }
    m.column(x,y,height+h+.3,r*1.12,r*.68,2.9,f.shell,8);
    m.column(x,y,height+h+3.2,r*.68,r*.54,1,f.alloy,8);
  }
  // Tilted aureole over the axial hall, held on a short central spindle.
  const z=39.2,ring=[];
  for(let i=0;i<=16;i++){
    const t=i*FULL/16;
    ring.push([x+7*Math.cos(t),y+1.9*Math.sin(t),z+4.1*Math.sin(t)]);
  }
  m.column(x,y,35.7,.72,.46,3.9,f.alloy,6);
  m.glow(x,y-1.9,z-4,6.8,f.light,.75);
  for(let i=1;i<ring.length;i++)m.beam(ring[i-1],ring[i],.73,f.light,6);
}
const futureForts={jinzhou:beaconFort,xian:terraceFort,chengdu:bambooFort,hangzhou:lotusFort,nanjing:barbicanFort,beijing:axialFort};
function future(m,id,p){
  const f=futureFinish[id];
  moonGate(m,p,f,id);
  futureForts[id](m,p,f);
}

// The main city seat uses the portrait above. Its companion exits keep the
// same ground and materials but have their own courtyards, skyline and uses.
const districts={
  jinzhou:{watch:[8,19,1.06],wall:1.00,corner:12,signal:'lantern',colors:['#a46651','#7c6660']},
  xian:   {watch:[-3,16,.93],wall:1.10,corner:10,signal:'terrace',colors:['#b37e52','#a16d56']},
  chengdu:{watch:[-8,20,.95],wall:.84,corner:11,signal:'bamboo',colors:['#58917e','#757e5d']},
  hangzhou:{watch:[4,18,1.02],wall:.80,corner:9,signal:'pagoda',colors:['#789a9b','#8c7482']},
  nanjing:{watch:[-9,19,1.05],wall:1.20,corner:15,signal:'bastion',colors:['#947985','#9a665a']},
  beijing:{watch:[0,19,1.03],wall:1.00,corner:12,signal:'drum',colors:['#b99856','#a5614e']}
};

function districtPlan(id,exit,age){
  const city=cityPlans[id],cfg=districts[id],[l,r,d]=city.bounds;
  const watch=exit===1;
  return {...city,bounds:[l*(watch?.72:.96),r*(watch?.78:.94),d*(watch?.86:.94)],
    accent:cfg.colors[exit-1],
    tile:id==='beijing'&&age===4?'#bb9754':id==='hangzhou'&&watch?'#54777b':city.tile};
}

function districtWall(m,p,age,height){
  const [l,r,d]=p.bounds;
  if(age===0){
    picketLine(m,[l,1],[-6,1],5.5,p);
    picketLine(m,[6,1],[r,1],5.5,p);
    picketLine(m,[l,1],[l,d],5,p);picketLine(m,[r,1],[r,d],5,p);
    picketLine(m,[l,d],[r,d],4.3,p);
    for(const x of [-5.1,5.1])m.column(x,.8,0,1.25,1.05,8.4,p.wood,6);
    m.beam([-6.5,.8,8],[6.5,.8,8.4],.95,p.trim,6);
    return;
  }
  const material=age===1?p.earth:age===5?'#a6afa1':p.stone;
  enclosure(m,p,height,material,{earth:age===1,battlements:age>=2&&age<=4,wing:7,thick:age===1?4.5:3.7,front:1.9});
  port(m,0,-.2,14,5.4,height+1, p,material,{arch:age>=2&&age<=4});
  if(age===3||age===4)roof(m,0,2.2,height+2,17.5,7.4,2.9,p.tile,{curve:1.2,edge:p.trim});
  else if(age===5)facetedDeck(m,0,2.2,height+1.8,16.7,6.3,1.2,'#7c9489',-.2,.7);
}

function signalLantern(m,x,y,z,size,p){
  m.column(x,y,z,size,1.02*size,1.3,p.trim,8);
  m.column(x,y,z+1.3,size*.72,size*.70,3.4,'#ffb225',8,'glow');
  m.glow(x,y-size*.68,z+2.9,size*2.23,'#fc8724',.68);
  m.column(x,y,z+4.7,size*1.04,size*.44,1.65,p.tile,8);
}

function meshDish(m,x,y,z,r,p){
  m.beam([x-1.8,y,z-3.2],[x+.3,y,z+1],.75,p.tile,6);
  const center=[x,y,z+.5];
  const ring=Array.from({length:12},(_,i)=>{
    const a=FULL*i/12;
    return [x+r*Math.cos(a),y+.5+r*.57*Math.sin(a),z+2.3+r*.74*Math.sin(a)];
  });
  for(let i=0;i<ring.length;i++)m.face([center,ring[i],ring[(i+1)%ring.length]],i%3?p.stone:'#c1cdba',.27,0,true);
  m.beam(center,[x+.3,y-2.4,z+4.25],.36,p.trim,5);
}

function watchCompound(m,id,p,age){
  const {watch:[x,y,k],signal}=districts[id],[l,r,d]=p.bounds;
  const wallHeight=(age===1?6.3:age===5?6.9:age===4?10:8.4)*districts[id].wall;
  if(age===6){
    const f=futureFinish[id];
    moonGate(m,p,f,id);
    const h=23*k;
    facetedDeck(m,x,y,0,18,15,4,f.alloy,-1.1);
    m.column(x,y,4,6.3,3.6,h,f.shell,signal==='terrace'?4:8);
    m.column(x,y,4+h,4,9.8,3.2,f.glass,8);
    m.column(x,y,7.2+h,9.9,9.1,1.1,f.light,8);
    m.column(x,y,8.3+h,8.4,6.6,3.1,f.alloy,8);
    const top=11.4+h;
    if(signal==='bamboo'){
      for(const sign of [-1,1])bambooBlade(m,[x,y,top],sign*10,sign*3,6.4,2.5,f);
      crystalSpire(m,x,y,top,2.4,6,f);
    }else if(signal==='pagoda'||signal==='drum'){
      m.column(x,y,top,4.7,3.7,3.8,f.glass,8);
      m.column(x,y,top+3.8,7.5,2.8,2.4,f.shell,8);
      crystalSpire(m,x,y,top+6.2,1.8,2.4,f);
    }else if(signal==='bastion'){
      meshDish(m,x,y,top+2.1,6.6,{...p,stone:f.shell,tile:f.alloy});
    }else if(signal==='terrace'){
      for(const sign of [-1,1])m.beam([x+sign*4,y,top],[x+sign*2.4,y,top+5.6],.98,f.alloy,5);
      roof(m,x,y,top+5.6,12.7,6.2,1.8,f.shell,{curve:1.4,edge:f.light});
    }else crystalSpire(m,x,y,top,4,7.5,f);
    facetedDeck(m,l+7,9,0,8.3,9,5,f.alloy,-.5,1);
    m.column(l+7,9,5,2,1.8,2.4,f.light,6);
    return;
  }
  districtWall(m,p,age,wallHeight);
  const h=(age===0?16:age===1?17:age===2?20:age===4?28:age===5?24:23)*k;
  if(age<=1||signal==='bamboo'&&age<5){
    const material=age===0?p.wood: p.earth;
    if(age===1)m.block(x,y,0,15,13,3.6,material,1);
    const floor=age===1?3.6:0;
    for(const sx of [-1,1])for(const sy of [-1,1]){
      m.beam([x+sx*6.1,y+sy*5.4,floor],[x+sx*4.2,y+sy*3.8,h],age===0?.95:1.12,p.wood,6);
    }
    m.beam([x-5.1,y-4.4,floor+1.4],[x+4.1,y-3.87,h-1.3],.69,p.trim,5);
    m.beam([x+5.1,y-4.4,floor+1.4],[x-4.1,y-3.87,h-1.3],.64,p.trim,5);
  }else if(signal==='terrace'||signal==='bastion'){
    const mat=age===5?'#a2a99e':signal==='terrace'?p.earth:p.stone;
    m.block(x,y,0,18,15,h*.40,mat,1);
    m.block(x,y,h*.4,14,12,h*.34,mat,.75);
    m.block(x,y,h*.74,10.5,9,h*.26,mat,.5);
  }else{
    const mat=age===5?'#a4b1a5':p.stone;
    m.column(x,y,0,7.6,5.4,h,mat,signal==='pagoda'?8:signal==='lantern'?10:4);
    m.column(x,y,h*.51,6.7,6.4,1.25,p.trim,signal==='drum'?4:8);
  }
  m.block(x,y,h,14.5,12.6,1.55,age===5?'#748b86':p.wood,.1);
  if(age===5){
    serviceBlock(m,x,y,h+1.6,11.8,10,6.6,'#adbaaf','#608581','#899d95');
    if(signal==='lantern')signalLantern(m,x,y,h+8.95,3.9,p);
    else if(signal==='bamboo'||signal==='drum')mast(m,x,y,h+8.95,7.1,p);
    else meshDish(m,x,y,h+10.8,4.8,p);
  }else{
    const tier=(signal==='pagoda'||signal==='drum')&&age>1 || age===4&&signal==='terrace';
    stiltHall(m,x,y,h+1.55,12,9.9,4.7,p,{stilt:0,tier,thatched:age<=1,curve:age>=3?1.55:.7});
    if(signal==='lantern'&&age>=2)signalLantern(m,x,y,h+9.85,2.75,p);
    else if(!tier)pennant(m,x+.1,y+.2,h+9.65,6.1,p,1);
  }
  const wingX=x>0?l+5:r-5;
  if(age===5)serviceBlock(m,wingX,9,0,8,8,5.2,'#b3bcae','#6a8b84');
  else stiltHall(m,wingX,8,0,7.6,6.8,3.2,p,{stilt:id==='chengdu'||id==='hangzhou'?3.5:.4,thatched:age<=1,curve:.7});
}

function garrisonStandard(m,x,y,z,age,p){
  // Garrison colours hang from a crossbar and stay visible against the wall.
  // Both sides are modelled because the fold turns away from the camera.
  const height=age<2?12.8:15.2,top=z+height;
  const pole=age<5?p.wood:'#768a7d';
  m.beam([x,y,z],[x,y,top+.9],.56,pole,6);
  m.beam([x-.6,y,top],[x+5.9,y-.3,top],.48,age===6?'#a7dcca':p.trim,6);
  m.face([[x+.65,y,top-.4],[x+3.7,y-.1,top-.4],[x+3.7,y-1,top-8.8],[x+.65,y-.6,top-8]],p.accent,.25,0,true);
  m.face([[x+3.7,y-.1,top-.4],[x+5.45,y-.3,top-.4],[x+5.45,y-.65,top-7.85],[x+3.7,y-1,top-8.8]],age===6?'#90c8b5':p.trim,.21,0,true);
  m.beam([x+1.4,y-.16,top-2.05],[x+3.1,y-.2,top-2.05],.29,age===6?'#cbffe4':'#e0cba3',4);
}

function courtyardGarrison(m,id,p,age){
  const cfg=districts[id],[l,r,d]=p.bounds,anchorX=l+5.4;
  const wallHeight=(age===0?6:age===1?8.6:age===2?10.5:age===4?14:age===5?9.1:12)*cfg.wall;
  const longX=(l+r)*.5;
  if(age===6){
    const f=futureFinish[id];
    moonGate(m,p,f,id);
    // Armoured casemates flank the main drill hall. Offsetting the lower one
    // exposes the central threshold in the three-quarter view.
    for(const [x,y,h] of [[anchorX,6,15],[r-5.4,d*.45,20]]){
      facetedDeck(m,x,y,0,13.5,12.6,h-4.8,f.alloy,-.6,2.1);
      facetedDeck(m,x,y,h-4.8,13,11.8,3,f.glass,.4,1.4);
      m.front(x,y-6.3,h-3.5,8.8,.92,f.light);
      facetedDeck(m,x,y,h-1.73,14.7,13,2.1,f.shell,-.9,2.2);
    }
    facetedDeck(m,longX,d-8,0,30,12,10.2,f.alloy,-1.05,2.4);
    facetedDeck(m,longX,d-8,10.2,28,10.8,4.1,f.glass,0,1.7);
    if(cfg.signal==='drum'||cfg.signal==='terrace'){
      roof(m,longX,d-8,14.6,34,14,3.7,f.shell,{curve:1.5,edge:f.light});
    }else{
      facetedDeck(m,longX,d-8,14.25,31,13,2.5,f.shell,-1,1.7);
      for(const sx of [-1,1])m.beam([longX+sx*9,d-8,16.7],[longX+sx*4,d-8,19.65],.87,f.light,5);
    }
    const xx=r-5.4,yy=d*.45;
    if(cfg.signal==='pagoda'||cfg.signal==='lantern')crystalSpire(m,xx,yy,20.35,2.8,5.2,f);
    else if(cfg.signal==='bamboo')bambooBlade(m,[xx,yy,20.4],8.7,-1.6,5.1,2.2,f);
    else meshDish(m,xx,yy,22,3.5,{...p,stone:f.shell,tile:f.alloy});
    garrisonStandard(m,anchorX-1.3,7,15.3,age,{...p,accent:f.glass,trim:f.light});
    return;
  }
  districtWall(m,p,age,wallHeight);
  const h=(age===0?9:age===1?12:cfg.corner+(age===4?6.3:4))* (age===5?1.04:1);
  const barrackY=d-7.8;
  if(age===5){
    for(const [x,y,w,hh] of [[anchorX,7,12,h],[r-5.6,d*.43,11,h+2.7]]){
      m.block(x,y,0,w+1.3,11,hh-3,'#9ca69c',1.1);
      serviceBlock(m,x,y,hh-3,w,10.5,3.7,'#aab5aa','#667f7b');
    }
    serviceBlock(m,longX,barrackY,0,30,11,9.1,'#aeb6aa','#718a82');
    m.block(longX-5,barrackY,10.1,10,6,2.4,'#8fa191');
    if(cfg.signal==='lantern'||cfg.signal==='drum')mast(m,anchorX,7,h+1,8.8,p);
    else meshDish(m,r-5.6,d*.43,h+6.5,3.55,p);
    garrisonStandard(m,anchorX-2.7,5.7,h+1.2,age,p);
    return;
  }
  if(age===0){
    for(const [x,y] of [[anchorX,7],[r-5.6,d*.43]]){
      stiltHall(m,x,y,0,6.7,6.1,3.1,p,{stilt:h-2.6,thatched:true});
      m.beam([x-2.6,y-2,1],[x+2.6,y-2,h-2.6],.45,p.wood,5);
    }
  }else{
    const mat=age===1?p.earth:p.stone;
    watch(m,anchorX,7,12,11,h,p,{material:mat,battlements:age>=2,earth:age===1,roofed:age>=3&&id==='beijing'});
    watch(m,r-5.6,d*.43,10,12,h+2.7,p,{material:mat,battlements:age>=2,earth:age===1,roofed:age>=2&&id!=='nanjing'});
  }
  const hall=id==='hangzhou'?{...p,wood:'#c6bdab'}:p;
  const dais=age>=2&&(id==='xian'||id==='nanjing'||id==='beijing')?4.5:0;
  if(dais)m.block(longX,barrackY,0,30,13,dais,p.earth,.82);
  stiltHall(m,longX,barrackY,dais,27,10.9,age<2?4.5:6, hall,
    {stilt:id==='chengdu'||id==='hangzhou'?4.1:.65,thatched:age<=1,curve:age>=3?1.32:.7,tier:age===4&&id==='beijing'});
  const mastX=anchorX+1;
  const mastY=7;
  const mastBase=h+(age===0?3:age>=3&&id==='beijing'?9.1:0);
  garrisonStandard(m,mastX,mastY,mastBase,age,p);
  if(id==='nanjing'&&age>=2)wall(m,[l+1,14],[-3,14],3.3,wallHeight*.68,p.stone,{battlements:true});
}

// Orthographic miniatures use the same geometry for the sun and the camera.
// These passes run only on a cache miss. The in-game hot path is drawImage.
function rasterFrame(faces,projection,scale,pad,extra=0){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const face of faces){
    face.screen=face.vertices.map(projection);
    for(const [x,y] of face.screen){
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
  }
  left=Math.floor(left-pad);top=Math.floor(top-pad);
  const width=Math.ceil((right+pad+extra-left)*scale),height=Math.ceil((bottom+pad+extra*.35-top)*scale);
  const buffer=new Float32Array(width*height).fill(-10000);
  const labels=extra?new Uint16Array(width*height):null;
  for(let i=0;i<faces.length;i++){
    const face=faces[i],points=face.screen;
    for(const p of points){
      p[0]=(p[0]-left)*scale-.5;p[1]=(p[1]-top)*scale-.5;
      if(labels)p[2]+=face.bias;
    }
    for(let k=2;k<points.length;k++){
      triangle(points[0],points[k-1],points[k],width,buffer,labels,i+1);
    }
  }
  return {left,top,width,height,buffer,labels,scale};
}

// Barycentric plane increments avoid a per-pixel matrix transform per face.
function triangle(a,b,c,width,buffer,labels,label){
  const x0=Math.ceil(Math.min(a[0],b[0],c[0])),x1=Math.floor(Math.max(a[0],b[0],c[0]));
  const y0=Math.ceil(Math.min(a[1],b[1],c[1])),y1=Math.floor(Math.max(a[1],b[1],c[1]));
  if(x1<x0||y1<y0)return;
  const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1];
  const det=bx*cy-by*cx;
  if(Math.abs(det)<1e-6)return;
  const du=cy/det,dv=-by/det;
  const bz=b[2]-a[2],cz=c[2]-a[2];
  for(let y=y0;y<=y1;y++){
    let u=(x0-a[0])*du-(y-a[1])*cx/det,v=(x0-a[0])*dv+(y-a[1])*bx/det;
    let idx=y*width+x0;
    for(let x=x0;x<=x1;x++,idx++,u+=du,v+=dv){
      if(u<-.00001||v<-.00001||u+v>1.00001)continue;
      const z=a[2]+bz*u+cz*v;
      if(z>buffer[idx]-.00002){
        buffer[idx]=z;
        if(labels)labels[idx]=label;
      }
    }
  }
}

const swatches = new Map();
function rgb(hex){
  if(!swatches.has(hex)){
    const s=hex.length===4?hex[1]+hex[1]+hex[2]+hex[2]+hex[3]+hex[3]:hex.slice(1);
    const n=parseInt(s,16);
    swatches.set(hex,[n>>>16,(n>>8)&255,n&255]);
  }
  return swatches.get(hex);
}

function paintSurface(mesh,tile,sun,ctx){
  const {width:w,height:h,left,top,buffer:depths,labels,scale}=tile;
  const image=ctx.createImageData(w,h),pixels=image.data;
  const sw=sun.width,lightDepth=sun.buffer;
  const {field,sunDir,inverse:[uAxis,vAxis,dAxis],ground:[gx,gy,hx,hy]}=mesh.camera;
  const gap=Math.round(scale*.8),row=gap*w;
  const night=mesh.era===3,neon=mesh.era===6;
  const red=night?.71:neon?.66:1,green=night?.82:neon?.79:1,blue=night||neon?1.06:1;
  // Reconstruct a surface position from the inverse of project() and depth().
  // Keep all textures in model coordinates to make adjoining faces continuous.
  for(let i=0;i<labels.length;i++){
    const u=left+(i%w+.5)/scale,v=top+(Math.floor(i/w)+.5)/scale;
    if(!labels[i]){
      // Ground projection of the light map. The five taps soften the silhouette
      // without a blur filter or a second compositing layer during a battle.
      if(v<-36)continue;
      const a=field?u-.5:u-1.35+Math.max(0,u-mesh.pivot*.49)*.17;
      const b=field?v-1:v-1.5-Math.max(0,u)*.083;
      const sx=Math.floor((gx*a+gy*b-sun.left)*sun.scale);
      const sy=Math.floor((hx*a+hy*b-sun.top)*sun.scale);
      if(sx<2||sy<2||sx>=sw-2||sy>=sun.height-2)continue;
      const j=sy*sw+sx;
      const penumbra=(lightDepth[j]>-2)+(lightDepth[j+2]>-2)+(lightDepth[j-2]>-2)+
        (lightDepth[j-2*sw]>-2)+(lightDepth[j+2*sw]>-2);
      if(penumbra){
        pixels[i*4]=18;pixels[i*4+1]=29;pixels[i*4+2]=53;
        // Fort tiles end at x=72 after 1.17x scaling. Fade tall mast shadows
        // before they reach that edge, even on a wider internal raster.
        const margin=Math.min(w-i%w,h-Math.floor(i/w),i%w);
        const edge=field&&mesh.pivot?Math.max(0,(60-u)*.1):1;
        const fade=Math.min(1,edge,margin/(scale*9),Math.max(0,(v+36)*.1));
        const falloff=Math.max(.28,1-Math.max(0,lightDepth[j]-6)*(field?.017:.024));
        pixels[i*4+3]=penumbra*(field?17:14)*fade*falloff;
      }
      continue;
    }
    const face=mesh.faces[labels[i]-1],normal=face.normal;
    const d=depths[i]-face.bias;
    const x=uAxis[0]*u+vAxis[0]*v+dAxis[0]*d;
    const y=uAxis[1]*u+vAxis[1]*v+dAxis[1]*d;
    const z=uAxis[2]*u+vAxis[2]*v+dAxis[2]*d;
    const m=Math.floor((x-sunDir[0]*z-sun.left)*sun.scale)+sw*Math.floor((y-sunDir[1]*z-sun.top)*sun.scale);
    const above=z+face.slope;
    const shade=.25*((lightDepth[m]>above)+(lightDepth[m+1]>above)+
      (lightDepth[m+sw]>above)+(lightDepth[m+sw+1]>above));
    // Ambient contact underneath corbels and inside doorways. Capture the
    // rim of the nearest silhouette with a soft gold line on its upper edge.
    const depthEdge=d+1.45;
    const occlusion=(depths[i-gap]>depthEdge)+(depths[i+gap]>depthEdge)+
      (depths[i-row]>depthEdge)+(depths[i+row]>depthEdge);
    const rim=((depths[i-w]<d-1.15)+(depths[i-1]<d-1.15))*.5;
    const far=((depths[i+w]<d-1.15)+(depths[i+1]<d-1.15))*.5;
    const diffuse=face.lit*(1-shade*.80);
    let value=.59+diffuse*.72+Math.max(0,normal[2])*.095-occlusion*.057-far*.22;
    let warmth=diffuse*.06;
    let glint=rim*59, tint=0;
    const xx=x*mesh.cos+(y-mesh.pivot)*mesh.sin;
    const yy=-x*mesh.sin+(y-mesh.pivot)*mesh.cos+mesh.pivot;
    const s=face.side?yy:xx;
    const grain=(Math.imul(i+31,2654435761)>>>26)/63-.5;
    const emissive=face.finish==='glow';
    if(emissive){
      value=1.08;glint=20+rim*12;warmth=0;
    }else if(face.finish==='stone'||face.finish==='earth'){
      const mud=face.finish==='earth';
      const course=(normal[2]>.72?(face.side?xx:yy):z)/(mud?2.4:1.77);
      const index=Math.floor(course);
      const joint=s/(mud?7.4:4.15)+(index%2)*.5;
      const seam=course-index;
      if(seam<.11||joint-Math.floor(joint)<.051)value*=mud?.82:.65;
      else if(seam>.86)glint+=17;
      const irregular=Math.imul((Math.floor(joint)+73)*183+index,192998273);
      value+=grain*.12+((irregular>>>21)%12-6)*.012;
      if(z<2.8)value-=.15*(1-Math.max(0,z/2.8));
    }else if(face.finish==='plank'||face.finish==='thatch'){
      const band=s*1.35+z*.04;
      const laid=band-Math.floor(band);
      value+=grain*.14+(laid<.22?-.16:laid>.74?.13:0);
      if(face.finish==='thatch')value+=.09;
    }else if(face.finish==='glaze'){
      const pitch=s*.97;
      const part=pitch-Math.floor(pitch);
      value+=part<.24?-.24:part<.51?.20:0;
      glint+=part>.26&&part<.48?26:0;
      if(z-Math.floor(z)<.10)value*=.83;
    }else if(face.finish==='enamel'){
      const panel=s*.26+z*.063;
      if(panel-Math.floor(panel)<.062)value*=.76;
      glint+=Math.max(0,normal[2]-.62)*35;
    }else if(face.finish==='glass'){
      const reflected=(s*.105-z*.074);
      tint=reflected-Math.floor(reflected);
      glint+=tint<.18?35:5;
      value+=.12;
    }
    const r=face.rgb[0],g=face.rgb[1],b=face.rgb[2],out=i*4;
    const cool=(1-Math.min(1,diffuse*1.6))*Math.max(.3,1-occlusion*.18);
    pixels[out]=(r*(value+warmth)+glint)*(emissive?1:red);
    pixels[out+1]=(g*value+glint*.94+cool*6+tint*24)*(emissive?1:green);
    pixels[out+2]=(b*(value-warmth)+glint*.81+cool*16+tint*41)*(emissive?1:blue);
    pixels[out+3]=255;
  }
  ctx.putImageData(image,0,0);
}

function glow(ctx,x,y,r,color,opacity){
  const grad=ctx.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(.28,color+'94');grad.addColorStop(1,color+'00');
  ctx.globalAlpha=opacity;ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
}

function miniatureSprite(mesh,ctx,scale){
  const sun=rasterFrame(mesh.shadowFaces.length?mesh.shadowFaces:mesh.faces,mesh.camera.sun,3,3);
  const tile=rasterFrame(mesh.faces,mesh.camera.view,scale,mesh.lights.length?6:3,mesh.camera.field?22:10);
  const {width,height,left,top}=tile;
  const canvas=ctx.canvas?.ownerDocument?.createElement?.('canvas')??
    (typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):null);
  if(!canvas)return null;
  canvas.width=width;canvas.height=height;
  const tc=canvas.getContext('2d');
  if(!tc?.createImageData||!tc.putImageData)return null;
  paintSurface(mesh,tile,sun,tc);
  if(mesh.lights.length){
    tc.setTransform(scale,0,0,scale,-left*scale,-top*scale);
    tc.globalCompositeOperation='screen';
    for(const lamp of mesh.lights){
      const [x,y,r,color,opacity,d]=lamp;
      const j=Math.floor((x-left)*scale)+width*Math.floor((y-top)*scale);
      if(tile.buffer[j]<d+Math.max(1.7,r*.4))glow(tc,x,y,r,color,opacity);
    }
  }
  return c=>c.drawImage(canvas,left,top,width/scale,height/scale);
}

const miniatures=new Map(),closeups=new Map();
function trim(cache,capacity){
  if(cache.size>capacity)cache.delete(cache.keys().next().value);
}
// Close-ups get a separate, smaller cache to keep the battle sprites resident.
export function drawMiniature(ctx,key,build,radians=0,close=false,pitch){
  const id=key+'/'+radians+'/'+pitch;
  const cache=close?closeups:miniatures;
  if(!cache.has(id)){
    cache.set(id,compileSpriteMesh(build,true,close?11:5,radians,0,pitch));
    trim(cache,close?12:96);
  }
  cache.get(id)(ctx);
}

function vectorSprite(mesh){
  const faces=mesh.faces,{project,depth}=mesh.camera;
  for(const face of faces){
    const intensity=.62+.68*face.lit+.092*Math.max(0,face.normal[2]);
    face.pts=face.vertices.map(project);
    face.depth=face.vertices.reduce((sum,p)=>sum+depth(p),0)/face.vertices.length+face.bias;
    face.color=shade(face.material,intensity);
    face.edge=face.width?shade(face.material,intensity*.73):null;
  }
  faces.sort((a,b)=>a.depth-b.depth);
  return ctx=>{
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    for(const face of faces){
      const pts=face.pts;
      ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
      ctx.closePath();ctx.fillStyle=face.color;ctx.fill();
      if(face.edge){ctx.strokeStyle=face.edge;ctx.lineWidth=face.width;ctx.stroke();}
      if(face.lines){
        ctx.beginPath();
        for(const [a,b] of face.lines){ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);}
        ctx.strokeStyle=face.lineColor;ctx.lineWidth=face.lineWidth;ctx.stroke();
      }
    }
    ctx.restore();
  };
}

/** Retain only the finished sprite. The depth buffers and geometry are ephemeral. */
export function compileSpriteMesh(build,castShadow=false,scale=4,radians=0,pivotY=0,pitch){
  let mesh=new Mesh(castShadow,radians,pivotY,pitch),paint;
  build(mesh);
  return ctx=>{
    if(!paint){
      if(castShadow&&mesh.faces.length&&ctx.drawImage)paint=miniatureSprite(mesh,ctx,scale);
      paint??=vectorSprite(mesh);
      mesh=null;
    }
    paint(ctx);
  };
}

const fortPainters=new Map();
/** Draw the miniature with the foreground gate threshold at the current origin. */
export function drawFortModel(ctx,cityId,age,exitId=0,radians=0,pitch){
  const city=Object.hasOwn(cityPlans,cityId)?cityId:'jinzhou';
  const era=Math.max(0,Math.min(6,age|0)),exit=Math.max(0,Math.min(2,exitId|0));
  const key=city+'/'+era+'/'+exit+'/'+radians+'/'+pitch;
  if(!fortPainters.has(key)){
    const p=finishPlan(exit===0?cityPlans[city]:districtPlan(city,exit,era),city,era);
    fortPainters.set(key,compileSpriteMesh(m=>{
      m.era=era;
      if(era===6)m.palette=futureFinish[city];
      terrain(m,city,p,era);
      if(exit===1)watchCompound(m,city,p,era);
      else if(exit===2)courtyardGarrison(m,city,p,era);
      else if(era===0)tribal(m,city,p);
      else if(era<3)ancient(m,city,p,era);
      else if(era<5)tiledFort(m,city,p,era);
      else if(era===5)modern(m,city,p);
      else future(m,city,p);
    },true,4,radians,p.bounds[2]*.5,pitch));
    trim(fortPainters,36);
  }
  ctx.save();ctx.scale(1.17,1.27);
  ctx.imageSmoothingQuality='high';
  fortPainters.get(key)(ctx);ctx.restore();
}

// Use one framing for the home gallery, the in-battle atlas and the thumbnail.
export function paintFortPortrait(canvas,cityId,era,radians=0) {
  const key=cityId+'/'+era+'/'+radians;
  if(canvas.dataset.portrait===key) return;
  canvas.width=420;
  canvas.height=288;
  const ctx=canvas.getContext('2d');
  // Keep a stable center while orbiting, including the raised rear corners.
  const scale=era===6?2.72:era===3?2.94:3.06;
  const baseline=era===0?196:era===1?205:era===6?218:214;
  ctx.setTransform(scale,0,0,scale,186,baseline);
  drawFortModel(ctx,cityId,era,0,radians);
  canvas.dataset.portrait=key;
}
