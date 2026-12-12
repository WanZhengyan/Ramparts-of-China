import {paintSiege} from './siege-art.mjs';
import { WORLD, CITY_BY_ID, getStats } from './engine.mjs';
import { rallyPoint, defaultRally, guardPosts, lanePosition, canIntercept } from './deployment.mjs';
import { drawFortModel, compileSpriteMesh } from './models.mjs';
import { paintEraEnvironment, paintEraAnimation } from './scenery.mjs';
import { paintCharacterGear } from './characters.mjs';
import { EXIT_COLORS } from './exits.mjs';

const { width: W, height: H } = WORLD;
const TAU = Math.PI * 2;
const ink = '#394d3e';
const river = [[462,-15],[476,64],[522,112],[539,164],[535,210],[556,260],[552,313],[565,363],[559,403],[553,439],[527,474],[488,502],[428,521],[371,520],[323,512],[272,524],[222,537],[173,535],[128,523],[83,521],[38,531],[-16,516]];

function rng(seed) {
  let value = seed >>> 0;
  return () => ((value = (Math.imul(value,1664525) + 1013904223) >>> 0) / 4294967296);
}

function polygon(c, vertices, fill, stroke, width = 1) {
  c.beginPath();
  vertices.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function line(c, points, color, width = 1) {
  c.beginPath();
  points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

function ellipse(c,x,y,rx,ry,fill,stroke,width=1) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function block(c,x,y,w,h,d,front,side,top,stroke) {
  const k=d*.55;
  polygon(c,[[x,y],[x+w,y],[x+w,y-h],[x,y-h]],front,stroke);
  polygon(c,[[x+w,y],[x+w+d,y-k],[x+w+d,y-h-k],[x+w,y-h]],side,stroke);
  polygon(c,[[x,y-h],[x+d,y-h-k],[x+w+d,y-h-k],[x+w,y-h]],top,stroke);
}

function smooth(c, points, color, width) {
  c.beginPath(); c.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i], [xx,yy]=points[i+1];
    c.quadraticCurveTo(x,y,(x+xx)/2,(y+yy)/2);
  }
  c.lineTo(...points[points.length-1]); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

function pine(c,x,y,s,tone=0) {
  c.save(); c.translate(x,y); c.scale(s,s);
  const dark = ['#3f6557','#45695b','#517862'][tone%3];
  const mid = ['#62866a','#60816b','#72916e'][tone%3];
  const light = ['#88a47a','#86a384','#9bb38a'][tone%3];
  ellipse(c,4,1,13,3.4,'rgba(52,75,48,.16)');
  polygon(c,[[-2,0],[-1,-20],[2,-20],[2,0]],'#705e45');
  for (const [y0,w,h] of [[-5,13,15],[-13,10,14],[-21,7,13]]) {
    polygon(c,[[-w,y0-2],[-w*.52,y0-h*.56],[-w*.57,y0-h*.43],[0,y0-h],[w*.48,y0-h*.52],[w,y0-1],[w*.58,y0-2],[w*.42,y0],[0,y0-1],[-w*.43,y0]],dark);
    polygon(c,[[-w,y0-2],[0,y0-h],[w*.15,y0-h*.65],[-w*.17,y0-5],[-w*.51,y0-3]],mid);
    line(c,[[-w*.66,y0-4],[-w*.24,y0-h*.62]],light,.9);
  }
  c.restore();
}

function rock(c,x,y,s) {
  c.save(); c.translate(x,y); c.scale(s,s);
  ellipse(c,1,0,11,2.4,'rgba(64,75,48,.14)');
  polygon(c,[[-9,-1],[-6,-7],[0,-10],[6,-8],[10,-2],[5,1],[-5,1]],'#a2aa8f','#728775',.8);
  polygon(c,[[-7,-2],[-4,-7],[0,-9],[3,-8],[0,-5]],'#c6c7a6');
  polygon(c,[[2,-5],[6,-8],[10,-2],[4,0]],'#849684');
  c.restore();
}

function reeds(c,x,y,s) {
  for(let i=0;i<4;i++){
    const off=(i-1.5)*2.5*s, tip=(i%3-1)*3.3*s;
    line(c,[[x+off,y],[x+off+tip,y-(4+i%3*2.1)*s]],'#718b65',1.2*s);
  }
}

const CITY_ART = {
  jinzhou: {
    seed:42, ground:['#afbc89','#bdcc8b','#aabd7e','#8ca97b'], wash:['#d2d093','#7da276'],
    road:['#899e6d','#c6ba89','#dfcb9b','#e8d4a5'], water:['#668f83','#85b6a9','#c4d9c5'],
    mountain:['#9caf92','#8ba486','#779481','#bfc39e'], tree:'pine',
    streams:[{points:river,width:21}], pools:[],
    peaks:[[0,0,477,67,31],[569,-9,466,78,295],[-65,23,246,69,6]],
  },
  xian: {
    seed:83, ground:['#c3a574','#d5bc85','#c5a674','#b38f66'], wash:['#e6cc99','#ab845c'],
    road:['#a98a61','#c4a57a','#dfc490','#ead2a2'], water:['#8da18a','#b5ba95','#ddd4ac'],
    mountain:['#ac9277','#b09070','#907257','#d7b589'], tree:'poplar',
    streams:[], pools:[], peaks:[[-70,-14,700,135,98],[480,-14,620,112,6]],
  },
  chengdu: {
    seed:103, ground:['#81a789','#a7c490','#94b780','#74a27e'], wash:['#c5d18e','#6e9b76'],
    road:['#849975','#bbab7c','#d7c296','#e3cfa7'], water:['#5b978e','#7bb3a2','#c1d6b6'],
    mountain:['#88ab98','#7fa392','#668f83','#b2c4a4'],tree:'bamboo',
    streams:[],pools:[],peaks:[[-82,-19,620,125,72],[480,-10,602,110,16]],
  },
  hangzhou: {
    seed:154, ground:['#a8bb9a','#c6cd9c','#b5c99b','#9bb799'], wash:['#cdd9a9','#85aa87'],
    road:['#8e9d84','#afa88d','#d6ccb1','#e1d9bd'], water:['#719d9c','#91bab3','#cbdbcc'],
    mountain:['#9fb5a7','#95b1a1','#809e94','#c4cdb4'],tree:'willow',
    streams:[],pools:[],peaks:[[-25,-17,492,75,31],[565,-15,515,80,61]],
  },
  nanjing: {
    seed:197,ground:['#acac92','#c0be92','#b7b38b','#99a184'],wash:['#d3c198','#909e7a'],
    road:['#92947b','#ada18c','#cfc2a7','#e4d2b5'],water:['#77919a','#9ab4b5','#d0d9cc'],
    mountain:['#a0a398','#949b91','#838a86','#babbab'],tree:'maple',
    streams:[],pools:[],peaks:[[-90,-27,700,131,22],[410,-22,661,134,599],[846,16,251,87,521]],
  },
  beijing: {
    seed:241,ground:['#a3aa86','#c4bd91','#b6b485','#a3a17b'],wash:['#d3c19a','#93a17a'],
    road:['#929580','#b0a891','#cec8ac','#dbd2b9'],water:['#809e92','#a7bca2','#d4d7b9'],
    mountain:['#a4b3a9','#94a69c','#849b94','#bdc3ad'],tree:'cypress',
    streams:[],pools:[],peaks:[[-73,-22,644,88,27],[583,-10,562,70,471]],
  }
};

function pointSegment(x,y,a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const u=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
  return (x-a[0]-u*dx)**2+(y-a[1]-u*dy)**2;
}
function nearLine(x,y,points,r) {
  const rr=r*r;
  for(let i=1;i<points.length;i++) if(pointSegment(x,y,points[i-1],points[i])<rr)return true;
  return false;
}
function inPool(x,y,points) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j];
    if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
function sceneryAllowed(scene,x,y,r=25) {
  if(scene.roads.some(a=>nearLine(x,y,a.points,r+scene.roadWidth*.12))||scene.map.slots.some(p=>(x-p.x)**2+(y-p.y)**2<(r+3)**2))return false;
  for(const gate of scene.exits){
    if((x-gate.x)**2/(76+r)**2+(y-gate.y+17)**2/(55+r)**2<1)return false;
  }
  if(scene.art.streams.some(s=>nearLine(x,y,s.points,s.width*.55+5)))return false;
  if(scene.art.pools.some(p=>inPool(x,y,p.points)))return false;
  return !scene.occupied.some(p=>(x-p.x)**2+(y-p.y)**2<(p.r+r*.25)**2);
}

function waterPool(c,p,art,random){
  // Water reaches the frame edge on coastal and lakeside maps.
  const points=p.points;
  polygon(c,points,art.water[1],art.water[0],2.4);
  c.save();c.clip();
  const wash=c.createLinearGradient(0,0,220,600);
  wash.addColorStop(0,'rgba(228,235,203,.3)');wash.addColorStop(1,'rgba(64,119,120,.17)');
  c.fillStyle=wash;c.fillRect(0,0,W,H);
  const minX=Math.max(0,Math.min(...points.map(v=>v[0]))),maxX=Math.min(W,Math.max(...points.map(v=>v[0])));
  const minY=Math.max(0,Math.min(...points.map(v=>v[1]))),maxY=Math.min(H,Math.max(...points.map(v=>v[1])));
  for(let i=0;i<260;i++){
    const x=minX+(maxX-minX)*random(),y=minY+(maxY-minY)*random(),w=1+random()*14;
    if(!inPool(x,y,points))continue;
    line(c,[[x,y],[x+w*.6,y+.7],[x+w,y]],art.water[2],.7+random()*.65);
  }
  c.restore();
  line(c,points,art.water[2],1.2);
}

function waterway(c,s,art,random){
  const pts=s.points,w=s.width;
  smooth(c,pts,'rgba(114,137,103,.65)',w+10);smooth(c,pts,'#c9c6a0',w+4);
  smooth(c,pts,art.water[0],w);smooth(c,pts,art.water[1],Math.max(2,w-3));
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i],[a,b]=pts[i-1];
    for(let j=0;j<7;j++){
      const t=random(),xx=x*t+a*(1-t),yy=y*t+b*(1-t);
      line(c,[[xx-3,yy+2],[xx+1+random()*5,yy+2]],art.water[2],.85);
    }
    if(i%2)reeds(c,x+(i%3===0?1:-1)*w*.58,y,.73);
  }
}

function poplar(c,x,y,s,tone=0){
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,2,0,10,2.5,'rgba(70,77,45,.15)');line(c,[[0,0],[1,-18]],'#796948',2.1);
  polygon(c,[[-2,-34],[3,-30],[5,-24],[8,-21],[7,-16],[9,-12],[5,-8],[1,-7],[-4,-10],[-6,-15],[-5,-19],[-7,-22],[-3,-28]],['#8f9661','#a8a467','#969957'][tone%3]);
  polygon(c,[[-2,-34],[1,-30],[2,-25],[0,-19],[1,-13],[-3,-10],[-6,-16],[-4,-21],[-5,-23]],'#b6b478');
  c.restore();
}

function bamboo(c,x,y,s,tone=0){
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,2,1,11,3,'rgba(42,90,62,.18)');
  for(let j=0;j<4;j++){
    const dx=(j-1.5)*3.8,dy=-(20+((j+tone)%3)*5);
    line(c,[[dx*.45,0],[dx*.8,dy*.45],[dx,dy]],'#527355',1.25);
    for(let z=1;z<4;z++){
      const yy=dy*z/4.2,xx=dx*(.6+z*.1),side=(j+z)%2?1:-1;
      line(c,[[xx,yy],[xx+side*4,yy-4]],'#648360',.8);
      polygon(c,[[xx+side,yy-1],[xx+side*6,yy-6],[xx+side*10,yy-6],[xx+side*6,yy-3]],z%2?'#507f62':'#79a06f');
      polygon(c,[[xx+side*2,yy-2],[xx+side*3,yy-8],[xx+side*5,yy-11],[xx+side*5,yy-6]],'#83a873');
    }
  }
  c.restore();
}

function willow(c,x,y,s,tone=0){
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,1,1,13,3,'rgba(62,86,54,.16)');
  line(c,[[0,0],[-1,-7],[2,-15],[1,-23]],'#7c7860',2.3);
  for(let i=0;i<10;i++){
    const dx=-12+i*2.6,base=-20-Math.sin(i/3)*3;
    smooth(c,[[0,-14],[dx*.62,base-4],[dx,base],[dx*1.15,base+7+i%4*1.7]],'#7c9a69',1.1);
    smooth(c,[[dx*.57,base-1],[dx,base],[dx*1.1,base+5+i%3*1.8]],i%3?'#95af78':'#abc18e',2.2);
  }
  c.restore();
}

function maple(c,x,y,s,tone=0) {
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,2,1,10,3,'rgba(77,73,47,.17)');
  line(c,[[0,0],[-1,-10],[1,-17]],'#765c4b',2.5);
  polygon(c,[[-13,-14],[-10,-19],[-12,-21],[-6,-22],[-6,-26],[-2,-24],[2,-30],[5,-25],[9,-26],[10,-22],[15,-19],[12,-16],[15,-14],[8,-11],[2,-12],[-4,-10],[-7,-13]],['#b67853','#a78758','#a6634c'][tone%3]);
  polygon(c,[[-11,-18],[-8,-21],[-5,-21],[-4,-25],[-2,-23],[2,-28],[3,-21],[-1,-18],[-5,-16]],'#cfa16a');
  c.restore();
}
function cypress(c,x,y,s,tone=0){
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,2,0,9,2.4,'rgba(64,73,44,.16)');line(c,[[0,0],[0,-14]],'#715f48',2.3);
  polygon(c,[[-1,-32],[2,-30],[5,-21],[7,-13],[6,-8],[2,-5],[-3,-6],[-6,-9],[-5,-16],[-3,-21]],tone%2?'#657d63':'#59775f');
  polygon(c,[[-1,-31],[1,-26],[0,-19],[1,-13],[-2,-8],[-5,-10],[-4,-18]],'#8c9e77');
  c.restore();
}

const treePainters={pine,poplar,bamboo,willow,maple,cypress};

function boat(c,x,y,s,sail){
  c.save();c.translate(x,y);c.scale(s,s);
  line(c,[[-21,3],[-11,4],[6,4],[15,2]],'rgba(224,230,195,.75)',1.1);
  polygon(c,[[-21,-3],[-12,1],[2,2],[17,-1],[22,-4],[16,1],[4,5],[-11,4]],'#7a6750','#657062',.7);
  line(c,[[-16,-2],[-7,0],[8,0],[17,-2]],'#c2a577',1);
  if(sail){
    line(c,[[1,-1],[1,-28]],'#816e52',1.3);
    polygon(c,[[2,-26],[10,-22],[12,-16],[12,-10],[9,-5],[2,-6]],'#e0cf9f','#a89977',.65);
    for(let i=0;i<3;i++)line(c,[[2,-20+i*5],[11,-18+i*4]],'#c6ad7a',.7);
  }else{
    polygon(c,[[-7,-1],[-7,-5],[-4,-7],[2,-7],[7,-3],[7,0]],'#9e9070');
    line(c,[[13,-4],[21,3]],'#857456',1);
  }
  c.restore();
}

function loess(c,x,y,s,tone=0) {
  c.save();c.translate(x,y);c.scale(s,s);
  for(let j=0;j<3;j++){
    const w=48-j*9,h=-j*6;
    polygon(c,[[-w,h],[-w+4,h-7],[-w*.5,h-10],[w*.28,h-11],[w,h-7],[w-4,h+1],[w*.55,h+5],[-w*.35,h+5]],['#aa865f','#b5936b','#c19f71'][j]);
    line(c,[[-w+4,h-7],[-w*.5,h-10],[w*.28,h-11],[w,h-7]],'#ddbd88',1.2);
    for(let i=0;i<5;i++){const xx=-w*.8+i*w*.35;line(c,[[xx,h-5],[xx-1,h-1]],'#9e7c58',.7);}
  }
  c.restore();
}
function paddies(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let row=0;row<3;row++)for(let col=0;col<2;col++){
    const dx=col*24-row*9-13,dy=row*7-col*3;
    polygon(c,[[dx-18,dy],[dx-9,dy-6],[dx+14,dy-7],[dx+7,dy]],(row+col)%2?'#9aba89':'#91b39b','#c4c58e',1.05);
    line(c,[[dx-9,dy-2],[dx+1,dy-3]],'#cccf9f',.7);
  }
  c.restore();
}
function lotus(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(const [a,b,z] of [[-8,1,4],[4,2,5],[10,-2,3],[-1,-3,3]]){
    ellipse(c,a,b,z,z*.39,'#81a68a','#769d84',.55);
    line(c,[[a,b],[a+z*.65,b-.3]],'#afbe96',.5);
  }
  line(c,[[0,0],[.5,-5]],'#809c76',.8);
  polygon(c,[[-3,-6],[-1,-6],[0,-8],[1.4,-6.9],[3,-6.5],[2,-4.2],[0,-3.7],[-2,-4.3]],'#d0a8a1');
  c.restore();
}
function pagoda(c,x,y,s,p){
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,0,2,24,4,'rgba(66,77,59,.13)');
  for(let i=0;i<5;i++){
    const w=30-i*4.2, h=8-i*.58, yy=-i*8;
    block(c,-w*.42,yy,w*.8,h,4,p.wall,p.side,p.top);
    for(let k=-1;k<=1;k++)line(c,[[k*w*.23,yy-1],[k*w*.23,yy-5]],p.wood,1.6);
    tiledRoof(c,0,yy-h,w+7,4.3,p,1.9);
  }
  line(c,[[0,-39],[0,-48]],p.trim,1.1);c.restore();
}
function cityWall(c,x,y,s,p,roof=false) {
  c.save();c.translate(x,y);c.scale(s,s);
  block(c,-32,0,62,9,5,p.wall,p.side,p.top);
  masonry(c,-32,0,62,9,p);merlons(c,-31,-9,61,12,p);
  for(const dx of [-29,24]){block(c,dx-2,0,7,13,3,p.wall,p.side,p.top);merlons(c,dx-2,-13,7,2,p);}
  if(roof){block(c,-6,-8,14,6,3,p.wood,p.side,p.top);tiledRoof(c,1,-14,22,6,p,2);}
  c.restore();
}
function courtyard(c,x,y,s,p){
  c.save();c.translate(x,y);c.scale(s,s);
  polygon(c,[[-35,2],[-24,-25],[31,-23],[37,0],[22,8],[-31,8]],'#b7a780','#cab68b',1);
  for(const dx of [-21,19]){block(c,dx-2,-6,5,6,9,p.wood,p.side,p.top);tiledRoof(c,dx+4,-12,16,4,p,1.7);}
  block(c,-9,-12,18,9,4,p.wood,p.side,p.top);tiledRoof(c,0,-21,29,6,p,2);
  for(const dx of [-20,13])block(c,dx,4,11,3,2,p.wood,p.side,p.top);
  c.restore();
}

