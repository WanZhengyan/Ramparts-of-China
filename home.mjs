import { CITIES } from './cities.mjs';
import { createGame, eraText, typeText, getStage, MODE_HP } from './engine.mjs';
import { DIFFICULTIES, STAGE_ORDER, ERA_COUNT, getNextStage, getStageProgress, getStageRewards,
  getUnlockedBlueprints, loadProgress, isProgressStorageKey } from './campaign.mjs';
import { paintFortPortrait } from './models.mjs';
import { createRenderer } from './renderer.mjs';

const copy = {
  en: {
    brand:'Ramparts of China', title:'Ramparts of China · Tower defense campaign',
    cities:'Campaign', forts:'City walls', tutorial:'Play tutorial', updates:'Updates',
    headline:'Six cities per era', date:'December 12, 2026',
    lead:'Raise a watchtower at Jinzhou. Move your guards along the road. Hold all six cities to enter the next era.',
    citiesTitle:'Choose your battlefield', citiesIntro:'Defend six cities in order to advance an era. Clear each stage on any difficulty. Stars are saved separately.',
    erasTitle:'Six eras of city walls', erasIntro:'Follow the same six cities from timber gates to concrete strongholds. The roads shift and the gatehouses change with each era.',
    openArt:'View the full illustration',
    route:'Start in prehistoric Jinzhou, then hold Xi’an, Chengdu, Hangzhou, Nanjing and Beijing. Victory in Beijing brings you back to Jinzhou in the next era. Easy, Normal and Hard have separate records across all 36 stages.',
    rally:'Drag a guard, rider or rally flag onto the road inside the camp’s circle. You can also select the camp and issue a move order. Troops stop blocking while they move. Riders can cover a wider stretch of road.',
    fortNote:'Each city and era has its own approach road, plots and 3D gatehouse. Attackers spread across the road. Guards close to one shoulder can miss a runner on the other.',
    records:'Save compatibility and balance revisions', saves:'Your old victories, open stages and blueprints carry over. Earlier scored victories count toward Normal. This release includes balance revisions 101–200.',
    previous:'v100 · Blueprints and city campaigns', v100:'Added twelve defenses, first-clear blueprints, an interactive tutorial and browser saves. Enemies arrive continuously and every kill funds new construction.',
    log:'Across 32,400 scripted trials of 100 balance settings, we tested every city, era and difficulty. On v200 the same seven-site build order cleared 36 stages on Easy, 24 on Normal and 10 on Hard. A map-specific plan cleared all three modes.', footer:'An independent browser game inspired by Chinese cities and architecture.', navigation:'Navigation',
    easy:'Easy', normal:'Normal', hard:'Hard',
  },
  zh: {
    brand:'九州城防', title:'九州城防 · 城市塔防战役',
    cities:'战役', forts:'历代城防', tutorial:'新手教程', updates:'更新公告',
    headline:'守住六城，再进下一时代', date:'2026 年 12 月 12 日',
    lead:'在锦州立起第一座望台，调动守军拦住来敌。依次守住六座城，再带着新图纸进入下一个时代。',
    citiesTitle:'选择战场', citiesIntro:'按顺序守住六城，即可进入下一个时代。任选一种难度通关就能前进，三档星级分别记录。',
    erasTitle:'六个时代的城墙', erasIntro:'从木栅聚落到现代堡垒，每次重返故城，进城的道路、可建造的位置和城门的样式都会变化。',
    openArt:'查看完整城防概念图',
    route:'从远古锦州出发，依次守住西安、成都、杭州、南京和北京，再回到商周锦州。共 36 关，每关的简单、普通、困难都单独计星。',
    rally:'把步兵、骑兵或集结旗拖到营地圆圈内的道路上，也可以选中营地后下令调动。换位途中会暂时停止拦截，骑兵可以驰援更远的位置。',
    fortNote:'36 个战场各有自己的道路、地块和立体城楼。敌人会分散在路面上，步兵贴着一侧驻守，可能漏掉另一侧的快兵。',
    records:'旧存档与平衡调整',saves:'已通关和已开放的关卡、已获得的图纸都会保留。旧版有分数的战绩计入普通难度。这次收录了第 101 至 200 版的平衡调整。',
    previous:'v100 · 工事图纸与城市战役',v100:'加入十二类工事、首胜图纸、互动教学和本地存档。敌人持续进场，击杀后可以立刻用军资建造新塔。',
    log:'本轮测试覆盖 100 套平衡参数，共记录 32,400 项模拟结果。固定七个建造位的打法在 v200 简单、普通、困难分别守住 36、24、10 关。按地图选址并及时升级的打法可以通过三档全部关卡。', footer:'一款以中国城市与城防建筑为灵感的独立网页游戏。', navigation:'主导航',
    easy:'简单', normal:'普通', hard:'困难',
  },
};

