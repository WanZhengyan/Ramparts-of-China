import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ERAS,TYPES, build, createGame, attachInfirmary, upgradeInfirmary,sellInfirmary, eraText, getOptions, getStats, sell,
  startCampaign, statRows, tick, typeText, upgrade,
} from '../src/engine.mjs';

const types=Object.keys(TYPES);
function sandbox(era=2) {
  return createGame('jinzhou',era,{allowedTypes:types,startingGold:160,healthScale:1,damageScale:1,speedScale:1,spacingScale:1,rewardScale:1});
}

function near(actual, expected) {
  assert.ok(Math.abs(actual-expected) < 0.0001, `expected ${actual} to be close to ${expected}`);
}

// Start an ordinary campaign and isolate its first enemy to measure one effect at a time.
function isolatedTarget(game,distance,routeId=0,lane=0) {
  assert.ok(startCampaign(game));
  tick(game, .3);
  const enemy = game.enemies[0];
  assert.ok(enemy);
  game.spawnTimer = 1000;
  enemy.distance = distance;
  Object.assign(enemy,{routeId,lane},game.map.positionAt(distance,routeId));
  enemy.hp = enemy.maxHp = 10000;
  return enemy;
}

test('all release-appropriate defenses expose bilingual names, costs and upgrade effects', () => {
  assert.equal(types.length,ERAS.length===7?18:12);
  for (const type of types) {
    const game = sandbox(ERAS.length-1);
    if(type==='infirmary')assert.ok(build(game,1,'barracks'));
    assert.equal(getOptions(game,1).build[type],typeText(type,'en').cost);
    assert.ok(build(game,1,type));
    for (let era=0; era<ERAS.length; era++) {
      const en = eraText(era,'en').units[type], zh = eraText(era,'zh').units[type];
      assert.match(en,/[A-Za-z]/);
      assert.match(zh,/\p{Script=Han}/u);
    }
    const enRows = statRows(game,type,1,1,'en');
    const zhRows = statRows(game,type,1,1,'zh');
    assert.ok(enRows.length >= 2);
    assert.deepEqual(enRows.map(row=>row.key), zhRows.map(row=>row.key));
    for (const [i,row] of enRows.entries()) {
      assert.match(row.label,/[A-Za-z]/);
      assert.match(zhRows[i].label,/\p{Script=Han}/u);
      assert.equal(typeof row.value,'string');
      assert.match(row.value,/\d/);
      assert.match(zhRows[i].value,/\d/);
    }
    if(type!=='infirmary')assert.equal(game.towers[0].range,getStats(game,type,1,1).range);
    const attrs = getStats(game,type,1,1), improved = getStats(game,type,2,1);
    assert.notDeepEqual(improved,attrs, `${type} upgrade has a visible numerical benefit`);
  }
});

test('overlapping fire preserves the stronger burn after selling its source', () => {
  const game = sandbox();
  game.gold = 500;
  assert.ok(build(game,4,'fire'));
  assert.ok(upgrade(game,4));
  assert.ok(build(game,5,'fire'));
  const [strong, weak] = game.towers;
  const distances = Array.from({length:Math.floor(game.map.length/4)},(_,i)=>i*4);
  const distance = distances.find(d => {
    const p = game.map.positionAt(d);
    return [strong,weak].every(t=>Math.hypot(t.x-p.x,t.y-p.y) < t.range-5);
  });
  assert.ok(Number.isFinite(distance),'two adjacent towers cover the same road');
  const enemy = isolatedTarget(game,distance);
  enemy.speed=0;
  tick(game,.05);
  const dps = getStats(game,'fire',2,4).burnDps;
  assert.ok(dps > getStats(game,'fire',1,5).burnDps);
  near(enemy.burnDps,dps);
  assert.ok(enemy.burnTime > .5);
  assert.ok(sell(game,4));
  assert.ok(sell(game,5));
  const hp = enemy.hp;
  tick(game,.5);
  near(hp-enemy.hp, .5*dps);
  tick(game,enemy.burnTime+.1);
  const finalHp = enemy.hp;
  tick(game,.3);
  near(enemy.hp,finalHp);
});

