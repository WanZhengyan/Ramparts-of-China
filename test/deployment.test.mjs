import test from 'node:test';
import assert from 'node:assert/strict';
import {CITIES,createGame,startCampaign,build,upgrade,sell,tick} from '../src/engine.mjs';
import {stageMap,enemyLane,lanePosition,defaultRally,rallyPoint,rallyPreview,projectRoad,
  guardPosts,canIntercept,setRally,cycleRallyRoute,nudgeRally} from '../src/deployment.mjs';
import {projectRoute} from '../src/roads.mjs';

test('42 distinct maps have clear, separated plots overlooking every playable road',()=>{
  const tracks=new Set(), intel=new Set();
  for (const city of CITIES) for (let era=0;era<7;era++) {
    const map=stageMap(city,era);
    tracks.add(JSON.stringify(map.path));
    assert.ok(map.tactic.en && map.tactic.zh);
    intel.add(map.tactic.zh);
    assert.equal(map.era,era);
    assert.deepEqual(map.positionAt(map.length),map.gate);
    assert.equal(map.routes[0].path, map.path);
    for (const section of map.roadSegments) {
      assert.ok(map.slots.some(s => projectRoute(section,s.x,s.y).separation < 130));
      if (section.exitId === undefined) continue;
      const route = map.routes.find(r => r.exitId === section.exitId);
      const approach = map.positionAt(route.length - Math.min(65,section.length*.35),route.id);
      assert.ok(map.slots.some(s => Math.hypot(s.x-approach.x,s.y-approach.y) <= 130),
        city.id+' has no build site covering exit '+section.exitId);
    }
    for (const s of map.slots) {
      const clear = projectRoad(map,s.x,s.y).separation - map.roadWidth/2;
      assert.ok(clear >= 24, city.id + ' plot intrudes on road shoulder');
      assert.ok(map.slots.every(other => other === s || Math.hypot(s.x-other.x,s.y-other.y) >= 67));
      assert.ok(map.exits.every(e => Math.hypot(s.x-e.x,s.y-e.y)>=74 &&
        (Math.abs(s.x-e.x)>=78 || s.y<e.y-92 || s.y>e.y+51)));
      assert.ok(s.x>35 && s.x<965 && s.y>55 && s.y<560);
      const p=defaultRally(map,s,'barracks');
      const span=Math.hypot(s.x-p.x,s.y-p.y);
      assert.ok(span>35 && span<=p.radius);
      assert.ok(guardPosts(map,s,'barracks').every(post=>Number.isFinite(post.x+post.y)));
    }
    const lanes=Array.from({length:90},(_,i)=>enemyLane(i,'runner',map));
    assert.ok(Math.min(...lanes)<-12 && Math.max(...lanes)>12);
    for(const r of map.routes) for (let d=5;d<r.length;d+=13) {
      const mid=map.positionAt(d,r.id), edge=lanePosition(map,d,14,r.id);
      const width=Math.hypot(mid.x-edge.x,mid.y-edge.y);
      assert.ok(width<=14.000001);
      if (d<r.length-40) assert.ok(width>10);
    }
  }
  assert.equal(tracks.size,42);
  assert.equal(intel.size,42);
});

function gameWith(type) {
  const g=createGame('jinzhou',2,{allowedTypes:[type],startingGold:500});
  assert.ok(build(g,0,type));
  return g;
}

for (const type of ['barracks','stable']) {
  test(type+' can be repositioned before and during real-time combat',()=>{
    const g=gameWith(type), p=rallyPoint(g,0);
    const dest=lanePosition(g.map,p.distance+65,9,p.routeId);
    assert.ok(setRally(g,0,dest.x,dest.y));
    assert.ok(g.soldiers.every(s=>!s.redeploying && s.distance===s.rallyDistance));
    assert.ok(startCampaign(g));
    tick(g,.5);
    const guard=g.soldiers[0], oldX=guard.x;
    guard.enemyId=g.enemies[0].id;
    assert.ok(setRally(g,0,p.x,p.y));
    assert.equal(guard.enemyId,null);
    assert.equal(guard.x,oldX);
    assert.equal(canIntercept(g.map,guard,guard,30),false);
    tick(g,.1);
    assert.notEqual(guard.x,oldX);
    assert.ok(guard.redeploying);
    tick(g,1);
    assert.ok(!guard.redeploying);
    assert.equal(guard.x,guard.rallyX);
    assert.equal(guard.lane,guard.rallyLane);
    const pos=rallyPoint(g,0);
    assert.ok(upgrade(g,0));
    assert.deepEqual(rallyPoint(g,0),pos);
    guard.hp=0;
    guard.respawn=.15;
    assert.ok(setRally(g,0,dest.x,dest.y));
    tick(g,.2);
    assert.equal(guard.hp,guard.maxHp);
    assert.equal(guard.x,guard.rallyX);
    assert.ok(sell(g,0));
    assert.equal(g.soldiers.length,0);
    assert.equal(rallyPoint(g,0),null);
    assert.ok(!setRally(g,0,p.x,p.y));
  });
}