const params=new URLSearchParams(location.search);
const el=id=>document.getElementById(id);
function read(key) { try {return localStorage.getItem(key);} catch {return null;} }
function save(key,value) { try {localStorage.setItem(key,value);} catch { /* Private browsing. */ } }
const choice=(key,values,fallback)=>[params.get(key),read('ramparts-'+key)].find(x=>values.includes(x)) ?? fallback;
let lang=choice('lang',['en','zh'],'en');
let difficulty=choice('difficulty',DIFFICULTIES,'normal');
let era=/^[0-5]$/.test(params.get('era'))? Number(params.get('era')) : getNextStage(loadProgress())?.era ?? ERA_COUNT-1;
const L=(en,zh)=>lang==='zh'?zh:en;
const make=(tag,cls='')=>Object.assign(document.createElement(tag),{className:cls});
const missionLink=(city,era)=>'./play.html?'+new URLSearchParams({city,era,lang,difficulty});
const stages=STAGE_ORDER.map(({cityId,era})=>getStage(cityId,era));
const range=values=>Math.min(...values)+'–'+Math.max(...values);
const counts=range(stages.map(stage=>stage.arrivals.length));
const timings=range(stages.map(stage=>Math.round(stage.duration)));
function remember(key,value) {
  const url=new URL(location.href);
  url.searchParams.set(key,value);
  try {history.replaceState(null,'',url);} catch { /* Embedded preview. */ }
}

function picker(parent,values,select) {
  return values.map(value=>{
    const b=make('button');
    b.type='button';
    b.addEventListener('click',()=>{select(value);updateCampaign();});
    el(parent).append(b);
    return b;
  });
}
const eras=picker('era-picker',Array.from({length:ERA_COUNT},(_,i)=>i),i=>{era=i;remember('era',i);});
const modes=picker('mode-picker',DIFFICULTIES,key=>{
  difficulty=key;save('ramparts-difficulty',key);remember('difficulty',key);
});

const cards=CITIES.map(city=>{
  const card=make('article','city-card'), preview=make('canvas','city-preview');
  preview.width=1000;
  preview.height=600;
  preview.setAttribute('aria-hidden','true');
  const info=make('div','city-info'), heading=make('div','city-heading');
  const name=make('h3'), region=make('span'), caption=make('div','chapter-status');
  const tactic=make('p'), reward=make('p','reward'), action=make('div','mission-action');
  heading.append(name,region);
  info.append(heading,caption,tactic,reward,action);
  card.append(preview,info);
  el('city-grid').append(card);
  return {city,card,name,region,caption,tactic,reward,action,renderer:createRenderer(preview)};
});

function repaint() {
  for (const entry of cards) if (entry.game) entry.renderer.draw(entry.game);
}

