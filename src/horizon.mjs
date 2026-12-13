// The pass beyond the far edge of the playable board. The mountain profiles
// stay fixed in each city as the season, settlement and light change.
const passes={
  // seed, opening between ranges, architecture, steepness, water
  jinzhou:[311,465,706,1.04,true],
  xian:[281,372,642,.77,false],
  chengdu:[173,630,343,1.13,false],
  hangzhou:[511,415,713,.8,true],
  nanjing:[689,580,305,.84,true],
  beijing:[863,512,736,1,false]
};
const light=[
  // zenith, haze, sun, distant peaks, middle, pine ridge, shore, reflection
  ['#53a2c2','#fff2bc','#fffdeb','#80a7af','#4d8288','#2c5b5d','#659673','#ffdf8b'],
  ['#c08869','#ffdb99','#fff5c2','#ce8670','#98645d','#693f3a','#ae7841','#ffb857'],
  ['#5c8ac6','#ffecde','#fffdf4','#99b8dc','#5478a3','#355578','#b4d7e6','#fff5d4'],
  ['#11183e','#a8768b','#fff5ce','#585282','#2e4167','#182949','#285365','#ffac67'],
  ['#ad475f','#ffc069','#fff6b5','#c4665b','#844451','#4c2d43','#955449','#ff8c4a'],
  ['#328fbc','#feedca','#fff9df','#91b3c8','#4f829b','#245869','#488873','#ffdda2'],
  ['#100f36','#5184b1','#b6ffff','#454381','#293568','#161e45','#214363','#70f8ff']
];
const tau=Math.PI*2;
function seeded(n){return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);}
function fill(c,t,x,y,w,h){c.fillStyle=t;c.fillRect(x,y,w,h);}
function path(c,points,tint,w){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  if(w){c.strokeStyle=tint;c.lineWidth=w;c.stroke();}
  else{c.closePath();c.fillStyle=tint;c.fill();}
}
function oval(c,x,y,w,h,tint){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=tint;c.fill();
}
function fade(c,y,b,...colors){
  const g=c.createLinearGradient(0,y,0,b);
  colors.forEach((t,i)=>g.addColorStop(i/(colors.length-1),t));
  return g;
}
function glow(c,x,y,r,tint){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint+'dc');g.addColorStop(.33,tint+'62');g.addColorStop(1,tint+'00');
  fill(c,g,x-r,y-r,r*2,r*2);
}

function sky(c,s){
  const {era,h,p,pass,rand,k,night}=s,y=h*.258;
  fill(c,fade(c,0,h*.57,p[0],p[1]),0,0,1000,h+3);
  if(era===6){
    for(let i=0;i<3;++i){
      const points=[];
      for(let x=0;x<=1000;x+=8)points.push([x,(.22+.12*Math.sin(x*.011+i*.83)+.05*Math.cos(x*.021)+i*.054)*h]);
      path(c,[[0,-1],...points,[1000,-1]],fade(c,0,h*.4,'#609ba500',i===1?'#52ffcd69':'#bf89ff5d'));
    }
  }
  if(night)for(let i=0;i<90;i++){
    const x=rand()*1000,b=rand()*h*.4;
    if(i%16===1)glow(c,x,b,3,p[2]);
    fill(c,'#ffffebbb',x,b,rand()+.5,.9);
  }
  glow(c,pass,y,h*1.5,night?'#91c2ff':p[7]);
  glow(c,pass,y,h*.51,p[2]);
  const radius=11.8*k;
  oval(c,pass,y,radius,radius,p[2]);
  if(era===6){
    c.save();c.translate(pass,y);c.rotate(-.34);c.beginPath();
    c.ellipse(0,0,radius*2.1,radius*.31,0,0,tau);c.strokeStyle='#b8fff9c7';c.lineWidth=1.4;c.stroke();c.restore();
  }
  for(let j=0;j<18;j++){
    const x=rand()*1060-40,b=(.035+rand()*.4)*h,w=15+rand()*48;
    const tint=night?'#c7c7ff28':'#ffefd67b';
    path(c,[[x-w,b],[x-w*.38,b-k],[x-w*.22,b-2.7*k],[x+w*.18,b-1.6*k],[x+w*.34,b-.55*k],[x+w,b],[x+.2*w,b+.8*k]],tint);
    path(c,[[x-w*.6,b+2*k],[x+w*.3,b+2.4*k]],tint,.65);
  }
  if(!night)for(let i=0;i<6;i++){
    const x=pass+34+rand()*92,b=6+rand()*.18*h,w=k*(1.4+rand()*2.6);
    path(c,[[x-w,b-w*.4],[x,b],[x+w*.67,b-w*.61]],p[5]+'b6',.86);
  }
}

