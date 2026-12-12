import {assignSiege,regimentProfile} from './regiments.mjs';
export {getRegiment,getRegimentCounts} from './regiments.mjs';
import {WARD_COST,initDurability,restoreTowers,siegeAct,cancelAim} from './siege.mjs';
import {stageMap,enemyLane,lanePosition,guardPosts,canIntercept,advanceGuard} from './deployment.mjs';
import { ERA_COUNT,createProgress, getAvailableBlueprints, getBlueprintRequirement, getStageProgress, isStageUnlocked } from './campaign.mjs';
import { assignDestinations } from './exits.mjs';
import { ACTIVE_BALANCE, stageTuning } from './balance.mjs';
import { CITIES, CITY_BY_ID } from './cities.mjs';
export { CITIES, CITY_BY_ID };

/** All distances are game-world units and all times are simulation seconds. */
export const WORLD = { width: 1000, height: 600 };
const eraCatalog = [
  { name: '远古', en: 'Prehistory', fort: '聚落木栅', units: { archer: '投石望台', artillery: '滚石台', barracks: '守夜草庐', fire:'篝火台', frost:'冷泉台', drum:'石鼓台', stable:'牧骑营', ballista:'木叉架', volley:'石索列台', mint:'贝货棚', infirmary:'草药棚', beacon:'鸣石台' } },
  { name: '商周', en: 'Shang–Zhou', fort: '夯土城垣', units: { archer: '木楼弓手', artillery: '擂石台', barracks: '戍卫营', fire:'燎火台', frost:'雾泉台', drum:'铜鼓楼', stable:'驯马营', ballista:'贯阵弩架', volley:'连珠台', mint:'贝泉市', infirmary:'药圃', beacon:'旗语台' } },
  { name: '秦汉', en: 'Qin–Han', fort: '边塞关城', units: { archer: '劲弩楼', artillery: '抛石台', barracks: '边郡戍营', fire:'烽火台', frost:'寒泉楼', drum:'塞上鼓楼', stable:'边塞骑营', ballista:'边塞床弩', volley:'列弩楼', mint:'关市钱坊', infirmary:'戍营医舍', beacon:'烽燧台' } },
  { name: '唐宋', en: 'Tang–Song', fort: '重楼城门', units: { archer: '神臂弩台', artillery: '霹雳砲台', barracks: '巡城营', fire:'流火楼', frost:'云雾台', drum:'军乐鼓楼', stable:'巡骑营', ballista:'劲弩床台', volley:'飞矢楼', mint:'市舶钱庄', infirmary:'惠民药局', beacon:'传烽楼' } },
  { name: '明清', en: 'Ming–Qing', fort: '砖石瓮城', units: { archer: '鸟铳楼', artillery: '城防炮台', barracks: '城门兵营', fire:'赤焰楼', frost:'霜华台', drum:'城门鼓楼', stable:'巡城马营', ballista:'城楼巨弩', volley:'齐射楼', mint:'城门钱庄', infirmary:'营医所', beacon:'望旗楼' } },
  { name: '现代', en: 'Modern', fort: '钢筋混凝土堡', units: { archer: '警戒哨塔', artillery: '支援炮塔', barracks: '驻防哨所', fire:'赤焰哨塔', frost:'冰雾哨塔', drum:'节律中继站', stable:'骑巡站', ballista:'贯星哨台', volley:'群星阵台', mint:'补给站', infirmary:'救护站', beacon:'标记哨' } },
  {name:'未来',en:'Future',fort:'星环要塞',units:{archer:'光矢哨塔',artillery:'星坠炮台',barracks:'星城守备营',fire:'恒焰台',frost:'极光台',drum:'协同枢纽',stable:'疾行骑巡营',ballista:'轨迹弩台',volley:'群星阵列',mint:'资源中枢',infirmary:'再生医疗舱',beacon:'星标信号站'}},
];
const typeCatalog = {
  archer: { name: '哨塔', cost: 45, desc: '快速攻击单个目标，优先攻击沿路最接近目标城寨的敌人。' },
  artillery: { name: '重塔', cost: 70, desc: '攻击较慢，一击可命中一群敌人。' },
  barracks: { name: '兵营', cost: 55, desc: '守军在路上拦敌，升级兵营可增加人数。' },
  fire: { name:'火攻台', cost:65, desc:'优先点燃尚未着火的敌人，造成持续伤害。' },
  frost: { name:'寒雾台', cost:55, desc:'短暂降低敌人移速，优先攻击尚未受到寒雾减速的目标。' },
  drum: { name:'战鼓台', cost:50, desc:'加快范围内远程建筑的攻击速度，多个鼓台取最高加成。' },
  stable: { name:'骑营', cost:70, desc:'骑兵比步兵拦截得更远、调动得更快。升级骑营可增加骑兵。' },
  ballista: { name:'贯阵台', cost:75, desc:'沿直线穿透多个敌人。' },
  volley: { name:'齐射台', cost:80, desc:'一次攻击范围内多个不同目标。' },
  mint: { name:'钱坊', cost:50, desc:'范围内发生击杀时额外获得军资，重叠钱坊取最高值。' },
  infirmary: { name:'医舍', cost:55, desc:'附建于兵营或骑营，定期治疗附近受伤的守军。' },
  beacon: { name:'号台', cost:60, desc:'标记敌人，使其短时间内受到更多伤害。' },
  repeater:{name:'连发楼',cost:78,desc:'短时间内连续攻击，随后重新装填。'},
  tempest:{name:'风雷台',cost:94,desc:'雷光在相邻敌人间依次传导。'},
  drone:{name:'巡航站',cost:102,desc:'派出巡航机跨越大片区域，在抵达目标后攻击。'},
  laser:{name:'激光塔',cost:108,desc:'对同一目标持续照射，逐渐提高光束伤害。'},
  pulse:{name:'电磁塔',cost:104,desc:'电磁脉冲暂时击晕一片区域内的敌人。'},
  gravity:{name:'引力塔',cost:118,desc:'在路面生成引力场，对停留其中的敌人持续减速并造成伤害。'},
};
export const TYPES = Object.fromEntries(Object.entries(typeCatalog).filter(([key])=>getBlueprintRequirement(key)));
export const ERAS = eraCatalog.slice(0,ERA_COUNT);
const lateTypeIds=['repeater','tempest','drone','laser','pulse','gravity'];
for (const era of ERAS) {
  for (const key of lateTypeIds) if (TYPES[key]) era.units[key]=TYPES[key].name;
}

// Legacy single-map exports use the opening campaign's battlefield.
export const PATH = CITIES[0].path;
export const SLOTS = CITIES[0].slots;
export const PATH_LENGTH = CITIES[0].length;
export const positionAt = CITIES[0].positionAt;