CITY_ART.jinzhou.pools=[{points:[[-4,548],[38,544],[78,550],[112,560],[151,561],[184,566],[221,578],[245,592],[286,603],[-4,603]]}];
CITY_ART.xian.streams=[{width:13,points:[[-10,522],[80,516],[154,527],[243,554],[343,561],[446,553],[529,530],[646,513],[748,518],[849,535],[1014,522]]}];
CITY_ART.chengdu.streams=[
  {width:18,points:[[641,-5],[621,57],[590,103],[564,149],[568,212],[577,270],[563,335],[552,388],[531,432],[492,471],[420,504],[340,523],[258,538],[171,556],[96,585],[52,613]]},
  {width:10,points:[[492,471],[536,489],[594,501],[655,500],[732,483],[820,459],[914,452],[1010,465]]}
];
CITY_ART.hangzhou.pools=[{points:[[-7,312],[57,307],[109,309],[159,321],[212,336],[249,354],[282,389],[322,413],[373,422],[418,428],[470,434],[522,429],[579,408],[638,375],[669,357],[691,358],[725,374],[771,403],[817,417],[865,444],[911,468],[960,480],[1010,486],[1010,610],[-7,610]]}];
CITY_ART.nanjing.pools=[{points:[[-5,452],[63,448],[129,464],[194,486],[251,502],[314,524],[363,536],[433,536],[504,521],[580,505],[644,489],[716,474],[795,471],[860,478],[922,495],[1010,511],[1010,610],[-5,610]]}];
CITY_ART.beijing.streams=[{width:12,points:[[512,-8],[512,92],[512,160],[511,240],[511,323],[512,387],[514,449],[511,465],[505,470],[456,477],[329,478],[192,478],[-12,478]]}];

const groveSites={
  jinzhou:[[25,85],[160,78],[688,80],[905,75],[978,183],[896,364],[738,479],[666,563],[341,574],[62,407],[169,412],[380,265],[30,202]],
  xian:[[22,128],[117,105],[240,77],[725,106],[939,132],[899,469],[713,544],[135,559],[300,544],[46,425],[511,258]],
  chengdu:[[38,236],[166,162],[346,114],[413,57],[818,63],[934,76],[931,341],[778,492],[615,533],[476,562],[197,505],[32,516],[359,221],[710,134]],
  hangzhou:[[55,132],[196,96],[327,58],[579,86],[795,90],[951,130],[892,432],[772,370],[669,160],[266,306],[450,358],[113,285]],
  nanjing:[[71,91],[186,88],[337,114],[535,86],[800,85],[948,93],[964,336],[853,403],[669,475],[491,469],[408,490],[66,372],[298,212]],
  beijing:[[52,104],[188,62],[390,76],[606,66],[879,75],[936,113],[919,369],[819,462],[622,487],[385,516],[60,380],[80,543]]
};

function setLandmark(scene,c,draw,x,y,s,r,extra){
  if(!sceneryAllowed(scene,x,y,r))return;
  draw(c,x,y,s,extra);
  scene.occupied.push({x,y,r});
}
function cityFeatures(c,scene,era) {
  const {map,art}=scene,k=map.id;
  function place(fn,coords,r=18,extra){
    for(const [x,y,s=1] of coords)setLandmark(scene,c,fn,x,y,s,r*s,extra);
  }
  const p=palettes[Math.min(4,Math.max(1,era))];
  if(k==='jinzhou'){
    place(terrace,[[81,119,.8],[918,476,1.0],[828,522,.8],[799,551,.7]],26);
    place(fieldHouse,[[930,426,.86],[960,433,.72]],15);
    place(crag,[[3,458,1.15],[58,475,.78],[953,586,1.17],[892,605,1.0],[988,562,.98]],23);
    boat(c,72,581,.72,era>=2);rock(c,174,579,.97);
  }else if(k==='xian'){
    place(loess,[[56,128,1.35],[143,109,.83],[314,120,1.06],[834,114,1.04],[948,150,1.31],[80,460,1.24],[400,479,.83],[613,546,1.15],[791,562,1.34],[923,451,.93],[966,448,.87]],27);
    place(terrace,[[139,490,.75],[218,516,.84],[550,449,1.03],[731,479,.8],[865,487,.83],[80,573,.85],[185,582,.84]],26,1);
    place(fieldHouse,[[73,578,.83],[790,488,.75]],17);
    if(era>=3)place((c,x,y,s)=>pagoda(c,x,y,s,p),[[870,119,1.04],[603,584,.71]],21);
  }else if(k==='chengdu'){
    place(paddies,[[105,448,1.08],[165,470,1.13],[230,494,.92],[376,521,1.14],[654,429,1.18],[700,444,1.02],[790,471,1.12],[862,501,1.08],[926,498,1.1],[900,552,1.13],[836,552,1.05],[317,543,1.16],[265,581,1.07],[413,582,1.1]],22);
    place(fieldHouse,[[740,502,.85],[794,527,.67],[243,484,.74]],16);
    place(crag,[[32,173,.89],[61,164,.61],[947,97,1.13]],23);
    if(era>=2)place((c,x,y,s)=>pagoda(c,x,y,s,p),[[896,403,.65]],15);
  }else if(k==='hangzhou'){
    boat(c,99,416,.84,era>=2);boat(c,680,490,.86,era>=2);boat(c,819,510,.49,false);
    [[21,343,.78],[43,351,.94],[74,345,.79],[226,390,.74],[270,431,.85],[292,453,.68],[597,515,.80],[628,502,.9],[772,447,.7],[806,459,.66],[939,559,.8]].forEach(args=>lotus(c,...args));
    if(era>=3)place((c,x,y,s)=>pagoda(c,x,y,s,p),[[187,120,.91],[932,426,.74]],19);
    place(fieldHouse,[[49,281,.67],[191,128,.8],[807,393,.75]],15);
  }else if(k==='nanjing'){
    boat(c,151,535,.96,era>=2);boat(c,731,528,.74,false);boat(c,873,555,.64,era>=2);
    place(crag,[[17,395,1.13],[67,405,.77],[308,518,1.04],[646,482,.87],[696,460,.83],[879,457,1.06],[980,472,1.19]],23);
    if(era>=2)place((c,x,y,s)=>cityWall(c,x,y,s,p,era>=4),[[70,405,.9],[447,120,1.2],[886,416,1.22]],25);
    place(fieldHouse,[[205,476,.87],[545,459,.9],[916,386,.77]],15);
  }else{
    // The capital's formal groves are set in pairs along the central water axis.
    for(const x of [474,550])for(const y of [55,85,115,145,455,487,517,547,577])setLandmark(scene,c,cypress,x,y,.74,8);
    if(era>=2){
      const roof={...p,roof:'#b39a58',shade:'#86774f',trim:'#d3b775'};
      place((c,x,y,s)=>courtyard(c,x,y,s,roof),[[146,495,1.12],[256,542,1.02],[740,520,1.22],[868,535,1.08],[928,118,1.03]],24);
      place((c,x,y,s)=>cityWall(c,x,y,s,roof,true),[[129,117,.83],[418,575,1.17],[859,456,.94]],25);
    }else{
      place(terrace,[[175,518,.98],[261,553,.95],[745,531,1.15],[861,548,.93]],26);
      place(fieldHouse,[[199,559,.78],[821,539,.73]],17);
    }
  }
  for(const [gx,gy] of groveSites[k]){
    // Seeded clusters preserve open sightlines around roads and construction sites.
    for(let i=0;i<13;i++){
      const ang=scene.random()*TAU,rr=Math.sqrt(scene.random()),x=gx+Math.cos(ang)*rr*59,y=gy+Math.sin(ang)*rr*28;
      if(sceneryAllowed(scene,x,y,23))scene.props.push({x,y,s:.48+scene.random()*.64,kind:art.tree,tone:i%3});
    }
  }
}

function spanCrossings(c,scene,path,era) {
  const {art,map,roadWidth}=scene;
  for(const stream of art.streams){
    let previous=null;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1];
      for(let j=1;j<stream.points.length;j++){
        const u=stream.points[j-1],v=stream.points[j],ex=v[0]-u[0],ey=v[1]-u[1],den=dx*ey-dy*ex;
        if(Math.abs(den)<.001)continue;
        const ax=u[0]-a[0],ay=u[1]-a[1],t=(ax*ey-ay*ex)/den,f=(ax*dy-ay*dx)/den;
        if(t<0||t>1||f<0||f>1)continue;
        const x=a[0]+dx*t,y=a[1]+dy*t;
        if(previous&&Math.hypot(previous[0]-x,previous[1]-y)<40)continue;
        if(nearLine(x,y,[path[0],path[0]],18))continue;
        drawBridge(c,x,y,Math.atan2(dy,dx),Math.min(1.2,Math.max(.72,stream.width/22)),map.id==='beijing',roadWidth,era);
        previous=[x,y];
      }
    }
  }
  for(const {points:pool} of art.pools){
    const lakeSpan=[];
    for(let i=1;i<path.length;i++){
      const [ax,ay]=path[i-1],[bx,by]=path[i];
      if(!inPool(ax,ay,pool))continue;
      lakeSpan.push(i-1);
      if(i%2)continue;
      const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;
      for(const side of [-1,1]){
        const x=ax-dy/len*(roadWidth*.4)*side,y=ay+dx/len*(roadWidth*.4)*side;
        line(c,[[x,y],[x,y-4]],'#98967d',2.2);
        ellipse(c,x,y-4.2,1.65,1.05,'#d5cab0');
      }
    }
    if(lakeSpan.length>3){
      const spans=lakeSpan.length>14?[.26,.74]:[.5];
      for(const fraction of spans){
        const i=lakeSpan[Math.floor(lakeSpan.length*fraction)];
        const [x,y]=path[i],[xx,yy]=path[i+1];
        drawBridge(c,x,y,Math.atan2(yy-y,xx-x),.58,true,roadWidth,era);
      }
    }
  }
}

// Flatten the same quadratic arcs used to paint the streams, so the edges of
// narrow canals and tight bends match the supports beneath a construction site.
function shorelineStream(stream){
  const controls=stream.points,points=[controls[0]];
  for(let i=1;i<controls.length-1;i++){
    const a=points.at(-1),b=controls[i],d=controls[i+1],end=[(b[0]+d[0])*.5,(b[1]+d[1])*.5];
    for(let j=1;j<=5;j++){
      const t=j/5,v=1-t;
      points.push([v*v*a[0]+2*v*t*b[0]+t*t*end[0],v*v*a[1]+2*v*t*b[1]+t*t*end[1]]);
    }
  }
  points.push(controls.at(-1));
  return {points,radius:stream.width*.5+2};
}

function shoreAccess(scene,slot,isWet){
  // Join the nearest bank or raised causeway. A small preference for the road
  // points the access inland on sites whose dry half already meets the shore.
  const {x,y}=slot,nearest=scene.map.positionAt(slot.rallyDistance,slot.rallyRouteId??0);
  const heading=Math.atan2(nearest.y-y,nearest.x-x);
  let best=null;
  for(let i=0;i<24;i++){
    const a=heading+i*TAU/24,dx=Math.cos(a),dy=Math.sin(a);
    const edge=1/Math.hypot(dx/46,dy/23);
    for(let length=edge+14;length<255;length+=6){
      const ex=x+length*dx,ey=y+length*dy;
      if(ex<4||ex>W-4||ey<5||ey>H-5)break;
      const reachesLand=!isWet(ex,ey)&&!isWet(ex+dx*5,ey+dy*5);
      if(!reachesLand&&!scene.roads.some(a=>nearLine(ex,ey,a.points,scene.roadWidth*.34)))continue;
      const score=length-edge*.7+9*(1-Math.cos(a-heading))+(reachesLand?0:9);
      if(!best||score<best.score)best={ex,ey,score,dx,dy,length};
      break;
    }
  }
  return best;
}

function waterfrontSites(c,scene,age){
  const {map,art}=scene,streams=art.streams.map(shorelineStream);
  const inLake=(x,y)=>art.pools.some(p=>inPool(x,y,p.points));
  const isWet=(x,y)=>inLake(x,y)||streams.some(s=>nearLine(x,y,s.points,s.radius));
  for(const slot of map.slots){
    const {x,y}=slot;
    let water=false,lake=false;
    // Sample the entire projected foundation, catching shore-straddling plots
    // even when their center point is dry.
    for(let dy=-18;dy<=18;dy+=6){
      const half=42*Math.sqrt(1-(dy/22)**2);
      for(let dx=-half;dx<=half;dx+=6){
        if(!isWet(x+dx,y+dy))continue;
        water=true;
        if(inLake(x+dx,y+dy))lake=true;
      }
    }
    if(!water)continue;
    const access=shoreAccess(scene,slot,isWet);
    const stone=age>=3;
    if(access){
      const {ex,ey,dx,dy,length}=access,nx=-dy,ny=dx;
      const at=(s,w)=>[x+s*dx+w*nx,y+s*dy+w*ny];
      line(c,[[x+1,y+4],[ex+1,ey+4]],'rgba(54,76,67,.28)',12);
      line(c,[[x,y],[ex,ey]],stone?'#80877b':'#796d52',12);
      line(c,[[x,y],[ex,ey]],stone?'#c6c5ac':'#c8ab7c',9);
      for(let s=12;s<length-2;s+=stone?8:5){
        line(c,[at(s,-4),at(s,4)],stone?'#a3a48e':'#9e825d',.9);
      }
      for(let side of [-1,1])for(let s=15;s<length-3;s+=17){
        const [px,py]=at(s,side*5.5);
        line(c,[[px,py+2],[px,py-3]],stone?'#858b7e':'#837252',2);
        ellipse(c,px,py-3,1.25,.8,stone?'#d5d4b9':'#d8c398');
      }
    }
    c.save();c.translate(x,y);
    if(lake){
      const edge=[[-46,0],[-40,-11],[-25,-18],[-3,-21],[22,-20],[36,-14],[45,-5],[45,3],[34,13],[15,19],[-11,19],[-33,12]];
      polygon(c,edge.map(([a,b])=>[a+1,b+4]),'#929480',art.water[2],2.3);
      polygon(c,edge,art.ground[2],stone?'#aeb29b':'#bfc594',2);
      for(const [a,b] of [[-36,8],[-26,14],[18,16],[33,10]])line(c,[[a,b+2],[a+3,b+1]],'#c2c2a8',1.3);
      reeds(c,-37,-7,.8);rock(c,29,11,.52);
    }else{
      // Pile-built wharves keep the canal visibly open underneath.
      const edge=[[-45,-7],[-32,-19],[28,-19],[45,-7],[45,8],[29,18],[-30,18],[-45,7]];
      for(const [a,b] of [[-42,6],[-28,16],[0,16],[28,16],[42,7]]){
        line(c,[[a,b],[a,b+6]],stone?'#7f8478':'#756e53',3.3);
        line(c,[[a-2,b+6.8],[a+3,b+6.8]],art.water[2],1);
      }
      polygon(c,edge,stone?'#bab9a1':'#b59b72',stone?'#8b9180':'#84785e',2);
      c.save();c.clip();
      for(let j=-18;j<=18;j+=stone?7:5)line(c,[[-46,j],[46,j]],stone?'#a1a591':'#9d8866',.75);
      c.restore();
      for(const [a,b] of [[-42,-6],[-32,-16],[29,-16],[42,-6],[-42,6],[42,6]]){
        line(c,[[a,b+1],[a,b-3]],stone?'#929585':'#89775b',2.4);
        ellipse(c,a,b-3,1.5,.9,stone?'#d4d2ba':'#d6bd94');
      }
    }
    c.restore();
  }
}

function fortLandings(c,scene,era){
  for(const gate of scene.exits){
    const {x,y}=gate;
    if(![[-32,-5],[0,0],[30,-8],[42,3],[12,12]].some(([dx,dy])=>scene.isWater(x+dx,y+dy)))continue;
    const stone=era>1,top=era===6?'#859f94':scene.art.ground[2];
    const pad=[[-47,-4],[-39,-15],[-14,-22],[15,-23],[42,-15],[58,-6],[59,3],[41,15],[13,19],[-18,16],[-40,8]];
    c.save();c.translate(x,y);
    polygon(c,pad.map(([xx,yy])=>[xx+1,yy+4]),stone?'#7f8982':'#8d8b71',scene.art.water[2],1.6);
    polygon(c,pad,top,stone?'#b0b8a5':'#b5bb93',1.2);
    for(const [xx,yy] of [[-27,14],[2,19],[24,17],[45,13]]){
      line(c,[[xx,yy],[xx+3,yy+.4]],stone?'#c6c9b2':'#c1bf97',1.0);
    }
    c.restore();
  }
}

function landscape(c,map,era) {
  const art=CITY_ART[map.id], random=rng(422700+art.seed);
  const roads=(map.roadSegments??[map]).map(segment=>({path:segment.path,points:segment.path.map(p=>[p.x,p.y])}));
  const scene={art,map,roads,roadWidth:map.roadWidth??48,exits:map.exits??[map.gate],random,props:[],occupied:[]};
  const waterLines=art.streams.map(shorelineStream);
  scene.allowsLandmark=(x,y,r=25)=>sceneryAllowed(scene,x,y,r);
  scene.isWater=(x,y)=>art.pools.some(p=>inPool(x,y,p.points))||waterLines.some(s=>nearLine(x,y,s.points,s.radius));
  c.lineJoin='round';c.lineCap='round';
  const ground=c.createLinearGradient(0,0,180,H);
  [0,.32,.64,1].forEach((stop,i)=>ground.addColorStop(stop,art.ground[i]));
  c.fillStyle=ground;c.fillRect(0,0,W,H);
  for(let i=0;i<85;i++){
    const x=random()*W,y=random()*H,w=16+random()*69;
    c.save();c.globalAlpha=.12+random()*.17;
    polygon(c,[[x-w,y],[x-w*.5,y-10],[x+w*.2,y-16],[x+w,y-7],[x+w*.66,y+5],[x-w*.56,y+6]],art.wash[i%3?0:1]);c.restore();
  }
  for(let i=0;i<1050;i++){
    const x=random()*W,y=random()*H,w=1+random()*4;
    line(c,[[x,y],[x+w,y-random()*1.2]],i%3?'rgba(90,107,72,.20)':'rgba(235,224,171,.46)',.8+random()*.5);
  }
  for(const args of art.peaks)mountainRange(c,...args,art.mountain);
  for(const p of art.pools)waterPool(c,p,art,random);
  for(const stream of art.streams)waterway(c,stream,art,random);
  cityFeatures(c,scene,era);
  for(let i=0;i<66;i++){
    const x=random()*W,y=66+random()*(H-66);
    if(sceneryAllowed(scene,x,y,23))scene.props.push({x,y,s:.3+random()*.36,kind:'rock'});
  }
  scene.props.sort((a,b)=>a.y-b.y);
  for(const p of scene.props)(treePainters[p.kind]||rock)(c,p.x,p.y,p.s,p.tone);
  paintEraEnvironment(c,scene,era,'land');
  waterfrontSites(c,scene,era);
  fortLandings(c,scene,era);
  drawRoads(c,scene,era);
  for(const road of roads)spanCrossings(c,scene,road.points,era);
  for(const start of map.entrances??[map.path[0]]){
    const toward=roads.find(r=>Math.hypot(r.path[0].x-start.x,r.path[0].y-start.y)<3)?.path[2]??map.path[2];
    const dx=toward.x-start.x,dy=toward.y-start.y,len=Math.hypot(dx,dy)||1,hw=scene.roadWidth*.52;
    for(const side of [-1,1]){
      const x=start.x+(dx*(side<0?15:28)-dy*hw*side)/len,y=start.y+(dy*(side<0?15:28)+dx*hw*side)/len;
      banner(c,x,y,side<0?.78:.6,'#ad513c');
    }
  }
  paintEraEnvironment(c,scene,era,'lights');
}

