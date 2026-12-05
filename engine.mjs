import { CITIES, CITY_BY_ID } from './cities.mjs';
export { CITIES, CITY_BY_ID };

/** All distances are game-world units and all times are simulation seconds. */
export const WORLD = { width: 1000, height: 600 };
export const ERAS = [
  { name: '远古', en: 'Prehistory', fort: '聚落木栅', units: { archer: '投石望台', artillery: '滚石台', barracks: '守夜草庐', fire:'篝火台', frost:'冷泉台', drum:'石鼓台', stable:'牧骑营' } },
  { name: '商周', en: 'Shang–Zhou', fort: '夯土城垣', units: { archer: '木楼弓手', artillery: '擂石台', barracks: '戍卫营', fire:'燎火台', frost:'雾泉台', drum:'铜鼓楼', stable:'驯马营' } },
  { name: '秦汉', en: 'Qin–Han', fort: '边塞关城', units: { archer: '劲弩楼', artillery: '抛石台', barracks: '边郡戍营', fire:'烽火台', frost:'寒泉楼', drum:'塞上鼓楼', stable:'边塞骑营' } },
  { name: '唐宋', en: 'Tang–Song', fort: '重楼城门', units: { archer: '神臂弩台', artillery: '霹雳砲台', barracks: '巡城营', fire:'流火楼', frost:'云雾台', drum:'军乐鼓楼', stable:'巡骑营' } },
  { name: '明清', en: 'Ming–Qing', fort: '砖石瓮城', units: { archer: '鸟铳楼', artillery: '城防炮台', barracks: '城门兵营', fire:'赤焰楼', frost:'霜华台', drum:'城门鼓楼', stable:'巡城马营' } },
  { name: '现代', en: 'Modern', fort: '钢筋混凝土堡', units: { archer: '警戒哨塔', artillery: '支援炮塔', barracks: '驻防哨所', fire:'赤焰哨塔', frost:'冰雾哨塔', drum:'节律中继站', stable:'骑巡站' } },
];
export const TYPES = {
  archer: { name: '哨塔', cost: 45, desc: '快速单体攻击，优先拦截最靠前的敌人。' },
  artillery: { name: '重塔', cost: 70, desc: '攻击较慢，一击可命中一群敌人。' },
  barracks: { name: '兵营', cost: 55, desc: '派出两名守军在路上拦敌，倒下后会重新集结。' },
  fire: { name:'火攻台', cost:65, desc:'优先点燃尚未着火的敌人，造成持续伤害。' },
  frost: { name:'寒雾台', cost:55, desc:'优先为尚未减速的目标附加短时减速。' },
  drum: { name:'战鼓台', cost:50, desc:'加快范围内远程建筑的攻击速度，多个鼓台取最高加成。' },
  stable: { name:'骑营', cost:70, desc:'派出一名骑兵，拦截范围更广，单次攻击更强。' },
};

// Legacy single-map exports use the opening campaign's battlefield.
export const PATH = CITIES[0].path;
export const SLOTS = CITIES[0].slots;
export const PATH_LENGTH = CITIES[0].length;
export const positionAt = CITIES[0].positionAt;

const englishForts = [
  ['Village Stockade', 'Slinger Lookout', 'Boulder Platform', 'Watch Hut', 'Hearth Beacon', 'Cold Spring', 'Stone Drum', 'Pasture Riders'],
  ['Rammed-Earth Wall', 'Timber Bow Tower', 'Stone Platform', 'Garrison Camp', 'Ember Beacon', 'Mist Spring', 'Bronze Drum', 'Horse Camp'],
  ['Frontier Gate', 'Crossbow Tower', 'Stone Thrower', 'Frontier Garrison', 'Frontier Brazier', 'Chill Spring', 'Frontier Drum', 'Frontier Riders'],
  ['Gatehouse Towers', 'Great Crossbow', 'Thunderbolt Tower', 'City Patrol', 'Cinder Tower', 'Cloudmist Tower', 'Marching Drum', 'Patrol Stables'],
  ['Brick Barbican', 'Matchlock Tower', 'Gate Cannon', 'Gate Garrison', 'Vermilion Beacon', 'Frost Pavilion', 'Gate Drum', 'City Stables'],
  ['Concrete Stronghold', 'Sentry Tower', 'Support Battery', 'Guard Post', 'Ember Watch', 'Frost Watch', 'Rhythm Relay', 'Mounted Patrol'],
];

