import { CITIES, CITY_BY_ID } from './cities.mjs';
export { CITIES, CITY_BY_ID };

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

// Legacy single-map exports use the opening campaign's battlefield.
export const PATH = CITIES[0].path;
export const SLOTS = CITIES[0].slots;
export const PATH_LENGTH = CITIES[0].length;
export const positionAt = CITIES[0].positionAt;

const englishForts = [
  ['Village Stockade', 'Slinger Lookout', 'Boulder Platform', 'Watch Hut'],
  ['Rammed-Earth Wall', 'Timber Bow Tower', 'Stone Platform', 'Garrison Camp'],
  ['Frontier Gate', 'Crossbow Tower', 'Stone Thrower', 'Frontier Garrison'],
  ['Gatehouse Towers', 'Great Crossbow', 'Thunderbolt Tower', 'City Patrol'],
  ['Brick Barbican', 'Matchlock Tower', 'Gate Cannon', 'Gate Garrison'],
  ['Concrete Stronghold', 'Sentry Tower', 'Support Battery', 'Guard Post'],
];

const englishTypes = {
  archer: { name:'Watchtower', desc:'Rapid single-target fire against the enemy closest to the gate.' },
  artillery: { name:'Artillery', desc:'Slow attacks strike all enemies near the impact.' },
  barracks: { name:'Garrison', desc:'Two guards block enemies on the road and return after falling.' },
};

export function eraText(index, lang='en') {
  const era = ERAS[index];
  if (lang === 'zh') return { name:era.name, fort:era.fort, units:era.units };
  const [fort, archer, artillery, barracks] = englishForts[index];
  return { name:era.en, fort, units:{ archer, artillery, barracks } };
}

export function typeText(type, lang='en') {
  return lang === 'zh' ? TYPES[type] : { ...englishTypes[type], cost:TYPES[type].cost };
}

// Store the event and its original parameters so switching language does not
// replay an action or accidentally describe a different tower or era.
function report(g, key, values={}) {
  g.feedback = { key, ...values };
  g.message = getMessage(g);
}

export function getMessage(g, lang='en') {
  const { key, era, type, level, wave } = g.feedback;
  const zh = lang === 'zh';
  switch (key) {
    case 'ready': return zh ? '选择道路旁的地基，建好防御后开始第一波。' : 'Choose a roadside plot and build before starting the first wave.';
    case 'built': return zh ? eraText(era,lang).units[type]+'已建成。' : eraText(era,lang).units[type]+' built.';
    case 'upgraded': return zh ? eraText(era,lang).units[type]+'升至 '+level+' 级。' : eraText(era,lang).units[type]+' upgraded to level '+level+'.';
    case 'sold': return zh ? '已拆除建筑并收回部分军资。' : 'Structure sold. Part of its cost was recovered.';
    case 'era': return zh ? '进入'+eraText(era,lang).name+'，全军强化，城门修复。' : eraText(era,lang).name+' reached. Defenses strengthened and the gate repaired.';
    case 'wave': return zh ? '第 '+wave+' 波来袭。' : 'Wave '+wave+' is approaching.';
    case 'won': return zh ? '十二波尽退，'+g.map.name.zh+'守住了。' : 'All twelve waves repelled. '+g.map.name.en+' holds.';
    case 'canAdvance': return zh ? '关城守住了，可以进入下一个时代。' : 'Wave cleared. A new era is available.';
    case 'cleared': return zh ? '本波守住了，整备城防后可开始下一波。' : 'Wave cleared. Prepare the city for the next assault.';
    case 'lost': return zh ? '城门失守，再试一次不同的布防。' : 'The gate has fallen. Try a different defense.';
  }
}

const FOES = {
  raider:  { health: 1,    speed: 49, damage: 6,  reward: 4, leak: 1 },
  runner:  { health: .66,  speed: 77, damage: 4,  reward: 4, leak: 1 },
  brute:   { health: 2.15, speed: 39, damage: 11, reward: 7, leak: 2 },
  captain: { health: 5,    speed: 34, damage: 16, reward: 14, leak: 3 },
};
const foeLetter = { a:'raider', r:'runner', b:'brute', c:'captain' };