function mountainRange(c,x,y,w,h,seed,palette) {
  const rand=rng(seed),interval=w/8;
  const tops=[];
  for(let i=0;i<=8;i++) tops.push([x+i*interval,y+rand()*h*.49]);
  polygon(c,[[x,y-15],[x+w,y-15],...tops.slice().reverse().map(([a,b])=>[a,b+h*.31])],palette[0]);
  for(let i=0;i<tops.length-1;i++){
    const [a,b]=tops[i]; const width=interval*(1.35+rand()*.65),height=h*(.43+rand()*.36);
    const tx=a+width*.49,ty=b-height*.25;
    polygon(c,[[a-width*.18,b+height*.75],[tx-width*.23,ty+height*.24],[tx-width*.18,ty+height*.19],[tx,ty],[tx+width*.12,ty+height*.05],[a+width,b+height*.81],[a+width*.55,b+height*.9]],palette[1]);
    polygon(c,[[tx,ty],[tx+width*.12,ty+height*.05],[a+width,b+height*.81],[a+width*.64,b+height*.67],[tx+width*.06,ty+height*.32]],palette[2]);
    line(c,[[tx-width*.33,ty+height*.40],[tx-width*.15,ty+height*.18],[tx,ty]],palette[3],1.5);
  }
  const fog=c.createLinearGradient(0,y+h*.32,0,y+h*.82);
  fog.addColorStop(0,'rgba(187,198,148,0)'); fog.addColorStop(.68,'rgba(190,201,151,.43)'); fog.addColorStop(1,'rgba(190,201,151,0)');
  c.fillStyle=fog;c.fillRect(x-5,y+h*.20,w+20,h*.8);
}

function crag(c,x,y,s) {
  c.save(); c.translate(x,y); c.scale(s,s);
  polygon(c,[[-46,1],[-44,-17],[-32,-20],[-28,-29],[-3,-33],[11,-29],[33,-29],[46,-19],[42,-3],[24,4],[-11,7]],'#7f927a');
  polygon(c,[[-44,-17],[-27,-14],[-5,-18],[11,-15],[36,-20],[46,-19],[33,-29],[10,-29],[-4,-33],[-27,-28],[-31,-21]],'#a7b58a');
  line(c,[[-42,-15],[-27,-12],[-7,-17],[8,-14],[32,-18]],'#c0c394',2);
  for(const [a,b,d] of [[-28,-14,12],[-14,-15,8],[8,-13,19],[22,-13,12],[36,-17,10]]) line(c,[[a,b],[a-2,b+d*.6],[a-2,b+d]],'#667f70',1.5);
  c.restore();
}

function terrace(c,x,y,s,alternate) {
  c.save(); c.translate(x,y); c.scale(s,s);
  const p=[[-52,0],[-13,-18],[50,-12],[63,0],[13,20],[-40,16]];
  polygon(c,p,'#7f9669','#778d66',1.2);
  polygon(c,p.map(([x,y])=>[x,y-3]),alternate?'#c0b77a':'#a8ac70','#d1c48c',1.1);
  for(let i=0;i<7;i++){
    const u=i/6;
    line(c,[[-43+u*47,-2-u*13],[-20+u*33,1-u*10],[4+u*36,5-u*9],[16+u*32,8-u*10]],alternate?'#a39462':'#8e9b62',1.5);
  }
  c.restore();
}

function fieldHouse(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,3,1,17,4,'rgba(72,83,51,.18)');
  block(c,-13,0,20,11,6,'#cabb8f','#a79e7a','#d2c49a');
  polygon(c,[[-17,-10],[-5,-19],[12,-19],[17,-13],[8,-8]],'#827d66');
  line(c,[[-16,-10],[7,-8],[17,-13]],'#716d5b',1.4);
  c.fillStyle='#7c765b'; c.fillRect(-2,-7,4,7);
  c.restore();
}

function offsetRoad(path,offset){
  return path.map((p,i)=>{
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const length=Math.hypot(b.x-a.x,b.y-a.y)||1;
    return [p.x-(b.y-a.y)*offset/length,p.y+(b.x-a.x)*offset/length];
  });
}

function drawRoads(c,scene,age) {
  const {art,roads,random,roadWidth:width}=scene;
  c.save();c.lineCap='round';c.lineJoin='round';
  // Layer every branch's shoulders before any surface. Junctions then share
  // one continuous roadbed without circles, dark seams or blocked approaches.
  const surfaces=age===6?['#657a74','#8da79c','#b6c5b4','#bdcdbf']:art.road;
  for(const [i,w] of [[0,width],[1,width-4],[2,width-9],[3,width-14]]){
    for(const r of roads)line(c,r.points,surfaces[i],w);
  }
  if(age===5){
    // Stroke once so translucent pavement has no dark disks at shared nodes.
    c.beginPath();
    for(const r of roads){
      c.moveTo(...r.points[0]);
      for(let i=1;i<r.points.length;i++)c.lineTo(...r.points[i]);
    }
    c.strokeStyle='rgba(113,128,121,.25)';c.lineWidth=width-12;c.stroke();
  }
  for(const segment of roads)roadDetail(c,random,segment.path,age,width);
  // Discrete paired waymarks follow the outgoing arms on the actual network.
  // Keep them away from the shared center, where two branches are overdrawn.
  for(const junction of scene.map.junctions??[]){
    for(const r of roads){
      if(Math.hypot(r.path[0].x-junction.x,r.path[0].y-junction.y)>1)continue;
      const i=r.path.findIndex(p=>Math.hypot(p.x-junction.x,p.y-junction.y)>33);
      if(i<1)continue;
      const p=r.path[i],q=r.path[i-1];
      c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(p.y-q.y,p.x-q.x));
      const night=age===6;
      for(const y of [-1,1]){
        line(c,[[-3.7,y*4.5],[1.6,y*1.1]],night?'#567b78':'rgba(135,113,78,.45)',2);
        line(c,[[-3.2,y*4.5],[1.2,y*1.2]],night?'#adede4':'rgba(233,207,158,.95)',.85);
      }
      c.restore();
    }
  }
  c.restore();
}

function roadDetail(c,rand,path,age,width) {
  c.save();
  for(const side of [-1,1]){
    line(c,offsetRoad(path,side*(width/2-8)),age===6?'rgba(56,111,112,.49)':'rgba(142,121,83,.29)',1);
    if(age===6){
      c.setLineDash([8,22]);line(c,offsetRoad(path,side*(width/2-6)),'#d6eee0',1.65);c.setLineDash([]);
    }
    if(age<4){
      c.setLineDash([21,14,9,17]);line(c,offsetRoad(path,side*7.8),'rgba(175,145,97,.20)',1.25);c.setLineDash([]);
    }
  }
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(!len)continue;
    const nx=-dy/len,ny=dx/len;
    if(age>=3 && i%3===0){
      const offset=(i%2===0?-1:1)*(6+rand()*8),u=rand();
      const x=a.x+u*dx+nx*offset,y=a.y+u*dy+ny*offset;
      line(c,[[x-nx*3.3,y-ny*3.3],[x+nx*3.3,y+ny*3.3]],age>=5?'rgba(113,126,117,.25)':'rgba(143,134,104,.29)',.8);
    }
    for(let k=0;k<Math.ceil(len/2.8);k++){
      const u=rand(), off=(rand()-.5)*35, x=a.x+dx*u+nx*off,y=a.y+dy*u+ny*off;
      if(rand()<.50)continue;
      line(c,[[x,y],[x+1+rand()*2.5,y-rand()*.8]],age===6?'rgba(109,139,125,.48)':Math.abs(off)>13?'#baa47b':'#cdb88f',.8);
    }
  }
  c.restore();
}

function drawBridge(c,x,y,angle,span,stone,width=48,era=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(span,(width-9)/34);
  ellipse(c,0,10,34,16,'rgba(72,82,55,.2)');
  if(era>=5){
    polygon(c,[[-31,-17],[31,-17],[31,17],[-31,17]],era===6?'#9cb6ad':'#aaa99a','#738880',1.25);
    for(let i=-29;i<31;i+=8){
      line(c,[[i,-15],[i,15]],'rgba(93,118,110,.34)',.85);
      line(c,[[i+2,-13],[i+5,-13]],'#c8d4c3',.85);
    }
    for(const yy of [-16,16]){
      line(c,[[-32,yy],[32,yy]],'#597473',2.5);
      for(let i=-29;i<32;i+=12){
        line(c,[[i,yy],[i,yy-3.5]],'#557878',1.6);
        line(c,[[i,yy-3.5],[i+7,yy-3.5]],era===6?'#8fefe1':'#d6d9c6',1.5);
      }
    }
    c.restore();return;
  }
  polygon(c,[[-31,-17],[31,-17],[31,16],[-31,16]],stone?'#adab99':'#a88763',stone?'#8b8d7e':'#8c7859',1.3);
  for(let i=-27;i<31;i+=6){
    polygon(c,[[i,-16],[i+4.8,-16],[i+5.5,16],[i,16]],stone?(i%3?'#c3bda5':'#d0c9b4'):(i%3?'#c3a579':'#cfb084'));
    line(c,[[i+1,-11],[i+3,-10]],'#a98e66',1);
  }
  for(const y of [-17,16]){
    line(c,[[-32,y-5],[-17,y-6],[12,y-6],[32,y-5]],'#846c50',2.4);
    for(const x of [-31,-13,13,31]){line(c,[[x,y+1],[x,y-9]],'#8e7454',2.7);ellipse(c,x,y-9,1.7,1,'#cfb58a');}
  }
  c.restore();
}

function banner(c,x,y,s,color) {
  c.save(); c.translate(x,y); c.scale(s,s);
  line(c,[[0,1],[0,-29]],'#655b45',2.2);
  polygon(c,[[1,-28],[14,-25],[10,-20],[13,-18],[1,-20]],color);
  line(c,[[2,-27],[10,-25]],'#e4bf7d',1);
  ellipse(c,0,-29,1.5,1.5,'#d2b98a'); c.restore();
}

const palettes=[
  {wall:'#ae8251',side:'#805d3b',top:'#d5b57e',wood:'#8d6040',roof:'#a78750',shade:'#765d39',trim:'#dfbf76'},
  {wall:'#bc9b65',side:'#987744',top:'#ddc18e',wood:'#875b3e',roof:'#917b54',shade:'#665c45',trim:'#d6b17b'},
  {wall:'#b4a582',side:'#8a816b',top:'#dbca9c',wood:'#915c3d',roof:'#6f7870',shade:'#4c5b54',trim:'#c7b283'},
  {wall:'#c3af89',side:'#958c74',top:'#e1ccaa',wood:'#a65a3f',roof:'#668379',shade:'#465c58',trim:'#d5ae71'},
  {wall:'#a9a499',side:'#7d8075',top:'#d0c8af',wood:'#ab5943',roof:'#577b71',shade:'#405b55',trim:'#d3b071'},
  {wall:'#a7b6ab',side:'#7a8d83',top:'#cbd3c0',wood:'#687b70',roof:'#6d857d',shade:'#485f57',trim:'#c6b67e'},
  {wall:'#b9cbc3',side:'#648484',top:'#e3ebd9',wood:'#627e79',roof:'#305f68',shade:'#274952',trim:'#80e1cc'}
];

function tiledRoof(c,x,y,w,h,p,upturn=3) {
  polygon(c,[[x-w/2-2,y-upturn],[x-w*.32,y-h*.42],[x-w*.18,y-h],[x+w*.22,y-h-1],[x+w*.37,y-h*.29],[x+w/2+3,y-upturn-1],[x+w*.44,y+2],[x-w*.39,y+3]],p.shade,ink,.95);
  polygon(c,[[x-w/2-1,y-upturn],[x-w*.32,y-h*.40],[x-w*.18,y-h],[x+w*.22,y-h-1],[x+w*.07,y-h*.41],[x-w*.02,y-1],[x-w*.34,y+1]],p.roof);
  for(let i=1;i<=5;i++){
    const u=i/6;
    line(c,[[x-w*.18+u*w*.38,y-h+.3],[x-w*.42+u*w*.84,y]],p.trim,.52);
  }
  line(c,[[x-w/2-2,y-upturn],[x-w*.37,y+1],[x+w*.12,y+1],[x+w*.43,y],[x+w/2+3,y-upturn-1]],p.trim,1.15);
  line(c,[[x-w*.19-1,y-h-.4],[x+w*.22+1,y-h-1.4]],p.shade,1.8);
}

function thatch(c,x,y,w,h) {
  polygon(c,[[x-w*.56,y],[x-w*.13,y-h],[x+w*.2,y-h],[x+w*.56,y-2],[x+w*.37,y+2],[x-w*.41,y+3]],'#b59b60','#806f47',1);
  for(let i=1;i<8;i++){
    const u=i/8;
    line(c,[[x-w*.13+w*.32*u,y-h+1],[x-w*.48+w*.97*u,y+1]],i%2?'#d6b977':'#a48a56',.8);
  }
}

function flag(c,x,y,color,scale=1) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  line(c,[[0,0],[0,-17]],'#655e49',1.8);
  polygon(c,[[1,-17],[12,-15],[9,-11],[10,-9],[1,-11]],color,'#6c624a',.45);
  line(c,[[2,-15],[7,-14]],'#e7ca87',1);
  c.restore();
}

function merlons(c,x,y,w,n,p) {
  const step=w/n;
  for(let i=0;i<n;i++)block(c,x+i*step,y,step*.52,3.5,1.4,p.wall,p.side,p.top);
}

function masonry(c,x,y,w,h,p) {
  for(let j=1;j<Math.ceil(h/4.3);j++){
    const yy=y-j*4.3;
    line(c,[[x+1,yy],[x+w-1,yy]],p.side,.42);
    for(let xx=x+2+(j%2)*4;xx<x+w-1;xx+=8.3)line(c,[[xx,yy+.3],[xx,Math.min(y,yy+3.3)]],p.side,.4);
  }
}

function pad(c,slot,emphasis,scale) {
  const {x,y,id}=slot;
  const rand=rng(180+id);
  c.save();c.translate(x,y);c.scale(scale,scale);
  ellipse(c,1,3,21,9,'rgba(68,79,49,.16)');
  polygon(c,[[-20,-3],[-14,-10],[-2,-13],[12,-10],[20,-4],[19,3],[8,9],[-7,10],[-19,4]],'#b9ad84','#8b926b',1.1);
  polygon(c,[[-18,-4],[-11,-10],[2,-11],[13,-8],[18,-3],[16,2],[6,7],[-8,7],[-16,2]],emphasis?'#eed39a':'#d0bc8f');
  for(let i=0;i<6;i++){
    const a=i*TAU/6,r=15+rand()*1.5;
    ellipse(c,Math.cos(a)*r,Math.sin(a)*r*.48-2,1.5,1, i%2?'#d9c9a2':'#af9e77');
  }
  line(c,[[0,-6.3],[0,3.7]],'#776443',3.1); line(c,[[-5.7,-1.3],[5.7,-1.3]],'#776443',3.1);
  if(emphasis)ellipse(c,0,-2,21,11,null,'#e8be69',2);
  c.restore();
}

// Prepaint small shaded meshes at four samples per local model unit. The
// battlefield then draws one sprite per solid, including on high-DPI phones.
const solidSprites=new Map();
function paintSolid(c,key,bounds,build) {
  let sprite=solidSprites.get(key);
  if(!sprite){
    const paint=compileSpriteMesh(build);
    const tile=c.canvas?.ownerDocument?.createElement('canvas');
    if(tile){
      const [x,y,w,h]=bounds,k=4;
      tile.width=w*k;tile.height=h*k;
      const tc=tile.getContext('2d');
      tc.setTransform(k,0,0,k,-x*k,-y*k);paint(tc);
      sprite=ctx=>ctx.drawImage(tile,x,y,w,h);
    }else sprite=paint;
    solidSprites.set(key,sprite);
  }
  sprite(c);
}

const unitTiles=new Map();
function unitTile(c,key,bounds,draw){
  let sprite=unitTiles.get(key);
  if(!sprite){
    const [x,y,w,h]=bounds,k=10;
    const tile=c.canvas?.ownerDocument?.createElement?.('canvas') ??
      (typeof OffscreenCanvas==='function'?new OffscreenCanvas(w*k,h*k):null);
    if(!tile){draw(c);return;}
    tile.width=Math.ceil(w*k);tile.height=Math.ceil(h*k);
    const tc=tile.getContext('2d');tc.setTransform(k,0,0,k,-x*k,-y*k);
    tc.lineJoin='round';tc.lineCap='round';draw(tc);
    sprite={tile,x,y,w,h};unitTiles.set(key,sprite);
  }
  c.drawImage(sprite.tile,sprite.x,sprite.y,sprite.w,sprite.h);
}

function base(c,p,age,w=22) {
  ellipse(c,2,2,w*.70,4.5,'rgba(50,65,43,.22)');
  paintSolid(c,'base/'+age+'/'+w,[-31,-13,63,28],m=>{
    m.block(0,0,-2.6,w*.96,w*.47,2.4,age<2?p.wood:p.side,age<2?1.1:.3);
    m.block(0,0,-.3,w*.91,w*.43,1.25,p.top,.25);
  });
}

function archer(c,p,age,level) {
  base(c,p,age,25);
  if(age<=1){
    for(const x of [-6.8,5.8]){
      line(c,[[x,0],[x*.79,-20]],p.wood,2.8);
      line(c,[[x,-8],[x*-1,-17]],p.side,1.15);
    }
    block(c,-9,-16,16,5.7,3,p.wall,p.side,p.top,ink);
    for(const x of [-6.5,6])line(c,[[x,-22],[x,-28]],p.wood,1.5);
    if(age===0)thatch(c,0,-27,22,6);else tiledRoof(c,0,-27,24,7,p,1.2);
  } else if(age===5){
    block(c,-9,0,16,19,4,p.wall,p.side,p.top,ink);
    block(c,-10,-18,19,8,4,p.side,p.shade,p.top,ink);
    for(const x of [-7,-1,5])line(c,[[x,-22],[x+3,-22]],'#bbd8c8',1.6);
    block(c,-11,-26,21,2.3,4,p.wall,p.side,p.top,ink);
    line(c,[[5,-29],[6,-36]],p.shade,1.2);
  } else {
    block(c,-8,0,14,17,4,p.wall,p.side,p.top,ink);
    if(age===4)masonry(c,-8,0,14,17,p);
    block(c,-9,-14,17,6,3,p.wood,p.side,p.top,ink);
    for(const x of [-7,-.7,6])line(c,[[x,-19],[x,-26]],p.wood,1.8);
    tiledRoof(c,0,-25,25,age>=3?8:6,p,age>=3?3:1);
    if(age===4){line(c,[[0,-32],[0,-35]],p.trim,1.1);}
  }
  if(level>=2)flag(c,-9,-17,'#587f89',.66);
  if(level>=3)flag(c,10,-18,'#587f89',.65);
}

function artillery(c,p,age,level) {
  base(c,p,age,30);
  if(age<=2){
    block(c,-11,0,19,4,4,p.wood,p.side,p.top,ink);
    for(const x of [-8,6])ellipse(c,x,0,3.3,3.2,p.side,ink,.7);
    line(c,[[-7,-4],[-2,-16],[7,-4]],p.wood,3.8);
    line(c,[[-9,-6],[8,-22]],'#756447',3.4);
    ellipse(c,9,-23,4.7,3.2,'#918263',ink,1);
    ellipse(c,10,-24.5,2.8,2.5,'#a9a58a');
    if(age===2){block(c,-14,-2,4,7,1,p.wall,p.side,p.top);block(c,10,-2,4,7,1,p.wall,p.side,p.top);}
  } else {
    block(c,-12,1,21,7,5,p.wall,p.side,p.top,ink);
    if(age===4)masonry(c,-12,1,21,7,p);
    const barrel=age===5?'#667f75':'#646d60';
    ellipse(c,0,-6,7,4.7,barrel,ink,1);
    line(c,[[0,-8],[10,-17]],ink,7);
    line(c,[[0,-9],[10,-18]],barrel,4.7);
    ellipse(c,10.3,-18,3.2,2.4,'#45564c',ink,.8);
    if(age===5){
      polygon(c,[[-8,-6],[-7,-13],[0,-16],[7,-12],[5,-7]],p.roof,ink,.8);
      line(c,[[-9,-3],[-6,-3]],p.trim,1);
    } else {ellipse(c,-7,-3,3.3,3.2,p.wood,ink,.8);}
  }
  if(level>=2){ellipse(c,-11,-2,2.3,2,'#60685a');ellipse(c,-14,0,2.3,2,'#747766');}
  if(level>=3)flag(c,-13,-6,'#ad724d',.78);
}

