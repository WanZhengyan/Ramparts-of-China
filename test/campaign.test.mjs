import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, TYPES, previewMarch, MODE_HP, callNextWave,earlyCallBonus, createGame, getStage, startCampaign, eraProgress, build, sell, upgrade, tick, getMessage } from '../src/engine.mjs';
import { ERA_COUNT,createProgress, getAvailableBlueprints, recordVictory } from '../src/campaign.mjs';

test('each city-era mission has five distinct waves, individual arrivals and route-aware reinforcements', () => {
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
      assert.ok(mission.arrivals.every((entry,i)=>!i || entry.at>mission.arrivals[i-1].at));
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

test('randomness changes individual stride, lateral placement and timing but keeps a fair scouting report',()=>{
  for(const city of CITIES)for(let era=0;era<ERA_COUNT;era++)for(const difficulty of ['easy','normal','hard']){
    const a=getStage(city.id,era,{difficulty,seed:29});
    const b=getStage(city.id,era,{difficulty,seed:30});
    assert.deepEqual(a.exitCounts,b.exitCounts);
    assert.deepEqual(a.counts,b.counts);
    assert.equal(a.totalHp,b.totalHp);
    assert.ok(Math.abs(a.duration-b.duration)<1e-8);
    for(const p of a.pushes){
      const rows=a.arrivals.slice(p.first,p.first+p.count);
      assert.ok(rows.every(u=>u.speedFactor>=.945 && u.speedFactor<=1.055));
      const gaps=rows.slice(1).map((u,i)=>u.at-rows[i].at);
      assert.ok(Math.min(...gaps)>.05,'never spawn two on the same simulation step');
      assert.ok(Math.max(...gaps)>Math.min(...gaps)*1.2);
      assert.ok(new Set(rows.map(u=>u.speedFactor)).size>rows.length/2);
      assert.notEqual(rows[1].at,b.arrivals[p.first+1].at);
      assert.notEqual(rows[0].laneNoise,b.arrivals[p.first].laneNoise);
    }
  }
});

test('individual speed holds throughout the march and a seed reproduces a real run',()=>{
  const create=seed=>createGame('jinzhou',0,{difficulty:'hard',seed});
  const a=create(31),b=create(31),c=create(32);
  for(const g of [a,b,c]) {
    startCampaign(g);tick(g,8);
    const speeds=g.enemies.map(e=>e.speed);
    assert.ok(g.enemies.length>=5);
    assert.ok(new Set(speeds).size>new Set(g.enemies.map(e=>e.kind)).size);
    tick(g,1);
    assert.deepEqual(g.enemies.slice(0,speeds.length).map(e=>e.speed),speeds);
  }
  assert.deepEqual(a.enemies,b.enemies);
  assert.notDeepEqual(a.enemies,c.enemies);
});

test('an unopposed preview follows each real road without changing a locked stage',()=>{
  const g=createGame('beijing',6,{difficulty:'hard',seed:33});
  assert.equal(g.stageUnlocked,false);
  for(const wave of g.stage.pushes){
    const preview=previewMarch(g,wave.index);
    const seen=g.map.exits.map(()=>new Set());
    for(let t=0;t<preview.duration;t+=.8){
      const all=preview.at(t);
      for(const enemy of all)seen[enemy.exitId].add(enemy.id);
      if(t<3)assert.deepEqual(preview.at(t,1),all.filter(e=>e.exitId===1));
    }
    assert.deepEqual(seen.map(s=>s.size),wave.exitCounts);
    assert.deepEqual(preview.at(preview.duration),[]);
  }
  assert.equal(startCampaign(g),false);
  assert.equal(g.spawned,0);
  assert.equal(g.lives,15);
  assert.equal(g.enemies.length,0);
});
