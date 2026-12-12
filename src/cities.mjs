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
      ["Pass crossing","穿越关口","aabaab",[0.78,0.85,1.23]],
      ["Twin bend feint","双弯佯攻","rraabarr",[0.67,0.67,1.5]],
      ["Gate reserve","关前后军","babarrab",[0.63,0.8,0.98]],
    ],
    reinforcements: ['aaaraaraa', 'rrabarraa', 'abarrbaarc', 'rbabarrbaac', 'rrbrrabbarc', 'abrbacrrbarc', 'rcbrarrbcaarbbc'],
    name: { en: 'Jinzhou', zh: '锦州' },
    tagline: { en: 'Liaoxi Pass', zh: '辽西关道' },
    briefings: [
      { en:"Build a watchtower at the inner bend before the fork. Rally guards in its range to cover both forts, then reinforce the more exposed approach.", zh:"先在分岔前的内弯建哨塔，把守军调到它的射程里。这里能兼顾两座城寨，再给较薄弱的支路补防。" },
      { en:"Scouts report fast runners on the road. A drum between two towers helps both keep up.", zh:"这条路上常有快兵经过。把战鼓台放在两座塔之间，让两座塔都加快攻击。" },
      { en:"A captain is a good target on the straight road. Place a Ballista at the end of the straight so its bolts can also reach the enemies behind the captain.", zh:"领队走上直路时最适合用贯阵台。把贯阵台建在直路尽头，弩箭还能穿透随后的敌人。" },
      { en:"The coastal roads meet again before the gatehouse. Rally riders there and attach an Infirmary to their camp within healing range.", zh:"两条沿海支路在城门楼前再次汇合。把骑兵调到合流处，在骑营附建医舍，让骑兵留在治疗范围内。" },
      { en:"Runners outnumber infantry. Overlap frost and volley fire where both bends come into range.", zh:"快兵多于步兵，让寒雾台和齐射台在两道急弯之间相互照应。" },
      { en:"The late captains can outlast a thin front line. Keep a second line near the concrete gate while your front line regroups.", zh:"末段的领队可能冲破单薄的前线。给混凝土堡前留一道防线，在驻军重新集结时接敌。" },
      { en:"Both coastal approaches end at the Orbital Citadel. Set a Laser Tower at the last merge and let guards hold captains in its beam.", zh:"两条沿海来路最终都通往星环要塞。在最后的合流处布置激光塔，让守军把领队拦在光束射程内。" },
    ],
    controls: [[0,345],[120,345],[207,298],[222,190],[287,156],[385,166],[421,231],[404,349],[430,411],[520,445],[632,428],[674,374],[655,269],[685,195],[774,174],[825,211],[842,272],[897,285],[935,285]],
    sites: [[132,272],[285,232],[344,99],[331,327],[482,279],[487,373],[569,505],[603,351],[743,260],[789,108]],
    waves: [
      ['aaaaaaa',1.8],['aarraaarra',1.5],['rraarraarrar',1.25],['aabraarbaara',1.25],
      ['rrarraarrbrrar',1.02],['aabaarbraabarc',1.15],['brarrbarrrbarrb',1.04],['aarbrarbbraarrac',1.03],
      ['rrrbarrrbarrrbaar',.85],['abbarrrabbarrabrac',.96],['rrbrrbarrbarrbbrrra',.83],['abrrbarbcrrabbrarrbac',.95],
      ['rrrbarrrbcarrbrraacb',.88],['abbrrbcarrbbcrrabrrcabc',.91],
    ],
  },
  {
    id: 'xian',
    pushes: [
      ["Terrace patrol","塬上巡队","aaaaraa",[1.12,1,0.97]],
      ["First ridge","头道塬","baaba",[0.77,1.35]],
      ["Heavy footsteps","塬上重步","bbaraa",[0.6,0.87,1.52]],
      ["Outer terrace","塬外迂回","rabbarra",[0.65,0.8,1.55]],
      ["Gate watch","关门夜行","bbabaarb",[0.68,0.74,1.02]],
    ],
    reinforcements: ['aaabaaab', 'abaabraaab', 'babaarbabc', 'abaabbraabc', 'bbarrbabbac', 'babrcbabrbc', 'babrbcabbarbrca'],
    name: { en: 'Xi’an', zh: '西安' },
    tagline: { en: 'Loess Terraces', zh: '关中塬道' },
    briefings: [
      { en:"Brutes take the terrace road. Try your new boulder platform where guards bunch them up.", zh:"重兵沿塬道推进。把新解锁的滚石台放在守军拦住敌人的地方。" },
      { en:"The terrace road forks and rejoins before its only gate. Ignite slow brutes before the fork and cover the merge with a watchtower.", zh:"塬道一分为二，在唯一的城寨前重新汇合。在分岔前点燃移动缓慢的重兵，再用哨塔照应合流处。" },
      { en:"Heavy troops thread the terraces. Put a rider on the exit side of your longest firing lane.", zh:"重装队伍穿行塬道。把骑兵调到火力覆盖最长的路段末端。" },
      { en:"Rally infantry at the turn. Attach an Infirmary to their Garrison so it can heal guards holding back the brutes.", zh:"在折返点驻扎步兵，给兵营附建医舍，治疗正在拦截重兵的守军。" },
      { en:"Watch for brutes between the faster infantry. Upgrade a fire tower before the last wave.", zh:"留意走在步兵之间的重兵。给火攻台升级，提前准备最后一波。" },
      { en:"Brutes march on the fort. Place the new beacon where several towers can hit the marked target.", zh:"重兵正逼近堡垒。把新解锁的号台放在多塔交会处，集中攻击被标记的敌人。" },
      { en:"The high terrace joins the lower road at the outer bend. Hold the junction and use an EMP Tower to buy time for your guards.", zh:"上塬支道在外弯接回低地。守住汇合口，用电磁塔的短暂眩晕为守军争取时间。" },
    ],
    controls: [[0,205],[104,208],[155,241],[158,376],[208,426],[330,422],[385,382],[387,214],[426,165],[551,158],[597,204],[594,343],[635,383],[729,377],[772,343],[786,256],[835,244],[871,272],[889,324],[935,335]],
    sites: [[91,277],[227,340],[285,481],[318,270],[457,228],[511,95],[525,349],[680,308],[727,443],[832,317]],
    waves: [
      ['aaaaaaa',1.55],['aaaraaabaa',1.5],['aaaabraaabar',1.32],['aabraaabbaa',1.27],
      ['barabaarabaab',1.19],['baabraabaarbc',1.15],['ababrrbabbarab',1.12],['baaabrrbbaaarbc',1.1],
      ['arbabrrbbaarrbab',1.1],['bbraabrarbbaraarc',1.05],['babrrababbrrabbarr',1.01],['barbbraacbraabrrbabac',1.02],
      ['bbarraabbbcarrbbac',.88],['babrcbabbrrabcbbarccab',.91],
    ],
  },
  {
    id: 'chengdu',
    pushes: [
      ["Bamboo scouts","竹径先锋","rarrara",[0.85,1,1.34]],
      ["Runner relay","快兵接力","rrarrra",[0.52,0.75,1.45]],
      ["Grove crossing","竹林穿行","rbrarr",[0.68,0.93,1.26]],
      ["False retreat","回身再进","rrrabrrra",[0.44,0.65,1.83]],
      ["Pass sprint","弯道突进","rrbrrarb",[0.54,0.85,1.08]],
    ],
    reinforcements: ['rararrarra', 'rrarrrbarra', 'rrrbrrarbrr', 'rbrrrabrarrc', 'rrbrrarrbrrrc', 'rrrcarrrbrrrac', 'rrcarrbrrcarrrb'],
    name: { en: 'Chengdu', zh: '成都' },
    tagline: { en: 'Bamboo Switchbacks', zh: '蜀地竹径' },
    briefings: [
      { en:"Two bamboo trails circle back to one stockade. Put one garrison before the fork and another at the merge to catch runners that slip through.", zh:"两条竹径绕回同一座木寨。在岔路前放一支守军，再在合流处留一支，拦住穿过第一道防线的快兵。" },
      { en:"The bamboo turns hide fast runners. Move the newly unlocked rider toward any gap in your line.", zh:"快兵沿竹径穿行。用刚解锁的骑兵驰援守军照应不到的弯口。" },
      { en:"Runners can catch slower enemies on the bends. Put a rider just beyond a cluster of rapid towers.", zh:"快兵会在弯道上追上移动较慢的敌人。把骑兵放在几座快攻哨塔的射程末端，多拦一程。" },
      { en:"Slow runners at the first bend. Keep a second garrison ready for the approaching captains.", zh:"在第一个弯道用寒雾减速。另留一队守军，拦住混在快兵中的领队。" },
      { en:"The runners spread across the path. Center a rider on the road and use volley towers at both turns.", zh:"快兵沿路面散开。把骑兵调到路中央，再用齐射台守住两处转弯。" },
      { en:"Both routes around the bamboo grove lead back to the same concrete stronghold. Save an upgrade for the last turn, where captains from either route come into range.", zh:"绕过竹林的两条支路都通向同一座混凝土堡。给最后一个弯道的塔预留升级军资，迎击从两路赶来的领队。" },
      { en:"Runners may take either bamboo trail. Rally guards on the bends and place a Repeater where the two roads meet.", zh:"快兵可能从任一条竹径穿行。把守军调到弯口，在两条路的交会处建连发楼。" },
    ],
    controls: [[0,398],[78,398],[143,357],[180,265],[255,257],[302,299],[306,385],[355,447],[440,437],[468,376],[451,302],[433,221],[461,151],[541,137],[603,171],[614,242],[605,306],[650,353],[727,338],[765,266],[821,209],[874,199],[935,205]],
    sites: [[106,306],[220,329],[255,426],[362,294],[391,375],[509,288],[529,207],[683,273],[752,383],[832,145]],
    waves: [
      ['aaraara',1.62],['raarrarra',1.36],['rrarrarrarra',1.12],['rrabraarrarr',1.09],
      ['rrrarrrarrrara',.94],['arrbrrarrbrrac',1.05],['rrabrrarrarrrbrr',.89],['rbrrabrrarrrbac',1.01],
      ['rrrarrrbrrrarrrbr',.83],['rbrrabrrarrbrrrarc',.98],['rrbrrrarrrbrrrarrrbr',.8],['rrabrrarcrrbarrrabrrac',.92],
      ['rrarrbrcarrrbrrcar',.88],['rrrbrcarrrcbrrarrbcarrc',.91],
    ],
  },
  {
    id: 'hangzhou',
    pushes: [
      ["Lake patrol","湖堤巡队","aaara",[0.64,0.8,1.65]],
      ["Causeway crossing","长堤渡行","aaarrra",[0.55,0.59,0.72,1.86]],
      ["Bridgehead","桥头渡口","bbaaaar",[0.53,0.62,0.74,1.8]],
      ["Reedbank sprint","苇岸疾进","rrraaarrr",[0.47,0.55,0.72,1.94]],
      ["Last crossing","末班渡口","bbrrraab",[0.55,0.66,0.66,1.5]],
    ],
    reinforcements: ['aaarrraaa', 'aarraabbaa', 'aaabbrrraac', 'rrraaabbrrrac', 'rrrbbbrrraaac', 'rrrbaarrrbbbac', 'rrbbcrraabrrcbb'],
    name: { en: 'Hangzhou', zh: '杭州' },
    tagline: { en: 'Lake Causeway', zh: '湖畔长堤' },
    briefings: [
      { en:"Infantry reach the causeway at different times. Block the bend and let a boulder platform hit enemies as they catch up.", zh:"步兵陆续登上长堤。让守军拦在弯口，后来的敌人追上时，滚石台一次就能打到多个。" },
      { en:"Guards hold the causeway while a drum speeds up the towers around them.", zh:"在堤上驻守步兵，再把战鼓台摆到能照应多座远程塔的位置。" },
      { en:"Two entrances feed one causeway and one frontier gate. Use the new Frost Tower after the merge so a heavy tower can hit attackers from both entrances together.", zh:"两处入口汇成一条通往关城的堤道。在合流处后方试用新解锁的寒雾台，再用重塔一并攻击从两路赶来的敌人。" },
      { en:"Captains use the lake road. Move a rider to the last bend when the garrison at the bridge is busy.", zh:"领队会沿湖堤赶来。桥头守军忙于接战时，把骑兵调到末段弯道。" },
      { en:"Runners cross the lake road. Combine a volley tower with frost to cover both shoulders.", zh:"快兵陆续奔上长堤。用寒雾台配合齐射台，照应路面两侧。" },
      { en:"The longer approach keeps slower attackers on the causeway. A mint earns the most where towers already finish their targets.", zh:"较长的绕路让慢速敌人留在湖堤的时间更久。在多座塔经常完成击杀的地方建钱坊，赚取额外军资。" },
      { en:"Enemies trickle in from both the embankment and the side crossing. Try the newly earned Gravity Tower near their meeting point.", zh:"敌人从堤道和侧路陆续赶来。在合流口试试刚解锁的引力塔。" },
    ],
    controls: [[0,239],[113,239],[209,222],[294,164],[383,149],[458,191],[463,263],[419,318],[343,353],[315,406],[348,456],[451,475],[561,456],[643,396],[688,319],[718,242],[782,219],[831,244],[850,311],[889,348],[935,354]],
    sites: [[124,174],[235,279],[353,219],[417,85],[403,389],[521,302],[521,406],[631,329],[755,312],[787,165]],
    waves: [
      ['aaaaaaa',.98],['aarraaarar',.85],['arraaarraaara',.78],['abaaraabaaraa',.77],
      ['aarrraarrraarr',.64],['aaabaarbaaaarc',.79],['aarbraarbraarbra',.68],['aaabrrbaaabrrbac',.75],
      ['rrraabrrraabrrraa',.63],['abbaarraabbaarrrac',.7],['raaarbbraaarbbraaar',.68],['aabrrabacrrabbaarrrbac',.7],
      ['aarrrbbcraarrbbrrac',.88],['aabcrrrbbcraarrbbrccab',.91],
    ],
  },
  {
    id: 'nanjing',
    pushes: [
      ["River pickets","江岸前哨","aaaraa",[1.08,1.14,0.94]],
      ["Hill path","山脚小径","arbab",[0.76,0.88,1.35]],
      ["Bend ambush","折道夹进","barrbar",[0.59,0.74,1.42]],
      ["Banner road","沿旗驰行","raacbaar",[0.7,0.95,1.1]],
      ["River gate","江门追击","brrcbaab",[0.66,0.78,1]],
    ],
    reinforcements: ['aarbaarac', 'aabarraabc', 'rraacbaarac', 'abrarbcaarac', 'brraacbarabc', 'abrcbarbcrrac', 'bcaarbrcbrrcabb'],
    name: { en: 'Nanjing', zh: '南京' },
    tagline: { en: 'Riverbank Ramparts', zh: '江岸山城' },
    briefings: [
      { en:"Captains appear along the river. Start a fire early and hold them at the return bend.", zh:"领队沿江而来。先点燃刚上岸的敌人，再把守军调到折返弯道拦截。" },
      { en:"Captains appear more often late in the siege. Keep your rider near the exit of the river bend.", zh:"后面几波会有更多领队。把骑兵留在江岸弯道的出口。" },
      { en:"Expect heavier attackers as the siege goes on. Overlap frost and fire on the return road.", zh:"守城战推进后，重装敌人会逐渐增多。让寒雾台和火攻台一起覆盖折返路段。" },
      { en:"Captains follow the river. Try the newly earned volley tower when several enemies enter range.", zh:"领队沿江推进。敌人先后进入射程时，用刚解锁的齐射台同时攻击多个目标。" },
      { en:"The river roads reunite outside one brick barbican. Rally a garrison there and attach an Infirmary to sustain the guards when captains arrive.", zh:"沿江支路在一座砖石瓮城前重新汇合。把步兵调到此处，再给兵营附建医舍，帮助守军拦住领队。" },
      { en:"Brutes and captains arrive late in the siege. Focus your beacon on the stretch with the most tower coverage.", zh:"最后几波先后会有领队和重兵。让号台覆盖火力最密集的路段，集中增伤。" },
      { en:"Captains may approach along either bank. Mark one with a beacon and keep a beam on it as the paths meet.", zh:"领队可能从任何一岸出现。在合流处用号台标记目标，再用激光塔持续照射。" },
    ],
    controls: [[0,159],[108,162],[173,201],[187,273],[159,354],[189,417],[282,435],[365,407],[388,339],[365,260],[394,200],[474,188],[542,226],[568,307],[587,393],[666,429],[751,398],[777,322],[760,245],[793,189],[853,174],[895,197],[935,208]],
    sites: [[92,224],[240,239],[239,355],[320,306],[330,492],[461,260],[497,356],[638,334],[698,234],[833,273]],
    waves: [
      ['aaraaaa',1.72],['araaabaraa',1.43],['aarrbaaarara',1.27],['aabrararaac',1.35],
      ['abarrrabarrrab',1.14],['raabaarbrarac',1.2],['abrrabbarrabrrb',1.11],['raabarcarrabraac',1.16],
      ['brrabrrabrrabrrab',.97],['raabrabcarraabrac',1.08],['rbarrabrrbarrbarrra',.96],['abrarcbraabracbarrac',1.04],
      ['rrbaabrccbarabbcrc',.88],['acbbracbrrcabcbbrcarc',.91],
    ],
  },
  {
    id: 'beijing',
    pushes: [
      ["Outer road","外城前哨","aaraara",[0.9,1.13,1.06]],
      ["Gate patrols","城关巡逻","rbarrb",[0.63,0.8,1.46]],
      ["Central avenue","中轴疾行","brrabbar",[0.61,0.83,1.29]],
      ["Banner approach","旗下进城","rbcarbrr",[0.57,0.81,1.33]],
      ["Capital assault","京门合击","brcarbrb",[0.58,0.75,1.04]],
    ],
    reinforcements: ['aarbarrab', 'abbarrabrc', 'abrarrbbrac', 'rarbcarbabrc', 'brrabrcarbarc', 'cbrarbbcrrabc', 'bcrabrrcbbrcarbc'],
    name: { en: 'Beijing', zh: '北京' },
    tagline: { en: 'Capital Gate Road', zh: '京畿门道' },
    briefings: [
      { en:"Watch for the first captain. Upgrade a lookout before it reaches the final turn.", zh:"留意第一名领队的抵达。趁它还没走到最后的弯道，先升级一座望台。" },
      { en:"The two capital roads join below a single rammed-earth gate. Place a War Drum between towers covering the shared approach.", zh:"京畿两条来路在同一座夯土城门前合为一路。让几座塔照应共用路段，把战鼓台放在塔群中间。" },
      { en:"Attach the newly earned Infirmary to a Garrison. Rally its guards on the inner bend to intercept the last wave’s captains.", zh:"给兵营附建新解锁的医舍，把守军调到内弯，拦截最后一波的领队。" },
      { en:"Captains share the road with faster infantry. Set up fire and frost before spending on support.", zh:"领队与移动更快的步兵共用进城路。先让火攻和寒雾形成配合，再添置辅助工事。" },
      { en:"Fast runners may overtake brutes on the approach. Put a volley tower at the inner turn and block its exit.", zh:"快兵可能在进城路上超过重兵。在内弯布置齐射台，派兵守住出口。" },
      { en:"Captains can draw fire away from quicker enemies. Keep a rider free to close gaps.", zh:"领队可能吸引火力，让快兵从旁通过。给最后的城门留一队能随时换位的骑兵。" },
      { en:"Two entrances feed the capital’s three forts. Cover the shared boulevard first. Watch the fort numbers and reinforce the approach with the most enemies still on the road.", zh:"京畿终战有两个入口、三座城寨。先守共用大道，再按城寨编号查看各路在途敌军，把预备队调往在途人数最多的支路。" },
    ],
    controls: [[0,293],[120,293],[169,270],[173,191],[201,158],[312,156],[348,179],[357,257],[357,362],[389,399],[512,404],[551,377],[554,267],[554,175],[594,149],[700,150],[735,182],[736,274],[748,349],[790,374],[847,352],[866,288],[889,266],[935,265]],
    sites: [[103,227],[244,229],[285,92],[290,332],[425,272],[474,340],[625,234],[670,342],[807,286],[787,123]],
    waves: [
      ['aaraaara',1.58],['arrrabaraa',1.32],['arbaraarrrara',1.15],['abrabarrabraa',1.18],
      ['rrarbrraarrbara',1.0],['abraarrbarrbarc',1.02],['brrarrbbrrabrrab',.96],['abrarbarrcarrbrac',1.05],
      ['rbarrrbarbrrabrrbr',.87],['rbbarrrcbaarabrrbac',.96],['brrarrbrrabrrbarrbrra',.88],['barbrarcrrbbarrcbarrrbac',.97],
      ['brrbcarrbcrbbrcarbc',.88],['cbbrrcabrbccrbarbrccarb',.91],
    ],
  },
];

function curve(a,b,c,d,t) {
  return .5 * (2*b + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t*t*t);
}

export function sampleRoad(controls) {
  const path = [];
  for (let i = 0; i < controls.length-1; i++) {
    const a = controls[Math.max(0,i-1)], b = controls[i];
    const c = controls[i+1], d = controls[Math.min(controls.length-1,i+2)];
    for (let j = 0; j < 10; j++) {
      const t = j/10;
      path.push({ x:curve(a[0],b[0],c[0],d[0],t), y:curve(a[1],b[1],c[1],d[1],t) });
    }
  }
  const [x,y] = controls.at(-1);
  path.push({x,y});
  return path;
}

function createMap({controls, sites, ...city}) {
  const path = sampleRoad(controls);
  const gate = path.at(-1);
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
