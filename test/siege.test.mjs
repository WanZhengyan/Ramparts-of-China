import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPES, addWard, attachInfirmary, build, createGame, getOptions, sell,
  startCampaign, tick, upgrade,
} from '../src/engine.mjs';

const allTypes=Object.keys(TYPES);

function battlefield(era) {
  return createGame('jinzhou',era,{allowedTypes:allTypes,startingGold:4000,seed:79});
}

function place(game,slotId,type='archer') {
  assert.ok(build(game,slotId,type),`can build ${type} at ${slotId}`);
  return game.towers.find(tower=>tower.slotId===slotId);
}

// Spawn an authored specialist through the real stage and movement code. Keep
// it on a real piece of road so combat can be measured without reinforcement.
function specialist(game,nearSlot=3) {
  if (game.phase==='build') assert.ok(startCampaign(game));
  const index=game.stage.arrivals.findIndex((a,i)=>i>=game.spawned && a.siege);
  assert.ok(index>=0,'the wave plan contains another specialist');
  game.pushIndex=game.stage.arrivals[index].pushIndex;
  game.spawned=index;
  game.spawnTimer=.025;
  tick(game,.025);
  game.spawnTimer=10000;
  const enemy=game.enemies.at(-1);
  assert.ok(enemy.siege);
  const slot=game.map.slots[nearSlot];
  const distance=slot.rallyDistance, routeId=slot.rallyRouteId;
  Object.assign(enemy,game.map.positionAt(distance,routeId),{routeId,distance,lane:0,speed:0,hp:10000,maxHp:10000});
  return enemy;
}

function until(game,predicate,seconds=10) {
  for (let steps=0;steps<Math.ceil(seconds*20) && !predicate();steps++) tick(game,.05);
  assert.ok(predicate(),`condition was reached within ${seconds} s`);
}

function near(actual,expected) {
  assert.ok(Math.abs(actual-expected)<1e-6,`${actual} should equal ${expected}`);
}

test('only late-era offensive and marking towers acquire durability, including every Future blueprint',()=>{
  for (const era of [0,1,2,3,4,5,6]) {
    const g=battlefield(era);
    for (const type of g.allowedTypes) {
      if (type==='infirmary') continue;
      const tower=place(g,0,type);
      const vulnerable=era>=4 && !['barracks','stable','drum','mint'].includes(type);
      assert.equal(tower.maxHp,vulnerable?100:0,`era ${era}, ${type}`);
      assert.equal(tower.hp,tower.maxHp);
      assert.equal(getOptions(g,0).wardCost,vulnerable?40:null);
      if (!vulnerable) assert.equal(addWard(g,0),false);
      if (type==='barracks' && g.allowedTypes.includes('infirmary')) {
        assert.ok(attachInfirmary(g,0));
        assert.equal(tower.maxHp,0);
        assert.equal(addWard(g,0),false);
      }
      assert.ok(sell(g,0));
    }
  }
});

test('ward installation and leveling preserve health fraction, persist through upgrades and cannot create gold',()=>{
  const g=battlefield(5),opening=g.gold;
  const t=place(g,3),initialCost=t.spent;
  const wardCost=getOptions(g,3).wardCost;
  g.gold=wardCost-1;
  assert.equal(addWard(g,3),false);
  assert.equal(t.ward,false);
  assert.equal(g.gold,wardCost-1);
  g.gold=opening-initialCost;
  assert.equal(addWard(g,9999),false);
  assert.ok(addWard(g,3));
  assert.equal(getOptions(g,3).wardCost,null);
  assert.equal(g.gold,opening-initialCost-wardCost);
  assert.equal(t.spent,initialCost+wardCost);
  assert.equal(t.wardCooldown,0);
  assert.equal(addWard(g,3),false);
  assert.equal(g.gold,opening-t.spent);

  t.hp=25;
  t.wardCooldown=6;
  t.offline=true;
  for (const max of [120,140]) {
    const cost=getOptions(g,3).upgradeCost;
    const before=g.gold;
    assert.ok(upgrade(g,3));
    assert.equal(g.gold,before-cost);
    near(t.maxHp,max);
    near(t.hp,.25*max);
    assert.equal(t.offline,true);
    assert.equal(t.ward,true);
    assert.equal(t.wardCooldown,6);
  }
  const paid=t.spent,refund=getOptions(g,3).sellValue;
  assert.equal(refund,Math.floor(paid*.7));
  assert.equal(upgrade(g,3),false);
  assert.ok(sell(g,3));
  assert.equal(g.gold,opening-paid+refund);
  assert.equal(sell(g,3),false);
  const reborn=place(g,3);
  assert.equal(reborn.ward,false);
  assert.equal(reborn.hp,100);
  assert.equal(reborn.offline,false);

  for (const phase of ['won','lost']) {
    const funds=g.gold;
    g.phase=phase;
    assert.equal(addWard(g,3),false);
    assert.equal(g.gold,funds);
  }
});