test('invalid orders do not move a group or change funds',()=>{
  const g=gameWith('barracks'), before=rallyPoint(g,0), plot=g.map.slots[0];
  const gold=g.gold;
  assert.equal(rallyPreview(g,0,plot.x,plot.y).reason,'road');
  assert.equal(rallyPreview(g,0,g.map.gate.x,g.map.gate.y).reason,'range');
  assert.equal(rallyPreview(g,8,20,20).reason,'camp');
  for (const args of [[0,plot.x,plot.y],[0,999,599],[0,Infinity,NaN],[3,before.x,before.y]])
    assert.equal(setRally(g,...args),false);
  assert.deepEqual(rallyPoint(g,0),before);
  assert.equal(g.gold,gold);
  g.phase='lost';
  assert.equal(setRally(g,0,before.x,before.y),false);
});

test('guards on a shoulder can miss the far lane, mounted defenders reach it',()=>{
  const g=gameWith('barracks'), s={distance:250,lane:-13};
  const near={distance:244,lane:-9},far={distance:244,lane:12};
  assert.equal(canIntercept(g.map,s,near,12),true);
  assert.equal(canIntercept(g.map,s,far,12),false);
  assert.equal(canIntercept(g.map,s,far,30),true);
  assert.equal(canIntercept(g.map,s,{...near,distance:350},30),false);
});

test('each network has unique physical segments and fork/merge topology, with no unmarked crossings',()=>{
  const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  for(const city of CITIES)for(let era=0;era<7;era++){
    const map=stageMap(city,era);
    assert.equal(map.roadSegments.length,new Set(map.roadSegments.map(s=>s.id)).size);
    assert.equal(map.entrances.length,new Set(map.routes.map(r=>r.path[0].y)).size);
    const forks=map.junctions.filter(j=>j.kind==='fork').length;
    const forksNeeded=map.routes.length>map.entrances.length;
    assert.equal(forks>0,forksNeeded);
    if(era===6)assert.ok(map.entrances.length===2);
    assert.ok(map.exits.length>=1 && map.exits.length<=3);
    if(era===6 && ['beijing','hangzhou'].includes(city.id))assert.equal(map.exits.length,3);
    for(const [i,exit] of map.exits.entries()){
      assert.equal(exit.id,i);
      assert.ok(exit.x<=935 && exit.y>=100 && exit.y<=548);
      if(i)assert.ok(exit.y-map.exits[i-1].y>=150);
      const finals=map.roadSegments.filter(s=>s.exitId===exit.id);
      if(map.exits.length===1) {
        assert.ok(map.routes.every(r=>r.sections.at(-1).id===finals[0]?.id),'all traffic shares the same last stretch');
        assert.ok(map.junctions.some(j=>j.kind==='merge'),'approaches join before the sole fort');
      }
      assert.equal(finals.length,1);
      assert.ok(finals[0].length>50);
    }
    for(const entry of map.entrances){
      const visits=new Set(map.routes.filter(r=>r.entryId===entry.id).map(r=>r.exitId));
      assert.equal(visits.size,map.exits.length);
    }
    for(const r of map.routes){
      const {x,y}=map.exits[r.exitId], entry=map.entrances[r.entryId];
      assert.deepEqual(map.positionAt(0,r.id),{x:entry.x,y:entry.y});
      assert.deepEqual(map.positionAt(r.length,r.id),{x,y});
      assert.equal(r.sections.at(-1).to,'exit-'+r.exitId);
      assert.equal(r.sections.length,new Set(r.sections.map(p=>p.id)).size);
      for(let i=1;i<r.sections.length;i++)assert.equal(r.sections[i-1].to,r.sections[i].from);
    }
    for(const [i,a] of map.roadSegments.entries())for(const b of map.roadSegments.slice(i+1)){
      for(let j=1;j<a.path.length;j++)for(let k=1;k<b.path.length;k++){
        const p=a.path[j-1],q=a.path[j],u=b.path[k-1],v=b.path[k];
        const crosses=turn(p,q,u)*turn(p,q,v)<-1e-6 && turn(u,v,p)*turn(u,v,q)<-1e-6;
        assert.equal(crosses,false,city.id+' era '+era+': '+a.id+' crosses '+b.id);
      }
    }
  }
});

