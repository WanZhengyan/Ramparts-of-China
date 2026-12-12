// Miniatures share a world-space mesh. X and Y span the ground, Z is height.
// A fixed orthographic camera lets the renderer cache each city/era portrait.
const cityPlans = {
  jinzhou: { bounds:[-32,26,34], stone:'#a09783', earth:'#b99a72', wood:'#875e43', tile:'#506e70', trim:'#bc8760', accent:'#ad5040' },
  xian: { bounds:[-40,30,28], stone:'#a69783', earth:'#c5a078', wood:'#946244', tile:'#526977', trim:'#bc945e', accent:'#a34e39' },
  chengdu: { bounds:[-28,29,36], stone:'#a5a68d', earth:'#b2a579', wood:'#896c46', tile:'#488477', trim:'#a98753', accent:'#ac6847' },
  hangzhou: { bounds:[-29,31,30], stone:'#bfc0a9', earth:'#c3b698', wood:'#83694f', tile:'#556c70', trim:'#bba279', accent:'#9e5644' },
  nanjing: { bounds:[-35,29,36], stone:'#8c8790', earth:'#a98c75', wood:'#875f4c', tile:'#596c76', trim:'#9c7061', accent:'#a35342' },
  beijing: { bounds:[-33,32,37], stone:'#b1a894', earth:'#b99c78', wood:'#976149', tile:'#597979', trim:'#b58b5d', accent:'#a95341' }
};
const FULL=Math.PI*2;
const eye=[.43,-.76,.48], light=[-.37,-.55,.74];
const project=([x,y,z])=>[.87*x+.49*y,.235*x-.418*y-.877*z];
const depth=([x,y,z])=>eye[0]*x+eye[1]*y+eye[2]*z;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const offset=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const normal=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d);};
const shadeCache=new Map();
function shade(hex,amount){
  const step=Math.round(amount*72),key=hex+step;
  if(shadeCache.has(key))return shadeCache.get(key);
  const rgb=[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*step/72))));
  const value='rgb('+rgb.join(',')+')';shadeCache.set(key,value);return value;
}

class Mesh {
  constructor(castShadow=false){this.faces=[];this.shadowFaces=castShadow?[]:null;}
  face(pts,material,edge=.38,bias=0,twoSided=false){
    let n=normal(cross(offset(pts[1],pts[0]),offset(pts[2],pts[0])));
    if(this.shadowFaces && dot(n,light)>.05 && pts.some(p=>p[2]>1)){
      // All light-facing facets project with matching winding, even where
      // their silhouettes overlap. Fill the complete shadow in one pass.
      this.shadowFaces.push(pts.map(([x,y,z])=>project([x+.36*z,y+.45*z,-2.3])));
    }
    if(dot(n,eye)<0){if(!twoSided)return;n=n.map(v=>-v);}
    const intensity=.75+.34*Math.max(0,dot(n,light))+.045*Math.max(0,n[2]);
    const face={pts:pts.map(project),depth:pts.reduce((sum,p)=>sum+depth(p),0)/pts.length+bias,
      color:shade(material,intensity),edge:edge?shade(material,intensity*.78):null,width:edge};
    this.faces.push(face);
    return face;
  }
  rings(bottom,top,color,edge=.35,pattern=null){
    for(let i=0;i<bottom.length;i++){
      const j=(i+1)%bottom.length;
      const vertices=[bottom[i],bottom[j],top[j],top[i]];
      const face=this.face(vertices,color,edge);
      if(face&&pattern&&(i===1||i===3))pattern(face,vertices);
    }
    this.face(top,color,edge);
  }
  block(x,y,z,w,d,h,color,taper=0){
    const ring=(a,b,height)=>[[x-a,y-b,height],[x+a,y-b,height],[x+a,y+b,height],[x-a,y+b,height]];
    this.rings(ring(w/2,d/2,z),ring(w/2-taper,d/2-taper,z+h),color);
  }
  column(x,y,z,r,rt,h,material,n=8){
    const ring=(v,height)=>Array.from({length:n},(_,i)=>[x+Math.cos(FULL*i/n+Math.PI/n)*v,y+Math.sin(FULL*i/n+Math.PI/n)*v,height]);
    this.rings(ring(r,z),ring(rt,z+h),material,.28);
  }
  beam(a,b,r,material,sides=5){
    const dir=normal(offset(b,a));
    const u=normal(cross(dir,Math.abs(dir[2])>.8?[0,1,0]:[0,0,1]));
    const v=cross(dir,u);
    const ring=p=>Array.from({length:sides},(_,i)=>p.map((k,j)=>k+r*(u[j]*Math.cos(FULL*i/sides)+v[j]*Math.sin(FULL*i/sides))));
    this.rings(ring(a),ring(b),material,.14);
  }
  front(x,y,z,w,h,material){
    this.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],material,.12,.22);
  }
  side(x,y,z,w,h,material){
    this.face([[x,y-w/2,z],[x,y+w/2,z],[x,y+w/2,z+h],[x,y-w/2,z+h]],material,.13,.25);
  }
}

