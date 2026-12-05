import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITIES, ERAS, TOTAL_WAVES, advanceEra, build, createGame, eraText, getMessage,
  sell, startWave, tick, typeText, upgrade,
} from '../engine.mjs';

const buildOrder = [
  [1, 'archer'], [3, 'artillery'], [4, 'archer'],
  [5, 'barracks'], [7, 'artillery'], [8, 'archer'],
];

function playWave(game) {
  // Bound the run so a blocker regression cannot leave the suite hanging.
  for (let seconds = 0; seconds < 200 && game.phase === 'wave'; seconds++) tick(game, 1);
  assert.notEqual(game.phase, 'wave');
}

test('six distinct roads, building layouts and wave scripts are available', () => {
  assert.deepEqual(CITIES.map(city => city.id), ['jinzhou','xian','chengdu','hangzhou','nanjing','beijing']);
  for (const field of ['path','slots','waves']) {
    assert.equal(new Set(CITIES.map(city => JSON.stringify(city[field]))).size, CITIES.length);
  }
  for (const city of CITIES) {
    assert.deepEqual(city.positionAt(0), city.path[0]);
    assert.deepEqual(city.positionAt(city.length), city.gate);
    assert.equal(city.waves.length, TOTAL_WAVES);
    for (const slot of city.slots) {
      const rally = city.positionAt(slot.rallyDistance);
      const distance = Math.hypot(slot.x-rally.x, slot.y-rally.y);
      assert.ok(distance > 35 && distance < 90, city.id+' plot '+slot.id);
    }
  }
});

for (const city of CITIES) {
  test(city.name.en+' is winnable through all six eras with legal player actions', () => {
    const game = createGame(city.id);
    assert.equal(game.cityId, city.id);
    assert.equal(game.map, city);
    let next = 0;
    for (let wave = 1; wave <= TOTAL_WAVES; wave++) {
      while (next < buildOrder.length && build(game, ...buildOrder[next])) next++;
      if (next === buildOrder.length) {
        for (const level of [1,2]) {
          for (const tower of game.towers) if (tower.level === level) upgrade(game, tower.slotId);
        }
      }
      // Alternate manual promotion with automatic promotion on starting a wave.
      if (wave === 3 || wave === 7 || wave === 11) assert.ok(advanceEra(game));
      assert.ok(startWave(game));
      assert.equal(game.era, Math.floor((wave-1)/2));
      assert.equal(game.waveCount, city.waves[wave-1][0].length);
      assert.equal(advanceEra(game), false);
      playWave(game);
    }
    assert.equal(game.era, ERAS.length-1);
    assert.equal(game.phase,'won');
    assert.ok(game.lives > 0);
    assert.ok(getMessage(game,'en').includes(city.name.en));
    assert.ok(getMessage(game,'zh').includes(city.name.zh));
    assert.equal(startWave(game), false);
  });
}

test('an undefended fortress falls and cannot start another wave', () => {
  const game = createGame();
  for (let wave = 0; wave < TOTAL_WAVES && startWave(game); wave++) playWave(game);
  assert.equal(game.phase,'lost');
  assert.equal(game.lives,0);
  assert.equal(startWave(game),false);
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