// Octaves of small offsets are added to a common saddle in the silhouette.
// Each layer has different shoulders to leave strips of warm air in the gaps.
function range(s,order){
  const {pass,seed,steep,h}=s,rand=seeded(seed+order*127);
  const line=new Float32Array(1001);
  for(let x=0;x<=1000;x++){
    const offset=x-pass+[0,38,-27,62][order];
    const shoulder=Math.min(1,Math.abs(offset)/(170+order*44));
    const swell=Math.pow(Math.abs(Math.sin(x*(.012-order*.0013)+seed+order*1.36)),1.2);
    line[x]=[.48,.59,.825,1][order]-shoulder*steep*[.34,.33,.32,.24][order]*(.35+.65*swell);
  }
  for(const [size,a] of [[77,.076],[28,.047],[12,.021],[5,.014],[2,.008]]){
    let from=rand()-.5,to=rand()-.5;
    for(let x=0;x<=1000;x++){
      if(x%size===0){from=to;to=rand()-.5;}
      line[x]+=((to-from)*(x%size/size)+from)*a*steep*1.65;
    }
  }
  return line.map(y=>Math.min(.99,Math.max(.07,y))*h);
}
function ridge(c,s,line,order){
  const {h,p,rand,pass,era,stone}=s;
  const tone=order===0?p[3]:order===1?p[4]:stone;
  const floor=[.57,.79,.95][order];
  c.save();c.beginPath();
  for(let x=0;x<=1000;x+=2)c.lineTo(x,line[x]);
  c.lineTo(1000,h+2);c.lineTo(0,h+2);c.closePath();
  c.fillStyle=fade(c,h*(floor-.33),h*floor,tone,p[1]);c.fill();c.clip();
  // Break up the ridgelines with illuminated facets facing the pass.
  for(let x=2;x<998;){
    const w=5+Math.floor(rand()*17),b=Math.min(1000,x+w);
    const dir=x<pass?1:-1;
    const side=(line[b]-line[x])*dir>0;
    const tint=side?(era===2?'#fffcf0b2':p[7]+(order<2?'49':'33')):p[5]+'29';
    const d=h*(.04+rand()*.12),u=x+w*(.25+rand()*.5);
    const face=fade(c,line[x],line[x]+d,tint,tint.slice(0,7)+'00');
    path(c,[[x,line[x]-3],[b,line[b]-3],[b+dir*.26*w,line[b]+d*.67],[u,line[x]+d*.33],[u+dir*w*.81,line[x]+d]],face);
    if(side)for(let j=0;j<4;j++){
      const px=x+rand()*w,py=line[Math.floor(px)];
      path(c,[[px,py],[px+dir*w*.12,py+d*.38],[px+dir*w*.52,py+d*rand()]],face,rand()*3);
    }
    x=b;
  }
  fill(c,fade(c,(floor-.22)*h,floor*h,p[1]+'00',p[1]+'bf'),0,0,1000,h);
  c.restore();
}
function pine(c,x,y,h,tint){
  const w=h*.32;
  path(c,[[x-w,y],[x-w*.48,y-h*.36],[x-w*.78,y-h*.32],[x-w*.32,y-h*.65],[x-w*.48,y-h*.62],[x,y-h],
    [x+w*.6,y-h*.58],[x+w*.38,y-h*.61],[x+w*.76,y-h*.32],[x+w*.52,y-h*.36],[x+w,y]],tint);
}
function roof(c,x,y,w,ink,rim){
  const h=w*.31;
  path(c,[[x-w,y-h*.62],[x-w*.48,y-h*.83],[x-w*.26,y-h*1.66],[x+w*.26,y-h*1.66],
    [x+w*.48,y-h*.83],[x+w,y-h*.62],[x+w*.58,y],[x-w*.58,y]],ink);
  path(c,[[x-w*.94,y-h*.68],[x-w*.53,y-h*.94],[x-w*.24,y-h*1.74],[x+w*.24,y-h*1.74]],rim,.68);
}
function pagoda(c,x,y,k,floors,s){
  const {p,stone,night}=s;
  for(let i=0;i<floors;i++){
    const width=k*(14-i*1.5),height=width*.47;
    fill(c,stone,x-width*.54,y-height,width*1.08,height+.4);
    if(night)for(let a=-1;a<=1;a++)fill(c,p[7],x+a*width*.31,y-height*.57,k*1.23,k*1.48);
    y-=height;
    roof(c,x,y,width,stone,p[7]);
  }
  path(c,[[x,y],[x,y-8*k]],stone,k);oval(c,x,y-7*k,1*k,1*k,p[7]);
}
function wall(c,s,line){
  const {landmark,k,era,stone,p}=s;
  const x0=landmark<500?0:landmark-94,x1=landmark<500?landmark+94:1000;
  const pts=[];
  for(let x=x0;x<x1;x+=5)pts.push([x,line[x]-k*1.7]);
  path(c,pts,stone,4*k);
  path(c,pts.map(([x,y])=>[x,y-2*k]),p[7],.8*k);
  for(let i=4;i<pts.length;i+=12){
    const [x,y]=pts[i];
    path(c,[[x-5*k,y+3*k],[x-4*k,y-8*k],[x+4*k,y-8*k],[x+5*k,y+3*k]],stone);
    fill(c,p[7],x-2*k,y-5*k,1.3*k,1.9*k);
    if(era>2)roof(c,x,y-8*k,7*k,stone,p[7]);
    else for(const u of [-4,-.5,3])fill(c,stone,x+u*k,y-10*k,1.5*k,2.4*k);
  }
}
function settlement(c,s,line){
  const {p,landmark:x,pass,h,k,era,rand,stone}=s;
  const y=line[x]+2;
  if(!era){
    for(let i=0;i<8;i++){
      const u=x+(rand()-.5)*63,v=line[Math.floor(u)]+1;
      const w=4+rand()*7;
      path(c,[[u-w,v],[u,v-w],[u+w,v]],stone);
      fill(c,p[7],u-1,v-3,2,3);
    }
  }else if(era<5){
    if(era===2||s.city==='beijing'||s.city==='jinzhou')wall(c,s,line);
    if(era===1) {
      for(let i=-7;i<=7;i++)fill(c,stone,x+3*i,y-6,2,10);
      roof(c,x,y-7,18*k,stone,p[7]);
    }else if(era>=3){
      pagoda(c,x-29,line[x-29]+1,k*.71,2,s);
      pagoda(c,x+28,line[x+28]+1,k*.67,1,s);
      pagoda(c,x,y,k*.86,s.city==='hangzhou'?5:3,s);
    }
  }else{
    for(let j=0;j<57;j++){
      const u=x+(j-28)*5,weight=1-Math.abs(j-28)/32;
      const v=line[u]+3,w=(3+rand()*5)*k,d=(4+rand()*24)*weight*k;
      fill(c,stone,u,v-d,w,d+1);
      fill(c,era===6?'#66dcff95':'#ffd29d9b',u,v-d,w*.24,d*.92);
      if(era===6)for(let z=3;z<d;z+=3)fill(c,p[7]+'aa',u,v-z,w*.7,.75);
    }
    const t=y-h*.32;
    path(c,[[x-6*k,y],[x-2*k,t],[x+2*k,t],[x+6*k,y]],stone);
    path(c,[[x,t],[x,t-10*k]],stone,1.3);
    if(era===6){
      for(const d of [-1,1])oval(c,x,t+d*3*k,8*k,1.3*k,p[7]);
      glow(c,x,t-10*k,5*k,p[2]);
    }
  }
  for(let i=0;i<200;i++){
    const u=Math.floor(rand()*1000);
    if(Math.abs(u-pass)<117)continue;
    pine(c,u,line[u]+2,(3+rand()*6)*k,stone);
  }
}
function water(c,s){
  const {p,pass,h,rand,k,night,era}=s;
  const y=.565*h;
  fill(c,fade(c,y,h,p[1],night?p[4]:p[3]),0,y,1000,h-y+3);
  for(let i=0;i<135;i++){
    const d=rand(),x=pass+(rand()-.5)*(55+128*d);
    fill(c,p[2]+(i%3?'8f':'40'),x,y+(.02+d*.26)*h,1+rand()*8,.43+rand()*.85);
  }
  for(let i=0;i<2;i++){
    const x=pass+(i?52:-27),b=y+k*(9+3*i),w=4+2*i;
    path(c,[[x-w,b],[x+w,b],[x+w*.5,b+1.6],[x-w*.66,b+1.6]],p[5]);
    if(era>0&&era<5)path(c,[[x,b],[x,b-8],[x+w*.85,b-.8]],p[5]);
    else if(era===0){
      oval(c,x,b-1,1.3,2,p[5]);
      path(c,[[x+2,b+2],[x-1,b-3]],p[5],.65);
    }else{
      fill(c,p[5],x-2,b-2,w,2);
      fill(c,p[7],x-1,b-2,3,1);
    }
    if(night)fill(c,p[7],x-2,b-1,2,1);
  }
}

