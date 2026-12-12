import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STAGE_ORDER,DIFFICULTIES,ERA_COUNT} from '../src/campaign.mjs';
import {getStage,getRegiment,getRegimentCounts,createGame,previewMarch} from '../src/engine.mjs';
import {regimentProfile} from '../src/regiments.mjs';

test('period names, descriptions and features agree with the illustrated guide',()=>{
  const guide=readFileSync(new URL('../docs/gameplay.md',import.meta.url),'utf8');
  const enNames=new Set(), zhNames=new Set();
  for(let era=0;era<ERA_COUNT;era++){
    const en=getRegiment(era),zh=getRegiment(era,'zh');
    assert.equal(en.length,era<4?4:5);
    assert.deepEqual(en.map(r=>r.kind),zh.map(r=>r.kind));
    const special=en.filter(r=>regimentProfile(era,r.kind).text);
    assert.equal(special.length,1);
    assert.ok(guide.includes('| '+special[0].name+' |'));
    for(const [i,row] of en.entries()){
      assert.ok(row.name&&row.description);
      assert.doesNotMatch(row.name+row.description,/\p{Script=Han}/u);
      assert.match(zh[i].name,/\p{Script=Han}/u);
      assert.match(zh[i].description,/\p{Script=Han}/u);
      enNames.add(row.name);
      zhNames.add(zh[i].name);
    }
  }
  assert.equal(enNames.size,31);
  assert.equal(zhNames.size,31);
});

test('Scout lists each attacker once and identifies actual specialists in all 630 waves',()=>{
  for(const {cityId,era} of STAGE_ORDER)for(const difficulty of DIFFICULTIES){
    const stage=getStage(cityId,era,{difficulty});
    const totals=getRegimentCounts(stage);
    assert.equal(Object.values(totals).reduce((a,b)=>a+b,0),stage.arrivals.length);
    assert.equal(totals.siege,stage.arrivals.filter(a=>a.siege).length);
    for(const wave of stage.pushes){
      const rows=stage.arrivals.slice(wave.first,wave.first+wave.count);
      const counts=getRegimentCounts(wave);
      const actual={raider:0,runner:0,brute:0,captain:0,siege:0};
      for(const row of rows)actual[row.siege?'siege':row.kind]++;
      assert.deepEqual(counts,actual);
      assert.equal(counts.siege>0,era>=4);
      if(era>=4){
        const spread=wave.exitCounts.map((_,exit)=>rows.filter(a=>a.siege&&a.exitId===exit).length);
        assert.ok(Math.max(...spread)-Math.min(...spread)<=1,stage.id+' wave '+wave.index);
      }
    }
  }
});

test('era-specific speed and melee reach the same units shown in map previews',()=>{
  const base={raider:49,runner:77,brute:39,captain:34};
  for(let era=0;era<ERA_COUNT;era++){
    const g=createGame('jinzhou',era,{difficulty:'hard'});
    const seen=new Set();
    for(const wave of g.stage.pushes){
      const march=previewMarch(g,wave.index);
      for(let t=.1;t<march.duration;t+=2.5){
        for(const unit of march.at(t)){
          const entry=g.stage.arrivals[unit.id-1];
          const role=unit.siege?'siege':unit.kind;
          const profile=regimentProfile(era,role);
          seen.add(role);
          assert.equal(unit.siege,!!entry.siege);
          assert.equal(unit.meleeInterval,era===2&&role==='raider'?.92:1.15);
          assert.ok(Math.abs(unit.speed-base[unit.kind]*g.stage.tuning.speedScale*entry.speedFactor*(profile.speed??1))<1e-7);
        }
      }
    }
    assert.equal(seen.has('siege'),era>=4);
  }
});