function roof(m,x,y,z,w,d,h,color,{thatched=false,curve=1,edge='#a58b63'}={}){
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
    m.face([ap[i],ap[j],a[j],a[i]],edge,.15);
    m.face([a[i],a[j],b[j],b[i]],color,thatched?.15:.19);
    m.face([b[i],b[j],c[j],c[i]],color,thatched?.16:.21);
  }
  m.face(c,color,.12);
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
    m.column(x,y,bottom+h-.5,Math.min(w,d)*.73,.6,h*.91,thatched?'#b19a65':tile,10);
    m.column(x,y,bottom+h*1.86,.55,.15,1.4,p.wood,6);return;
  }
  m.block(x,y,bottom,w,d,h,thatched?'#b99d71':p.wood);
  const front=y-d/2-.1;
  if(doors){
    const cols=w>=17?4:3;
    for(let i=0;i<cols;i++){
      const xx=x-w/2+(i+.5)*w/cols;
      m.front(xx,front,bottom+.5,w/cols-1.3,h*.69,thatched?'#75624c':'#52625d');
    }
    m.side(x+w/2+.1,y,bottom+1,d*.47,h*.5,'#696754');
    m.block(x,y,bottom+h*.73,w+.3,d+.3,.68,p.trim);
  }
  roof(m,x,y,bottom+h,w+4.7,d+4.7,h*.6+1.4,thatched?'#b39a63':tile,{thatched,edge:p.trim,curve});
  if(tier)stiltHall(m,x,y,bottom+h*1.49,w*.59,d*.57,h*.63,p,{stilt:0,tile,tier:false,curve:1.2});
}

function pennant(m,x,y,z,height,p,shape=0){
  m.column(x,y,z,.5,.32,height,'#8d754f',5);
  const h=z+height;
  const points=shape?[[x,y,h-.25],[x+7,y+.5,h-1.15],[x+4.1,y+.65,h-3],[x+6,y+.9,h-4.4],[x,y,h-3.25]]:
    [[x,y,h],[x+6.5,y+.5,h-2.2],[x,y,h-4]];
  m.face(points,p.accent,.35,.1,true);
}

function picketLine(m,a,b,height,p,step=4){
  const count=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
  for(let i=0;i<=count;i++){
    const t=i/count,x=a[0]*(1-t)+b[0]*t,y=a[1]*(1-t)+b[1]*t,h=height+(i%3)*.56;
    m.column(x,y,0,1.5,1.35,h,p.wood,5);m.column(x,y,h,1.35,.12,1.8,p.trim,5);
  }
  for(const z of [height*.33,height*.72])m.beam([a[0],a[1],z],[b[0],b[1],z],.53,p.wood,4);
}

