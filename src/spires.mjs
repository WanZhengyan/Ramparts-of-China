import {projectedPoint} from './models.mjs';

// Six observatories seen through the same camera as the city gates.
// The upper structures sit on chamfered terraces. Pale lacquer catches
// the sun, while inset bands of enamel and lit glass separate the tiers.
const tau = 2*Math.PI;
const ink='#22324b', basalt='#405069', ivory='#e4ddc1', jade='#248e8e';
const copper='#bb6738', gilt='#efb457', bronze='#7e4b2d';
const light={beacon:'#ffbe51',tempest:'#85fdff',drone:'#ffb141',laser:'#4fffe1',pulse:'#53caff',gravity:'#dc9aff'};
const location=(u,v,z)=>[.87*u-.49*v,.49*u+.87*v,z];
const disc=(m,z,r,h,color,top=r,finish='')=>m.column(0,0,z,r,top,h,color,12,finish);
const ring=(z,a,b)=>[[-a+3,-b],[a-3,-b],[a,-b+3],[a,b-3],[a-3,b],[-a+3,b],[-a,b-3],[-a,-b+3]].map(([u,v])=>location(u,v,z));

function terrace(m,type,age,level) {
  const a={beacon:12.2,tempest:14,drone:16}[type]??13.4;
  const bright=light[type], roof=age<5?'#a5764f':age===5?'#8e9f9c':'#59899a';
  m.rings(ring(-.78,a,8.2),ring(1,a-.18,8.1),age<5?bronze:basalt,.16);
  m.rings(ring(1,a-.18,8.1),ring(1.55,a-.6,7.9),age<5?gilt:ivory,.14);
  m.rings(ring(1.55,a-1,7.65),ring(3.55,a-1.7,7),roof,.12);
  m.rings(ring(3.55,a-1.7,7),ring(3.95,a-2.2,6.55),age<5?copper:ink,.12);
  for (const side of [-1,1]) {
    const u=side*(a-4.8);
    m.beam(location(u-1.6,-7.55,2.6),location(u+1.6,-7.55,2.6),.45,bright,5);
    if(level>1){
      const [x,y]=location(side*(a-2.6),-.45,0);
      m.column(x,y,2.3,2.15,1.7,2.65,ink,6);
      m.column(x,y,4.95,1.7,1.7,.85,bright,6,'glow');
      m.column(x,y,5.8,1.95,1.27,level===3?3.1:1.05,level===3?gilt:ivory,6);
      if(level===3)m.column(x,y,8.9,.85,.45,1.05,bright,6,'glow');
    }
  }
  for(let i=0;i<3;i++) {
    const step=9.35-i*.7;
    const edge=z=>[[-3.4,-step],[3.4,-step],[3.4,-step+1.45],[-3.4,-step+1.45]].map(([x,y])=>location(x,y,z));
    m.rings(edge(i*1.19-.6),edge(i*1.19+.69),i===2?ivory:roof,.1);
  }
}

// Faceted pendant and lightning terminals, with a contrasting shadow side.
function gem(m, center, width, height, colors) {
  const [u,v,z]=center, peak=location(u,v,z+height), foot=location(u,v,z-height);
  const vertices=Array.from({length:8},(_,i)=>location(u+width*Math.sin(tau*i/8),v-width*Math.cos(tau*i/8),z));
  for(let i=0;i<8;i++) {
    const a=vertices[i],b=vertices[(i+1)%8];
    m.face([a,b,peak],colors[i<4?1:0],.09);
    m.face([a,foot,b],colors[i<4?2:1],.09);
  }
}

