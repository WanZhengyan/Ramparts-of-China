import { sampleRoad } from './cities.mjs';

// Anchors are the named bends of each authored city road (ten curve samples
// per bend). The side roads occupy different parts of each city's landscape.
const approaches = {
  jinzhou: { merge:5, fork:8, rejoin:16, entrance:[[0,80],[129,82],[258,71],[341,91]], side:[[476,517],[573,536],[688,517],[746,449],[768,359]], layouts:['single','entry','split','both'] },
  xian:    { merge:5, fork:8, rejoin:15, entrance:[[0,510],[125,506],[207,526],[276,500]], side:[[460,85],[551,66],[654,93],[722,133],[762,179]], layouts:['entry','split','both','entry'] },
  chengdu: { merge:4, fork:8, rejoin:20, entrance:[[0,141],[91,141],[161,163],[187,204]], side:[[485,509],[609,531],[727,494],[792,404],[798,291]], layouts:['split','both','split','entry'] },
  hangzhou:{ merge:4, fork:9, rejoin:18, entrance:[[0,83],[110,82],[223,60],[306,81]], side:[[266,453],[293,516],[449,547],[613,522],[749,462],[824,400]], layouts:['both','split','entry','both'] },
  nanjing: { merge:6, fork:11,rejoin:20, entrance:[[0,491],[86,492],[166,521],[237,502]], side:[[534,110],[626,87],[721,111],[777,126]], layouts:['entry','both','split','both'] },
  beijing: { merge:5, fork:9, rejoin:20, entrance:[[0,82],[97,80],[181,72],[248,93]], side:[[449,497],[573,523],[701,513],[797,459],[839,398]], layouts:['both','entry','both','split'] },
};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

function makeTrack(path) {
  const arc=[0];
  for (let i=1;i<path.length;i++) arc.push(arc[i-1]+gap(path[i-1],path[i]));
  const normals=path.map((_,i)=>{
    const a=path[Math.max(0,i-1)], b=path[Math.min(path.length-1,i+1)];
    const span=gap(a,b) || 1;
    return {x:(a.y-b.y)/span,y:(b.x-a.x)/span};
  });
  return {path,arc,normals,length:arc.at(-1)};
}

export function makeRoads(city,era,transform) {
  const plan=approaches[city.id], layout=era>=4 ? 'both' : plan.layouts[era];
  const hasEntry=layout==='entry'||layout==='both', hasSplit=layout==='split'||layout==='both';
  const base=city.path, start=0, end=base.length-1;
  const middle=plan.merge*10, fork=plan.fork*10, rejoin=plan.rejoin*10;
  const sections=new Map();
  const add=(id,from,to,raw)=>{
    const segment={id,from,to,...makeTrack(raw.map(transform))};
    sections.set(id,segment);
    return segment;
  };
  const primary=(id,from,to,i,j)=>add(id,from,to,base.slice(i,j+1));
  const asPair=p=>[p.x,p.y];
  let entryIndex=start, entryNode='entry';
  if (hasEntry) {
    primary('entry-a','entry','confluence',start,middle);
    add('entry-b','side-entry','confluence',sampleRoad([...plan.entrance,asPair(base[middle])]));
    entryIndex=middle;
    entryNode='confluence';
  }
  if (hasSplit) {
    primary('trunk',entryNode,'fork',entryIndex,fork);
    primary('main-arm','fork','rejoin',fork,rejoin);
    add('outer-arm','fork','rejoin',sampleRoad([asPair(base[fork]),...plan.side,asPair(base[rejoin])]));
    primary('finish','rejoin','gate',rejoin,end);
  } else {
    primary('trunk',entryNode,'gate',entryIndex,end);
  }
  const routes=[];
  for (const entry of (hasEntry?['entry-a','entry-b']:[null])) {
    for (const arm of (hasSplit?['main-arm','outer-arm']:[null])) {
      const ids=[entry,'trunk',arm,arm?'finish':null].filter(Boolean);
      let distance=0;
      const spans=ids.map(id=>{
        const s=sections.get(id), start=distance;
        distance+=s.length;
        return {id,from:s.from,to:s.to,start,end:distance};
      });
      const path=ids.flatMap((id,i)=>i?sections.get(id).path.slice(1):sections.get(id).path);
      // Section offsets let defenders compare the same physical stretch of
      // road even when two columns have covered different distances to it.
      const track=makeTrack(path);
      routes.push({...track,id:routes.length,sections:spans});
    }
  }
  const junctions=[];
  if (hasEntry) junctions.push({...transform(base[middle]),kind:'merge'});
  if (hasSplit) junctions.push({...transform(base[fork]),kind:'fork'},{...transform(base[rejoin]),kind:'merge'});
  const entrances=[routes[0].path[0]];
  if (hasEntry) entrances.push(sections.get('entry-b').path[0]);
  return {routes,roadSegments:[...sections.values()],junctions,entrances,layout};
}

