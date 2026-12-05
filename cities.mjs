/**
 * Original game maps inspired by six cities. Coordinates describe a fictional
 * defense road on the 1000 × 600 game board, rather than a historical survey.
 * Wave strings encode raiders (a), runners (r), brutes (b), and captains (c).
 */
const definitions = [
  {
    id: 'jinzhou', reinforcements: ['aaaraaraa', 'rrabarraa', 'abarrbaarc', 'rbabarrbaac', 'rrbrrabbarc', 'abrbacrrbarc'],
    name: { en: 'Jinzhou', zh: '锦州' },
    tagline: { en: 'Liaoxi Pass', zh: '辽西关道' },
    tactic: { en: 'Cover both bends with watchtowers. Keep a garrison near the second bend for the final captains.', zh: '哨塔卡住两处弯道，在后段留一座兵营拦截领队。' },
    controls: [[0,345],[120,345],[207,298],[222,190],[287,156],[385,166],[421,231],[404,349],[430,411],[520,445],[632,428],[674,374],[655,269],[685,195],[774,174],[825,211],[842,272],[897,285],[935,285]],
    sites: [[132,272],[285,232],[344,99],[331,327],[482,279],[487,373],[569,505],[603,351],[743,260],[789,108]],
    waves: [
      ['aaaaaaa',1.8],['aarraaarra',1.5],['rraarraarrar',1.25],['aabraarbaara',1.25],
      ['rrarraarrbrrar',1.02],['aabaarbraabarc',1.15],['brarrbarrrbarrb',1.04],['aarbrarbbraarrac',1.03],
      ['rrrbarrrbarrrbaar',.85],['abbarrrabbarrabrac',.96],['rrbrrbarrbarrbbrrra',.83],['abrrbarbcrrabbrarrbac',.95],
    ],
  },
  {
    id: 'xian', reinforcements: ['aaabaaab', 'abaabraaab', 'babaarbabc', 'abaabbraabc', 'bbarrbabbac', 'babrcbabrbc'],
    name: { en: 'Xi’an', zh: '西安' },
    tagline: { en: 'Loess Terraces', zh: '关中塬道' },
    tactic: { en: 'Heavy columns circle the terraces. Meet them inside the bends, where one tower can cover two stretches of road.', zh: '重兵沿塬道迂回前进。将火力建在弯道内侧，一座塔就能照应两段道路。' },
    controls: [[0,205],[104,208],[155,241],[158,376],[208,426],[330,422],[385,382],[387,214],[426,165],[551,158],[597,204],[594,343],[635,383],[729,377],[772,343],[786,256],[835,244],[871,272],[889,324],[935,335]],
    sites: [[91,277],[227,340],[285,481],[318,270],[457,228],[511,95],[525,349],[680,308],[727,443],[832,317]],
    waves: [
      ['aaaaaaa',1.55],['aaaraaabaa',1.5],['aaaabraaabar',1.32],['aabraaabbaa',1.27],
      ['barabaarabaab',1.19],['baabraabaarbc',1.15],['ababrrbabbarab',1.12],['baaabrrbbaaarbc',1.1],
      ['arbabrrbbaarrbab',1.1],['bbraabrarbbaraarc',1.05],['babrrababbrrabbarr',1.01],['barbbraacbraabrrbabac',1.02],
    ],
  },
  {
    id: 'chengdu', reinforcements: ['rararrarra', 'rrarrrbarra', 'rrrbrrarbrr', 'rbrrrabrarrc', 'rrbrrarrbrrrc', 'rrrcarrrbrrrac'],
    name: { en: 'Chengdu', zh: '成都' },
    tagline: { en: 'Bamboo Switchbacks', zh: '蜀地竹径' },
    tactic: { en: 'Runners thread the bamboo turns. Slow the front of the column with frost while guards hold the next bend.', zh: '快兵穿行竹林窄弯。先用寒雾拖慢前队，再让守军拦住下一个弯口。' },
    controls: [[0,398],[78,398],[143,357],[180,265],[255,257],[302,299],[306,385],[355,447],[440,437],[468,376],[451,302],[433,221],[461,151],[541,137],[603,171],[614,242],[605,306],[650,353],[727,338],[765,266],[821,209],[874,199],[935,205]],
    sites: [[106,306],[220,329],[255,426],[362,294],[391,375],[509,288],[529,207],[683,273],[752,383],[832,145]],
    waves: [
      ['aaraara',1.62],['raarrarra',1.36],['rrarrarrarra',1.12],['rrabraarrarr',1.09],
      ['rrrarrrarrrara',.94],['arrbrrarrbrrac',1.05],['rrabrrarrarrrbrr',.89],['rbrrabrrarrrbac',1.01],
      ['rrrarrrbrrrarrrbr',.83],['rbrrabrrarrbrrrarc',.98],['rrbrrrarrrbrrrarrrbr',.8],['rrabrrarcrrbarrrabrrac',.92],
    ],
  },
  {
    id: 'hangzhou', reinforcements: ['aaarrraaa', 'aarraabbaa', 'aaabbrrraac', 'rrraaabbrrrac', 'rrrbbbrrraaac', 'rrrbaarrrbbbac'],
    name: { en: 'Hangzhou', zh: '杭州' },
    tagline: { en: 'Lake Causeway', zh: '湖畔长堤' },
    tactic: { en: 'Groups arrive in short bursts on the causeway. Catch a cluster with artillery before the next group arrives.', zh: '敌军分批涌上长堤，在弯道用重塔打散密集的队列。' },
    controls: [[0,239],[113,239],[209,222],[294,164],[383,149],[458,191],[463,263],[419,318],[343,353],[315,406],[348,456],[451,475],[561,456],[643,396],[688,319],[718,242],[782,219],[831,244],[850,311],[889,348],[935,354]],
    sites: [[124,174],[235,279],[353,219],[417,85],[403,389],[521,302],[521,406],[631,329],[755,312],[787,165]],
    waves: [
      ['aaaaaaa',.98],['aarraaarar',.85],['arraaarraaara',.78],['abaaraabaaraa',.77],
      ['aarrraarrraarr',.64],['aaabaarbaaaarc',.79],['aarbraarbraarbra',.68],['aaabrrbaaabrrbac',.75],
      ['rrraabrrraabrrraa',.63],['abbaarraabbaarrrac',.7],['raaarbbraaarbbraaar',.68],['aabrrabacrrabbaarrrbac',.7],
    ],
    groupSize: 4, groupRest: 1.8,
  },
  {
    id: 'nanjing', reinforcements: ['aarbaarac', 'aabarraabc', 'rraacbaarac', 'abrarbcaarac', 'brraacbarabc', 'abrcbarbcrrac'],
    name: { en: 'Nanjing', zh: '南京' },
    tagline: { en: 'Riverbank Ramparts', zh: '江岸山城' },
    tactic: { en: 'The road doubles back above the river. Save overlapping fire for the captains and their escorts.', zh: '江岸道路来回折返。让多座塔照应同一处弯道，拦截领队与随从。' },
    controls: [[0,159],[108,162],[173,201],[187,273],[159,354],[189,417],[282,435],[365,407],[388,339],[365,260],[394,200],[474,188],[542,226],[568,307],[587,393],[666,429],[751,398],[777,322],[760,245],[793,189],[853,174],[895,197],[935,208]],
    sites: [[92,224],[240,239],[239,355],[320,306],[330,492],[461,260],[497,356],[638,334],[698,234],[833,273]],
    waves: [
      ['aaraaaa',1.72],['araaabaraa',1.43],['aarrbaaarara',1.27],['aabrararaac',1.35],
      ['abarrrabarrrab',1.14],['raabaarbrarac',1.2],['abrrabbarrabrrb',1.11],['raabarcarrabraac',1.16],
      ['brrabrrabrrabrrab',.97],['raabrabcarraabrac',1.08],['rbarrabrrbarrbarrra',.96],['abrarcbraabracbarrac',1.04],
    ],
  },
  {
    id: 'beijing', reinforcements: ['aarbarrab', 'abbarrabrc', 'abrarrbbrac', 'rarbcarbabrc', 'brrabrcarbarc', 'cbrarbbcrrabc'],
    name: { en: 'Beijing', zh: '北京' },
    tagline: { en: 'Capital Gate Road', zh: '京畿门道' },
    tactic: { en: 'Mixed columns follow three gate approaches. Place a war drum within reach of several towers to quicken their fire.', zh: '混合兵种沿三段门道逼近京城。把鼓台设在几座远程塔之间，帮助它们更快出手。' },
    controls: [[0,293],[120,293],[169,270],[173,191],[201,158],[312,156],[348,179],[357,257],[357,362],[389,399],[512,404],[551,377],[554,267],[554,175],[594,149],[700,150],[735,182],[736,274],[748,349],[790,374],[847,352],[866,288],[889,266],[935,265]],
    sites: [[103,227],[244,229],[285,92],[290,332],[425,272],[474,340],[625,234],[670,342],[807,286],[787,123]],
    waves: [
      ['aaraaara',1.58],['arrrabaraa',1.32],['arbaraarrrara',1.15],['abrabarrabraa',1.18],
      ['rrarbrraarrbara',1.0],['abraarrbarrbarc',1.02],['brrarrbbrrabrrab',.96],['abrarbarrcarrbrac',1.05],
      ['rbarrrbarbrrabrrbr',.87],['rbbarrrcbaarabrrbac',.96],['brrarrbrrabrrbarrbrra',.88],['barbrarcrrbbarrcbarrrbac',.97],
    ],
  },
];

