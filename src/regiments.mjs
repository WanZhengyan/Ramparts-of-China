// A siege specialist replaces one member of the foot column. The road plan
// and fort headcounts therefore stay identical in Scout and in live play.
const names = [
  [['Trail hunters','山野猎手'],['Wind runners','逐风斥候'],['Hide guards','兽皮卫'],['Hearth chiefs','篝火首领']],
  [['Bronze levy','青铜甲士'],['Plume scouts','羽冠探子'],['Bronze sentinels','重甲铜卫'],['Banner lords','执旌方伯']],
  [['Frontier ranks','边塞锐士'],['Relay scouts','驿道急使'],['Iron guards','铁衣卫'],['Border commanders','边关都尉']],
  [['City patrols','巡城卫'],['Mounted couriers','疾行驿骑'],['Lamellar guards','披甲卫'],['Field marshals','行军总管']],
  [['Vanguard','前营兵'],['Royal couriers','飞报使'],['Gate guards','关城重卫'],['Banner captains','旗营统领'],['Ember envoys','火鸢使']],
  [['Field squads','野战队员'],['Pathfinders','先遣侦察员'],['Armored guards','装甲卫士'],['Officers','前线指挥官'],['Signal operators','干扰员']],
  [['Phase walkers','相位行者'],['Gliders','跃迁斥候'],['Exosuits','重装机甲'],['Orbital commanders','星环指挥官'],['Rift weavers','裂隙师']],
];
const kinds=['raider','runner','brute','captain','siege'];
const basics=[
  ['Steady foot troops. −1 defense on entry.','沿路推进，突入城寨扣 1 点城防。'],
  ['Fast but lightly protected. −1 defense on entry.','脚程快，生命较低，突入扣 1 点城防。'],
  ['Slow, sturdy troops. −2 defense on entry.','行动慢，生命较高，突入扣 2 点城防。'],
  ['The toughest troops. −3 defense on entry.','生命最高，突入扣 3 点城防。'],
];

// Values in the guide and the combat simulation come from the same entries.
const specialties=[
  {kind:'runner',health:.85, text:['Light scouts have 15% less health. −1 defense on entry.','轻装探路，生命减少 15%，突入扣 1 点城防。']},
  {kind:'brute',health:1.15,speed:.92, text:['Bronze armor adds 15% health at the cost of 8% speed. −2 defense on entry.','铜甲使生命提高 15%，步速降低 8%，突入扣 2 点城防。']},
  {kind:'raider',melee:.92, text:['Strike guards every 0.92 s instead of 1.15 s. −1 defense on entry.','与守军交战时每 0.92 秒出手一次，突入扣 1 点城防。']},
  {kind:'runner',health:.9,speed:1.10,text:['Couriers gain 10% speed and lose 10% health. −1 defense on entry.','骑行速度提高 10%，生命减少 10%，突入扣 1 点城防。']},
  {kind:'siege',health:1.52,speed:.87, fraction:.060, range:140,windup:1.85,power:56,charges:1,
    text:['Stop once to launch a fire kite at a tower. −1 defense on entry.','停步放出火鸢，可打击一座塔一次，突入扣 1 点城防。']},
  {kind:'siege',health:1.58,speed:.91, fraction:.068, range:148,windup:1.55,power:38,charges:2,
    text:['Can send two damaging pulses, even to the same tower. −1 defense on entry.','可发出两次干扰脉冲，能重复攻击同一座塔，突入扣 1 点城防。']},
  {kind:'siege',health:1.65,speed:.94, fraction:.076, range:162,windup:1.45,power:52,charges:2,
    text:['Can strike two different towers, one at a time. −1 defense on entry.','能依次打击两座不同的塔，突入扣 1 点城防。']},
];

const defaultProfile={};
export function regimentProfile(era,kind, siege=false){
  const special=specialties[era];
  return special.kind===(siege?'siege':kind) ? special : defaultProfile;
}
export function getRegiment(era,lang='en'){
  const i=lang==='zh'?1:0;
  return names[era].map((pair,k)=>{
    const kind=kinds[k];
    return {kind,name:pair[i],description:(regimentProfile(era,kind).text??basics[k])[i]};
  });
}
export function getRegimentCounts(plan){
  const siege=plan.siegeCount??0;
  return {...plan.counts,raider:plan.counts.raider-siege,siege};
}

export function assignSiege(era,pushes,arrivals){
  const special=specialties[era];
  let total=0;
  for(const push of pushes){
    push.siegeCount=0;
    if(!special.fraction)continue;
    const foot=arrivals.slice(push.first,push.first+push.count).filter(a=>a.kind==='raider');
    const quota=Math.min(foot.length,Math.max(1,Math.round(push.count*special.fraction)));
    // Spread the new role over the wave, then rotate its destination.
    const exits=push.exitCounts.length,assigned=Array(exits).fill(0);
    for(let i=0;i<quota;i++){
      const index=(i+.5)*foot.length/quota-.5;
      let choice=-1,best=Infinity;
      for(let j=0;j<foot.length;j++){
        const row=foot[j];
        if(row.siege)continue;
        const priority=assigned[row.exitId]*foot.length+Math.abs(j-index);
        if(priority<best){best=priority;choice=j;}
      }
      foot[choice].siege=true;
      assigned[foot[choice].exitId]++;
      push.siegeCount++;
    }
    total+=push.siegeCount;
  }
  return total;
}