export function paintHorizon(c,cityId,era,height=88){
  if(height<=0)return;
  const [seed,pass,landmark,steep,lake]=passes[cityId]??passes.jinzhou;
  const p=light[era]??light[0],h=height;
  const s={seed,city:cityId,pass,landmark,steep,h,k:Math.sqrt(h/88),p,era,night:era===3||era===6,
    stone:p[5],rand:seeded(seed*97+era)};
  c.save();c.beginPath();c.rect(0,0,1000,height+2);c.clip();c.lineJoin='round';
  sky(c,s);
  ridge(c,s,range(s,0),0);
  ridge(c,s,range(s,1),1);
  if(lake)water(c,s);
  const front=range(s,2);
  settlement(c,s,front);
  ridge(c,s,front,2);
  if(s.night){
    const rand=seeded(seed);
    for(let i=0;i<38;i++){
      const x=landmark+Math.floor((rand()-.5)*163),y=front[x]+h*.033+rand()*5;
      const tint=era===6&&i%3===0?'#c5a1ff':p[7];
      if(i%4===0)glow(c,x,y,4,tint);
      fill(c,tint,x,y,1.1+rand(),.8+rand()*.55);
    }
  }
  const air=p[6];
  fill(c,fade(c,h*.63,h,air+'00',p[1]+'40',air+'c0'),0,h*.63,1000,h*.37+2);
  const near=range(s,3);
  for(let i=0;i<365;i++){
    const x=Math.floor(s.rand()*1000);
    const y=near[x],b=y+s.rand()*h*.055;
    const size=(s.rand()*7+3)*s.k;
    pine(c,x,b,size,p[5]+'d6');
  }
  c.beginPath();
  for(let x=0;x<=1000;x+=2)c.lineTo(x,near[x]);
  c.lineTo(1000,h+2);c.lineTo(0,h+2);
  c.fillStyle=fade(c,h*.83,h,p[5]+'ee',air);c.fill();
  fill(c,fade(c,h*.82,h+2,air+'00',air+'b6'),0,h*.82,1000,h*.18+2);
  c.restore();
}
