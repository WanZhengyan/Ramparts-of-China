import {NEUTRAL_BALANCE} from '../../balance.mjs';
import {STAGE_ORDER} from '../../campaign.mjs';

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
    +5*Math.max(0,3-hard.active.lives)+3*Math.max(0,6-normal.active.lives)
    +Math.abs(normal.standard.lives-target)+.35*Math.abs(easy.standard.lives-Math.min(15,target+8))
    +.4*Math.abs(hard.standard.lives-Math.max(0,target-9))
    +.26*Math.abs(hard.active.lives-Math.max(4,13-era-city*.5))
    +(target<=2.5&&normal.standard.won?22:0)+(finals&&hard.standard.won?10:0)
    +(index===0?2*Math.abs(normal.fixed.lives-5)+2*Math.abs(normal.standard.lives-15):0)
    +(index===0&&!normal.standard.won?100:0)+(index===0&&hard.fixed.won?4:0);
}
export async function calibrate(batch) {
  const measurements=await batch(levels.map(health=>({...NEUTRAL_BALANCE,health})));
  return STAGE_ORDER.map((stage,index)=>{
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
}
