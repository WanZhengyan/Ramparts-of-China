import test from 'node:test';
import assert from 'node:assert/strict';
import {CITIES,createGame,startCampaign,build,upgrade,sell,tick} from '../engine.mjs';
import {stageMap,enemyLane,lanePosition,defaultRally,rallyPoint,rallyPreview,
  guardPosts,canIntercept,setRally} from '../deployment.mjs';

test('36 distinct approach roads keep all 360 plots in deployment range',()=>{
  const tracks=new Set(), intel=new Set();
  for (const city of CITIES) for (let era=0;era<6;era++) {
    const map=stageMap(city,era);
    tracks.add(JSON.stringify(map.path));
    assert.ok(map.tactic.en && map.tactic.zh);
    intel.add(map.tactic.zh);
    assert.equal(map.era,era);
    assert.deepEqual(map.positionAt(map.length),map.gate);
    for (const s of map.slots) {
      assert.ok(s.x>35 && s.x<965 && s.y>55 && s.y<560);
      const p=defaultRally(map,s,'barracks');
      const span=Math.hypot(s.x-p.x,s.y-p.y);
      assert.ok(span>35 && span<=p.radius);
      assert.ok(guardPosts(map,s,'barracks').every(post=>Number.isFinite(post.x+post.y)));
    }
    const lanes=Array.from({length:90},(_,i)=>enemyLane(i,'runner',map));
    assert.ok(Math.min(...lanes)<-12 && Math.max(...lanes)>12);
    for (let d=5;d<map.length;d+=13) {
      const mid=map.positionAt(d), edge=lanePosition(map,d,14);
      const width=Math.hypot(mid.x-edge.x,mid.y-edge.y);
      assert.ok(width<=14.000001);
      if (d<map.length-40) assert.ok(width>11);
    }
  }
  assert.equal(tracks.size,36);
  assert.equal(intel.size,36);
});

function gameWith(type) {
  const g=createGame('jinzhou',2,{allowedTypes:[type],startingGold:500});
  assert.ok(build(g,0,type));
  return g;
}

for (const type of ['barracks','stable']) {
  test(type+' can be repositioned before and during real-time combat',()=>{
    const g=gameWith(type), p=rallyPoint(g,0);
    const dest=lanePosition(g.map,p.distance+65,9);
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