const englishTypes = {
  archer: { name:'Watchtower', desc:'Rapid single-target fire against the enemy closest to the gate.' },
  artillery: { name:'Artillery', desc:'Slow attacks strike all enemies near the impact.' },
  barracks: { name:'Garrison', desc:'Two guards block enemies on the road and return after falling.' },
  fire: { name:'Fire Tower', desc:'Ignites enemies for damage over time. Favors targets that are not burning.' },
  frost: { name:'Frost Tower', desc:'Slows enemies briefly. Favors targets that are moving at full speed.' },
  drum: { name:'War Drum', desc:'Speeds up nearby ranged towers. Only the strongest drum applies.' },
  stable: { name:'Cavalry Camp', desc:'One rider intercepts from farther away and lands heavier blows.' },
};

export function eraText(index, lang='en') {
  const era = ERAS[index];
  if (lang === 'zh') return { name:era.name, fort:era.fort, units:era.units };
  const [fort, archer, artillery, barracks, fire, frost, drum, stable] = englishForts[index];
  return { name:era.en, fort, units:{ archer, artillery, barracks, fire, frost, drum, stable } };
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
  const { key, era, type, level } = g.feedback;
  const zh = lang === 'zh';
  switch (key) {
    case 'ready': return zh ? '选择道路旁的地基，布防后开启守城。' : 'Choose a roadside plot and build before starting the defense.';
    case 'built': return zh ? eraText(era,lang).units[type]+'已建成。' : eraText(era,lang).units[type]+' built.';
    case 'upgraded': return zh ? eraText(era,lang).units[type]+'升至 '+level+' 级。' : eraText(era,lang).units[type]+' upgraded to level '+level+'.';
    case 'sold': return zh ? '已拆除建筑并收回部分军资。' : 'Structure sold. Part of its cost was recovered.';
    case 'era': return zh ? '进入'+eraText(era,lang).name+'，全军强化，城门修复。' : eraText(era,lang).name+' reached. Defenses strengthened and the gate repaired.';
    case 'started': return zh ? '敌军已出发。击退来敌，随时补建防御。' : 'The enemy is on the march. Spend each bounty on defenses as you fight.';
    case 'won': return zh ? '全线守住，'+g.map.name.zh+'守城成功。' : 'The last attackers are gone. '+g.map.name.en+' holds.';
    case 'lost': return zh ? '城门失守，再试一次不同的布防。' : 'The gate has fallen. Try a different defense.';
  }
}

const FOES = {
  raider:  { health: 1,    speed: 49, damage: 6,  reward: 6, leak: 1 },
  runner:  { health: .66,  speed: 77, damage: 4,  reward: 6, leak: 1 },
  brute:   { health: 2.15, speed: 39, damage: 11, reward: 9, leak: 2 },
  captain: { health: 5,    speed: 34, damage: 16, reward: 17, leak: 3 },
};
const foeLetter = { a:'raider', r:'runner', b:'brute', c:'captain' };

// The encounter score is a continuous arrival timetable. Road traffic, combat
// cooldowns, health, and status effects continue across every era boundary.
function composeTimeline(city) {
  const arrivals = [], eraStarts = [0];
  let at = .2;
  for (const [part,[line,spacing]] of city.waves.entries()) {
    const era = Math.floor(part/2);
    if (eraStarts[era] === undefined) eraStarts[era] = at;
    for (const [index,letter] of Array.from(line).entries()) {
      arrivals.push({ at,era,kind:foeLetter[letter] });
      at += spacing;
      if (city.groupSize && (index+1) % city.groupSize === 0) at += city.groupRest;
    }
  }
  const lastArrival = arrivals.at(-1).at;
  return { arrivals,eraStarts,lastArrival };
}

