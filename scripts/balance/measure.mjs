import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as engine from '../../src/engine.mjs';
import {ACTIVE_BALANCE, stageTuning} from '../../src/balance.mjs';
import {createProgress, DIFFICULTIES, getAvailableBlueprints, isStageUnlocked, recordVictory, STAGE_ORDER} from '../../src/campaign.mjs';

export const MODES = DIFFICULTIES;
export const POLICIES = ['fixed','standard','active'];

let loadouts;
function firstClearLoadouts() {
  if (loadouts) return loadouts;
  let progress = createProgress();
  loadouts = STAGE_ORDER.map(({cityId,era}) => {
    assert.ok(isStageUnlocked(progress,cityId,era), 'Unattainable loadout '+cityId+'-'+era);
    const stage={cityId,era,id:cityId+'-'+era,progress,allowed:getAvailableBlueprints(progress,era)};
    progress=recordVictory(progress,cityId,era,1,'benchmark-'+stage.id,'normal');
    return stage;
  });
  return loadouts;
}

const coverageCache = new WeakMap();
function routeCoverage(map, slot, range) {
  if (!coverageCache.has(map)) coverageCache.set(map,new Map());
  const cache=coverageCache.get(map);
  const key=slot.id+'/'+range;
  if (cache.has(key)) return cache.get(key);
  const roads=map.routes ?? [map];
  const coverage=roads.map(road=>{
    let score=0;
    for(let distance=10;distance<road.length;distance+=22) {
      const p=map.positionAt(distance,road.id);
      if((p.x-slot.x)**2+(p.y-slot.y)**2<=range**2) score+=1;
    }
    return score;
  });
  cache.set(key,coverage);
  return coverage;
}

// Treat both sources of a shared exit as one defended fort. Exposure to extra
// alternate routes must not give that fort a disproportionate building budget.
function fortCoverage(map,slot,range) {
  const sums=map.exits.map(()=>0),counts=map.exits.map(()=>0);
  const roads=routeCoverage(map,slot,range);
  for(const route of map.routes){
    sums[route.exitId]+=roads[route.id];
    counts[route.exitId]++;
  }
  return sums.map((sum,i)=>sum/counts[i]);
}

function fortPriorities(game) {
  const protection=game.map.exits.map(()=>0);
  for(const tower of game.towers){
    if(!offensive.has(tower.type) && !tower.stats.troops)continue;
    const slot=game.map.slots[tower.slotId];
    const exposure=fortCoverage(game.map,slot,tower.range);
    exposure.forEach((covered,i)=>{protection[i]+=covered*(.5+tower.level*.5);});
  }
  const mean=protection.reduce((a,b)=>a+b,0)/protection.length;
  return protection.map((v,i)=>(10+mean)/(10+v)*(1+Math.min(game.exitDamage?.[i]??0,8)*.15));
}

function choosePlot(game,type) {
  const range=engine.getStats(game,type).range;
  let best=-Infinity,choice;
  const camp=type==='barracks'||type==='stable';
  const priorities=game.map.exits?.length>1?fortPriorities(game):null;
  for(const slot of game.map.slots) {
    if(game.towers.some(t=>t.slotId===slot.id))continue;
    const roads=routeCoverage(game.map,slot,range);
    let score=roads.reduce((a,n)=>a+n,0)/roads.length+.75*Math.min(...roads);
    if(priorities){
      const exposure=fortCoverage(game.map,slot,range);
      score=exposure.reduce((sum,value,i)=>sum+value*priorities[i],0)/priorities.length+.40*Math.min(...exposure);
    }
    if(type==='drum') score+=16*game.towers.filter(t=>Math.hypot(t.x-slot.x,t.y-slot.y)<=range).length;
    if(camp){
      const rally=game.map.positionAt(slot.rallyDistance,slot.rallyRouteId);
      score+=8*game.towers.filter(t=>Math.hypot(t.x-rally.x,t.y-rally.y)<=t.range).length;
    }
    if(score>best){best=score;choice=slot.id;}
  }
  return choice;
}

