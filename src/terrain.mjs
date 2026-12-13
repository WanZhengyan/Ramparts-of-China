// Relief is baked into the map once on resize. Heights never touch combat coordinates.
import {reeds,rock} from './groves.mjs';

const fields={
  jinzhou:['#255949','#77aa54','#c4d96d'],
  xian:['#7d603c','#c8a254','#f6d887'],
  chengdu:['#125957','#509956','#b2d572'],
  hangzhou:['#165d58','#63a466','#c8dc7c'],
  nanjing:['#2c6152','#8d9f50','#e4c363'],
  beijing:['#285852','#89a858','#d2cb6d']
};
const seasons=[null,['#69492b','#be883d','#f4d069'],['#618baa','#b2cfe1','#fff9eb'],
  ['#113655','#387868','#88a26c'],['#5f3945','#b87943','#efad54'],
  ['#105051','#468e67','#9fcf79'],['#142342','#295169','#599589']];
const clamp=t=>Math.max(0,Math.min(t,1));
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function swatches(cols){
  const [a,b,c]=cols;
  return Array.from({length:256},(_,i)=>a.map((_,j)=>i<128?mix(a[j],b[j],i/128):mix(b[j],c[j],(i-128)/127)));
}

// Interpolate one lattice row at a time. A short, wide grain suggests a brush
// moving across the ground plane. Sharper ridges build up only at the horizon.
function octave(layer,w,h,spacing,relief,generator,ridges=false){
  const nx=Math.ceil(1000/spacing)+2,ny=Math.ceil(900/spacing)+2;
  const lattice=Float32Array.from({length:nx*ny},()=>generator()*2-1);
  const X=new Float32Array(w),col=new Uint16Array(w);
  for(let x=0;x<w;x++){
    const u=x*1000/(w*spacing),f=u|0,t=u-f;
    col[x]=f;X[x]=t*t*(3-2*t);
  }
  for(let y=0;y<h;y++){
    const v=y*900/(h*spacing),row=v|0,f=v-row,t=f*f*(3-2*f);
    for(let x=0;x<w;x++){
      const i=col[x]+row*nx;
      const q=mix(mix(lattice[i],lattice[i+1],X[x]),mix(lattice[i+nx],lattice[i+nx+1],X[x]),t);
      layer[y*w+x]+=relief*(ridges ? .65-Math.abs(q) : q);
    }
  }
}
function relief(c,{map,art,era},rand){
  const tile=c.canvas?.ownerDocument?.createElement('canvas');
  if(!tile){c.fillStyle=art.ground[1];c.fillRect(0,0,1000,600);return;}
  const w=tile.width=c.canvas.width<=600?420:880,h=tile.height=w*.6;
  const tc=tile.getContext('2d'),image=tc.createImageData(w,h),pixels=image.data;
  const land=fields[map.id].map(rgb),weights=[0,.56,.94,.83,.64,.47,.95];
  const ramp=swatches(seasons[era]?seasons[era].map((hex,k)=>rgb(hex).map((v,j)=>mix(land[k][j],v,weights[era]))):land);
  const stone=swatches((era===2?['#3c6689','#7fa6bc','#fffeef']:map.id==='xian'?
    ['#724136','#bf814b','#ffe497']:['#1e424d','#548077','#d5ca8e']).map(rgb));
  const level=new Float32Array(w*h),ridge=new Float32Array(w*h),depth=new Float32Array(w);
  for(const [size,amount] of [[196,.34],[100,.22],[44,.13],[20,.072],[8,.04],[3,.029]])octave(level,w,h,size,amount,rand);
  const rows=Math.ceil(h*.25);
  for(const [size,amount] of [[132,.95],[66,.53],[30,.22],[14,.095],[5,.036]])
    octave(ridge,w,h,size,amount,rand,true);
  for(let x=0;x<w;x++){
    const u=x*1000/w;
    for(const [left,top,width,height] of art.peaks){
      const t=(u-left)/width;
      if(t>0&&t<1)depth[x]=Math.max(depth[x],(top+height)*Math.pow(4*t*(1-t),.32));
    }
  }
  ridge.fill(0,rows*w);
  for(let y=0;y<rows;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    ridge[i]=clamp((depth[x]-y*600/h+level[i]*43)/48)*Math.max(0,ridge[i]);
  }
  for(let y=0;y<h;y++){
    const v=y/h;
    for(let x=0;x<w;x++){
      const i=y*w+x,prev=i-(x?1:0),up=i-(y?w:0);
      const edge=(x/w-.5)**2*1.25+(v-.47)**2;
      const elevation=level[i],light=(elevation-level[prev]+.64*(elevation-level[up]))*(w/550);
      const base=ramp[clamp(.62+elevation*.82-edge*.56+light*.46)*255|0];
      const z=ridge[i],slope=(z-ridge[prev]+.59*(z-ridge[up]))*w/55;
      const peak=stone[clamp(.34+z*.38+slope*.55)*255|0];
      const strength=clamp(z*4),grain=(rand()-.5)*9;
      const shade=grain+Math.min(13,light*82)-edge*19;
      for(let j=0;j<3;j++)pixels[4*i+j]=mix(base[j],peak[j],strength)+shade;
      pixels[4*i+3]=255;
    }
  }
  tc.putImageData(image,0,0);c.drawImage(tile,0,0,1000,600);
}
function stroke(c,path,w,tint){
  c.strokeStyle=tint;c.lineWidth=w;c.stroke(path);
}
function pathOf(points,curve=false){
  const path=new Path2D();path.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i],[a,b]=points[i+1];
    if(curve)path.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2);
    else path.lineTo(x,y);
  }
  path.lineTo(...points.at(-1));
  return path;
}
function flecks(c,x,y,tint,span){
  c.fillStyle=tint;
  c.beginPath();c.moveTo(x-span,y);c.lineTo(x,y-1.2);c.lineTo(x+span,y-.6);
  c.lineTo(x+.35*span,y+.6);c.closePath();c.fill();
}
function water(c,{art,era},rand){
  const winter=era===2,night=era===3||era===6;
  const shore=winter?'#f9fbff':night?'#56aeb9':'#fcdd92',foam=winter?'#f1ffff':'#adfae1';
  for(const {points} of art.pools){
    const path=pathOf(points),bank=pathOf(points.slice(0,-2));
    stroke(c,bank,15,'#16384352');stroke(c,bank,8,shore);stroke(c,bank,4,'#926b43');
    path.closePath();c.save();c.clip(path);
    const start=Math.min(...points.map(p=>p[1]));
    const lake=c.createLinearGradient(0,start,35,620);
    const colors=night?['#34bbbb','#10788c','#084768']:winter?['#b1e2ec','#61b8ca','#42739c']:['#49d5b5','#11959c','#155880'];
    colors.forEach((t,i)=>lake.addColorStop(i*.5,t));
    c.fillStyle=lake;c.fillRect(0,start,1000,600-start);
    for(const [w,color] of [[42,'#80e8b92e'],[17,'#a4f2d34f'],[5,foam],[2,'#2f7e7f']])
      stroke(c,bank,w,color);
    for(let i=0;i<3.8*(600-start);i++){
      const x=rand()*1000,y=start+(600-start)*rand(),d=rand()*9;
      const color=i%5?'#c6ffed61':'#153c6a38';
      flecks(c,x,y,color,d);
      if(i%4===0)flecks(c,x+4,y+3,'#ecfffd90',d*.56);
    }
    c.restore();
  }
  for(const {width:w,points} of art.streams){
    const path=pathOf(points,true);
    for(const [delta,tint] of [[12,'#223e4042'],[7,shore],[4,'#976c45'],[2,'#425651'],[0,foam],[-2,'#51bfae'],[-6,winter?'#78bfd2':'#1e8d9b'],[-11,'#186a88']])
      stroke(c,path,Math.max(w+delta,2),tint);
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i],[a,b]=points[i-1],l=Math.hypot(x-a,y-b)||1;
      for(let j=0;j<l/6;j++){
        const t=rand(),d=(rand()-.5)*w*.62;
        const u=mix(x,a,t)+(y-b)/l*d,v=mix(y,b,t)-(x-a)/l*d;
        flecks(c,u,v,'#cefff584',rand()*3.7+.5);
      }
      const side=i%2===0?-1:1,xx=x+side*(y-b)/l*w*.63,yy=y-side*(x-a)/l*w*.63;
      if(i%3===0)rock(c,xx,yy,.56,i%3,era);
      else reeds(c,xx,yy,.83,i%3,era);
    }
  }
}

