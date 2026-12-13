// The foundries share a stone apron. Their crowns carry the color, silhouettes
// and animation a player needs to tell them apart at battlefield scale.
import {roof} from './models.mjs';

const TAU=Math.PI*2;
const gold='#f1b64d', ink='#273444', copper='#b96331';
const finishes=[
  ['#94623a','#fac065','#733f28','#e2a74a','#91422c'],
  ['#c4854e','#ebc889','#285655','#458980','#982d1a'],
  ['#91a1aa','#ced0bf','#333b50','#366378','#b43921'],
  ['#8a7f7f','#e9cf9c','#163f4f','#128681','#d54924'],
  ['#918379','#e6ceb0','#622126','#df8a20','#cd3420'],
  ['#738991','#cfddd2','#263755','#477e85','#c6552b'],
  ['#344764','#dcf3ee','#1f2b4e','#228392','#6464cb']
];

function materials(age){
  const [wall,rim,frame,tile,silk]=finishes[age];
  return {wall,rim,frame,tile,silk,edge:age===6?'#62fded':age===5?'#ffbe55':gold,
    light:age===6?'#6dffff':age===5?'#d3f9ff':'#ffcc63',
    finish:age<2?'plank':age<5?'stone':'glass'};
}

// Faceted jewels use separate colors per cut to keep a bright edge even on
// faces pointing away from the sun.
function gem(m,x,y,z,r,h,lean,colors,ends=false){
  const ring=(dz,scale)=>Array.from({length:6},(_,i)=>{
    const t=TAU*(i+.06)/6;
    return [x+lean*dz+r*scale*Math.cos(t),y+r*scale*Math.sin(t),z+h*dz];
  });
  const a=ring(ends?.27:0,.89),b=ring(.69,1),tip=[x+lean,y,z+h];
  for(let i=0;i<6;i++){
    const j=(i+1)%6;
    m.face([a[i],a[j],b[j],b[i]],colors[i%3],.08);
    m.face([b[i],b[j],tip],colors[(i+2)%3],.06);
    if(h>8){
      const edge=b[i].map((n,k)=>n*.84+b[j][k]*.16);
      m.face([a[i],edge,b[i]],colors[2],.03,.04,false,'glow');
    }
    if(ends)m.face([[x,y,z],a[j],a[i]],colors[(i+1)%3],.04,0,true);
  }
}

function apron(m,p,age,level,tall){
  const r=tall?11.7:13.9;
  m.column(0,0,-1.95,r+.5,r,2.25,p.frame,8,p.finish);
  m.column(0,0,.15,r,r-.5,1.35,p.rim,8,p.finish);
  m.column(0,0,1.44,r-1.7,r-1.7,.4,age<2?'#95643e':p.wall,8,p.finish);
  // Break up the footprint with shallow worn steps and flanking stelae.
  for(let i=0;i<3;i++)m.block(0,-r+.9+i,-1.85,6.9-i*.7,2.6,1.1+i*1.13,
    i===1?p.wall:p.rim,.18,p.finish);
  for(const side of [-1,1]){
    const x=side*(r-5),y=-r*.60;
    if(level>=2){
      m.column(x,y,1.5,1.9,1.52,4.2,p.frame,6);
      m.column(x,y,4.5,1.73,1.73,1.72,p.light,6,'glow');
      m.column(x,y,6.21,2.24,.46,1.58,p.tile,6,'glaze');
      m.column(x,y,7.8,.59,.14,1.06,p.edge,6);
      if(age===3||age===6)m.glow(x,y-.7,5.4,3.55,p.light,.66);
    }else m.column(x,y,1.2,1.15,.8,1.5,p.rim,6);
    if(level>=3){
      const bx=side*(r-2), by=3.2, color=age===6?p.light:p.silk;
      // Two long silk streamers drape from the workshop's outer posts.
      m.column(bx,by,1.45,.47,.37,15.9,p.frame,6);
      m.column(bx,by,17.35,.93,.14,1.75,p.edge,6);
      const a=[bx,by,16.3], b=[bx+side*4,by-.65,16.95];
      const c=[b[0]+side*1,b[1]-1.8,11.8], d=[bx,by-.5,11.3];
      m.face([a,b,c,d],color,.14,0,true,'plank');
      m.face([d,c,[c[0]+side*.9,c[1]-.1,8]],color,.14,0,true);
      m.beam(a,b,.42,p.edge);m.beam(c,d,.35,p.edge);
    }
  }
}