function beacon(m,age,level) {
  const historic=age<5, near=age===5;
  const frame=historic?'#9d4329':near?'#396770':'#535391';
  const trim=level===3?gilt:ivory;
  disc(m,3.9,8.4,1.5,trim,7.4);
  disc(m,5.4,6.9,11.8,frame,4.65);
  disc(m,17.2,5.1,1.9,ink,7.4);
  disc(m,19.1,7.8,1.25,trim);
  for(const side of [-1,1]){
    m.beam(location(side*6,-3,6),location(side*4,-2.8,17.6),.9,trim,6);
    m.beam(location(side*3,-5.9,7),location(side*1.9,-4.5,16.6),.47,light.beacon,5);
  }
  // An amber lantern inside two concentric, tilted astronomical circles.
  const at=(t,r,d=0)=>location(Math.cos(t)*r,d+Math.sin(t)*r*.15,27.5+Math.sin(t)*r);
  for(const r of level>1?[10,8.25]:[8.25]){
    const n=16;
    for(let i=0;i<n;i++) {
      if(r===10 && (i===3||i===4||i===11||i===12))continue;
      const segment=t=>{
        const d=r===10?.51:1.27;
        return [at(t,r-d,-d),at(t,r-d,d),at(t,r+d,d),at(t,r+d,-d)];
      };
      m.rings(segment(i*tau/n),segment((i+1)*tau/n),r===10||i%4===0?gilt:frame,.04);
    }
  }
  disc(m,10.3,6.43,.95,frame);
  disc(m,11.25,6.32,.55,trim);
  for(const side of [-1,1]){
    m.beam(location(0,0,19),location(side*7.9,0,27.5),.73,gilt,5);
    m.beam(location(side*7.8,.2,27.5),location(side*10.1,.2,27.5),1.6,trim,8);
  }
  m.beam(location(0,0,20),location(0,0,35),.64,gilt,6);
  gem(m,[0,-.9,27.5],4.3,5.9,['#fff6ac','#ffae36','#e85723']);
  m.glow?.(...location(0,-1,27.5),7.4,'#ff9f36',.48);
  if(level===3)gem(m,[0,1,36.9],1.7,2.3,['#fffbb8','#efa546','#dc5235']);
}

function tempest(m,age,level) {
  const frame=age===4?'#a84829':age===5?'#447672':'#32608d';
  const metal=age===6?'#a3d8ea':gilt;
  m.block(0,0,3.6,15,10,6.5,frame,.73,'stone');
  m.block(0,0,9.85,17.5,12.4,1.6,bronze,-.8);
  m.block(0,0,11.4,19.5,14,2.4,age===4?'#317872':basalt,2.15,'glaze');
  m.block(0,0,13.75,16,10,.95,metal);
  for (const side of [-1,1]) {
    const [x,y]=location(7.8*side,1,0);
    m.column(x,y,12.15,3.5,2.45,5,frame,8);
    m.column(x,y,17,2.2,1,14,ink,8);
    for(let j=0;j<level+2;j++){
      const z=17.1+j*(10.7/(level+2)),r=3.67-.18*j;
      m.column(x,y,z,r-.35,r,1.55,age===6?jade:copper,8);
      m.column(x,y,z+1.55,r,r-.28,.72,metal,8);
    }
    m.column(x,y,29,1.3,2.4,1.6,metal);
    gem(m,[side*7.8,1,33.6],2.59,4.5,['#eeffff','#74e8ff','#037aba']);
    m.glow?.(x,y,34,5.1,'#68eaff',.47);
  }
  for(const side of [-1,1]){
    m.beam([side*7,-4.6,4],[side*6.7,-4.44,10.5],.84,metal,6);
    m.front(side*3.08,-4.86,5.2,2.22,3.34,ink);
    m.front(side*3.08,-4.94,5.45,.81,2.66,'#ffbc67','glow');
  }
  m.beam(location(0,-3,16.5),location(0,-6,16.5),4.5,metal,10);
  m.beam(location(0,-6,16.5),location(0,-6.6,16.5),3.35,ink,10);
  gem(m,[0,-7,16.5],2.35,3.4,['#e6fff4','#49e3e6','#25979a']);
  if(level===3)gem(m,[0,0,22],1.6,4.3,['#cdf5ff','#55bce5','#25679a']);
}