const timelines = new Map(CITIES.map(city=>[city.id,composeTimeline(city)]));

export function eraProgress(g) {
  const timeline = timelines.get(g.cityId);
  const start = timeline.eraStarts[g.era];
  const end = timeline.eraStarts[g.era+1] ?? timeline.lastArrival;
  const duration = end-start;
  const elapsed = Math.max(0,Math.min(duration,g.time-start));
  return { elapsed,duration,remaining:duration-elapsed,fraction:elapsed/duration };
}

export function createGame(cityId='jinzhou') {
  const map = Object.hasOwn(CITY_BY_ID,cityId) ? CITY_BY_ID[cityId] : CITIES[0];
  const game = {
    cityId:map.id, map,
    phase: 'build', era: 0, gold: 120, lives: 15, maxLives: 15, kills: 0,
    time: 0, towers: [], enemies: [], shots: [], soldiers: [], rewards: [],
    nextId: 1, spawned: 0, totalEnemies:timelines.get(map.id).arrivals.length,
    campaignDuration:timelines.get(map.id).lastArrival, spawnTimer: .2,
  };
  report(game,'ready');
  return game;
}

const combatProfiles = {
  archer: { role:'ranged', range:137, rangeGrowth:8, damage:10, interval:.84 },
  artillery: { role:'ranged', range:129, rangeGrowth:8, damage:18, interval:2.25, splash:54 },
  barracks: { role:'troop', range:84, rangeGrowth:0, damage:6, interval:.93, troops:2, troopHp:47, intercept:12, respawn:5 },
  fire: { role:'ranged', range:120, rangeGrowth:8, damage:4, interval:1.16, burnDps:6.5, burnDuration:3.2 },
  frost: { role:'ranged', range:126, rangeGrowth:8, damage:5, interval:1.15, slowDuration:2.4 },
  drum: { role:'support', range:158, rangeGrowth:12 },
  stable: { role:'troop', range:90, rangeGrowth:0, damage:17, interval:1.07, troops:1, troopHp:98, intercept:30, respawn:7 },
};

const buildPrices = Object.fromEntries(Object.entries(TYPES).map(([type,entry])=>[type,entry.cost]));

function rangeFor(type, level) {
  const profile = combatProfiles[type];
  return profile.range + profile.rangeGrowth * (level-1);
}

function drumPercent(era,level) {
  return 20 + 7*(level-1) + era;
}

function nearbyBoost(g,slot) {
  if (!slot) return 0;
  let strongest = 0;
  for (const tower of g.towers) {
    if (tower.type !== 'drum') continue;
    if (Math.hypot(tower.x-slot.x,tower.y-slot.y) <= rangeFor('drum',tower.level)) {
      strongest = Math.max(strongest,drumPercent(g.era,tower.level));
    }
  }
  return strongest;
}

// Previews, tooltips and actual combat all share these formulas. Intervals
// are seconds per attack. Percentages are percentage points (20 means 20%).
export function getStats(g,type,level=1,slotId=null) {
  const base = combatProfiles[type];
  const stats = { range:rangeFor(type,level) };
  if (base.role === 'support') return { ...stats,drumPercent:drumPercent(g.era,level) };
  const power = (1+g.era*.34)*(1+(level-1)*.63);
  stats.damage = base.damage*power;
  const boost = base.role === 'ranged' ? nearbyBoost(g,g.map.slots[slotId]) : 0;
  stats.interval = base.interval/(1+boost/100);
  if (base.role === 'ranged') stats.boostPercent = boost;
  if (base.splash) stats.splash = base.splash;
  if (base.burnDps) {
    stats.burnDps = base.burnDps*power;
    stats.burnDuration = base.burnDuration;
  }
  if (base.slowDuration) {
    stats.slowPercent = 32 + 6*(level-1) + 2*g.era;
    stats.slowDuration = base.slowDuration;
  }
  if (base.role === 'troop') {
    stats.troops = base.troops;
    stats.troopHp = Math.round(base.troopHp*power);
    stats.intercept = base.intercept;
    stats.respawn = base.respawn;
  }
  return stats;
}