test('a fire kite visibly aims, lands one hit, then walks without attacking again',()=>{
  const g=battlefield(4),t=place(g,3),enemy=specialist(g);
  until(g,()=>enemy.aimTime>0);
  assert.deepEqual([enemy.aimSlot,enemy.aimX,enemy.aimY],[t.slotId,t.x,t.y]);
  const d=enemy.distance;
  enemy.speed=10;
  tick(g,enemy.aimDuration-.1);
  near(enemy.distance,d);
  assert.equal(t.hp,100);
  until(g,()=>g.siegeStats.hits===1);
  assert.equal(t.hp,44);
  assert.equal(enemy.strikes,1);
  const fx=g.siegeFx.find(e=>e.kind==='hit');
  assert.deepEqual([fx.fromX,fx.fromY,fx.toX,fx.toY,fx.amount],[enemy.x,enemy.y,t.x,t.y,56]);
  tick(g,4);
  assert.ok(enemy.distance>d);
  assert.equal(enemy.aimTime,0);
  assert.equal(g.siegeStats.hits,1);
  assert.equal(g.siegeFx.length,0);
});

test('Modern pulses may retarget one tower; the ward blocks the first and halves a second, restarting recharge',()=>{
  const g=battlefield(5),t=place(g,3),enemy=specialist(g);
  assert.ok(addWard(g,3));
  until(g,()=>g.siegeStats.blocked===1);
  near(t.hp,100);
  near(t.wardCooldown,12);
  assert.equal(g.siegeStats.damage,0);
  assert.equal(g.siegeFx.at(-1).kind,'block');
  until(g,()=>g.siegeStats.hits===1);
  assert.equal(enemy.strikes,2);
  near(t.hp,81);
  near(g.siegeStats.damage,19);
  near(t.wardCooldown,12);
  tick(g,11.95);
  near(t.wardCooldown,.05);
  tick(g,.05);
  near(t.wardCooldown,0);
  const other=specialist(g);
  until(g,()=>g.siegeStats.blocked===2);
  assert.equal(other.strikes,1);
  near(t.hp,100);
});

test('Future rifts reject the previous plot, off-road-range buildings, and adjacent immune supports',()=>{
  const g=battlefield(6);
  place(g,3,'drum');
  const enemy=specialist(g);
  tick(g,2);
  assert.ok(!enemy.aimTime);
  const distant=g.map.slots.find(s=>Math.hypot(s.x-enemy.x,s.y-enemy.y)>200 && s.id!==3);
  assert.ok(distant);
  place(g,distant.id,'archer');
  tick(g,2);
  assert.ok(!enemy.aimTime);
  const t=place(g,4,'beacon');
  until(g,()=>enemy.strikes===1);
  near(t.hp,48);
  tick(g,5);
  assert.equal(enemy.strikes,1);
  assert.equal(enemy.aimTime,0);
  const second=place(g,5);
  until(g,()=>enemy.aimTime>0);
  assert.equal(enemy.aimSlot,second.slotId);
  until(g,()=>enemy.strikes===2);
  near(second.hp,48);
  assert.equal(g.siegeStats.hits,2);
});