test('frost changes the actual distance traveled for the displayed slow duration', () => {
  const game = sandbox();
  assert.ok(build(game,4,'frost'));
  const stats = getStats(game,'frost',1,4);
  const enemy = isolatedTarget(game,game.map.slots[4].rallyDistance);
  tick(game,.01);
  near(enemy.slowFraction,stats.slowPercent/100);
  assert.ok(Math.abs(enemy.slowTime-stats.slowDuration)<.06);
  assert.ok(sell(game,4));
  const first = enemy.distance;
  tick(game,.3);
  near(enemy.distance-first,.3*enemy.speed*(1-enemy.slowFraction));
  tick(game,enemy.slowTime+.1);
  const released = enemy.distance;
  tick(game,.3);
  near(enemy.distance-released,.3*enemy.speed);
});

test('drum coverage uses the strongest bonus, updates on sale, and improves firing cadence', () => {
  const game = sandbox();
  game.gold = 500;
  assert.ok(build(game,5,'archer'));
  const archer = game.towers[0], base = getStats(game,'archer',1,5).interval;
  assert.ok(build(game,4,'drum'));
  const one = getStats(game,'archer',1,5);
  assert.ok(one.interval < base);
  assert.ok(build(game,7,'drum'));
  near(getStats(game,'archer',1,5).interval,one.interval);
  assert.ok(upgrade(game,7));
  const strongest = getStats(game,'drum',2,7).drumPercent;
  assert.ok(strongest > one.boostPercent);
  near(archer.boost,strongest/100);
  near(getStats(game,'archer',1,5).interval,base/(1+strongest/100));
  assert.ok(sell(game,7));
  near(getStats(game,'archer',1,5).interval,one.interval);
  assert.ok(sell(game,4));
  near(archer.boost,0);
  near(getStats(game,'archer',1,5).interval,base);

  function damageOverTenSeconds(withDrum) {
    const sample = sandbox();
    assert.ok(build(sample,5,'archer'));
    if(withDrum) assert.ok(build(sample,4,'drum'));
    const enemy = isolatedTarget(sample,sample.map.slots[5].rallyDistance);
    enemy.speed=0;
    tick(sample,10);
    return enemy.maxHp-enemy.hp;
  }
  assert.ok(damageOverTenSeconds(true) > damageOverTenSeconds(false));
});

test('cavalry intercepts at a longer distance, can fall and return, and disbands on sale', () => {
  const game = sandbox();
  const foot = getStats(game,'barracks',1), horse = getStats(game,'stable',1);
  assert.equal(foot.troops,3);
  assert.equal(horse.troops,2);
  assert.ok(horse.troopHp > foot.troopHp);
  assert.ok(horse.damage > foot.damage);
  assert.ok(horse.intercept > foot.intercept);
  assert.ok(horse.respawn > foot.respawn);
  assert.ok(build(game,5,'stable'));
  const guard = game.soldiers[0];
  assert.equal(guard.kind,'mounted');
  assert.equal(guard.maxHp,horse.troopHp);
  const at = guard.distance - (foot.intercept+horse.intercept)/2;
  const enemy = isolatedTarget(game,at,guard.routeId,guard.lane);
  tick(game,.01);
  assert.equal(guard.enemyId,enemy.id);
  near(enemy.distance,at);
  near(enemy.maxHp-enemy.hp,horse.damage);
  enemy.damage=guard.maxHp*2;
  enemy.cooldown=0;
  tick(game,.01);
  assert.equal(guard.hp,0);
  assert.equal(guard.enemyId,null);
  enemy.distance=guard.distance+horse.intercept+60;
  enemy.speed=0;
  Object.assign(enemy,game.map.positionAt(enemy.distance));
  tick(game,horse.respawn+.1);
  assert.equal(guard.hp,guard.maxHp);
  assert.ok(sell(game,5));
  assert.equal(game.soldiers.length,0);

  const other = sandbox();
  assert.ok(build(other,5,'barracks'));
  assert.deepEqual(other.soldiers.map(s=>s.kind),['foot','foot','foot']);
  assert.ok(other.soldiers.every(s=>s.hp===foot.troopHp));
});

test('ballista pierces the nearest collinear enemies and respects its limit', () => {
  const g=sandbox();build(g,4,'ballista');
  const t=g.towers[0], e=isolatedTarget(g,0);
  // Hold positions for the firing frame to measure a single bolt.
  g.enemies=Array.from({length:5},(_,i)=>({...e,id:100+i,x:t.x+35+i*15,y:t.y+(i===4 ? 35 : 0),distance:100-i,hp:1000,speed:0}));
  tick(g,.001);
  assert.deepEqual(g.enemies.map(e=>e.hp<1000),[true,true,true,false,false]);
});