function wall(m,a,b,width,height,material,{battlements=false,earth=false}={}){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
  const n=Math.max(1,Math.ceil(len/7.6)),at=t=>[a[0]+dx*t,a[1]+dy*t];
  const rect=(pa,pb,half,h)=>[[pa[0]+nx*half,pa[1]+ny*half,h],[pa[0]-nx*half,pa[1]-ny*half,h],[pb[0]-nx*half,pb[1]-ny*half,h],[pb[0]+nx*half,pb[1]+ny*half,h]];
  for(let i=0;i<n;i++){
    const p0=at(i/n),p1=at((i+1)/n);
    m.rings(rect(p0,p1,width/2,0),rect(p0,p1,width/2-(earth?.9:.2),height),material,.13,(face,vertices)=>{
      const point=(u,v)=>project(vertices[0].map((p,k)=>(p*(1-u)+vertices[1][k]*u)*(1-v)+(vertices[3][k]*(1-u)+vertices[2][k]*u)*v));
      const lines=[];
      for(const v of (earth?[.30,.75]:battlements?[.19,.43,.67,.88]:[.34,.70])){
        lines.push([point(.02,v),point(.98,v)]);
        if(battlements&&!earth){const u=(i+lines.length)%2?.32:.69;lines.push([point(u,v),point(u,v-.16)]);}
      }
      face.lines=lines;face.lineColor=shade(material,earth?.66:.62);face.lineWidth=earth?.31:.28;
    });
    if(battlements){
      const q=at((i+.50)/n);
      for(const sign of [-1,1])m.block(q[0]+sign*nx*(width/2-1),q[1]+sign*ny*(width/2-1),height, Math.abs(dx)>Math.abs(dy)?3:1.5, Math.abs(dx)>Math.abs(dy)?1.5:3,2.1,material);
    }
  }
}

function port(m,x,y,w,d,h,p,color,{arch=true}={}){
  const half=w/2,opening=w*(arch?.28:.25),spring=h*.39,cy=y+d/2;
  for(const side of [-1,1]){
    const ww=half-opening;
    m.block(x+side*(opening+ww/2),cy,0,ww,d,h,color);
    if(arch)for(const zz of [h*.25,h*.58])m.front(x+side*(opening+ww/2),y-.05,zz,ww*.66,.42,p.trim);
  }
  if(arch){
    const steps=9;
    for(let i=0;i<steps;i++){
      const a=Math.PI-Math.PI*i/steps,b=Math.PI-Math.PI*(i+1)/steps;
      const u=x+opening*Math.cos(a),v=x+opening*Math.cos(b);
      const za=spring+opening*Math.sin(a),zb=spring+opening*Math.sin(b);
      m.face([[u,y,za],[v,y,zb],[v,y,h],[u,y,h]],color,.21,.13);
      m.face([[u,y,za],[u,y+d,za],[v,y+d,zb],[v,y,zb]],p.wood,.15,0,true);
    }
    m.block(x,cy,h-.3,w,d,1.05,color);
  }else m.block(x,cy,h*.73,w,d,h*.27,p.wood);
  const back=y+d*.83;
  m.front(x,back,0,opening*1.96,arch?spring+opening:h*.72,'#555446');
  m.front(x,back-.05,0,.42,arch?spring+opening:h*.72,'#927a52');
}

