import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITIES, ERAS, build, createGame, eraProgress, eraText, getMessage,
  sell, startCampaign, tick, typeText, upgrade,
} from '../engine.mjs';

const buildOrder = [
  [1, 'archer'], [3, 'artillery'], [4, 'archer'],
  [5, 'barracks'], [7, 'artillery'], [8, 'archer'],
];

test('all six cities have distinct roads, sites, and themed enemy arrivals', () => {
  assert.deepEqual(CITIES.map(city => city.id), ['jinzhou','xian','chengdu','hangzhou','nanjing','beijing']);
  for (const field of ['path','slots','waves']) {
    assert.equal(new Set(CITIES.map(city => JSON.stringify(city[field]))).size, CITIES.length);
  }
  for (const city of CITIES) {
    assert.deepEqual(city.positionAt(0), city.path[0]);
    assert.deepEqual(city.positionAt(city.length), city.gate);
    for (const slot of city.slots) {
      const rally = city.positionAt(slot.rallyDistance);
      const distance = Math.hypot(slot.x-rally.x, slot.y-rally.y);
      assert.ok(distance > 35 && distance < 90, city.id+' plot '+slot.id);
    }
  }
});

for (const city of CITIES) {
  test(city.name.en+' can be won in one uninterrupted campaign, entirely on kill income', () => {
    const game = createGame(city.id);
    assert.equal(game.map,city);
    assert.equal(game.phase,'build');
    assert.ok(build(game,...buildOrder[0]));
    assert.ok(build(game,...buildOrder[1]));
    let next = 2;
    assert.ok(startCampaign(game));
    assert.equal(startCampaign(game),false);
    const eras = new Set([game.era]);
    let lastArrival = 0;
    let liveUpgrades = 0;

    for (let step=0; step<3000 && game.phase==='wave'; step++) {
      while (next < buildOrder.length && build(game,...buildOrder[next])) next++;
      if (next === buildOrder.length) {
        for (const level of [1,2]) {
          for (const tower of game.towers) {
            if (tower.level === level && upgrade(game,tower.slotId)) liveUpgrades++;
          }
        }
      }
      const oldGold = game.gold, oldKills = game.kills, oldSpawned = game.spawned;
      const previousRewards = new Set(game.rewards.map(reward => reward.id));
      tick(game,.25);
      const newRewards = game.rewards.filter(reward => !previousRewards.has(reward.id));
      // Gold changes on the very same tick as the kill. An age, victory, or
      // scripted clearance bonus would make this equality fail.
      assert.equal(newRewards.length,game.kills-oldKills);
      assert.equal(game.gold-oldGold,newRewards.reduce((sum,item) => sum+item.amount,0));
      if (game.spawned > oldSpawned) {
        assert.ok(game.time-lastArrival < 5, 'enemy arrivals continue across age boundaries');
        lastArrival = game.time;
      }
      const progress = eraProgress(game);
      assert.ok(progress.fraction >= 0 && progress.fraction <= 1);
      assert.ok(progress.remaining >= 0 && progress.duration > 0);
      eras.add(game.era);
    }
    assert.equal(game.phase,'won');
    assert.deepEqual([...eras],[0,1,2,3,4,5]);
    assert.equal(game.era,ERAS.length-1);
    assert.equal(game.spawned,game.totalEnemies);
    assert.equal(next,buildOrder.length);
    assert.ok(liveUpgrades>0);
    assert.ok(game.lives>0);
    assert.ok(getMessage(game,'en').includes(city.name.en));
    assert.ok(getMessage(game,'zh').includes(city.name.zh));
    assert.equal(startCampaign(game),false);
  });
}

test('an age changes while raiders from the previous era are still on the road', () => {
  const game = createGame();
  assert.ok(startCampaign(game));
  let overlap = false;
  for (let i=0; i<1000 && game.phase==='wave'; i++) {
    const era = game.era, oldIds = new Set(game.enemies.map(enemy=>enemy.id));
    tick(game,.1);
    if (game.era !== era) {
      overlap = game.enemies.some(enemy=>oldIds.has(enemy.id));
      break;
    }
  }
  assert.ok(overlap);
  assert.equal(game.phase,'wave');
});

test('an undefended fortress falls and cannot resume or build after defeat', () => {
  const game = createGame();
  assert.ok(startCampaign(game));
  tick(game,600);
  assert.equal(game.phase,'lost');
  assert.equal(game.lives,0);
  assert.equal(game.kills,0);
  assert.equal(game.gold,120);
  assert.equal(startCampaign(game),false);
  assert.equal(build(game,1,'barracks'),false);
});

test('feedback can switch languages after actions, without changing either campaign', () => {
  const first = createGame('chengdu');
  const second = createGame('beijing');
  assert.ok(build(first,1,'barracks'));
  assert.deepEqual([second.towers.length, second.soldiers.length, second.gold], [0,0,120]);
  for (const lang of ['en','zh']) {
    assert.ok(getMessage(first,lang).includes(eraText(0,lang).units.barracks));
    assert.ok(typeText('barracks',lang).desc);
  }
  assert.ok(upgrade(first,1));
  assert.equal(getMessage(first),first.message);
  assert.match(getMessage(first,'zh'),/2/);
  assert.ok(sell(first,1));
  assert.equal(first.soldiers.length,0);
  assert.match(getMessage(first,'en'),/sold/);
  assert.match(getMessage(first,'zh'),/拆除/);
});