// Unscaled body/roof extents drive artwork and pointer selection together.
const silhouettes = {
  archer: { half:14, height:36, foot:18 },
  artillery: { half:16, height:25, foot:21 },
  barracks: { half:23, height:28, foot:25, production:true },
  stable: { half:25, height:29, foot:25, production:true },
  fire: { half:15, height:33, foot:18 },
  frost: { half:15, height:33, foot:18 },
  drum: { half:18, height:30, foot:20 },
  ballista: { half:17, height:28, foot:21 }, volley: { half:17, height:35, foot:20 },
  mint: { half:18, height:23, foot:22 }, infirmary: { half:21, height:24, foot:22 },
  beacon: { half:13, height:34, foot:19 },
  repeater:{half:17,height:28,foot:21},tempest:{half:14,height:35,foot:22},
  drone:{half:17,height:28,foot:23},laser:{half:16,height:32,foot:21},
  pulse:{half:15,height:31,foot:20},gravity:{half:15,height:34,foot:20}
};
function battleSizes(width,thumbnail=false) {
  if(thumbnail)return {pad:1,tower:1.24,production:1.24,unit:1};
  const extra=Math.max(1,Math.min(1.32,1+(760-width)/1150));
  return {pad:1.32*extra,tower:1.55*extra,production:1.83*extra,unit:1.62*extra};
}
function buildingScale(type,sizes){return silhouettes[type]?.production?sizes.production:sizes.tower;}

const mountCoats=[
  {light:'#efc58a',mid:'#c29158',shade:'#8b603e',mane:'#665044',cloth:'#699285',trim:'#e1c08a'},
  {light:'#daba83',mid:'#a58058',shade:'#6c5749',mane:'#4c4541',cloth:'#477c71',trim:'#d8ab62'},
  {light:'#e4a375',mid:'#ae6745',shade:'#744536',mane:'#4b3732',cloth:'#717e73',trim:'#e9be74'},
  {light:'#f7e4c0',mid:'#d0bb95',shade:'#928a7e',mane:'#776557',cloth:'#318681',trim:'#ecc66c'},
  {light:'#d19a74',mid:'#915d42',shade:'#59463d',mane:'#3d3534',cloth:'#447978',trim:'#dcae65'},
  {light:'#c39778',mid:'#86624e',shade:'#5c4e48',mane:'#423d38',cloth:'#657c68',trim:'#c5b28a'},
  {light:'#c9e2d4',mid:'#729c9d',shade:'#43636b',mane:'#334850',cloth:'#466d73',trim:'#91f1d2'}
];

// Draw the outline from curved segments so the illustrated anatomy survives
// magnification in the roster. The moving legs remain separate from the coat.
function coatShape(c,commands,fill,stroke,width=.55){
  c.beginPath();
  for(const [i,p] of commands.entries()){
    if(i===0)c.moveTo(...p);
    else if(p.length===2)c.lineTo(...p);
    else if(p.length===4)c.quadraticCurveTo(...p);
    else c.bezierCurveTo(...p);
  }
  c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}

function mountTorso(c,p,age,rider){
  const dark='#493e37',shine=c.createLinearGradient(-5,-15,5,-3);
  shine.addColorStop(0,p.light);shine.addColorStop(.52,p.mid);shine.addColorStop(1,p.shade);
  coatShape(c,[[-8.5,-6],[-9.4,-10.2,-5.8,-12,-3,-11.2],[-.5,-10.9,1.4,-10,3.3,-12],
    [4.7,-13.7,4.8,-15.8,6.9,-16.8],[7.4,-19.1,8.5,-19.5],[8.7,-17.2],[10.6,-18.2],[10.3,-16.4],
    [10.5,-15.2,11.6,-13.9,13.3,-13],[14,-12.2,13.9,-11.2,13,-10.6],
    [11.9,-10.5,10.4,-10.9,9.1,-11],[8,-10,7.8,-8.2,6.9,-6.4],
    [6.1,-4.4,4.5,-4,2.9,-4.9],[.6,-5.8,-.4,-4.6,-2.9,-4.55],
    [-5,-4.3,-6.3,-3.8,-7.8,-4.3],[-8.6,-4.8,-8.5,-6]],shine,dark,.65);
  coatShape(c,[[-7.9,-6.7],[-8.2,-9.9,-5.2,-10.9,-3.7,-10.35],[-4.8,-10.15,-5.8,-8.6,-5.8,-7],[-6.6,-5.1,-7.65,-5.25,-7.9,-6.7]],p.light);
  coatShape(c,[[2,-7.7],[3.4,-8.9,5.2,-11.9,6.4,-13.5],[6.3,-11.9,5.2,-8.7,5.35,-7.9],[5.3,-6.8,4.1,-5.7,2.9,-6.1]],p.light);
  coatShape(c,[[2.1,-11.25],[3.7,-12.5,4.7,-16.8,7.4,-17.2],[7.1,-16.5,7.6,-15.9,7.9,-15.6],
    [7.1,-15.4,6.2,-15.35,5.6,-14.6],[5.5,-15],[4.6,-13.6,4.7,-12.8],[4.1,-13.2],[3.5,-11.6,3.5,-11]],p.mane,dark,.35);
  coatShape(c,[[8.3,-16.8],[9.25,-16.6,9.95,-15.3,10.15,-14.4],[10.5,-13.4,11.8,-12.5,12.9,-12.2],
    [12.6,-11.8,11.4,-11.8,10.9,-12.25],[10,-13.25,8.55,-14.4,8.3,-16.8]],p.light);
  line(c,[[7.45,-17.05],[8.25,-18.5]],p.shade,.38);
  ellipse(c,9.42,-15.22,.56,.48,'#392d2c');ellipse(c,9.58,-15.38,.18,.16,'#fff3c7');
  ellipse(c,12.97,-11.85,.43,.25,p.shade);
  if(age!==0||rider){
    line(c,[[7.4,-16.05],[8.23,-14.7],[10.5,-12.3],[12.45,-11.1]],p.cloth,1.05);
    line(c,[[7.5,-15.95],[8.3,-14.65],[10.55,-12.35]],p.trim,.38);
    line(c,[[11.35,-13.05],[10.77,-11.8]],p.trim,.64);
    ellipse(c,10.43,-12.03,.52,.46,p.trim,dark,.28);
  }
  if(!rider)return;
  const drape=age===0?[[-5.7,-10],[-2.8,-10.82,2.2,-10.6,3.7,-9.5],[2.65,-6.4],[1.7,-6.6],[.4,-5.65],[-.8,-6.15],[-2.1,-5.8],[-2.8,-6.45],[-4.5,-6.04]]:
    age===2||age===4?[[-6.2,-9.9],[-5.5,-10.8,1.1,-11.1,4.05,-9.52],[3.45,-6],[2.3,-4.6],[.85,-5.3],[-.3,-4.3],[-1.6,-5.15],[-3.2,-4.85],[-5.1,-5.4]]:
    [[-6.4,-10.1],[-4.2,-11.35,2.8,-10.65,4.22,-9.35],[2.9,-5.8],[.2,-4.5],[-3.5,-5.3],[-5.67,-6]];
  coatShape(c,drape,p.cloth,dark,.5);
  line(c,[[-5.5,-6.7],[-3.2,-6],[.05,-5.3],[2.7,-6.45]],p.trim,.68);
  if(age===0){
    for(const [x,y] of [[-4.3,-8.3],[-2.9,-7],[1.5,-8.3]])ellipse(c,x,y,.45,.32,'#d4bf83');
  }else if(age===1||age===2){
    for(let j=0;j<3;j++)line(c,[[-4.8+j*2,-8.8],[-4.35+j*2,-7.45],[-3.8+j*2,-7.8]],p.trim,.38);
    ellipse(c,5.5,-8.5,1.22,1.15,'#bd995d','#6f6551',.43);ellipse(c,5.4,-8.6,.49,.45,'#e1c180');
  }else if(age===3){
    polygon(c,[[-4.4,-8.2],[-2.8,-9.1],[-1.2,-8.1],[-2.8,-6.9]],p.trim);
    polygon(c,[[-3.55,-8.15],[-2.8,-8.6],[-2.05,-8.1],[-2.8,-7.55]],p.cloth);
    line(c,[[5.2,-10.2],[7.5,-11.05],[8.5,-12.3]],p.trim,.82);
    for(const x of [5.15,6.6])ellipse(c,x,-8.95-(x-5)*.55,.48,.91,'#ae6454');
  }else if(age===4){
    for(const x of [-4.5,-2.8,-1.1, .6,2.3])line(c,[[x,-8.85],[x+.37,-7.5]],'#9fb7a0',.52);
    coatShape(c,[[7.2,-15.8],[8.55,-16.4,9.7,-15.9,10.2,-15.4],[9.55,-14.3],[8.45,-14.4]],'#bd9d6b',dark,.34);
    for(const x of [5.3,6.6])line(c,[[x,-9],[x+.25,-7.1]],'#dd8a63',.76);
  }else if(age===5){
    coatShape(c,[[-6.25,-9.9],[-4.15,-10.3,-3.6,-9.8,-3.7,-8.8],[-3.9,-6.5],[-5.9,-6.5],[-6.7,-7.35]],'#87927a','#495c54',.5);
    line(c,[[-6.3,-8.7],[-3.92,-8.4]],'#d9bd92',.5);
    coatShape(c,[[-6.4,-10],[-6.9,-11.4,-4.6,-12.1,-3.75,-11.38],[-3.2,-10],[-4.35,-9.6]],'#99a28a','#50625b',.48);
  }else{
    coatShape(c,[[-6.6,-9.9],[-5.2,-11.5,-3.3,-11.5,-1.3,-10.15],[-2.25,-7.4],[-5.2,-6.5],[-6.6,-7.45]],'#aac7be','#435f63',.52);
    line(c,[[-5.7,-8],[-4.5,-7.7],[-2.7,-8.6]],'#a7f9df',.7);
    coatShape(c,[[6.1,-15.1],[7.7,-16.9,9.3,-17.1,10.45,-15.5],[10.28,-14.1],[7.05,-13.7]],'#93b7b6','#416167',.49);
    line(c,[[7.6,-14.5],[9.58,-14.94],[10.15,-14.7]],'#a5ffdf',.74);
    polygon(c,[[6.4,-16.5],[5.7,-18.2],[6.25,-19.1],[7.55,-16.9]],'#7ce6cd','#4a777a',.38);
  }
}

function horseLeg(c,x,stride,front,p,age){
  const knee=x+(front?.77:-.55)+stride*.82, hoof=x+stride*2.05+(front?.27:-.65);
  const lift=Math.max(0,(front?-1:1)*stride)*1.4, top=front?-7.2:-6.8;
  const dark='#534c43',points=[[x,top],[knee,-2.85-lift*.32],[hoof,.4-lift]];
  line(c,points,dark,front?1.77:1.57);
  line(c,[[x-.16,top],[knee-.17,-3.03-lift*.32],[hoof-.12,-.20-lift]],front?p.mid:p.shade,front?1.23:1);
  polygon(c,[[hoof-.8,-.5-lift],[hoof+.4,-.48-lift],[hoof+1.14,.4-lift],[hoof+.8,.75-lift],[hoof-.87,.66-lift]],age===6?'#455e65':p.mane);
  if(age===6)line(c,[[hoof-.25,.32-lift],[hoof+.63,.31-lift]],'#88ead2',.4);
}

const courierCoat={...mountCoats[0],light:'#eab47b',mid:'#ad6d48',shade:'#794936',mane:'#51372e',cloth:'#ae6543',trim:'#f0bd75'};
function horse(c,x,y,s,gait=0,rider=false,age=0,time=0,attacking=false,portrait=false,courier=false,phase=.72){
  c.save();c.translate(x,y);c.scale(s,s);
  const p=courier?courierCoat:mountCoats[age]??mountCoats[0],dark='#4b4239';
  horseLeg(c,-5.1,-gait,false,p,age);horseLeg(c,3.8,gait,false,p,age);
  coatShape(c,[[-7,-9.7],[-10.1,-10.2,-11.15,-8.1,-11.45,-6.55],[ -11.9,-4.6,-13.1+gait*.44,-4.4,-13.9,-4.9],
    [-13.1,-3.2,-10.4,-3.6,-10.05,-5.15],[-9.4,-7.4,-8.45,-7.55,-7.05,-7.5]],p.mane,dark,.47);
  horseLeg(c,-6.3,gait,true,p,age);horseLeg(c,5.45,-gait,true,p,age);
  unitTile(c,'coat/'+age+'/'+rider+'/'+courier,[-10,-20,25,18],ctx=>mountTorso(ctx,p,age,rider));
  if(rider){
    const bounce=Math.abs(gait)*.32,rx=-.4,ry=-6.8-bounce;
    line(c,[[2.2,ry-4.5],[5.1,-10.3],[8.8,-11.2],[10.55,-12]],'#6b5c48',.58);
    c.save();c.translate(rx,ry);
    paintCharacterGear(c,courier?'runner':'soldier',!courier,age,time,phase,attacking,{step:gait*.35,riding:true,portrait});
    c.restore();
    coatShape(c,[[rx-1.15,ry-3.6],[rx+1.1,ry-4.1,rx+2.4,ry-3.15,rx+2.2,ry-1.9],
      [rx+.45,ry+.05],[rx+.22,ry+1.8],[rx-.93,ry+1.72],[rx-1.32,ry-.4],[rx-.45,ry-1.9],[rx-2.1,ry-2.4]],courier?'#946b4d':age>=5?'#547073':'#627e77',dark,.46);
    line(c,[[rx-.35,ry+.7],[rx-.1,ry+2.1],[rx+1.3,ry+2.05]],'#424b45',1.07);
    line(c,[[rx-.9,ry+1.6],[rx-.85,ry+2.7],[rx+1.1,ry+2.65]],p.trim,.37);
  }
  c.restore();
}

function stable(c,p,age,level) {
  base(c,p,age,40);
  // A long open-front shed and a horse in its paddock identify a mounted post.
  block(c,-22,-1,25,13,5,age===5?p.wall:p.wood,p.side,p.top,ink);
  polygon(c,[[-20,-2],[-20,-14],[-2,-14],[-2,-2]],'#625a46');
  for(const x of [-20,-10,0])line(c,[[x,-2],[x,-15]],age===5?p.side:p.wood,1.6);
  if(age<2)thatch(c,-9,-14,32,10);
  else if(age<5)tiledRoof(c,-8,-14,34,age>=3?10:7,p,age>=3?3:1.3);
  else block(c,-23,-14,28,3,7,p.roof,p.shade,p.top,ink);
  if(age>=3&&age<5)line(c,[[-21,-12],[-4,-12]],p.trim,1.3);
  horse(c,8,-.7,.80);
  for(const x of [0,11,22]){line(c,[[x,3],[x,-3.0]],p.side,1.7);}
  line(c,[[0,.1],[11,1.3],[22,-.5]],p.wall,1.3);
  flag(c,-20,-9,'#a16b36',level>1?.97:.82);
  if(level>=3)flag(c,19,-3,'#a16b36',.74);
}

function blaze(c,x,y,s,t=0){
  c.save();c.translate(x,y);c.scale(s,s);
  const tip=Math.sin(t*5.5)*1.25;
  polygon(c,[[-5,0],[-6,-5],[-3.7,-3.8],[-4.6,-10.6],[-1,-7.8],[.7+tip,-15.2],[3,-10.2],[3,-7.3],[5.4,-10],[5.7,-4],[4,0],[0,2]],'#dc7949','#9c513b',.7);
  polygon(c,[[-3,.2],[-3.4,-4],[-1.5,-3.4],[0,-9],[2,-5.1],[3.2,-6.6],[3,-1],[.5,1]],'#ffbf6c');
  polygon(c,[[-1,0],[.2,-4.6],[1.5,-1.4],[1,0]],'#ffe4a2');
  c.restore();
}
function fireTower(c,p,age,level,time){
  base(c,p,age,29);
  if(age<=1){
    for(const x of [-7,7])line(c,[[x,0],[x*.72,-13]],p.wood,3.8);
    line(c,[[-7,-2],[7,-10]],p.side,1.9);
    block(c,-8,-9,16,5,3,p.wall,p.side,p.top,ink);
  }else{
    block(c,-9,0,17,13,4,p.wall,p.side,p.top,ink);
    if(age===4)masonry(c,-9,0,17,13,p);
    if(age===5){
      line(c,[[-6,-4],[4,-4]],p.shade,1.4);line(c,[[-6,-7],[4,-7]],p.shade,1.4);
    }else tiledRoof(c,0,-10,23,4,p,1.5);
  }
  polygon(c,[[-10,-16],[-6,-11],[4,-11],[10,-16],[7,-18],[-7,-18]],'#894f3e','#634438',1);
  ellipse(c,0,-16.5,9.8,2.5,'#e6a067','#86513e',1);
  blaze(c,0,-17,level>=3?1.15:.94,time);
  if(level>=2){ellipse(c,-11,-3,3,2.2,'#aa6448',ink,.75);blaze(c,-11,-4,.4,time+1);}
}

function crystal(c,x,y,s,flip=1){
  c.save();c.translate(x,y);c.scale(s*flip,s);
  polygon(c,[[-3.5,-1],[-4,-9],[-.5,-15.5],[3,-10],[4,-2],[1,.8]],'#acddd5','#4c8585',.85);
  polygon(c,[[-.5,-15.5],[.5,-7],[1,.8],[4,-2],[3,-10]],'#71b3b8');
  line(c,[[-2.5,-8],[-1.2,-12]],'#e5f4d9',.9);c.restore();
}
function frostTower(c,p,age,level) {
  base(c,p,age,29);
  if(age<=1){
    block(c,-8,0,15,9,4,p.wood,p.side,p.top,ink);
    line(c,[[-6,-1],[4,-8]],p.wall,1.9);
  }else if(age<5){
    block(c,-9,0,17,10,4,p.wall,p.side,p.top,ink);
    tiledRoof(c,0,-9,23,4,p,2);
  }else{
    block(c,-10,0,19,9,4,p.wall,p.side,p.top,ink);
    for(const x of [-7,-2,3])line(c,[[x,-2],[x+2,-5]],'#75968d',1);
  }
  polygon(c,[[-8,-9],[-9,-13],[-5,-16],[5,-16],[9,-13],[7,-10],[0,-8]],'#abc6b6','#668f89',.85);
  crystal(c,-5,-13,.67,-1);crystal(c,4,-13,.82);crystal(c,0,-14,level>=3?1.17:1);
  if(level>=2)crystal(c,10,-2,.46);
}

function drumTower(c,p,age,level,time) {
  base(c,p,age,30);
  const col=age===5?p.side:p.wood;
  block(c,-12,0,21,4,4,p.wall,p.side,p.top,ink);
  for(const x of [-9,9]){line(c,[[x,-2],[x,-19]],col,2.3);line(c,[[x,-2],[x-Math.sign(x)*3,-8]],col,1.4);}
  if(age===0)thatch(c,0,-20,27,7);
  else if(age<5)tiledRoof(c,0,-20,28,age>2?8:5,p,age>2?2.6:1);
  else block(c,-13,-19,24,3,4,p.roof,p.shade,p.top,ink);
  ellipse(c,1.8,-11,7.8,7.6,'#ac6146','#754c3d',.9);
  ellipse(c,-.1,-11.2,7.4,7.1,'#e8bc77','#805a41',1.1);
  ellipse(c,-.1,-11.2,5.2,5.0,null,'#bd8056',.9);
  ellipse(c,-.1,-11.2,1.7,1.7,'#c57b55');
  const swing=Math.sin(time*4)*.7;
  line(c,[[8,-3],[10+swing,-8]],p.wood,1.1);ellipse(c,10+swing,-8.2,1.3,1.2,'#ae6650');
  if(level>=2)flag(c,-12,-6,'#b27849',.67);
}

