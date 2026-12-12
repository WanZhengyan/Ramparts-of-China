import test from 'node:test';
import assert from 'node:assert/strict';
import {DIFFICULTIES, STAGE_ORDER} from '../src/campaign.mjs';
import {build, createGame, getStats, startCampaign, tick} from '../src/engine.mjs';
import {sampleLane} from '../src/roads.mjs';

const leakCost = {raider: 1, runner: 1, brute: 2, captain: 3};
const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const zeroes = length => Array(length).fill(0);

function evenlySplit(counts, name) {
  assert.ok(counts.every(n => Number.isInteger(n) && n > 0), name + ' leaves a fort unused');
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, name + ' uneven split: ' + counts);
}

function stageWithForts(count) {
  for (const {cityId, era} of STAGE_ORDER) {
    const g = createGame(cityId, era, {allowedTypes: ['archer']});
    if (g.map.exits.length === count) return {cityId, era};
  }
  assert.fail('Expected a stage with ' + count + ' forts');
}

test('all 42 stages scout real, evenly supplied destinations on every wave and difficulty', () => {
  assert.equal(STAGE_ORDER.length, 42);
  const mapsByForts = [[],[],[],[]];

  for (const {cityId, era} of STAGE_ORDER) {
    for (const difficulty of DIFFICULTIES) {
      const g = createGame(cityId, era, {difficulty});
      const {stage, map} = g;
      const name = [cityId, era, difficulty].join(' / ');
      const forts = map.exits.length;
      assert.ok(forts >= 1 && forts <= 3, name);
      if (difficulty === 'normal') mapsByForts[forts].push(cityId + '-' + era);
      for (const [id, exit] of map.exits.entries()) {
        assert.equal(exit.id, id, name);
        assert.ok(Number.isFinite(exit.x) && Number.isFinite(exit.y), name);
        if (id > 0) assert.ok(map.exits[id-1].y < exit.y, name + ' north-to-south ids');
      }
      for (const route of map.routes) {
        const exit = map.exits[route.exitId];
        assert.ok(exit && route.length > 0, name);
        assert.ok(separation(route.path.at(-1), exit) < 1e-5, name + ' road endpoint');
        assert.ok(separation(sampleLane(route, route.length), exit) < 1e-5, name + ' sampled endpoint');
      }
      const totals = zeroes(forts);
      for (const wave of stage.pushes) {
        const expected = zeroes(forts);
        const arrivals = stage.arrivals.filter(a => a.pushIndex === wave.index);
        assert.equal(arrivals.length, wave.count);
        for (const arrival of arrivals) {
          const route = map.routes[arrival.routeId];
          assert.ok(route, name + ' planned road');
          assert.equal(arrival.exitId, route.exitId, name + ' planned destination');
          expected[arrival.exitId]++;
          totals[arrival.exitId]++;
        }
        assert.deepEqual(wave.exitCounts, expected);
        evenlySplit(expected, name + ', wave ' + (wave.index + 1));
      }
      assert.deepEqual(stage.exitCounts, totals);
      evenlySplit(totals, name);
      assert.equal(totals.reduce((a, b) => a + b), stage.arrivals.length);
      assert.deepEqual(g.exitDamage, zeroes(forts), name + ' fresh gate budget');
    }
  }
  assert.deepEqual(mapsByForts.slice(1).map(ids => ids.length), [8, 21, 13]);
  assert.deepEqual(mapsByForts[1], ['chengdu-0', 'xian-1', 'beijing-1', 'hangzhou-2',
    'jinzhou-3', 'nanjing-4', 'chengdu-5', 'jinzhou-6']);
});