function drone(m,age,level){
  const apron=age===6?'#387289':'#5d8183', light=age===6?'#6dffe6':'#ffb542';
  m.block(0,0,3.3,19,13,4.8,apron,1.1,'stone');
  m.block(0,0,8,21,14,1.55,ivory,.44);
  m.front(0,-6.67,4.2,13,2.8,ink);
  for(const x of [-5,0,5])m.front(x,-6.72,5,2.8,.85,light,'glow');
  disc(m,9.55,9.6,1.15,ink,10.8);
  disc(m,10.7,10.8,.65,light,10.2,'glow');
  disc(m,11.35,9.5,.42,apron);
  for(const side of [-1,1]){
    m.block(side*3.25,0,11.8,1.15,8,.19,ivory);
    const [x,y]=location(side*11.6,1.4,0);
    m.column(x,y,3.6,2,1.25,6,apron,6);
    m.column(x,y,9.6,1.4,.81,1.46,light,6,'glow');
  }
  m.block(0,0,11.8,6.4,1.15,.19,ivory);
  // Airfield control cabin on a single sculpted pillar.
  const [x,y]=location(-10,3.8,0);
  m.column(x,y,4,2.65,1.42,13,apron,6);
  m.column(x,y,16.5,2.7,4.2,2.4,ivory,8);
  m.column(x,y,18.9,4.2,4.4,3.21,age===6?'#4de2f6':'#218498',8,'glass');
  m.column(x,y,22.1,4.5,2.9,1.65,apron,8);
  m.column(x,y,23.75,.6,.37,4.15,gilt,5);
  m.column(x,y,27.9,.91,.51,.96,'#ffc454',6,'glow');
  if(level>1){
    const [a,b]=location(11,3,0);
    m.column(a,b,6,1.6,1,8,ink,6);
    for(let i=0;i<level-1;i++)m.column(a,b,13.8+2.2*i,2.65,1.8,2.27,i===0?apron:gilt,8);
  }
}

// The lens is a floating jade prism held between two curving gilded leaves.
function laser(m,age,level) {
  disc(m,3.9,9.85,2,ivory,8.4);
  disc(m,5.9,7.78,2.7,ink,6.8);
  disc(m,8.6,7.1,1.1,light.laser,7.1,'glow');
  disc(m,9.7,7.46,2.3,jade,5.8);
  const at=(u,v,z)=>location(u-2,v,z);
  m.beam(at(-1,0,9),at(-2,0,18),4.9,ivory,8);
  m.beam(at(-2,0,17.5),at(1.6,0,21.8),5.4,ink,8);
  for(const side of [-1,1]) {
    const y=side*3.8;
    m.beam(at(-2.8,y,18.14),at(-2.8,1.63*y,18.14),3.86,level===3?gilt:ivory,10);
    m.beam(at(-2.8,1.63*y,18.14),at(-2.8,1.76*y,18.14),2.66,ink,10);
    m.beam(at(-2.8,1.76*y,18.14),at(-2.8,1.89*y,18.14),1.58,light.laser,10);
    m.beam(at(-5,y,14),at(-4,y,21),1.93,jade,6);
    m.beam(at(-4,y,21),at(2.65,y,29.4),1.88,ivory,6);
    m.beam(at(2.65,y,29.4),at(8.2,y,31.7),1.38,level===3?gilt:'#90e4cb',6);
    if(level>1)m.beam(at(8.2,y,31.7),at(11,y*.58,31.9),.79,gilt,5);
    m.beam(at(2,y,28.5),at(3.5,y,29.8),1.98,gilt,6);
    m.beam(at(-3,y*1.33,21),at(2,y*1.33,27.3),.48,light.laser,5);
  }
  m.beam(at(-3,0,13),at(4,0,19),3.1,jade,6);
  m.beam(at(2,0,18),at(4,0,23),2.78,ivory,6);
  m.beam(at(1,0,21.8),at(7.55,0,27.15),2.31,'#30b5a2',6);
  gem(m,[9,0,29.5],3.92,5.1,['#f8ffda','#44fce2','#17b99e']);
  m.glow?.(...location(9,0,29.6),6.8,'#55ffce',.63);
  if(level===3) {
    for(const i of [0,1])m.beam(at(1+i*3,-1.6,11),at(7+i*3,-1.6,20+i),1.26,ivory,5);
  }
}