test('cross-route blockers intercept on common pavement and never block across separate arms',()=>{
  const map=stageMap(CITIES[5],6);
  const point=(route,id,fraction,lane=0)=>{
    const s=route.sections.find(s=>s.id===id);
    const distance=s.start+(s.end-s.start)*fraction;
    return {routeId:route.id,distance,lane,...lanePosition(map,distance,lane,route.id)};
  };
  const a=map.routes[0];
  const b=map.routes.find(r=>r.entryId!==a.entryId && r.exitId===a.exitId && r.sections.some(s=>s.id==='outer-arm'));
  const guard=point(a,'finish',.45);
  const same=point(b,'finish',.45,4);
  assert.ok(Math.abs(guard.distance-same.distance)>90);
  assert.ok(canIntercept(map,guard,same,14));
  assert.ok(!canIntercept(map,{...guard,lane:-18},point(b,'finish',.45,18),14));
  assert.ok(!canIntercept(map,point(a,'main-arm',.5),point(b,'outer-arm',.5),50));
  const fork=a.sections.find(s=>s.id==='main-arm');
  const other=b.sections.find(s=>s.id==='outer-arm');
  assert.ok(canIntercept(map,{routeId:a.id,distance:fork.start+2,lane:0},
    {routeId:b.id,distance:other.start+3,lane:0},14));
});

test('pointer and keyboard deploy the entire guard group on a side route before, during and between waves',()=>{
  const g=createGame('beijing',6,{allowedTypes:['barracks'],startingGold:2000});
  assert.ok(build(g,0,'barracks'));
  const original=rallyPoint(g,0);
  const side=cycleRallyRoute(g,0,original);
  assert.ok(side.valid && side.routeId!==original.routeId);
  const moved=nudgeRally(g,0,side,6,-4);
  assert.ok(moved.valid && moved.routeId===side.routeId);
  assert.ok(setRally(g,0,moved.x,moved.y,moved.routeId));
  assert.ok(g.soldiers.length>=3);
  assert.ok(g.soldiers.every(s=>s.routeId===moved.routeId && s.rallyRouteId===moved.routeId));
  const ids=g.soldiers.map(s=>s.id);
  assert.ok(upgrade(g,0));
  assert.ok(ids.every(id=>g.soldiers.some(s=>s.id===id)));
  assert.ok(g.soldiers.every(s=>s.rallyRouteId===moved.routeId));
  g.phase='intermission';
  assert.ok(setRally(g,0,original.x,original.y,original.routeId));
  assert.ok(g.soldiers.every(s=>s.redeploying));
  tick(g,4);
  assert.ok(g.soldiers.every(s=>s.routeId===original.routeId&&!s.redeploying));
});

test('marching attackers use the assigned road, lane and distance to their numbered exit',()=>{
  const g=createGame('beijing',6,{allowedTypes:['archer'],difficulty:'hard'});
  assert.equal(new Set(g.stage.arrivals.map(a=>a.routeId)).size,g.map.routes.length);
  assert.ok(g.stage.pushes.every(p=>p.routeCounts.reduce((a,b)=>a+b,0)===p.count));
  assert.ok(startCampaign(g));
  const shortest=g.map.routes.reduce((a,b)=>a.length<b.length?a:b);
  for(let i=0;i<150 && !g.enemies.some(e=>e.routeId===shortest.id);i++)tick(g,.2);
  assert.ok(g.enemies.some(e=>e.routeId===shortest.id));
  for(const e of g.enemies){
    const p=lanePosition(g.map,e.distance,e.lane,e.routeId);
    assert.ok(Math.hypot(p.x-e.x,p.y-e.y)<.001);
  }
  const alternate=g.enemies.find(e=>e.routeId===shortest.id);
  const length=g.map.routes[alternate.routeId].length;
  assert.ok(length<g.map.length-80);
  const life=g.lives;
  alternate.distance=length-.01;
  tick(g,.05);
  assert.ok(g.lives<life && !g.enemies.includes(alternate));
  const hit=g.map.routes[alternate.routeId].exitId;
  assert.equal(g.exitDamage[hit],life-g.lives);
  assert.ok(g.exitDamage.every((damage,id)=>id===hit || damage===0));
});