function barracks(c,p,age,level) {
  base(c,p,age,39);
  if(age===0){
    polygon(c,[[-17,0],[-15,-14],[-4,-21],[10,-17],[14,-2],[4,1]],p.wall,p.side,1);
    thatch(c,-3,-13,34,13);
    polygon(c,[[-9,.3],[-6,-11],[-1,-.1]],'#66533c',p.side,.8);
  }else if(age===5){
    block(c,-17,0,28,14,6,p.wall,p.side,p.top,ink);
    block(c,-18,-14,31,3.4,6,p.roof,p.shade,p.top,ink);
    c.fillStyle='#536a62';c.fillRect(-12,-9,6,9);c.fillRect(0,-10,8,3.5);
  }else{
    block(c,-16,0,29,14,5,p.wall,p.side,p.top,ink);
    c.fillStyle='#645743';c.fillRect(-9,-10,7.5,10);
    line(c,[[-5.5,-9],[-5.5,-.7]],p.trim,.9);
    if(age===1)thatch(c,-2,-13,36,11); else tiledRoof(c,-1,-13,36,age>=3?11:8,p,age>=3?3:1);
    if(age===4){ellipse(c,7,-9,1.8,2.6,'#b65d46');}
  }
  // A tall teal watch standard and the paired shields read as a troop building.
  line(c,[[16,1],[16,-27]],p.wood,1.7);
  polygon(c,[[16,-26],[25,-24.7],[24,-14],[20,-15.6],[16,-14]],'#478083','#335e60',.75);
  line(c,[[18,-24],[23,-23.3]],'#e7c785',.85);
  for(const x of [-15,-10]){
    polygon(c,[[x-2,0],[x-2,-4],[x,-5],[x+2,-4],[x+2,0],[x,1.4]],'#6c9290','#405f59',.65);
  }
  if(level>=2)flag(c,-16,-7,'#508787',.7);
  if(level>=3)ellipse(c,20,-21,1.5,1.4,'#ebcb82');
}

function ballistaTower(c,p,age,level) {
  base(c,p,age,35);
  if(age<2){
    for(const x of [-9,8]){
      line(c,[[x,0],[x*.6,-9]],p.wood,3.5);
      ellipse(c,x,0,3.5,3.2,p.side,ink,.8);
    }
  }else{
    block(c,-12,0,22,age===5?8:5,4,p.wall,p.side,p.top,ink);
    if(age===4)masonry(c,-11,0,19,5,p);
    if(age===5)line(c,[[-7,-3],[0,-3]],p.shade,1.2);
  }
  polygon(c,[[-7,-5],[-3,-13],[2,-15],[6,-12],[7,-6],[2,-3]],p.wood,p.side,.9);
  // The long cross-arm and single bright bolt distinguish the piercing post.
  const bow=age===0?[[-14,-9],[-11,-16],[-4,-19],[1,-16],[8,-19],[13,-20]]:[[-16,-9],[-13,-15],[-4,-20],[1,-20],[7,-16],[16,-16]];
  line(c,bow,ink,3.8);line(c,bow,age===5?'#92a69a':'#b39765',2.3);
  if(age>0)line(c,[[-16,-9],[-5,-8],[16,-16]],'#d5bf8c',.95);
  line(c,[[-7,-5],[11,-23]],'#72573e',3.3);
  line(c,[[-5,-7],[10,-21]],'#acc8ba',1.5);
  polygon(c,[[8,-22],[15,-26],[12,-19],[11,-22]],'#a0bbad','#547971',.7);
  if(level>=2)flag(c,-12,-3,'#64877f',.63);
}

function volleyTower(c,p,age,level) {
  base(c,p,age,32);
  if(age<2){
    block(c,-10,0,19,8,4,p.wood,p.side,p.top,ink);
    line(c,[[-8,-2],[7,-7]],p.top,1.6);
  }else{
    block(c,-11,0,21,9,4,p.wall,p.side,p.top,ink);
    if(age===5)block(c,-12,-8,23,2.6,4,p.roof,p.side,p.top,ink);
    else tiledRoof(c,0,-8,26,3.5,p,age>=3?2.4:1);
  }
  polygon(c,[[-10,-10],[-12,-19],[-6,-21],[.3,-19],[6,-22],[10,-18],[8,-9],[0,-7]],'#93614d','#6c4b3e',1);
  const tips=[[-15,-29],[-6,-32],[6,-34],[16,-28]];
  for(const [i,tip] of tips.entries()){
    const x=-7+i*4.5,dx=tip[0]-x,dy=tip[1]+14,len=Math.hypot(dx,dy),ax=dx/len,ay=dy/len;
    line(c,[[x,-14],[tip[0],tip[1]]],age===5?'#6f8178':'#795440',1.75);
    if(age===0){
      line(c,[[tip[0]-2.6,tip[1]-1.7],[tip[0]-1.2,tip[1]+1.6],[tip[0]+1.8,tip[1]+1.8],[tip[0]+3,tip[1]-1.5]],'#8d7453',1.3);
      ellipse(c,tip[0],tip[1]-.7,2.2,2,'#a5ab94','#6d7869',.65);
      continue;
    }
    polygon(c,[[tip[0]+ax*1.7,tip[1]+ay*1.7],[tip[0]-ax*3.8-ay*1.7,tip[1]-ay*3.8+ax*1.7],[tip[0]-ax*3,tip[1]-ay*3],[tip[0]-ax*3.8+ay*1.7,tip[1]-ay*3.8-ax*1.7]],'#bfd0c0','#667c72',.55);
  }
  line(c,[[-9,-12],[0,-10],[8,-13]],'#d3a273',1.4);
  if(level>=2)flag(c,-11,-3,'#a66e52',.65);
}

function cashCoin(c,x,y,r){
  ellipse(c,x+.5,y+.6,r,r,'#b38b4f','#796442',.85);
  ellipse(c,x,y,r-.4,r-.4,'#dfb76e','#a28249',.65);
  ellipse(c,x,y,r*.74,r*.74,null,'#eccd87',.8);
  c.fillStyle='#8b7045';c.fillRect(x-r*.26,y-r*.26,r*.52,r*.52);
}
function mintTower(c,p,age,level) {
  base(c,p,age,34);
  block(c,-14,0,25,13,5,age<2?p.wood:p.wall,p.side,p.top,ink);
  if(age<2)thatch(c,-1,-12,30,9);
  else if(age<5)tiledRoof(c,-1,-13,32,age>=3?9:6,p,age>=3?3:1);
  else{
    block(c,-14,-12,26,4,6,p.roof,p.side,p.top,ink);
    line(c,[[-11,-7],[-5,-7]],'#84968a',1.7);
  }
  c.fillStyle=p.side;c.fillRect(-9,-7,5,7);
  if(age<=1){
    for(const [x,y,v] of [[3,-5,1],[9,-8,1.3],[14,-4,.85]]){
      ellipse(c,x,y,2.5*v,4.3*v,'#e1c89c','#947c56',.8);
      line(c,[[x+.8,y-2.5*v],[x-.5,y],[x+.2,y+2.9*v]],'#9d885f',.7);
    }
  }else if(age===5){
    block(c,1,0,13,10,4,'#bc9c67','#977a56','#d5bc88',ink);
    line(c,[[5,-8],[10,-3]],'#daca97',1.6);
  }else cashCoin(c,8,-7,7.7);
  for(const x of [-10,-5]){ellipse(c,x,.7,3.2,1.35,'#c29b59','#8c724b',.55);ellipse(c,x,-.4,3.2,1.35,'#dfbb76','#a98549',.5);}
  if(level>=2)cashCoin(c,0,-1.8,3.4);
}
function infirmaryTower(c,p,age,level) {
  base(c,p,age,34);
  block(c,-15,0,25,13,5,age<2?'#beab78':p.wall,p.side,p.top,ink);
  c.fillStyle='#6d7f68';c.fillRect(-9,-8,5.4,8);
  const shade={...p,roof:'#779c85',shade:'#56796d',trim:'#bfd2a6'};
  if(age===0)thatch(c,-1,-12,34,10);
  else if(age<5)tiledRoof(c,-1,-13,34,age<3?6.5:10,shade,age>=3?2.8:1.4);
  else{block(c,-16,-13,29,3.3,5,shade.roof,shade.shade,shade.trim,ink);line(c,[[-.6,-7],[4,-7]],'#759489',1.7);}
  polygon(c,[[-15,-12],[-3,-12],[-1,-8],[-13,-8]],'#80a695','#547c70',.7);
  for(const x of [-12,-7])line(c,[[x,-11.5],[x+1.6,-8.6]],'#d9dec1',1.4);
  // A hanging double gourd and a new leaf are the infirmary's sign.
  line(c,[[11,-18],[17,-18],[17,-12]],p.wood,1.6);
  ellipse(c,17,-10,2.25,2.4,'#c2aa66','#7b8057',.65);
  ellipse(c,17,-5.9,3.7,3.55,'#d0b777','#7b8057',.7);
  polygon(c,[[17,-12],[18,-17],[22,-17.8],[21,-14.2]],'#79a270','#5b845e',.55);
  if(level>=2){block(c,-15,-.1,4,2.1,2,'#91ab80','#668563','#b5c99a');}
}

function beaconTower(c,p,age,level,time) {
  base(c,p,age,28);
  if(age<=1){
    for(const x of [-6,6])line(c,[[x,0],[x*.74,-17]],p.wood,2.8);
    line(c,[[-5,-3],[5,-14]],p.side,1.5);
  }else{
    polygon(c,[[-8,0],[-5,-18],[4,-20],[8,-1],[2,1]],p.wall,p.side,.9);
    if(age===5)line(c,[[-4,-4],[-2,-15]],p.shade,1.3);
    if(age===4)masonry(c,-4,-4,7,9,p);
  }
  const purple={...p,roof:'#8a7b91',shade:'#655e75',trim:'#caac88'};
  block(c,-9,-15,16,3,4,purple.shade,p.side,purple.roof,ink);
  if(age===0){
    for(const x of [-6,6])line(c,[[x,-17],[x,-26]],p.wood,1.6);
    line(c,[[-8,-26],[8,-26]],p.wood,2);
    line(c,[[0,-26],[0,-23]],p.trim,1.1);
    polygon(c,[[-3,-23],[3,-24],[5,-21],[2,-18],[-4,-20]],'#aaa58c','#716f61',.8);
  }else if(age===1||age===4){
    line(c,[[-2,-18],[-2,-34]],p.wood,1.7);
    polygon(c,[[-1,-33],[11,-30],[7,-27],[9,-24],[-1,-26]],purple.roof,purple.shade,.85);
    line(c,[[0,-31.5],[7,-30]],purple.trim,.95);
  }else if(age===5){
    line(c,[[0,-18],[0,-28]],p.shade,2);
    polygon(c,[[-7,-26],[-6,-30],[4,-28],[8,-23],[4,-21],[-2,-21]],'#99849c','#6c647a',1);
    ellipse(c,-3,-27,3,2,'#dfba79');
  }else{
    block(c,-5,-18,9,8,3,'#d9a25f','#af805a','#ebc485',ink);
    for(const x of [-4.8,4])line(c,[[x,-18],[x,-25]],purple.shade,1.3);
    tiledRoof(c,0,-26,18,age>=3?7:4.5,purple,2);
    ellipse(c,0,-22,1.8,2.6,'#f6d799');
  }
  const pulse=(1+Math.sin(time*3))*.5;
  c.save();c.globalAlpha=.4+.28*pulse;
  for(const side of [-1,1])line(c,[[side*9,-25],[side*(11+pulse),-23],[side*(12+pulse),-20]],'#c28d59',1.1);
  c.restore();
  if(level>=2)flag(c,-8,-7,'#897485',.7);
}

function energyRing(c,x,y,r,h,tint,light,phase=0){
  ellipse(c,x,y,r,h,null,tint,2);
  c.beginPath();c.ellipse(x,y,r,h,0,phase,phase+1.7);
  c.strokeStyle=light;c.lineWidth=1.5;c.stroke();
}

// A repeating arbalest with a visible magazine and parallel firing rails.
function repeaterTower(c,p,age,level){
  base(c,p,age,32);
  block(c,-11,0,19,8,5,p.wall,p.side,p.top,ink);
  if(age<5)tiledRoof(c,-1,-7,27,4,p,2.4);
  else block(c,-12,-7,22,3.2,5,p.roof,p.shade,p.top,ink);
  ellipse(c,0,-11,7.3,3.9,'#8d6a48','#5f5341',1);
  polygon(c,[[-10,-12],[-8,-17],[2,-21],[10,-19],[5,-15],[-4,-10]],'#b88b52','#69553d',1);
  block(c,-6,-15,8,8,3,'#99613a','#795039','#d6a467',ink);
  for(let i=0;i<3;i++){
    const sx=-8+i*4,sy=-14-i*.6;
    line(c,[[sx,sy],[sx+16,sy-10]],'#564e3c',2.8);
    line(c,[[sx+5,sy-3.6],[sx+16,sy-10]],age<5?'#dbc58a':'#a9c5ba',1.05);
  }
  line(c,[[-12,-15],[-9,-20],[-2,-20],[6,-19],[14,-23]],'#6b604c',2);
  if(level>1)flag(c,-12,-3,'#b77d3d',.7);
}

function tempestTower(c,p,age,level,time){
  base(c,p,age,32);
  block(c,-10,0,18,10,5,p.wall,p.side,p.top,ink);
  const brass=age===6?'#91cac0':'#ba9062',edge='#665a4d';
  if(age<5)tiledRoof(c,-.6,-9,26,4,p,2);
  else block(c,-11,-8,20,4,4,p.roof,p.shade,p.top,ink);
  for(const side of [-1,1]){
    const x=side*7.8;
    line(c,[[x*.8,-11],[x,-21],[x,-29]],edge,2.8);
    line(c,[[x,-20],[x,-30]],brass,1.5);
    for(let j=0;j<3;j++)ellipse(c,x,-17-j*2.6,3.2,1.3,'#ad8c63',edge,.65);
    polygon(c,[[x,-29],[x-2.2,-31],[x+.1,-33.5],[x+2.4,-31],[x,-29]],'#a9cdcc','#597b78',.65);
  }
  ellipse(c,0,-17,4.7,5.4,'#b69f79',edge,1.2);
  ellipse(c,0,-17,2.2,2.6,'#73b9c1','#537a83',.75);
  const z=Math.sin(time*4)*.65;
  line(c,[[-7.5,-30],[-3.5,-28+z],[-2,-31],[.8,-27-z],[4,-30],[7.7,-30]],'#75d7e8',1.1);
  if(level>1)flag(c,-10,-3,'#577e94',.65);
}

// The wings, tail fins and four rotors keep the airborne craft readable at
// both its dock and the actual sortie. Its heading follows its flight vector.
function droneCraft(c,x,y,size,angle,time){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  polygon(c,[[-8,-1],[-5,-2],[-2,-6],[1,-5],[.1,-2],[7,-1.4],[10,0],[7,1.4],[.1,2],[1,5],[-2,6],[-5,2],[-8,1]],'#56848b','#365b64',.85);
  polygon(c,[[-5,-1],[1,-1.4],[7,-.7],[9,0],[4,.3],[-3,.3]],'#cae4d7');
  polygon(c,[[2,-1.5],[5,-1.2],[6,.1],[2,.1]],'#62d5dd');
  for(const yy of [-5,5]){
    ellipse(c,-2,yy,2.6,1.5,'#789f9c','#4c6b6a',.55);
    line(c,[[-4.4,yy+.5*Math.sin(time*18)], [.4,yy-.5*Math.sin(time*18)]],'#d8e8d5',.75);
  }
  c.restore();
}

function droneTower(c,p,age,level,time){
  base(c,p,age,37);
  block(c,-15,0,26,5,5,'#a3b4a6','#718881','#d8d6b9',ink);
  block(c,-12,-4,21,5,4,'#829b94','#5b7773','#c5cfc0',ink);
  ellipse(c,0,-10,10.7,4.0,'#567a72','#d6d0a8',1.2);
  for(const side of [-1,1])line(c,[[side*10,-6],[side*6,-6]],'#e9c374',1.5);
  line(c,[[-11,-7],[-11,-23]],'#546d67',1.6);
  polygon(c,[[-14,-23],[-12,-25.5],[-7,-24],[-5.5,-22],[-10,-20.4]],'#7caaa9','#526f70',.8);
  droneCraft(c,1,-16,1.08,-.24,time);if(level>1)ellipse(c,12,-3,1.7,1.2,'#86e0ca');
}

const techColors={laser:'#73f0df',pulse:'#8edbff',gravity:'#ceb9ff'};
function techDeck(c,p,age,tint){
  base(c,p,age,31);
  polygon(c,[[-14,-2],[-14,-6],[-6,-10],[7,-10],[14,-6],[14,-2],[5,2],[-7,2]],'#628080','#35565b',1);
  polygon(c,[[-14,-6],[-6,-10],[7,-10],[14,-6],[5,-2],[-7,-2]],'#bbd0c2','#657f78',.7);
  line(c,[[-9,-2],[-6,-1.1],[-1,-1.1]],tint,1);
}

function laserTower(c,p,age,level,time){
  const tint=techColors.laser;
  techDeck(c,p,age,tint);
  polygon(c,[[-8,-6],[-6,-15],[-3,-18],[5,-17],[8,-12],[7,-5],[1,-3]],'#779c99','#3c6468',1);
  polygon(c,[[-7,-7],[-5,-14],[-2,-16],[0,-13],[-2,-5]],'#c7dacf');
  for(const [x,y,w] of [[-8,-18,2.6],[1,-21,3.2]]){
    line(c,[[x-1,y+5],[x+12,y-8]],'#315d64',w+4.3);
    line(c,[[x-1,y+4.7],[x+12,y-8]],'#a4c8c2',w+1.15);
    line(c,[[x+3,y],[x+12,y-8]],tint,1.05);
  }
  ellipse(c,9,-26.5,3.1,2.3,'#72e7d9','#486f73',.8);
  ellipse(c,9.7,-27,1.5,1.1,'#e3ffdd');
  if(level>1)energyRing(c,-2,-11,4.5,1.4,'#477976',tint,time);
}

function pulseTower(c,p,age,level,time){
  const tint=techColors.pulse;
  techDeck(c,p,age,tint);
  block(c,-4,-5,7,14,3,'#8baba8','#4c7478','#d2e3d4',ink);
  for(let i=0;i<3;i++){
    const r=11.8-i*1.6,yy=-10-i*5.1;
    ellipse(c,0,yy,r,3.5,'#567e84','#365e66',.95);
    ellipse(c,0,yy-1.6,r,3.0,'#a6bfc0','#66878a',.65);
    c.beginPath();c.ellipse(0,yy-1.5,r,3,0,.25,2.55);c.strokeStyle=tint;c.lineWidth=1.1;c.stroke();
  }
  line(c,[[.1,-22],[.1,-27]],'#517984',2);
  ellipse(c,.1,-27.7,2.4,2.4,'#c9f4ff','#54828d',.8);
  if(level>1)energyRing(c,.2,-26,4.1,1.2,'#779d9b',tint,time);
}