function watch(m,x,y,w,d,h,p,{roofed=false,battlements=false,earth=false,material=p.stone}={}){
  m.block(x,y,0,w,d,h,material,earth?1.4:.46);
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
  m.column(x,y,0,.65,.54,height*.37,'#806a4b',5);
  m.column(x,y,height*.24,height*.16,height*.12,height*.31,'#688478',7);
  m.column(x,y,height*.55,height*.135,.35,height*.45,'#7e9780',7);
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
    for(const off of [-w/2,w/2])m.column(x+off,y,0,1.2,1,h,p.wood,6);
    m.beam([x-w/2-1,y,h],[x+w/2+1,y,h+.5],1.2,p.wood,6);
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
  const p=id==='beijing'&&late?{...proto,wood:'#ab5947',tile:'#b49957',trim:'#d0aa69'}:proto;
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

function serviceBlock(m,x,y,z,w,d,h,concrete,glazing,roof='#8e9d94'){
  m.block(x,y,z,w,d,h,concrete,.25);
  const front=y-d*.5-.12,side=x+w*.5+.1;
  for(let i=0;i<Math.max(2,Math.floor(w/6));i++){
    const n=Math.max(2,Math.floor(w/6));
    m.front(x+(i+.5-n/2)*(w-2)/n,front,z+h*.45,(w-2)/n-1.1,Math.max(1.5,h*.28),glazing);
  }
  m.side(side,y,z+h*.46,d*.57,Math.max(1.4,h*.22),glazing);
  m.block(x,y,z+h,w+.7,d+.7,.9,roof);
}
function mast(m,x,y,z,h,p){
  for(const [dx,dy] of [[-2.8,-1.9],[2.8,-1.9],[0,2.9]])m.beam([x+dx,y+dy,z],[x,y,z+h],.43,p.tile,5);
  for(const t of [.35,.66]){
    const z0=z+h*t,f=1-t;
    m.beam([x-2.8*f,y-1.9*f,z0],[x+2.8*f,y-1.9*f,z0],.32,p.tile,4);
  }
  m.column(x,y,z+h,.35,.18,3.3,'#c5b278',5);
}
function modern(m,id,p){
  const [l,r,d]=p.bounds,slab=id==='xian'?'#c2b397':id==='nanjing'?'#a5a8a6':id==='hangzhou'?'#b1bcb5':'#aeb4a9';
  const glass=id==='hangzhou'?'#719c9c':id==='beijing'?'#728a87':'#718b88';
  const h=({jinzhou:8,xian:11,chengdu:7.5,hangzhou:7.4,nanjing:12,beijing:9}[id]);
  enclosure(m,p,h,slab,{wing:8.2,thick:3.6});
  port(m,0,-.25,16.4,6,h+1.25,p,slab,{arch:false});
  for(const x of [-10,10])m.front(x,.08,h*.47,3.2,1.3,glass);
  if(id==='jinzhou'){
    serviceBlock(m,-12,18,0,25,12,10,slab,glass);
    m.column(14,22,0,6.7,5.8,19,slab,10);
    m.column(14,22,19,6.4,6.3,4.6,'#749895',10);
    m.column(14,22,23.6,7.3,6.6,1.5,'#84928b',10);
    m.column(14,22,25,1,.3,6.4,'#c7ba8f',6);
    m.block(-15,18,11,8,5,2.2,'#98a394');
  }else if(id==='xian'){
    m.block(-3,18,0,39,19,8,p.earth,1);
    serviceBlock(m,-3,18,8,30,14,8.8,slab,glass);
    serviceBlock(m,-4,20,17.6,17,9,4.4,slab,glass);
    for(const x of [l+6,r-5])serviceBlock(m,x,4,0,10,9,13,slab,glass);
    mast(m,4,20,22.7,8,p);
  }else if(id==='chengdu'){
    for(const [x,y,w] of [[-12,19,16],[10,24,15]]) {
      serviceBlock(m,x,y,0,w,13,12,slab,glass,'#889e83');
      for(const yy of [-3,2])roof(m,x,y+yy,12.7,w+1,5.3,1.7,'#849d90',{curve:0,edge:'#879388'});
    }
    for(const x of [-18,-13])m.column(x,6,0,2.5,2.45,6.4,'#a1b4a7',8);
    mast(m,13,24,14,8,p);
  }else if(id==='hangzhou'){
    for(const x of [-17,16]){
      serviceBlock(m,x,13,0,8,9,15.4,slab,glass);
      serviceBlock(m,x,13,16.2,9.1,10.2,3.2,'#a3b2aa',glass);
    }
    m.block(0,13,13,25,4,2.4,'#839b94');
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
    m.block(0,4,h+1.2,18,6,1.4,'#929b8f');mast(m,3,24,19.5,9,p);
  }
}

// These six game-world designs carry the older city plans into the future.
// Dark glazing set between light structural shells keeps the shapes readable
// at the same scale as a troop or tower.
const futureFinish={
  jinzhou:{shell:'#c8d6cf',alloy:'#66858c',glass:'#345361',light:'#8bfaee',accent:'#d88857'},
  xian:{shell:'#e5cca2',alloy:'#a78067',glass:'#594e55',light:'#ffdc8f',accent:'#b05f4b'},
  chengdu:{shell:'#c7dcc0',alloy:'#699c88',glass:'#355d58',light:'#beffad',accent:'#e9b66e'},
  hangzhou:{shell:'#e4dada',alloy:'#97a7b8',glass:'#535c78',light:'#bdf6ff',accent:'#c88294'},
  nanjing:{shell:'#c3c5be',alloy:'#837f91',glass:'#444457',light:'#ffb28b',accent:'#be725b'},
  beijing:{shell:'#e3ceaa',alloy:'#b28b5d',glass:'#6b464b',light:'#fff09b',accent:'#ba5346'}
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
    if(sx>.8)m.front(x,y-depth/2-.12,height*.63,Math.min(6,width*.6),.76,f.light);
    else m.side(x+width/2+.12,y,height*.63,Math.min(6,depth*.6),.76,f.light);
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
  }
  facetedDeck(m,0,2.1,h+1.15,19.8,7.5,2.75,f.glass,.55,1.6);
  m.front(0,-2.22,h+2.4,13.6,.85,f.light);
  facetedDeck(m,0,2.1,h+3.8,21.4,8.7,.95,f.shell,-.4,1.8);
  m.front(0,5.5,0,11.1,h+.9,f.glass);
  m.front(0,5.42,0,.5,h+.9,f.light);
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
  for(let i=1;i<ring.length;i++)m.beam(ring[i-1],ring[i],.73,f.light,6);
}
const futureForts={jinzhou:beaconFort,xian:terraceFort,chengdu:bambooFort,hangzhou:lotusFort,nanjing:barbicanFort,beijing:axialFort};
function future(m,id,p){
  const f=futureFinish[id];
  moonGate(m,p,f,id);
  futureForts[id](m,p,f);
}

