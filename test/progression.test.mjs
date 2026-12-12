import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES } from '../src/cities.mjs';
import {
  createProgress, recordVictory, isStageUnlocked, getStageProgress, getNextStage, getNextStageInOrder,
  getAvailableBlueprints, getUnlockedBlueprints, getBlueprintRequirement, getStageRewards,
  STAGE_ORDER, ERA_COUNT, BLUEPRINT_COUNT, DIFFICULTIES, PROGRESS_PREFIX, V2_PROGRESS_PREFIX, LEGACY_PROGRESS_KEY,
  isProgressStorageKey, loadProgress, saveProgress, mergeProgress,
} from '../src/campaign.mjs';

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

function writeOldWin(storage, city, era, id, lives) {
  const key = V2_PROGRESS_PREFIX + ['win', city, era, id, lives].join('/');
  storage.setItem(key, '1');
  return key;
}

test('new game opens only prehistoric Jinzhou and its two starter towers', () => {
  const p = createProgress();
  assert.deepEqual(STAGE_ORDER.filter(s => isStageUnlocked(p, s.cityId, s.era)), [{cityId:'jinzhou', era:0}]);
  assert.deepEqual(getUnlockedBlueprints(p), ['archer', 'barracks']);
  assert.deepEqual(getStageProgress(p, 'jinzhou', 1).prerequisites,
    CITIES.map(city => ({ cityId:city.id, era:0 })));
  assert.deepEqual(getNextStageInOrder('jinzhou', 0), {cityId:'xian', era:0});
  assert.deepEqual(getNextStageInOrder('beijing', 0), {cityId:'jinzhou', era:1});
  assert.equal(getNextStageInOrder('beijing', ERA_COUNT - 1), null);
  assert.equal(getNextStageInOrder('missing', 5), null);
  assert.equal(getStageProgress(p, 'jinzhou', 0).prerequisite, null);
  assert.equal(recordVictory(p, 'nanjing', 4, 15, 'skip'), p);
});

test('all six cities in an era must be defended before the new era opens, across mixed difficulties', () => {
  let p = createProgress();
  const earned = new Set(getUnlockedBlueprints(p));
  let step = 0;
  for (let era = 0; era < ERA_COUNT; era++) {
    for (const city of CITIES) {
      assert.deepEqual(getNextStage(p), {cityId:city.id, era});
      if (era < ERA_COUNT - 1) assert.ok(!isStageUnlocked(p, 'jinzhou', era + 1));
      const rewards = getStageRewards(city.id, era);
      for (const id of rewards) {
        assert.ok(!earned.has(id));
        const req = getBlueprintRequirement(id);
        assert.deepEqual([req.cityId,req.era],[city.id,era]);
        earned.add(id);
      }
      const mode = DIFFICULTIES[step++ % 3];
      p = recordVictory(p, city.id, era, 12, 'campaign', mode);
      assert.deepEqual(new Set(getUnlockedBlueprints(p)), earned);
      assert.ok(getStageProgress(p, city.id, era, mode).difficultyCleared);
      const next = getNextStage(p);
      if (next) for (const id of rewards) assert.ok(getAvailableBlueprints(p,next.era).includes(id),id);
    }
  }
  assert.equal(step, 6*ERA_COUNT);
  assert.equal(earned.size, BLUEPRINT_COUNT);
  assert.equal(getNextStage(p), null);
  for (const id of earned) {
    const {minEra} = getBlueprintRequirement(id);
    for (let era = 0; era < ERA_COUNT; era++) assert.equal(getAvailableBlueprints(p,era).includes(id),era >= minEra);
  }
});

test('a first win grants a working tower for the next city, while era transition blueprints retain their gates', () => {
  let p = recordVictory(createProgress(), 'jinzhou', 0, 15);
  assert.ok(getAvailableBlueprints(p,0).includes('artillery'));
  assert.deepEqual(getNextStage(p), {cityId:'xian',era:0});
  for (const city of CITIES.slice(1)) p = recordVictory(p,city.id,0,9);
  assert.ok(!getAvailableBlueprints(p,0).includes('drum'));
  assert.ok(getAvailableBlueprints(p,1).includes('drum'));
  for (const city of CITIES) p = recordVictory(p,city.id,1,9);
  assert.ok(!getAvailableBlueprints(p,1).includes('ballista'));
  assert.ok(getAvailableBlueprints(p,2).includes('ballista'));
});