function pulse(m,age,level) {
  disc(m,3.7,9.95,2.7,ivory,8.66);
  disc(m,6.4,7.3,19.2,'#2d569c',2.7,'glaze');
  const n=level===1?2:3;
  for(let i=0;i<n;i++){
    const r=12.6-i*2.2, z=8.4+i*(11/(n-1));
    disc(m,z,r-2,1.18,ink,r);
    disc(m,z+1.18,r,1.04,light.pulse,r,'glow');
    disc(m,z+2.22,r+.4,1.4,level===3?gilt:ivory,r-.8);
    disc(m,z+3.62,r-.8,1.15,'#467baf',r-3.2,'glaze');
  }
  disc(m,24.1,4.25,1.15,ivory,2.7);
  disc(m,25.25,2.68,3.3,ink,.98);
  gem(m,[0,0,30.1],2.7,3.3,['#eafff5','#61dcff','#345fb7']);
  m.glow?.(0,0,30,5.2,'#389dff',.58);
}

function gravity(m,age,level) {
  const band=level===3?gilt:ivory;
  disc(m,3.8,9.38,2,'#6f5a98',8.7);
  disc(m,5.8,8.6,1.1,light.gravity,8.7,'glow');
  disc(m,6.9,9.2,2.2,band,7.61);
  disc(m,9.1,7.46,2.45,'#514273',5.7);
  for(const side of [-1,1]){
    const at=(x,z)=>location(x*side,2,z);
    const claw=[[5,7.8],[10.35,13.5],[12.4,21],[11,28.6],[7.88,34.2]];
    for(let i=0;i<4;i++){
      const a=claw[i],b=claw[i+1];
      const width=2.85-i*.51;
      const [x,y,z]=at(...a);
      m.column(x,y,z-.78,width+.08,width-.09,1.8,i===2?gilt:band,6);
      m.beam(at(...a),at(...b),width,i===3?gilt:band,6);
      m.beam(location(side*a[0],-.6,a[1]),location(side*b[0],-.6,b[1]),1.23-.22*i,'#6549a2',5);
    }
    if(level>=2)gem(m,[side*7.88,2,34.1],1.65,2.8,['#fff2fa','#ea96ff','#9c5ced']);
    m.column(side*3,0,11.1,1.68,.55,5.37,ink,5);
  }
  gem(m,[0,0,15],2.64,3.9,['#ffd3ff','#d283ff','#532bad']);
}

const shapes={beacon,tempest,drone,laser,pulse,gravity};
export function buildSpire(m,type,age,level=1){
  terrace(m,type,age,level);
  shapes[type](m,age,level);
}

function path(c,p,stroke,w,fill){
  c.beginPath();for(const [x,y] of p)c.lineTo(x,y);
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
}
function oval(c,x,y,r,h,fill,edge,w=.5,phase=0,sweep=tau){
  c.beginPath();c.ellipse(x,y,r,h,0,phase,phase+sweep);
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
}
function flare(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffffff');g.addColorStop(.18,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function sparkle(c,x,y,r){
  path(c,[[x-r,y],[x-r*.25,y-r*.22],[x,y-r*1.35],[x+r*.23,y-r*.21],[x+r,y],
    [x+r*.22,y+r*.19],[x,y+r*1.3],[x-r*.22,y+r*.23]],null,0,'#fffce2');
}

// A hovering mechanical swallow. Its feather-colored fuselage and propellers
// are also used for the small aircraft seen in the outbound flight animation.
export function droneCraft(c,x,y,size,angle,time){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  for(const side of [-1,1]){
    path(c,[[-2,0],[-5,side*5],[-2,side*7],[3,side*1.8]],ink,.9,ivory);
    path(c,[[-7,0],[-9,side*3],[-5,side*2],[-2,0]],ink,.67,gilt);
    c.save();c.translate(-2.1,side*5.7);c.scale(1,.62);
    oval(c,0,0,3.74,3.74,ink,'#94e1dd',.72);
    oval(c,0,0,2.52,2.52,'#4a7a89','#daf8ea',.58);
    c.rotate(time*17*side);
    path(c,[[-3.2,0],[3.2,0]],'#edffd8',.9);
    oval(c,0,0,.96,.96,gilt);
    c.restore();
  }
  path(c,[[-7,-1.3],[1,-2.8],[6,-2],[10,-.1],[6,2],[1,2.8],[-7,1.3]],ink,.8,ivory);
  path(c,[[-7,.3],[2,.74],[8,.38],[4,2.3],[-7,1.3]],null,0,'#66949e');
  oval(c,3.1,-.36,3.68,1.77,'#156384',ink,.46);
  oval(c,4.5,-.97,1.4,.49,'#92fff4');
  flare(c,-7,0,1.89,'#ffc353');
  c.restore();
}

