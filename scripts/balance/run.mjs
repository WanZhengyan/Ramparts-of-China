import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ACTIVE_BALANCE} from '../../src/balance.mjs';
import {ERA_COUNT,VERSION,STAGE_ORDER} from '../../src/campaign.mjs';
import {measure,MODES,POLICIES} from './measure.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const ledger=path.join(root,'docs/balance-v'+VERSION+'.json');
const original='6e73fc71ab8531477b63007fcf6301b485395431';
const firstMajor='85729d0f06bbd79049a0592d6ecb9de0f8824ad8';
const releaseCommits={2:'4913f3a81a48c305f027a559d6214ffd4129d8b7',3:'b8dfa2ed471d68890a0543cd1bb64a41f1662ae8',
  4:'1421d947373073eadf224dc848f2b3b5e5bf3288'};

function atCommit(commit,args) {
  let files;
  try {
    files=execFileSync('git',['ls-tree','-r','--name-only',commit],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim().split('\n');
  }catch{throw new Error('Historical replay requires Git commit '+commit+' in this clone. See docs/balance.md.');}
  const scratch=mkdtempSync(path.join(os.tmpdir(),'ramparts-replay-'));
  try{
    for(const file of files){
      const dest=path.join(scratch,file);mkdirSync(path.dirname(dest),{recursive:true});
      writeFileSync(dest,execFileSync('git',['show',commit+':'+file],{cwd:root,maxBuffer:32*1024*1024}));
    }
    execFileSync(process.execPath,[path.join(scratch,'scripts/balance/run.mjs'),...args],{cwd:scratch,stdio:'inherit'});
  }finally{rmSync(scratch,{recursive:true,force:true});}
}

function saveCurrent(target) {
  assert.ok(target,'Pass an export directory');
  const dest=path.resolve(target);
  assert.ok(!existsSync(dest)&&!dest.startsWith(root+path.sep),'Choose a new directory outside the source.');
  mkdirSync(dest);
  for(const entry of readdirSync(root)){
    if(['assets','src','index.html','play.html','site.webmanifest'].includes(entry))cpSync(path.join(root,entry),path.join(dest,entry),{recursive:true});
  }
}

function validate(run) {
  assert.equal(run.records.length,STAGE_ORDER.length*MODES.length);
  for(const record of run.records){
    assert.ok(record.active.won,record.id+' '+record.mode+' is unreachable under the adaptive plans');
    assert.equal(record.active.breaks,4,record.id+' missed a wave break');
    assert.equal(record.active.kills+record.active.leaked,record.active.total);
    assert.equal(record.active.usedRoads,record.active.roadCount,record.id+' has unused routes');
    assert.equal(record.active.waves.length,5);
    {
      const {forts,assigned,perWave,damage,lives}=record.active;
      assert.ok(forts>=2 && forts<=3,record.id+' fort count');
      assert.equal(damage.length,forts);
      assert.equal(damage.reduce((a,b)=>a+b,0),15-lives,record.id+' shared gate pool');
      for(const counts of perWave) {
        assert.equal(counts.length,forts);
        assert.ok(Math.min(...counts)>0 && Math.max(...counts)-Math.min(...counts)<=1,record.id+' uneven fort deployment');
      }
      assert.equal(assigned.reduce((a,b)=>a+b,0),record.active.total);
      assert.ok(Math.max(...assigned)-Math.min(...assigned)<=1,record.id+' uneven stage distribution');
    }
  }
  for(let i=0;i<run.records.length;i+=3){
    const [easy,normal,hard]=run.records.slice(i,i+3);
    assert.ok(hard.active.total>normal.active.total && normal.active.total>easy.active.total,hard.id+' enemy count scaling');
    assert.ok(hard.active.hp>normal.active.hp*1.3 && normal.active.hp>easy.active.hp,hard.id+' enemy health scaling');
  }
  const standard=MODES.map(m=>run.results[m].standard.wins);
  assert.ok(standard[0]>standard[1] && standard[1]>standard[2],'Difficulty levels must distinguish ordinary play');
  assert.ok(run.records.find(r=>r.id==='jinzhou-0'&&r.mode==='normal').standard.lives>=10);
}

function condensed(run) {
  return {release:VERSION,eras:ERA_COUNT,stages:STAGE_ORDER.length,digest:run.digest,results:run.results,
    stagesByMode:run.records.map(({id,mode,fixed,standard,active})=>({id,mode,
      enemies:active.total,totalHp:active.hp,waves:active.waves,roads:active.usedRoads,
      nominalSeconds:active.duration,waveGapRanges:active.gaps,speedRange:active.speedRange,
      forts:active.forts,assigned:active.assigned,fortHp:active.fortHp,perWave:active.perWave,damage:active.damage,
      fixed:fixed.lives,standard:standard.lives,active:active.lives,
      activeLeaks:active.leaked,seconds:active.seconds,early:active.early,plan:active.plan}))};
}
const [requested='verify',raw,target]=process.argv.slice(2);
const command=requested==='--check'||requested==='check'?'verify':requested;
const version=Number(raw);
if(['inspect','materialize','verify'].includes(command)&&Number.isInteger(version)&&version>=1&&version<=200){
  const args=command==='verify'?[command]:[command,String(version)];
  if(target)args.push(path.resolve(target));
  atCommit(version<=100?original:firstMajor,args);
}else if(command==='verify-release'&&releaseCommits[version]){
  atCommit(releaseCommits[version],['verify']);
}else if(command==='materialize'&&raw==='current'){
  saveCurrent(target);
}else if(['verify','record','inspect','frames','report','seedcheck'].includes(command)){
  const options={};
  if(command==='inspect'&&raw){
    assert.ok(STAGE_ORDER.some(s=>s.cityId+'-'+s.era===raw),'Unknown stage '+raw);
    options.ids=[raw];
  }
  if(command==='frames')options.frameStep=1/60;
  if(command==='seedcheck'){
    assert.ok(Number.isSafeInteger(version),'Supply an integer replay seed');
    options.seed=version;
  }
  const run=measure(ACTIVE_BALANCE,options);
  if(command==='inspect')console.log(JSON.stringify(run,null,2));
  else{
    validate(run);
    const snapshot=condensed(run);
    if(command==='record'){
      const {stagesByMode,...header}=snapshot;
      const body=JSON.stringify(header).slice(0,-1)+',\n"stagesByMode":[\n'+stagesByMode.map(row=>JSON.stringify(row)).join(',\n')+'\n]}\n';
      writeFileSync(ledger,body);
    }
    if(command==='verify'||command==='report')assert.deepEqual(snapshot,JSON.parse(readFileSync(ledger,'utf8')));
    if(command==='seedcheck'){
      const baseline=JSON.parse(readFileSync(ledger,'utf8')).stagesByMode;
      let changed=false;
      snapshot.stagesByMode.forEach((s,index)=>{
        const reference=baseline[index];
        for(const key of ['id','mode','enemies','nominalSeconds','waves','assigned'])
          assert.deepEqual(s[key],reference[key],s.id+' seed changed '+key);
        if(JSON.stringify(s.waveGapRanges)!==JSON.stringify(reference.waveGapRanges))changed=true;
      });
      if((options.seed>>>0)!==0)assert.ok(changed,'Seed must affect individual arrival timing');
    }
    console.log('Release v'+VERSION+'.',STAGE_ORDER.length+' stages, '+MODES.length+' modes; each adaptive win passed all five waves.');
    console.table(Object.fromEntries(MODES.map(m=>[m,Object.fromEntries(POLICIES.map(p=>[p,run.results[m][p].wins]))])));
    if(command==='report')console.table(snapshot.stagesByMode.map(s=>({
      stage:s.id,mode:s.mode,enemies:s.enemies,roads:s.roads,fixed:s.fixed,standard:s.standard,active:s.active,
    })));
  }
}else throw new Error('Use verify, report, frames, seedcheck <integer>, inspect <stage>, materialize current <dir>, or record.');