test('difficulty scores never leak between modes, while access and blueprints are shared', () => {
  const blank = createProgress();
  let p = recordVictory(blank,'jinzhou',0,15,'same-id','easy');
  p = recordVictory(p,'jinzhou',0,8,'same-id','normal');
  p = recordVictory(p,'jinzhou',0,4,'hard-run','hard');
  p = recordVictory(p,'jinzhou',0,6,'hard-replay','hard');
  assert.equal(recordVictory(p,'jinzhou',0,5,'hard-replay','hard'), p);
  assert.equal(recordVictory(p,'jinzhou',0,15,'bad-mode','extreme'), p);
  const stage = getStageProgress(p,'jinzhou',0);
  assert.deepEqual([stage.victories,stage.bestLives,stage.stars],[4,15,3]);
  for (const [mode, n, lives, stars] of [['easy',1,15,3],['normal',1,8,2],['hard',2,6,1]]) {
    const r = getStageProgress(p,'jinzhou',0,mode);
    assert.deepEqual([r.victories,r.bestLives,r.stars,r.cleared,r.difficultyCleared],[n,lives,stars,true,true]);
    assert.deepEqual(r.byDifficulty[mode], {cleared:true,victories:n,bestLives:lives,stars});
    assert.ok(getStageProgress(p,'xian',0,mode).unlocked);
  }
  const single = recordVictory(blank,'jinzhou',0,12,'a','easy');
  const untried = getStageProgress(single,'jinzhou',0,'hard');
  assert.ok(untried.cleared && !untried.difficultyCleared);
  assert.equal(untried.stars,0);
});

test('legacy city medals retain access to the old city and successor, without invented difficulty results', () => {
  const storage = memoryStorage();
  storage.setItem(LEGACY_PROGRESS_KEY, JSON.stringify(['xian','beijing','xian','unknown',7]));
  const p = loadProgress(storage);
  assert.deepEqual(p.legacyCities,['xian','beijing']);
  for (const city of p.legacyCities) for (let era = 0; era < 6; era++) {
    const r = getStageProgress(p,city,era);
    assert.ok(r.legacy && r.cleared && r.unlocked);
    assert.deepEqual([r.victories,r.stars,r.bestLives],[0,0,0]);
    for (const mode of DIFFICULTIES) assert.ok(!r.byDifficulty[mode].cleared);
  }
  assert.ok(isStageUnlocked(p,'chengdu',0)); // Xi’an Modern was its old predecessor.
  assert.ok(!isStageUnlocked(p,'jinzhou',1)); // Beijing's completion alone cannot start an era.
  assert.ok(!isStageUnlocked(p,'chengdu',1));
  assert.ok(getUnlockedBlueprints(p).includes('volley')); // Original Xi’an award.
  const replay = saveProgress(recordVictory(p,'xian',5,11,'legacy-replay','hard'), storage);
  storage.removeItem(LEGACY_PROGRESS_KEY);
  const restored = loadProgress(storage);
  assert.deepEqual(restored, replay);
  assert.equal(getStageProgress(restored,'xian',5,'normal').bestLives,0);
  assert.equal(getStageProgress(restored,'xian',5,'hard').bestLives,11);
});

