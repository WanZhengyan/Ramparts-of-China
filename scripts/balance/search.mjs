import { NEUTRAL_BALANCE } from '../../balance.mjs';
import { measure } from './measure.mjs';

// Candidate 001 preserves the engine's unscaled difficulty. The initial field deliberately explores
// enemy pressure separately from money a player can put back into the battlefield.
const seeds = [
  {},
  {health:.65, reward:1.4, funds:1.2, lateFunds:1.65},
  {health:.70, cityHealth:1.25, eraHealth:1.25, reward:1.4, funds:1.35, lateFunds:2.2},
  {health:.80, cityHealth:.90, eraHealth:1.55, reward:2.15, funds:1.75, lateFunds:2.35},
  {health:.80, cityHealth:.90, eraHealth:1.55, reward:2.70, funds:1.7, lateFunds:2.4, hangzhouHealth:1.14, chengduHealth:1.04},
  {health:.75, cityHealth:.96, eraHealth:1.65, reward:2.3, funds:1.8, lateFunds:2.5, spacing:1.04, hangzhouHealth:1.20},
  {health:.75, cityHealth:1, eraHealth:1.8, reward:2.25, funds:1.8, lateFunds:2.35, speed:.92, lateSpeed:1.06, hangzhouHealth:1.17},
  {health:.80, cityHealth:1.05, eraHealth:1.30, reward:2.15, funds:1.75, lateFunds:2.35, hangzhouHealth:1.24, chengduHealth:1.10},
  {health:.72, cityHealth:1.20, eraHealth:1.30, reward:2.20, funds:1.70, lateFunds:2.25, hangzhouHealth:1.23, chengduHealth:1.08},
  {health:.78, cityHealth:.95, eraHealth:1.55, reward:2.4, funds:1.75, lateFunds:2.4, damage:.97, hangzhouHealth:1.27, chengduHealth:1.10, xianHealth:.98},
];
const axes = [
  ['health','cityHealth'], ['funds','lateFunds'], ['reward','lateReward'],
  ['chengduHealth','hangzhouHealth'], ['speed','lateSpeed'], ['eraHealth','finaleHealth'],
  ['xianHealth','nanjingHealth'], ['spacing','lateSpacing'], ['cityHealth','lateFunds'],
];

// A clear is more important than a perfect gate. Seek a forgiving introduction and a
// tense but survivable final map; allow some leaks rather than optimizing perfect play.
export function loss({records, standard, active}) {
  const first=records[0], last=records.at(-1);
  const minLives=Math.min(...records.map(r=>r.active.lives));
  const viable = 3500*(36-active.wins) + 400*Number(!first.fixed.won) + 300*Number(last.standard.won);
  const regular = 100*Math.max(0,18-standard.wins,standard.wins-30) + 9*Math.abs(standard.wins-25);
  const cities=[], eras=[];
  for(let j=0;j<6;j++) {
    cities.push(records.slice(j*6,j*6+6).reduce((s,r)=>s+r.standard.lives,0)/6);
    eras.push(records.filter((_,i)=>i%6===j).reduce((s,r)=>s+r.standard.lives,0)/6);
  }
  const cityTargets=[13,11.5,10,8,6,4];
  const eraTargets=[14.5,13,11,8,5,2.5];
  let curve=0;
  for(let i=0;i<6;i++) {
    curve+=Math.abs(cities[i]-cityTargets[i]) + .7*Math.abs(eras[i]-eraTargets[i]);
    if(i)curve+=2*Math.max(0,cities[i]-cities[i-1]-.75) + Math.max(0,eras[i]-eras[i-1]-.75);
  }
  return viable+regular+curve+1.5*Math.abs(last.active.lives-7)+3*Math.max(0,3-minLives);
}

function changed(parent, next) {
  return Object.fromEntries(Object.entries(next).filter(([key,value])=>parent[key]!==value));
}

export function calibrate(log=console.log) {
  const history=[];
  const tested=new Set();
  const best=()=>history.reduce((a,b)=>a.score<=b.score ? a : b);
  function evaluate(base, profile) {
    const token=JSON.stringify(profile);
    if(tested.has(token))throw new Error('Repeated balance candidate');
    tested.add(token);
    const measured=measure(profile), score=loss(measured);
    const row={v:history.length+1, from:base?.v??0, delta:changed(base?.profile??NEUTRAL_BALANCE,profile),
      fixed:measured.fixed, standard:measured.standard, active:measured.active, score:+score.toFixed(3), digest:measured.digest};
    history.push({...row, profile});
    log(`v${row.v}  ${row.fixed.wins}/${row.standard.wins}/${row.active.wins}  score ${row.score}`);
    return row;
  }
  for(const seed of seeds) evaluate(history[0],{...NEUTRAL_BALANCE,...seed});
  // Starting from the best measured parent, probe a fresh axis each round.
  // Center each round on the result of the previous round, never on an untested estimate.
  let group=0;
  while(history.length<99){
    const parent=best(),[a,b]=axes[group++];
    for(const [da,db] of [[-.12,0],[.12,0],[0,-.12],[0,.12],[-.07,-.07],[.07,.07],[-.07,.07],[.07,-.07],[-.025,.035],[.035,-.025]]) {
      if(history.length>=99)break;
      const profile={...parent.profile};
      profile[a]=+(profile[a]*Math.exp(da)).toFixed(5); profile[b]=+(profile[b]*Math.exp(db)).toFixed(5);
      // Orthogonal rounds can revisit a previous parent. Nudge the second axis only in that case.
      while(tested.has(JSON.stringify(profile))) profile[b]=+(profile[b]+.001).toFixed(5);
      evaluate(parent,profile);
    }
  }
  // Challenge the champion on rewards, income, pacing and late-city pressure. All probes are
  // disclosed; a release must match or beat the best numbered result on the same loss.
  const parent=best();
  const probes=[];
  for (const key of ['reward','funds','speed','spacing','cityHealth','lateFunds']) {
    for (const factor of [.98,1.02,.995,1.005,.992,1.008]) {
      const profile={...parent.profile,[key]:+(parent.profile[key]*factor).toFixed(5)};
      if(tested.has(JSON.stringify(profile))) continue;
      const outcome=measure(profile);
      probes.push({profile,delta:changed(parent.profile,profile),score:+loss(outcome).toFixed(3),digest:outcome.digest,fixed:outcome.fixed,standard:outcome.standard,active:outcome.active});
    }
  }
  const priorOutcomes=new Set(history.map(row=>row.digest));
  const distinct=probes.filter(probe=>!priorOutcomes.has(probe.digest));
  if (!distinct.length) throw new Error('No release probe changed the measured gameplay');
  const chosen=distinct.reduce((a,b)=>a.score<=b.score?a:b);
  if (chosen.score>parent.score) throw new Error('Release challenger did not match the previous champion');
  evaluate(parent,chosen.profile);
  return {history,probes:probes.map(({profile,...item})=>item)};
}