const englishForts = [
  ['Village Stockade', 'Slinger Lookout', 'Boulder Platform', 'Watch Hut', 'Hearth Beacon', 'Cold Spring', 'Stone Drum', 'Pasture Riders', 'Forked Bolt Frame', 'Sling Gallery', 'Shell Exchange', 'Herb Shelter', 'Signal Stone'],
  ['Rammed-Earth Wall', 'Timber Bow Tower', 'Stone Platform', 'Garrison Camp', 'Ember Beacon', 'Mist Spring', 'Bronze Drum', 'Horse Camp', 'Timber Bolt Frame', 'Volley Stand', 'Shell Market', 'Healing Garden', 'Banner Stand'],
  ['Frontier Gate', 'Crossbow Tower', 'Stone Thrower', 'Frontier Garrison', 'Frontier Brazier', 'Chill Spring', 'Frontier Drum', 'Frontier Riders', 'Border Ballista', 'Crossbow Gallery', 'Gate Mint', 'Field Infirmary', 'Signal Turret'],
  ['Gatehouse Towers', 'Great Crossbow', 'Thunderbolt Tower', 'City Patrol', 'Cinder Tower', 'Cloudmist Tower', 'Marching Drum', 'Patrol Stables', 'Torsion Tower', 'Arrow Gallery', 'Market Treasury', 'Public Dispensary', 'Signal Loft'],
  ['Brick Barbican', 'Matchlock Tower', 'Gate Cannon', 'Gate Garrison', 'Vermilion Beacon', 'Frost Pavilion', 'Gate Drum', 'City Stables', 'Gate Ballista', 'Volley Gallery', 'City Treasury', 'Garrison Clinic', 'Flag Tower'],
  ['Concrete Stronghold', 'Sentry Tower', 'Support Battery', 'Guard Post', 'Ember Watch', 'Frost Watch', 'Rhythm Relay', 'Mounted Patrol', 'Starbolt Post', 'Cluster Array', 'Supply Depot', 'Aid Station', 'Signal Beacon'],
  ['Orbital Citadel','Photon Watch','Starfall Battery','Star Guard','Solar Brazier','Aurora Watch','Relay Core','Swift Riders','Orbit Ballista','Star Volley','Resource Hub','Regen Bay','Star Beacon'],
];

const englishTypes = {
  archer: { name:'Watchtower', desc:'Fires rapidly at the enemy with the shortest road left to its own fort.' },
  artillery: { name:'Artillery', desc:'Slow attacks strike all enemies near the impact.' },
  barracks: { name:'Garrison', desc:'Guards hold the road. Camp upgrades bring reinforcements.' },
  fire: { name:'Fire Tower', desc:'Ignites enemies for damage over time. Favors targets that are not burning.' },
  frost: { name:'Frost Tower', desc:'Slows enemies briefly. Favors targets without frost.' },
  drum: { name:'War Drum', desc:'Speeds up nearby ranged towers. Where drums overlap, only the strongest bonus applies.' },
  stable: { name:'Cavalry Camp', desc:'Riders intercept from farther away and redeploy faster than infantry. Upgrading the camp adds a rider.' },
  ballista: { name:'Ballista', desc:'Bolts pierce multiple enemies along one straight line.' },
  volley: { name:'Volley Tower', desc:'Fires at several different targets at once.' },
  mint: { name:'Mint', desc:'Awards extra funds for nearby kills. Where mints overlap, only the highest bonus applies.' },
  infirmary: { name:'Infirmary', desc:'Attaches to a garrison or cavalry camp to heal nearby wounded defenders.' },
  beacon: { name:'Signal Beacon', desc:'Marks enemies so all incoming hits deal more damage.' },
  repeater:{name:'Repeater',desc:'Fires a rapid burst, then reloads before its next burst.'},
  tempest:{name:'Storm Tower',desc:'Lightning leaps from one enemy to nearby targets.'},
  drone:{name:'Drone Station',desc:'Launches a long-range sortie that hits on arrival.'},
  laser:{name:'Laser Tower',desc:'A continuous beam deals increasing damage against the same target.'},
  pulse:{name:'EMP Tower',desc:'An electromagnetic pulse briefly stuns enemies around the impact.'},
  gravity:{name:'Gravity Tower',desc:'Creates a persistent field that slows and damages enemies within it.'},
};

export function eraText(index, lang='en') {
  const era = ERAS[index];
  if (lang === 'zh') return { name:era.name, fort:era.fort, units:era.units };
  const [fort,...names] = englishForts[index];
  const keys = Object.keys(TYPES);
  return { name:era.en, fort, units:Object.fromEntries(keys.map((type,i)=>[type,names[i] ?? englishTypes[type].name])) };
}

// Keep the map cards, campaign picker and locked deep links in agreement.
// A legacy save may have opened cities out of order. Skip any it already holds.
export function stageLockText(progress,cityId,era,lang='en') {
  const stage=getStageProgress(progress,cityId,era);
  if(stage.unlocked || !stage.prerequisite) return '';
  const previous=stage.prerequisites.at(-1);
  if(previous.era!==era && !getStageProgress(progress,previous.cityId,previous.era).cleared){
    const period=eraText(era-1,lang).name;
    return lang==='zh' ? '先守住'+period+'六城' : 'Hold all six cities in '+period;
  }
  const required=getStageProgress(progress,previous.cityId,previous.era).cleared
    ? stage.prerequisite : previous;
  const city=CITY_BY_ID[required.cityId].name[lang];
  const target=required.era===era ? city : city+' · '+eraText(required.era,lang).name;
  return lang==='zh' ? '先守住'+target : 'Hold '+target+' first';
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
    case 'ready': return zh ? '选择道路旁的地块布防，准备好后开始守城。' : 'Choose a roadside site for your defenses. Start the first wave when ready.';
    case 'built': return zh ? eraText(era,lang).units[type]+'已建成。' : eraText(era,lang).units[type]+' built.';
    case 'upgraded': return zh ? eraText(era,lang).units[type]+'升至 '+level+' 级。' : eraText(era,lang).units[type]+' upgraded to level '+level+'.';
    case 'ward': return zh ? '塔身护盾已就绪。可完全抵挡一次攻击。' : 'Tower shield ready. The next strike will be blocked.';
    case 'sold': return zh ? '已拆除建筑并收回部分军资。' : 'Structure sold. Part of its cost was recovered.';
    case 'rest': return zh ? '本波已守住。可以整备或提前迎击，获得军资。' : 'Wave cleared. Prepare your defenses or call the next wave early for funds.';
    case 'next': return zh ? '下一波敌军已出发。' : 'The next wave is on the march.';
    case 'era': return zh ? '已进入'+eraText(era,lang).name+'。' : eraText(era,lang).name+' unlocked.';
    case 'started': return zh ? '敌军已出发。击败敌人可获得军资，战斗中也能增建工事。' : 'The enemy is on the march. Use funds from kills to build during battle.';
    case 'won': return zh ? '全线守住，'+g.map.name.zh+'守城成功。' : 'The last attackers are gone. '+g.map.name.en+' holds.';
    case 'lost': return zh ? '城防耗尽，试试调整各寨的布防。' : 'City defense depleted. Try a different plan for the forts.';
  }
}