test('live columns remain on their original route from spawn to the hit at each fort', () => {
  for (const forts of [1, 2, 3]) {
    const {cityId, era} = stageWithForts(forts);
    const g = createGame(cityId, era, {allowedTypes: ['archer'], difficulty: 'normal'});
    assert.ok(startCampaign(g));
    const finished = zeroes(forts);
    let earlier = new Map();
    let seen = 0;

    while (g.phase === 'wave' && g.time < 600 && finished.includes(0)) {
      const hpBefore = g.lives;
      const damageBefore = [...g.exitDamage], timesBefore = [...g.exitHitAt];
      tick(g, .1);
      const now = new Map();
      for (const e of g.enemies) {
        const old = earlier.get(e.id);
        // With no towers or guards there are no non-enemy entity IDs. The
        // insertion order of each new group matches the actual spawn ledger.
        const planned = old?.planned ?? g.stage.arrivals[seen++];
        assert.equal(e.routeId, planned.routeId);
        assert.equal(e.exitId, planned.exitId);
        assert.equal(e.kind, planned.kind);
        const road = g.map.routes[planned.routeId];
        assert.ok(separation(e, sampleLane(road, e.distance, e.lane)) < 1e-5);
        if (old) {
          assert.ok(e.distance >= old.distance);
          assert.ok(e.distance - old.distance <= e.speed * .1 + 1e-5);
        } else assert.ok(e.distance <= e.speed * .1 + 1e-5, 'starts at the entrance');
        now.set(e.id, {planned, distance: e.distance, speed: e.speed});
      }

      const newDamage = zeroes(forts);
      for (const [id, old] of earlier) {
        if (now.has(id)) continue;
        const {routeId, exitId, kind} = old.planned;
        assert.ok(g.map.routes[routeId].length - old.distance <= old.speed * .1 + 1e-5,
          'a survivor may leave only after reaching the end of its assigned route');
        finished[exitId]++;
        newDamage[exitId] += leakCost[kind];
      }
      assert.equal(g.kills, 0);
      for (let id = 0; id < forts; id++) {
        assert.equal(g.exitDamage[id] - damageBefore[id], newDamage[id]);
        if (newDamage[id]) assert.ok(g.exitHitAt[id] > g.time - .100001 && g.exitHitAt[id] <= g.time);
        else assert.equal(g.exitHitAt[id], timesBefore[id]);
      }
      assert.equal(g.lives, Math.max(0, hpBefore - newDamage.reduce((a, b) => a + b)));
      earlier = now;
    }
    assert.ok(finished.every(n => n > 0), 'observed an actual complete trip to each fort');
  }
});

// Start real waves and retain only the arrivals needed for a controlled
// collision. Setting the next spawn far away leaves the normal combat loop
// in charge of targeting, movement, damage, payouts and phase transitions.
function gather(g, enough) {
  assert.ok(startCampaign(g));
  while (!enough(g.enemies) && g.phase === 'wave' && g.time < 60) tick(g, .05);
  assert.ok(enough(g.enemies), 'first wave supplied the selected fixture');
  g.spawnTimer = 1e6;
}

function moveTo(g, e, distance) {
  e.distance = distance;
  e.lane = 0;
  Object.assign(e, sampleLane(g.map.routes[e.routeId], distance));
}

test('attackers from two entrances reach one physical fort and debit one city budget', () => {
  const g = createGame('hangzhou', 2, {allowedTypes: ['archer'], spacingScale: .1, seed: 11});
  assert.equal(g.map.exits.length, 1);
  assert.equal(g.map.entrances.length, 2);
  assert.equal(g.lives, 15);
  const entryOf = e => g.map.routes[e.routeId].entryId;
  gather(g, enemies => new Set(enemies.map(entryOf)).size === 2);
  const troops = g.map.entrances.map(entry => g.enemies.find(e => entryOf(e) === entry.id));
  g.enemies = troops;

  for (const e of troops) {
    assert.equal(e.exitId, 0);
    const road = g.map.routes[e.routeId];
    moveTo(g, e, road.length - e.speed * .02);
    assert.ok(separation(e, g.map.exits[0]) < e.speed * .021);
  }
  const cost = troops.reduce((total,e) => total + leakCost[e.kind], 0);
  tick(g, .05);
  assert.deepEqual(g.exitDamage, [cost]);
  assert.deepEqual(g.exitHitAt, [g.time]);
  assert.equal(g.lives, 15 - cost);
  assert.equal(g.enemies.length, 0);
  tick(g, .2);
  assert.deepEqual(g.exitDamage, [cost]);
  assert.equal(g.lives, 15 - cost);
});

