/** All distances are game-world units and all times are simulation seconds. */
export const WORLD = { width: 1000, height: 600 };
export const TOTAL_WAVES = 12;
export const ERAS = [
  { name: '远古', en: 'Prehistory', fort: '聚落木栅', units: { archer: '投石望台', artillery: '滚石台', barracks: '守夜草庐' } },
  { name: '商周', en: 'Shang–Zhou', fort: '夯土城垣', units: { archer: '木楼弓手', artillery: '擂石台', barracks: '戍卫营' } },
  { name: '秦汉', en: 'Qin–Han', fort: '边塞关城', units: { archer: '劲弩楼', artillery: '抛石台', barracks: '边郡戍营' } },
  { name: '唐宋', en: 'Tang–Song', fort: '重楼城门', units: { archer: '神臂弩台', artillery: '霹雳砲台', barracks: '巡城营' } },
  { name: '明清', en: 'Ming–Qing', fort: '砖石瓮城', units: { archer: '鸟铳楼', artillery: '城防炮台', barracks: '城门兵营' } },
  { name: '现代', en: 'Modern', fort: '钢筋混凝土堡', units: { archer: '警戒哨塔', artillery: '支援炮塔', barracks: '驻防哨所' } },
];
export const TYPES = {
  archer: { name: '哨塔', cost: 45, desc: '快速单体攻击，优先拦截最靠前的敌人。' },
  artillery: { name: '重塔', cost: 70, desc: '攻击较慢，一击可命中一群敌人。' },
  barracks: { name: '兵营', cost: 55, desc: '派出两名守军在路上拦敌，倒下后会重新集结。' },
};

const controlPoints = [
  [0,345],[120,345],[207,298],[222,190],[287,156],[385,166],[421,231],
  [404,349],[430,411],[520,445],[632,428],[674,374],[655,269],[685,195],
  [774,174],[825,211],[842,272],[897,285],[935,285],
];

function curve(a, b, c, d, t) {
  return 0.5 * (2 * b + (-a + c) * t + (2*a - 5*b + 4*c - d) * t*t + (-a + 3*b - 3*c + d) * t*t*t);
}

export const PATH = [];
for (let i = 0; i < controlPoints.length - 1; i++) {
  const a = controlPoints[Math.max(0, i-1)], b = controlPoints[i];
  const c = controlPoints[i+1], d = controlPoints[Math.min(controlPoints.length-1, i+2)];
  for (let j = 0; j < 10; j++) {
    const t = j / 10;
    PATH.push({ x: curve(a[0],b[0],c[0],d[0],t), y: curve(a[1],b[1],c[1],d[1],t) });
  }
}
PATH.push({ x: 935, y: 285 });
const cumulative = [0];
for (let i = 1; i < PATH.length; i++) {
  cumulative.push(cumulative[i-1] + Math.hypot(PATH[i].x-PATH[i-1].x, PATH[i].y-PATH[i-1].y));
}
export const PATH_LENGTH = cumulative.at(-1);

export function positionAt(distance) {
  if (distance <= 0) return { ...PATH[0] };
  if (distance >= PATH_LENGTH) return { ...PATH.at(-1) };
  let lo = 0, hi = PATH.length-1;
  while (hi-lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid] <= distance) lo = mid;
    else hi = mid;
  }
  const t = (distance-cumulative[lo]) / (cumulative[hi]-cumulative[lo]);
  return { x: PATH[lo].x + t*(PATH[hi].x-PATH[lo].x), y: PATH[lo].y + t*(PATH[hi].y-PATH[lo].y) };
}

export const SLOTS = [
  [132,272],[285,232],[344,99],[331,327],[482,279],
  [487,373],[569,505],[603,351],[743,260],[789,108],
].map(([x,y],id) => {
  let nearest = 0;
  for (let i = 1; i < PATH.length; i++) {
    if ((PATH[i].x-x)**2 + (PATH[i].y-y)**2 < (PATH[nearest].x-x)**2 + (PATH[nearest].y-y)**2) nearest = i;
  }
  return { id, x, y, rallyDistance: cumulative[nearest] };
});

