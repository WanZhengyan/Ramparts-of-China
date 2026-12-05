import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES } from '../cities.mjs';
import {
  createProgress, recordVictory, isStageUnlocked, getStageProgress, getNextStage,
  getAvailableBlueprints, getUnlockedBlueprints, getBlueprintRequirement, getStageRewards,
  PROGRESS_PREFIX, LEGACY_PROGRESS_KEY, loadProgress, saveProgress, mergeProgress,
} from '../campaign.mjs';

function memoryStorage() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key(index) { return [...data.keys()][index] ?? null; },
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
  };
}

test('a new campaign opens exactly the first stage and two starter blueprints', () => {
  const p = createProgress();
  const open = CITIES.flatMap(city => Array.from({length:6}, (_, era) => [city.id, era]))
    .filter(([city, era]) => isStageUnlocked(p, city, era));
  assert.deepEqual(open, [['jinzhou', 0]]);
  assert.deepEqual(getUnlockedBlueprints(p), ['archer', 'barracks']);
  assert.deepEqual(getAvailableBlueprints(p, 5), ['archer', 'barracks']);
  assert.equal(getBlueprintRequirement('archer').cityId, null);
  assert.deepEqual(getStageProgress(p, 'xian', 0).prerequisite, {cityId:'jinzhou', era:5});
  assert.deepEqual(getStageProgress(p, 'xian', 3).prerequisite, {cityId:'xian', era:2});
  assert.equal(getStageProgress(p, 'jinzhou', 0).prerequisite, null);
  assert.equal(recordVictory(p, 'nanjing', 4, 15, 'skip'), p);
});

test('36 legal clears earn ten unique blueprints and open every stage in order', () => {
  let p = createProgress();
  const earned = new Set(getUnlockedBlueprints(p));
  for (const city of CITIES) {
    for (let era = 0; era < 6; era++) {
      assert.deepEqual(getNextStage(p), {cityId:city.id, era});
      const currentRewards = getStageRewards(city.id, era);
      for (const id of currentRewards) {
        assert.equal(earned.has(id), false, 'duplicate reward: ' + id);
        const req = getBlueprintRequirement(id);
        assert.equal(req.cityId, city.id);
        assert.equal(req.era, era);
        earned.add(id);
      }
      p = recordVictory(p, city.id, era, 12, 'trial');
      assert.deepEqual(new Set(getUnlockedBlueprints(p)), earned);
    }
  }
  assert.equal(earned.size, 12);
  assert.equal(getNextStage(p), null);
  for (const id of earned) {
    const {minEra} = getBlueprintRequirement(id);
    for (let era = 0; era < 6; era++) {
      assert.equal(getAvailableBlueprints(p, era).includes(id), era >= minEra);
    }
  }
  assert.equal(getAvailableBlueprints(p, 0).includes('fire'), true);
  assert.equal(getAvailableBlueprints(p, 0).includes('mint'), false);
});

test('a new city can reuse earned schematics once it reaches their local era', () => {
  let p = createProgress();
  p = recordVictory(p, 'jinzhou', 0, 15);
  assert.ok(getUnlockedBlueprints(p).includes('artillery'));
  assert.ok(!getAvailableBlueprints(p, 0).includes('artillery'));
  assert.ok(getAvailableBlueprints(p, 1).includes('artillery'));
  for (let era = 1; era < 6; era++) p = recordVictory(p, 'jinzhou', era, 10);
  assert.deepEqual(getNextStage(p), {cityId:'xian', era:0});
  assert.deepEqual(new Set(getAvailableBlueprints(p, 0)), new Set(['archer','barracks','fire']));
  assert.ok(!getAvailableBlueprints(p, 1).includes('ballista'));
  assert.ok(getAvailableBlueprints(p, 2).includes('ballista'));
});