test('a live guard intercepts a winding specialist without spending a charge',()=>{
  const g=battlefield(4),t=place(g,4),enemy=specialist(g,3);
  until(g,()=>enemy.aimTime>0);
  const barracks=place(g,3,'barracks');
  tick(g,.05);
  assert.ok(g.soldiers.some(s=>s.enemyId===enemy.id));
  assert.equal(enemy.aimSlot,null);
  assert.equal(enemy.aimTime,0);
  assert.ok(enemy.aimCooldown>0);
  tick(g,2);
  assert.equal(t.hp,100);
  assert.equal(enemy.strikes??0,0);
  assert.ok(sell(g,barracks.slotId));
  until(g,()=>enemy.strikes===1);
  near(t.hp,44);
});

test('an EMP cancels aim in the impact step and a lethal shot prevents a last-moment strike',()=>{
  const g=battlefield(6),t=place(g,4),enemy=specialist(g);
  until(g,()=>enemy.aimTime>0);
  tick(g,enemy.aimDuration-.1);
  const pulse=place(g,3,'pulse');
  tick(g,.05);
  assert.ok(enemy.stunTime>0);
  assert.equal(enemy.aimSlot,null);
  assert.equal(enemy.aimTime,0);
  assert.ok(sell(g,pulse.slotId));
  until(g,()=>enemy.aimTime>0);
  tick(g,enemy.aimTime-.05);
  enemy.hp=1;
  t.cooldown=0;
  tick(g,.05);
  assert.equal(g.enemies.includes(enemy),false);
  assert.equal(g.siegeStats.hits,0);
  assert.equal(g.siegeStats.outages,0);
  assert.equal(t.hp,100);
});

test('selling and rebuilding on a marked plot breaks the old windup and charges for both buildings',()=>{
  const g=battlefield(4),old=place(g,3),enemy=specialist(g);
  until(g,()=>enemy.aimTime>0);
  tick(g,enemy.aimTime-.1);
  const funds=g.gold,refund=getOptions(g,3).sellValue;
  assert.ok(sell(g,3));
  assert.equal(enemy.aimSlot,null);
  assert.equal(enemy.aimTime,0);
  const fresh=place(g,3);
  assert.notEqual(old,fresh);
  assert.equal(g.gold,funds+refund-fresh.spent);
  assert.ok(g.gold<funds);
  tick(g,.3);
  assert.equal(fresh.hp,100);
  assert.equal(g.siegeStats.hits,0);
  until(g,()=>enemy.aimTime>0);
  assert.ok(enemy.aimTime>1);
  until(g,()=>enemy.strikes===1);
  assert.equal(fresh.hp,44);
});

test('offline towers cannot fire until five idle seconds and 30% repair, then resume immediately',()=>{
  const g=battlefield(4),t=place(g,3),enemy=specialist(g);
  t.hp=40;
  t.lastHitAt=g.time;
  until(g,()=>t.offline);
  near(t.hp,0);
  assert.equal(g.siegeStats.outages,1);
  assert.equal(g.siegeFx.at(-1).kind,'offline');
  assert.equal(g.siegeFx.at(-1).amount,40);
  const hp=enemy.hp;
  t.cooldown=0;
  tick(g,5);
  near(t.hp,0);
  near(g.siegeStats.healed,0);
  tick(g,5.95);
  near(t.hp,29.75);
  assert.equal(t.offline,true);
  near(enemy.hp,hp);
  tick(g,.05);
  near(t.hp,30);
  assert.equal(t.offline,false);
  assert.ok(enemy.hp<hp);
  assert.equal(g.siegeStats.restored,1);
  const reboot=g.siegeFx.find(f=>f.kind==='reboot');
  assert.deepEqual([reboot.fromX,reboot.fromY],[reboot.toX,reboot.toY]);
  tick(g,30);
  near(t.hp,t.maxHp);
  near(g.siegeStats.healed,100);
});

test('intermission immediately repairs 15% max health per second, using the upgraded tower capacity',()=>{
  const g=battlefield(4),t=place(g,3),enemy=specialist(g);
  assert.ok(upgrade(g,3));
  until(g,()=>enemy.strikes===1);
  near(t.hp,64);
  enemy.hp=0;
  const push=g.stage.pushes[g.pushIndex];
  g.spawned=push.first+push.count;
  tick(g,.05);
  assert.equal(g.phase,'intermission');
  near(t.hp,64);
  tick(g,.5);
  near(t.hp,73);
  near(g.siegeStats.healed,9);
  tick(g,3);
  near(t.hp,120);
});