const FOES = {
  raider:  { health: 1,    speed: 49, damage: 6,  reward: 2, leak: 1 },
  runner:  { health: .66,  speed: 77, damage: 4,  reward: 2, leak: 1 },
  brute:   { health: 2.15, speed: 39, damage: 11, reward: 3, leak: 2 },
  captain: { health: 5,    speed: 34, damage: 16, reward: 6, leak: 3 },
};
export const MODE_HP = Object.freeze({easy:.68,normal:1,hard:1.55});
const modeCount = {easy:1.06,normal:1.28,hard:1.70};
const intermissionSeconds = 9;
const foeLetter = { a:'raider', r:'runner', b:'brute', c:'captain' };

// A seed can replay a battle. Draw once per attacker, never per tick, so
// speed controls, render frame rates and pausing cannot change the plan.
function marchRandom(seed) {
  let state=seed>>>0;
  return ()=>{
    state=(state+0x9e3779b9)>>>0;
    let x=Math.imul(state^(state>>>16),0x21f0aaad);
    x=Math.imul(x^(x>>>15),0x735a2d97);
    return ((x^(x>>>15))>>>0)/4294967296;
  };
}

export function getStage(cityId='jinzhou',era=0,options={}) {
  const map = Object.hasOwn(CITY_BY_ID,cityId) ? CITY_BY_ID[cityId] : CITIES[0];
  const eraIndex = Number.isInteger(era) ? Math.max(0,Math.min(ERA_COUNT-1,era)) : 0;
  const cityIndex = CITIES.indexOf(map);
  const network=stageMap(map,eraIndex);
  const index = eraIndex*CITIES.length+cityIndex;
  const difficulty=Object.hasOwn(MODE_HP,options.difficulty) ? options.difficulty : 'normal';
  const tuning = stageTuning(ACTIVE_BALANCE,map.id,eraIndex,difficulty);
  for (const key of Object.keys(tuning)) {
    if (Number.isFinite(options[key]) && options[key]>0) tuning[key]=options[key];
  }
  const [first,second] = map.waves.slice(eraIndex*2,eraIndex*2+2);
  const reserve = map.reinforcements[eraIndex];
  const reserveLength = reserve.length + (cityIndex>=2 ? reserve.slice(cityIndex%3).length : 0);
  const targetCount = Math.round((first[0].length+second[0].length+reserveLength)*(4.05+.022*eraIndex)*modeCount[difficulty]);
  const duration = (154+eraIndex*10+cityIndex*5)*1.16*tuning.spacingScale;
  const rosters = [
    first[0], second[0].slice(0,Math.ceil(second[0].length*.6))+first[0],
    reserve+second[0], second[0]+reserve.slice(0,Math.ceil(reserve.length*.5)), reserve+second[0].slice(-5),
  ];
  const arrivals=[],pushes=[],counts={raider:0,runner:0,brute:0,captain:0};
  const weights=[.15,.19,.21,.20,.25];
  const tempos=[1.16,.99,.93,1.04,.83];
  const seed=(options.seed??0)>>>0;
  const random=marchRandom(seed^Math.imul(index+1,0x51cfd287)^targetCount);
  let at=.2;
  for (const [pushIndex,[en,zh,motif,cadence]] of map.pushes.entries()) {
    const count=pushIndex===4 ? targetCount-arrivals.length : Math.round(targetCount*weights[pushIndex]);
    const order=rosters[pushIndex]+motif;
    const push={index:pushIndex,name:{en,zh},count,counts:{raider:0,runner:0,brute:0,captain:0},routeCounts:network.routes.map(()=>0),first:arrivals.length};
    for (let n=0;n<count;n++) {
      const kind=foeLetter[order[n%order.length]];
      const speedFactor=.945+.11*random();
      const laneNoise=2*random()-1;
      arrivals.push({at,kind,pushIndex,speedFactor,laneNoise});
      counts[kind]++;
      push.counts[kind]++;
      // Individual footsteps vary around the city's cadence. The final
      // normalization keeps the planned duration and wave sizes stable.
      at+=tempos[pushIndex]*cadence[n%cadence.length]*(.58+.84*random());
    }
    at+=1.6;
    pushes.push(push);
  }
  const exitCounts=assignDestinations(network,pushes,arrivals);
  const siegeCount=assignSiege(eraIndex,pushes,arrivals);
  // Use the authored cadence within each push while meeting the intended mission length.
  const scale=(duration-.2)/(arrivals.at(-1).at-.2);
  for (const arrival of arrivals) arrival.at=.2+(arrival.at-.2)*scale;
  for (const push of pushes) {
    push.startsAt=arrivals[push.first].at;
    push.endsAt=arrivals[push.first+push.count-1].at;
  }
  // Scout reports use the exact rounded HP that each unit will spawn with.
  let totalHp=0;
  for (const [i,arrival] of arrivals.entries()) {
    const progress=i/(arrivals.length-1);
    const pressure=(1+index*.027)*(1+.9*progress+.7*progress*progress)*[1,1.05,1.14,1.03,1.31][arrival.pushIndex];
    arrival.hp=Math.max(1,Math.round(30*(1+eraIndex*.34)*pressure*FOES[arrival.kind].health*(regimentProfile(eraIndex,arrival.kind,arrival.siege).health??1)*tuning.healthScale*MODE_HP[difficulty]));
    const section=pushes[arrival.pushIndex];
    section.totalHp=(section.totalHp??0)+arrival.hp;
    totalHp+=arrival.hp;
  }
  const startGold = Math.max(0,Math.round(Number.isFinite(options.startingGold) ? options.startingGold : (120+2*eraIndex)*tuning.goldScale));
  return { id:map.id+'-'+eraIndex,cityId:map.id,era:eraIndex,index,difficulty,pressureIndex:index+1,
    counts,arrivals,pushes,exitCounts,siegeCount,seed,totalHp,duration:arrivals.at(-1).at,startGold,tuning };
}