function gravityTower(c,p,age,level,time){
  const tint=techColors.gravity;
  techDeck(c,p,age,tint);
  for(const side of [-1,1]){
    const points=[[side*6,-5],[side*11,-12],[side*11,-19],[side*8,-23]];
    line(c,points,'#4d5b73',3.9);line(c,points,'#b0c0c1',2.2);
    ellipse(c,side*8,-23.5,1.4,1.3,tint);
  }
  const cy=-23+Math.sin(time*2)*.6;
  ellipse(c,0,cy,6.5,6.5,'#686383','#454b62',1.0);
  polygon(c,[[-4,cy-2],[-2,cy-5],[2,cy-5],[3,cy-2],[0,cy+.5]],'#af9bcc');
  c.save();c.translate(0,cy);c.rotate(-.35);energyRing(c,0,0,10.5,2.45,'#927eac',tint,time*.8);c.restore();
  if(level>1)ellipse(c,-9,cy-3.2,1.5,1.5,'#ddd2fa');
}

function campMedicine(c,level){
  block(c,11,2.2,9,4,4,'#a3b897','#788b76','#d4d8b5','#4c695d');
  polygon(c,[[9,-1.8],[13.5,-9.5],[19,-9.2],[25,-2.9],[20,-1.7]],'#dae2c5','#688774',.85);
  polygon(c,[[13.5,-9.5],[15.3,-6],[13,-2.1],[9,-1.8]],'#8aab94');
  line(c,[[16,-5.4],[20.8,-5.2]],'#3d8171',1.5);
  line(c,[[18,-7.4],[18.7,-3]],'#3d8171',1.5);
  if(level>=2)ellipse(c,22,1.2,2.2,1.2,'#82a989','#5c7d66',.65);
}

function futureRetrofit(c,type,time){
  if(techColors[type])return;
  const halo='#9af3d2',strut='#4e7d7e',glass='#83b7b1';
  switch(type){
    case 'archer':
      line(c,[[1,-28],[3,-34]],strut,1.6);
      polygon(c,[[-1,-33],[1,-36],[6,-36],[8,-32],[4,-31]],glass,strut,.75);
      line(c,[[1,-33.6],[5.5,-34.2]],halo,.9);
      break;
    case 'barracks':case 'stable':{
      const x=type==='stable'?-11:-4;
      polygon(c,[[x-9,-17],[x-5,-20],[x+4,-20],[x+8,-17],[x+3,-15.9],[x-6,-15.9]],'#769696','#486b70',.65);
      for(let i=0;i<3;i++)line(c,[[x-5+i*3,-18.4],[x-4+i*3,-17]],'#c2e6d7',.55);
      line(c,[[x-8,-11],[x-4,-11]],halo,1);break;
    }
    case 'artillery':case 'repeater':case 'ballista':case 'volley':
      block(c,-11,-.5,7.5,2.8,2.4,'#779895','#456b70','#a8c7b8',ink);
      line(c,[[-10,-1.8],[-6.7,-1.8]],halo,.7);break;
    case 'fire':case 'frost':
      for(const side of [-1,1])line(c,[[side*8,-4],[side*9.5,-7],[side*9.5,-11]],type==='fire'?'#fcaf72':halo,1.1);
      break;
    case 'drum':
      energyRing(c,-.2,-11.2,4,3.8,'#6caa9f',halo,time);break;
    case 'mint':case 'beacon':
      line(c,[[-6,-5],[-4,-7],[-1,-7]],halo,.85);break;
  }
  line(c,[[-9,1.3],[-5.5,2.5],[-.5,2.5]],halo,1.05);
}

const painters={
  archer,artillery,barracks,stable,fire:fireTower,frost:frostTower,drum:drumTower,
  ballista:ballistaTower,volley:volleyTower,mint:mintTower,infirmary:infirmaryTower,beacon:beaconTower,
  repeater:repeaterTower,tempest:tempestTower,drone:droneTower,laser:laserTower,pulse:pulseTower,gravity:gravityTower
};
function tower(c,t,age,sizes,time){
  const scale=buildingScale(t.type,sizes);
  c.save();c.translate(t.x,t.y);c.scale(scale,scale);
  const shadow=silhouettes[t.type];
  if(shadow){
    c.save();c.translate(4.3,1.1);c.rotate(.20);
    ellipse(c,0,0,shadow.foot*.89,3.1,'rgba(40,58,50,.18)');
    ellipse(c,-2,-.2,shadow.foot*.62,2.3,'rgba(42,58,48,.14)');
    c.restore();
  }
  const painter=painters[t.type];
  if(painter)painter(c,palettes[age],age>=6&&t.type!=='tempest'?5:age,t.level,time);
  if(age===6)futureRetrofit(c,t.type,time);
  if(t.infirmaryLevel>0)campMedicine(c,t.infirmaryLevel);
  if(t.boost>0){
    for(const x of [-1.8,1.8])line(c,[[9+x,-2],[10.8+x,-4.2],[12.6+x,-2]],'#e8b65e',1);
  }
  if(t.level>1){
    const n=Math.min(3,t.level);
    for(let i=0;i<n;i++)ellipse(c,(i-(n-1)*.5)*4,5.2,1.4,1.25,'#efc363','#7a704b',.6);
  }
  c.restore();
}

function emberKite(c){
  const edge='#613d35',silk=c.createLinearGradient(-5,-4,5,4);
  silk.addColorStop(0,'#ffc679');silk.addColorStop(.43,'#ee8850');silk.addColorStop(1,'#ac4242');
  // A swallow silhouette, central spar and forked tail read through the glow.
  coatShape(c,[[-6.9,1.7],[-5,-.9,-3.5,-3.8,-2.75,-4.55],[-1.1,-3.5,0,-1.05,.35,-.65],
    [1.5,-1.3,4.1,-2.5,6.9,-1.9],[4.8,-.8,3.5,1.1,1.6,2],[.65,4.6],
    [-.35,3.35],[-2.5,4.7],[-2.25,1.65],[-3.5,1.15,-5.3,1.2,-6.9,1.7]],silk,edge,.6);
  coatShape(c,[[-5.35,.57],[-4.65,-.55,-3.7,-2.3,-2.87,-3.05],[-2.2,-2.35,-1.8,-1.65,-1.63,-1.05],
    [-2.35,-1.15,-3.55,-.47,-3.17,-.14],[-2.58,.27],[-3.83,.1,-4.52,.36,-5.35,.57]],'#ffe0a0');
  coatShape(c,[[.58,-.05],[2.2,-1.37,3.95,-1.65,5.26,-1.62],[3.75,-.67,2.9,.7,1.42,1.23],[1.9,.09],[.58,-.05]],'#ffcc81');
  line(c,[[-5.6,.95],[-1.22,-.42],[.05,-.32],[5.4,-1.38]],'#8e5840',.4);
  line(c,[[-2.54,-4],[-.73,-.49],[-1.85,3.67]],'#a75436',.43);
  ellipse(c,-.43,-.52,.89,.92,'#ffce73',edge,.32);
  ellipse(c,-.25,-.64,.28,.26,edge);
}

function signalPack(c){
  const dark='#513b36';
  coatShape(c,[[-8.1,-5.15],[-8.35,-9.9],[-7.48,-12.1],[-4.65,-12.65],[-2.65,-11.77],
    [-2.26,-5.63],[-3.23,-3.72],[-6.61,-3.48]],'#a34b3c',dark,.64);
  polygon(c,[[-7.88,-10.1],[-7.03,-11.65],[-4.72,-12.03],[-4.22,-11.2],[-4.46,-9.85],[-7.18,-9.12]],'#e78a60');
  polygon(c,[[-7.53,-8.47],[-4.7,-8.95],[-4.41,-5.11],[-6.88,-4.5],[-7.45,-5.36]],'#ce614e',dark,.4);
  line(c,[[-7,-7.23],[-5.07,-7.57]],'#ffd099',.59);
  line(c,[[-7,-6.14],[-5.1,-6.5]],'#864b42',.45);
  line(c,[[-6.48,-11.11],[-7.45,-19.45]],'#523f3b',.86);
  line(c,[[-6.64,-12.3],[-7.4,-18.9]],'#dab795',.36);
  line(c,[[-4.62,-11.95],[-4.62,-16.92]],'#684a3d',.73);
  ellipse(c,-7.45,-19.5,.68,.67,'#f59459','#784a3b',.31);
  ellipse(c,-4.62,-17,.48,.48,'#e9b466');
  for(let i=0;i<2;i++)ellipse(c,-6.5+i*1.18,-10.5-i*.12,.3,.24,i?'#ffe1a4':'#f89a68');
}

