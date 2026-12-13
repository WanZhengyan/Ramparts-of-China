// Relief is baked into the map once on resize. Heights never touch combat coordinates.
import {reeds,rock,pine,poplar,bamboo,willow,maple,cypress,loess,crag} from './groves.mjs';

const trees={pine,poplar,bamboo,willow,maple,cypress};
const fieldWidth=1000,fieldHeight=600,margin=370,apron=70;
const left=-margin,right=fieldWidth+margin,bottom=fieldHeight+apron;
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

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

// Keep the same lattice coordinates, light direction and random stream inside
// the combat field. A separate seed supplies the hills beyond its four corners.
function octave(layer,grid,spacing,amount,ridges=false){
  const {w,h,px,pad,rand,extra}=grid;
  const coreW=Math.ceil(fieldWidth/spacing)+2,coreH=Math.ceil(1.5*fieldHeight/spacing)+2;
  const side=Math.ceil(pad*px/spacing);
  const nx=coreW+side*2,ny=Math.max(coreH,Math.ceil(1.5*h*px/spacing)+2);
  const lattice=new Float32Array(nx*ny);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const inside=y<coreH && x>=side && x<side+coreW;
    lattice[y*nx+x]=(inside?rand():extra())*2-1;
  }
  const X=new Float32Array(w),col=new Uint16Array(w);
  for(let x=0;x<w;x++){
    const u=(x-pad)*px/spacing+side,f=Math.floor(u),t=u-f;
    col[x]=f;X[x]=t*t*(3-2*t);
  }
  const rows=ridges?Math.ceil(150/px):h;
  for(let y=0;y<rows;y++){
    const v=y*1.5*px/spacing,row=v|0,f=v-row,t=f*f*(3-2*f);
    for(let x=0;x<w;x++){
      const i=col[x]+row*nx;
      const q=mix(mix(lattice[i],lattice[i+1],X[x]),mix(lattice[i+nx],lattice[i+nx+1],X[x]),t);
      layer[y*w+x]+=amount*(ridges ? .65-Math.abs(q) : q);
    }
  }
}
function relief(c,{map,art,era,perspective},rand,extra){
  const tile=c.canvas?.ownerDocument?.createElement('canvas');
  if(!tile){c.fillStyle=art.ground[1];c.fillRect(left,0,right-left,bottom);return;}
  const resolution=(c.getTransform().a<=.6?420:880),px=fieldWidth/resolution;
  const pad=perspective?Math.ceil(margin/px):0;
  const w=tile.width=resolution+2*pad,h=tile.height=Math.ceil((perspective?bottom:fieldHeight)/px);
  const grid={w,h,px,pad,rand,extra};
  const tc=tile.getContext('2d'),image=tc.createImageData(w,h),pixels=image.data;
  const land=fields[map.id].map(rgb),weights=[0,.56,.94,.83,.64,.47,.95];
  const ramp=swatches(seasons[era]?seasons[era].map((hex,k)=>rgb(hex).map((v,j)=>mix(land[k][j],v,weights[era]))):land);
  const stone=swatches((era===2?['#3c6689','#7fa6bc','#fffeef']:map.id==='xian'?
    ['#724136','#bf814b','#ffe497']:['#1e424d','#548077','#d5ca8e']).map(rgb));
  const rows=Math.ceil(150/px);
  const level=new Float32Array(w*h),ridge=new Float32Array(w*rows),depth=new Float32Array(w);
  for(const [size,amount] of [[196,.34],[100,.22],[44,.13]])octave(level,grid,size,amount);
  const slopes=perspective?level.slice():null;
  for(const [size,amount] of [[20,.072],[8,.04],[3,.029]])octave(level,grid,size,amount);
  for(const [size,amount] of [[132,.95],[66,.53],[30,.22],[14,.095],[5,.036]])
    octave(ridge,grid,size,amount,true);
  for(let x=0;x<w;x++){
    const u=(x-pad)*px;
    for(const [left,top,width,height] of art.peaks){
      const t=(u-left)/width;
      if(t>0&&t<1)depth[x]=Math.max(depth[x],(top+height)*Math.pow(4*t*(1-t),.32));
    }
  }
  for(let y=0;y<rows;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    ridge[i]=clamp((depth[x]-y*px+level[i]*43)/48)*Math.max(0,ridge[i]);
  }
  const dx=Math.round(13/px),dy=Math.round(7/px);
  for(let y=0;y<h;y++){
    const v=y*px/fieldHeight;
    for(let x=0;x<w;x++){
      const i=y*w+x,prev=i-(x?1:0),up=i-(y?w:0);
      const u=(x-pad)/resolution;
      const edge=Math.min(.64,(u-.5)**2*1.25+(v-.47)**2);
      const elevation=level[i],light=(elevation-level[prev]+.64*(elevation-level[up]))*(resolution/550);
      const base=ramp[clamp(.62+elevation*.82-edge*.56+light*.46)*255|0];
      const z=y<rows?ridge[i]:0;
      const slope=z?(z-ridge[prev]+.59*(z-ridge[up]))*resolution/55:0;
      const peak=stone[clamp(.34+z*.38+slope*(perspective ? .24 : .55))*255|0];
      const strength=clamp(z*4)*(perspective ? .35 : 1);
      // Compare the broad hillside on both sides of the current pixel. Gentle
      // shadows in the lee preserve detail without shading the road itself.
      let reliefLight=0;
      if(slopes){
        const lit=slopes[Math.max(0,y-dy)*w+Math.max(0,x-dx)];
        const lee=slopes[Math.min(h-1,y+dy)*w+Math.min(w-1,x+dx)];
        reliefLight=Math.max(-22,Math.min(14,(lee-lit)*40));
      }
      const grain=((x>=pad&&x<pad+resolution&&v<1?rand():extra())-.5)*9;
      const shade=grain+Math.min(13,light*82)-edge*19+reliefLight;
      for(let j=0;j<3;j++)pixels[4*i+j]=mix(base[j],peak[j],strength)+shade;
      pixels[4*i+3]=255;
    }
  }
  tc.putImageData(image,0,0);c.drawImage(tile,-pad*px,0,w*px,h*px);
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
// Only the exposed shoreline belongs to the bank. The last one or two points
// used to close the map rectangle, which would leave a seam in a tilted view.
function coastline(points){
  const bank=new Path2D();
  const [x,y]=points[0],[u,v]=points.at(-1);
  bank.moveTo(left-24,y+30);
  bank.bezierCurveTo(-264,y-53,-120,y+43,x,y);
  for(const p of points.slice(1))bank.lineTo(...p);
  if(v>fieldHeight)bank.bezierCurveTo(u+58,v+16,u+71,v+61,u+106,bottom+20);
  else bank.bezierCurveTo(u+122,v+16,1270,v-83,right+30,v-48);
  return bank;
}
function channel(points){
  const path=pathOf(points,true);
  const [x,y]=points[0],[u,v]=points.at(-1);
  if(x<0){
    path.moveTo(x,y);
    path.bezierCurveTo(-110,y+21,-220,y-72,left-25,y-9);
    path.moveTo(u,v);
  }
  if(u<0)path.bezierCurveTo(u-107,v-44,-235,v+26,left-25,v-26);
  else if(u>fieldWidth)path.bezierCurveTo(u+114,v+4,1250,v-71,right+21,v-10);
  else if(v>fieldHeight)path.bezierCurveTo(u-61,v+33,u-114,v+26,u-116,bottom+21);
  return path;
}
function approaches({map,roads}){
  const path=new Path2D();
  for(const enter of map.entrances??[map.path[0]]){
    const {x,y}=enter;
    const road=roads.find(r=>Math.hypot(r.points[0][0]-x,r.points[0][1]-y)<2);
    if(!road||x>2)continue;
    const [a,b]=road.points[2];
    const turn=y<160?1:y>440?-1:Math.sign(Math.sin(y));
    path.moveTo(x,y);
    path.bezierCurveTo(x-62,y-62*(b-y)/(a-x||1),-123,y+66*turn,-198,y+42*turn);
    path.bezierCurveTo(-268,y+20*turn,-308,y-43*turn,left-45,y+5*turn);
  }
  return path;
}
function water(c,{art,era,perspective},rand,extra){
  const winter=era===2,night=era===3||era===6;
  const shore=winter?'#f9fbff':night?'#56aeb9':'#fcdd92',foam=winter?'#f1ffff':'#adfae1';
  const wet=[];
  for(const {points} of art.pools){
    const through=points.at(-2)[0]>=fieldWidth;
    const bank=coastline(points.slice(0,through?-2:-1)),path=new Path2D(bank);
    // Wide lakes close along the far edge; Jinzhou turns south at the delta.
    if(through){
      path.lineTo(right+30,bottom+24);
    }
    path.lineTo(left-24,bottom+24);
    path.closePath();wet.push({path});
    stroke(c,bank,17,'#16384352');stroke(c,bank,12,'#594628');stroke(c,bank,10,shore);
    stroke(c,bank,7,winter?'#96aeaf':'#ae7446');
    c.save();c.setLineDash([12,4,6,13,2,2,9,5]);stroke(c,bank,6,'#6546327d');c.restore();
    stroke(c,bank,3,'#3c594e');
    c.save();c.clip(path);
    const start=Math.min(...points.map(p=>p[1]));
    const lake=c.createLinearGradient(0,start,35,620);
    const colors=night?['#34bbbb','#10788c','#084768']:winter?['#b1e2ec','#61b8ca','#42739c']:['#49d5b5','#11959c','#155880'];
    colors.forEach((t,i)=>lake.addColorStop(i*.5,t));
    c.fillStyle=lake;c.fillRect(left,0,right-left,bottom);
    for(const [w,color] of [[52,'#80e8b926'],[27,'#a4f2d337'],[13,'#32848547'],[4,foam],[2,'#2f7e7f']])
      stroke(c,bank,w,color);
    const shimmer=(x,y,d,i)=>{
      const color=i%5?'#c6ffed61':'#153c6a38';
      flecks(c,x,y,color,d);
      if(i%4===0)flecks(c,x+4,y+3,'#ecfffd90',d*.56);
    };
    for(let i=0;i<3.8*(600-start);i++)shimmer(rand()*1000,start+(600-start)*rand(),rand()*9,i);
    if(perspective)for(let i=0;i<4*(bottom-start+70);i++){
      const x=left+extra()*(right-left),y=start-70+extra()*(bottom-start+70);
      if(x<0||x>fieldWidth||y>fieldHeight)shimmer(x,y,extra()*10,i);
    }
    c.restore();
  }
  for(const {width:w,points} of art.streams){
    const path=channel(points);
    wet.push({path,width:w+20});
    for(const [delta,tint] of [[12,'#223e4042'],[7,shore],[4,'#976c45'],[2,'#425651'],[0,foam],[-2,'#51bfae'],[-6,winter?'#78bfd2':'#1e8d9b'],[-11,'#186a88']])
      stroke(c,path,Math.max(w+delta,2),tint);
    c.save();c.translate(0,-1.2);stroke(c,path,Math.max(w-5,2),'#05285433');c.restore();
    c.save();c.setLineDash([7,17,12,52,18,11,1,31]);stroke(c,path,.8,'#e4fffb8a');c.restore();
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
  return wet;
}

// The foreground extends beneath the viewer. Keep a gap around roads and
// open water by checking the exact paths, in unprojected terrain coordinates.
function fringe(c,scene,wet,extra){
  const {art,era}=scene,tree=trees[art.tree];
  const avoid=[...wet,{path:approaches(scene),width:scene.roadWidth+44}];
  const plants=[];
  c.save();c.resetTransform();
  for(let i=0;i<38;i++){
    const front=i>=30;
    const center=front?extra()*1000:i%2?1007+extra()*273:-7-extra()*273;
    const row=front?634+extra()*62:26+extra()*630;
    for(let j=0;j<9;j++){
      const x=center+extra()*112-56,y=row+extra()*48-24;
      const size=(.8+extra()*.82)*(.8+Math.max(0,y-300)*.00196);
      if(x>-15 && x<1015 && y<610+size*14)continue;
      if(avoid.some(({path,width})=>{
        if(!width)return c.isPointInPath(path,x,y);
        c.lineWidth=width;
        return c.isPointInStroke(path,x,y);
      }))continue;
      const paint=j===0&&i%3===0?(art.tree==='poplar'?loess:crag):j===2?rock:tree;
      plants.push({paint,x,y,size,tone:j%3});
    }
  }
  c.restore();
  plants.sort((a,b)=>a.y-b.y);
  for(const {paint,x,y,size,tone} of plants){
    c.save();
    if(scene.lens){
      const {skew,stretch}=scene.lens.upright(x,y);
      c.transform(1,0,skew,stretch,-skew*y,y*(1-stretch));
    }
    paint(c,x,y,paint===tree?size:size*.67,tone,era);
    c.restore();
  }
}

function grasses(c,rand,cold,x0,y0,width,height){
  const count=Math.round(980*width*height/(fieldWidth*fieldHeight));
  for(let i=0;i<count;i++){
    const x=x0+rand()*width,y=y0+rand()*height;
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
}

export function paintValley(c,scene){
  const {art,era,perspective}=scene;
  const rand=seeded(art.seed+1145);
  relief(c,scene,rand,seeded(art.seed*93+181));
  const cold=era===2,extra=seeded(art.seed*7+133);
  grasses(c,rand,cold,0,0,fieldWidth,fieldHeight);
  if(perspective){
    grasses(c,extra,cold,left,0,margin,bottom);
    grasses(c,extra,cold,fieldWidth,0,margin,bottom);
    grasses(c,extra,cold,0,fieldHeight,fieldWidth,apron);
  }
  const wet=water(c,scene,rand,extra);
  if(perspective)fringe(c,scene,wet,extra);
}

// Stroke the whole graph at once. A repeating wash makes continuous junctions
// without a separate texture, alpha halo or artificial seam on each branch.
export function paintRoadbed(c,scene){
  const {roads,roadWidth:w,era,art}=scene;
  const graph=scene.perspective?approaches(scene):new Path2D();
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
  const rand=seeded(art.seed);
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