test('volley attacks different targets only once per attack', () => {
  const g=sandbox();build(g,4,'volley');
  const t=g.towers[0], e=isolatedTarget(g,0);
  g.enemies=Array.from({length:4},(_,i)=>({...e,id:100+i,x:t.x+30,y:t.y+i*8,distance:100-i,hp:1000,speed:0}));
  tick(g,.001);
  assert.equal(g.shots.filter(s=>s.type==='volley').length,2);
  assert.deepEqual(g.enemies.map(e=>e.hp<1000),[true,true,false,false]);
  near(1000-g.enemies[0].hp,t.stats.damage);
});

test('mints pay one local bonus, including on the final enemy', () => {
  const g=sandbox();g.gold=500;
  build(g,4,'mint');build(g,5,'mint');upgrade(g,5);
  const e=isolatedTarget(g,0);
  Object.assign(e,{x:485,y:322,hp:0});
  const before=g.gold;g.spawned=g.totalEnemies;
  tick(g,.01);
  assert.equal(g.phase,'won');
  const reward=g.rewards.at(-1);
  assert.equal(reward.bonus,g.towers[1].stats.bonusGold);
  assert.equal(g.gold-before,reward.amount);
  assert.equal(reward.amount,2+reward.bonus);
  assert.equal(reward.mintX,g.towers[1].x);
});

test('infirmary treats living wounded defenders and never revives a fallen unit', () => {
  const g=sandbox();g.gold=500;
  assert.equal(build(g,4,'infirmary'),false);
  assert.ok(build(g,5,'barracks'));
  assert.ok(attachInfirmary(g,5));
  assert.equal(g.towers.length,1);
  isolatedTarget(g,0);
  const [dead,injured]=g.soldiers;
  const camp=g.towers[0];
  Object.assign(dead,{hp:0,respawn:5,x:camp.x,y:camp.y});
  Object.assign(injured,{hp:1,x:camp.x+5,y:camp.y});
  tick(g,.001);
  near(injured.hp,1+g.towers[0].medStats.heal);
  assert.equal(dead.hp,0);
  assert.equal(g.shots.at(-1).type,'infirmary');
  assert.ok(upgradeInfirmary(g,5));
  assert.equal(camp.infirmaryLevel,2);
  const refund=getOptions(g,5).infirmarySellValue, wallet=g.gold;
  assert.ok(sellInfirmary(g,5));
  assert.equal(g.gold,wallet+refund);
  assert.equal(g.towers[0],camp);
  assert.equal(camp.infirmaryLevel,0);
});

test('beacons increase damage to marked targets, including damage over time', () => {
  const g=sandbox();g.gold=500;
  build(g,4,'beacon');build(g,5,'fire');
  const e=isolatedTarget(g,0);
  Object.assign(e,{x:484,y:335,hp:1000,speed:0});
  const [beacon,fire]=g.towers;
  tick(g,.01);
  const multiplier=1+beacon.stats.markPercent/100;
  near(1000-e.hp,(fire.stats.damage+.01*fire.stats.burnDps)*multiplier);
  assert.ok(e.markTime>0);
  assert.equal(e.markFraction,beacon.stats.markPercent/100);
  sell(g,4);sell(g,5);
  const before=e.hp;
  tick(g,.2);
  near(before-e.hp,.2*fire.stats.burnDps*multiplier);
});

function lateTarget(type) {
  const g=sandbox(ERAS.length-1);
  assert.ok(build(g,1,type));
  const t=g.towers[0], slot=g.map.slots[1];
  const e=isolatedTarget(g,slot.rallyDistance,slot.rallyRouteId,0);
  e.speed=0;
  return {g,t,e};
}

test('repeater subshots are separated in time and followed by a longer reload', {skip:!TYPES.repeater},()=>{
  const {g,t,e}=lateTarget('repeater');
  const hp=e.hp;
  tick(g,.01);
  near(hp-e.hp,t.stats.damage);
  tick(g,.07);
  near(hp-e.hp,t.stats.damage);
  tick(g,.29);
  near(hp-e.hp,t.stats.damage*t.stats.burst);
  tick(g,.8);
  near(hp-e.hp,t.stats.damage*t.stats.burst);
});