export function eraProgress(g) {
  const duration = g.campaignDuration;
  const push=g.stage.pushes[g.pushIndex];
  const elapsed=g.phase==='build' ? 0 : g.phase==='won' ? duration : Math.min(push.endsAt,push.startsAt+Math.max(0,g.waveClock-.2));
  return { elapsed,duration,remaining:duration-elapsed,fraction:elapsed/duration };
}

export function createGame(cityId='jinzhou',era=0,options={}) {
  const stage=getStage(cityId,era,options), map=stageMap(CITY_BY_ID[stage.cityId],stage.era);
  // Explicit standalone loadouts power the tutorial and balance replays.
  // Ordinary campaign games, including direct links, use saved prerequisites.
  const progress = options.progress ?? (options.allowedTypes ? null : createProgress());
  const stageUnlocked = !progress || isStageUnlocked(progress,map.id,stage.era);
  const earned = progress ? getAvailableBlueprints(progress,stage.era) : options.allowedTypes;
  const allowedTypes = Object.keys(TYPES).filter(type=>earned.includes(type)
    && stage.era>=(getBlueprintRequirement(type)?.minEra ?? Infinity)
    && (!options.allowedTypes || options.allowedTypes.includes(type)));
  const maxLevels=Object.fromEntries(Object.keys(TYPES).map(type=>{
    const cap=typeof options.maxLevel==='number' ? options.maxLevel : options.maxLevel?.[type] ?? 3;
    return [type,Math.max(1,Math.min(3,cap))];
  }));
  const game = {
    cityId:map.id, map, stage, stageIndex:stage.index, stageUnlocked, allowedTypes:[...allowedTypes], maxLevels,
    phase: 'build', era:stage.era, difficulty:stage.difficulty, pushIndex:0, gold:stage.startGold, lives:15, maxLives:15, kills:0,
    exitDamage:stage.exitCounts.map(()=>0),exitHitAt:stage.exitCounts.map(()=>-Infinity),
    time:0, towers:[], enemies:[], shots:[], soldiers:[], rewards:[],fields:[],flights:[],waveClock:0,intermissionRemaining:0,
    siegeStats:{hits:0,blocked:0,damage:0,healed:0,outages:0,restored:0},siegeFx:[],
    nextId:1, spawned:0, totalEnemies:stage.arrivals.length,
    campaignDuration:stage.duration, spawnTimer:stage.arrivals[0].at,
  };
  report(game,'ready');
  return game;
}

const combatProfiles = {
  repeater: {role:'ranged',range:133,rangeGrowth:7,damage:5.5,interval:1.58},
  tempest: {role:'ranged',range:132,rangeGrowth:8,damage:17,interval:1.68},
  drone: {role:'ranged',range:209,rangeGrowth:10,damage:27,interval:2.16},
  laser: {role:'ranged',range:145,rangeGrowth:8,damage:5,interval:.31},
  pulse: {role:'ranged',range:139,rangeGrowth:7,damage:7,interval:2.65},
  gravity: {role:'ranged',range:137,rangeGrowth:8,damage:0,interval:3.5},
  archer: { role:'ranged', range:137, rangeGrowth:8, damage:10, interval:.84 },
  artillery: { role:'ranged', range:129, rangeGrowth:8, damage:18, interval:2.25, splash:54 },
  barracks: { role:'troop', range:84, rangeGrowth:0, damage:6, interval:.93, troops:3, troopHp:47, intercept:12, respawn:5 },
  fire: { role:'ranged', range:120, rangeGrowth:8, damage:4, interval:1.16, burnDps:6.5, burnDuration:3.2 },
  frost: { role:'ranged', range:126, rangeGrowth:8, damage:5, interval:1.15, slowDuration:2.4 },
  drum: { role:'support', range:158, rangeGrowth:12 },
  stable: { role:'troop', range:90, rangeGrowth:0, damage:17, interval:1.07, troops:2, troopHp:98, intercept:30, respawn:7 },
  ballista: { role:'ranged', range:149, rangeGrowth:9, damage:16, interval:1.64 },
  volley: { role:'ranged', range:133, rangeGrowth:8, damage:7, interval:1.2 },
  mint: { role:'economy', range:144, rangeGrowth:12 },
  infirmary: { role:'medic', range:142, rangeGrowth:12, interval:1.45 },
  beacon: { role:'marker', range:143, rangeGrowth:10, interval:1.1 },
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
  const power = (1+g.era*.34)*(1+(level-1)*.63)*g.stage.tuning.damageScale;
  if (type==='mint') return { ...stats,bonusGold:level+1+Math.floor(g.era/3) };
  if (type==='infirmary') return { ...stats,heal:12*power,interval:base.interval };
  if (type==='beacon') return { ...stats,markPercent:22+8*(level-1)+g.era,markDuration:2.8+.5*(level-1),interval:base.interval };
  stats.damage = base.damage*power;
  if (type==='ballista') stats.pierce=level+2;
  if (type==='volley') stats.targets=level+1;
  const boost = base.role === 'ranged' ? nearbyBoost(g,g.map.slots[slotId]) : 0;
  stats.interval = base.interval/(1+boost/100);
  if (base.role === 'ranged') stats.boostPercent = boost;
  if (type==='repeater') { stats.burst=2+level;stats.burstGap=.16/(1+boost/100); }
  if (type==='tempest') { stats.chain=1+level;stats.chainReach=67+4*(level-1);stats.jumpPercent=78; }
  if (type==='drone') stats.flightTime=.55;
  if (type==='laser') { stats.beamStep=22+4*(level-1);stats.beamLimit=5; }
  if (type==='pulse') { stats.pulseRadius=44+5*(level-1);stats.stunDuration=1+.16*(level-1); }
  if (type==='gravity') {
    delete stats.damage;
    stats.fieldRadius=47+5*(level-1);stats.fieldDps=5.8*power;stats.fieldDuration=2.3+.2*(level-1);
    stats.gravitySlow=30+7*(level-1);
  }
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
    stats.troops = base.troops+(type==='stable' ? Math.floor(level/2) : level-1);
    stats.troopHp = Math.round(base.troopHp*power);
    stats.intercept = base.intercept;
    stats.respawn = base.respawn;
  }
  return stats;
}

