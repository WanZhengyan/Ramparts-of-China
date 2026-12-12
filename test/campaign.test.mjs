import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, TYPES, MODE_HP, createGame, getStage, startCampaign, eraProgress, build, sell, upgrade, tick, getMessage } from '../engine.mjs';
import { createProgress, getAvailableBlueprints, recordVictory } from '../campaign.mjs';

test('six maps each have six independent fixed-era missions and unique encounter scripts', () => {
  assert.deepEqual(CITIES.map(c=>c.id),['jinzhou','xian','chengdu','hangzhou','nanjing','beijing']);
  const schedules=new Set();
  for (const [cityIndex,city] of CITIES.entries()) {
    for (let era=0;era<6;era++) {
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
      assert.ok(mission.arrivals.every((entry,i)=>i===0 || entry.at>mission.arrivals[i-1].at));
      assert.equal(Object.values(mission.counts).reduce((sum,n)=>sum+n,0),rosters.length);
      const g=createGame(city.id,era,{startingGold:10000,allowedTypes:Object.keys(TYPES),healthScale:.10,spacingScale:1});
      for (const site of city.slots) build(g,site.id,'archer');
      assert.ok(startCampaign(g));
      assert.equal(startCampaign(g),false);
      for (let i=0;i<1800 && g.phase==='wave';i++) {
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
  assert.equal(schedules.size,36);
});

test('first stage is winnable with a fresh inventory and real-time kill income', () => {
  const g=createGame();
  assert.deepEqual(new Set(g.allowedTypes),new Set(['archer','barracks']));
  assert.ok(build(g,0,'archer'));
  assert.ok(build(g,1,'barracks'));
  assert.ok(startCampaign(g));
  const next=[3,4,7,8];
  while(g.phase==='wave') {
    if(next.length && build(g,next[0],'archer')) next.shift();
    const before=g.gold, kills=g.kills;
    const known=new Set(g.rewards.map(r=>r.id));
    tick(g,.25);
    const newRewards=g.rewards.filter(r=>!known.has(r.id));
    assert.equal(g.kills-kills,newRewards.length);
    assert.equal(g.gold-before,newRewards.reduce((sum,r)=>sum+r.amount,0));
  }
  assert.equal(g.phase,'won');
  assert.ok(g.time<300);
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

test('difficulty changes real enemy HP while keeping the roster, timing and gate life equal', () => {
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
  const schedule=sample=>sample.stage.arrivals.map(({at,kind,pushIndex})=>[at,kind,pushIndex]);
  assert.deepEqual(schedule(samples[0]),schedule(samples[1]));
  assert.deepEqual(schedule(samples[1]),schedule(samples[2]));
  for (let i=0;i<samples[0].stage.arrivals.length;i++) {
    const [easy,normal,hard]=samples.map(sample=>sample.stage.arrivals[i].hp);
    assert.ok(easy<normal && normal<hard);
  }
  assert.equal(getStage('jinzhou',0,{difficulty:'bad-value'}).difficulty,'normal');
});

test('scout reports distinguish all 36 assaults and sum actual rounded spawn HP across three modes',()=>{
  const totals=new Set();
  for (const city of CITIES) for (let era=0;era<6;era++) {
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
  assert.equal(totals.size,36);
});
