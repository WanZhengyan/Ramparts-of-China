import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, TYPES, MODE_HP, callNextWave,earlyCallBonus, createGame, getStage, startCampaign, eraProgress, build, sell, upgrade, tick, getMessage } from '../engine.mjs';
import { ERA_COUNT,createProgress, getAvailableBlueprints, recordVictory } from '../campaign.mjs';

test('each city-era mission has five distinct waves, side-by-side formations and route-aware reinforcements', () => {
  assert.deepEqual(CITIES.map(c=>c.id),['jinzhou','xian','chengdu','hangzhou','nanjing','beijing']);
  const schedules=new Set();
  for (const [cityIndex,city] of CITIES.entries()) {
    for (let era=0;era<ERA_COUNT;era++) {
      const mission=getStage(city.id,era);
      assert.equal(mission.index,era*6+cityIndex);
      assert.equal(mission.pressureIndex,mission.index+1);
      assert.equal(mission.difficulty,'normal');
      assert.equal(mission.pushes.length,5);
      assert.ok(mission.arrivals.length>=100);
      assert.equal(mission.pushes.reduce((n,p)=>n+p.count,0),mission.arrivals.length);
      for(const [i,push] of mission.pushes.entries()){
        assert.equal(push.index,i);
        assert.ok(push.name.en && push.name.zh && push.startsAt<push.endsAt);
        assert.ok(mission.arrivals.slice(push.first,push.first+push.count).every(a=>a.pushIndex===i));
        assert.equal(Object.values(push.counts).reduce((a,b)=>a+b,0),push.count);
      }
      assert.deepEqual(city.positionAt(city.length),city.gate);
      const rosters=mission.arrivals.map(entry=>entry.kind);
      schedules.add(rosters.join(','));
      assert.ok(getStage(city.id,era,{spacingScale:1}).duration>=150);
      assert.ok(mission.arrivals.every((entry,i)=>i===0 || entry.at>=mission.arrivals[i-1].at));
      const pair=mission.arrivals.find((a,i)=>i>0 && a.at===mission.arrivals[i-1].at);
      assert.ok(pair && pair.columns>=2);
      assert.ok(mission.pushes.every(p=>p.routeCounts.reduce((a,b)=>a+b,0)===p.count));
      assert.equal(Object.values(mission.counts).reduce((sum,n)=>sum+n,0),rosters.length);
      const g=createGame(city.id,era,{startingGold:10000,allowedTypes:Object.keys(TYPES),healthScale:.02,spacingScale:1});
      for (const site of g.map.slots) {build(g,site.id,'archer');upgrade(g,site.id);upgrade(g,site.id);}
      assert.ok(startCampaign(g));
      assert.equal(startCampaign(g),false);
      for (let i=0;i<3200 && ['wave','intermission'].includes(g.phase);i++) {
        tick(g,.25);
        assert.equal(g.era,era);
      }
      assert.equal(g.phase,'won');
      assert.equal(g.spawned,g.totalEnemies);
      assert.equal(g.pushIndex,4);
      assert.equal(eraProgress(g).fraction,1);
      assert.match(getMessage(g,'en'),new RegExp(city.name.en));
    }
  }
  assert.equal(schedules.size,6*ERA_COUNT);
});

test('first stage is winnable with a fresh inventory and real-time kill income', () => {
  const g=createGame();
  assert.deepEqual(new Set(g.allowedTypes),new Set(['archer','barracks']));
  assert.ok(build(g,0,'archer'));
  assert.ok(build(g,1,'barracks'));
  assert.ok(startCampaign(g));
  const next=[3,4,7,8];
  while(['wave','intermission'].includes(g.phase)) {
    if(next.length && build(g,next[0],'archer')) next.shift();
    const before=g.gold, kills=g.kills;
    const known=new Set(g.rewards.map(r=>r.id));
    tick(g,.25);
    const newRewards=g.rewards.filter(r=>!known.has(r.id));
    assert.equal(g.kills-kills,newRewards.length);
    assert.equal(g.gold-before,newRewards.reduce((sum,r)=>sum+r.amount,0));
  }
  assert.equal(g.phase,'won');
  assert.ok(g.time<600);
  assert.equal(g.era,0);
  assert.equal(g.spawned,g.totalEnemies);
});

test('earned blueprints, minimum eras and explicit mission caps are authoritative', () => {
  const initial=createProgress();
  const locked=createGame('beijing',5,{progress:initial,allowedTypes:Object.keys(TYPES)});
  assert.equal(startCampaign(locked),false);
  assert.equal(build(locked,0,'archer'),false);
  const first=createGame('jinzhou',0,{progress:initial,allowedTypes:Object.keys(TYPES)});
  assert.equal(build(first,0,'artillery'),false);
  let progress=initial;
  for (const map of CITIES) progress=recordVictory(progress,map.id,0,10,'prehistory-'+map.id);
  assert.ok(getAvailableBlueprints(progress,1).includes('artillery'));
  assert.ok(getAvailableBlueprints(progress,0).includes('artillery'));
  assert.equal(build(createGame('xian',0,{progress}),0,'artillery'),true);
  assert.ok(getAvailableBlueprints(progress,1).includes('drum'));
  assert.equal(build(createGame('xian',0,{progress}),0,'drum'),false);
  const next=createGame('jinzhou',1,{progress,maxLevel:{artillery:1}});
  assert.ok(build(next,0,'artillery'));
  assert.equal(upgrade(next,0),false);
  assert.ok(sell(next,0));
  assert.equal(next.towers.length,0);
  assert.equal(build(createGame('jinzhou',1,{allowedTypes:['ballista']}),0,'ballista'),false);
});