const FOES = {
  raider:  { health: 1,    speed: 49, damage: 6,  reward: 4, leak: 1 },
  runner:  { health: .66,  speed: 77, damage: 4,  reward: 4, leak: 1 },
  brute:   { health: 2.15, speed: 39, damage: 11, reward: 7, leak: 2 },
  captain: { health: 5,    speed: 34, damage: 16, reward: 14, leak: 3 },
};
// Authored waves alternate a new threat with a tougher mixed wave for that era.
const WAVE_PLANS = [
  ['aaaaaaa', 1.80], ['aarraaarra', 1.50],
  ['rraarraarrar', 1.25], ['aabraarbaara', 1.25],
  ['rrarraarrbrrar', 1.02], ['aabaarbraabarc', 1.15],
  ['brarrbarrrbarrb', 1.04], ['aarbrarbbraarrac', 1.03],
  ['rrrbarrrbarrrbaar', .85], ['abbarrrabbarrabrac', .96],
  ['rrbrrbarrbarrbbrrra', .83], ['abrrbarbcrrabbrarrbac', .95],
];
const foeLetter = { a:'raider', r:'runner', b:'brute', c:'captain' };

export function createGame() {
  return {
    phase: 'build', era: 0, wave: 0, gold: 120, lives: 15, maxLives: 15, kills: 0,
    time: 0, towers: [], enemies: [], shots: [], soldiers: [], message: '在道路旁选择地基，建好防御后开始第一波。',
    nextId: 1, spawned: 0, waveCount: 0, spawnTimer: 0,
  };
}

function eraReady(g) {
  return g.phase === 'build' && g.era < ERAS.length-1 && g.wave >= 2*(g.era+1);
}

function towerPower(g, t) {
  return (1 + g.era * .34) * (1 + (t.level - 1) * .63);
}

function rangeFor(type, level) {
  return ({ archer: 137, artillery: 129, barracks: 84 })[type] + (level-1) * (type === 'barracks' ? 0 : 8);
}

function improvementCost(t) {
  if (!t || t.level >= 3) return null;
  return Math.round(TYPES[t.type].cost * (t.level === 1 ? .9 : 1.42));
}

export function getOptions(g, slotId) {
  const t = g.towers.find(tower => tower.slotId === slotId);
  return { build: { archer:TYPES.archer.cost, artillery:TYPES.artillery.cost, barracks:TYPES.barracks.cost },
    upgradeCost: improvementCost(t), sellValue: t ? Math.floor(t.spent*.7) : 0, eraReady: eraReady(g) };
}

function canEdit(g) {
  return g.phase === 'build' || g.phase === 'wave';
}

function guardStats(g, tower) { return Math.round(47 * towerPower(g, tower)); }

function stationGuards(g, tower) {
  const rally = SLOTS[tower.slotId].rallyDistance;
  for (let i = 0; i < 2; i++) {
    const distance = rally + (i === 0 ? -8 : 8);
    const p = positionAt(distance), next = positionAt(distance+1);
    const length = Math.hypot(next.x-p.x,next.y-p.y) || 1;
    const offset = i === 0 ? -7 : 7;
    const maxHp = guardStats(g, tower);
    g.soldiers.push({ id:g.nextId++, slotId:tower.slotId, distance,
      x:p.x-(next.y-p.y)*offset/length, y:p.y+(next.x-p.x)*offset/length,
      hp:maxHp, maxHp, enemyId:null, cooldown:0, respawn:0 });
  }
}

function refreshGuards(g, tower) {
  for (const guard of g.soldiers) {
    if (guard.slotId !== tower.slotId) continue;
    const healthFraction = guard.hp / guard.maxHp;
    guard.maxHp = guardStats(g, tower);
    guard.hp = guard.maxHp * healthFraction;
  }
}