const statLabels = {
  damage: ['Hit damage','单次伤害'], interval:['Attack interval','攻击间隔'], range:['Range','范围'],
  splash:['Blast radius','溅射半径'], burnDps:['Burn / second','每秒灼伤'], burnDuration:['Burn time','灼烧时间'],
  slowPercent:['Slow','减速'], slowDuration:['Slow time','减速时间'], drumPercent:['Attack speed bonus','攻速加成'],
  troops:['Defenders','守军数量'], troopHp:['HP per defender','单兵生命'], intercept:['Intercept reach','拦截距离'],
  respawn:['Return time','重新集结'], boostPercent:['Drum bonus','战鼓加成'],
};
const secondsKeys = new Set(['interval','burnDuration','slowDuration','respawn']);
const percentKeys = new Set(['slowPercent','drumPercent','boostPercent']);

export function statRows(g,type,level=1,slotId=null,lang='en') {
  const stats = getStats(g,type,level,slotId);
  const rows = [];
  for (const [key,labels] of Object.entries(statLabels)) {
    // Troops intercept on the road at their rally point. The plot has no circular attack area.
    if (key === 'range' && stats.troops) continue;
    if (stats[key] === undefined || (key === 'boostPercent' && !stats[key])) continue;
    const suffix = secondsKeys.has(key) ? (lang==='zh' ? ' 秒' : ' s') : percentKeys.has(key) ? '%' : '';
    const prefix = key === 'boostPercent' || key === 'drumPercent' ? '+' : '';
    rows.push({ key,label:labels[lang==='zh' ? 1 : 0],value:prefix+Number(stats[key].toFixed(2))+suffix });
  }
  return rows;
}

function refreshTowers(g) {
  for (const tower of g.towers) {
    const previous = tower.stats;
    tower.stats = getStats(g,tower.type,tower.level,tower.slotId);
    tower.range = tower.stats.range;
    tower.boost = (tower.stats.boostPercent ?? 0)/100;
    if (previous?.interval) tower.cooldown *= tower.stats.interval/previous.interval;
  }
}

function improvementCost(t) {
  if (!t || t.level >= 3) return null;
  return Math.round(TYPES[t.type].cost * (t.level === 1 ? .9 : 1.42));
}

export function getOptions(g, slotId) {
  const t = g.towers.find(tower => tower.slotId === slotId);
  return { build: { ...buildPrices },
    upgradeCost: improvementCost(t), sellValue: t ? Math.floor(t.spent*.7) : 0 };
}

function canEdit(g) {
  return g.phase === 'build' || g.phase === 'wave';
}

export function guardDistances(slot,type) {
  if (!slot) return [];
  if (type === 'stable') return [slot.rallyDistance];
  if (type === 'barracks') return [slot.rallyDistance-8, slot.rallyDistance+8];
  return [];
}

function stationGuards(g, tower) {
  const mounted = tower.type === 'stable';
  const positions = guardDistances(g.map.slots[tower.slotId],tower.type);
  for (const [i,distance] of positions.entries()) {
    const p = g.map.positionAt(distance), next = g.map.positionAt(distance+1);
    const length = Math.hypot(next.x-p.x,next.y-p.y) || 1;
    const offset = i === 0 ? -7 : 7;
    const maxHp = tower.stats.troopHp;
    const x = p.x-(next.y-p.y)*offset/length, y = p.y+(next.x-p.x)*offset/length;
    g.soldiers.push({ id:g.nextId++, slotId:tower.slotId, distance,
      kind:mounted ? 'mounted' : 'foot', x, y, rallyX:x, rallyY:y,
      hp:maxHp, maxHp, enemyId:null, cooldown:0, respawn:0 });
  }
}