function order(game,plan) {
  const first=(...types)=>types.find(t=>game.allowedTypes.includes(t))??'archer';
  const splash=first('tempest','volley','artillery','archer');
  const focused=first('laser','drone','repeater','fire','archer');
  if(plan==='patrol')return [first('drone','ballista','archer'),splash,first('drone','fire','archer'),
    first('gravity','pulse','frost','barracks'),splash,first('drum','archer'),
    focused,splash,first('stable','barracks'),first('drone','archer')];
  if(plan==='bombard')return [splash,splash,first('gravity','frost','artillery','archer'),focused,
    first('drum','archer'),splash,focused,first('pulse','volley','artillery','archer'),splash,focused];
  if(plan==='camp')return [first('stable','barracks'),splash,focused,splash,first('drum','archer'),
    first('gravity','pulse','frost','barracks'),focused,splash,first('stable','barracks'),focused];
  return [focused,splash,first('gravity','pulse','frost','barracks'),splash,first('drum','archer'),
    focused,first('beacon','fire','archer'),splash,first('stable','barracks'),focused];
}

const offensive = new Set(['archer','artillery','fire','volley','ballista','repeater','drone','tempest','laser','gravity']);
function invest(game,plan) {
  for(;;) {
    const n=game.towers.length;
    let project;
    if(n>=2){
      const upgrades=game.towers.filter(t=>offensive.has(t.type)&&engine.getOptions(game,t.slotId).upgradeCost!=null);
      project=upgrades.find(t=>t.level===1&&['tempest','volley','laser'].includes(t.type))
        ??upgrades.find(t=>t.level===1&&(n>=4 || t.type==='fire' || t.type==='drone'))
        ??upgrades.find(t=>n>=5&&['tempest','volley','laser'].includes(t.type));
    }
    if(project){if(!engine.upgrade(game,project.slotId))return;continue;}
    if(n>=5&&game.allowedTypes.includes('infirmary')){
      const camp=game.towers.find(t=>engine.getOptions(game,t.slotId).attachCost != null
        && game.soldiers.some(s=>s.slotId===t.slotId&&s.hp<s.maxHp*.7));
      if(camp&&engine.build(game,camp.slotId,'infirmary'))continue;
    }
    if(n<Math.min(plan.length,game.map.slots.length)){
      const type=plan[n]; if(game.gold<engine.TYPES[type].cost)return;
      if(!engine.build(game,choosePlot(game,type),type))return;
      continue;
    }
    const next=game.towers.find(t=>engine.getOptions(game,t.slotId).upgradeCost!=null);
    if(!next||!engine.upgrade(game,next.slotId))return;
  }
}

function simplePurchase(game) {
  const preferred=[0,1,3,5,7,4,8];
  const sites=preferred.filter(n=>game.map.slots.some(s=>s.id===n));
  const arsenal=['archer','barracks','artillery','archer','barracks','fire','archer'];
  const n=game.towers.length;
  if(n<sites.length) {
    const type=game.allowedTypes.includes(arsenal[n])?arsenal[n]:'archer';
    engine.build(game,sites[n],type);
  } else {
    for(const tower of game.towers)if(engine.upgrade(game,tower.slotId))return;
  }
}

const running=phase=>phase==='wave'||phase==='intermission';
function simulate(profile,stage,mode,policy,plan,frameStep,seed) {
  const game=engine.createGame(stage.cityId,stage.era,{
    progress:stage.progress,difficulty:mode,...(seed==null?{}:{seed}),...stageTuning(profile,stage.cityId,stage.era,mode),
  });
  assert.ok(game.stageUnlocked && game.era===stage.era);
  assert.deepEqual([...game.allowedTypes].sort(),stage.allowed.filter(type=>engine.TYPES[type]).sort());
  const planTypes=order(game,plan);
  if(policy==='fixed'){engine.build(game,1,'archer');engine.build(game,3,'barracks');}
  else if(policy==='standard'){simplePurchase(game);simplePurchase(game);}
  else invest(game,planTypes);
  assert.ok(engine.startCampaign(game));
  const limit=game.campaignDuration*2+500;
  let elapsed=0,turn=0,early=0;
  const breaks=new Set();
  while(running(game.phase)&&elapsed<limit){
    const subdivisions=Math.round(.5/frameStep);
    for(let step=0;step<subdivisions&&running(game.phase);step++) {
      if(game.phase==='intermission')breaks.add(game.pushIndex);
      engine.tick(game,.5/subdivisions);
      if(game.phase==='intermission')breaks.add(game.pushIndex);
      elapsed+=.5/subdivisions;
    }
    turn++;
    if(!running(game.phase))break;
    if(policy==='active'&&turn%2===0){
      invest(game,planTypes);
      if(game.phase==='intermission'&&game.soldiers.every(s=>s.hp>s.maxHp*.65)&&engine.callNextWave?.(game))early++;
    }else if(policy==='standard'&&turn%10===0)simplePurchase(game);
  }
  assert.ok(['won','lost'].includes(game.phase),'Timeout '+stage.id+'/'+mode+'/'+policy+' @'+elapsed);
  const arrivals=game.stage.arrivals;
  const usedRoutes=new Set(arrivals.map(a=>a.routeId??0));
  return {won:game.phase==='won',lives:game.lives,kills:game.kills,
    hp:game.stage.totalHp,roadCount:game.map.routes?.length??1,usedRoads:usedRoutes.size,
    waves:game.stage.pushes.map(w=>w.count),
    ...fortOutcomes(game),
    leaked:game.spawned-game.kills-game.enemies.length,total:game.totalEnemies,
    seconds:Math.round(elapsed),breaks:breaks.size,early,plan,
    builds:game.towers.map(t=>[t.slotId,t.type,t.level])};
}