/** Build axis-aligned solids or arbitrary polygon faces once, then reuse the painter. */
export function compileSpriteMesh(build,castShadow=false){
  const mesh=new Mesh(castShadow);
  build(mesh);
  const faces=mesh.faces.sort((a,b)=>a.depth-b.depth);
  return ctx=>{
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    if(mesh.shadowFaces?.length){
      ctx.beginPath();
      for(const pts of mesh.shadowFaces){
        ctx.moveTo(pts[0][0],pts[0][1]);
        for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
        ctx.closePath();
      }
      ctx.fillStyle='rgba(50,63,60,.21)';ctx.fill();
    }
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

const fortPainters=new Map();
/** Draw the miniature with the foreground gate threshold at the current origin. */
export function drawFortModel(ctx,cityId,age){
  const city=Object.hasOwn(cityPlans,cityId)?cityId:'jinzhou';
  const era=Math.max(0,Math.min(6,age|0)),key=city+era;
  if(!fortPainters.has(key)){
    const p=cityPlans[city];
    fortPainters.set(key,compileSpriteMesh(m=>{
      terrain(m,city,p,era);
      if(era===0)tribal(m,city,p);
      else if(era<3)ancient(m,city,p,era);
      else if(era<5)tiledFort(m,city,p,era);
      else if(era===5)modern(m,city,p);
      else future(m,city,p);
    },true));
  }
  ctx.save();ctx.scale(1.19,1.27);
  ctx.fillStyle='rgba(52,63,54,.16)';ctx.beginPath();
  ctx.ellipse(6,-2,39,9,.11,0,FULL);ctx.fill();
  fortPainters.get(key)(ctx);ctx.restore();
}

// Use one framing for the home gallery, the in-battle atlas and the thumbnail.
export function paintFortPortrait(canvas,cityId,era) {
  const key=cityId+'/'+era;
  if(canvas.dataset.portrait===key) return;
  canvas.width=420;
  canvas.height=288;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(3.2,0,0,3.2,188,224);
  drawFortModel(ctx,cityId,era);
  canvas.dataset.portrait=key;
}
