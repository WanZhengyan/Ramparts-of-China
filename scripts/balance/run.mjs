import assert from 'node:assert/strict';
import {mkdirSync, readdirSync, readFileSync, writeFileSync, cpSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ACTIVE_BALANCE, NEUTRAL_BALANCE} from '../../balance.mjs';
import {measure} from './measure.mjs';
import {calibrate,loss} from './search.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const historyFile=path.join(root,'docs/balance-history.json');
const balanceFile=path.join(root,'balance.mjs');
const versionName=v=>String(v).padStart(3,'0');
function selectedSource(source,profile) {
  const declaration=`export const ACTIVE_BALANCE = Object.freeze(${JSON.stringify(profile,null,2)});`;
  const pattern=/export const ACTIVE_BALANCE = Object\.freeze\([\s\S]*?\);/;
  if(!pattern.test(source)) throw new Error('Active profile declaration missing');
  return source.replace(pattern,declaration);
}
function saveLedger(history,probes){
  const rows=history.map(({profile,...row})=>row);
  const text='{\n"versions":[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n],\n"releaseProbes":[\n'+probes.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n}\n';
  writeFileSync(historyFile,text);
}
function loadLedger() {
  const ledger=JSON.parse(readFileSync(historyFile,'utf8'));
  const profiles=[NEUTRAL_BALANCE];
  for(const row of ledger.versions){
    assert.equal(row.v,profiles.length);
    assert.ok(row.from>=0 && row.from<row.v);
    profiles.push({...profiles[row.from],...row.delta});
  }
  assert.equal(new Set(profiles.slice(1).map(p=>JSON.stringify(p))).size,100);
  return {...ledger,profiles};
}
function table(result,policy){
  const cells = [];
  for(let i=0;i<36;i+=6){
    const block=result.records.slice(i,i+6);
    cells.push('| '+block[0].id.split('-')[0]+' | '+block.map(r=>r[policy].lives).join(' | ')+' |');
  }
  return '| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |\n|---|---:|---:|---:|---:|---:|---:|\n'+cells.join('\n');
}
function report(history,probes) {
  const first=history[0], last=history.at(-1), parent=history[last.from-1], measured=measure(last.profile);
  const lines=[
    '# Campaign balance, versions 001–100', '',
    `Release **100** was measured on 36 city-era stages. The two-tower opener cleared **${last.fixed.wins}/36**, the regular seven-site plan cleared **${last.standard.wins}/36**, and the coverage-based reinvesting plan cleared **${last.active.wins}/36**. Beijing Modern ended with **${measured.records.at(-1).active.lives}/15** gate strength under the reinvesting plan.`, '',
    `Each numbered version is a distinct playable parameter set evaluated in ${36*3} deterministic games. Across 100 versions this is **10,800 games**, plus ${probes.length} unnumbered candidates for the final release. Results describe the specific scripted policies below. Human players may obtain different results.`, '',
    '## Reproduce or play a historical version', '',
    'Run these commands from the repository root with Node.js 20 or later. The tools use built-in Node.js modules.', '',
    '```sh','node scripts/balance/run.mjs verify','node scripts/balance/run.mjs inspect 042','node scripts/balance/run.mjs materialize 042 ../ramparts-042','cd ../ramparts-042','python3 -m http.server 8000','```','',
    'Open `http://localhost:8000` to play that revision through the normal website. The export must be a new directory outside the source tree. The live website uses revision 100. `node scripts/balance/run.mjs calibrate` reruns the adaptive search and writes the release profile, ledger and this report.', '',
    '## Policies and metrics', '',
    '- **Fixed opener.** Build a watchtower on site 2 and a garrison on site 4 before combat. Make no further purchases.',
    '- **Regular seven-site plan.** Use the same site and role sequence on every map. Start with two structures, then attempt one purchase every five simulation seconds. Fill seven sites, then upgrade in build order. This policy spends kill income and uses artillery and fire after they are earned.',
    '- **Coverage-based reinvestment.** Estimate how much road each potential tower can cover. Place a garrison within range of supporting towers, use earned fire, multi-target and support buildings, and prioritize the second level of the volley tower. Check for purchases every half second. All purchases use the mission’s starting funds and actual combat bounties.',
    '- **Loadout.** Each independent stage begins with exactly the inventory earned by clearing preceding stages in campaign order. This models replay on a legitimately unlocked map even when a policy fails an earlier test.',
    '- **Outcome.** A clear requires a standing gate after the last enemy. Leaks count units crossing the gate before the result, including on a loss. Remaining gate runs from zero to fifteen. Each digest covers every stage and policy, including kills and leak counts.', '',
    '## Selection', '',
    `Version 001 used neutral multipliers and returned ${first.fixed.wins}/${first.standard.wins}/${first.active.wins} wins for fixed/regular/reinvesting play. The search compared changes to enemy health, movement, arrival spacing, opening funds, kill bounties and tower power, including separate city and era curves. Later batches challenge the best previously measured revision.`, '',
    `The scoring function in [search.mjs](../scripts/balance/search.mjs) prioritizes viable active defense in all 36 stages, then a harder later campaign for regular play. The final release challenged version ${versionName(last.from)} (loss ${parent.score}) with ${probes.length} alternative local adjustments. Version 100 scored ${last.score}. The finalist must produce a new measured outcome digest and match or beat the previous best loss. Tied eligible scores use the first proposal in source order. The complete [ledger](balance-history.json) records each parent, changed settings, three results and digest, plus all release probes.`, '',
    '## Remaining gate by policy', '', 'Zero means the gate fell. Full strength is 15.', '',
    '### Regular seven-site plan','',table(measured,'standard'),'', '### Coverage-based reinvestment','',table(measured,'active'),'', '### Fixed opener','',table(measured,'fixed'),''
  ];
  writeFileSync(path.join(root,'docs/balance.md'),lines.join('\n'));
}
function check(row,result) {
  for(const key of ['digest','fixed','standard','active']) assert.deepEqual(result[key],row[key],`v${row.v} ${key}`);
  assert.equal(+loss(result).toFixed(3),row.score);
}
function materialize(version, destination, profile) {
  if(!destination) throw new Error('Pass a new output directory');
  const target=path.resolve(destination);
  if(target===path.resolve(root) || target.startsWith(root))throw new Error('Choose a directory outside the source tree');
  mkdirSync(target); // Refuse to replace existing work.
  for(const name of readdirSync(root)) if(/\.(html|mjs|css)$/u.test(name) || name==='assets')cpSync(path.join(root,name),path.join(target,name),{recursive:true});
  writeFileSync(path.join(target,'balance.mjs'),selectedSource(readFileSync(balanceFile,'utf8'),profile));
  console.log(`Playable v${versionName(version)} in ${target}`);
}
const [command='verify', versionArg, target] = process.argv.slice(2);
if(command==='calibrate'){
  const {history,probes}=calibrate();
  const last=history.at(-1);
  check(last,measure(last.profile));
  writeFileSync(balanceFile,selectedSource(readFileSync(balanceFile,'utf8'),last.profile));
  saveLedger(history,probes); report(history,probes);
} else {
  const {versions,profiles}=loadLedger();
  if(command==='verify'){
    for(const row of versions)check(row,measure(profiles[row.v]));
    assert.deepEqual(ACTIVE_BALANCE,profiles.at(-1));
    console.log('Verified all 100 versions, 10,800 simulations and the live release.');
  } else {
    const version=Number(versionArg);
    assert.ok(Number.isInteger(version) && version>=1 && version<=100, 'Version must be 001–100');
    if(command==='materialize')materialize(version,target,profiles[version]);
    else if(command==='inspect'){
      const result=measure(profiles[version]);check(versions[version-1],result);
      console.log('v'+versionName(version),profiles[version]);
      for(const policy of ['fixed','standard','active'])console.log(policy,result[policy],'\n'+table(result,policy));
    } else throw new Error('Use verify, inspect, materialize or calibrate');
  }
}