test('an undefended gate loses and cannot restart or accept purchases', () => {
  const g=createGame();
  startCampaign(g);tick(g,600);
  assert.equal(g.phase,'lost');
  assert.equal(g.lives,0);
  assert.equal(g.gold,g.stage.startGold);
  assert.equal(g.kills,0);
  assert.equal(startCampaign(g),false);
  assert.equal(build(g,0,'archer'),false);
});

test('balance overrides change their measured quantity while instances remain independent', () => {
  const common={allowedTypes:['archer'],healthScale:1,speedScale:1,damageScale:1,spacingScale:1,startingGold:120};
  const a=createGame('chengdu',2,common);
  const b=createGame('chengdu',2,{...common,healthScale:2,speedScale:.5,spacingScale:2,startingGold:250});
  assert.equal(a.gold,120);assert.equal(b.gold,250);
  assert.ok(Math.abs(a.campaignDuration*2-b.campaignDuration)<.001);
  startCampaign(a);startCampaign(b);tick(a,.3);tick(b,.3);
  assert.ok(Math.abs(b.enemies[0].maxHp-2*a.enemies[0].maxHp)<=1);
  assert.equal(b.enemies[0].speed,.5*a.enemies[0].speed);
});

test('higher difficulties deploy more enemies with greater HP while preserving gate life', () => {
  const samples=[];
  for(const difficulty of ['easy','normal','hard']){
    const g=createGame('jinzhou',0,{difficulty,healthScale:1});
    assert.equal(g.difficulty,difficulty);
    assert.equal(g.stage.difficulty,difficulty);
    assert.equal(g.lives,15);
    startCampaign(g);tick(g,.25);
    samples.push({hp:g.enemies[0].maxHp,stage:g.stage});
    assert.equal(g.enemies[0].maxHp,Math.round(30*MODE_HP[difficulty]));
  }
  assert.ok(samples[0].hp<samples[1].hp && samples[1].hp<samples[2].hp);
  const [easy,normal,hard]=samples.map(s=>s.stage);
  assert.ok(easy.arrivals.length<normal.arrivals.length && normal.arrivals.length<hard.arrivals.length);
  assert.ok(hard.arrivals.length>=normal.arrivals.length*1.30);
  assert.ok(easy.totalHp<normal.totalHp && normal.totalHp<hard.totalHp);
  assert.equal(getStage('jinzhou',0,{difficulty:'bad-value'}).difficulty,'normal');
});

test('scout reports distinguish all assaults and sum actual rounded spawn HP across three modes',()=>{
  const totals=new Set();
  for (const city of CITIES) for (let era=0;era<ERA_COUNT;era++) {
    let previous=0;
    for (const difficulty of ['easy','normal','hard']) {
      const g=createGame(city.id,era,{difficulty,allowedTypes:['archer']});
      const {stage}=g;
      assert.equal(stage.totalHp,stage.arrivals.reduce((n,a)=>n+a.hp,0));
      assert.equal(stage.totalHp,stage.pushes.reduce((n,p)=>n+p.totalHp,0));
      assert.ok(stage.totalHp>previous);
      previous=stage.totalHp;
      if (difficulty==='normal') totals.add(stage.totalHp);
      startCampaign(g);
      tick(g,.3);
      assert.equal(g.enemies[0].maxHp,stage.arrivals[0].hp);
    }
  }
  assert.equal(totals.size,6*ERA_COUNT);
});

test('a cleared wave stops reinforcements, allows construction, grants the early-call reward only once and autostarts after waiting',()=>{
  const g=createGame('jinzhou',0,{startingGold:3000,healthScale:.01,allowedTypes:['archer']});
  for(const site of g.map.slots.slice(0,-1)) build(g,site.id,'archer');
  startCampaign(g);
  assert.equal(callNextWave(g),false);
  while(g.phase==='wave')tick(g,.2);
  assert.equal(g.phase,'intermission');
  assert.equal(g.spawned,g.stage.pushes[0].count);
  assert.equal(g.enemies.length,0);
  const before=g.spawned;
  tick(g,2);
  assert.equal(g.spawned,before);
  assert.ok(build(g,g.map.slots.at(-1).id,'archer'));
  const funds=g.gold, bonus=earlyCallBonus(g);
  assert.ok(bonus>0);
  assert.ok(callNextWave(g));
  assert.equal(g.gold,funds+bonus);
  assert.equal(callNextWave(g),false);
  assert.equal(g.pushIndex,1);
  while(g.phase==='wave')tick(g,.2);
  assert.equal(g.phase,'intermission');
  tick(g,g.intermissionRemaining+.1);
  assert.equal(g.phase,'wave');
  assert.equal(g.pushIndex,2);
});

test('coordinated columns spawn on the same tick on one route and stay abreast in separate lanes',()=>{
  const g=createGame('beijing',2,{difficulty:'hard',allowedTypes:['archer']});
  const entry=g.stage.arrivals.find(a=>a.columns>=2);
  startCampaign(g);tick(g,entry.at+.02);
  const squad=g.enemies.filter(e=>e.formation===entry.formation);
  assert.equal(squad.length,entry.columns);
  assert.equal(new Set(squad.map(e=>e.routeId)).size,1);
  assert.equal(new Set(squad.map(e=>e.distance)).size,1);
  assert.equal(new Set(squad.map(e=>e.lane)).size,entry.columns);
  assert.ok(Math.hypot(squad[0].x-squad[1].x,squad[0].y-squad[1].y)>8);
});
