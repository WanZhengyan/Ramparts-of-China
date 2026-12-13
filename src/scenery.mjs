import {pine,maple,willow,cypress,bamboo,poplar} from './groves.mjs';
// Stage lighting belongs to the landscape, never to the HUD or combat sprites.
const atmospheres = new WeakMap();
const styles = [
  {en:'Hearthlands',zh:'原野炊烟',haze:['#f5c67825','#fdc35b07','#385d4919'],light:'#ffae40'},
  {en:'Harvest terraces',zh:'黍田秋收',haze:['#f6bb5926','#f9b83a23','#99603834'],light:'#ffca62'},
  {en:'Snowbound frontier',zh:'霜雪边关',haze:['#e7f1ff51','#cbdfed1b','#a7c7df31'],light:'#ffad4b'},
  {en:'Lantern market',zh:'灯火夜市',haze:['#151959a1','#18327189','#1723449b'],light:'#ffaf45',night:true},
  {en:'Vermilion streets',zh:'朱墙暮色',haze:['#e6844a42','#bf584426','#6627495f'],light:'#ff9544'},
  {en:'Riverside transit',zh:'滨河街区',haze:['#aabec228','#6193a011','#3f7e812c'],light:'#ebfaff'},
  {en:'Aurora city',zh:'极光新城',haze:['#101342a0','#0a315b87','#1718449d'],light:'#54f4fc',night:true},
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
  rect(c,-370,0,1740,670,g);
}

// The roof and ground share a shallow projection. Light comes from the upper
// left, so the front catches the sun while the right return stays in shade.
function blend(c,x1,y1,x2,y2,...colors) {
  const g=c.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((tone,i)=>g.addColorStop(i/(colors.length-1),tone));
  return g;
}
function contact(c,x,y,w,d,h){
  const reach=h*.38;
  poly(c,[[x-w*.49,y],[x-w*.33+reach,y+reach*.54],[x+w*.45+reach,y+reach*.44],
    [x+w*.50+reach+d*.46,y+reach*.30-d*.29],[x+w*.33,y-d*.46]],'#10243845');
  oval(c,x+1.5,y-.4,w*.62,d*.3+1.5,'#1c263651');
}
function house(c,x,y,w,h,d,face,side,top){
  const l=x-w/2,r=x+w/2,a=d*.5,b=d*.34;
  rect(c,l,y-h,w,h,face);
  poly(c,[[r-.25,y],[r+a,y-b],[r+a,y-b-h],[r-.25,y-h]],side);
  poly(c,[[l,y-h],[l+a,y-h-b],[r+a,y-h-b],[r,y-h]],top);
  stroke(c,[[l,y-h],[r,y-h],[r+a,y-h-b]],'#fff3ce68',.75);
  stroke(c,[[l,y],[r,y],[r+a,y-b]],'#13192a4a',.9);
}