function shrine(m,p,age,level,top,round){
  const h=top-2.7;
  if(age===0){
    for(const x of [-6,6])for(const y of [-5,5]){
      m.beam([x,y,1.45],[x*.73,y*.78,h],1.45,p.frame,7);
      m.beam([x,y,2.4],[-x*.73,y*.78,h-.6],.86,p.wall);
      m.column(x*.76,y*.8,h-2.5,1.64,1.64,1.1,p.rim,6);
    }
    m.block(0,0,h-1,15,12,1.5,p.wall,0,'plank');
    roof(m,0,0,h-.4,19,15,2.7,p.tile,{thatched:true,curve:.2,edge:p.wall});
  }else if(age>=5||round){
    m.column(0,0,1.6,9.4,8.4,h-1.6,p.wall,8,p.finish);
    m.column(0,0,2,9.5,9.5,1.15,p.frame,8);
    m.column(0,0,h-2.4,8.95,9,1,p.frame,8);
    for(let i=0;i<8;i++){
      const a=TAU*(i+.5)/8;
      m.beam([Math.cos(a)*9.2,Math.sin(a)*9.2,2.4],
        [Math.cos(a)*8.7,Math.sin(a)*8.7,h],.78,age===6?p.edge:p.rim);
    }
    if(h>6)for(const x of [-2,0,2]){
      m.front(x,-8.5,3.2,.97,h-5.15,p.frame);
      m.front(x,-8.6,3.4,.5,h-5.6,p.light,'glow');
    }
    m.column(0,0,h-.8,8.6,11.1,1.9,p.tile,8,'glaze');
    m.column(0,0,h+1.1,11.3,11.3,.7,p.edge,8,age===6?'glow':null);
  }else{
    m.block(0,0,1.4,15.6,12,h-1.25,p.wall,.6,p.finish);
    m.front(0,-6.1,1.6,4.4,h-2,ink);
    for(const x of [-6.7,-2.6,2.6,6.7]){
      m.column(x,-5.87,1.34,.8,.66,h-1,p.silk,6);
      m.column(x,-5.87,h-1.65,1.03,1.17,1.08,p.edge,6);
    }
    for(const y of [-3,0,3])m.side(7.7,y,2.9,1.32,h-4.1,p.frame);
    for(const x of [-4.7,4.7])m.front(x,-6.1,3.1,1.7,h-4.6,p.light,'glow');
    m.block(0,0,h-1.4,17.7,13.8,1.27,p.frame);
    roof(m,0,0,h-.4,21,15,3.45,p.tile,{curve:1.02,edge:p.edge});
  }
  m.column(0,0,top-2.05,6.7,6.9,2.3,p.frame,8);
  m.column(0,0,top-.4,7.2,7.35,.66,p.edge,8);
}

function fire(m,p,age,level){
  shrine(m,p,age,level,13,false);
  m.column(0,0,13.25,5.6,9.4,4.1,age===6?'#722d5d':'#9d3824',10,'glaze');
  m.column(0,0,16.65,9.5,9.9,1.02,gold,10);
  m.column(0,0,17.68,9.32,9.2,.52,'#ff6732',10,'glow');
  for(let i=0;i<10;i++){
    const a=TAU*i/10;
    const point=(angle,r,z)=>[Math.cos(angle)*r,Math.sin(angle)*r,z];
    const root=point(a,5.9,13),l=point(a-.26,9.1,15.4),r=point(a+.26,9.1,15.4);
    const peak=point(a,level===3?12.15:11.45,18.2+level*.65);
    const fold=point(a,9.74,15.55);
    m.face([root,l,peak,fold],copper,.12,0,true);
    m.face([root,fold,peak,r],gold,.12,0,true);
  }
  m.glow(0,-2,18.8,11.7,'#ff5e1b',.7);
}

