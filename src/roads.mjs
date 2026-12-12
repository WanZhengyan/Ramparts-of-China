import { sampleRoad } from './cities.mjs';

// Anchors are the named bends of each authored city road (ten curve samples
// per bend). The side roads occupy different parts of each city's landscape.
const approaches = {
  jinzhou: { merge:5, fork:8, rejoin:16, entrance:[[0,80],[129,82],[258,71],[341,91]], side:[[476,517],[573,536],[688,517],[746,449],[768,359]], layouts:['single','entry','split','both'] },
  xian:    { merge:5, fork:8, rejoin:15, entrance:[[0,510],[125,506],[207,526],[276,500]], side:[[460,85],[551,66],[654,93],[722,133],[762,179]], layouts:['entry','split','both','entry'] },
  chengdu: { merge:4, fork:8, rejoin:20, entrance:[[0,141],[91,141],[161,163],[187,204]], side:[[485,509],[609,531],[727,494],[792,404],[798,291]], layouts:['split','both','split','entry'] },
  hangzhou:{ merge:4, fork:9, rejoin:18, entrance:[[0,83],[110,82],[223,60],[306,81]], side:[[266,453],[293,516],[449,547],[613,522],[749,462],[824,400]], layouts:['both','split','entry','both'] },
  nanjing: { merge:6, fork:11,rejoin:18, entrance:[[0,491],[86,492],[166,521],[237,502]], side:[[534,110],[626,87],[721,111],[738,174]], layouts:['entry','both','split','both'] },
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

// The regular route curves back toward the main gate. A side approach
// peels away earlier and stays on its own bank all the way to a second fort.
// Some cities add a third approach from the opposite arm of the inner loop.
const finalApproaches = {
  jinzhou: {
    mainY:273, sideY:496, extraY:122, sideTurn:3, loneTurn:10, extraTurn:13, singleEras:[3,6], thirdEras:[5],
    sideRun:[[747,535],[819,506]], loneRun:[[702,480],[785,504],[844,497]], extraRun:[[743,119],[813,102]],
  },
  xian: {
    mainY:356, sideY:122, extraY:505, sideTurn:3, loneTurn:9, extraTurn:12, singleEras:[1], thirdEras:[4,6],
    sideRun:[[724,70],[787,93],[837,116]], loneRun:[[615,95],[705,69],[811,103]], extraRun:[[699,457],[770,491],[837,483]],
  },
  chengdu: {
    mainY:221, sideY:495, extraY:121, sideTurn:3, loneTurn:8, extraTurn:13, singleEras:[0,5], thirdEras:[4,6],
    sideRun:[[777,509],[833,480]], loneRun:[[530,501],[649,528],[745,510],[820,482]], extraRun:[[617,92],[718,84],[813,112]],
  },
  hangzhou: {
    mainY:321, sideY:505, extraY:125, sideTurn:4, loneTurn:12, extraTurn:15, singleEras:[2], thirdEras:[3,5,6],
    sideRun:[[708,534],[765,499],[826,503]], loneRun:[[634,519],[716,525],[802,487]], extraRun:[[755,158],[824,120]],
  },
  nanjing: {
    mainY:294, sideY:124, extraY:500, sideTurn:3, loneTurn:11, extraTurn:15, singleEras:[4], thirdEras:[3,6],
    sideRun:[[767,75],[815,93]], loneRun:[[552,107],[647,79],[740,95],[816,111]], extraRun:[[730,491],[790,514],[847,484]],
  },
  beijing: {
    mainY:275, sideY:501, extraY:126, sideTurn:3, loneTurn:10, extraTurn:15, singleEras:[1], thirdEras:[4,5,6],
    sideRun:[[759,529],[805,504],[847,486]], loneRun:[[583,473],[679,515],[770,522],[837,493]], extraRun:[[742,101],[805,83],[849,110]],
  },
};

export function makeRoads(city,era,transform) {
  const plan=approaches[city.id], final=finalApproaches[city.id];
  const layout=era>=4 ? 'both' : plan.layouts[era];
  const hasEntry=layout==='entry'||layout==='both', hasSplit=layout==='split'||layout==='both';
  const single=final.singleEras.includes(era);
  const third=hasSplit&&final.thirdEras.includes(era);
  const base=city.path;
  const middle=plan.merge*10, fork=plan.fork*10, rejoin=plan.rejoin*10;
  const citySeed=city.id.charCodeAt(0)+city.id.length*7;
  const worldExit=(name,baseY,variant)=>{
    const mirroredY=era%2 ? 620-baseY : baseY;
    const x=915+12*Math.sin(era*.92+citySeed+variant);
    const y=mirroredY+8*Math.sin(era*1.35+citySeed*.22+variant);
    return {name,x:Math.round(x),y:Math.round(y)};
  };
  const targets=[worldExit('main',third?309+(final.mainY%13):final.mainY,0)];
  if(!single)targets.push(worldExit('side',final.sideY,2));
  if(third)targets.push(worldExit('extra',final.extraY,4));
  targets.sort((a,b)=>a.y-b.y);
  const exits=targets.map(({x,y},id)=>({id,x,y}));
  const targetByName=new Map(targets.map((target,id)=>[target.name,exits[id]]));
  const segments=[], junctions=[];
  const pair=p=>[p.x,p.y];
  const add=(id,from,to,path,exitId)=>{
    const segment={id,from,to,...makeTrack(path)};
    if(exitId!==undefined)segment.exitId=exitId;
    segments.push(segment);
  };
  const original=(id,from,to,i,j)=>add(id,from,to,base.slice(i,j+1).map(transform));
  const junction=(p,kind)=>junctions.push({...transform(p),kind});
  const terminal=(name,id,from,rawStart,rawBends)=>{
    const gate=targetByName.get(name), start=transform(rawStart);
    const bends=rawBends.map(([x,y])=>transform({x,y}));
    const last=bends.at(-1)??start;
    // Approach the gatehouse head-on. Keeping the last few strides level
    // also leaves its two-dimensional entrance easy to identify on screen.
    const lead={x:Math.max(last.x+(gate.x-last.x)*.42,gate.x-27),y:gate.y};
    const path=sampleRoad([start,...bends,lead,gate].map(pair));
    add(id,from,'exit-'+gate.id,path,gate.id);
  };
  let entryIndex=0, entryNode='entry';
  if(hasEntry){
    original('entry-a','entry','confluence',0,middle);
    const alley=sampleRoad([...plan.entrance,pair(base[middle])]);
    add('entry-b','side-entry','confluence',alley.map(transform));
    junction(base[middle],'merge');
    entryIndex=middle;
    entryNode='confluence';
  }
  if(hasSplit){
    original('trunk',entryNode,'fork',entryIndex,fork);
    junction(base[fork],'fork');
    if(third){
      const spur=final.extraTurn*10;
      original('main-arm','fork','third-turn',fork,spur);
      original('main-return','third-turn','rejoin',spur,rejoin);
      terminal('extra','ridge-gate','third-turn',base[spur],final.extraRun);
      junction(base[spur],'fork');
    }else{
      original('main-arm','fork','rejoin',fork,rejoin);
    }
    const outer=sampleRoad([pair(base[fork]),...plan.side,pair(base[rejoin])]);
    if(single){
      // Both arms of the loop return to the same defended approach.
      add('outer-arm','fork','rejoin',outer.map(transform));
    }else{
      const spur=final.sideTurn*10;
      add('outer-arm','fork','side-turn',outer.slice(0,spur+1).map(transform));
      add('outer-return','side-turn','rejoin',outer.slice(spur).map(transform));
      terminal('side','bank-gate','side-turn',outer[spur],final.sideRun);
      junction(outer[spur],'fork');
    }
    junction(base[rejoin],'merge');
  }else if(single){
    original('trunk',entryNode,'rejoin',entryIndex,rejoin);
  }else{
    const spur=final.loneTurn*10;
    original('trunk',entryNode,'side-turn',entryIndex,spur);
    original('main-arm','side-turn','rejoin',spur,rejoin);
    terminal('side','bank-gate','side-turn',base[spur],final.loneRun);
    junction(base[spur],'fork');
  }
  terminal('main','finish','rejoin',base[rejoin],[]);
  const nodes=hasEntry?['entry','side-entry']:['entry'];
  const roots=nodes.map(node=>({node,...segments.find(s=>s.from===node).path[0]})).sort((a,b)=>a.y-b.y);
  const entrances=roots.map(({x,y},id)=>({id,x,y}));
  const routes=[];
  function walk(entryId,node,legs) {
    const outgoing=segments.filter(s=>s.from===node);
    for(const segment of outgoing){
      const next=[...legs,segment];
      if(segment.exitId===undefined){walk(entryId,segment.to,next);continue;}
      const path=next.flatMap((s,i)=>i?s.path.slice(1):s.path);
      let distance=0;
      const sections=next.map(s=>{
        const start=distance;
        distance+=s.length;
        return {id:s.id,from:s.from,to:s.to,start,end:distance};
      });
      routes.push({...makeTrack(path),id:routes.length,entryId,exitId:segment.exitId,sections});
    }
  }
  // Keep route zero on the original entrance and primary arm, even when
  // screen-space north-to-south order reverses in a later era.
  for(const node of nodes)walk(roots.findIndex(root=>root.node===node),node,[]);
  return {routes,roadSegments:segments,junctions,entrances,exits,layout};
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