const foliage=[
  ['#244d45','#44765a','#7d9549','#c0bd60'], ['#4f5334','#9f6532','#e89937','#ffd577'],
  ['#305067','#507288','#a4c6ce','#eefaff'], ['#15273f','#183b57','#236375','#678d99'],
  ['#632e35','#a23425','#e25d27','#ffc152'], ['#1d4948','#327a67','#70a360','#bdc76d'],
  ['#10193c','#1a3659','#1c687b','#51b7a8']
];
const localTree = {jinzhou:pine,xian:poplar,chengdu:bamboo,hangzhou:willow,nanjing:maple,beijing:cypress};
function plant(c,s,x,y,k,era) {
  const species=era===2?pine:era===4&&k>.8?maple:s.tree;
  // Vary the silhouette while keeping every canopy clear of nearby roads.
  species(c,x,y,k*(.72+s.rand()*.18),Math.floor(s.rand()*3),era);
}
function courtyard(c,s,era) {
  const night=styles[era].night;
  const edge=['#948760','#a57836','#8da4bf','#32384b','#ac6c46','#6a8884','#224960'][era];
  const ground=['#dec080','#e4b043','#daebf5','#655274','#d6975f','#c1c09b','#353f66'][era];
  const rim=night?'#96bcc34b':'#fff6cb93';
  const bank=[[-36,3],[-30,-7],[-14,-11],[24,-10],[38,-5],[37,0],[24,10],[4,11],[-28,9]];
  poly(c,bank.map(([x,y])=>[x+1.5,y+2.4]),night?'#0518318a':'#3746406f');
  poly(c,bank,blend(c,-26,0,29,6,ground,edge));
  stroke(c,bank.slice(5),night?'#89bcc25c':rim,1);
  const [ink,dark,mid,lit]=foliage[era];
  for(let i=0;i<12;i++){
    const side=i%2?-1:1,dx=side*(22+s.rand()*13),dy=4+s.rand()*6,k=1.4+s.rand()*3;
    oval(c,dx,dy,k*1.4,k*.65,ink);
    oval(c,dx-.65,dy-.95,k*1.24,k*.83,dark);
    oval(c,dx-1.45,dy-1.86,k*.88,k*.56,mid);
    oval(c,dx-2,dy-2.3,k*.57,k*.29,lit);
  }
  for(let i=0;i<16;i++){
    const x=s.rand()*36-18,y=6+4*s.rand();
    stroke(c,[[x,y],[x+1.2+s.rand()*3,y-.1]],i%3?rim:'#442f3564',.7);
  }
}

// Glazed tile ridges transition to a scalloped, curved eave. The inclined
// side and underside are separate faces to keep a clear shape at map scale.
const glazes={
  straw:['#ffdc84','#d48b39','#8a4626','#6c3e2b','#ffdf94'],
  chestnut:['#c48748','#964e2b','#642e27','#452f2c','#ffe08f'],
  frost:['#f8ffff','#cae4f5','#719cbe','#304763','#ffffff'],
  pine:['#80a99d','#356766','#1b4752','#1a303a','#f4c983'],
  indigo:['#799bb8','#3a5678','#183558','#18243e','#dbb782'],
  jade:['#51bbac','#186e7d','#214264','#162c43','#ffc564'],
  imperial:['#ffc566','#dd772c','#933a27','#542635','#ffe68c']
};
function roof(c,x,y,w,h,type) {
  const [rim,tile,shade,edge,gold]=glazes[type];
  const r=w/2, left=x-r, right=x+r;
  const hip=h*.54, rise=h*.34, ridge=y-h;
  const tip=y-rise, back=[right+hip,tip-hip*.68];
  const eave=t=>y-Math.pow(Math.abs(t*2-1),3)*rise;
  const front=Array.from({length:11},(_,i)=>[left+i*w/10,eave(i/10)]);
  const crown=[[x-r*.59,ridge-.6],[x-r*.34,ridge],[x+r*.44,ridge],[x+r*.59,ridge-.55]];
  poly(c,[...front,...crown.slice().reverse()],blend(c,x,ridge,x,y,rim,tile,shade));
  poly(c,[crown.at(-1),front.at(-1),back,[x+r*.64,ridge-1.6]],
    blend(c,x+r*.65,y,x+r*1.05,y,shade,edge));
  // Sleeve tiles fan out at the two lifted ends.
  for(const t of [.36,.68]){
    const row=front.map(([u,v])=>[x+(u-x)*(.57+.43*t),ridge+(v-ridge)*t]);
    stroke(c,row,shade+'70',.8);
  }
  const count=Math.round(w/2);
  for(let i=1;i<count;i++){
    const t=i/count;
    stroke(c,[[x+(t-.5)*r*1.15,ridge+.15],[left+t*w,eave(t)-.4]],i%3===1?edge+'80':rim+'8e',.78);
  }
  stroke(c,[crown.at(-1),front.at(-1),back],rim+'cf',.92);
  stroke(c,[...front,back],edge,2.1);
  stroke(c,front.map(([u,v])=>[u,v-.62]),gold,1.03);
  stroke(c,[[x-r*.68,ridge-2],...crown,[x+r*.68,ridge-2]],edge,2.45);
  stroke(c,[[x-r*.68,ridge-2.45],...crown.map(([u,v])=>[u,v-.75]),[x+r*.68,ridge-2.4]],gold,1.1);
  for(const [u,v] of [front[0],front.at(-1),[x-r*.68,ridge-2],[x+r*.68,ridge-2]]){
    oval(c,u,v-.72,.94,.96,gold);
  }
}
function lantern(c,x,y,r=2.4) {
  rect(c,x-.42,y-r*2.5,.82,r*4.3,'#eb904a');
  halo(c,x,y,4.2*r,'#ff7718',.55);
  oval(c,x,y+.2,r*1.21,r*1.36,'#822825');
  oval(c,x,y,r*1.05,r*1.25,'#fa5223');
  oval(c,x-.23,y-.12,r*.76,r,'#ffb733');
  oval(c,x-.48,y-.46,r*.35,r*.68,'#fff5b0');
  rect(c,x-r*.62,y-r*1.3,r*1.34,.85,'#67332e');
  rect(c,x-r*.51,y+r,r*1.1,.85,'#bd5421');
  rect(c,x-.55,y+r*1.4,1.1,r*.8,'#ed5627');
}