function riftRing(c,x,y,phase,charge,front){
  c.save();c.translate(x,y);c.rotate(-.34);
  const radius=5.2+.65*charge,squash=3.85+.4*charge;
  const start=front?.05:Math.PI,end=front?Math.PI:TAU+.05;
  for(const [width,color] of [[2.35,'rgba(208,98,224,.30)'],[1.35,'#8d527e'],[.79,'#ef99d8'],[.3,'#ffe2d5']]){
    c.beginPath();c.ellipse(0,0,radius,squash,0,start,end);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  for(let i=0;i<3;i++){
    const angle=phase+i*TAU/3,q=(angle%TAU+TAU)%TAU;
    if((q<Math.PI)!==front)continue;
    const px=Math.cos(angle)*radius,py=Math.sin(angle)*squash;
    polygon(c,[[px,py-1.02],[px+.73,py],[px,py+.95],[px-.7,py]],'#ffca9d','#924e80',.28);
  }
  c.restore();
}

function siegeAccessory(c,age,time,phase,charge,front){
  const drift=Math.sin(time*2.9+phase);
  if(age===4){
    const x=-4.25+1.1*drift,y=-19.6+Math.sin(time*2+phase)*.7-charge*.85;
    if(front){
      line(c,[[2.1,-6.08],[3.16,-8],[2.7,-8.7]],'#f1b576',.48);return;
    }
    line(c,[[2.7,-6],[x-1.6,y+3.4]],'rgba(109,72,51,.85)',.48);
    line(c,[[2.7,-6],[x+3.1,y+.22]],'#d6a46c',.31);
    c.save();c.translate(x,y);c.rotate(-.08+drift*.075);
    const flick=drift*.8;
    coatShape(c,[[-1.7,2.1],[-2.3,4,-5.3,5.6,-4.3+flick,7.85],[-5.62+flick,6.85,-4.5,4.6,-3.42,3.63],[-2.45,2.32]],'#dc6342');
    coatShape(c,[[.2,2.14],[1.1,3.75,-1.1,5.88,.83+flick,7.2],[-.8+flick,6.92,-1.14,5.42,-.56,4.1],[-.73,2.46]],'#f9b15d');
    unitTile(c,'siege/kite',[-8,-5.4,16,11],emberKite);c.restore();
  }else if(age===5){
    if(front){
      line(c,[[2.35,-6.26],[3.26,-9.07],[4.35,-9]],'#e99765',.61);
    }else{
      unitTile(c,'siege/pack',[-9,-21,8.2,18.6],signalPack);
      if(charge>.04){
        const k=3.1+2*charge+drift*.6;
        c.beginPath();c.arc(-7.4,-19.55,k,-2.38,-.79);c.strokeStyle='#f2aa6c';c.lineWidth=.59;c.stroke();
        ellipse(c,-7.45,-19.48,1.15,1.12,'#ffd88b');
      }
    }
  }else if(age===6){
    const x=-4.15+.3*drift,y=-16.88-.48*Math.sin(time*2.1+phase)-charge*.4;
    if(!front){
      c.save();c.globalAlpha=.75;
      ellipse(c,x,y,6.5,4.6,'rgba(210,93,181,.16)');c.restore();
    }
    riftRing(c,x,y,time*2.1+phase,charge,front);
  }
}

function unit(c,u,friendly,time,age,map,magnify,engaged=false) {
  if(u.hp<=0)return;
  const courier=!friendly&&u.kind==='runner'&&age===3;
  const mounted=(friendly&&u.kind==='mounted')||courier;
  const kind=friendly?'soldier':u.kind, siege=!friendly&&u.siege&&age>=4;
  const big=kind==='brute'||kind==='captain',aiming=siege&&u.aimTime>0;
  const aimed=aiming?Math.max(.12,Math.min(1,1-u.aimTime/(u.aimDuration||1))):0;
  const seed=typeof u.id==='number'?u.id:String(u.id).length;
  const phase=seed*2.13,beat=Math.sin(time*(kind==='runner'?12:7.2)+phase);
  const moving=u.stunTime>0||aiming?0:friendly?(u.redeploying?.88:u.enemyId!=null?.32:.11):1;
  const step=beat*moving,attack=engaged||u.enemyId!=null||aiming;
  c.save();c.translate(u.x,u.y);
  const size=(courier?.90:mounted?1.04:kind==='captain'?1.44:kind==='brute'?1.32:kind==='runner'?1.02:1.13)*magnify;
  c.scale(size,size);
  c.save();c.translate(u.portrait?1.5:2.8,u.portrait?.65:1);c.rotate(u.portrait?.05:.16);
  ellipse(c,0,0,mounted?9.8:big?6.1:5.25,u.portrait?1.2:1.67,u.portrait?'rgba(38,52,44,.17)':'rgba(38,52,44,.29)');
  if(u.portrait)ellipse(c,-.7,-.19,mounted?7.6:3.15,.56,'rgba(38,52,44,.14)');
  c.restore();
  if(friendly&&!u.portrait)ellipse(c,0,.72,mounted?7:4.1,mounted?2.1:1.5,'rgba(65,136,133,.16)','#78ab9b',.45);
  if(aiming&&!u.portrait){
    c.beginPath();c.ellipse(0,.7,6.35,2.35,0,-Math.PI*.5,-Math.PI*.5+TAU*aimed);
    c.strokeStyle=age===6?'#f7a3c8':'#f6a667';c.lineWidth=.94;c.stroke();
  }
  c.translate(0,-Math.abs(step)*.40);
  const distance=u.distance??u.rallyDistance??0,routeId=u.routeId??u.routeIndex??0;
  const road=map.positionAt(distance,routeId),ahead=map.positionAt(distance+3,routeId);
  const pose=u.portrait?1:aiming&&Number.isFinite(u.aimX)?(u.aimX<u.x?-1:1):(ahead.x<road.x?-1:1)*(friendly?-1:1);
  c.scale(pose,1);
  if(mounted){
    horse(c,0,0,1,step*(courier?1:.76),true,age,time,attack,!!u.portrait,courier,phase);
  }else{
    if(siege)siegeAccessory(c,age,time,phase,aimed,false);
    paintCharacterGear(c,kind,friendly,age,time,phase,attack,{step,portrait:!!u.portrait,siege});
    if(siege)siegeAccessory(c,age,time,phase,aimed,true);
  }
  if(!friendly&&u.markTime>0){
    const yy=mounted?-26:siege?-23:big?-20:-17;
    polygon(c,[[-2.35,yy-2.1],[0,yy-4.8],[2.35,yy-2.1],[0,yy+.4]],'#e9c394','#80647e',.85);
    line(c,[[-3.6,yy-3.6],[-4.8,yy-2],[-3.6,yy-.5]],'#9a799a',.7);
    line(c,[[3.6,yy-3.6],[4.8,yy-2],[3.6,yy-.5]],'#9a799a',.7);
  }
  if(!friendly&&u.burnTime>0)blaze(c,-4.5,-3,.46,time+seed);
  if(!friendly&&u.stunTime>0){
    const yy=mounted?-26:siege?-22:big?-20:-17,phase=time*6+seed;
    ellipse(c,0,yy,4.1,1.15,null,'#86d0ed',.65);
    for(const dx of [-1,1])castStar(c,Math.cos(phase)*3.8*dx,yy+Math.sin(phase)*dx,1.3,'#e6f6d8');
  }
  if(!friendly&&u.inGravity)ellipse(c,0,.4,5.6,1.6,null,'#b698d2',.85);
  if(!friendly&&u.slowTime>0){
    ellipse(c,0,1,6.4,2,null,'#96d9d6',.85);
    line(c,[[4.6,-2.2],[4.6,-6.6]],'#c4eee0',.82);
    line(c,[[2.7,-5.5],[6.4,-3.3]],'#c4eee0',.82);
    line(c,[[2.7,-3.3],[6.4,-5.5]],'#c4eee0',.82);
  }
  c.restore();
  if(!u.portrait&&(u.hp<u.maxHp*.97||kind==='captain')){
    const w=(big||mounted?15:10)*magnify, y=u.y-(mounted?26:siege?(age===4?25.5:22.8):kind==='captain'?21:18.2)*size;
    c.fillStyle='rgba(55,61,45,.75)';c.fillRect(u.x-w/2,y,w,2.4);
    c.fillStyle=friendly?'#94cba3':'#e2ab77';c.fillRect(u.x-w/2+.5,y+.4,(w-1)*Math.max(0,u.hp/u.maxHp),1.6);
  }
}

function castStar(c,x,y,r,color){
  polygon(c,[[x-r,y],[x-r*.22,y-r*.21],[x,y-r],[x+r*.22,y-r*.21],[x+r,y],[x+r*.18,y+r*.22],[x,y+r*.8],[x-r*.18,y+r*.22]],color);
}

function arcStrike(c,ax,ay,bx,by,t,link=0) {
  const dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
  const n=Math.max(3,Math.min(12,Math.round(length/14))),bolt=[[ax,ay]];
  const rand=rng(Math.round(ax*439+by*179+t*7)*31+link*181);
  for(let i=1;i<n;i++){
    const u=i/n,off=(rand()-.5)*Math.sin(u*Math.PI)*Math.min(19,length*.19);
    bolt.push([ax+dx*u+nx*off,ay+dy*u+ny*off]);
  }
  bolt.push([bx,by]);
  line(c,bolt,'rgba(65,128,165,.36)',7);
  line(c,bolt,'#8fdcec',3.3);line(c,bolt,'#f2fbe1',1.2);
  if(length>37){
    const [x,y]=bolt[Math.floor(n*.6)];
    line(c,[[x,y],[x+dx*.07+nx*8,y+dy*.07+ny*8],[x+dx*.12+nx*7,y+dy*.12+ny*7]],'rgba(147,228,239,.9)',1.15);
  }
  castStar(c,bx,by,4+3*(1-t),'#e3faf1');
}

function fieldEffect(c,f,time){
  const r=f.radius??42,life=Math.max(0,Math.min(1,f.life/(f.maxLife||1)));
  c.save();c.translate(f.x,f.y);c.globalAlpha=Math.min(1,life*5);
  const fog=c.createRadialGradient(0,0,0,0,0,r);
  fog.addColorStop(0,'rgba(102,70,131,.39)');fog.addColorStop(.65,'rgba(158,123,189,.19)');fog.addColorStop(1,'rgba(135,104,167,.03)');
  ellipse(c,0,0,r,r,fog);
  for(let j=0;j<3;j++){
    const rr=r*(.93-j*.25),start=time*(j%2?-.74:.67)+j*2.05;
    c.beginPath();c.ellipse(0,0,rr,rr*.93,0,start,start+1.65);c.strokeStyle=j%2?'#c4a5e3':'#9d7cb8';c.lineWidth=j===0?2:1.4;c.stroke();
    const x=Math.cos(start)*rr,y=Math.sin(start)*rr*.93;
    ellipse(c,x,y,2.1,1.45,'#d4c2ec');
  }
  ellipse(c,0,0,6.7,2.3,'rgba(99,73,124,.6)');
  c.restore();
}

function entranceSignals(c,g){
  const map=g.map;
  if(!map||g.phase!=='intermission'&&g.phase!=='build')return;
  const ix=g.phase==='build'?0:g.pushIndex+1,next=g.stage?.pushes?.[ix];
  if(!next)return;
  const routes=map.routes??[map],arrivals=g.stage.arrivals??[];
  const notified=new Set();
  for(let i=next.first,end=next.first+(next.count||1);i<end;i++){
    const route=routes[arrivals[i]?.routeId??0]??routes[0];
    const p=route.path[0],key=p.x+','+p.y;
    if(notified.has(key))continue;
    notified.add(key);
    const q=route.path[Math.min(3,route.path.length-1)],angle=Math.atan2(q.y-p.y,q.x-p.x);
    const blink=g.phase==='intermission'?(1+Math.sin(g.time*3.8))*.5:.42;
    c.save();c.translate(p.x,p.y);c.rotate(angle);
    const offset=g.phase==='intermission'?blink*2:0;
    for(let j=0;j<2;j++){
      const x=11+j*9+offset;
      line(c,[[x-3,-4],[x+1,0],[x-3,4]],'rgba(96,79,55,.66)',3.1);
      line(c,[[x-3,-4],[x+1,0],[x-3,4]],'#eac68a',1.7);
    }
    c.restore();
  }
}

function projectile(c,s,origin,sizes,age) {
  const remaining=Math.max(0,Math.min(1,s.life/(s.maxLife||1))),t=1-remaining;
  const type=s.type,rises={artillery:14,archer:25,fire:20,frost:25,ballista:16,volley:23,beacon:23,infirmary:6,repeater:17,tempest:30,drone:16,laser:26,pulse:25,gravity:22};
  const firstLink=!(s.link>0||s.linkIndex>0),src=origin&&firstLink;
  const start=src?origin.y-buildingScale(origin.type,sizes)*(rises[type]??10):s.fromY-4;
  const sourceX=s.fromX+(src&&type==='infirmary'?16*buildingScale(origin.type,sizes):src&&type==='laser'?9*buildingScale(origin.type,sizes):0);
  const dx=s.toX-sourceX,dy=s.toY-5-start;
  const arc=Math.sin(t*Math.PI)*({artillery:17,fire:13,volley:19,infirmary:11,ballista:0,beacon:0}[type]??3);
  const x=sourceX+dx*t,y=start+dy*t-arc,len=Math.hypot(dx,dy)||1;
  const a=dx/len,b=dy/len;
  if(type==='laser'){
    const pow=Math.max(0,Math.min(1,s.charge??0));
    const bx=s.toX,by=s.toY-6;
    const main=[[sourceX,start],[bx,by]];
    c.save();c.globalAlpha=.73+remaining*.25;
    line(c,main,'rgba(48,122,129,.28)',7+pow*5);line(c,main,'#4fe6d9',2.8+pow*2.5);line(c,main,'#e4ffdd',1+pow*1.2);
    castStar(c,bx,by,3.6+pow*3.5,'#dbffe7');
    c.restore();
  }else if(type==='tempest'){
    arcStrike(c,sourceX,start,s.toX,s.toY-6,t,s.link??s.linkIndex??0);
  }else if(type==='pulse'){
    const r=s.radius??42,pulse=Math.min(1,t*1.34);
    const cx=s.toX,cy=s.toY;
    c.save();c.globalAlpha=Math.min(1,remaining*4);
    if(t<.24)line(c,[[sourceX,start],[cx,cy-3]],'rgba(155,219,250,.9)',2);
    ellipse(c,cx,cy,Math.max(.2,r*pulse),Math.max(.2,r*pulse),'rgba(121,182,208,.12)','#79c6e5',2.3);
    if(t>.15)ellipse(c,cx,cy,r*(pulse-.12),r*(pulse-.12),null,'#d9f6f0',1);
    castStar(c,cx,cy-2,7.5*(1-pulse),'#ddf7e8');c.restore();
  }else if(type==='gravity'){
    const rr=2.8+Math.sin(t*Math.PI)*1.3;
    line(c,[[x-a*10,y-b*10],[x,y]],'#b8a0d0',2.8);
    ellipse(c,x,y,rr,rr,'#927bb3','#625c83',.85);energyRing(c,x,y,rr+2,rr*.53,'#9c81bd','#ead9fd',t*5);
  }else if(type==='drone'){
    const flight=t<.52?t/.52:1-(t-.52)/.48, lift=9+Math.sin(flight*Math.PI)*13;
    const xx=sourceX+dx*flight,yy=start+dy*flight-lift;
    ellipse(c,xx+2,yy+lift+8,5.3,2,'rgba(53,70,60,.19)');
    droneCraft(c,xx,yy,.87,Math.atan2(dy,dx)+(t>.52?Math.PI:0),t*9);
    if(t>.4&&t<.68){
      line(c,[[xx,yy+1],[s.toX,s.toY-4]],'rgba(240,196,107,.86)',1.65);
      castStar(c,s.toX,s.toY-4,3.4,'#f7d889');
    }
  }else if(type==='repeater'){
    line(c,[[x-a*15,y-b*15],[x,y]],'#bf8a50',2.1);
    line(c,[[x-a*4,y-b*4],[x+a*2,y+b*2]],'#f1d18a',1.15);
  }else if(type==='ballista'){
    line(c,[[x-a*20,y-b*20],[x+a*2,y+b*2]],'#746c51',2.9);
    line(c,[[x-a*12,y-b*12],[x,y]],'#cfcea1',1.2);
    polygon(c,[[x+a*5,y+b*5],[x-b*3.1,y+a*3.1],[x-a*2,y-b*2],[x+b*3.1,y-a*3.1]],'#aecbb6','#597c72',.8);
  }else if(type==='volley'&&age===0){
    ellipse(c,x-a*2,y-b*2,2.9,2.3,'rgba(158,143,99,.40)');
    ellipse(c,x,y,2.2,2,'#aab49a','#6b7c6d',.65);
  }else if(type==='volley'){
    line(c,[[x-a*9,y-b*9],[x,y]],'#8f614c',1.85);
    polygon(c,[[x+a*3,y+b*3],[x-b*1.8,y+a*1.8],[x-a*2,y-b*2],[x+b*1.8,y-a*1.8]],'#c5d0b3','#6b7c6d',.58);
  }else if(type==='infirmary'){
    line(c,[[x-a*8,y-b*8],[x,y]],'rgba(128,180,127,.70)',2.8);
    polygon(c,[[x-3.8,y+1],[x-1.5,y-2.2],[x+3.9,y-2.4],[x+1.2,y+.9]],'#a5c986','#628966',.6);
    if(t>.66){
      line(c,[[s.toX-3,s.toY-9],[s.toX+3,s.toY-9]],'#b7db9c',1.7);
      line(c,[[s.toX,s.toY-12],[s.toX,s.toY-6]],'#b7db9c',1.7);
    }
  }else if(type==='beacon'){
    c.save();c.globalAlpha=.65*remaining;
    line(c,[[s.fromX,start],[s.toX,s.toY-5]],'#ac8baf',1.5);c.restore();
    polygon(c,[[x-2.8,y],[x,y-3.5],[x+2.8,y],[x,y+3.5]],'#e3c69e','#9b7b9f',.75);
  }else if(type==='fire'){
    line(c,[[x-a*12,y-b*12],[x,y]],'rgba(238,147,75,.64)',4.3);
    ellipse(c,x,y,3.6,3.6,'#f3ac68','#ad6544',.75);
    ellipse(c,x+a*.8,y+b*.8,1.7,1.7,'#ffe8a0');
  }else if(type==='frost'){
    line(c,[[x-a*12,y-b*12],[x,y]],'rgba(98,170,179,.82)',2.4);
    polygon(c,[[x+a*4,y+b*4],[x-b*2.3,y+a*2.3],[x-a*5,y-b*5],[x+b*2.3,y-a*2.3]],'#bde8e3','#669da0',.7);
  }else if(type==='artillery'){
    ellipse(c,x-a*3,y-b*3,3.2,2.5,'rgba(211,171,111,.72)');
    ellipse(c,x,y,2.6,2.6,'#706758','#534f45',.75);
  }else if(type==='barracks'||type==='stable'){
    line(c,[[s.toX-3,s.toY-3],[s.toX+3,s.toY-10]],'rgba(248,216,147,.88)',2);
  }else{
    line(c,[[x-a*9,y-b*9],[x,y]],'#745d47',1.65);
    ellipse(c,x,y,1.5,1.2,'#e9d9ad');
  }
}

const rangeTints={
  drum:['rgba(189,130,49,.12)','rgba(159,111,46,.86)'],
  mint:['rgba(197,147,66,.13)','rgba(157,119,55,.86)'],
  infirmary:['rgba(108,166,114,.13)','rgba(76,131,92,.84)'],
  beacon:['rgba(150,118,161,.14)','rgba(128,95,139,.83)'],
};
function rangeCircle(c,x,y,r,type) {
  if(!Number.isFinite(r)||r<=0)return;
  const tint=rangeTints[type];
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=tint?.[0]??'rgba(52,115,108,.11)';c.fill();
  c.setLineDash([5,5]);c.strokeStyle=tint?.[1]??'rgba(56,105,87,.70)';c.lineWidth=1.5;c.stroke();c.restore();
}

function roadPolygons(map) {
  const width=map.roadWidth?(map.laneLimit??Math.floor(map.roadWidth*.35)):15;
  return (map.roadSegments??[map]).map(({path})=>[...offsetRoad(path,width),...offsetRoad(path,-width).reverse()]);
}

function rallyTarget(c,p,type,selected=false,ghost=false,side=1) {
  const rider=type==='stable';
  c.save();c.translate(p.x,p.y);c.scale(side,1);
  const poleX=5;
  if(ghost)c.globalAlpha=.78;
  const cloth=rider?'#b27b43':'#3c807b',trim=selected?'#f4d797':'#e6c990';
  ellipse(c,0,0,selected?8.3:5.2,selected?3.9:2.4,'rgba(235,224,171,.78)',cloth,1.1);
  line(c,[[poleX,.3],[poleX,-22]],'#675b45',1.65);
  c.translate(0,-6);
  polygon(c,[[poleX+.4,-15.8],[poleX+11.7,-14.0],[poleX+8.5,-10.9],[poleX+10.5,-8.5],[poleX+.4,-9.8]],cloth,'#425b51',.75);
  line(c,[[poleX+2,-14.1],[poleX+7.7,-13.2]],trim,.95);
  if(rider)line(c,[[poleX+2,-11.8],[poleX+6,-11.1]],trim,.75);
  c.restore();
}

function coverageStrips(map,posts,reach) {
  if(!posts.length||!(reach>0))return [];
  const polygons=[],half=map.laneLimit??15;
  for(const route of map.routes??[map]){
    const id=route.id??0,arc=route.arc??map.arc;
    if(!arc)continue;
    // A shared section can have a different arc distance on each entrance
    // route. Locate it geometrically, then ask the combat engine for each lane.
    const local=[];
    for(let i=0;i<route.path.length;i++){
      const p=route.path[i];
      if(posts.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<reach+half+12))local.push(arc[i]);
    }
    if(!local.length)continue;
    const start=Math.max(0,local[0]-10),end=Math.min(route.length,local.at(-1)+10);
    const count=Math.max(1,Math.ceil((end-start)/4)),step=half/3;
    for(let j=0;j<6;j++){
      const lane=-half+(j+.5)*step;
      let values=[];
      for(let i=0;i<=count;i++){
        const distance=start+(end-start)*i/count;
        const p=lanePosition(map,distance,lane,id);
        const hit=posts.some(post=>canIntercept(map,post,{...p,distance,lane,routeId:id},reach));
        if(hit)values.push(distance);
        if((!hit||i===count)&&values.length){
          if(values.length===1)values=[Math.max(start,values[0]-1),Math.min(end,values[0]+1)];
          const edge=side=>values.map(d=>{const a=lanePosition(map,d,lane+side*step*.5,id);return [a.x,a.y]});
          polygons.push([...edge(-1),...edge(1).reverse()]);
          values=[];
        }
      }
    }
  }
  return polygons;
}

function areaPath(c,polygons){
  c.beginPath();
  for(const points of polygons){
    if(!points.length)continue;
    c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();
  }
}

function rallyOverlay(c,road,plot,flag,allowed,areas,dragging) {
  const green='#3b8174',red='#a34e42';
  c.save();
  // Show only traversable road inside the permissible deployment disk.
  areaPath(c,road);c.clip();
  ellipse(c,plot.x,plot.y,flag.radius,flag.radius,dragging?'rgba(55,141,123,.24)':'rgba(69,131,111,.11)');
  c.restore();
  c.save();c.setLineDash([5,5]);
  ellipse(c,plot.x,plot.y,flag.radius,flag.radius,null,dragging?'rgba(55,124,110,.7)':'rgba(65,118,102,.42)',1.5);
  c.setLineDash([3,4]);line(c,[[plot.x,plot.y],[flag.x,flag.y]],allowed?green:red,1.7);
  c.setLineDash([]);
  if(allowed){
    areaPath(c,areas);c.fillStyle=dragging?'rgba(34,127,115,.36)':'rgba(48,125,107,.26)';c.fill();
  }else{
    ellipse(c,flag.x,flag.y,8.5,8.5,'rgba(244,216,182,.82)',red,1.7);
    line(c,[[flag.x-3.5,flag.y-3.5],[flag.x+3.5,flag.y+3.5]],red,1.8);
    line(c,[[flag.x-3.5,flag.y+3.5],[flag.x+3.5,flag.y-3.5]],red,1.8);
  }
  c.restore();
}

function ring(c,x,y,selected,scale) {
  c.save();c.translate(x,y);c.scale(scale,scale);x=0;y=0;
  ellipse(c,x,y-1,22.6,12.5,null,selected?'rgba(105,87,47,.75)':'rgba(115,103,58,.45)',3.1);
  ellipse(c,x,y-1,22.6,12.5,null,selected?'#f4d885':'#e9d89f',1.7);
  c.restore();
}

// Draw at a consistent reading size while anchoring each payout to its enemy.
function drawRewards(c, rewards, scale) {
  if (!rewards?.length) return;
  c.save();
  c.font = 'bold 11px system-ui, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  for (const reward of rewards) {
    const remaining = Math.max(0, Math.min(1, reward.life / reward.maxLife));
    if (!remaining) continue;
    const progress = 1 - remaining;
    if(reward.bonus>0&&Number.isFinite(reward.mintX)&&Number.isFinite(reward.mintY)&&progress<.5){
      c.save();c.globalAlpha=.8-1.5*progress;
      const sparkX=reward.mintX+12, sparkY=reward.mintY-15-progress*15;
      const radius=(2.3+progress*2)*scale;
      polygon(c,[[sparkX,sparkY-radius],[sparkX+radius,sparkY],[sparkX,sparkY+radius],[sparkX-radius,sparkY]],'#f1d898','#9a7949',.55*scale);
      c.restore();
    }
    const lateral = ((reward.id % 3) - 1) * 3 * scale;
    const x = Math.max(11 * scale, Math.min(W - 23 * scale, reward.x + lateral));
    const y = Math.max(10 * scale, reward.y - (12 + 13 * progress) * scale);
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    c.globalAlpha = Math.min(1, remaining * 3.5);
    ellipse(c,-6,0,4.1,4.1,'#f3c777','#71502c',1.2);
    c.fillStyle = '#986b36';
    c.fillRect(-7.25,-1.25,2.5,2.5);
    const label = '+' + reward.amount;
    c.lineWidth = 2.6;
    c.strokeStyle = '#55482e';
    c.strokeText(label,0,.3);
    c.fillStyle = '#ffe5a3';
    c.fillText(label,0,.3);
    c.restore();
  }
  c.restore();
}

function resolveId(value) {
  if(value==null)return null;
  return typeof value==='object'?value.id:value;
}

export function paintTowerPortrait(canvas,type,era=0,level=1) {
  if(!canvas||!painters[type])return;
  const age=Math.max(0,Math.min(palettes.length-1,era)),key=type+'/'+age+'/'+level;
  if(canvas.dataset?.portrait===key)return;
  canvas.width=216;canvas.height=150;
  const c=canvas.getContext('2d'),shape=silhouettes[type];
  const scale=Math.min(3.8,174/(shape.half*2),116/(shape.height+4));
  c.setTransform(scale,0,0,scale,106,129);c.lineCap='round';c.lineJoin='round';
  tower(c,{x:0,y:0,type,level},age,{tower:1,production:1},.55);
  if(canvas.dataset)canvas.dataset.portrait=key;
}

export function paintUnitPortrait(canvas,kind,era=0,allied=false) {
  if(!canvas)return;
  const age=Math.max(0,Math.min(6,era|0)),ally=allied||kind==='soldier'||kind==='mounted'||kind==='foot';
  const siege=kind==='siege'&&age>=4,role=kind==='siege'?'raider':kind;
  const key=role+'/'+age+'/'+ally+'/'+siege;
  if(canvas.dataset?.portrait===key)return;
  canvas.width=224;canvas.height=224;
  const c=canvas.getContext('2d');
  const riding=kind==='mounted'||kind==='runner'&&age===3;
  const factor=riding?(kind==='mounted'?7.61:8.80):siege?(age===4?6.62:7.25):kind==='captain'?6.53:kind==='brute'?7.59:kind==='runner'?9.51:8.74;
  c.setTransform(1,0,0,1,riding?113:siege&&age===4?116:106,186);c.lineCap='round';c.lineJoin='round';
  unit(c,{x:0,y:0,distance:0,kind:role,id:0,hp:1,maxHp:1,siege,portrait:true},
    ally,.24,age,{positionAt:d=>({x:d,y:0})},factor*.94);
  if(canvas.dataset)canvas.dataset.portrait=key;
}

const exitLight=['#b8f1d4','#ffdb9e','#e6d9ff'];
const exitRim=['#29645c','#8c4c31','#584b82'];

function pointOnSegment(segment,distance){
  const {path,arc}=segment;
  let lo=0,hi=path.length-1;
  const d=Math.max(0,Math.min(arc[hi],distance));
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(arc[mid]<=d)lo=mid;else hi=mid;
  }
  const a=path[lo],b=path[hi],dx=b.x-a.x,dy=b.y-a.y;
  const u=(d-arc[lo])/(arc[hi]-arc[lo]||1),len=Math.hypot(dx,dy)||1;
  return {x:a.x+u*dx,y:a.y+u*dy,dx:dx/len,dy:dy/len};
}

function exitNetwork(map){
  const exits=map.exits??[{...map.gate,id:0}];
  const routes=map.routes??[],destinations=new Map();
  for(const route of routes)for(const {id} of route.sections??[]){
    if(!destinations.has(id))destinations.set(id,new Set());
    destinations.get(id).add(route.exitId??0);
  }
  const sections=(map.roadSegments??[]).map(s=>{
    const ids=destinations.get(s.id)??new Set(s.exitId!=null?[s.exitId]:[]);
    return {...s,ids,points:s.path.map(p=>[p.x,p.y])};
  });
  const signs=[];
  if(exits.length>1)for(const seg of sections){
    if(seg.ids.size!==1||seg.length<32)continue;
    const id=[...seg.ids][0],prior=sections.filter(s=>s.to===seg.from);
    // Mark the first dedicated branch. The final approach receives a second
    // cue when it begins elsewhere along the road.
    const first=!prior.some(s=>s.ids.size===1&&s.ids.has(id));
    const terminal=seg.exitId!=null||exits.some(p=>Math.hypot(p.x-seg.path.at(-1).x,p.y-seg.path.at(-1).y)<1);
    const stops=[];
    if(first)stops.push(Math.min(seg.length*.45,52));
    if(terminal&&seg.length>64){
      const d=seg.length-Math.min(76,seg.length*.34);
      if(!stops.length||Math.abs(d-stops[0])>100)stops.push(d);
    }
    for(const d of stops){
      const p=pointOnSegment(seg,d);
      let best=null,score=-Infinity;
      for(const side of [-1,1]){
        const off=side*(map.roadWidth??54)*.28, x=p.x-p.dy*off,y=p.y+p.dx*off;
        const clearance=Math.min(...map.slots.map(s=>Math.hypot(s.x-x,s.y-y)));
        const free=Math.min(clearance,2*Math.min(x,y,W-x,H-y));
        if(free>score){score=free;best={...p,x,y,id};}
      }
      signs.push(best);
    }
  }
  const gates=exits.map(e=>{
    const tail=sections.find(s=>s.exitId===e.id);
    const approach=tail?[29,41].map(back=>pointOnSegment(tail,tail.length-back)):[];
    return {...e,approach};
  });
  return {exits:gates,sections,signs};
}