const ice=['#448cdf','#71eaf5','#efffff'];
function frost(m,p,age,level){
  const q={...p,tile:age===0?p.tile:'#1766a1',edge:'#81f1ff'};
  shrine(m,q,age,level,12,false);
  m.column(0,0,12,7.6,9.6,1.25,'#679ac9',8,'glass');
  m.column(0,0,13,9.6,9.65,.9,'#caefff',8,'glow');
  gem(m,0,1,13.4,5,16.5+level*2,-1,ice);
  gem(m,-5,0,13.3,3.5,11+level*.8,-5.3,ice);
  gem(m,5,-1,13.25,3.4,13+level*.87,4.6,ice);
  gem(m,-.4,-4.5,13.3,2.95,8+level*1.5,2.3,ice);
  for(const x of [-1,1])if(level>1)
    gem(m,x*8,-2,1.7,2.2,7.2+level,x*2.5,ice);
  m.glow(0,-3,17.1,11.3,'#46ecff',.67);
}

function sunwheel(m,x,y,z,r,p){
  const spoke=(a,radius,d)=>[x+radius*Math.cos(a),y+d,z+radius*Math.sin(a)];
  for(let i=0;i<10;i++){
    const a=i*TAU/10,b=(i+1)*TAU/10;
    m.beam(spoke(a,r,0),spoke(b,r,0),.71,p.edge);
    if(i%2)m.beam([x,y,z],spoke(a,r,0),.59,p.silk);
  }
  m.beam([x,y+1,z],[x,y-1,z],r*.40,p.frame,8);
  m.beam([x,y-1,z],[x,y-1.54,z],r*.25,p.edge,8);
}

function artillery(m,p,age,level){
  if(age<=2){
    m.block(0,0,2.5,18.8,10.5,2.7,p.wall,.25,'plank');
    for(const x of [-6.8,6.8])sunwheel(m,x,-5.7,4.65,3.3,p);
    // A temple cradle holds a floating mountain stone.
    for(const x of [-1,1]) {
      const joint=[x*7,1,15.3];
      m.beam([x*4,-4,5],joint,1.65,p.frame,6);
      m.beam([x*8.2,3,5],joint,1.6,p.wall,6);
      m.beam(joint,[x*9.5,1.1,20.6],1.11,p.rim,6);
      m.column(x*7,1,14.5,2.23,2.3,1.7,p.edge,8);
    }
    m.column(0,0,9.5,3,7.8,4.6,p.silk,8);
    m.column(0,0,13.86,8.1,8.1,.87,p.edge,8);
    m.column(0,0,14.8,4.3,6+level*.24,5.1,'#5a646e',7,'stone');
    m.column(0,0,19.9,6+level*.24,2.7,4.6+level*.55,'#8a9899',7,'stone');
    for(const x of [-1,1])m.beam([x*2.2,-5.7,18.9],[x*.3,-4.8,16],.52,p.edge);
  }else{
    shrine(m,p,age,level,9,true);
    // The gilded eye of a guardian lion.
    const dark=age===6?'#304280':'#24485a',eye=age===6?'#69fff7':'#ff8331';
    m.column(0,0,9.3,7.6,6.1,4.3,p.silk,10,'glaze');
    m.column(0,0,13.5,6.8,4.2,5.5,dark,10);
    for(const side of [-1,1]){
      m.column(-1+side*5,2,14,3,1.3,5.3,p.edge,6);
      m.column(-1+side*6,1.9,19,1.7,.26,4.3,p.edge,6);
    }
    const center=[7.7,-3.9,20.1];
    m.beam([-1.2,1.4,12.7],center,6.3,dark,10);
    m.beam([5.8,-2.73,18.7],center,6.71,p.edge,10);
    m.beam(center,[8.32,-4.25,20.6],5.15,ink,10);
    m.beam([8.3,-4.25,20.59],[8.58,-4.41,20.84],3.24,eye,10);
    m.glow(8.63,-4.48,20.89,5.5,eye,.76);
    sunwheel(m,-3,-6,12.4,3.6,p);
  }
}