function hall(c,x,y,w,h,type,lit=false,upper=false) {
  const l=x-w*.5,r=x+w*.5;
  const frozen=type==='frost',rustic=type==='straw'||type==='chestnut';
  const trim=frozen?'#4b5261':rustic?'#6f3821':'#882e21';
  const light=frozen?'#fff3cd':lit?'#ffc96d':'#ffd492';
  const base=lit?'#624348':frozen?'#89a4c0':'#a57952';
  if(!upper)contact(c,x,y,w,9,h+10);
  house(c,x,y,w+2.5,2.55,10,base,lit?'#322945':'#47424a',lit?'#af734d':'#e6c693');
  house(c,x,y-2,w,h,9,blend(c,x,y-h,x,y,trim,lit?'#a64b30':frozen?'#e2cfb1':'#d98745'),
    frozen?'#46617a':lit?'#4f2030':'#733d34','#80514b');
  const n=w>23?5:3, bay=w/n;
  for(let i=0;i<n;i++){
    const mid=i===(n-1)/2;
    const xx=l+bay*i,top=y-h+1.1;
    rect(c,xx+.8,top,bay-1.25,h-(mid?2.7:4.6),mid?'#362436':'#5d3227');
    if(!mid||lit) {
      const glass=lit?blend(c,xx,top,xx,y-4,'#e77225','#ffd876','#fd8f32'):frozen?'#ffbd56':'#ebb668';
      rect(c,xx+1.12,top+.4,bay-2.08,h-6,glass);
      rect(c,xx+bay/2,top,.78,h-4.5,trim+'aa');
      rect(c,xx+.65,top+(h-6)*.45,bay-1.2,.7,trim+'b7');
    }
    rect(c,xx-.45,y-h-.4,1.44,h-1.25,trim);
    rect(c,xx-.57,y-h+.8,.6,h-2,light+'a5');
  }
  rect(c,r-1,y-h,.97,h-1.9,trim);
  rect(c,l-1,y-h-1,w+2,3.4,'#21142f7d');
  if(upper){
    rect(c,l-1,y-3.3,w+2,.8,light);
    for(let j=0;j<=5;j++)rect(c,l+j*w*.2,y-3.8,.83,3.3,trim);
    rect(c,l-1,y-.85,w+2,1.3,trim);
  } else {
    for(let i=0;i<3;i++)rect(c,x-w*.17-i*.83,y-2+i*1.3,w*.34+i*1.66,1.3,i%2?base:light);
  }
  roof(c,x,y-h-1,w+7,Math.max(6.4,w*.33),type);
}