test('storm bounces to distinct nearby targets with diminishing damage, but cannot cross a large gap', {skip:!TYPES.tempest},()=>{
  const {g,t,e}=lateTarget('tempest');
  const p={x:t.x+40,y:t.y};
  g.enemies=[0,45,200].map((dx,i)=>({...e,id:200+i,...p,x:p.x+dx,distance:100-i,hp:1000}));
  tick(g,.001);
  near(1000-g.enemies[0].hp,t.stats.damage);
  near(1000-g.enemies[1].hp,t.stats.damage*t.stats.jumpPercent/100);
  near(1000-g.enemies[2].hp,0);
  assert.deepEqual(g.shots.map(s=>s.link),[0,1]);
  assert.equal(g.shots[1].fromX,p.x);
});

test('drones deliver damage after the outbound flight rather than at launch', {skip:!TYPES.drone},()=>{
  const {g,t,e}=lateTarget('drone');
  const hp=e.hp;
  tick(g,.1);
  assert.equal(e.hp,hp);
  assert.equal(g.flights.length,1);
  assert.equal(g.shots[0].type,'drone');
  tick(g,t.stats.flightTime);
  near(hp-e.hp,t.stats.damage);
  assert.equal(g.flights.length,0);
});

test('laser damage ramps on one target, then restarts at base power on the next target', {skip:!TYPES.laser},()=>{
  const {g,t,e}=lateTarget('laser'), hp=e.hp;
  tick(g,.01);
  near(hp-e.hp,t.stats.damage);
  tick(g,t.stats.interval+.05);
  near(hp-e.hp,t.stats.damage*(2+t.stats.beamStep/100));
  assert.ok(g.shots.some(s=>s.type==='laser'&&s.charge>0));
  const fresh={...e,id:999,hp:1000};
  g.enemies=[fresh];
  tick(g,t.stats.interval+.05);
  near(1000-fresh.hp,t.stats.damage);
  assert.equal(t.laserStacks,0);
});

test('pulse stun stops the affected group and movement resumes after its duration', {skip:!TYPES.pulse},()=>{
  const {g,t,e}=lateTarget('pulse');
  const second={...e,id:998,x:e.x+5};
  g.enemies.push(second); e.speed=second.speed=40;
  const at=e.distance;
  tick(g,.1);
  near(e.distance,at);near(second.distance,at);
  assert.ok(e.stunTime>0 && second.stunTime>0);
  assert.equal(g.shots.at(-1).radius,t.stats.pulseRadius);
  sell(g,t.slotId);
  tick(g,t.stats.stunDuration+.2);
  assert.ok(e.distance>at);
  assert.equal(e.stunTime,0);
});

test('gravity persists after tower sale and its slow and damage end when the field expires', {skip:!TYPES.gravity},()=>{
  const {g,t,e}=lateTarget('gravity');
  e.speed=9;
  const at=e.distance,hp=e.hp,stats=t.stats;
  tick(g,.2);
  assert.ok(e.inGravity);
  near(hp-e.hp,stats.fieldDps*.2);
  near(e.distance-at,9*.2*(1-stats.gravitySlow/100));
  assert.equal(g.fields.length,1);
  sell(g,t.slotId);
  tick(g,stats.fieldDuration+.1);
  assert.equal(g.fields.length,0);
  assert.equal(e.inGravity,false);
  const finalHp=e.hp, distance=e.distance;
  tick(g,.4);near(e.hp,finalHp);near(e.distance-distance,9*.4);
});

test('company upgrades add defenders, retain surviving identities, and share the camp site with a removable medical wing',()=>{
  const g=sandbox();g.gold=2000;
  assert.ok(build(g,4,'barracks'));
  const ids=g.soldiers.map(s=>s.id);
  assert.equal(ids.length,3);
  assert.ok(attachInfirmary(g,4));
  assert.ok(upgrade(g,4));assert.ok(upgrade(g,4));
  assert.equal(g.soldiers.length,5);
  assert.deepEqual(g.soldiers.slice(0,ids.length).map(s=>s.id),ids);
  assert.ok(build(g,3,'stable'));assert.ok(upgrade(g,3));
  assert.equal(g.soldiers.filter(s=>s.kind==='mounted').length,3);
  const refund=getOptions(g,4).sellValue, before=g.gold;
  assert.ok(sell(g,4));
  assert.equal(g.gold-before,refund);
  assert.ok(!g.soldiers.some(s=>s.slotId===4));
});
