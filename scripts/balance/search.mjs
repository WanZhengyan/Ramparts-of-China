import {NEUTRAL_BALANCE} from '../../balance.mjs';

// Fixed v100 multipliers supply a repeatable first proposal on the new engine; the historical
// v100 itself remains tied to its original engine, progression and reference commit.
export const BASE_PROFILE={...NEUTRAL_BALANCE,health:.8285,cityHealth:1.02408,eraHealth:1.3,
  chengduHealth:1.1,hangzhouHealth:1.24,reward:2.15,funds:1.71532,lateFunds:2.43371};

export function loss({records,results}) {
  const [easy,normal,hard]=['easy','normal','hard'].map(mode=>results[mode]);
  const norm=records.filter(r=>r.mode==='normal');
  const beginner=norm[0], final=norm.at(-1);
  const hardFinal=records.at(-1);
  const required = (36-normal.active.wins)*9000+(36-easy.active.wins)*6000+(36-hard.active.wins)*2800;
  const miss=(n,lo,hi)=>Math.max(0,lo-n,n-hi);
  const spread=24*miss(normal.standard.wins,17,30)+14*miss(easy.standard.wins-normal.standard.wins,4,22)
    +14*miss(normal.standard.wins-hard.standard.wins,4,22)+25*miss(hard.standard.wins,2,28);
  const anchors=180*Number(!beginner.fixed.won)+150*Number(final.standard.won)+90*Number(hardFinal.standard.won);
  const cityTargets=[12,10.5,9.3,8.4,7.3,6],eraTargets=[13,12,10,8,6,4];
  let shape=0;
  for(let i=0;i<6;i++) {
    const city=norm.filter((_,j)=>j%6===i), era=norm.slice(i*6,(i+1)*6);
    const mean=rows=>rows.reduce((s,r)=>s+r.standard.lives,0)/rows.length;
    shape+=.65*Math.abs(mean(city)-cityTargets[i])+Math.abs(mean(era)-eraTargets[i]);
  }
  return +(required+spread+anchors+shape+2.3*Math.abs(normal.standard.wins-24)+Math.abs(final.active.lives-9)+.8*Math.abs(hardFinal.active.lives-5)).toFixed(3);
}

// Each group changes either the investment budget or a different part of the assault.
const axes=[['health','eraHealth'],['funds','lateFunds'],['reward','lateReward'],['cityHealth','finaleHealth'],
  ['chengduHealth','hangzhouHealth'],['speed','lateSpeed'],['xianHealth','nanjingHealth'],['spacing','lateSpacing']];
const moves=[[-.16,0],[.16,0],[0,-.16],[0,.16],[-.08,-.08],[.08,.08],[-.08,.08],[.08,-.08],[-.032,.034],[.034,-.032]];
const layoutSeed={health:.5,routeContrast:1,eraHealth:1.05,cityHealth:1.12,finaleHealth:1,reward:4,funds:1.7,lateFunds:1.85};
const initial=[
  {},
  {health:.24,eraHealth:1.25,cityHealth:1.2,reward:2.5,funds:1.4,lateFunds:1.6},
  {health:.31,eraHealth:1.28,cityHealth:1.15,reward:3.4,funds:1.6,lateFunds:1.75},
  {health:.38,eraHealth:1.1,cityHealth:1.2,reward:4,funds:1.8,lateFunds:1.9,spacing:1.03},
  {...layoutSeed,routeContrast:.55}, {...layoutSeed,routeContrast:.75}, {...layoutSeed,routeContrast:.88},
  layoutSeed, {...layoutSeed,routeContrast:1.04,health:.49,lateReward:1.1},
  {...layoutSeed,routeContrast:.95,health:.51,spacing:1.04,lateFunds:1.95},
];
const delta=(base,p)=>Object.fromEntries(Object.entries(p).filter(([k,v])=>base[k]!==v));
const round=(v)=>+v.toFixed(5);
export async function calibrate(batch,log=console.log) {
  const history=[], signatures=new Set();
  const best=()=>history.reduce((a,b)=>a.score<=b.score?a:b);
  function finalize(parent,profile,measured){
    const key=JSON.stringify(profile);if(signatures.has(key))throw new Error('Duplicate profile');signatures.add(key);
    const row={v:101+history.length,from:parent?.v??100,delta:delta(parent?.profile??BASE_PROFILE,profile),score:loss(measured),digest:measured.digest,results:measured.results,profile};
    history.push(row);
    log(`v${row.v}  ${['easy','normal','hard'].map(m=>`${row.results[m].standard.wins}/${row.results[m].active.wins}`).join('   ')}  ${row.score}`);
  }
  async function evaluate(parent,profiles){
    const results=await batch(profiles);
    for(let i=0;i<results.length;i++)finalize(parent,profiles[i],results[i]);
  }
  function proposals(parent,a,b,steps){
    const generated=new Set(signatures);
    return steps.map(([da,db])=>{
      const p={...parent.profile,[a]:round(parent.profile[a]*Math.exp(da)),[b]:round(parent.profile[b]*Math.exp(db))};
      while(generated.has(JSON.stringify(p)))p[b]=round(p[b]+.001);
      generated.add(JSON.stringify(p));return p;
    });
  }
  await evaluate(null,initial.map(s=>({...BASE_PROFILE,...s})));
  for(const [a,b] of axes){const parent=best();await evaluate(parent,proposals(parent,a,b,moves));}
  const penultimate=best();await evaluate(penultimate,proposals(penultimate,'eraHealth','lateFunds',moves.slice(0,9)));
  const champion=best();
  // Version 200 is the best measured new local release proposal. Penalize losses first and
  // preserve the better prior configuration if local exploration cannot reach its score.
  const probes=[],options=[];
  const priorDigests=new Set(history.map(row=>row.digest));
  async function challenge(a,b,steps){
    const profiles=proposals(champion,a,b,steps),measured=await batch(profiles);
    for(let i=0;i<profiles.length;i++) {
      const candidate={profile:profiles[i],measured:measured[i],score:loss(measured[i])};
      probes.push({delta:delta(champion.profile,candidate.profile),score:candidate.score,digest:candidate.measured.digest});
      if(!priorDigests.has(candidate.measured.digest) && candidate.score<=champion.score) options.push(candidate);
    }
  }
  await challenge('funds','health',[[.006,0],[-.006,0],[.012,-.004],[.022,.002],[-.012,.002],[-.022,.002],[0,.006],[0,-.006],[.004,-.002],[-.004,.002]]);
  if(!options.length) await challenge('routeContrast','speed',[[.002,0],[-.002,0],[0,.001],[0,-.001],[0,.00015],[0,-.00015],[0,.00005],[0,-.00005]]);
  if(!options.length) await challenge('lateSpeed','spacing',[[0,.00004],[0,-.00004],[.00012,0],[-.00012,0],[.00003,0],[-.00003,0],[.00001,.00001],[-.00001,-.00001]]);
  if(!options.length)throw new Error('No distinct release matched the strongest numbered candidate');
  const chosen=options.reduce((a,b)=>a.score<=b.score?a:b);
  finalize(champion,chosen.profile,chosen.measured);
  return {history,probes};
}
