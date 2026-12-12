/**
 * Original game maps inspired by six cities. Coordinates describe a fictional
 * defense road on the 1000 × 600 game board, rather than a historical survey.
 * Wave strings encode raiders (a), runners (r), brutes (b), and captains (c).
 */
const definitions = [
  {
    id: 'jinzhou',
    pushes: [
      ["Coastal scouts","海岸探路","aaraa",[1.08,1.16,1,0.82]],
      ["East bend rush","东弯疾行","rraarra",[0.55,0.75,1.52]],
      ["Pass column","关口纵队","aabaab",[0.78,0.85,1.23]],
      ["Twin bend feint","双弯佯攻","rraabarr",[0.67,0.67,1.5]],
      ["Gate reserve","关前后军","babarrab",[0.63,0.8,0.98]],
    ],
    reinforcements: ['aaaraaraa', 'rrabarraa', 'abarrbaarc', 'rbabarrbaac', 'rrbrrabbarc', 'abrbacrrbarc'],
    name: { en: 'Jinzhou', zh: '锦州' },
    tagline: { en: 'Liaoxi Pass', zh: '辽西关道' },
    briefings: [
      { en:"Watch the two bends. Place a lookout on the inside and bring your guards under its cover.", zh:"在弯道内侧建望台，再把守军拖到望台能照应的路段。" },
      { en:"Fifty runners are coming. A drum between two towers helps both keep up.", zh:"这次有 50 名快兵。把战鼓台放在两座塔之间，让两座塔都加快攻击。" },
      { en:"Captains first appear in the third formation. Line up a ballista along a straight approach.", zh:"第三阵开始出现领队。让贯阵台沿着长直道攻击，兼顾后排随从。" },
      { en:"Hold a bend with a rider. Place the infirmary close enough to heal the rider on the road.", zh:"用骑兵守住弯口。建医舍时要能照应路上的骑兵，别只顾着覆盖骑营。" },
      { en:"Runners outnumber infantry. Overlap frost and volley fire where both bends come into range.", zh:"快兵多于步兵，让寒雾台和齐射台在两道急弯之间相互照应。" },
      { en:"Six captains close the assault. Keep a second line near the concrete gate while your front line regroups.", zh:"最后一阵有 6 名领队。给混凝土堡前留一道防线，在前排重新集结时接敌。" },
    ],
    controls: [[0,345],[120,345],[207,298],[222,190],[287,156],[385,166],[421,231],[404,349],[430,411],[520,445],[632,428],[674,374],[655,269],[685,195],[774,174],[825,211],[842,272],[897,285],[935,285]],
    sites: [[132,272],[285,232],[344,99],[331,327],[482,279],[487,373],[569,505],[603,351],[743,260],[789,108]],
    waves: [
      ['aaaaaaa',1.8],['aarraaarra',1.5],['rraarraarrar',1.25],['aabraarbaara',1.25],
      ['rrarraarrbrrar',1.02],['aabaarbraabarc',1.15],['brarrbarrrbarrb',1.04],['aarbrarbbraarrac',1.03],
      ['rrrbarrrbarrrbaar',.85],['abbarrrabbarrabrac',.96],['rrbrrbarrbarrbbrrra',.83],['abrrbarbcrrabbrarrbac',.95],
    ],
  },
  {
    id: 'xian',
    pushes: [
      ["Terrace patrol","塬上巡队","aaaaraa",[1.12,1,0.97]],
      ["First ridge","头道塬","baaba",[0.77,1.35]],
      ["Heavy column","重装纵队","bbaraa",[0.6,0.87,1.52]],
      ["Outer terrace","塬外迂回","rabbarra",[0.65,0.8,1.55]],
      ["Gate escort","关门护阵","bbabaarb",[0.68,0.74,1.02]],
    ],
    reinforcements: ['aaabaaab', 'abaabraaab', 'babaarbabc', 'abaabbraabc', 'bbarrbabbac', 'babrcbabrbc'],
    name: { en: 'Xi’an', zh: '西安' },
    tagline: { en: 'Loess Terraces', zh: '关中塬道' },
    briefings: [
      { en:"Nineteen brutes take the terrace road. Try your new boulder platform where guards bunch them up.", zh:"19 名重兵沿塬道推进。把新解锁的滚石台放在守军拦住敌人的地方。" },
      { en:"Slow brutes give fire time to work. Ignite them early and cover the return bend with a lookout.", zh:"重兵走得慢，在前段点燃他们，再用哨塔照应折返的弯道。" },
      { en:"Nearly fifty brutes thread the terraces. Put a rider on the exit side of your longest firing lane.", zh:"近 50 名重兵穿行塬道。把骑兵调到火力覆盖最长的路段末端。" },
      { en:"Hold the turn with infantry. Put an infirmary near their post to sustain the block against brutes.", zh:"在折返点驻扎步兵，旁边配一座医舍，让守军多挡几轮重兵。" },
      { en:"The road carries as many brutes as infantry. Upgrade a fire tower before the final escort.", zh:"重兵和步兵一样多。趁最后的护送队赶来前，先升级一座火攻台。" },
      { en:"Eighty brutes march on the fort. Place the new beacon where several towers can hit the marked target.", zh:"80 名重兵逼近堡垒。把新解锁的号台放在多塔交会处，集中攻击被标记的敌人。" },
    ],
    controls: [[0,205],[104,208],[155,241],[158,376],[208,426],[330,422],[385,382],[387,214],[426,165],[551,158],[597,204],[594,343],[635,383],[729,377],[772,343],[786,256],[835,244],[871,272],[889,324],[935,335]],
    sites: [[91,277],[227,340],[285,481],[318,270],[457,228],[511,95],[525,349],[680,308],[727,443],[832,317]],
    waves: [
      ['aaaaaaa',1.55],['aaaraaabaa',1.5],['aaaabraaabar',1.32],['aabraaabbaa',1.27],
      ['barabaarabaab',1.19],['baabraabaarbc',1.15],['ababrrbabbarab',1.12],['baaabrrbbaaarbc',1.1],
      ['arbabrrbbaarrbab',1.1],['bbraabrarbbaraarc',1.05],['babrrababbrrabbarr',1.01],['barbbraacbraabrrbabac',1.02],
    ],
  },
  {
    id: 'chengdu',
    pushes: [
      ["Bamboo scouts","竹径先锋","rarrara",[0.85,1,1.34]],
      ["Runner relay","轻骑接力","rrarrra",[0.52,0.75,1.45]],
      ["Grove crossing","竹林穿行","rbrarr",[0.68,0.93,1.26]],
      ["False retreat","回身再进","rrrabrrra",[0.44,0.65,1.83]],
      ["Pass sprint","弯道突进","rrbrrarb",[0.54,0.85,1.08]],
    ],
    reinforcements: ['rararrarra', 'rrarrrbarra', 'rrrbrrarbrr', 'rbrrrabrarrc', 'rrbrrarrbrrrc', 'rrrcarrrbrrrac'],
    name: { en: 'Chengdu', zh: '成都' },
    tagline: { en: 'Bamboo Switchbacks', zh: '蜀地竹径' },
    briefings: [
      { en:"More than half the attackers are runners. Spread two garrisons along the bamboo road.", zh:"来敌过半是快兵。沿竹径分开部署两队步兵，给漏过第一道防线的快兵留个关口。" },
      { en:"The bamboo turns hide 115 runners. Move the newly unlocked rider toward any gap in your line.", zh:"竹径上将有 115 名快兵。用刚解锁的骑兵驰援守军照应不到的弯口。" },
      { en:"Fast units make up two thirds of the column. Put a rider just beyond a cluster of rapid towers.", zh:"快兵约占三分之二。把骑兵放在几座快攻哨塔的射程末端，多拦一程。" },
      { en:"Slow runners at the first bend. Keep a second garrison ready for the eight captains.", zh:"在第一个弯道用寒雾减速。另留一队守军，拦住混在快兵中的 8 名领队。" },
      { en:"The 165 runners spread across the path. Center a rider on the road and use volley towers at both turns.", zh:"165 名快兵沿路面散开。把骑兵调到路中央，再用齐射台守住两处转弯。" },
      { en:"Eight captains arrive with the final dash. Save a late upgrade for the tower covering the last turn.", zh:"末阵有 8 名领队伴随快兵冲来。给最后一个弯道的塔预留升级军资。" },
    ],
    controls: [[0,398],[78,398],[143,357],[180,265],[255,257],[302,299],[306,385],[355,447],[440,437],[468,376],[451,302],[433,221],[461,151],[541,137],[603,171],[614,242],[605,306],[650,353],[727,338],[765,266],[821,209],[874,199],[935,205]],
    sites: [[106,306],[220,329],[255,426],[362,294],[391,375],[509,288],[529,207],[683,273],[752,383],[832,145]],
    waves: [
      ['aaraara',1.62],['raarrarra',1.36],['rrarrarrarra',1.12],['rrabraarrarr',1.09],
      ['rrrarrrarrrara',.94],['arrbrrarrbrrac',1.05],['rrabrrarrarrrbrr',.89],['rbrrabrrarrrbac',1.01],
      ['rrrarrrbrrrarrrbr',.83],['rbrrabrrarrbrrrarc',.98],['rrbrrrarrrbrrrarrrbr',.8],['rrabrrarcrrbarrrabrrac',.92],
    ],
  },
  {
    id: 'hangzhou',
    pushes: [
      ["Lake patrol","湖堤巡队","aaara",[0.64,0.8,1.65]],
      ["Causeway crossing","长堤渡行","aaarrra",[0.55,0.59,0.72,1.86]],
      ["Bridgehead","桥头密阵","bbaaaar",[0.53,0.62,0.74,1.8]],
      ["Reedbank sprint","苇岸疾进","rrraaarrr",[0.47,0.55,0.72,1.94]],
      ["Last crossing","末班渡队","bbrrraab",[0.55,0.66,0.66,1.5]],
    ],
    reinforcements: ['aaarrraaa', 'aarraabbaa', 'aaabbrrraac', 'rrraaabbrrrac', 'rrrbbbrrraaac', 'rrrbaarrrbbbac'],
    name: { en: 'Hangzhou', zh: '杭州' },
    tagline: { en: 'Lake Causeway', zh: '湖畔长堤' },
    briefings: [
      { en:"Infantry crowd the causeway. Intercept at the bend and cover the cluster with a boulder platform.", zh:"步兵密集涌上长堤。让守军拦在弯口，再用滚石台打击聚在一起的敌人。" },
      { en:"Guards hold the causeway while a drum speeds up the towers around them.", zh:"在堤上驻守步兵，再把战鼓台摆到能照应多座远程塔的位置。" },
      { en:"Try the new frost tower on the causeway. Slowing the front ranks lets artillery catch the rear ranks.", zh:"在堤道上试试新解锁的寒雾台。前排一慢，重塔就能同时打到后排。" },
      { en:"Nine captains escort the lake column. Move a rider to the last bend when the first line is busy.", zh:"湖堤上有 9 名领队护送。前排忙于接战时，把骑兵调到末段弯道。" },
      { en:"Over a hundred runners cross the lake road. Combine a volley tower with frost to cover both shoulders.", zh:"百余快兵奔上长堤。用寒雾台配合齐射台，照应路面两侧。" },
      { en:"Expect 287 attackers on the causeway. A mint earns the most where towers already finish their targets.", zh:"长堤上将有 287 名来敌。在多座塔经常完成击杀的地方建钱坊，赚取额外军资。" },
    ],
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
    id: 'nanjing',
    pushes: [
      ["River pickets","江岸前哨","aaaraa",[1.08,1.14,0.94]],
      ["Hill escort","山麓护队","arbab",[0.76,0.88,1.35]],
      ["Bend ambush","折道夹进","barrbar",[0.59,0.74,1.42]],
      ["Banner guard","旗队驰援","raacbaar",[0.7,0.95,1.1]],
      ["Command escort","护旗压阵","brrcbaab",[0.66,0.78,1]],
    ],
    reinforcements: ['aarbaarac', 'aabarraabc', 'rraacbaarac', 'abrarbcaarac', 'brraacbarabc', 'abrcbarbcrrac'],
    name: { en: 'Nanjing', zh: '南京' },
    tagline: { en: 'Riverbank Ramparts', zh: '江岸山城' },
    briefings: [
      { en:"Five captains appear along the river. Start a fire early and hold them at the return bend.", zh:"5 名领队沿江而来。先点燃前队，再把守军调到折返弯道拦截。" },
      { en:"Six captains join the final formation alone. Keep your rider near the exit of the river bend.", zh:"仅最后一阵就有 6 名领队。把骑兵留在江岸弯道的出口。" },
      { en:"A third of the way in, prepare for heavier escorts. Overlap frost and fire on the return road.", zh:"前两阵过后，护送队开始增多。让寒雾台和火攻台一起覆盖折返路段。" },
      { en:"Twenty captains follow the river. Try the newly earned volley tower against their escorts.", zh:"20 名领队沿江推进。用刚解锁的齐射台清理领队身边的随从。" },
      { en:"Nine captains close the siege. Keep an infirmary and a fresh guard post near the barbican.", zh:"末阵有 9 名领队。给瓮城前留一队守军，再配一座医舍。" },
      { en:"The last formation brings thirteen captains. Focus your beacon on the stretch with the most tower coverage.", zh:"最后一阵有 13 名领队。让号台覆盖火力最密集的路段，集中增伤。" },
    ],
    controls: [[0,159],[108,162],[173,201],[187,273],[159,354],[189,417],[282,435],[365,407],[388,339],[365,260],[394,200],[474,188],[542,226],[568,307],[587,393],[666,429],[751,398],[777,322],[760,245],[793,189],[853,174],[895,197],[935,208]],
    sites: [[92,224],[240,239],[239,355],[320,306],[330,492],[461,260],[497,356],[638,334],[698,234],[833,273]],
    waves: [
      ['aaraaaa',1.72],['araaabaraa',1.43],['aarrbaaarara',1.27],['aabrararaac',1.35],
      ['abarrrabarrrab',1.14],['raabaarbrarac',1.2],['abrrabbarrabrrb',1.11],['raabarcarrabraac',1.16],
      ['brrabrrabrrabrrab',.97],['raabrabcarraabrac',1.08],['rbarrabrrbarrbarrra',.96],['abrarcbraabracbarrac',1.04],
    ],
  },
  {
    id: 'beijing',
    pushes: [
      ["Outer road","外城前哨","aaraara",[0.9,1.13,1.06]],
      ["Gate patrols","三关巡队","rbarrb",[0.63,0.8,1.46]],
      ["Central column","中轴纵列","brrabbar",[0.61,0.83,1.29]],
      ["Banner approach","旗下列阵","rbcarbrr",[0.57,0.81,1.33]],
      ["Capital assault","京门合击","brcarbrb",[0.58,0.75,1.04]],
    ],
    reinforcements: ['aarbarrab', 'abbarrabrc', 'abrarrbbrac', 'rarbcarbabrc', 'brrabrcarbarc', 'cbrarbbcrrabc'],
    name: { en: 'Beijing', zh: '北京' },
    tagline: { en: 'Capital Gate Road', zh: '京畿门道' },
    briefings: [
      { en:"The first captain arrives in formation four. Upgrade a lookout before the column reaches the gate.", zh:"第四阵才出现第一名领队。趁混编队伍赶到城门前，先升级一座望台。" },
      { en:"Guard the capital road in two places. A drum between towers helps thin the mixed column.", zh:"在京畿门道分两处驻守。用战鼓台加快塔群攻击，削弱混编队列。" },
      { en:"Keep six late captains away from the gate. Pair your new infirmary with guards on the inner bend.", zh:"末阵有 6 名领队。把新解锁的医舍设在内弯，照应拦截他们的守军。" },
      { en:"Captains now appear in the second formation. Set up fire and frost before spending on support.", zh:"第二阵就会出现领队。先让火攻和寒雾形成配合，再添置辅助工事。" },
      { en:"Fast runners cover the heavy column. Put a volley tower at the inner turn and block its exit.", zh:"快兵掩护重兵进城。在内弯布置齐射台，派兵守住出口。" },
      { en:"Thirty-two captains press the final gate, fourteen in the last formation. Keep a rider free to close gaps.", zh:"终关共有 32 名领队，其中 14 名在末阵。给最后的城门留一队能随时换位的骑兵。" },
    ],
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
  return { ...city,tactic:city.briefings[0],path,slots,gate,length,positionAt };
}

export const CITIES = definitions.map(createMap);
export const CITY_BY_ID = Object.fromEntries(CITIES.map(city=>[city.id,city]));
