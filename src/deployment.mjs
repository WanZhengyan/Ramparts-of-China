// Arc distance is local to a route. A lateral offset is measured from the
// centerline in board units. The same physical section may belong to many routes.
import { makeRoads, projectRoad, projectRoute, sampleLane, networkGap, sectionAt } from './roads.mjs';
export { projectRoad } from './roads.mjs';

const variants=new WeakMap();
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const radii={barracks:155,stable:195};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function placePlots(map,city,transform){
  const seeds=city.slots.map(transform);
  for(const section of map.roadSegments.filter(s=>s.id==='entry-b'||s.id==='outer-arm')){
    const mid=sampleLane(section,section.length*.49);
    seeds.push({x:mid.x,y:mid.y+(mid.y<300?64:-64)});
  }
  const slots=[];
  function check(p){
    if(p.x<46||p.x>889||p.y<60||p.y>550||slots.some(s=>gap(p,s)<67))return null;
    // Keep the roof, gate base and numbered standard clear of tap targets.
    if(map.exits.some(e=>gap(p,e)<74 || (Math.abs(p.x-e.x)<78 && p.y>=e.y-92 && p.y<=e.y+51)))return null;
    const n=projectRoad(map,p.x,p.y);
    if(n.separation<map.roadWidth/2+24||n.separation>125)return null;
    return {id:slots.length,...p,rallyDistance:n.distance,rallyRouteId:n.routeId};
  }
  function place(seed,step=6){
    let plot=check(seed);
    // Prefer existing site positions, then the closest clear piece of land.
    for(let r=step;!plot && r<=186;r+=step){
      const steps=Math.max(12,Math.ceil(2*Math.PI*r/(step*1.5)));
      for(let i=0;i<steps && !plot;i++){
        const a=i*2*Math.PI/steps;
        plot=check({x:seed.x+r*Math.cos(a),y:seed.y+r*Math.sin(a)});
      }
    }
    if(!plot) throw new Error('No clear building site on '+map.id+' era '+map.era);
    slots.push(plot);
  }
  for(const seed of seeds)place(seed);
  // A final position beside each independent approach lets the player cover
  // a threatened fort without having to abandon every other gate.
  for(const section of map.roadSegments.filter(s=>s.exitId!==undefined)){
    const point=sampleLane(section,section.length-Math.min(65,section.length*.35));
    if(slots.some(s=>gap(s,point)<=126))continue;
    place(point,3);
  }
  return slots;
}

export function stageMap(city,era=0){
  const lastEra=(city.baseCity??city).briefings.length-1;
  era=Number.isInteger(era)?clamp(era,0,lastEra):0;
  if(city.routes && city.era===era)return city;
  city=city.baseCity??city;
  if(!variants.has(city))variants.set(city,new Map());
  const maps=variants.get(city);
  if(maps.has(era))return maps.get(era);
  const seed=[...city.id].reduce((n,c)=>n+c.charCodeAt(0),0);
  const transform=({x,y})=>{
    if(!era)return {x,y};
    const u=x/935,bend=era*.93+seed*.17,v=era%2?600-y:y;
    const offset=(era>=4?51:37)*Math.sin(2*Math.PI*u+bend)+16*Math.cos(3*Math.PI*u-era);
    const edge=clamp(Math.min(v-22,578-v)/105,0,1);
    return {x:x+Math.sin(u*Math.PI)*(23*Math.sin(v*.014+bend)+13*Math.cos(7*u+bend)),
      y:clamp(300+(v-300)*(.94+.045*Math.cos(era*2))+offset*edge,42,558)};
  };
  const network=makeRoads(city,era,transform),primary=network.routes[0];
  const roadWidth=network.layout==='single'?52:58;
  const map={...city,...primary,...network,id:city.id,baseCity:city,seed,era,roadWidth,
    laneLimit:roadWidth/2-9,gate:primary.path.at(-1),tactic:city.briefings[era]};
  map.positionAt=(distance,routeId=0)=>lanePosition(map,distance,0,routeId);
  map.slots=placePlots(map,city,transform);
  maps.set(era,map);
  return map;
}

export function enemyLane(spawnIndex,kind,map,noise=0){
  const phase=(map.seed??0)*.037+(map.era??0)*.191;
  const heavy=kind==='captain'||kind==='brute';
  const width=(map.laneLimit??17)*(heavy ? .83 : 1);
  const lane=width*(2*((spawnIndex*.61803398875+phase)%1)-1);
  return clamp(lane+clamp(noise,-1,1)*width*.18,-width,width);
}

export function lanePosition(map,distance,lane=0,routeId=0){
  if(!map.arc)return lanePosition(stageMap(map),distance,lane,routeId);
  return sampleLane(map.routes?.[routeId]??map,distance,lane);
}

export function defaultRally(map,slot,type){
  if(!slot||!Object.hasOwn(radii,type))return null;
  const routeId=slot.rallyRouteId??0;
  const length=map.routes?.[routeId].length??map.length;
  const distance=clamp(slot.rallyDistance,16,length-20);
  return {slotId:slot.id,radius:radii[type],routeId,distance,lane:0,...lanePosition(map,distance,0,routeId)};
}

export function guardPosts(map,slot,type,point=defaultRally(map,slot,type),count=type==='stable'?2:3){
  if(!point)return [];
  const routeId=point.routeId??0,length=map.routes[routeId].length;
  return Array.from({length:count},(_,i)=>{
    const rank=i-(count-1)/2;
    const distance=clamp(point.distance+rank*6,0,length);
    const lane=clamp((point.lane??0)+rank*Math.min(9,26/Math.max(1,count-1)),-map.laneLimit,map.laneLimit);
    return {routeId,distance,lane,...lanePosition(map,distance,lane,routeId)};
  });
}