export function paintValley(c,scene){
  const {art,era}=scene;
  let s=art.seed+1145;
  const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  relief(c,scene,rand);
  const cold=era===2;
  for(let i=0;i<980;i++){
    const x=rand()*1000,y=rand()*600;
    for(let n=0;n<4;n++){
      const a=x+rand()*17,b=y+rand()*6;
      flecks(c,a,b,n===0?'#143b4533':cold?'#ffffff80':'#ffeb9a42',rand()*2.5+.7);
    }
    if(i%4)continue;
    c.fillStyle=cold?'#4487a778':'#18473688';c.beginPath();
    for(let j=0;j<6;j++){
      const a=x+rand()*10,b=y+rand()*3;
      c.moveTo(a,b);c.lineTo(a-2+rand()*5,b-rand()*4-1);c.lineTo(a+1.5,b);
    }
    c.fill();
    for(let n=0;n<4;n++)flecks(c,x+rand()*10,y+rand()*3-1,cold?'#fbfeff':i%12?'#e3e87597':'#ffe89c',1.1);
  }
  water(c,scene,rand);
}

// Stroke the whole graph at once. A repeating wash makes continuous junctions
// without a separate texture, alpha halo or artificial seam on each branch.
export function paintRoadbed(c,scene){
  const {roads,roadWidth:w,era,art}=scene;
  const graph=new Path2D();
  for(const r of roads)graph.addPath(pathOf(r.points));
  const future=era===6,modern=era===5,night=era===3;
  const stone=era>=2;
  const colors=future?['#112d43','#4a8390','#36556b','#87adba','#83adba']:
    modern?['#454c4d','#f9e3b2','#849895','#b9bdb0','#cfcec0']:
    night?['#3c3246','#d0954e','#92674e','#c79667','#e3b47d']:
    era===2?['#5c6480','#f4faff','#9a9a93','#cbbca2','#e2d6bc']:
    era===4?['#654348','#e8a560','#bb7c4c','#e4ad74','#f4cb92']:
    ['#5e5c32','#d99c54','#b67b40','#e6b470','#f4cb88'];
  c.save();c.translate(2,4);
  stroke(c,graph,w+10,'#1627311b');stroke(c,graph,w+4,'#16273139');
  stroke(c,graph,w+1,'#35263288');c.restore();
  for(const [inset,tint] of [[-2,colors[0]],[0,colors[1]],[2,colors[2]],[5,colors[3]],[10,colors[4]]])
    stroke(c,graph,w-inset,tint);
  const tile=c.canvas.ownerDocument.createElement('canvas');
  tile.width=256;tile.height=144;
  const brush=tile.getContext('2d');brush.scale(2,2);
  let n=art.seed;
  const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  if(stone){
    for(let j=-1;j<10;j++)for(let i=-1;i<9;i++){
      const x=i*16+(j%2)*8,y=j*8;
      brush.fillStyle=rand()>.55?'#fffbca20':'#4d2b3410';
      brush.fillRect(x,y,15.5,7.4);
      brush.fillStyle='#4b364523';brush.fillRect(x,y,16,.53);brush.fillRect(x,y,.58,8);
      brush.fillStyle='#fff4d440';brush.fillRect(x+.6,y+.53,15,.53);
    }
  }
  for(let i=0;i<310;i++){
    const x=rand()*128,y=rand()*72;
    flecks(brush,x,y,i%2?'#77432914':'#ffffec2f',rand()*3.7);
    if(i%20===0)flecks(brush,x+.7,y+.34,'#87412841',rand()*1.2);
  }
  const texture=c.createPattern(tile,'repeat');
  texture.setTransform(new DOMMatrix().scale(.5));
  stroke(c,graph,w-5,texture);
}
