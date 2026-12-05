import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, TYPES, createGame, getStage, startCampaign, eraProgress, build, sell, upgrade, tick, getMessage } from '../engine.mjs';
import { createProgress, getAvailableBlueprints, recordVictory } from '../campaign.mjs';

test('six maps each have six independent fixed-era missions and unique encounter scripts', () => {
  assert.deepEqual(CITIES.map(c=>c.id),['jinzhou','xian','chengdu','hangzhou','nanjing','beijing']);
  const schedules=new Set();
  for (const [cityIndex,city] of CITIES.entries()) {
    for (let era=0;era<6;era++) {
      const mission=getStage(city.id,era);
      assert.equal(mission.index,cityIndex*6+era);
      assert.equal(mission.difficulty,mission.index+1);
      assert.deepEqual(city.positionAt(city.length),city.gate);
      const rosters=mission.arrivals.map(entry=>entry.kind);
      schedules.add(rosters.join(','));
      assert.ok(mission.duration>10);
      assert.ok(mission.arrivals.every((entry,i)=>i===0 || entry.at>mission.arrivals[i-1].at));
      assert.equal(Object.values(mission.counts).reduce((sum,n)=>sum+n,0),rosters.length);
      const g=createGame(city.id,era,{startingGold:10000,allowedTypes:Object.keys(TYPES),healthScale:.15});
      for (const site of city.slots) build(g,site.id,'archer');
      assert.ok(startCampaign(g));
      assert.equal(startCampaign(g),false);
      for (let i=0;i<1800 && g.phase==='wave';i++) {
        tick(g,.25);
        assert.equal(g.era,era);
      }
      assert.equal(g.phase,'won');
      assert.equal(g.spawned,g.totalEnemies);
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
  const progress=recordVictory(initial,'jinzhou',0,10,'opening-clear');
  assert.ok(getAvailableBlueprints(progress,1).includes('artillery'));
  assert.ok(!getAvailableBlueprints(progress,0).includes('artillery'));
  assert.equal(build(createGame('xian',0,{progress}),0,'artillery'),false);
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
  assert.ok(Math.abs((a.campaignDuration-.2)*2-(b.campaignDuration-.2))<.001);
  startCampaign(a);startCampaign(b);tick(a,.3);tick(b,.3);
  assert.ok(Math.abs(b.enemies[0].maxHp-2*a.enemies[0].maxHp)<=1);
  assert.equal(b.enemies[0].speed,.5*a.enemies[0].speed);
});