test('simultaneous kills and arrivals debit only the surviving attackers’ own forts once', () => {
  const {cityId, era} = stageWithForts(3);
  const g = createGame(cityId, era, {allowedTypes: ['archer'], spacingScale: .05, healthScale: .01});
  gather(g, enemies => g.map.exits.every(exit => enemies.filter(e => e.exitId === exit.id).length >= 3));
  const byFort = g.map.exits.map(exit => g.enemies.filter(e => e.exitId === exit.id));
  const leakers = byFort.map(troops => troops[0]);
  const killed = [byFort[0][1], byFort[1][1]];
  const reserves = [byFort[1][2], byFort[2][2]];
  g.enemies = [...leakers, ...killed, ...reserves];

  for (const e of [...leakers, ...killed]) moveTo(g, e, g.map.routes[e.routeId].length - .01);
  // These two are already burning and die on the same tick as the leaks.
  for (const e of killed) {
    e.burnTime = 1;
    e.burnDps = 100 * e.hp;
  }
  const beforeLives = g.lives, beforeGold = g.gold;
  const debits = leakers.map(e => leakCost[e.kind]);
  tick(g, .05);
  assert.deepEqual(g.exitDamage, debits);
  assert.equal(g.lives, beforeLives - debits.reduce((a, b) => a + b));
  assert.deepEqual(g.exitHitAt, g.map.exits.map(() => g.time));
  assert.deepEqual(g.enemies.map(e => e.id), reserves.map(e => e.id));
  assert.equal(g.kills, killed.length);
  assert.deepEqual(g.rewards.map(r => r.id).sort((a,b) => a-b), killed.map(e => e.id).sort((a,b) => a-b));
  const income = g.rewards.reduce((sum, reward) => sum + reward.amount, 0);
  assert.equal(g.gold, beforeGold + income);
  const stamps = [...g.exitHitAt];
  tick(g, .2);
  assert.deepEqual(g.exitDamage, debits);
  assert.deepEqual(g.exitHitAt, stamps);
  assert.equal(g.kills, killed.length);
  assert.equal(g.gold, beforeGold + income);

  // Two fresh attackers reach different forts simultaneously when only one
  // shared life remains. Exactly one fort may register that final point.
  g.lives = 1;
  for (const e of reserves) moveTo(g, e, g.map.routes[e.routeId].length - .01);
  tick(g, .05);
  assert.equal(g.lives, 0);
  assert.equal(g.phase, 'lost');
  assert.equal(g.exitDamage.reduce((sum,n,i) => sum + n - debits[i], 0), 1);
  for (const exit of g.map.exits) {
    const id = exit.id;
    if (g.exitDamage[id] !== debits[id]) {
      assert.ok(reserves.some(e => e.exitId === id));
      assert.equal(g.exitDamage[id], debits[id] + 1);
      assert.equal(g.exitHitAt[id], g.time);
    } else assert.equal(g.exitHitAt[id], stamps[id]);
  }
  const finalDamage = [...g.exitDamage], finalTimes = [...g.exitHitAt];
  tick(g, 30);
  assert.deepEqual(g.exitDamage, finalDamage);
  assert.deepEqual(g.exitHitAt, finalTimes);
});

function crossingWithUnequalDistance(g) {
  // Pick an actual build site covering targets headed to two different forts.
  // Choose positions for which ranking by distance traveled gives the wrong
  // answer. Towers must compare the remaining lengths of the intended roads.
  const range = getStats(g, 'archer').range;
  for (const slot of g.map.slots) {
    const options = [];
    for (const road of g.map.routes) {
      for (let distance = 8; distance < road.length; distance += 12) {
        const pos = sampleLane(road, distance);
        if (separation(pos, slot) < range - 1) {
          options.push({...pos, road, distance, remaining: road.length - distance});
        }
      }
    }
    for (const front of options) {
      const back = options.find(other => other.road.exitId !== front.road.exitId
        && front.distance + 8 < other.distance && front.remaining + 8 < other.remaining
        && separation(front, other) > 20);
      if (back) return {slot, front, back};
    }
  }
}

test('a watchtower targets the nearer destination even when another attacker has traveled farther', () => {
  const {cityId, era} = stageWithForts(3);
  const g = createGame(cityId, era, {allowedTypes: ['archer'], spacingScale: .05, healthScale: 10});
  const match = crossingWithUnequalDistance(g);
  assert.ok(match, 'two roads to different forts under one tower');
  const {slot, front, back} = match;
  const needsBoth = enemies => [front, back].every(p => enemies.some(e => e.routeId === p.road.id));
  gather(g, needsBoth);
  const approaching = g.enemies.find(e => e.routeId === front.road.id);
  const trailing = g.enemies.find(e => e.routeId === back.road.id);
  g.enemies = [trailing, approaching];
  moveTo(g, approaching, front.distance);
  moveTo(g, trailing, back.distance);
  assert.ok(build(g, slot.id, 'archer'));
  const originalHp = [trailing.hp, approaching.hp];
  tick(g, .01);
  assert.equal(trailing.hp, originalHp[0]);
  assert.ok(approaching.hp < originalHp[1]);
});