function updateCampaign() {
  const progress=loadProgress(), next=getNextStage(progress);
  const mission=next??{cityId:CITIES[0].id,era:0};
  const city=CITIES.find(c=>c.id===mission.cityId);
  const play=el('hero-play');
  play.href=missionLink(city.id,mission.era);
  play.textContent=next?L('Defend '+city.name.en+' · '+eraText(mission.era,'en').name,'守卫'+city.name.zh+' · '+eraText(mission.era,'zh').name):L('Replay Jinzhou','重守锦州');
  el('hero-tutorial').href=missionLink('jinzhou',0)+'&tutorial=1';
  const blueprints=getUnlockedBlueprints(progress);
  let cleared=0, modeWins=0;
  eras.forEach((b,i)=>{
    const results=CITIES.map(c=>getStageProgress(progress,c.id,i,difficulty));
    const wins=results.filter(r=>r.cleared).length;
    modeWins+=results.filter(r=>r.difficultyCleared).length;
    cleared+=wins;
    b.setAttribute('aria-pressed',String(era===i));
    const small=make('small');
    small.textContent=results.some(r=>r.unlocked)? L(wins+'/6 held','守住 '+wins+'/6'):L('Locked','未解锁');
    b.textContent=eraText(i,lang).name;
    b.append(small);
  });
  modes.forEach((b,i)=>{
    const key=DIFFICULTIES[i];
    b.setAttribute('aria-pressed',String(key===difficulty));
    b.textContent=copy[lang][key];
    const small=make('small');
    small.textContent=L('Enemy HP ','敌军生命 ')+Math.round(MODE_HP[key]*100)+'%';
    b.append(small);
  });
  el('campaign-progress').textContent=[L(cleared+'/36 held','守住 '+cleared+'/36 关'),
    copy[lang][difficulty]+' '+modeWins+'/36',L(blueprints.length+'/12 blueprints','图纸 '+blueprints.length+'/12')].join('   ·   ');
  cards.forEach((entry,i)=>{
    const {city,card,name,region,caption,tactic,reward,action}=entry;
    const result=getStageProgress(progress,city.id,era,difficulty);
    const active=city.id===next?.cityId && era===next.era;
    const game=entry.game=createGame(city.id,era,{difficulty,progress});
    const secs=Math.round(game.campaignDuration);
    const time=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
    card.classList.toggle('locked-chapter',!result.unlocked);
    card.classList.toggle('current',active);
    name.textContent=city.name[lang];
    region.textContent=city.tagline[lang];
    caption.textContent=L('Stage '+(game.stageIndex+1)+'  ·  '+game.totalEnemies+' enemies  ·  '+time+' of arrivals',
      '第 '+(game.stageIndex+1)+' 关  ·  '+game.totalEnemies+' 名来敌  ·  进军 '+time);
    const strength=make('span','enemy-hp');
    const hp=game.stage.totalHp.toLocaleString(lang==='zh'?'zh-CN':'en-US');
    strength.textContent=L(copy[lang][difficulty]+' · '+hp+' total enemy HP',copy[lang][difficulty]+' · 敌军总生命 '+hp);
    caption.append(strength);
    tactic.textContent=game.map.tactic[lang];
    const items=getStageRewards(city.id,era);
    reward.textContent=items.length?(items.every(t=>blueprints.includes(t))?L('Earned · ','已获图纸 · '):L('First win · ','首胜图纸 · '))+
      items.map(t=>typeText(t,lang).name).join(', '):'';
    reward.hidden=!items.length;
    const link=make(result.unlocked?'a':'span');
    if (result.unlocked) {
      link.href=missionLink(city.id,era);
      link.textContent=active?L('Defend','出战'):result.difficultyCleared?L('Replay','重玩'):L('Challenge','挑战');
      link.textContent+=' · '+copy[lang][difficulty]+'  '+('★'.repeat(result.stars)||'→');
      link.setAttribute('aria-label',city.name[lang]+' · '+eraText(era,lang).name+' · '+link.textContent);
    } else {
      link.textContent=i===0 ? L('Hold all six cities in '+eraText(era-1,lang).name,'先守住'+eraText(era-1,lang).name+'六城'):
        L('Hold '+CITIES[i-1].name.en+' first','先守住'+CITIES[i-1].name.zh);
    }
    action.replaceChildren(link);
  });
  repaint();
}

const fortPicker=el('fort-city');
for(const city of CITIES) fortPicker.add(new Option(city.name[lang],city.id));
function drawGallery() {
  const gallery=el('atlas');
  gallery.replaceChildren();
  for(let i=0;i<ERA_COUNT;i++) {
    const figure=make('figure'), image=make('canvas'), caption=make('figcaption');
    paintFortPortrait(image,fortPicker.value,i);
    caption.textContent=eraText(i,lang).name;
    figure.append(image,caption);
    gallery.append(figure);
  }
}
fortPicker.addEventListener('change',drawGallery);
function applyLanguage() {
  const t=copy[lang];
  document.documentElement.lang=L('en','zh-Hans');
  document.title=t.title;
  document.querySelector('meta[name="description"]').content=t.lead;
  document.querySelectorAll('[data-key]').forEach(node=>{node.textContent=t[node.dataset.key];});
  el('home-nav').setAttribute('aria-label',t.navigation);
  el('era-picker').setAttribute('aria-label',L('Era','时代'));
  el('mode-picker').setAttribute('aria-label',L('Difficulty','难度'));
  fortPicker.setAttribute('aria-label',L('Fortress city','查看城市的历代城楼'));
  CITIES.forEach((city,i)=>fortPicker.options[i].text=city.name[lang]);
  drawGallery();
  el('siege-note').textContent=L('Each siege now brings '+counts+' enemies over '+timings+' seconds at normal speed. Five formations follow one another automatically. Spend bounties without stopping the battle.',
    '每关有 '+counts+' 名敌人，原速下连续进军 '+timings+' 秒。五段攻势自动衔接，击杀后可以直接花军资补塔。');
  el('home-lang').textContent=L('中文','English');
  el('home-lang').lang=L('zh-Hans','en');
  el('home-lang').setAttribute('aria-label',L('切换到中文','Switch to English'));
  updateCampaign();
  save('ramparts-lang',lang);
}
el('home-lang').addEventListener('click',()=>{lang=L('zh','en');remember('lang',lang);applyLanguage();});
window.addEventListener('pageshow',event=>{if(event.persisted) updateCampaign();});
window.addEventListener('storage',event=>{if(!event.key||isProgressStorageKey(event.key)) updateCampaign();});
applyLanguage();
if ('ResizeObserver' in window) new ResizeObserver(repaint).observe(el('city-grid'));
else window.addEventListener('resize',repaint);
