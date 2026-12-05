import test from 'node:test';
import assert from 'node:assert/strict';
import { ERAS, TOTAL_WAVES, advanceEra, build, createGame, startWave, tick, upgrade } from '../engine.mjs';

const buildOrder = [
  [1, 'archer'], [3, 'artillery'], [4, 'archer'],
  [5, 'barracks'], [7, 'artillery'], [8, 'archer'],
];

function playWave(game) {
  // Fail promptly if a stalled enemy prevents the next era from unlocking.
  for (let seconds = 0; seconds < 200 && game.phase === 'wave'; seconds++) tick(game, 1);
  assert.notEqual(game.phase, 'wave');
}

test('both advancement controls reach the sixth era and the final victory', () => {
  const game = createGame();
  let next = 0;
  for (let wave = 1; wave <= TOTAL_WAVES; wave++) {
    while (next < buildOrder.length && build(game, ...buildOrder[next])) next++;
    if (next === buildOrder.length) {
      for (const level of [1, 2]) {
        for (const tower of game.towers) if (tower.level === level) upgrade(game, tower.slotId);
      }
    }
    // Alternate manual promotion with the automatic promotion on starting a wave.
    if (wave === 3 || wave === 7 || wave === 11) assert.ok(advanceEra(game));
    assert.ok(startWave(game));
    assert.equal(game.era, Math.floor((wave - 1) / 2));
    assert.equal(advanceEra(game), false);
    playWave(game);
  }
  assert.equal(game.era, ERAS.length - 1);
  assert.equal(game.phase, 'won');
  assert.equal(startWave(game), false);
});

test('an undefended fortress falls and cannot start another wave', () => {
  const game = createGame();
  for (let wave = 0; wave < TOTAL_WAVES && startWave(game); wave++) playWave(game);
  assert.equal(game.phase, 'lost');
  assert.equal(game.lives, 0);
  assert.equal(startWave(game), false);
});