const statLabels = {
  burst:['Shots per burst','每轮连发数'],burstGap:['Time between shots','连发内射击间隔'],
  chain:['Chain targets','连锁目标'],chainReach:['Jump reach','跳跃距离'],jumpPercent:['Damage kept per jump','每跳保留伤害'],
  flightTime:['Time to impact','飞抵时间'],beamStep:['Damage gain per charge step','每层蓄能伤害加成'],beamLimit:['Charge steps','蓄能层数'],
  pulseRadius:['Pulse radius','脉冲半径'],stunDuration:['Stun time','眩晕时间'],fieldRadius:['Field radius','力场半径'],
  fieldDps:['Field damage / second','每秒力场伤害'],fieldDuration:['Field duration','力场持续时间'],gravitySlow:['Field slow','力场减速'],
  pierce:['Piercing limit','穿透上限'], targets:['Targets / volley','齐射目标'], bonusGold:['Funds per nearby kill','每次附近击杀奖励'],
  heal:['Healing per treatment','每次治疗量'], markPercent:['Marked damage bonus','标记增伤'], markDuration:['Mark time','标记时间'],
  damage: ['Hit damage','单次伤害'], interval:['Attack interval','攻击间隔'], range:['Range','范围'],
  splash:['Blast radius','溅射半径'], burnDps:['Burn / second','每秒灼伤'], burnDuration:['Burn time','灼烧时间'],
  slowPercent:['Slow','减速'], slowDuration:['Slow time','减速时间'], drumPercent:['Attack speed bonus','攻速加成'],
  troops:['Defenders','守军数量'], troopHp:['HP per defender','单兵生命'], intercept:['Intercept reach','拦截距离'],
  respawn:['Time to respawn','重新出营时间'], boostPercent:['Drum bonus','战鼓加成'],
};
const intervalLabels = {
  infirmary: ['Healing interval', '治疗间隔'], beacon: ['Marking interval', '标记间隔'],
  repeater: ['Reload after burst', '连发后装填时间'], gravity: ['Time between fields', '力场施放间隔'],
};
const secondsKeys = new Set(['burstGap','flightTime','stunDuration','fieldDuration','interval','burnDuration','slowDuration','respawn','markDuration']);
const percentKeys = new Set(['jumpPercent','beamStep','gravitySlow','slowPercent','drumPercent','boostPercent','markPercent']);