function thatched(c,x,y,s) {
  c.save();c.translate(x,y);c.scale(s,s);
  contact(c,0,0,21,9,26);
  house(c,-1,0,18,11,9,blend(c,-9,-9,6,0,'#936141','#d18b47','#84512f'),'#683e2d','#d09c63');
  for(let i=-10;i<9;i+=3)rect(c,i,-9,1.2,9,'#71442f');
  const edge=[[-15,-8],[-10,-7],[-1,-6],[8,-6.8],[14,-10]];
  poly(c,[...edge,[5,-22],[-3,-23]],blend(c,-11,-14,10,-10,'#e9a345','#ffe696','#d38b38','#7e4225'));
  stroke(c,edge,'#774226',2.6);
  for(let i=0;i<17;i++){
    const t=i/16;
    stroke(c,[[-3+7*t,-22],[-15+t*29,-6.6-6*(t-.46)**2+(i%3)*.5]],i%3?'#ffe4a379':'#8945238e',.91);
  }
  stroke(c,[[-10,-14],[-2,-12.8],[9,-13.5]],'#754730a2',1.02);
  poly(c,[[-7,.4],[-6,-6],[-3,-7.1],[0,-6],[1,.4]],'#35232a');
  stroke(c,[[-5,-.2],[-5,-6],[-3,-7]],'#f2bd67',1.2);
  stroke(c,[[-6,-24],[3,-23],[8,-25]],'#694024',2.3);
  stroke(c,[[-6,-24.7],[3,-23.6],[8,-25.6]],'#ffd982',.92);
  c.restore();
}
function village(c,s) {
  courtyard(c,s,0);
  plant(c,s,s.variant===2?28:-26,-4,1.04,0);
  for(let i=0;i<16;i++){
    const x=i*3.45-27,y=-8+Math.sin(i*.41)*3,h=5+s.rand()*4;
    rect(c,x,y-h,3,h+1,i%2?'#895536':'#653c2c');
    rect(c,x,y-h,1,h,'#d3964e');
    poly(c,[[x,y-h],[x+1.4,y-h-3],[x+3,y-h]],'#e8b45c');
  }
  if(s.variant===1){
    hall(c,-8,-4,23,12,'straw');
    thatched(c,16,2,.83);
  }else{
    thatched(c,-9,-4,1.07+s.rand()*.22);
    if(s.variant===0)thatched(c,15,-4,.78+s.rand()*.18);
    else{
      for(let i=0;i<3;i++)house(c,17+i%2,-1-i*3,16,2.7,7,'#db9953','#82412d','#ffc16c');
      stroke(c,[[13,-8],[13,0]],'#463430',1.3);
      stroke(c,[[21,-8],[21,0]],'#463430',1.3);
    }
    thatched(c,-23,5,.66);
  }
  const x=s.variant===1?-15:4,y=6;
  oval(c,x,y+1,9,3,'#40393195');
  for(let i=0;i<9;i++){
    const a=i*tau/9;
    oval(c,x+6*Math.cos(a),y+2.2*Math.sin(a),1.75,1.15,i%2?'#a39a7c':'#725845');
  }
  stroke(c,[[x-4,y],[x+5,y+2]],'#523b27',2.5);
  stroke(c,[[x-4,y+2],[x+4,y-2]],'#785139',2.5);
  halo(c,x,y-3,17,'#ff8e1d',.82);
  poly(c,[[x-4,y],[x-4,y-6],[x-2,y-4],[x+1,y-11],[x+4,y-5],[x+4,y]],'#ec5614');
  oval(c,x,y-2,2.3,4.6,'#ffd249');
  oval(c,x,y-1,1.4,3,'#fff3b3');
  s.light(x,y-2,'fire');
}
function sheaf(c,x,y,k) {
  c.save();c.translate(x,y);c.scale(k,k);
  oval(c,3,.7,10,3,'#68401daa');
  poly(c,[[-8,0],[-5,-12],[0,-17],[5,-12],[8,0]],blend(c,-8,-3,6,0,'#d28421','#ffe278','#e48b26','#945023'));
  for(let i=-5;i<=5;i+=2)stroke(c,[[i*.25,-15],[i*1.46,0]],i<0?'#fff3a1a0':'#693c2976',.8);
  stroke(c,[[-5,-10],[0,-9],[5,-10]],'#6b3920',1.8);
  c.restore();
}
function harvest(c,s) {
  plant(c,s,s.variant===2?-22:22,-4,.97,1);
  for(let i=0;i<3;i++){
    const x=-35+i*4,y=-4+i*6;
    const plane=[[x,y],[x+20,y-10],[x+58,y-4],[x+39,y+7]];
    poly(c,plane.map(([a,b])=>[a+1,b+3]),'#634125a5');
    poly(c,plane,blend(c,x,y-5,x+54,y+3,'#d49b37',i%2?'#ba6d25':'#ebbc36','#9b6422'));
    for(let k=0;k<10;k++){
      const a=k*3.8;
      stroke(c,[[x+a+2,y+a*.17],[x+a+19,y-8+a*.16]],k%2?'#fadc73':'#efb836',1.9);
      for(let j=0;j<4;j++){
        const px=x+a+3+j*4+s.rand()*2,py=y+a*.17-j*2;
        stroke(c,[[px,py],[px-1,py-1-s.rand()*2]],s.rand()>.5?'#ffea98':'#b47024',1.1);
      }
    }
    stroke(c,[plane[0],plane[3],plane[2]],'#925729',1.6);
  }
  if(s.variant===2){
    for(const x of [-14,1,13])sheaf(c,x,x===1?4:-1,x===1?1.27:.85);
    return;
  }
  const side=s.variant===0?1:-1;
  hall(c,9*side,-3,24,14,s.variant?'straw':'chestnut');
  for(let i=0;i<3;i++)sheaf(c,-side*(13+i*6),i*3-5,.83-i*.1);
  sheaf(c,22*side,4,.68);
}
function bastion(c,s) {
  courtyard(c,s,2);
  plant(c,s,s.variant===0?-24:22,-4,1.1,2);
  if(s.variant===1) {
    hall(c,-9,-5,24,12,'frost',true);
    hall(c,10,5,21,11,'frost',true);
    plant(c,s,-24,5,.73,2);
    return;
  }
  const x=s.variant===2?-9:2;
  contact(c,0,3,56,9,18);
  house(c,-1,3,54,10,9,blend(c,-19,-7,21,6,'#b8c8d4','#738ca7'),'#415476','#e1f2fa');
  for(let i=0;i<3;i++){
    const y=-5+i*3.2;
    stroke(c,[[-28,y],[26,y]],'#45526b72',.78);
    for(let j=-27+i%2*4;j<26;j+=7)stroke(c,[[j,y],[j,y+3.1]],'#48567479',.77);
  }
  for(let p=-26;p<26;p+=6.6)house(c,p,-6,4.1,4,3,'#8a9bae','#445d79','#f4faff');
  house(c,x,5,23,18,12,blend(c,x,-13,x,6,'#54657e','#809db8'),'#364c64','#dbe6e5');
  for(let y=0;y>-13;y-=4)stroke(c,[[x-11,y],[x+11,y]],'#42526c8a',.9);
  hall(c,x,-13,20,11,s.variant===2?'frost':'indigo',true,true);
  stroke(c,[[x-12,-24],[x-4,-23.5],[x+7,-24],[x+15,-27]],'#d8f2fc',1.35);
  for(let dx=-6;dx<=6;dx+=4)rect(c,x+dx,-9,1.5,5,'#364e62');
  stroke(c,[[x-12,-14],[x+12,-14],[x+17,-18]],'#fbfeff',1.8);
  plant(c,s,s.variant===2?22:-21,6,.66,2);
  lantern(c,x+9,-6,1.95);
  s.light(x+9,-6,'torch');
}
function market(c,s) {
  halo(c,2,-5,45,'#fa9736',.24);
  courtyard(c,s,3);
  plant(c,s,s.variant===2?22:-24,-4,1.06,3);
  const type=['indigo','jade','imperial'][s.variant];
  const x=s.variant===2?-8:s.variant===1?7:0;
  hall(c,x,-5,24,12,type,true);
  if(s.variant!==2)hall(c,x,-20,17,9,type,true,true);
  if(s.variant!==1)hall(c,19,2,17,11,'indigo',true);
  if(s.variant!==2)hall(c,-20,3,16,9,s.variant===0?'chestnut':'jade',true);
  plant(c,s,s.variant===1?24:-26,4,.55,3);
  const n=s.variant===1?2:1;
  for(let k=0;k<n;k++){
    const u=k*17+(s.variant===1?-16:s.variant===2?-12:0),y=7;
    contact(c,u,y,13,4,9);
    house(c,u,y,12,6,4,'#b25336','#62203d','#efad72');
    poly(c,[[u-8,y-6],[u-5,y-12],[u+6,y-12],[u+9,y-6]],k?'#45959a':'#e46a3a');
    for(let j=-6;j<=6;j+=4){
      stroke(c,[[u+j*.83,y-11],[u+j,y-6]],'#ffcf87',1.6);
      oval(c,u+j*.72,y-3,1.3,1.3,'#ffd063');
    }
  }
  for(const u of [-27,27])stroke(c,[[u,5],[u,-16]],'#271d35',1.45);
  const cord=[[-27,-15],[-14,-12],[0,-11],[14,-12],[27,-15]];
  stroke(c,cord,'#f3ab64',.77);
  for(const [u,v] of cord){
    lantern(c,u,v+3.2,2.14);
    if(Math.abs(u)!==14)s.light(u,v+3.2,'lamp');
  }
}
function street(c,s) {
  courtyard(c,s,4);
  const tile=s.variant===0?'imperial':s.variant===1?'pine':'indigo';
  plant(c,s,s.variant===1?22:-22,-4,.99,4);
  if(s.variant!==2)hall(c,-18,-4,17,11,'pine');
  if(s.variant!==1)hall(c,16,-5,16,10,tile);
  if(s.variant!==0)hall(c,-3,-16,20,10,tile,false,true);
  house(c,-1,6,57,8.8,7,blend(c,-28,2,27,2,'#d35732','#a13220','#522337'),'#5c2335','#ffd195');
  stroke(c,[[-30,-3],[28,-3],[33,-6]],'#41404a',2.8);
  stroke(c,[[-30,-4],[28,-4],[33,-7]],'#e3bf80',.96);
  hall(c,-3,7,24,14,tile,true);
  for(const x of [-15,9]){
    lantern(c,x,-2,2.26);
    s.light(x,-2,'lamp');
  }
  plant(c,s,s.variant===2?22:-25,7,.59,s.variant===0?4:0);
}
// Recesses and setbacks vary across the skyline. Deep facades alternate
// between glazed corners, horizontal bands and warm interior lights.
function highrise(c,s,x,y,w,h,modern,accent,shape) {
  const d=w*.59, side=modern?'#3a5763':'#131833';
  const glint=modern?'#f9f4d4':accent;
  const glass=modern?['#8ad0d8','#558f9f','#22546d']:['#536d9c','#18537d','#1a2855'];
  const face=blend(c,x-w/2,y-h,x+w/2,y,...glass);
  const stone=modern?'#ecd9bc':'#376a84';
  const tall=h>=28;
  contact(c,x,y,w,d,h);
  house(c,x,y,w,h,d,face,side,stone);
  const l=x-w/2,r=x+w/2;
  const sill=modern?'#c4d8ce':'#556c9b';
  for(let j=4;j<h-1.5;j+=4.1){
    const floor=y-j;
    for(let dx=1;dx<w-2;dx+=3.55){
      const light=modern?(s.rand()>.76?'#ffe2a2':'#18456396'):
        (s.rand()>.63?s.rand()>.29?accent:'#ffcf79':'#245681');
      rect(c,l+dx,floor-1.5,2.4,1.7,light);
    }
    stroke(c,[[r,floor],[r+d*.49,floor-d*.34]],modern?'#b6cdc88b':'#5393aa80',.8);
    if(shape===1)rect(c,l,floor+.65,w,.86,sill);
  }
  if(shape===0)for(let dx=0;dx<w+.4;dx+=w/3)rect(c,l+dx-.36,y-h,.85,h,stone);
  if(shape===2){
    for(let dy=6;dy<h-3;dy+=9)
      house(c,x-.3,y-dy,w+1.5,1.4,d,glint,modern?'#839799':'#256295','#73a9b8');
  }
  stroke(c,[[l,y-.4],[l,y-h],[r,y-h],[r+d*.5,y-h-d*.34]],glint,.95);
  if(tall){
    const cap=modern?'#a6bcb7':'#4e71aa';
    house(c,x+1,y-h-.85,w*.68,4.2,d*.66,cap,side,glint);
    if(!modern){
      stroke(c,[[x+2,y-h-6],[x+2,y-h-12]],accent,1.2);
      s.light(x+2,y-h-12,'neon');
      halo(c,x+2,y-h-12,8,accent,.76);
    }
  }
  if(!modern&&shape===1){
    const top=y-h+4;
    oval(c,x+1,top,w*.72,2.8,'#173466');
    stroke(c,[[l-1,top-1],[x-w*.3,top+1.8],[x+w*.3,top+1.8],[r+3,top-1]],accent,1.6);
    halo(c,x+1,top,w,accent,.32);
  }
}
function district(c,s,modern) {
  const alt=s.variant,era=modern?5:6;
  const accent=['#55efdf','#ef87f8','#77b5ff'][alt];
  halo(c,0,-12,44,modern?'#ffdc94':accent,modern?.2:.36);
  courtyard(c,s,era);
  plant(c,s,-25,-5,.82,era);
  const back=alt===1?[-7,19]:alt===2?[5,14]:[-9,14];
  highrise(c,s,back[0],-5,back[1],(modern?27:33)+s.rand()*6,modern,accent,alt);
  highrise(c,s,alt===2?-12:12,-2,12,15+s.rand()*12,modern,accent,(alt+2)%3);
  highrise(c,s,-21,4,11,13+s.rand()*6,modern,accent,(alt+1)%3);
  if(alt!==1)highrise(c,s,19,3,11,11+s.rand()*9,modern,accent,alt);
  plant(c,s,26,4,.66,era);
  if(modern){
    const color=alt===0?'#dc6835':'#188980';
    stroke(c,[[-18,8],[14,8],[24,4]],'#313f49',3.5);
    house(c,1,7,23,6,8,color,'#435767','#ffefd0');
    for(let i=-8;i<12;i+=4)rect(c,i,1.8,3,2.5,'#1a445b');
    for(const x of [-5,8])oval(c,x,6.8,1.7,1.7,'#27353a');
  } else {
    for(const x of [-20,0,20])house(c,x,6,1.8,6,3,'#226276','#192345','#3a82a5');
    const rail=[[-29,-4],[-11,0],[9,0],[29,-8]];
    stroke(c,rail,'#0c1e48',4.8);
    stroke(c,rail,'#2b8fb4',2.5);
    stroke(c,rail,'#70faf5',1.13);
    halo(c,9,0,11,'#39fdec',.65);
    stroke(c,[[-29,7],[-15,9],[11,9],[30,4]],accent,.95);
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
    const k=(n<62 ? .78 : .69)+rand()*.29;
    if(sites.some(p=>Math.hypot(p.x-x,(p.y-y)*1.25)<112)) continue;
    const rad=32*k;
    if(scene.occupied.some(p=>p.r>=14 && Math.abs(x-p.x)<rad+p.r && Math.abs(y-p.y)<18*k+p.r))continue;
    if(!scene.allowsLandmark(x,y-8,rad+12) || !scene.allowsLandmark(x,y-29,rad)
      ||scene.map.slots.some(p=>Math.abs(x-p.x)<45*k+26 && Math.abs(y-p.y)<60))continue;
    if([-28,28].some(dx=>scene.isWater(x+dx*k,y) || !scene.allowsLandmark(x+dx*k,y-11*k,scene.roadWidth*.5+4)))continue;
    sites.push({x,y,k});
    scene.occupied.push({x,y,r:rad});
  }
  sites.sort((a,b)=>a.y-b.y);
  for(const [index,{x,y,k}] of sites.entries()){
    const slope=.11+rand()*.10, sx=k*.93;
    c.save();c.translate(x,y);
    const {skew,stretch}=scene.lens?.upright(x,y)??{skew:0,stretch:1};
    c.transform(1,0,skew,stretch,0,0);
    c.transform(sx,k*slope,0,k,0,0);
    c.globalAlpha*=styles[era].night?.92:.89;
    const light=(dx,dy,kind)=>{
      const vertical=(dy+dx*slope)*k;
      state.lights.push({x:x+dx*sx+skew*vertical,y:y+vertical*stretch,kind,phase:rand()*tau});
    };
    neighborhoods[era](c,{light,rand,tree:localTree[scene.map.id]||pine,variant:(index+scene.art.seed)%3});
    c.restore();
  }
}
function lampPost(c,x,y,era){
  const future=era===6, modern=era===5, glow=styles[era].light;
  if(styles[era].night) {
    c.save();
    c.translate(x+(future?1:4),y);c.scale(1,.48);
    halo(c,0,0,future?14:20,glow,future?.32:.46);
    c.restore();
  }
  const cast=future?3:8;
  stroke(c,[[x,y],[x+cast,y+cast*.41]],'#18253b52',2.7);
  oval(c,x+.6,y,5.4,2.1,'#21243963');
  if(future){
    house(c,x,y,6,3,6,'#366294','#1e3153','#7898cc');
    house(c,x,y-2,4,7,5,'#396393','#163d61','#93f6fa');
    stroke(c,[[x-2,y-7],[x+2,y-7],[x+4,y-8.6]],glow,1.9);
    rect(c,x-1.25,y-5.5,1,2.1,'#86fcff');
    halo(c,x,y-8,12,glow,.6);
    return;
  }
  house(c,x,y,4.4,3.2,4,'#65657a','#3e3746',era===2?'#f1fbff':'#d39e65');
  const top=y-(modern?21:17),metal=modern?'#334e66':'#492833';
  stroke(c,[[x,y-3],[x,top-2]],metal,2.55);
  stroke(c,[[x-.6,y-4],[x-.6,top-2]],modern?'#96adb4':'#c8874e',.94);
  if(era===2){
    poly(c,[[x-4,top],[x-2,top+3],[x+2,top+3],[x+4,top]],metal);
    stroke(c,[[x-3,top],[x+3,top]],'#bb7548',1.5);
    halo(c,x,top-2,13,glow,.88);
    poly(c,[[x-2.9,top],[x-4,top-4],[x-1.8,top-3.6],[x-1.1,top-8],[x+2.5,top-4],[x+2,top]],'#f97122');
    oval(c,x,top-1.3,1.7,2.7,'#ffe970');
  }else if(modern){
    stroke(c,[[x,top],[x+3,top-2],[x+9,top-2]],metal,2.7);
    rect(c,x+3,top-2,6,1.6,'#e5faff');
  }else{
    stroke(c,[[x,top+3],[x+4,top-2]],metal,1.3);
    stroke(c,[[x-2,top-2],[x+7,top-2]],metal,2.25);
    stroke(c,[[x-2,top-3],[x+7,top-3]],'#f4ba60',.93);
    lantern(c,x+5,top+3,2.7);
  }
}
function streetLights(c,scene,era,state) {
  if(era===0||era===1) return;
  const future=era===6, dark=styles[era].night;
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
      lampPost(c,x,y,era);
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
      const px=x+rand()*6-3,py=y+2.3*j+rand()*1.6;
      const w=1+(11-j)*rand()*.57;
      if(!scene.isWater(px-w,py)||!scene.isWater(px+w,py))continue;
      oval(c,px,py,w,.36+rand()*.63,tint+(j<4?'a1':'65'));
    }
  }
}
function frost(c,scene,state){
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
    if(theme.night)wash(c,era===3?['#15102b34','#29305f30','#1319393a']:['#120b3838','#1f397635','#0e0c453a']);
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
export function paintEraAnimation(c,map,era,time,lens) {
  const state=atmospheres.get(map);
  if(!state || time<=0)return;
  c.save();
  if(era===2)for(const [x,y,q] of state.particles){
    const v=12+18*q;
    const xx=(x+time*v*.6+4*Math.sin(time*1.7+q*15))%1000,yy=(y+time*v)%600;
    oval(c,xx,yy,.8+q,.8+q,'#f8fcffab');
  }
  for(const light of state.lights) {
    const {phase,kind}=light;
    const {x,y}=lens?lens.project(light.x,light.y):light;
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
