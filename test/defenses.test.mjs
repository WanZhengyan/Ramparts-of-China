import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPES, build, createGame, eraText, getOptions, getStats, sell,
  startCampaign, statRows, tick, typeText, upgrade,
} from '../engine.mjs';

const types = ['archer','artillery','barracks','fire','frost','drum','stable'];

function near(actual, expected) {
  assert.ok(Math.abs(actual-expected) < 0.0001, `expected ${actual} to be close to ${expected}`);
}

// Start an ordinary campaign and isolate its first enemy to measure one effect at a time.
function isolatedTarget(game, distance) {
  assert.ok(startCampaign(game));
  tick(game, .3);
  const enemy = game.enemies[0];
  assert.ok(enemy);
  game.spawnTimer = 1000;
  enemy.distance = distance;
  Object.assign(enemy, game.map.positionAt(distance));
  enemy.hp = enemy.maxHp = 10000;
  return enemy;
}

test('all seven buildings are purchasable from the first era and have localized attributes', () => {
  assert.deepEqual(Object.keys(TYPES),types);
  for (const type of types) {
    const game = createGame();
    assert.equal(getOptions(game,1).build[type],typeText(type,'en').cost);
    assert.ok(build(game,1,type));
    for (let era=0; era<6; era++) {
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
    assert.equal(game.towers[0].range,getStats(game,type,1,1).range);
    const attrs = getStats(game,type,1,1), improved = getStats(game,type,2,1);
    assert.notDeepEqual(improved,attrs, `${type} upgrade has a visible numerical benefit`);
  }
});

test('overlapping fire preserves the stronger burn after selling its source', () => {
  const game = createGame();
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
  const game = createGame();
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
  const game = createGame();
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
    const sample = createGame();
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
  const game = createGame();
  const foot = getStats(game,'barracks',1), horse = getStats(game,'stable',1);
  assert.equal(foot.troops,2);
  assert.equal(horse.troops,1);
  assert.ok(horse.troopHp > foot.troopHp);
  assert.ok(horse.damage > foot.damage);
  assert.ok(horse.intercept > foot.intercept);
  assert.ok(horse.respawn > foot.respawn);
  assert.ok(build(game,5,'stable'));
  const guard = game.soldiers[0];
  assert.equal(guard.kind,'mounted');
  assert.equal(guard.maxHp,horse.troopHp);
  const at = guard.distance - (foot.intercept+horse.intercept)/2;
  const enemy = isolatedTarget(game,at);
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

  const other = createGame();
  assert.ok(build(other,5,'barracks'));
  assert.deepEqual(other.soldiers.map(s=>s.kind),['foot','foot']);
  assert.ok(other.soldiers.every(s=>s.hp===foot.troopHp));
});

test('a seven-building roster can hold Jinzhou throughout one uninterrupted campaign', () => {
  const game = createGame();
  const order = [
    [1,'archer'],[3,'artillery'],[4,'fire'],[5,'drum'],
    [7,'frost'],[8,'stable'],[6,'barracks'],
  ];
  let next = 0;
  assert.ok(startCampaign(game));
  for (let i=0; i<3000 && game.phase==='wave'; i++) {
    while(next<order.length && build(game,...order[next])) next++;
    if(next===order.length) {
      for(const level of [1,2]) {
        for(const tower of game.towers) if(tower.level===level) upgrade(game,tower.slotId);
      }
    }
    tick(game,.25);
  }
  assert.equal(Object.keys(TYPES).length,game.towers.length);
  assert.equal(game.era,5);
  assert.equal(game.phase,'won');
});