export function createGame(cityId='jinzhou') {
  const map = Object.hasOwn(CITY_BY_ID,cityId) ? CITY_BY_ID[cityId] : CITIES[0];
  const game = {
    cityId:map.id, map,
    phase: 'build', era: 0, wave: 0, gold: 120, lives: 15, maxLives: 15, kills: 0,
    time: 0, towers: [], enemies: [], shots: [], soldiers: [],
    nextId: 1, spawned: 0, waveCount: 0, spawnTimer: 0,
  };
  report(game,'ready');
  return game;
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
  const rally = g.map.slots[tower.slotId].rallyDistance;
  for (let i = 0; i < 2; i++) {
    const distance = rally + (i === 0 ? -8 : 8);
    const p = g.map.positionAt(distance), next = g.map.positionAt(distance+1);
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
  const slot = g.map.slots[slotId];
  if (!canEdit(g) || !slot || slot.id !== slotId || !Object.hasOwn(TYPES, type)) return false;
  if (g.towers.some(t => t.slotId === slotId) || g.gold < TYPES[type].cost) return false;
  g.gold -= TYPES[type].cost;
  const tower = { slotId, type, x:slot.x, y:slot.y, level:1, range:rangeFor(type,1), spent:TYPES[type].cost, cooldown:0 };
  g.towers.push(tower);
  if (type === 'barracks') stationGuards(g,tower);
  report(g,'built',{era:g.era,type});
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
  report(g,'upgraded',{era:g.era,type:tower.type,level:tower.level});
  return true;
}

export function sell(g, slotId) {
  const tower = g.towers.find(t => t.slotId === slotId);
  if (!canEdit(g) || !tower) return false;
  g.gold += Math.floor(tower.spent*.7);
  g.towers = g.towers.filter(t => t !== tower);
  g.soldiers = g.soldiers.filter(s => s.slotId !== slotId);
  report(g,'sold');
  return true;
}

export function advanceEra(g) {
  if (!eraReady(g)) return false;
  g.era++;
  g.lives = Math.min(g.maxLives,g.lives+2);
  for (const t of g.towers) if (t.type === 'barracks') refreshGuards(g,t);
  report(g,'era',{era:g.era});
  return true;
}

export function startWave(g) {
  if (g.phase !== 'build' || g.wave >= TOTAL_WAVES) return false;
  advanceEra(g);
  g.phase = 'wave';
  g.wave++;
  g.spawned = 0;
  g.waveCount = g.map.waves[g.wave-1][0].length;
  g.spawnTimer = .2;
  report(g,'wave',{wave:g.wave});
  return true;
}

function spawn(g, letter) {
  const kind = foeLetter[letter], def = FOES[kind];
  const maxHp = Math.round(30 * 1.266**(g.wave-1) * def.health);
  g.enemies.push({ id:g.nextId++, kind, ...g.map.positionAt(0), distance:0, hp:maxHp, maxHp,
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
      if (e.distance >= g.map.length) {
        g.lives = Math.max(0,g.lives-FOES[e.kind].leak);
        continue;
      }
      Object.assign(e,g.map.positionAt(e.distance));
    }
    survivors.push(e);
  }
  g.enemies = survivors;
}

function finishWave(g) {
  if (g.wave === TOTAL_WAVES) {
    g.phase = 'won';
    report(g,'won');
  } else {
    g.phase = 'build';
    g.gold += 17 + g.wave;
    report(g,eraReady(g) ? 'canAdvance' : 'cleared');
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
  const [plan, spacing] = g.map.waves[g.wave-1];
  g.spawnTimer -= dt;
  if (g.spawned < plan.length && g.spawnTimer <= 0) {
    spawn(g,plan[g.spawned++]);
    g.spawnTimer += spacing;
    if (g.map.groupSize && g.spawned % g.map.groupSize === 0) g.spawnTimer += g.map.groupRest;
  }
  towersAct(g,dt);
  const blocked = troopsAct(g,dt);
  march(g,dt,blocked);
  if (g.lives <= 0) {
    g.phase = 'lost';
    report(g,'lost');
  } else if (g.spawned === plan.length && g.enemies.length === 0) finishWave(g);
}

export function tick(g, dt) {
  if (!Number.isFinite(dt) || dt <= 0 || g.phase !== 'wave') return;
  // A bounded step keeps blocker collisions stable at every presentation speed.
  for (let remaining = dt; remaining > 1e-9 && g.phase === 'wave'; remaining -= .05) {
    step(g,Math.min(.05,remaining));
  }
}