export function build(g, slotId, type) {
  const slot = SLOTS[slotId];
  if (!canEdit(g) || !slot || slot.id !== slotId || !Object.hasOwn(TYPES, type)) return false;
  if (g.towers.some(t => t.slotId === slotId) || g.gold < TYPES[type].cost) return false;
  g.gold -= TYPES[type].cost;
  const tower = { slotId, type, x:slot.x, y:slot.y, level:1, range:rangeFor(type,1), spent:TYPES[type].cost, cooldown:0 };
  g.towers.push(tower);
  if (type === 'barracks') stationGuards(g,tower);
  g.message = ERAS[g.era].units[type] + '已建成。';
  return true;
}

export function upgrade(g, slotId) {
  const tower = g.towers.find(t => t.slotId === slotId);
  const cost = improvementCost(tower);
  if (!canEdit(g) || cost === null || g.gold < cost) return false;
  g.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.range = rangeFor(tower.type,tower.level);
  if (tower.type === 'barracks') refreshGuards(g,tower);
  g.message = ERAS[g.era].units[tower.type] + '升至 ' + tower.level + ' 级。';
  return true;
}

export function sell(g, slotId) {
  const tower = g.towers.find(t => t.slotId === slotId);
  if (!canEdit(g) || !tower) return false;
  g.gold += Math.floor(tower.spent*.7);
  g.towers = g.towers.filter(t => t !== tower);
  g.soldiers = g.soldiers.filter(s => s.slotId !== slotId);
  g.message = '已拆除建筑并收回部分铜钱。';
  return true;
}

export function advanceEra(g) {
  if (!eraReady(g)) return false;
  g.era++;
  g.lives = Math.min(g.maxLives,g.lives+2);
  for (const t of g.towers) if (t.type === 'barracks') refreshGuards(g,t);
  g.message = '进入' + ERAS[g.era].name + '，全军强化，关门修复。';
  return true;
}

export function startWave(g) {
  if (g.phase !== 'build' || g.wave >= TOTAL_WAVES) return false;
  advanceEra(g);
  g.phase = 'wave';
  g.wave++;
  g.spawned = 0;
  g.waveCount = WAVE_PLANS[g.wave-1][0].length;
  g.spawnTimer = .2;
  g.message = '第 ' + g.wave + ' 波来袭。';
  return true;
}

function spawn(g, letter) {
  const kind = foeLetter[letter], def = FOES[kind];
  const maxHp = Math.round(30 * 1.266**(g.wave-1) * def.health);
  g.enemies.push({ id:g.nextId++, kind, ...positionAt(0), distance:0, hp:maxHp, maxHp,
    speed:def.speed, damage:def.damage*(1+.19*(g.wave-1)), cooldown:0 });
}

function fire(g, tower, enemy) {
  const splash = tower.type === 'artillery';
  const damage = (splash ? 18 : 10) * towerPower(g,tower);
  if (splash) {
    for (const e of g.enemies) {
      if ((e.x-enemy.x)**2+(e.y-enemy.y)**2 <= 54**2) e.hp -= damage;
    }
  } else enemy.hp -= damage;
  const life = splash ? .32 : .17;
  g.shots.push({ type:tower.type, fromX:tower.x, fromY:tower.y-10, toX:enemy.x, toY:enemy.y, life, maxLife:life });
  tower.cooldown = splash ? 2.25 : .84;
}

function towersAct(g, dt) {
  for (const t of g.towers) {
    if (t.type === 'barracks') continue;
    t.cooldown = Math.max(0,t.cooldown-dt);
    if (t.cooldown > 0) continue;
    let target = null;
    for (const e of g.enemies) {
      if (e.hp <= 0 || (e.x-t.x)**2+(e.y-t.y)**2 > t.range**2) continue;
      if (!target || e.distance > target.distance) target = e;
    }
    if (target) fire(g,t,target);
  }
}

