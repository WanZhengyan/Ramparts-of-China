import {NEUTRAL_BALANCE} from '../../src/balance.mjs';
import {STAGE_ORDER} from '../../src/campaign.mjs';

export const levels=[.14,.16,.18,.20,.23,.26,.29,.32,.36,.40,.44,.48,.53,.58,.64,.70,.76,.83,.90,.98,1.06,1.15,1.24,1.34,1.46,1.58,1.70,1.86,2.02,2.20,2.40];

// Near the opening a player can learn by simply extending their first build. Later chapters
// increasingly ask them to adapt to overlapping lanes, armor, and the earned tools.
function targetGate(era,city) {
  return Math.max(0,Math.min(15,21-era*3.5-city*1.6));
}
function rate(rows,index) {
  const [easy,normal,hard]=rows;
  const city=index%6,era=Math.floor(index/6);
  const target=targetGate(era,city);
  const missed=[easy,normal,hard].filter(r=>!r.active.won).length;
  const finals=era>=4&&city>=3;
  return 1000*missed
    +5*Math.max(0,6-hard.active.lives)+3*Math.max(0,8-normal.active.lives)
    +Math.abs(normal.standard.lives-target)+.35*Math.abs(easy.standard.lives-Math.min(15,target+8))
    +.4*Math.abs(hard.standard.lives-Math.max(0,target-9))
    +.26*Math.abs(hard.active.lives-Math.max(4,13-era-city*.5))
    +(target<=2.5&&normal.standard.won?22:0)+(finals&&hard.standard.won?10:0)
    +(index===0?2*Math.abs(normal.fixed.lives-5)+2*Math.abs(normal.standard.lives-15):0)
    +(index===0&&!normal.standard.won?100:0)+(index===0&&hard.fixed.won?4:0);
}
export async function calibrate(batch) {
  const measurements=await batch(levels.map(health=>({...NEUTRAL_BALANCE,health})));
  const fits=STAGE_ORDER.map((stage,index)=>{
    let best;
    // Distinct wave counts already add Hard pressure. Fit its HP independently while
    // retaining stronger individual foes, so the extra bodies do not demand a trivial Normal.
    for(const [i,data] of measurements.entries()){
      const rows=data.records.slice(index*3,index*3+3);
      for(const [j,other] of measurements.entries()){
        const ratio=1.55*levels[j]/levels[i];
        if(ratio<1.09 || ratio>1.95)continue;
        const triple=[rows[0],rows[1],other.records[index*3+2]];
        const score=rate(triple,index)+.09*Math.abs(ratio-1.4);
        if(!best || score<best.score)best={health:levels[i],hardHealth:levels[j],score,
          gates:triple.map(r=>[r.standard.lives,r.active.lives])};
      }
    }
    return {stage:stage.cityId+'-'+stage.era,...best};
  });
  return stabilize(fits,batch);
}

const marginSeeds=[17,277,8091];
const additionalSeeds=[89,1,37,503,2026,65537,3735928559];
export const replaySeeds=[...marginSeeds,...additionalSeeds];
function fittedProfile(fits) {
  const matrix=key=>Array.from({length:fits.length/6},(_,era)=>fits.slice(era*6,era*6+6).map(s=>s[key]));
  return {...NEUTRAL_BALANCE,routes:matrix('health'),hard:{...NEUTRAL_BALANCE.hard,routes:matrix('hardHealth')}};
}

// Test the same purchases with new individual pace draws and with smaller simulation steps.
// A weak margin lowers only that board's pressure. Keep each Hard unit stronger than Normal.
export async function stabilize(fits,batch) {
  const round=value=>Number(value.toFixed(5));
  const settings=[{seed:0},{seed:0,frameStep:1/60},...marginSeeds.map(seed=>({seed}))];
  for(let pass=0;pass<7;pass++){
    const profile=fittedProfile(fits);
    const replays=await batch(settings.map(()=>profile),settings.map(s=>({...s,policies:['active']})));
    let changed=false;
    for(const [index,fit] of fits.entries()){
      const min=(mode)=>Math.min(...replays.map(r=>r.records[index*3+mode].active.lives));
      let health=fit.health,hard=fit.hardHealth;
      if(min(0)<5||min(1)<5)health=round(health*.94);
      if(min(2)<3)hard=round(hard*.94);
      if(1.55*hard/health<1.09)health=round(hard*1.55/1.091);
      if(health!==fit.health||hard!==fit.hardHealth){
        Object.assign(fit,{health,hardHealth:hard,stabilityPasses:(fit.stabilityPasses??0)+1});
        changed=true;
      }
    }
    if(!changed){
      const [final]=await batch([profile]);
      fits.forEach((fit,i)=>{fit.gates=final.records.slice(i*3,i*3+3).map(r=>[r.standard.lives,r.active.lives]);});
      return checkAdditionalSeeds(fits,batch);
    }
  }
  throw new Error('Alternate-seed stability did not converge');
}


export async function checkAdditionalSeeds(fits,batch) {
  let profile=fittedProfile(fits);
  const trials=await batch(additionalSeeds.map(()=>profile),
    additionalSeeds.map(seed=>({seed,policies:['active']})));
  const failed=new Map();
  for(const run of trials)for(const row of run.records){
    if(row.active.won)continue;
    if(!failed.has(row.id))failed.set(row.id,new Set());
    failed.get(row.id).add(row.mode);
  }

  // Survey the whole campaign first. Stress only maps that actually lost, and
  // choose the smallest local reduction that survives all targeted pace draws.
  const stressSeeds=[2,3,5,8,13,21,34,55,144,233,987,1597];
  const draws=[...new Set([0,...replaySeeds,...stressSeeds])].map(seed=>({seed}));
  draws.push({seed:89,frameStep:1/60});
  for(const [id,modes] of failed){
    const fit=fits.find(row=>row.stage===id);
    const base={health:fit.health,hardHealth:fit.hardHealth};
    const checks=draws.map(draw=>({...draw,ids:[id],modes:[...modes],policies:['active']}));
    let passed=false;
    for(const scale of [.99,.98,.97,.96,.95,.94,.92,.90,.87,.84,.80]){
      const affectedNormal=modes.has('normal')||modes.has('easy');
      fit.hardHealth=Number((base.hardHealth*(modes.has('hard')?scale:1)).toFixed(5));
      fit.health=Number(Math.min(base.health*(affectedNormal?scale:1),fit.hardHealth*1.55/1.09).toFixed(5));
      profile=fittedProfile(fits);
      const local=await batch(checks.map(()=>profile),checks);
      if(local.every(run=>run.records.every(r=>r.active.lives>=2))){
        fit.seedScale=scale;
        passed=true;
        break;
      }
    }
    if(!passed)throw new Error('Targeted pace stress failed for '+id);
  }
  if(failed.size){
    const [final]=await batch([fittedProfile(fits)]);
    fits.forEach((fit,i)=>{fit.gates=final.records.slice(i*3,i*3+3).map(r=>[r.standard.lives,r.active.lives]);});
  }
  return fits;
}