function curve(a,b,c,d,t) {
  return .5 * (2*b + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t*t*t);
}

function createMap({ controls, sites, ...city }) {
  const path = [];
  for (let i = 0; i < controls.length-1; i++) {
    const a = controls[Math.max(0,i-1)], b = controls[i];
    const c = controls[i+1], d = controls[Math.min(controls.length-1,i+2)];
    for (let j = 0; j < 10; j++) {
      const t = j/10;
      path.push({ x:curve(a[0],b[0],c[0],d[0],t), y:curve(a[1],b[1],c[1],d[1],t) });
    }
  }
  const [gateX, gateY] = controls.at(-1);
  const gate = { x:gateX, y:gateY };
  path.push(gate);
  const cumulative = [0];
  for (let i = 1; i < path.length; i++) {
    cumulative.push(cumulative[i-1] + Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y));
  }
  const length = cumulative.at(-1);

  function positionAt(distance) {
    if (distance <= 0) return { ...path[0] };
    if (distance >= length) return { ...gate };
    let lo = 0, hi = path.length-1;
    while (hi-lo > 1) {
      const mid = (lo+hi) >> 1;
      if (cumulative[mid] <= distance) lo=mid;
      else hi=mid;
    }
    const t = (distance-cumulative[lo])/(cumulative[hi]-cumulative[lo]);
    return { x:path[lo].x+t*(path[hi].x-path[lo].x), y:path[lo].y+t*(path[hi].y-path[lo].y) };
  }

  const slots = sites.map(([x,y],id) => {
    let nearest = 0;
    const squaredDistance = point => (point.x-x)**2+(point.y-y)**2;
    for (let i = 1; i < path.length; i++) {
      if (squaredDistance(path[i]) < squaredDistance(path[nearest])) nearest=i;
    }
    return { id,x,y,rallyDistance:cumulative[nearest] };
  });
  return { ...city,path,slots,gate,length,positionAt };
}

export const CITIES = definitions.map(createMap);
export const CITY_BY_ID = Object.fromEntries(CITIES.map(city=>[city.id,city]));
