// Fort IDs run north to south. Always pair these colors with a number.
export const EXIT_COLORS = Object.freeze(['#2b8c85','#bd6437','#7761ae']);
export function exitLabel(id,lang='en'){
  return lang==='zh' ? (id+1)+' 号城寨' : 'Fort '+(id+1);
}

// Give each fort a share of every wave. Carrying the remainder from the
// preceding waves also balances the final totals, including odd-sized waves.
export function assignDestinations(map, pushes, arrivals) {
  const n=map.exits.length;
  const totals=Array(n).fill(0);
  const roads=map.exits.map(()=>[]);
  for(const r of map.routes) roads[r.exitId].push(r);
  const entryUse=map.entrances.map(()=>0);
  const roadUse=map.routes.map(()=>0);
  for(const wave of pushes) {
    const used=wave.exitCounts=Array(n).fill(0);
    const byKind=map.exits.map(()=>Object.create(null));
    const lead=(map.routes[0].exitId+wave.first)%n;
    const quota=used.map((_,id)=>Math.floor(wave.count/n)+Number((id-lead+n)%n<wave.count%n));
    for(let i=wave.first;i<wave.first+wave.count;i++){
      const a=arrivals[i];
      // Favor under-represented unit types while keeping all fronts active
      // during the wave, not just after the very last runner is assigned.
      const min=Math.min(...used);
      let best=Infinity,exit;
      for(let offset=0;offset<n;offset++){
        const id=(lead+offset)%n;
        if(used[id]===quota[id] || used[id]>min+1)continue;
        const score=used[id]+(byKind[id][a.kind]??0)*1.25;
        if(score<best){best=score;exit=id;}
      }
      let load=Infinity,route;
      for(const option of roads[exit]){
        const score=roadUse[option.id]+entryUse[option.entryId]*.25;
        if(score<load){load=score;route=option;}
      }
      a.routeId=route.id;
      a.exitId=exit;
      wave.routeCounts[route.id]++;
      roadUse[route.id]++;
      entryUse[route.entryId]++;
      byKind[exit][a.kind]=(byKind[exit][a.kind]??0)+1;
      used[exit]++;
      totals[exit]++;
    }
  }
  return totals;
}