test('sparse v2 run records retain earned stars, blueprints and formerly-open stages without propagating gaps', () => {
  const store = memoryStorage();
  const original = [
    writeOldWin(store,'jinzhou',1,'old-j1',12), // ballista, Jinzhou Qin–Han used to be open
    writeOldWin(store,'nanjing',0,'old-n0',15), // beacon, Nanjing Shang–Zhou used to be open
    writeOldWin(store,'beijing',0,'old-b0',5), // Beijing Shang–Zhou used to be open
  ];
  let p = loadProgress(store);
  assert.ok(isStageUnlocked(p,'jinzhou',2));
  assert.ok(isStageUnlocked(p,'nanjing',1));
  assert.ok(isStageUnlocked(p,'beijing',1));
  assert.ok(!isStageUnlocked(p,'xian',1));
  assert.ok(!isStageUnlocked(p,'jinzhou',3));
  assert.ok(getUnlockedBlueprints(p).includes('ballista'));
  assert.ok(getUnlockedBlueprints(p).includes('beacon'));
  assert.equal(getStageProgress(p,'nanjing',0,'normal').stars,3);
  assert.equal(getStageProgress(p,'nanjing',0,'hard').stars,0);
  assert.deepEqual(getNextStage(p), {cityId:'jinzhou',era:0});
  // A newly played grandfathered stage does not keep granting the obsolete route.
  p = recordVictory(p,'beijing',1,14,'new-b1','easy');
  assert.ok(!isStageUnlocked(p,'beijing',2));
  assert.ok(!isStageUnlocked(p,'xian',2));
  assert.deepEqual(getStageProgress(p,'xian',0).prerequisite, {cityId:'jinzhou',era:0});
  saveProgress(p, store);
  original.forEach(key => store.removeItem(key));
  const migrated = loadProgress(store);
  assert.deepEqual(migrated,p);
  for (const id of ['ballista','beacon']) assert.ok(getUnlockedBlueprints(migrated).includes(id));
  assert.ok(isStageUnlocked(migrated,'nanjing',1));
  for (const {cityId} of STAGE_ORDER.slice(0,6)) {
    if (!getStageProgress(p,cityId,0).cleared) p = recordVictory(p,cityId,0,9,'fill','normal');
  }
  assert.ok(isStageUnlocked(p,'xian',1)); // Jinzhou Shang–Zhou was already cleared.
  assert.ok(!isStageUnlocked(p,'nanjing',2));
});

test('every former v2 stage, entitlement and immediate successor migrates for all 36 possible sparse wins', () => {
  const oldAwards = {
    'jinzhou:0':'artillery','jinzhou:1':'ballista','jinzhou:2':'fire','jinzhou:3':'drum',
    'jinzhou:4':'stable','jinzhou:5':'mint','xian:0':'frost','xian:3':'volley',
    'chengdu:2':'infirmary','nanjing:0':'beacon',
  };
  for (const {cityId, era} of STAGE_ORDER.slice(0,36)) {
    const key = cityId + ':' + era;
    const oldObject = {version:2,legacyCities:[],victories:{[key]:{'same-run':11}}};
    const p = mergeProgress(oldObject);
    assert.equal(getStageProgress(p,cityId,era,'normal').bestLives,11);
    assert.ok(isStageUnlocked(p,cityId,era));
    const cityIndex = CITIES.findIndex(c => c.id === cityId);
    if (era < 5) assert.ok(isStageUnlocked(p,cityId,era + 1));
    else if (cityIndex < 5) assert.ok(isStageUnlocked(p,CITIES[cityIndex+1].id,0));
    if (oldAwards[key]) assert.ok(getUnlockedBlueprints(p).includes(oldAwards[key]));
    assert.equal(getStageProgress(p,cityId,era,'hard').stars,0);
  }
});

test('stale tabs and retries merge efforts on all three difficulty modes without overwriting v2 imports', () => {
  const store = memoryStorage();
  writeOldWin(store,'jinzhou',0,'old',8);
  const a = loadProgress(store), b = loadProgress(store);
  const easy = recordVictory(a,'jinzhou',0,15,'new','easy');
  const hard = recordVictory(b,'jinzhou',0,4,'new','hard');
  const retry = recordVictory(b,'jinzhou',0,7,'new','hard');
  saveProgress(easy,store);
  saveProgress(hard,store);
  saveProgress(easy,store);
  saveProgress(retry,store);
  const saved=loadProgress(store), r=getStageProgress(saved,'jinzhou',0);
  assert.deepEqual([r.victories,r.bestLives,r.stars],[3,15,3]);
  assert.equal(r.byDifficulty.hard.bestLives,7);
  assert.equal(r.byDifficulty.normal.bestLives,8);
  assert.deepEqual(saved, mergeProgress(easy,hard,retry));
  assert.ok(isProgressStorageKey(null) && isProgressStorageKey(V2_PROGRESS_PREFIX+'win/anything'));
  assert.ok(!isProgressStorageKey('ramparts-lang'));
});