function troopsAct(g, dt) {
  const blocked = new Set();
  // Release dead opponents before assigning guards, including enemies just hit by a tower.
  for (const s of g.soldiers) {
    if (s.enemyId !== null && !g.enemies.some(e => e.id === s.enemyId && e.hp > 0)) s.enemyId = null;
    if (s.hp > 0 && s.enemyId !== null) blocked.add(s.enemyId);
  }
  for (const s of g.soldiers) {
    if (s.hp <= 0) {
      s.respawn -= dt;
      if (s.respawn > 0) continue;
      s.hp = s.maxHp;
    }
    s.cooldown = Math.max(0,s.cooldown-dt);
    let enemy = g.enemies.find(e => e.id === s.enemyId);
    if (!enemy) {
      enemy = g.enemies.find(e => e.hp > 0 && !blocked.has(e.id) && Math.abs(e.distance-s.distance) <= 12);
      if (!enemy) continue;
      s.enemyId = enemy.id;
      blocked.add(enemy.id);
    }
    if (s.cooldown <= 0) {
      const tower = g.towers.find(t => t.slotId === s.slotId);
      enemy.hp -= 6 * towerPower(g,tower);
      s.cooldown = .93;
    }
    if (enemy.hp > 0 && enemy.cooldown <= 0) {
      s.hp = Math.max(0,s.hp-enemy.damage);
      enemy.cooldown = 1.15;
      if (s.hp === 0) {
        s.respawn = 5;
        s.enemyId = null;
        blocked.delete(enemy.id);
      }
    }
  }
  return blocked;
}

function march(g, dt, blocked) {
  const survivors = [];
  for (const e of g.enemies) {
    if (e.hp <= 0) {
      g.kills++;
      g.gold += FOES[e.kind].reward;
      continue;
    }
    e.cooldown = Math.max(0,e.cooldown-dt);
    if (!blocked.has(e.id)) {
      e.distance += e.speed*dt;
      if (e.distance >= PATH_LENGTH) {
        g.lives = Math.max(0,g.lives-FOES[e.kind].leak);
        continue;
      }
      Object.assign(e,positionAt(e.distance));
    }
    survivors.push(e);
  }
  g.enemies = survivors;
}

function finishWave(g) {
  if (g.wave === TOTAL_WAVES) {
    g.phase = 'won';
    g.message = '十二波尽退，关城守住了。';
  } else {
    g.phase = 'build';
    g.gold += 17 + g.wave;
    g.message = eraReady(g) ? '关城守住了，可以进入下一个时代。' : '本波守住了，整备城防后可开始下一波。';
  }
  g.shots.length = 0;
  for (const s of g.soldiers) {
    s.hp = s.maxHp;
    s.respawn = 0;
    s.cooldown = 0;
    s.enemyId = null;
  }
  for (const t of g.towers) t.cooldown = 0;
}

function step(g, dt) {
  g.time += dt;
  for (const p of g.shots) p.life -= dt;
  g.shots = g.shots.filter(p => p.life > 0);
  const [plan, spacing] = WAVE_PLANS[g.wave-1];
  g.spawnTimer -= dt;
  if (g.spawned < plan.length && g.spawnTimer <= 0) {
    spawn(g,plan[g.spawned++]);
    g.spawnTimer += spacing;
  }
  towersAct(g,dt);
  const blocked = troopsAct(g,dt);
  march(g,dt,blocked);
  if (g.lives <= 0) {
    g.phase = 'lost';
    g.message = '关门失守，再试一次不同的布防。';
  } else if (g.spawned === plan.length && g.enemies.length === 0) finishWave(g);
}

export function tick(g, dt) {
  if (!Number.isFinite(dt) || dt <= 0 || g.phase !== 'wave') return;
  // A bounded step keeps blocker collisions stable at every presentation speed.
  for (let remaining = dt; remaining > 1e-9 && g.phase === 'wave'; remaining -= .05) {
    step(g,Math.min(.05,remaining));
  }
}