export function canIntercept(map,s,e,reach){
  if(s.redeploying)return false;
  // Most troops are far from a given guard. Reject them before looking up
  // junctions; mounted guards always measure reach from their assigned post.
  if(Number.isFinite(s.rallyX)&&Number.isFinite(e.x)){
    const span=reach*2+12;
    if(Math.abs(s.rallyX-e.x)>span || Math.abs(s.rallyY-e.y)>span)return false;
  }
  if(networkGap(map,s,e)>reach)return false;
  const a=map.routes?.[s.routeId??0],b=map.routes?.[e.routeId??0];
  if(!a||!b||a===b||sectionAt(a,s.distance).id===sectionAt(b,e.distance).id){
    return Math.abs((s.lane??0)-(e.lane??0))<=reach+4;
  }
  // At a junction, lane normals on the two different approaches can disagree.
  // Test the physical positions after verifying the roads actually connect.
  const guard=Number.isFinite(s.rallyX)?{x:s.rallyX,y:s.rallyY}:lanePosition(map,s.distance,s.lane,s.routeId);
  const foe=Number.isFinite(e.x)?e:lanePosition(map,e.distance,e.lane,e.routeId);
  return gap(guard,foe)<=Math.hypot(reach,reach+4);
}

function camp(g,slotId){
  return g.towers.find(t=>t.slotId===slotId && Object.hasOwn(radii,t.type));
}

export function rallyPoint(g,slotId){
  const t=camp(g,slotId);
  return t?t.rally??defaultRally(g.map,g.map.slots[slotId],t.type):null;
}

export function rallyPreview(g,slotId,x,y,preferredRouteId){
  const current=rallyPoint(g,slotId);
  if(!current||!Number.isFinite(x)||!Number.isFinite(y))return {slotId,x,y,radius:0,valid:false,reason:'camp'};
  const map=g.map,slot=map.slots[slotId],radius=current.radius;
  const near=projectRoad(map,x,y,preferredRouteId??current.routeId);
  const routeId=near.routeId,distance=clamp(near.distance,16,map.routes[routeId].length-20);
  const lane=clamp(near.lane,-map.laneLimit,map.laneLimit);
  const p=lanePosition(map,distance,lane,routeId);
  const outside=gap(slot,{x,y})>radius||gap(slot,p)>radius;
  const offRoad=near.separation>map.roadWidth/2||gap(p,{x,y})>24||x<0||x>1000||y<0||y>600;
  const reason=outside?'range':offRoad?'road':null;
  return {slotId,radius,...p,routeId,distance,lane,valid:!reason,reason};
}

export function nudgeRally(g,slotId,current,dx,dy){
  const p=current?.valid!==false&&current?current:rallyPoint(g,slotId);
  if(!p)return null;
  const preview=rallyPreview(g,slotId,p.x+dx,p.y+dy,p.routeId);
  return preview.valid?preview:rallyPreview(g,slotId,p.x,p.y,p.routeId);
}

export function cycleRallyRoute(g,slotId,current,direction=1){
  const p=current?.valid!==false&&current?current:rallyPoint(g,slotId);
  if(!p)return null;
  const map=g.map,slot=map.slots[slotId],choices=[];
  for(const section of map.roadSegments){
    const near=projectRoute(section,slot.x,slot.y);
    const d=clamp(near.distance,Math.min(26,section.length/3),section.length-Math.min(26,section.length/3));
    const center=sampleLane(section,d);
    if(gap(slot,center)>p.radius)continue;
    const route=map.routes.find(r=>r.sections.some(s=>s.id===section.id));
    const candidate=rallyPreview(g,slotId,center.x,center.y,route.id);
    if(candidate.valid && !choices.some(c=>gap(c,candidate)<18))choices.push(candidate);
  }
  if(choices.length<2)return rallyPreview(g,slotId,p.x,p.y,p.routeId);
  const nearest=choices.reduce((best,c,i)=>gap(c,p)<gap(choices[best],p)?i:best,0);
  const step=direction<0?-1:1;
  for(let i=1;i<=choices.length;i++){
    const option=choices[(nearest+step*i+choices.length)%choices.length];
    if(option.routeId!==p.routeId && gap(p,option)>=18)return option;
  }
  return rallyPreview(g,slotId,p.x,p.y,p.routeId);
}

export function setRally(g,slotId,x,y,preferredRouteId){
  if(!g.stageUnlocked||!['build','wave','intermission'].includes(g.phase))return false;
  const point=rallyPreview(g,slotId,x,y,preferredRouteId);
  if(!point.valid)return false;
  const tower=camp(g,slotId);
  tower.rally=point;
  const guards=g.soldiers.filter(s=>s.slotId===slotId);
  const posts=guardPosts(g.map,g.map.slots[slotId],tower.type,point,guards.length);
  guards.forEach((s,i)=>{
    const post=posts[i];
    Object.assign(s,{rallyX:post.x,rallyY:post.y,rallyDistance:post.distance,rallyLane:post.lane,
      rallyRouteId:post.routeId,enemyId:null,redeploying:true});
    if(g.phase==='build'||s.hp<=0)advanceGuard(g.map,s,Infinity);
  });
  return true;
}

export function advanceGuard(map,s,dt){
  if(!s.redeploying)return;
  const dx=s.rallyX-s.x,dy=s.rallyY-s.y;
  const fraction=Math.min(1,dt*(s.kind==='mounted'?142:92)/(Math.hypot(dx,dy)||1));
  if(fraction>=1){
    Object.assign(s,{x:s.rallyX,y:s.rallyY,distance:s.rallyDistance,lane:s.rallyLane,routeId:s.rallyRouteId??0,redeploying:false});
    return;
  }
  s.x+=fraction*dx;s.y+=fraction*dy;
}