test('a live foot guard stops an attacker from another entrance on a common approach to the same fort',()=>{
  const g=createGame('beijing',6,{allowedTypes:['barracks'],startingGold:900});
  const finish=g.map.roadSegments.find(s=>s.id==='finish');
  const main=g.map.routes[0];
  const other=g.map.routes.find(r=>r.entryId!==main.entryId && r.exitId===main.exitId && r.sections.some(s=>s.id==='outer-arm'));
  const part=main.sections.find(s=>s.id===finish.id);
  const relative=finish.length*.45;
  const point=lanePosition(g.map,part.start+relative,0,main.id);
  const nearest=g.map.slots.reduce((best,slot)=>Math.hypot(slot.x-point.x,slot.y-point.y)
    <Math.hypot(best.x-point.x,best.y-point.y)?slot:best);
  assert.ok(build(g,nearest.id,'barracks'));
  assert.ok(setRally(g,nearest.id,point.x,point.y,main.id));
  assert.ok(startCampaign(g));
  tick(g,.25);
  const enemy=g.enemies[0], branch=other.sections.find(s=>s.id===finish.id);
  Object.assign(enemy,{hp:10000,distance:branch.start+relative,lane:0,routeId:other.id});
  Object.assign(enemy,lanePosition(g.map,enemy.distance,enemy.lane,enemy.routeId));
  const before=enemy.distance;
  tick(g,.15);
  assert.ok(g.soldiers.some(s=>s.routeId===main.id && s.enemyId===enemy.id));
  assert.equal(enemy.distance,before);
  assert.ok(enemy.hp<10000);
});

test('gate forks carry enemies to different forts simultaneously without cross-road blocking at either exit',()=>{
  const game=createGame('jinzhou',0,{allowedTypes:['barracks'],startingGold:1000,seed:37});
  assert.equal(game.map.entrances.length,1);
  const primary=game.map.routes[0];
  const other=game.map.routes.find(r=>r.exitId!==primary.exitId);
  const post=lanePosition(game.map,primary.length-55,0,primary.id);
  const nearest=game.map.slots.reduce((best,s)=>Math.hypot(s.x-post.x,s.y-post.y)
    <Math.hypot(best.x-post.x,best.y-post.y)?s:best);
  assert.ok(build(game,nearest.id,'barracks'));
  assert.ok(setRally(game,nearest.id,post.x,post.y,primary.id));
  assert.ok(startCampaign(game));
  for(let i=0;i<85 && !game.enemies.some(e=>e.exitId===other.exitId);i++)tick(game,.2);
  for(let i=0;i<85 && !game.enemies.some(e=>e.exitId===primary.exitId);i++)tick(game,.2);
  const a=game.enemies.find(e=>e.exitId===primary.exitId), b=game.enemies.find(e=>e.exitId===other.exitId);
  assert.ok(a && b && a.id!==b.id);
  for(const [enemy,route] of [[a,primary],[b,other]]){
    Object.assign(enemy,{distance:route.length-55,lane:0,hp:10000});
    Object.assign(enemy,lanePosition(game.map,enemy.distance,0,route.id));
  }
  tick(game,.1);
  assert.ok(game.soldiers.some(s=>s.enemyId===a.id));
  assert.equal(a.distance,primary.length-55);
  assert.ok(b.distance>other.length-55);
  assert.ok(!game.soldiers.some(s=>s.enemyId===b.id));
});

test('small lateral variation shifts individual travelers and stays within the road shoulders',()=>{
  for(const city of CITIES){
    const map=stageMap(city,5);
    let changes=0;
    for(let i=0;i<80;i++)for(const kind of ['raider','runner','brute','captain']){
      const center=enemyLane(i,kind,map);
      const left=enemyLane(i,kind,map,-1),right=enemyLane(i,kind,map,1);
      assert.ok(left<=center && center<=right);
      assert.ok(Math.abs(right-left)<=map.laneLimit*.36+1e-8);
      assert.ok(left>=-map.laneLimit && right<=map.laneLimit);
      if(right!==left)changes++;
    }
    assert.equal(changes,320);
  }
});
