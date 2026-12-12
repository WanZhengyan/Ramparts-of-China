import assert from 'node:assert/strict';
import {mkdirSync,readdirSync,readFileSync,writeFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ACTIVE_BALANCE} from '../../balance.mjs';
import {measure,MODES,POLICIES} from './measure.mjs';
import {BASE_PROFILE,calibrate,loss} from './search.mjs';
import {withEvaluators} from './pool.mjs';

const root=path.dirname(fileURLToPath(new URL('../../balance.mjs',import.meta.url)));
const ledgerFile=path.join(root,'docs/balance-history-101-200.json');
const sourceFile=path.join(root,'balance.mjs');
const historic='6e73fc71ab8531477b63007fcf6301b485395431';
function selectedSource(source,profile){
  const pattern=/export const ACTIVE_BALANCE = Object\.freeze\([\s\S]*?\);/;
  assert.match(source,pattern);
  return source.replace(pattern,`export const ACTIVE_BALANCE = Object.freeze(${JSON.stringify(profile,null,2)});`);
}
function readVersions(){
  const ledger=JSON.parse(readFileSync(ledgerFile,'utf8')),profiles=new Map([[100,BASE_PROFILE]]);
  for(const row of ledger.versions){
    assert.equal(row.v,100+profiles.size);assert.ok(profiles.has(row.from));
    profiles.set(row.v,{...profiles.get(row.from),...row.delta});
  }
  assert.equal(profiles.size,101);assert.equal(new Set(ledger.versions.map(v=>JSON.stringify(profiles.get(v.v)))).size,100);
  return {...ledger,profiles};
}
function gateTable(records,mode,policy){
  const byMode=records.filter(r=>r.mode===mode),names=['Jinzhou','Xi’an','Chengdu','Hangzhou','Nanjing','Beijing'];
  const header='| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |\n|---|---:|---:|---:|---:|---:|---:|';
  return [header,...names.map((city,col)=>'| '+city+' | '+byMode.filter((_,i)=>i%6===col).map(r=>r[policy].lives).join(' | ')+' |')].join('\n');
}
function assertReplay(row,measured){
  assert.equal(row.digest,measured.digest,`v${row.v} outcome hash`);
  assert.deepEqual(row.results,measured.results,`v${row.v} outcomes`);
  assert.equal(row.score,loss(measured),`v${row.v} score`);
}
function majorResults(row){return MODES.map(mode=>'| '+mode+' | '+POLICIES.map(policy=>`${row.results[mode][policy].wins}/36`).join(' | ')+' |').join('\n');}
function report(history,probes,measured){
  const first=history[0],last=history.at(-1),parent=history.find(r=>r.v===last.from);
  const hard=measured.records.filter(r=>r.mode==='hard');
  const alternates=hard.filter(r=>r.active.plan==='barrage').map(r=>r.id).join(', ');
  const pressure=measured.records.filter(r=>r.mode==='normal');
  const sizes=pressure.map(r=>r.active.total),times=pressure.map(r=>r.active.seconds);
  return [
    '# Campaign balance · versions 101–200','',
    `Revision **200** is the default for the 36 era-first stages. Stages ranged from **${Math.min(...sizes)} to ${Math.max(...sizes)} attackers**. Successful Normal defenses under the active build plan lasted **${Math.round(Math.min(...times))}–${Math.round(Math.max(...times))} simulation seconds**, including the last enemies already on the road.`, '',
    '| Difficulty | Two towers, no purchases | Seven-site build order | Map-aware active play |','|---|---:|---:|---:|',majorResults(last),'',
    'The table counts cleared stages under the three scripted play styles. It measures these building decisions in the game engine. A human player’s clear rate will depend on their choices.','',
    '## Play styles and progression','',
    '- **Two towers.** Build a watchtower at site 2 and a garrison at site 4. Keep the starting layout for the whole assault.',
    '- **Seven sites.** Use the same seven numbered plots on every layout. Begin with two buildings. Attempt one purchase every five simulated seconds. Build earned artillery/fire and upgrade in construction order after filling the sites.',
    '- **Map-aware play.** Measure road coverage on the current city-era map, cluster support near existing defenses, select from previously earned blueprints, and reinvest from kills every half second. If the mixed layout fails, replay with a multi-target artillery/volley cluster. Both layouts use ordinary map clicks, build costs and upgrade caps. The winning plan and gate are available with `inspect`.',
    '- **Entry state.** An individual test enters a stage with the inventory earned by clearing the six cities in each preceding era and all earlier cities in the current era. Campaign rewards are shared across difficulty settings. This allows each strategy to be tested on an unlocked late stage regardless of its earlier losses.',
    '- **Metrics.** A surviving gate after the final enemy is a win. Each hash covers every mode, stage, policy, outcome, kills, leaks and simulated time. A leak counts one enemy, including enemies that take several points off the gate. Alive enemies still on the road when the gate falls are excluded.', '',
    '## Selection and replay','',
    `All 100 numbered configurations were tested across 36 stages, three difficulty modes and three policies (**32,400 stage/mode/policy results**, plus retries for the alternate active plan). Revision 101 kept the old global settings on the new campaign and won ${first.results.normal.active.wins}/36 with active Normal play. Later revisions compared attack pressure, cadence, starting money, bounties and how those values change across eras and cities. Each new batch starts from the best configuration measured so far. The release challenge tested ${probes.length} additional local proposals against v${last.from}, minimizing the documented loss, with scores ${parent.score} for the parent and ${last.score} for v200.`, '',
    'To fit the individual routes, a preliminary sweep tested 13 global health levels against all 36 layouts, three modes and three policies. For each layout it selected a reference strength that kept active play viable on Hard and moved the seven-site Normal result toward a gate target that decreases with era and city. Run `node scripts/balance/layout-probes.mjs` to print these strengths. The numbered search varies how strongly they affect the final stage settings.', '',
    'The [ledger](balance-history-101-200.json) records each candidate’s exact changes, parent, three-mode results, score and replay digest. [The search](../scripts/balance/search.mjs) prioritizes reachable stages across the three settings, then separates regular and active play while favoring more pressure in later cities and eras. In an equal-score release challenge the first tested qualifying proposal wins.', '',
    'Run these commands from the repository root with Node.js 20 or newer.', '', '```sh',
    'node scripts/balance/run.mjs verify','node scripts/balance/run.mjs inspect 172','node scripts/balance/run.mjs materialize 172 ../ramparts-172',
    'cd ../ramparts-172','python3 -m http.server 8000','```','',
    'Open `http://localhost:8000`. The export directory must be new. `node scripts/balance/run.mjs calibrate` regenerates the current ledger, report and selected profile from the first candidate. A clone containing the original commit can also export versions 001–100 with `materialize`. [The archived report](balance-v001-100.md) gives the exact git worktree command for the original single-mode engine. [The original ledger](balance-history.json) retains all 100 earlier results.','',
    '## Remaining gate, 0–15','',
    '### Normal · seven-site build order','',gateTable(measured.records,'normal','standard'),'',
    '### Normal · map-aware active play','',gateTable(measured.records,'normal','active'),'',
    '### Hard · map-aware active play','',gateTable(measured.records,'hard','active'),'',
    alternates?`The active policy used its alternate barrage plan on Hard at ${alternates}. Stage IDs use era indices 0–5.`:'The mixed build plan was selected for every Hard stage.','',
  ].join('\n');
}
export function saveRun(history,probes){
  const selected=history.at(-1), replay=measure(selected.profile);assertReplay(selected,replay);
  const rows=history.map(({profile,...row})=>row);
  const payload='{\n"versions":[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n],\n"releaseProbes":[\n'+probes.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n}\n';
  writeFileSync(ledgerFile,payload);
  writeFileSync(path.join(root,'docs/balance.md'),report(history,probes,replay));
  writeFileSync(sourceFile,selectedSource(readFileSync(sourceFile,'utf8'),selected.profile));
}
function materialize(version,newPath,profile){
  if(!newPath)throw new Error('Pass a new output directory');const out=path.resolve(newPath);
  if(out===root || out.startsWith(root+path.sep))throw new Error('Choose a directory outside the source tree');
  mkdirSync(out);
  for(const name of readdirSync(root))if(/\.(html|mjs|css)$/u.test(name)||name==='assets')cpSync(path.join(root,name),path.join(out,name),{recursive:true});
  writeFileSync(path.join(out,'balance.mjs'),selectedSource(readFileSync(sourceFile,'utf8'),profile));
  console.log(`Playable v${version} in ${out}`);
}
function historicCommand(command,version,newPath){
  let files;
  try{files=execFileSync('git',['ls-tree','-r','--name-only',historic],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim().split('\n');}
  catch{throw new Error(`Historical v${version} needs commit ${historic} in this clone. See docs/balance-v001-100.md.`);}
  const scratch=mkdtempSync(path.join(os.tmpdir(),'ramparts-historic-'));
  try{
    for(const file of files){
      const dest=path.join(scratch,file);mkdirSync(path.dirname(dest),{recursive:true});
      writeFileSync(dest,execFileSync('git',['show',`${historic}:${file}`],{cwd:root,maxBuffer:32*1024*1024}));
    }
    const args=[path.join(scratch,'scripts/balance/run.mjs'),command,String(version)];
    if(newPath)args.push(path.resolve(newPath));execFileSync(process.execPath,args,{cwd:scratch,stdio:'inherit'});
  } finally{rmSync(scratch,{recursive:true,force:true});}
}
async function main(){
  const [command='verify',rawVersion,target]=process.argv.slice(2);const version=Number(rawVersion);
  if(command==='calibrate'){
    const {history,probes}=await withEvaluators(batch=>calibrate(batch));saveRun(history,probes);return;
  }
  if ((command==='materialize'||command==='inspect')&&Number.isInteger(version)&&version>=1&&version<=100){historicCommand(command,version,target);return;}
  const {versions,profiles,releaseProbes}=readVersions();
  if(command==='report'){
    const release=measure(profiles.get(200));
    assertReplay(versions.at(-1),release);
    writeFileSync(path.join(root,'docs/balance.md'),report(versions,releaseProbes,release));
    return;
  }
  if(command==='verify'){
    assert.deepEqual(profiles.get(200),ACTIVE_BALANCE);
    await withEvaluators(async batch=>{
      for(let start=0;start<versions.length;start+=10){const group=versions.slice(start,start+10);const results=await batch(group.map(r=>profiles.get(r.v)));group.forEach((r,i)=>assertReplay(r,results[i]));}
    });
    console.log('Replayed v101–200: 32,400 stage/mode/policy outcomes and default release verified.');return;
  }
  assert.ok(Number.isInteger(version)&&version>=101&&version<=200,'Version must be 001–200');
  if(command==='materialize'){materialize(version,target,profiles.get(version));return;}
  if(command!=='inspect')throw new Error('Use inspect, materialize, verify, report or calibrate');
  const result=measure(profiles.get(version));assertReplay(versions[version-101],result);
  console.log(`v${version}`,profiles.get(version),result.results);
  for(const mode of MODES)for(const policy of POLICIES)console.log(mode,policy,'\n'+gateTable(result.records,mode,policy));
  console.table(result.records.filter(r=>r.mode==='hard').map(r=>({stage:r.id,plan:r.active.plan,gate:r.active.lives})));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
