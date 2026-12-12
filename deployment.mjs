// Arc distance measures progress toward the gate. A signed lane is measured
// along the local road normal in board units. Rendering and combat share it.
const variants = new WeakMap();
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const radii = { barracks: 155, stable: 195 };
const gap = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

function project(map, x, y) {
  let best = Infinity, distance = 0, lane = 0;
  for (let i=1; i<map.path.length; i++) {
    const a=map.path[i-1], b=map.path[i], dx=b.x-a.x, dy=b.y-a.y;
    const len=map.arc[i]-map.arc[i-1];
    const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(len*len),0,1);
    const delta=(x-a.x-t*dx)**2+(y-a.y-t*dy)**2;
    if (delta<best) {
      best=delta;
      distance=map.arc[i-1]+t*len;
      lane=((y-a.y)*dx-(x-a.x)*dy)/len;
    }
  }
  return { distance, lane, separation:Math.sqrt(best) };
}

export function stageMap(city, era=0) {
  if (city.arc && city.era===era) return city;
  if (!variants.has(city)) variants.set(city, new Map());
  const maps=variants.get(city);
  if (maps.has(era)) return maps.get(era);
  const seed=[...city.id].reduce((n,c)=>n+c.charCodeAt(0),0);
  // Roads, plots and gates change together. Alternate the approach, then
  // displace bends smoothly while preserving the entrance and exit edges.
  const transform=({x,y})=>{
    if (!era) return {x,y};
    const u=x/935, bend=era*.93 + seed*.17;
    const v=era%2 ? 600-y : y;
    const offset=(era>=4 ? 51 : 37)*Math.sin(2*Math.PI*u+bend)
      + 16*Math.cos(3*Math.PI*u-era);
    return {
      x:x+Math.sin(u*Math.PI)*(23*Math.sin(v*.014+bend)+13*Math.cos(7*u+bend)),
      y:300+(v-300)*(.94+.045*Math.cos(era*2))+offset
    };
  };
  const path=city.path.map(transform);
  const arc=[0];
  for (let i=1;i<path.length;i++) arc.push(arc[i-1]+gap(path[i],path[i-1]));
  const length=arc.at(-1);
  const normals=path.map((_,i)=>{
    const a=path[Math.max(0,i-1)], b=path[Math.min(path.length-1,i+1)];
    const span=gap(a,b);
    return {x:(a.y-b.y)/span, y:(b.x-a.x)/span};
  });
  const map={...city, seed, era, path, arc, length, normals, gate:path.at(-1), tactic:city.briefings[era]};
  map.positionAt=d=>lanePosition(map,d,0);
  map.slots=city.slots.map(s=>{
    const p=transform(s);
    return {id:s.id,...p,rallyDistance:project(map,p.x,p.y).distance};
  });
  maps.set(era,map);
  return map;
}

export function enemyLane(spawnIndex, kind, map) {
  // A low-discrepancy sequence spreads adjacent arrivals between shoulders.
  const phase=(map.seed??0)*.037+(map.era??0)*.191;
  const width=kind==='captain' || kind==='brute' ? 11 : 14;
  return width*(2*((spawnIndex*.61803398875+phase)%1)-1);
}

export function lanePosition(map,distance,lane=0) {
  if (!map.arc) return lanePosition(stageMap(map),distance,lane);
  const d=clamp(distance,0,map.length);
  let i=0,j=map.path.length-1;
  while (j-i>1) {
    const mid=(i+j)>>1;
    if (map.arc[mid]<=d) i=mid;
    else j=mid;
  }
  const t=(d-map.arc[i])/(map.arc[j]-map.arc[i]);
  const a=map.path[i], b=map.path[j], n=map.normals[i], m=map.normals[j];
  const side=lane*Math.min(1,(map.length-d)/38);
  return {x:a.x+t*(b.x-a.x)+side*(n.x+t*(m.x-n.x)),
    y:a.y+t*(b.y-a.y)+side*(n.y+t*(m.y-n.y))};
}

export function defaultRally(map,slot,type) {
  if (!slot || !Object.hasOwn(radii,type)) return null;
  const distance=clamp(slot.rallyDistance,16,map.length-20);
  return {slotId:slot.id,radius:radii[type],distance,lane:0,...lanePosition(map,distance)};
}

export function guardPosts(map,slot,type,point=defaultRally(map,slot,type)) {
  if (!point) return [];
  const post=(ahead,side)=>{
    const distance=clamp(point.distance+ahead,0,map.length);
    const lane=clamp((point.lane??0)+side,-15,15);
    return {distance,lane,...lanePosition(map,distance,lane)};
  };
  return type==='barracks' ? [post(-8,-6),post(8,6)] : [post(0,0)];
}

export function canIntercept(map,s,e,reach) {
  if (s.redeploying || Math.abs(s.distance-e.distance)>reach) return false;
  const lateral=Math.abs((s.lane??0)-(e.lane??0));
  return lateral<=reach+4;
}

function camp(g,slotId) {
  return g.towers.find(t=>t.slotId===slotId && Object.hasOwn(radii,t.type));
}

export function rallyPoint(g,slotId) {
  const t=camp(g,slotId);
  return t ? t.rally ?? defaultRally(g.map,g.map.slots[slotId],t.type) : null;
}

export function rallyPreview(g,slotId,x,y) {
  const current=rallyPoint(g,slotId);
  if (!current || !Number.isFinite(x) || !Number.isFinite(y))
    return {slotId,x,y,radius:0,valid:false,reason:'camp'};
  const slot=g.map.slots[slotId], radius=current.radius;
  const near=project(g.map,x,y);
  const distance=clamp(near.distance,16,g.map.length-20);
  const lane=clamp(near.lane,-13,13);
  const p=lanePosition(g.map,distance,lane);
  const outside=gap(slot,{x,y})>radius || gap(slot,p)>radius;
  const offRoad=near.separation>26 || gap(p,{x,y})>24 || x<0 || x>1000 || y<0 || y>600;
  const reason=outside ? 'range' : offRoad ? 'road' : null;
  return {slotId,radius,...p,distance,lane,valid:!reason,reason};
}

export function setRally(g,slotId,x,y) {
  if (!g.stageUnlocked || !['build','wave'].includes(g.phase)) return false;
  const point=rallyPreview(g,slotId,x,y);
  if (!point.valid) return false;
  const tower=camp(g,slotId);
  tower.rally=point;
  const posts=guardPosts(g.map,g.map.slots[slotId],tower.type,point);
  const guards=g.soldiers.filter(s=>s.slotId===slotId);
  guards.forEach((s,i)=>{
    const p=posts[i];
    Object.assign(s,{rallyX:p.x,rallyY:p.y,rallyDistance:p.distance,rallyLane:p.lane,
      enemyId:null,redeploying:true});
    if (g.phase==='build' || s.hp<=0) advanceGuard(g.map,s,Infinity);
  });
  return true;
}

export function advanceGuard(map,s,dt) {
  if (!s.redeploying) return;
  const dx=s.rallyX-s.x, dy=s.rallyY-s.y;
  const fraction=Math.min(1,dt*(s.kind==='mounted'?142:92)/(Math.hypot(dx,dy)||1));
  if (fraction>=1) {
    Object.assign(s,{x:s.rallyX,y:s.rallyY,distance:s.rallyDistance,lane:s.rallyLane,redeploying:false});
    return;
  }
  s.x+=fraction*dx;
  s.y+=fraction*dy;
  s.distance+=fraction*(s.rallyDistance-s.distance);
  s.lane+=fraction*(s.rallyLane-s.lane);
}