function signArrow(c,p,size,color,light){
  const {x,y,dx,dy}=p;
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.scale(size,size);
  const chevron=[[-4.2,-4.1],[1.6,0],[-4.2,4.1]];
  line(c,chevron,color,3.3);
  line(c,chevron,light,1.35);
  c.restore();
}

function paintExitWaymarks(c,network,uiScale,thumbnail){
  if(network.exits.length<2)return;
  const size=thumbnail?1.35:Math.max(.96,Math.min(1.32,uiScale*.66));
  c.save();
  c.textAlign='center';c.textBaseline='middle';
  for(const s of network.signs){
    const {id}=s,hue=EXIT_COLORS[id],rim=exitRim[id];
    signArrow(c,{...s,x:s.x+s.dx*7*size,y:s.y+s.dy*7*size},size*.85,rim,exitLight[id]);
    ellipse(c,s.x,s.y,5.8*size,5.6*size,'rgba(44,61,52,.26)');
    ellipse(c,s.x,s.y-1.1,5.4*size,5*size,hue,'#dfd4af',.85*size);
    c.font='bold '+(8.8*size)+'px system-ui,sans-serif';
    c.fillStyle='#fff4cf';c.fillText(String(id+1),s.x,s.y-.65);
  }
  c.restore();
}

function selectedRoutes(c,network,id,time){
  if(id==null||!network.exits.some(exit=>exit.id===id))return;
  const color=EXIT_COLORS[id];
  c.save();c.lineCap='round';c.lineJoin='round';
  for(const s of network.sections){
    if(!s.ids.has(id))continue;
    const dedicated=s.ids.size===1;
    line(c,s.points,color+(dedicated?'38':'1c'),dedicated?19:15);
    c.setLineDash(dedicated?[7,10]:[4,13]);c.lineDashOffset=-((time||0)*12%34);
    line(c,s.points,color+(dedicated?'c8':'92'),dedicated?2.6:1.8);c.setLineDash([]);
    for(let d=53;d<s.length-20;d+=116){
      const p=pointOnSegment(s,d);signArrow(c,p,.95,color,exitLight[id]);
    }
  }
  c.restore();
}

function gateAlerts(g,network){
  const alerts=network.exits.map(()=>0);
  for(const e of g.enemies){
    if(e.hp<=0||!Number.isFinite(e.distance))continue;
    const route=g.map?.routes?.[e.routeId??0],id=e.exitId??route?.exitId??0;
    const left=(route?.length??g.map?.length??Infinity)-e.distance;
    if(left<175)alerts[id]=Math.max(alerts[id]??0,1-Math.max(0,left)/175);
  }
  return alerts;
}

function fortStandard(c,gate,scale,focused,alert,hit,time){
  const {x,y,id}=gate,hue=EXIT_COLORS[id],rim=exitRim[id],glow=exitLight[id];
  // The sign hangs just in front of the right wing, clear of the approach.
  const sx=x+25,sy=y+9,trim=focused?'#fff0ad':'#d8c594';
  c.save();c.translate(sx,sy);c.scale(scale,scale);
  ellipse(c,2,8,10.3,2.5,'rgba(43,53,42,.20)');
  line(c,[[0,8.4],[0,-13.2]],'#4b5447',2.3);
  line(c,[[.6,8.1],[.6,-13.1]],'#b5a784',.7);
  const cloth=[[-8.2,-12],[8.2,-12],[8.2,-.1],[4.5,3.3],[0,6.8],[-4.5,3.3],[-8.2,-.1]];
  polygon(c,cloth,hit>0?'#bb6248':hue,focused?'#fff0be':'#394f49',focused?1.9:1.2);
  line(c,[[-7,-10.6],[7,-10.6]],trim,1.1);
  line(c,[[-6.5,-.9],[-.1,4.2],[6.4,-.9]],glow,.68);
  c.textAlign='center';c.textBaseline='middle';c.font='800 12.8px system-ui,sans-serif';
  c.fillStyle='#fff8d9';c.fillText(String(id+1),0,-3.2);
  line(c,[[-10,-12.25],[10,-12.25]],rim,1.75);
  ellipse(c,-9.7,-12.3,1.2,1.2,trim);ellipse(c,9.7,-12.3,1.2,1.2,trim);
  if(alert>.03||hit>0||focused){
    const pulse=hit>0?hit:focused?.58:.22+.5*alert+.18*Math.sin(time*(4+alert*4));
    c.save();c.globalAlpha=Math.max(.14,pulse);
    ellipse(c,0,-15.9,3.5,3.5,hit>0?'#ff8a56':glow);
    if(alert>.03||hit>0)ellipse(c,0,-15.9,5.2+2*pulse,5.2+2*pulse,null,hit>0?'#f5a16f':glow,.86);
    c.restore();
  }
  c.restore();
}

function gateFootlight(c,gate,focus,alert,hit,time){
  const {x,y,id}=gate;
  if(!focus&&!alert&&!hit)return;
  c.save();
  const pulse=(Math.sin(time*(4+alert*3))*.5+.5);
  c.globalAlpha=hit>0?.33+.56*hit:focus?.79:.15+.49*alert;
  ellipse(c,x+1,y+1,44,11,null,hit>0?'#ffab77':exitLight[id],focus?2.15:1.85);
  if(hit>0){
    const r=1-hit;
    ellipse(c,x+1,y,43+17*r,11+7*r,null,'#fbb174',2.4);
    c.globalAlpha=hit*.68;
    for(let i=0;i<5;i++){
      const a=Math.PI*(1.15+i*.18),x0=x+Math.cos(a)*(18+r*15),y0=y+Math.sin(a)*(9+r*23);
      line(c,[[x0,y0],[x0+Math.cos(a)*3,y0+Math.sin(a)*4]],'#ffe2a0',1.7);
    }
  }else if(alert>.08){
    c.globalAlpha=.28+.48*alert;
    for(const p of gate.approach){
      signArrow(c,{...p,x:p.x+p.dx*pulse*2,y:p.y+p.dy*pulse*2},.68,exitRim[id],exitLight[id]);
    }
  }
  c.restore();
}

export function createRenderer(canvas) {
  const c=canvas.getContext('2d');
  const terrain=canvas.ownerDocument.createElement('canvas');
  const forts=new Map();
  const fortBounds={left:70,top:98,width:142,height:126};
  const thumbnail=canvas.hasAttribute?.('data-preview')||canvas.classList?.contains('city-preview');
  let scale=0;
  let stopped=false;
  let currentMap=CITY_BY_ID.jinzhou;
  let paintedMap=null,paintedEra=-1;
  let occupied=new Map(),sizes=battleSizes(W);
  let rewardScale=1;
  let lastGame=null,flagTargets=[],road=[],coverageKey='',coverage=[];
  let network={exits:[],sections:[],signs:[]},signScale=1;

  function resize(map,age) {
    const rect=canvas.getBoundingClientRect();
    rewardScale=Math.min(3.6,Math.max(1,W/(rect.width||W)));
    sizes=battleSizes(rect.width||W,thumbnail);
    signScale=Math.max(1,Math.min(thumbnail?2.38:1.95,1+(rewardScale-1)*.78));
    const density=Math.min(2,canvas.ownerDocument.defaultView?.devicePixelRatio||1);
    const next=Math.max(.55,Math.min(2.5,(rect.width||W)*density/W));
    if(Math.abs(next-scale)<.01&&paintedMap===map&&paintedEra===age)return;
    scale=next;
    canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
    terrain.width=canvas.width;terrain.height=canvas.height;
    const tc=terrain.getContext('2d');
    tc.setTransform(terrain.width/W,0,0,terrain.height/H,0,0);
    landscape(tc,map,age);
    network=exitNetwork(map);
    paintExitWaymarks(tc,network,rewardScale,thumbnail);
    const densityFort=Math.max(1.25,Math.min(3,scale));
    forts.clear();
    for(const exit of network.exits){
      const tile=canvas.ownerDocument.createElement('canvas');
      tile.width=Math.ceil(fortBounds.width*densityFort);tile.height=Math.ceil(fortBounds.height*densityFort);
      const fc=tile.getContext('2d');
      fc.setTransform(densityFort,0,0,densityFort,0,0);fc.translate(fortBounds.left,fortBounds.top);
      drawFortModel(fc,map.id,age,exit.id);
      forts.set(exit.id,tile);
    }
    road=roadPolygons(map);coverageKey='';
    paintedMap=map;paintedEra=age;
  }

  function draw(g,options={}) {
    if(stopped||!g)return;
    lastGame=g;
    currentMap=g.map||CITY_BY_ID[g.cityId]||CITY_BY_ID.jinzhou;
    const age=Math.max(0,Math.min(palettes.length-1,g.era||0));
    resize(currentMap,age);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    c.drawImage(terrain,0,0);
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    c.lineJoin='round';c.lineCap='round';
    if(!thumbnail)paintEraAnimation(c,currentMap,age,g.time||0);
    const focus=resolveId(options.focusedExit),alerts=gateAlerts(g,network),time=g.time||0;
    const impact=id=>{
      const elapsed=time-(g.exitHitAt?.[id]??-Infinity);
      return elapsed>=0?Math.max(0,1-elapsed/1.12):0;
    };
    selectedRoutes(c,network,focus,time);
    for(const e of network.exits){
      gateFootlight(c,e,focus===e.id,alerts[e.id],impact(e.id),time);
    }
    const selected=resolveId(options.selectedSlot),hover=resolveId(options.hoverSlot);
    occupied=new Map(g.towers.map(t=>[t.slotId,t]));
    const preview=options.rallyPreview;
    const rallyId=resolveId(options.rallySlotId);
    const target=preview?.slotId??rallyId??(options.previewType&&hover!=null&&!occupied.has(hover)?hover:selected);
    const active=currentMap.slots.find(p=>p.id===target);
    flagTargets=[];
    for(const t of g.towers){
      if(t.type==='barracks'||t.type==='stable'){
        const point=rallyPoint(g,t.slotId);
        if(point){
          // Opposite pennons identify neighbouring camps even when both
          // commanders initially pick the same few metres of shared road.
          const neighbour=flagTargets.find(f=>Math.hypot(f.point.x-point.x,f.point.y-point.y)<26);
          flagTargets.push({slotId:t.slotId,type:t.type,point,side:neighbour?-neighbour.side:1});
        }
      }
    }
    let ghost=null;
    if(active&&options.showRange!==false){
      const built=occupied.get(target),type=built?.type??options.previewType;
      if(type){
        const stats=built?.stats??getStats(g,type,1,active.id);
        if(stats.troops){
          const home=flagTargets.find(f=>f.slotId===target)?.point??defaultRally(currentMap,active,type);
          const candidate=preview?.slotId===target?preview:null;
          const flag=candidate?.valid===false?{...candidate,x:candidate.rawX??candidate.x,y:candidate.rawY??candidate.y}:candidate??home;
          const allowed=!candidate||candidate.valid;
          const posts=allowed?guardPosts(currentMap,active,type,flag,stats.troops):[];
          const key=[target,type,flag.routeId,stats.troops,flag.distance,flag.lane,flag.valid,stats.intercept].join('/');
          if(key!==coverageKey){
            coverage=coverageStrips(currentMap,posts,stats.intercept);coverageKey=key;
          }
          rallyOverlay(c,road,active,flag,allowed,coverage,rallyId!==null||!!candidate);
          if(allowed&&(candidate||!built))ghost={point:flag,posts,type};
        }else rangeCircle(c,active.x,active.y,stats.range,type);
      }else if(options.range)rangeCircle(c,active.x,active.y,options.range);
    }
    if(!thumbnail)entranceSignals(c,g);
    for(const f of g.fields??[])fieldEffect(c,f,g.time||0);
    for(const p of currentMap.slots){
      if(!occupied.has(p.id))pad(c,p,p.id===selected||p.id===hover,sizes.pad);
      if(p.id===selected||p.id===hover)ring(c,p.x,p.y,p.id===selected,sizes.pad);
    }
    for(const marker of flagTargets){
      if(marker.slotId!==target)rallyTarget(c,marker.point,marker.type,false,false,marker.side);
    }
    const layer=[
      ...network.exits.map(data=>({y:data.y,kind:'fort',data})),
      ...g.towers.map(data=>({y:data.y,kind:'tower',data})),
      ...g.enemies.map(data=>({y:data.y,kind:'enemy',data})),
      ...g.soldiers.filter(s=>s.hp>0).map(data=>({y:data.y,kind:'soldier',data}))
    ];
    layer.sort((a,b)=>a.y-b.y);
    const engaged=new Set(g.soldiers.filter(s=>s.hp>0&&s.enemyId!=null).map(s=>s.enemyId));
    for(const item of layer){
      if(item.kind==='fort'){
        const e=item.data;
        c.drawImage(forts.get(e.id),e.x-fortBounds.left,e.y-fortBounds.top,fortBounds.width,fortBounds.height);
      }
      else if(item.kind==='tower')tower(c,item.data,age,sizes,g.time||0);
      else unit(c,item.data,item.kind==='soldier',g.time||0,age,currentMap,sizes.unit,engaged.has(item.data.id));
    }
    for(const e of network.exits){
      fortStandard(c,e,signScale,focus===e.id,alerts[e.id],impact(e.id),time);
    }
    const selectedFlag=flagTargets.find(f=>f.slotId===target);
    if(selectedFlag)rallyTarget(c,selectedFlag.point,selectedFlag.type,true,false,selectedFlag.side);
    if(ghost){
      c.save();c.globalAlpha=.52;
      for(const [i,p] of ghost.posts.entries()){
        const guard={...p,id:i,kind:ghost.type==='stable'?'mounted':'foot',hp:1,maxHp:1};
        unit(c,guard,true,0,age,currentMap,sizes.unit);
      }
      c.restore();rallyTarget(c,ghost.point,ghost.type,true,true);
    }
    for(const shot of g.shots){
      const origin=occupied.get(shot.slotId)??g.towers.find(t=>t.x===shot.fromX&&t.y-10===shot.fromY);
      projectile(c,shot,origin,sizes,age);
    }
    if(age>=4)paintSiege(c,g,sizes);
    drawRewards(c,g.rewards,rewardScale);
  }

  function worldAt(clientX,clientY) {
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    return {x:(clientX-rect.left)*W/rect.width,y:(clientY-rect.top)*H/rect.height};
  }

  function clientAt(worldX,worldY) {
    const rect=canvas.getBoundingClientRect();
    return {x:rect.left+worldX*rect.width/W,y:rect.top+worldY*rect.height/H};
  }

  function exitAt(clientX,clientY) {
    const p=worldAt(clientX,clientY);
    if(!p||p.x<0||p.x>W||p.y<0||p.y>H)return null;
    let nearest=null,best=Infinity;
    for(const e of network.exits){
      const model=((p.x-e.x-5)/60)**2+((p.y-e.y+19)/48)**2;
      const wall=((p.x-e.x-7)/60)**2+((p.y-e.y+1)/18)**2;
      const roof=((p.x-e.x-5)/27)**2+((p.y-e.y+37)/39)**2;
      const sign=((p.x-e.x-25)/(13*signScale))**2+((p.y-e.y-9)/(17*signScale))**2;
      const score=Math.min(model,wall,roof,sign);
      if(score<=1&&score<best){nearest=e.id;best=score;}
    }
    return nearest;
  }

  function rallyAt(clientX,clientY) {
    if(!lastGame)return null;
    const rect=canvas.getBoundingClientRect(),point=worldAt(clientX,clientY);
    if(!point||point.x<0||point.y<0||point.x>W||point.y>H)return null;
    const sx=rect.width/W,sy=rect.height/H;
    // A real building footprint has priority over the invisible touch padding
    // of a nearby guard. Exact soldier or flag hits remain independently usable.
    const site=slotAt(clientX,clientY);
    let owner=null,nearest=Infinity;
    function test(id,x,y,w,h){
      const dx=(point.x-x)*sx,dy=(point.y-y)*sy;
      const rx=Math.max(site?4:11,w*sx),ry=Math.max(site?5:12,h*sy);
      const distance=(dx/rx)**2+(dy/ry)**2;
      if(distance<=1&&distance<nearest){owner=id;nearest=distance;}
    }
    for(const f of flagTargets){
      const p=f.point;
      test(f.slotId,p.x+8,p.y-8,7,7);
      test(f.slotId,p.x+10*f.side,p.y-17.5,7,5.5);
    }
    if(owner!==null&&nearest<=.42)return owner;
    for(const g of lastGame.soldiers)if(g.hp>0){
      const rider=g.kind==='mounted',s=sizes.unit;
      test(g.slotId,g.x,g.y-(rider?10:6.5)*s,(rider?10:4.5)*s,(rider?11:8)*s);
    }
    return owner;
  }

  function slotAt(clientX,clientY) {
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    // Score visible models first. When neighbouring 44 CSS-pixel targets overlap,
    // the nearest footprint/roof wins; density never reduces the CSS target.
    const sx=rect.width/W,sy=rect.height/H;
    const px=clientX-rect.left,py=clientY-rect.top;
    if(px<0||py<0||px>rect.width||py>rect.height)return null;
    let nearest=null,best=Infinity,visiblyHit=false;
    for(const slot of currentMap.slots){
      const t=occupied.get(slot.id),shape=t&&silhouettes[t.type];
      const size=t?buildingScale(t.type,sizes):sizes.pad;
      const dx=px-slot.x*sx,dy=py-slot.y*sy;
      const footW=(shape?.foot??21)*size*sx,footH=(t?5.7:12.6)*size*sy;
      const footScore=(dx/footW)**2+((dy+(t?0:1.5)*size*sy)/footH)**2;
      const roof=shape?shape.height*size*sy:0;
      const bodyW=(shape?.half??0)*size*sx;
      const bodyScore=t?(dx/(bodyW||1))**2+((dy+roof*.5)/(roof*.55||1))**2:Infinity;
      const visible=footScore<=1||bodyScore<=1;
      const centerDy=dy+(t?roof*.42:0);
      const hitW=Math.max(22,footW,bodyW),hitH=Math.max(22,footH,.60*roof);
      if(!visible&&(Math.abs(dx)>hitW||Math.abs(centerDy)>hitH))continue;
      if(visiblyHit&&!visible)continue;
      const distance=visible?Math.min(footScore,bodyScore):Math.hypot(dx,centerDy);
      if(visible&&!visiblyHit||distance<best){
        nearest=slot;best=distance;visiblyHit=visible;
      }
    }
    return nearest;
  }

  return {draw,slotAt,worldAt,clientAt,rallyAt,exitAt,destroy(){
    stopped=true;lastGame=null;flagTargets=[];network={exits:[],sections:[],signs:[]};
    terrain.width=terrain.height=0;
    for(const tile of forts.values())tile.width=tile.height=0;
    forts.clear();
  }};
}