const amber=['#e77225','#ffbf43','#fff2a3'];
const jade=['#13898d','#52e8bc','#d4ffe0'];
function ballista(m,p,age,level){
  shrine(m,p,age,level,9,true);
  // Paired swept wings and a long central jade crest.
  const plumage=age===6?'#5677da':'#159486';
  m.column(0,0,9,6,4,4.55,p.silk,8);
  for(const side of [-1,1]){
    const root=[0,0,15.9], outer=[side*17.7,side*.3,side<0?10.8:20.2];
    const upper=[side*9,0,19.6], lower=[side*9,-1.2,13.5];
    m.face([root,upper,outer,lower],plumage,.1,0,true,'glaze');
    m.beam(root,upper,1.27,p.edge,6);
    m.beam(upper,outer,1.33,p.edge,6);
    m.beam(outer,[0,-5,10],.34,p.rim);
    for(let i=0;i<3;i++){
      const x=side*(6+i*2.4),z=15+i*side*.92;
      m.beam([x,-1.22,z],[x+side*2,-.72,z+2.03],.58,plumage);
    }
  }
  m.beam([-5.5,-4,10],[8.3,1,21],2.4,p.frame,7);
  m.beam([-5,-5,12],[9,0,23],.97,p.edge,6);
  gem(m,5.6,0,19,3.1,12,8.3,age===6?ice:jade,true);
  m.glow(9.6,0,25.3,5.2,'#38f0bd',.47);
}

function volley(m,p,age,level){
  shrine(m,p,age,level,11,false);
  // A peacock fan opens by one additional pair at the final upgrade.
  const n=level===3?7:5;
  for(let i=0;i<n;i++){
    const u=i/(n-1)*2-1;
    const x=14*u,y=4.7*u+1,z=31.3-6.1*u*u+level*.47;
    m.beam([u*4,1,14],[x,y,z],1.07,p.frame,6);
    m.beam([u*9,3*u+1,21.4-2*u*u],[x-.65*u,y,z],.74,p.edge,6);
    gem(m,x-u*1.7,y,z-1.8,2.33,7,u*3.5,age<5?amber:ice,true);
  }
  m.column(0,0,11,5,9.5,7.7,p.silk,10,'glaze');
  m.column(0,0,12.5,6.6,6.96,1.12,p.edge,10);
  m.column(0,0,17.4,9.2,9.75,1.45,p.edge,10);
  gem(m,1,-7.7,12.8,1.86,6.8,0,age===6?ice:jade,true);
}

function repeater(m,p,age,level){
  shrine(m,p,age,level,11,false);
  const glow=age===6?'#b49bff':'#ffda68';
  m.column(0,0,11,6,6.5,3,p.frame,8);
  m.block(-1,0,13,11,10,6.7,p.silk,.95,'glaze');
  m.block(-1,0,18.7,10.6,9.73,1,p.edge);
  // A three-note chime with staggered glowing ends.
  for(let i=0;i<3;i++){
    const a=[-8.8,i*4.6-6,16+i*1.5];
    const b=[13.7-i, i*4.6-4.8,23.7+i*2.6];
    const lerp=t=>a.map((v,k)=>v+t*(b[k]-v));
    m.beam(a,b,2.18,p.frame,8);
    m.beam(lerp(.14),lerp(.22),2.49,p.edge,8);
    m.beam(lerp(.71),lerp(.86),2.47,p.edge,8);
    m.beam(lerp(.96),lerp(1.03),2.23,glow,8);
    m.glow(...b,3.3,glow,.53);
  }
  sunwheel(m,-4,-7,14.9,4.23,p);
}

