import {createHash} from 'node:crypto';
import {build, CITIES, createGame, getOptions, getStats, startCampaign, tick, TYPES, upgrade} from '../../engine.mjs';
import {stageTuning} from '../../balance.mjs';
import {createProgress, getAvailableBlueprints, recordVictory} from '../../campaign.mjs';

// Both policies receive the inventory a first clear of all preceding stages would earn.
// Results on later maps remain measurable even when a tested policy has lost an earlier map.
function campaignLoadouts() {
  let progress = createProgress();
  const stages = [];
  for (const city of CITIES) {
    for (let era = 0; era < 6; era++) {
      stages.push({city, era, progress, allowedTypes:getAvailableBlueprints(progress, era)});
      progress = recordVictory(progress, city.id, era, 1, `balance-${city.id}-${era}`);
    }
  }
  return stages;
}

const lookup = new Map();
function coverage(map, slot, range) {
  const key = `${map.id}/${slot.id}/${range}`;
  if (lookup.has(key)) return lookup.get(key);
  let score = 0;
  for (let distance = 0; distance < map.length; distance += 18) {
    const point = map.positionAt(distance);
    if (Math.hypot(point.x-slot.x, point.y-slot.y) <= range) {
      score += 1.3 - .55 * distance / map.length;
    }
  }
  lookup.set(key,score);
  return score;
}

function siteFor(game,type) {
  const range = getStats(game,type).range;
  const support = type==='barracks' || type==='stable';
  let best, highest = -Infinity;
  for (const slot of game.map.slots) {
    if (game.towers.some(t=>t.slotId===slot.id)) continue;
    let score = coverage(game.map,slot,range);
    if (type==='drum') score += 18*game.towers.filter(t=>Math.hypot(t.x-slot.x,t.y-slot.y)<range).length;
    if (support) {
      const rally = game.map.positionAt(slot.rallyDistance);
      score += 14 * game.towers.filter(t=>Math.hypot(t.x-rally.x,t.y-rally.y) < t.range).length;
    }
    if (score>highest) {best=slot; highest=score;}
  }
  return best?.id;
}

function opening(game) {
  build(game,1,'archer');
  build(game,3,'barracks');
}

function constructionPlan(game) {
  const available = game.allowedTypes;
  const select = (...types) => types.find(t=>available.includes(t)) ?? 'archer';
  const dense = game.stage.counts.runner + game.stage.counts.raider > game.stage.counts.brute * 4;
  return [
    select('fire','archer'), select('volley',dense ? 'artillery':'fire','archer'),
    select('frost','barracks'), select('volley','artillery','fire','archer'),
    select('beacon','fire','archer'), select('drum','archer'), select('ballista','fire','archer'),
    select('volley','artillery','archer'), select('barracks','archer'), select('fire','archer'),
  ];
}

function reinvest(game, plan) {
  // Build a cluster first, reinforce its two main attackers, then fill remaining sites.
  for (;;) {
    const n = game.towers.length;
    if (n>=2) {
      const priority=game.towers.filter(t => (t.type==='volley' || t.type==='fire' || t.type==='archer' || t.type==='artillery') && getOptions(game,t.slotId).upgradeCost!=null);
      const powerSpike = priority.find(t=>t.level===1 && t.type==='volley');
      const next=powerSpike ?? priority.find(t=>t.level===1 && (n>=4 || (n>=2 && t.type==='fire'))) ?? priority.find(t=>n>=5 && t.type==='volley');
      if (next) { if (!upgrade(game,next.slotId)) return; continue; }
    }
    if (n<Math.min(plan.length,game.map.slots.length)) {
      const type = plan[n];
      if (game.gold < TYPES[type].cost) return;
      if (!build(game,siteFor(game,type),type)) return;
      continue;
    }
    const next = game.towers.find(t=>getOptions(game,t.slotId).upgradeCost!=null);
    if (!next || !upgrade(game,next.slotId)) return;
  }
}

function simulate(profile, stage, policy) {
  const {city,era,allowedTypes,progress} = stage;
  const game = createGame(city.id,era,{...stageTuning(profile,city.id,era),allowedTypes,progress});
  const plan = constructionPlan(game);
  const standardSlots=[0,1,3,5,7,4,8];
  const standardTypes=['archer','barracks',allowedTypes.includes('artillery')?'artillery':'archer','archer','barracks',allowedTypes.includes('fire')?'fire':'archer','archer'];
  function standardPurchase() {
    const n=game.towers.length;
    if (n<standardSlots.length) build(game,standardSlots[n],standardTypes[n]);
    else for (const t of game.towers) if (upgrade(game,t.slotId)) return;
  }
  if (policy==='fixed') opening(game);
  else if (policy==='standard') {standardPurchase(); standardPurchase();}
  else reinvest(game,plan);
  startCampaign(game);
  for (let turn=0; turn<360 && game.phase==='wave'; turn++) {
    tick(game,.5);
    if (game.phase==='wave' && policy==='active') reinvest(game,plan);
    if (game.phase==='wave' && policy==='standard' && turn%10===9) standardPurchase();
  }
  if (!['won','lost'].includes(game.phase)) throw new Error(`unresolved ${city.id}/${era} at ${game.time}`);
  return {
    won:game.phase==='won', lives:game.lives, kills:game.kills,
    leaks:game.spawned-game.kills-game.enemies.length, total:game.totalEnemies,
  };
}

let stages;
export function measure(profile) {
  stages ??= campaignLoadouts();
  const records = stages.map(stage=>({id:`${stage.city.id}-${stage.era}`, fixed:simulate(profile,stage,'fixed'), standard:simulate(profile,stage,'standard'), active:simulate(profile,stage,'active')}));
  const aggregate = policy => {
    const outcomes = records.map(row=>row[policy]);
    return {wins:outcomes.filter(s=>s.won).length, lives:outcomes.reduce((s,r)=>s+r.lives,0), leaks:outcomes.reduce((s,r)=>s+r.leaks,0)};
  };
  return { fixed:aggregate('fixed'), standard:aggregate('standard'), active:aggregate('active'), digest:createHash('sha256').update(JSON.stringify(records)).digest('hex').slice(0,16), records };
}
