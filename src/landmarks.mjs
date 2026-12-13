// Small city landmarks, painted once onto the terrain before the era haze.
function start(c,x,y,s,tilt=.16){
  c.save();c.transform(s,s*tilt,0,s,x,y);
}
function ramp(c,x,y,u,v,...stops){
  const g=c.createLinearGradient(x,y,u,v);
  stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
  return g;
}
function face(c,points,fill,width=0){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  if(width){c.lineWidth=width;c.strokeStyle=fill;c.stroke();}
  else {c.closePath();c.fillStyle=fill;c.fill();}
}
function oval(c,x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function block(c,x,y,w,h,depth,front,side,cap){
  const l=x-w/2,r=x+w/2,t=y-h,d=depth*.62;
  c.fillStyle=front;c.fillRect(l,t,w,h);
  face(c,[[r-.3,y],[r+depth,y-d],[r+depth,t-d],[r-.3,t]],side);
  face(c,[[l,t],[l+depth,t-d],[r+depth,t-d],[r,t]],cap);
  face(c,[[l,t],[r,t],[r+depth,t-d]],'#fff1caad',.78);
}
function shadow(c,w,h){
  oval(c,h*.23,1,w*.56+h*.15,w*.1+1,'#12303138');
  oval(c,0,0,w*.51,w*.09+1,'#16203654');
}

export function boat(c,x,y,s,sail,era){
  start(c,x,y,s,-.06);
  const red=era===4||x%3===0;
  oval(c,0,2,23,3,'#11213d72');
  for(const [u,v,w] of [[-22,1,8],[-9,5,7],[3,6,11],[18,2,5],[8,9,3]])
    oval(c,u,v,w,.7,'#a1efeca3');
  face(c,[[-22,-5],[-6,-3],[18,-5],[23,-7],[16,0],[1,2],[-11,1]],'#d29455');
  const rail=[[-22,-5],[-11,-2],[8,-2],[23,-7]];
  face(c,[...rail,[16,1],[8,3],[-11,3],[-17,1]],ramp(c,-12,-4,13,2,'#b56535','#74372a','#321d28'));
  face(c,rail,'#ffc570',1.1);
  face(c,[[-13,0],[-5,1],[9,1],[16,-1]],'#ec8649',.95);
  if(sail){
    face(c,[[0,-3],[0,-32]],'#492c23',1.8);
    face(c,[[0,-31],[-9,-29],[-5,-27],[0,-28]],'#e35531');
    const ribs=[[2,-29,9,-25],[1,-24,12,-21],[1,-19,14,-17],[1,-14,14,-13],[1,-10,13,-9],[1,-6,10,-6]];
    face(c,[[2,-29],...ribs.map(([,,u,v])=>[u,v]),[1,-6]],ramp(c,0,0,14,0,
      ...(red?['#b54925','#ff9c4a','#ad4022']:['#cc8d4d','#ffe8a0','#e3a355'])));
    for(const [l,t,r,b] of ribs)face(c,[[l,t],[r,b]],'#8a492d',.85);
  }else{
    face(c,[[7,-7],[21,3]],'#eab87b',1.35);
    oval(c,21,3,3,.83,'#e7a967');
  }
  const a=sail?-9:-3;
  face(c,[[a-6,-3],[a-5,-8],[a-2,-10],[a+5,-10],[a+8,-7],[a+8,-3]],
    ramp(c,0,-10,0,-3,'#ffdb91','#ba7140','#613b30'));
  for(const dx of [-2,2])face(c,[[a+dx,-10],[a+dx+2,-7],[a+dx+2,-3]],'#714128',.9);
  oval(c,a+6,-5.3,2.1,2.7,'#321c2a');oval(c,a+6,-5,1,1.5,'#ffd661');
  c.restore();
}
export function lotus(c,x,y,s,era){
  start(c,x,y,s,0);
  for(const [a,b,r] of [[-7,1,5],[8,-2,4],[-2,-4,3],[3,3,5.3]]){
    oval(c,a,b+1,r+.6,r*.53,'#14364575');
    oval(c,a,b,r,r*.46,era===2?'#bedde3':'#367363');
    oval(c,a-.4,b-.55,r*.94,r*.36,era===2?'#edfaff':'#84b945');
    face(c,[[a,b],[a+r*.84,b-1.3]],'#d7eb80',.84);
  }
  if(era!==2){
    face(c,[[0,1],[0,-4]],'#508347',1);
    for(const u of [-4,4,0])face(c,[[-2,-3],[u,u?-7:-10],[2,-3],[0,-2]],u?'#fb6480':'#ffc6c5');
    oval(c,0,-3,1.7,1,'#ffe870');
  }
  c.restore();
}

// Successive rows follow the contour of the bank. Stepped soil and water
// surfaces give both hillside fields and flooded rice plots a visible edge.
function fields(c,x,y,s,era,wet,alternate){
  start(c,x,y,s,wet?-.14:.13);
  const snow=era===2,ripe=alternate||era===1||era===4;
  const [edge,soil,sun,shade,leaf,tip]=snow?
    ['#d7edff','#678798','#e1f3fa','#73a3c2','#6e8992','#f4ffff']:ripe?
    ['#d79739','#925434','#fff073','#cb7321','#9c5a25','#ffed8b']:
    ['#adac4d','#715937','#d5e675','#619440','#426735','#d7e967'];
  const water=ramp(c,-18,-9,12,14,'#a8ded1','#64a68f','#3b867a');
  const crop=ramp(c,-25,-9,25,10,sun,shade);
  const bend=(x%7-3)*.85;
  oval(c,4,3,30,11,'#22362b35');
  for(let i=0;i<3;i++){
    const u=(i-1)*(wet?-6:3),v=i*8-6;
    const contour=[[-26+i,-2],[-17,1],[-6,2+bend],[7,1],[23-i,-5]].map(([a,b])=>[u+a,v+(wet?0:b)]);
    const back=contour.map(([a,b])=>[a+(wet?6:2),b-7]);
    const top=[...back,...[...contour].reverse()];
    face(c,top.map(([a,b])=>[a+1,b+3]),soil);
    face(c,top,wet&&!snow?water:crop);
    face(c,[back[0],...contour,back[4]],soil,1.6);
    face(c,contour,edge,2.8);
    face(c,contour,snow?tip:sun,1);
    if(wet)face(c,[back[2],contour[2]],edge,2);
    for(let j=0;j<4;j++){
      const [a,b]=contour[j],[d,e]=contour[j+1];
      for(let t=.15;t<1;t+=wet?.48:.3){
        const sway=Math.sin(i*7+j*13+17*t+x),h=3.3+sway;
        const fx=a+(d-a)*t+(wet?3:1)+sway*.74,fy=b+(e-b)*t-2.8;
        face(c,[[fx-2,fy-h*.71],[fx,fy],[fx+1.2,fy-h]],leaf,1.25);
        face(c,[[fx-1.2,fy-.6],[fx-.8+sway,fy-h-.5]],tip,1.25);
        if(wet)oval(c,fx+1,fy,1.9,.47,'#c2f3dcaa');
      }
    }
  }
  c.restore();
}
export function terrace(c,x,y,s,alternate,era){fields(c,x,y,s,era,false,alternate);}
export function paddies(c,x,y,s,unused,era){fields(c,x,y,s,era,true,false);}

// A shared set of joinery, glazed roofs and wall sections keeps the capital,
// rural houses and lakeside pagodas at the same miniature scale.
const cottage={roof:'#be7b38',shade:'#723d27',wood:'#81502e',trim:'#ffda7a'};
function pavilion(c,x,y,w,h,p,era){
  const snow=era===2, rustic=p===cottage, night=era===3||era===6;
  const t=y-h,r=w*.5,d=w*.22+1,gold=era===6?'#7afffb':'#ffcf6a';
  block(c,x-1,y,w*.68,h,4,rustic?'#e8bb72':p.wood,'#472336','#ffcf76');
  block(c,x-1,y-1,w*.53,h-2,1,
    ramp(c,0,t,0,y,'#562736',night?'#fff582':'#ffc160','#d37638'),'#763e30','#632531');
  for(const k of [-3,-1,1,3])face(c,[[x-1+k*w*.097,y],[x-1+k*w*.097,t]],'#6c281f',1.45);
  face(c,[[x-w*.39,y],[x+w*.35,y],[x+w*.5,y-2.8]],p.trim,1.5);
  const eave=[[x-r,t-2],[x-r*.66,t],[x,t+.74],[x+r*.7,t],[x+r,t-3]];
  const ridge=[[x-r*.4,t-d-1],[x+r*.34,t-d]];
  face(c,eave,'#3c2130',3.1);
  face(c,[...eave,...[...ridge].reverse()],ramp(c,x-r,t-d,x+r,t,
    ...(snow?['#ffffff','#c4e5f6','#7392b3']:['#ffcf8b',p.roof,p.shade])));
  face(c,[ridge[1],...eave.slice(3),[x+r*.56,t-d]],snow?'#94aec9':'#20223983');
  for(let k=-3;k<=3;k++)face(c,[[x+k*r*.11,t-d],[x+k*r*.23,t]],'#fff4c458',.75);
  face(c,eave,snow?'#eefbff':gold,.92);
  face(c,[[x-r*.54,t-d-2],...ridge,[x+r*.5,t-d-2]],'#392635',2.4);
  face(c,ridge,snow?'#ffffff':gold,1.25);
}
export function fieldHouse(c,x,y,s,unused,era){
  start(c,x,y,s);
  shadow(c,29,19);
  block(c,x%2?10:-13,1,6,5,4,'#c68b4d','#644024','#ffcf75');
  pavilion(c,-1,0,28,10,cottage,era);
  c.fillStyle='#4d2526';c.fillRect(-4,-6,4,6);
  c.restore();
}
export function pagoda(c,x,y,s,p,era){
  start(c,x,y,s,.1);
  shadow(c,32,45);
  block(c,-2,2,27,4,6,'#b99870','#63545a','#f7d494');
  for(let i=0;i<5;i++)pavilion(c,0,-2-i*8,35-4*i,5.8,p,era);
  face(c,[[0,-45],[0,-56]],'#583637',1.7);
  for(let i=0;i<3;i++)oval(c,0,-48-i*3,2.4-i*.63,1.3,'#ffd368');
  c.restore();
}
function rampart(c,x,y,w,h,era){
  const l=x-w/2,r=x+w/2,top=y-h,snow=era===2;
  const faceColor=ramp(c,l,top,r,y,snow?'#b4cfdf':'#c5b19b','#696478');
  const cap=snow?'#f3fcff':'#f2ce9d';
  block(c,x,y,w,h,4,faceColor,'#4b4050',cap);
  for(let i=1;i<h/3;i++){
    const v=y-3*i;
    face(c,[[l,v],[r,v]],'#392e3e55',.72);
    for(let a=l+3+(i%2)*3;a<r;a+=6)face(c,[[a,v],[a,v+3]],'#392e3e58',.7);
  }
  for(let a=l+2;a<r;a+=6)block(c,a,top,3.4,2.8,1.5,faceColor,'#5c5661',cap);
}
export function cityWall(c,x,y,s,p,roof=false,era){
  start(c,x,y,s,.1);
  shadow(c,64,24);
  rampart(c,0,0,59,10,era);
  for(const u of [-28,26])rampart(c,u,1,9,15,era);
  rampart(c,-2,1,17,13,era);
  face(c,[[-6,1],[-6,-5],[-4,-8],[0,-8],[2,-5],[2,1]],'#382336');
  face(c,[[-4,1],[-4,-4],[-2,-6],[0,-5],[1,1]],'#934830');
  if(roof)pavilion(c,0,-13,26,7,p,era);
  c.restore();
}
export function courtyard(c,x,y,s,p,era){
  start(c,x,y,s);
  shadow(c,59,24);
  block(c,-5,5,52,2,13,'#995330','#743739',era===2?'#d2ebf5':'#d1a967');
  for(let i=0;i<3;i++)block(c,0,4-i*4,7,1,3,'#a87f61','#8a6156','#ffe1ab');
  pavilion(c,1,-8,29,10,p,era);
  for(const u of [-20,20]){
    pavilion(c,u,-2,19,7,p,era);
    block(c,u,4,17,6,2,'#b13a27','#632039',p.shade);
    face(c,[[u-9,-3],[u+9,-3]],era===2?'#eefaff':'#ffc86e',1);
  }
  pavilion(c,-1,5,15,7,p,era);
  c.restore();
}