const workshops={artillery,fire,frost,ballista,volley,repeater};
export function buildWorkshop(m,type,age,level){
  const p=materials(age);
  apron(m,p,age,level,type==='fire'||type==='frost');
  workshops[type](m,p,age,level);
}

function flame(c,x,y,width,height,bend,color){
  c.beginPath();c.moveTo(x,y);
  c.bezierCurveTo(x-width,y+1.5,x-width*.88,y-height*.33,x+bend,y-height);
  c.bezierCurveTo(x+bend*.7,y-height*.44,x+width,y-height*.31,x+width*.52,y-height*.13);
  c.quadraticCurveTo(x+width*.33,y+.24,x,y);
  c.fillStyle=color;c.fill();
}
function glint(c,x,y,r,color){
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+.21*r,y-.17*r);
  c.lineTo(x+.81*r,y);c.lineTo(x+.21*r,y+.17*r);
  c.lineTo(x,y+r);c.lineTo(x-.21*r,y+.17*r);
  c.lineTo(x-.81*r,y);c.lineTo(x-.21*r,y-.17*r);
  c.closePath();c.fillStyle=color;c.fill();
}

// Match the mesh camera so glints stay on their crystals as the gallery turns.
// Flames stay vertical, with their roots attached to the bronze bowl.
export function workshopEffects(c,type,age,level,time,radians=0){
  if(type!=='fire'&&type!=='frost')return;
  c.save();
  const cs=Math.cos(radians),sn=Math.sin(radians);
  function project(x,y,z){
    const u=x*cs-y*sn,v=x*sn+y*cs;
    return [.87*u+.49*v,.235*u-.418*v-.877*z];
  }
  if(type==='fire'){
    const sway=Math.sin(time*4.3)*1.88,flare=level*.7+Math.sin(time*6.2);
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      const [x,y]=project(4.2*Math.cos(a),4.2*Math.sin(a),18.45);
      flame(c,x,y,5.65,9.8+flare+Math.sin(time*4.7+i),x*.81+sway*.5,'#ed3c14');
    }
    flame(c,-.65,-15.1,8.6,14+flare,sway+1.2,'#f95618');
    flame(c,-1.8,-14.4,5.45,8.2+flare,-2.1+sway*.6,'#ffb816');
    flame(c,1,-14.6,5.6,10.6+flare,sway+1,'#ffd035');
    flame(c,0,-14.2,3.5,6.4+flare*.7,sway-.44,'#fff8bc');
    const opacity=c.globalAlpha;
    for(let i=0;i<5;i++){
      const f=(time*.75+i*.237)%1;
      c.globalAlpha=opacity*(1-f);
      const a=i*TAU/5+4.5*f;
      glint(c,...project(Math.cos(a)*5,Math.sin(a)*5,23+14*f),1.01,'#fff6a3');
    }
  }else{
    const t=time*3.4;
    glint(c,...project(-1,1,29.9+level*2),(1.1+.9*Math.sin(t))*1.21,'#fffefd');
    glint(c,...project(9.6,-1,26.25+level*.87),.86+.71*Math.sin(t+3.2),'#fffefd');
    const opacity=c.globalAlpha;
    for(let i=0;i<3;i++){
      const a=time*.86+i*TAU/3;
      c.globalAlpha=opacity*(.72+.21*Math.sin(t+i));
      glint(c,...project(11*Math.cos(a),11*Math.sin(a),22),1.13,'#b8f9ff');
    }
  }
  c.restore();
}