function refreshGuards(g, tower) {
  for (const guard of g.soldiers) {
    if (guard.slotId !== tower.slotId) continue;
    const healthFraction = guard.hp / guard.maxHp;
    guard.maxHp = tower.stats.troopHp;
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
  refreshTowers(g);
  if (tower.stats.troops) stationGuards(g,tower);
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
  refreshTowers(g);
  if (tower.stats.troops) refreshGuards(g,tower);
  report(g,'upgraded',{era:g.era,type:tower.type,level:tower.level});
  return true;
}

export function sell(g, slotId) {
  const tower = g.towers.find(t => t.slotId === slotId);
  if (!canEdit(g) || !tower) return false;
  g.gold += Math.floor(tower.spent*.7);
  g.towers = g.towers.filter(t => t !== tower);
  g.soldiers = g.soldiers.filter(s => s.slotId !== slotId);
  refreshTowers(g);
  report(g,'sold');
  return true;
}

function enterEra(g,era) {
  g.era = era;
  g.lives = Math.min(g.maxLives,g.lives+2);
  refreshTowers(g);
  for (const t of g.towers) if (t.stats.troops) refreshGuards(g,t);
  report(g,'era',{era});
}

export function startCampaign(g) {
  if (g.phase !== 'build') return false;
  g.phase = 'wave';
  report(g,'started');
  return true;
}

function spawn(g,kind) {
  const def = FOES[kind];
  const strength = 11*g.spawned/(g.totalEnemies-1);
  const maxHp = Math.round(30 * 1.25**strength * def.health);
  g.enemies.push({ id:g.nextId++, kind, ...g.map.positionAt(0), distance:0, hp:maxHp, maxHp,
    speed:def.speed, damage:def.damage*(1+.19*strength), cooldown:0,
    burnTime:0, burnDps:0, slowTime:0, slowFraction:0 });
}

function fire(g, tower, enemy) {
  const stats = tower.stats;
  if (stats.splash) {
    for (const e of g.enemies) {
      if ((e.x-enemy.x)**2+(e.y-enemy.y)**2 <= stats.splash**2) e.hp -= stats.damage;
    }
  } else enemy.hp -= stats.damage;
  if (stats.burnDps && (!enemy.burnTime || stats.burnDps >= enemy.burnDps)) {
    enemy.burnDps = stats.burnDps;
    enemy.burnTime = stats.burnDuration;
  }
  if (stats.slowPercent && (!enemy.slowTime || stats.slowPercent/100 >= enemy.slowFraction)) {
    enemy.slowFraction = stats.slowPercent/100;
    enemy.slowTime = stats.slowDuration;
  }
  const life = stats.splash ? .32 : .17;
  g.shots.push({ type:tower.type, fromX:tower.x, fromY:tower.y-10, toX:enemy.x, toY:enemy.y, life, maxLife:life });
  tower.cooldown = stats.interval;
}

function towersAct(g, dt) {
  for (const t of g.towers) {
    if (combatProfiles[t.type].role !== 'ranged') continue;
    t.cooldown = Math.max(0,t.cooldown-dt);
    if (t.cooldown > 0) continue;
    let target = null, best = -Infinity;
    for (const e of g.enemies) {
      if (e.hp <= 0 || (e.x-t.x)**2+(e.y-t.y)**2 > t.range**2) continue;
      // Elemental towers spread their effect before refreshing affected enemies.
      const fresh = (t.type === 'fire' && !e.burnTime) || (t.type === 'frost' && !e.slowTime);
      const score = e.distance+(fresh ? g.map.length : 0);
      if (score > best) {
        target=e;
        best=score;
      }
    }
    if (target) fire(g,t,target);
  }
}

function moveRider(s,enemy,dt) {
  if (s.kind !== 'mounted') return;
  const tx = enemy ? enemy.x+5 : s.rallyX, ty = enemy ? enemy.y+4 : s.rallyY;
  const speed = Math.min(1,dt*7);
  s.x += (tx-s.x)*speed;
  s.y += (ty-s.y)*speed;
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
    const tower = g.towers.find(t => t.slotId === s.slotId);
    const stats = tower.stats;
    let enemy = g.enemies.find(e => e.id === s.enemyId);
    if (!enemy) {
      enemy = g.enemies.find(e => e.hp > 0 && !blocked.has(e.id) && Math.abs(e.distance-s.distance) <= stats.intercept);
      if (!enemy) {
        moveRider(s,null,dt);
        continue;
      }
      s.enemyId = enemy.id;
      blocked.add(enemy.id);
    }
    moveRider(s,enemy,dt);
    if (s.cooldown <= 0) {
      enemy.hp -= stats.damage;
      s.cooldown = stats.interval;
    }
    if (enemy.hp > 0 && enemy.cooldown <= 0) {
      s.hp = Math.max(0,s.hp-enemy.damage);
      enemy.cooldown = 1.15;
      if (s.hp === 0) {
        s.respawn = stats.respawn;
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
    if (e.burnTime > 0) {
      e.hp -= e.burnDps*Math.min(dt,e.burnTime);
      e.burnTime = Math.max(0,e.burnTime-dt);
      if (!e.burnTime) e.burnDps = 0;
    }
    if (e.hp <= 0) {
      g.kills++;
      const amount = FOES[e.kind].reward;
      g.gold += amount;
      g.rewards.push({ id:e.id,x:e.x,y:e.y,amount,life:1.2,maxLife:1.2 });
      continue;
    }
    e.cooldown = Math.max(0,e.cooldown-dt);
    const slowSeconds = Math.min(dt,e.slowTime || 0);
    const travel = e.speed*(dt-slowSeconds*(e.slowFraction || 0));
    e.slowTime = Math.max(0,(e.slowTime || 0)-dt);
    if (!e.slowTime) e.slowFraction = 0;
    if (!blocked.has(e.id)) {
      e.distance += travel;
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

function step(g, dt) {
  g.time += dt;
  for (const p of g.shots) p.life -= dt;
  g.shots = g.shots.filter(p => p.life > 0);
  for (const reward of g.rewards) reward.life -= dt;
  g.rewards = g.rewards.filter(reward => reward.life > 0);

  if (g.spawned < g.totalEnemies) {
    g.spawnTimer -= dt;
    if (g.spawnTimer <= 1e-9) {
      const timeline = timelines.get(g.cityId).arrivals;
      const arrival = timeline[g.spawned];
      if (arrival.era !== g.era) enterEra(g,arrival.era);
      spawn(g,arrival.kind);
      g.spawned++;
      if (g.spawned < g.totalEnemies) g.spawnTimer += timeline[g.spawned].at-arrival.at;
    }
  }
  towersAct(g,dt);
  const blocked = troopsAct(g,dt);
  march(g,dt,blocked);
  if (g.lives <= 0) {
    g.phase = 'lost';
    report(g,'lost');
  } else if (g.spawned === g.totalEnemies && g.enemies.length === 0) {
    g.phase = 'won';
    report(g,'won');
  }
}

export function tick(g, dt) {
  if (!Number.isFinite(dt) || dt <= 0 || g.phase !== 'wave') return;
  // A bounded step keeps blocker collisions stable at every presentation speed.
  for (let remaining = dt; remaining > 1e-9 && g.phase === 'wave'; remaining -= .05) {
    step(g,Math.min(.05,remaining));
  }
}