export function spireEffects(c,type,age,level,time=0,radians=0,pitch){
  c.save();
  const p=Math.sin(time*3.2), tint=light[type];
  // Project the animated attachment points through the same camera as the mesh.
  const cos=Math.cos(radians);
  const anchor=(u,v,z)=>projectedPoint(...location(u,v,z),radians,pitch);
  const elevation=Number.isFinite(pitch)?Math.sin(pitch):.48;
  if(type==='beacon'){
    flare(c,...anchor(0,-.9,27.5),4.25+p,tint);
    for(const side of [-1,1]){
      const t=(time*.9)%1;
      c.save();c.globalAlpha*=1-t;
      oval(c,...anchor(0,0,27.5),(9.4+t*4)*(.22+.78*Math.abs(cos)),8.88+t*4,null,'#ffce6e',.9,side>0?-.54:Math.PI-.54,1.08);
      c.restore();
    }
  }else if(type==='tempest'){
    const q=Math.floor(time*12);
    const arc=[anchor(-7.8,1,33.6),anchor(-4.3,2,32-1.6*Math.sin(q)),anchor(-1.4,.1,35.5-p),
      anchor(1.3,1.6,31.7+.85*p),anchor(4.5,.1,34.9+Math.cos(q*2)),anchor(7.8,1,33.6)];
    path(c,arc,'#2bc2ffb0',2.1);path(c,arc,'#eaffff',.86);
    for(const side of [-1,1])sparkle(c,...anchor(side*7.8,1,33.6),1.77+side*.5*p);
  }else if(type==='drone'){
    const rise=.8*Math.sin(3.6*time);
    oval(c,...anchor(1,0,11.8),7-rise*.47,2.8,'#0a1c2f6e');
    flare(c,...anchor(-10,3.8,28.4),1.54+.75*p,'#ff8756');
    const yaw=radians+.67;
    droneCraft(c,...anchor(2+.7*Math.cos(time*2.5),0,20-rise),1.15,
      Math.atan2(-elevation*Math.sin(yaw),Math.cos(yaw))+.067*p,time);
  }else if(type==='laser'){
    const focus=anchor(9,0,29.5);
    flare(c,...focus,4.2+.65*p,tint);
    sparkle(c,...focus,2.56+.7*p);
  }else if(type==='pulse'){
    const t=(time*.9)%1;
    c.save();c.globalAlpha*=1-t;
    oval(c,...anchor(0,0,29.5+2.17*t),1.91+t*9.4,(.71+t*3.54)*elevation/.48,null,'#b8edff',1.12);
    c.restore();
    flare(c,...anchor(0,0,30.33),3.62+.61*p,tint);
    sparkle(c,...anchor(0,0,30.33),1.91+.51*p);
  }else if(type==='gravity'){
    c.translate(...anchor(0,0,25.5-.65*Math.sin(time*2.56)));c.rotate(-.37);
    const x=10.7,y=3.15,a=time*1.78;
    flare(c,0,0,10.5,'#8c43ff');
    oval(c,0,0,x,y,null,'#bd8cff',1.24,Math.PI,Math.PI);
    const glass=c.createRadialGradient(-2,-3,.15,0,0,7.15);
    glass.addColorStop(0,'#faf4ff');glass.addColorStop(.19,'#d884ff');
    glass.addColorStop(.49,'#8642e0');glass.addColorStop(.77,'#351857');glass.addColorStop(1,'#9d67fc');
    oval(c,0,0,6.35,6.35,glass,'#d1adff',.79);
    oval(c,0,0,x,y,null,'#d693ff',1.34,0,Math.PI);
    oval(c,0,0,x,y,null,'#fff6c3',1.02,.44,1.7);
    for(let i=0;i<level;i++){
      const angle=a+tau*i/level;
      const u=x*Math.cos(angle),v=y*Math.sin(angle);
      if(v>0||Math.abs(u)>6.1)flare(c,u,v,2.1,'#ffcbff');
    }
  }
  c.restore();
}