function fortOutcomes(game) {
  const forts=game.map.exits.length;
  const waves=game.stage.pushes.map(()=>Array(forts).fill(0));
  const fortHp=Array(forts).fill(0);
  const timing=game.stage.pushes.map(()=>({min:Infinity,max:0}));
  const speedRange=[Infinity,0];
  let previous;

  for(const arrival of game.stage.arrivals){
    if(previous){
      const gap=arrival.at-previous.at;
      assert.ok(gap>0,'Enemies must enter one at a time');
      if(previous.pushIndex===arrival.pushIndex){
        const wave=timing[arrival.pushIndex];
        wave.min=Math.min(wave.min,gap);wave.max=Math.max(wave.max,gap);
      }
    }
    previous=arrival;
    assert.ok(Number.isFinite(arrival.speedFactor)&&arrival.speedFactor>0);
    speedRange[0]=Math.min(speedRange[0],arrival.speedFactor);speedRange[1]=Math.max(speedRange[1],arrival.speedFactor);
    fortHp[arrival.exitId]+=arrival.hp;
    assert.equal(game.map.routes[arrival.routeId].exitId,arrival.exitId,'Route/fort assignment');
    waves[arrival.pushIndex][arrival.exitId]++;
  }
  assert.deepEqual(waves,game.stage.pushes.map(w=>w.exitCounts),'Scouted wave distribution');
  const assigned=game.map.exits.map((_,i)=>waves.reduce((n,w)=>n+w[i],0));
  assert.deepEqual(assigned,game.stage.exitCounts,'Scouted stage distribution');
  assert.equal(fortHp.reduce((a,b)=>a+b,0),game.stage.totalHp);
  assert.equal(game.exitDamage.reduce((a,b)=>a+b,0),15-game.lives);
  const gaps=timing.map(({min,max})=>{
    assert.ok(min>0&&max>min,'Arrival intervals must vary within a wave');
    return [Number(min.toFixed(3)),Number(max.toFixed(3))];
  });
  assert.ok(speedRange[1]>speedRange[0],'Individual enemy speeds must vary');
  return {forts,assigned,fortHp,perWave:waves,damage:[...game.exitDamage],gaps,
    speedRange:speedRange.map(n=>Number(n.toFixed(4))),duration:Number(game.campaignDuration.toFixed(2))};
}

export function measure(profile=ACTIVE_BALANCE, options={}) {
  const modes=options.modes??MODES,policies=options.policies??POLICIES;
  const records=[];
  for(const stage of firstClearLoadouts()){
    if(options.ids && !options.ids.includes(stage.id))continue;
    for(const mode of modes){
      const row={id:stage.id,city:stage.cityId,era:stage.era,mode};
      for(const policy of policies){
        const plans=policy==='active'?['crossfire','bombard','patrol','camp']:[policy];
        for(const plan of plans){
          const attempt=simulate(profile,stage,mode,policy,plan,options.frameStep??.5,options.seed);
          if(!row[policy] || attempt.won || attempt.kills>row[policy].kills)row[policy]=attempt;
          if(attempt.won)break;
        }
      }
      records.push(row);
    }
  }
  const results={};
  for(const mode of modes){
    results[mode]={};
    for(const policy of policies){
      const list=records.filter(r=>r.mode===mode).map(r=>r[policy]);
      results[mode][policy]={wins:list.filter(r=>r.won).length,lives:list.reduce((n,r)=>n+r.lives,0),
        leaks:list.reduce((n,r)=>n+r.leaked,0)};
    }
  }
  return {records,results,digest:createHash('sha256').update(JSON.stringify(records)).digest('hex').slice(0,16)};
}