export function statRows(g,type,level=1,slotId=null,lang='en') {
  const stats = getStats(g,type,level,slotId);
  const rows = [];
  for (const [key,labels] of Object.entries(statLabels)) {
    // Troops intercept on the road at their rally point. The plot has no circular attack area.
    if (key === 'range' && stats.troops) continue;
    if (stats[key] === undefined || (key === 'boostPercent' && !stats[key])) continue;
    const suffix = secondsKeys.has(key) ? (lang==='zh' ? ' 秒' : ' s') : percentKeys.has(key) ? '%' : '';
    const prefix = key === 'boostPercent' || key === 'drumPercent' ? '+' : '';
    const names = key === 'interval' ? intervalLabels[type] ?? labels : labels;
    rows.push({ key,label:names[lang==='zh' ? 1 : 0],value:prefix+Number(stats[key].toFixed(2))+suffix });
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

function improvementCost(g,t) {
  if (!t || t.level >= g.maxLevels[t.type]) return null;
  return Math.round(TYPES[t.type].cost * (t.level === 1 ? .9 : 1.42));
}

export function getOptions(g, slotId) {
  const t = g.towers.find(tower => tower.slotId === slotId);
  const camp=Boolean(t?.stats.troops);
  const medLevel=t?.infirmaryLevel ?? 0;
  const attachmentAllowed=camp && g.allowedTypes.includes('infirmary');
  return {build:{...buildPrices},attachCost:attachmentAllowed && !medLevel ? TYPES.infirmary.cost : null,
    infirmaryUpgradeCost:attachmentAllowed && medLevel>0 ? improvementCost(g,{type:'infirmary',level:medLevel}) : null,
    infirmarySellValue:Math.floor((t?.infirmarySpent ?? 0)*.7),
    wardCost:t?.maxHp>0 && !t.ward ? WARD_COST : null,
    upgradeCost: improvementCost(g,t), sellValue: t ? Math.floor(t.spent*.7)+Math.floor((t.infirmarySpent ?? 0)*.7) : 0 };
}

function canEdit(g) {
  return g.stageUnlocked && (g.phase === 'build' || g.phase === 'wave' || g.phase === 'intermission');
}

export function guardDistances(slot,type,count=type==='stable'?2:3) {
  if (!slot || !['barracks','stable'].includes(type)) return [];
  return Array.from({length:count},(_,i)=>slot.rallyDistance+(i-(count-1)/2)*6);
}

function syncGuards(g,tower) {
  const mounted=tower.type==='stable';
  const posts=guardPosts(g.map,g.map.slots[tower.slotId],tower.type,tower.rally,tower.stats.troops);
  const guards=g.soldiers.filter(s=>s.slotId===tower.slotId);
  for (const [i,post] of posts.entries()) {
    const {distance,lane,x,y}=post, routeId=post.routeId ?? 0;
    const maxHp=tower.stats.troopHp;
    const rally={rallyDistance:distance,rallyLane:lane,rallyRouteId:routeId,rallyX:x,rallyY:y};
    const guard=guards[i];
    if (guard) {
      guard.hp=maxHp*(guard.hp/guard.maxHp);
      guard.maxHp=maxHp;
      Object.assign(guard,rally);
      guard.enemyId=null;guard.redeploying=true;
      if (g.phase!=='wave' || guard.hp<=0) advanceGuard(g.map,guard,Infinity);
    } else {
      g.soldiers.push({id:g.nextId++,slotId:tower.slotId,distance,lane,routeId,x,y,...rally,
        kind:mounted?'mounted':'foot',redeploying:false,hp:maxHp,maxHp,enemyId:null,cooldown:0,respawn:0});
    }
  }
}

export function build(g, slotId, type) {
  const slot = g.map.slots[slotId];
  if (!canEdit(g) || !slot || slot.id !== slotId || !g.allowedTypes.includes(type)) return false;
  if (type==='infirmary') return attachInfirmary(g,slotId);
  if (g.towers.some(t => t.slotId === slotId) || g.gold < TYPES[type].cost) return false;
  g.gold -= TYPES[type].cost;
  const tower = { slotId, type, x:slot.x, y:slot.y, level:1, range:rangeFor(type,1), spent:TYPES[type].cost,cooldown:0,infirmaryLevel:0,infirmarySpent:0,medCooldown:0 };
  initDurability(tower,g.era,combatProfiles[type].role);
  g.towers.push(tower);
  refreshTowers(g);
  if (tower.stats.troops) syncGuards(g,tower);
  report(g,'built',{era:g.era,type});
  return true;
}

export function upgrade(g, slotId) {
  const tower = g.towers.find(t => t.slotId === slotId);
  const cost = improvementCost(g,tower);
  if (!canEdit(g) || cost === null || g.gold < cost) return false;
  g.gold -= cost;
  tower.spent += cost;
  tower.level++;
  if(tower.maxHp){
    const fraction=tower.hp/tower.maxHp;
    tower.maxHp+=20;
    tower.hp=tower.maxHp*fraction;
  }
  refreshTowers(g);
  if (tower.stats.troops) syncGuards(g,tower);
  report(g,'upgraded',{era:g.era,type:tower.type,level:tower.level});
  return true;
}

export function sell(g, slotId) {
  const tower = g.towers.find(t => t.slotId === slotId);
  if (!canEdit(g) || !tower) return false;
  g.gold += getOptions(g,slotId).sellValue;
  for(const e of g.enemies)if(e.aimTime>0 && e.aimSlot===slotId)cancelAim(e);
  g.towers = g.towers.filter(t => t !== tower);
  g.soldiers = g.soldiers.filter(s => s.slotId !== slotId);
  refreshTowers(g);
  report(g,'sold');
  return true;
}

export function addWard(g,slotId) {
  const tower=g.towers.find(t=>t.slotId===slotId);
  if(!canEdit(g) || !tower?.maxHp || tower.ward || g.gold<WARD_COST)return false;
  g.gold-=WARD_COST;
  tower.spent+=WARD_COST;
  tower.ward=true;
  tower.wardCooldown=0;
  report(g,'ward');
  return true;
}

export function attachInfirmary(g,slotId) {
  const t=g.towers.find(t=>t.slotId===slotId), cost=getOptions(g,slotId).attachCost;
  if (!canEdit(g) || cost===null || g.gold<cost) return false;
  g.gold-=cost;t.infirmaryLevel=1;t.infirmarySpent=cost;t.medCooldown=0;
  t.medStats=getStats(g,'infirmary',1,slotId);
  report(g,'built',{era:g.era,type:'infirmary'});
  return true;
}
export function upgradeInfirmary(g,slotId) {
  const t=g.towers.find(t=>t.slotId===slotId), cost=getOptions(g,slotId).infirmaryUpgradeCost;
  if (!canEdit(g) || cost===null || g.gold<cost) return false;
  g.gold-=cost;t.infirmaryLevel++;t.infirmarySpent+=cost;
  t.medStats=getStats(g,'infirmary',t.infirmaryLevel,slotId);
  report(g,'upgraded',{era:g.era,type:'infirmary',level:t.infirmaryLevel});
  return true;
}
export function sellInfirmary(g,slotId) {
  const t=g.towers.find(t=>t.slotId===slotId);
  if (!canEdit(g) || !t?.infirmaryLevel) return false;
  g.gold+=getOptions(g,slotId).infirmarySellValue;
  t.infirmarySpent=0;t.infirmaryLevel=0;t.medStats=null;t.medCooldown=0;
  report(g,'sold');
  return true;
}

export function earlyCallBonus(g) {
  return g.phase==='intermission' ? Math.ceil(Math.max(0,g.intermissionRemaining)) : 0;
}
function nextWave(g) {
  g.pushIndex++;g.waveClock=0;g.spawnTimer=.2;g.intermissionRemaining=0;g.phase='wave';
  report(g,'next');
}
export function callNextWave(g) {
  if (g.phase!=='intermission') return false;
  g.gold+=earlyCallBonus(g);
  nextWave(g);
  return true;
}

export function startCampaign(g) {
  if (!g.stageUnlocked || g.phase !== 'build') return false;
  g.phase = 'wave';
  report(g,'started');
  return true;
}

function marcher(g,index,id) {
  const arrival=g.stage.arrivals[index];
  const {kind,routeId,exitId,hp}=arrival;
  const lane=enemyLane(index,kind,g.map,arrival.laneNoise);
  const siege=Boolean(arrival.siege);
  const profile=regimentProfile(g.era,kind,siege);
  const speed=FOES[kind].speed*g.stage.tuning.speedScale*arrival.speedFactor*(profile.speed??1);
  return {id,kind,siege,lane,routeId,exitId,hp,maxHp:hp,speed,meleeInterval:profile.melee??1.15};
}

function spawn(g,arrival) {
  g.pushIndex=arrival.pushIndex;
  const actor=marcher(g,g.spawned,g.nextId++);
  const progress=g.spawned/(g.totalEnemies-1);
  const eraPower=1+g.era*.34;
  g.enemies.push({...actor,...lanePosition(g.map,0,actor.lane,actor.routeId),distance:0,
    damage:FOES[actor.kind].damage*eraPower*(1+progress*.68+g.stageIndex*.013), cooldown:0,
    burnTime:0, burnDps:0, slowTime:0, slowFraction:0, markTime:0,markFraction:0,stunTime:0,inGravity:false });
}

// A read-only view of one unopposed wave, including locked maps. No battle
// is started. Scrubbing or replaying it cannot award a kill or damage a fort.
export function previewMarch(g,waveIndex){
  const wave=g.stage.pushes[waveIndex];
  const plan=Array.from({length:wave.count},(_,i)=>{
    const index=wave.first+i;
    const actor=marcher(g,index,index+1);
    const start=g.stage.arrivals[index].at-wave.startsAt;
    return {actor,start,end:start+routeLength(g,actor)/actor.speed};
  });
  return {
    duration:Math.max(...plan.map(p=>p.end)),
    at(time,exitId=null){
      const units=[];
      for(const {actor,start,end} of plan){
        if(start>time)break;
        if(time>=end || exitId!=null && actor.exitId!==exitId)continue;
        const distance=(time-start)*actor.speed;
        units.push({...actor,distance,...lanePosition(g.map,distance,actor.lane,actor.routeId)});
      }
      return units;
    }
  };
}

function hit(enemy,amount) {
  enemy.hp -= amount*(1+(enemy.markTime>0 ? enemy.markFraction : 0));
}

function shot(g,tower,target,life=.17,extra={}) {
  g.shots.push({type:tower.type,slotId:tower.slotId,fromX:tower.x,fromY:tower.y-10,toX:target.x,toY:target.y,life,maxLife:life,...extra});
}

function fireBolt(g,tower,target) {
  const length = Math.hypot(target.x-tower.x,target.y-tower.y)||1;
  const dx=(target.x-tower.x)/length, dy=(target.y-tower.y)/length;
  const pierced = [];
  for (const enemy of g.enemies) {
    if (enemy.hp<=0) continue;
    const x=enemy.x-tower.x,y=enemy.y-tower.y;
    const along=x*dx+y*dy, side=Math.abs(x*dy-y*dx);
    if (along>=0 && along<=tower.range+0.001 && side<=13) pierced.push({enemy,along});
  }
  pierced.sort((a,b)=>a.along-b.along);
  for (const {enemy} of pierced.slice(0,tower.stats.pierce)) hit(enemy,tower.stats.damage);
  shot(g,tower,{x:tower.x+dx*tower.range,y:tower.y+dy*tower.range},.24);
}

function discharge(g,tower,enemy) {
  const a=tower.stats;
  tower.cooldown=a.interval;
  if (tower.type==='repeater') {
    if (!tower.burstRemaining) tower.burstRemaining=a.burst;
    hit(enemy,a.damage);
    shot(g,tower,enemy,.16);
    if (--tower.burstRemaining>0) tower.cooldown=a.burstGap;
  } else if (tower.type==='tempest') {
    let victim=enemy,source=tower,damage=a.damage;
    const used=new Set();
    for (let link=0;victim && link<a.chain;link++) {
      hit(victim,damage);
      shot(g,tower,victim,.28,{fromX:source.x,fromY:source===tower?source.y-10:source.y,link});
      used.add(victim.id);source=victim;victim=null;
      let nearest=a.chainReach*a.chainReach;
      for (const candidate of g.enemies) {
        if (candidate.hp<=0 || used.has(candidate.id)) continue;
        const gap=(source.x-candidate.x)**2+(source.y-candidate.y)**2;
        if (gap<=nearest) {nearest=gap;victim=candidate;}
      }
      damage*=a.jumpPercent/100;
    }
  } else if (tower.type==='drone') {
    g.flights.push({targetId:enemy.id,damage:a.damage,remaining:a.flightTime});
    shot(g,tower,enemy,2*a.flightTime,{targetId:enemy.id});
  } else if (tower.type==='laser') {
    tower.laserStacks=tower.beamTarget===enemy.id ? Math.min(a.beamLimit,(tower.laserStacks??0)+1) : 0;
    tower.beamTarget=enemy.id;
    hit(enemy,a.damage*(1+a.beamStep*tower.laserStacks/100));
    shot(g,tower,enemy,a.interval+.015,{charge:tower.laserStacks/a.beamLimit});
  } else if (tower.type==='pulse') {
    for (const target of g.enemies) {
      if (target.hp>0 && (target.x-enemy.x)**2+(target.y-enemy.y)**2<=a.pulseRadius*a.pulseRadius) {
        hit(target,a.damage);target.stunTime=Math.max(target.stunTime,a.stunDuration);
      }
    }
    shot(g,tower,enemy,.45,{radius:a.pulseRadius});
  } else {
    g.fields.push({type:'gravity',slotId:tower.slotId,x:enemy.x,y:enemy.y,radius:a.fieldRadius,
      life:a.fieldDuration,maxLife:a.fieldDuration,dps:a.fieldDps,slow:a.gravitySlow/100});
    shot(g,tower,enemy,.35,{radius:a.fieldRadius});
  }
}

function fire(g,tower,enemy) {
  const stats=tower.stats;
  if (lateTypeIds.includes(tower.type)) {discharge(g,tower,enemy);return;}
  if (stats.pierce) {
    fireBolt(g,tower,enemy);
  } else if (stats.targets) {
    const targets=g.enemies.filter(e=>e.hp>0 && Math.hypot(e.x-tower.x,e.y-tower.y)<=tower.range);
    targets.sort((a,b)=>(routeLength(g,a)-a.distance)-(routeLength(g,b)-b.distance));
    for (const target of targets.slice(0,stats.targets)) {
      hit(target,stats.damage);
      shot(g,tower,target);
    }
  } else {
    if (stats.splash) {
      for (const e of g.enemies) {
        if ((e.x-enemy.x)**2+(e.y-enemy.y)**2<=stats.splash**2) hit(e,stats.damage);
      }
    } else if (stats.markPercent) {
      if (!enemy.markTime || stats.markPercent/100>=enemy.markFraction) {
        enemy.markFraction=stats.markPercent/100;
        enemy.markTime=stats.markDuration;
      }
    } else hit(enemy,stats.damage);
    shot(g,tower,enemy,stats.splash ? .32 : .17);
  }
  if (stats.burnDps && (!enemy.burnTime || stats.burnDps>=enemy.burnDps)) {
    enemy.burnDps=stats.burnDps;
    enemy.burnTime=stats.burnDuration;
  }
  if (stats.slowPercent && (!enemy.slowTime || stats.slowPercent/100>=enemy.slowFraction)) {
    enemy.slowFraction=stats.slowPercent/100;
    enemy.slowTime=stats.slowDuration;
  }
  tower.cooldown=stats.interval;
}

function healGuard(g,tower) {
  const stats=tower.medStats;
  let nearest=null, shortest=Infinity;
  for (const guard of g.soldiers) {
    if (guard.hp<=0 || guard.hp>=guard.maxHp) continue;
    const distance=Math.hypot(tower.x-guard.x,tower.y-guard.y);
    if (distance<=stats.range && distance<shortest) {
      nearest=guard;
      shortest=distance;
    }
  }
  if (!nearest) return;
  nearest.hp=Math.min(nearest.maxHp,nearest.hp+stats.heal);
  shot(g,{...tower,type:'infirmary'},nearest,.28);
  tower.medCooldown=stats.interval;
}

function towersAct(g,dt) {
  for (const t of g.towers) {
    if (t.offline) continue;
    if (t.infirmaryLevel) {
      t.medCooldown=Math.max(0,t.medCooldown-dt);
      if (!t.medCooldown) healGuard(g,t);
    }
    const role=combatProfiles[t.type].role;
    if (role!=='ranged' && role!=='marker') continue;
    t.cooldown=Math.max(0,t.cooldown-dt);
    if (t.cooldown>0) continue;
    let target=null,best=-Infinity;
    for (const e of g.enemies) {
      if (e.hp<=0 || (e.x-t.x)**2+(e.y-t.y)**2>t.range**2) continue;
      if (t.type==='laser' && t.beamTarget===e.id) {target=e;break;}
      const fresh=(t.type==='fire' && !e.burnTime) || (t.type==='frost' && !e.slowTime) || (role==='marker' && !e.markTime);
      const score=-(routeLength(g,e)-e.distance)+(fresh ? 10000 : 0);
      if (score>best) {
        target=e;
        best=score;
      }
    }
    if (target) fire(g,t,target);
    else if(t.type==='laser') {t.beamTarget=null;t.laserStacks=0;}
  }
}

function moveRider(s,enemy,dt) {
  if (s.kind !== 'mounted' || s.redeploying) return;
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
    advanceGuard(g.map,s,dt);
    s.cooldown = Math.max(0,s.cooldown-dt);
    const tower = g.towers.find(t => t.slotId === s.slotId);
    const stats = tower.stats;
    let enemy = g.enemies.find(e => e.id === s.enemyId);
    if (!enemy) {
      enemy = g.enemies.find(e => e.hp > 0 && !blocked.has(e.id) && canIntercept(g.map,s,e,stats.intercept));
      if (!enemy) {
        moveRider(s,null,dt);
        continue;
      }
      s.enemyId = enemy.id;
      blocked.add(enemy.id);
    }
    moveRider(s,enemy,dt);
    if (s.cooldown <= 0) {
      hit(enemy,stats.damage);
      s.cooldown = stats.interval;
    }
    if (enemy.hp > 0 && enemy.stunTime<=0 && enemy.cooldown <= 0) {
      s.hp = Math.max(0,s.hp-enemy.damage);
      enemy.cooldown = enemy.meleeInterval ?? 1.15;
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
    let fieldSlow=0,fieldDamage=0;
    for (const f of g.fields) {
      if ((e.x-f.x)**2+(e.y-f.y)**2>f.radius*f.radius) continue;
      // Overlapping wells use the strongest effect for this portion of the tick.
      const active=Math.min(f.life,dt);
      fieldSlow=Math.max(fieldSlow,f.slow*active/dt);
      fieldDamage=Math.max(fieldDamage,f.dps*active);
    }
    e.inGravity=fieldSlow>0;
    if (fieldDamage) hit(e,fieldDamage);
    if (e.burnTime > 0) {
      const burnSeconds=Math.min(dt,e.burnTime);
      const markedSeconds=Math.min(burnSeconds,e.markTime || 0);
      e.hp -= e.burnDps*(burnSeconds+markedSeconds*(e.markFraction || 0));
      e.burnTime = Math.max(0,e.burnTime-dt);
      if (!e.burnTime) e.burnDps = 0;
    }
    e.markTime=Math.max(0,(e.markTime || 0)-dt);
    if (!e.markTime) e.markFraction=0;
    if (e.hp <= 0) {
      g.kills++;
      let mint=null;
      for (const t of g.towers) {
        if (t.type==='mint' && Math.hypot(t.x-e.x,t.y-e.y)<=t.range && (!mint || t.stats.bonusGold>mint.stats.bonusGold)) mint=t;
      }
      const bonus=mint ? mint.stats.bonusGold : 0;
      const amount=Math.max(1,Math.round(FOES[e.kind].reward*g.stage.tuning.rewardScale))+bonus;
      g.gold += amount;
      g.rewards.push({ id:e.id,x:e.x,y:e.y,amount,bonus,mintX:mint?.x,mintY:mint?.y,life:1.2,maxLife:1.2 });
      continue;
    }
    e.cooldown = Math.max(0,e.cooldown-dt);
    const slowSeconds = Math.min(dt,e.slowTime || 0);
    const frozen=Math.min(dt,e.stunTime||0);
    e.stunTime=Math.max(0,(e.stunTime||0)-dt);
    const mobile=dt-frozen;
    const slowed=Math.max(0,slowSeconds-frozen);
    const travel=e.speed*(mobile*(1-fieldSlow)-slowed*Math.max(0,(e.slowFraction||0)-fieldSlow));
    e.slowTime = Math.max(0,(e.slowTime || 0)-dt);
    if (!e.slowTime) e.slowFraction = 0;
    const aiming=e.siege && siegeAct(g,e,dt,blocked.has(e.id)||frozen>0);
    if (!blocked.has(e.id) && !aiming) {
      e.distance += travel;
      if (e.distance >= routeLength(g,e)) {
        // Only a breach at this route's actual endpoint costs life. Clamp
        // simultaneous breaches so their sum still matches the shared pool.
        const exitId=g.map.routes[e.routeId??0].exitId ?? 0;
        const damage=Math.min(g.lives,FOES[e.kind].leak);
        if(damage>0){
          g.exitDamage[exitId]+=damage;
          g.exitHitAt[exitId]=g.time;
          g.lives-=damage;
        }
        continue;
      }
      Object.assign(e,lanePosition(g.map,e.distance,e.lane,e.routeId));
    }
    survivors.push(e);
  }
  g.enemies = survivors;
  for (const f of g.fields) f.life-=dt;
  g.fields=g.fields.filter(f=>f.life>1e-9);
}

function routeLength(g,e) { return g.map.routes?.[e.routeId ?? 0]?.length ?? g.map.length; }

function step(g, dt) {
  g.time += dt;
  if(g.era>=4)restoreTowers(g,dt);
  for (const p of g.shots) p.life -= dt;
  g.shots = g.shots.filter(p => p.life > 0);
  for (const reward of g.rewards) reward.life -= dt;
  g.rewards = g.rewards.filter(reward => reward.life > 0);

  if (g.phase==='intermission') {
    towersAct(g,dt);troopsAct(g,dt);
    g.intermissionRemaining=Math.max(0,g.intermissionRemaining-dt);
    if (g.intermissionRemaining<1e-8) nextWave(g);
    return;
  }
  g.waveClock+=dt;
  const end=g.stage.pushes[g.pushIndex].first+g.stage.pushes[g.pushIndex].count;
  if (g.spawned < end) {
    g.spawnTimer -= dt;
    while (g.spawned<end && g.spawnTimer <= 1e-9) {
      const timeline = g.stage.arrivals;
      const arrival = timeline[g.spawned];
      spawn(g,arrival);
      g.spawned++;
      if (g.spawned < end) g.spawnTimer += timeline[g.spawned].at-arrival.at;
    }
  }
  for (const flight of g.flights) {
    flight.remaining-=dt;
    if (flight.remaining>1e-9) continue;
    const target=g.enemies.find(e=>e.id===flight.targetId && e.hp>0);
    if (target) hit(target,flight.damage);
  }
  g.flights=g.flights.filter(f=>f.remaining>1e-9);
  towersAct(g,dt);
  const blocked = troopsAct(g,dt);
  march(g,dt,blocked);
  if (g.lives <= 0) {
    g.phase = 'lost';
    report(g,'lost');
  } else if (g.spawned === g.totalEnemies && g.enemies.length === 0) {
    g.phase = 'won';
    report(g,'won');
  } else if (g.spawned===end && !g.enemies.length) {
    g.phase='intermission';g.intermissionRemaining=intermissionSeconds;
    g.fields.length=0;g.flights.length=0;
    report(g,'rest');
  }
}

export function tick(g, dt) {
  if (!Number.isFinite(dt) || dt <= 0 || (g.phase!=='wave' && g.phase!=='intermission')) return;
  // A bounded step keeps blocker collisions stable at every presentation speed.
  for (let remaining = dt; remaining > 1e-9 && (g.phase==='wave' || g.phase==='intermission'); remaining -= .05) {
    step(g,Math.min(.05,remaining));
  }
}