test('invalid records and partially written storage cannot invent wins, grant buildings or block recovery', () => {
  const store = memoryStorage();
  store.setItem(LEGACY_PROGRESS_KEY,'{bad json');
  for (const key of ['win/jinzhou/0/hard//2','win/jinzhou/0/extreme/x/7','win/jinzhou/0/hard/x/16',
    'win/unknown/0/hard/x/8','win/jinzhou/0/hard/x/08','import/jinzhou/8/id/12','legacy/missing']) {
    store.setItem(PROGRESS_PREFIX+key,'1');
  }
  store.setItem(PROGRESS_PREFIX+'win/jinzhou/4/hard/id/15','corrupt');
  store.setItem(V2_PROGRESS_PREFIX+'import/jinzhou/0/id/12','1');
  const p = loadProgress(store);
  assert.deepEqual(p, createProgress());
  for (const n of [-1,0,16,1.5,Infinity,NaN]) assert.equal(recordVictory(p,'jinzhou',0,n,'r'),p);
  assert.equal(getStageProgress(p,'jinzhou',0,'__proto__').stars,0);
  assert.equal(getBlueprintRequirement('__proto__'),null);
  let quota = 1;
  const unreliable = {
    get length() { return store.length; }, key: i => store.key(i), getItem: k => store.getItem(k),
    setItem(k,v) {
      if (quota-- <= 0) throw new Error('storage full');
      return store.setItem(k,v);
    },
  };
  const two = recordVictory(recordVictory(p,'jinzhou',0,7,'r0','easy'),'xian',0,13,'r1','hard');
  const inMemory = saveProgress(two,unreliable);
  assert.deepEqual(getNextStage(inMemory), {cityId:'chengdu',era:0});
  assert.deepEqual(saveProgress(two,null),two);
  saveProgress(inMemory,store);
  assert.deepEqual(loadProgress(store),two);
});

test('historic medals cannot pre-clear future maps or open them with missing earlier cities',()=>{
  const store=memoryStorage();
  store.setItem(LEGACY_PROGRESS_KEY,JSON.stringify(['jinzhou','beijing']));
  writeOldWin(store,'beijing',6,'invalid',15);
  const p=loadProgress(store);
  for(const city of CITIES) {
    const score=getStageProgress(p,city.id,6);
    assert.ok(!score.unlocked && !score.cleared);
  }
});

test('a six-era save can wrap into Future and spend late blueprints on the next mission',{skip:ERA_COUNT<7},()=>{
  const store=memoryStorage();
  let p=createProgress();
  for(const {cityId,era} of STAGE_ORDER.slice(0,36)) p=recordVictory(p,cityId,era,11,'old-play','hard');
  saveProgress(p,store);
  p=loadProgress(store);
  assert.deepEqual(getNextStage(p),{cityId:'jinzhou',era:6});
  assert.equal(getStageProgress(p,'beijing',5,'hard').bestLives,11);
  for (const [id,min] of [['repeater',3],['tempest',4],['drone',5],['laser',6]]) {
    assert.ok(getAvailableBlueprints(p,min).includes(id));
    assert.ok(!getAvailableBlueprints(p,min-1).includes(id));
  }
  assert.ok(!getAvailableBlueprints(p,6).includes('pulse'));
  for(const {cityId,era} of STAGE_ORDER.slice(36)) {
    p=recordVictory(p,cityId,era,14,'future-'+cityId,'normal');
    assert.ok(getAvailableBlueprints(p,6).includes('pulse'));
    if(cityId==='chengdu') assert.ok(getAvailableBlueprints(p,6).includes('gravity'));
  }
  assert.equal(getUnlockedBlueprints(p).length,18);
  saveProgress(p,store);
  assert.equal(getNextStage(loadProgress(store)),null);
});