test('sparse legacy city wins preserve access, rewards, and the next city without invented scores', () => {
  const storage = memoryStorage();
  storage.setItem(LEGACY_PROGRESS_KEY, JSON.stringify(['xian', 'xian', 'unknown', 7]));
  let p = loadProgress(storage);
  assert.deepEqual(p.legacyCities, ['xian']);
  for (let era = 0; era < 6; era++) {
    const stage = getStageProgress(p, 'xian', era);
    assert.ok(stage.legacy && stage.unlocked && stage.cleared);
    assert.deepEqual([stage.victories, stage.bestLives, stage.stars], [0, 0, 0]);
  }
  assert.ok(isStageUnlocked(p, 'chengdu', 0));
  assert.ok(!isStageUnlocked(p, 'chengdu', 1));
  assert.ok(!isStageUnlocked(p, 'jinzhou', 5));
  assert.ok(getUnlockedBlueprints(p).includes('volley'));
  assert.ok(!getUnlockedBlueprints(p).includes('ballista'));
  p = saveProgress(recordVictory(p, 'xian', 3, 9, 'replay'), storage);
  storage.removeItem(LEGACY_PROGRESS_KEY);
  const restored = getStageProgress(loadProgress(storage), 'xian', 3);
  assert.ok(restored.legacy);
  assert.deepEqual([restored.victories, restored.bestLives, restored.stars], [1, 9, 2]);
});

test('stale tabs and repeated writes merge by immutable attempt rather than losing or double-counting clears', () => {
  const storage = memoryStorage();
  const staleA = loadProgress(storage), staleB = loadProgress(storage);
  const a = recordVictory(staleA, 'jinzhou', 0, 6, 'tab-a');
  const b = recordVictory(staleB, 'jinzhou', 0, 15, 'tab-b');
  const duplicate = recordVictory(staleA, 'jinzhou', 0, 8, 'tab-a');
  saveProgress(a, storage);
  saveProgress(b, storage);
  saveProgress(a, storage);
  saveProgress(duplicate, storage);
  const p = loadProgress(storage), stage = getStageProgress(p, 'jinzhou', 0);
  assert.deepEqual([stage.victories, stage.bestLives, stage.stars], [2, 15, 3]);
  assert.deepEqual(p, mergeProgress(a, b, duplicate));
  assert.deepEqual(getStageProgress(staleA, 'jinzhou', 0).victories, 0);
  assert.ok(isStageUnlocked(p, 'jinzhou', 1));
});

test('corrupt and partial storage cannot invent victories or block valid writes', () => {
  const storage = memoryStorage();
  storage.setItem(LEGACY_PROGRESS_KEY, '{bad json');
  for (const key of ['legacy/missing', 'win/jinzhou//a/2', 'win/jinzhou/1//2',
    'win/jinzhou/0/bad/82', 'win/jinzhou/5/a/0','win/jinzhou/8/id/7','win/fake/0/id/15']) {
    storage.setItem(PROGRESS_PREFIX + key, '1');
  }
  storage.setItem(PROGRESS_PREFIX + 'win/jinzhou/4/a/1', 'corrupt');
  const p = loadProgress(storage);
  assert.deepEqual(p, createProgress());
  for (const v of [-1, 0, 16, 2.5, Infinity, NaN]) assert.equal(recordVictory(p,'jinzhou',0,v,'a'),p);
  assert.deepEqual(getAvailableBlueprints(p,-1), []);
  assert.ok(!isStageUnlocked(p,'jinzhou','0'));
  assert.equal(getBlueprintRequirement('__proto__'), null);
  let quota = 1;
  const unreliable = {
    get length() { return storage.length; },
    key: i => storage.key(i), getItem: k => storage.getItem(k),
    setItem(k,v) {
      if (quota-- <= 0) throw new Error('storage full');
      return storage.setItem(k,v);
    },
  };
  const two = recordVictory(recordVictory(p,'jinzhou',0,7,'r0'),'jinzhou',1,13,'r1');
  const inMemory = saveProgress(two, unreliable);
  assert.deepEqual(getNextStage(inMemory), {cityId:'jinzhou',era:2});
  saveProgress(inMemory, storage);
  assert.deepEqual(loadProgress(storage), two);
  assert.deepEqual(saveProgress(two, null), two);
});