function projectTrack(track,x,y) {
  let best=Infinity, distance=0, lane=0;
  for (let i=1;i<track.path.length;i++) {
    const a=track.path[i-1],b=track.path[i],dx=b.x-a.x,dy=b.y-a.y;
    const len=track.arc[i]-track.arc[i-1];
    if(len<=0)continue;
    const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(len*len),0,1);
    const delta=(x-a.x-t*dx)**2+(y-a.y-t*dy)**2;
    if(delta<best) {
      best=delta;distance=track.arc[i-1]+t*len;lane=((y-a.y)*dx-(x-a.x)*dy)/len;
    }
  }
  return {distance,lane,separation:Math.sqrt(best)};
}

export function projectRoad(map,x,y,preferredRouteId=0) {
  const routes=map.routes??[map];
  let best;
  for(const route of routes){
    const result=projectTrack(route,x,y);
    if(!best || result.separation<best.separation-1e-6 ||
      (Math.abs(result.separation-best.separation)<=1e-6 && route.id===preferredRouteId)){
      best={...result,routeId:route.id??0};
    }
  }
  return best;
}

export function projectRoute(route,x,y) {
  return {...projectTrack(route,x,y),routeId:route.id??0};
}

export function sampleLane(track,distance,lane=0) {
  const d=clamp(distance,0,track.length),path=track.path;
  let i=0,j=path.length-1;
  while(j-i>1){const m=(i+j)>>1;if(track.arc[m]<=d)i=m;else j=m;}
  const t=(d-track.arc[i])/(track.arc[j]-track.arc[i]||1);
  const a=path[i],b=path[j],n=track.normals[i],m=track.normals[j];
  const side=lane*Math.min(1,(track.length-d)/38);
  return {x:a.x+t*(b.x-a.x)+side*(n.x+t*(m.x-n.x)),
    y:a.y+t*(b.y-a.y)+side*(n.y+t*(m.y-n.y))};
}

export function sectionAt(route,distance) {
  return route.sections.find(part => distance<part.end) ?? route.sections.at(-1);
}

// Radii are small relative to the authored segments. Separate arms only meet
// at their endpoints. Never block a nearby road across an intervening berm.
export function networkGap(map,g,e) {
  const guards=map.routes?.[g.routeId??0], enemies=map.routes?.[e.routeId??0];
  if(!guards||!enemies||guards===enemies) return Math.abs(g.distance-e.distance);
  const a=sectionAt(guards,g.distance), b=sectionAt(enemies,e.distance);
  const left=g.distance-a.start,right=e.distance-b.start;
  if(a.id===b.id) return Math.abs(left-right);
  const da=a.end-g.distance, db=b.end-e.distance;
  if(a.from===b.from) return left+right;
  if(a.to===b.to) return da+db;
  if(a.to===b.from) return da+right;
  if(a.from===b.to) return left+db;
  return Infinity;
}
