import { sceneryName } from './scenery.mjs';
import { CITIES } from './cities.mjs';
import { createGame, eraText, typeText, getStage, TYPES } from './engine.mjs';
import { DIFFICULTIES, STAGE_ORDER, BLUEPRINT_COUNT, ERA_COUNT, getNextStage, getStageProgress, getStageRewards, getBlueprintRequirement,
  getUnlockedBlueprints, loadProgress, isProgressStorageKey } from './campaign.mjs';
import { paintFortPortrait } from './models.mjs';
import { createRenderer, paintTowerPortrait } from './renderer.mjs';

const copy = {
  en: {
    brand:'Ramparts of China', title:'Ramparts of China · Tower defense campaign',
    cities:'Campaign', forts:'City walls', tutorial:'Play tutorial', updates:'Updates',
    headline:'Seven changing landscapes', future:'Beyond the city walls',
    lookAhead:'Preview Future Hangzhou ↗', preview:'View map',
    sceneryNote:'The same city changes from a firelit settlement to harvest fields, snowy outposts, a lantern market, vermilion courtyards, riverside blocks and a glowing skyline. Open a map to compare eras, including locked stages.', crossroads:'At the crossroads',
    catalog:'Blueprints', catalogLead:'Explore the defenses in unlock order. Choose a city on a blueprint to see the mission that awards it.',
    expansion:'Six Future missions follow Modern Beijing. Earn the Repeater and Storm Tower in earlier cities, then add drones, a laser beam, electromagnetic pulses and a gravity field to your defenses.', date:'December 13, 2026',
    lead:'Choose a bend for your watchtower. Rally guards at the crossing. Hold six cities to reach the next era.',
    citiesTitle:'Choose a battlefield', citiesIntro:'A win on any difficulty opens the next city. Each difficulty keeps its own stars. Tap any map to compare all seven eras.',
    erasTitle:'Seven eras of city walls', erasIntro:'Follow one city from timber gates to the Orbital Citadel. Compare its gatehouse in every era.',
    openArt:'View the historical concept art',
    route:'Hold Jinzhou, Xi’an, Chengdu, Hangzhou, Nanjing and Beijing to advance an era. Each city has its own routes, building sites and gatehouse.',
    rally:'Drag guards, riders or a rally flag to a road within the camp’s reach. Upgrade to call in more troops. The infirmary attaches to a garrison or cavalry camp and leaves a site free.',
    fortNote:'Tap a site to build, upgrade or sell right on the battlefield. Cover both shoulders of the road and watch where the columns split and meet.',
    records:'v1 · The original campaign', saves:'The original six-era campaign is now v1. Its balance experiments are archived separately. Wins, stars and blueprints carry over in the same browser on the same site.',
    footer:'An independent browser game inspired by Chinese cities and architecture.', navigation:'Navigation',
    easy:'Easy', normal:'Normal', hard:'Hard',
  },
  zh: {
    brand:'九州城防', title:'九州城防 · 城市塔防战役',
    cities:'战役', forts:'历代城防', tutorial:'新手教程', updates:'更新公告',
    headline:'一城七景', future:'未来六城',
    lookAhead:'抢先看未来杭州 ↗', preview:'查看地图',
    sceneryNote:'远古有篝火聚落，商周有黍田粮仓，秦汉边关飘雪，唐宋夜市灯火映水，明清朱墙映晚霞，现代街区通车，未来城亮起霓虹。点击战场缩略图，未解锁的时代也能预览。', crossroads:'岔路守城',
    catalog:'工事图鉴', catalogLead:'按解锁顺序查看各建筑的作用，点击图纸上的城市可找到对应关卡。',
    expansion:'守住现代北京后进入未来六城。唐宋起陆续解锁连发楼、风雷台和巡航站，未来用激光塔持续追击强敌，配合电磁塔和引力塔控场。', date:'2026 年 12 月 13 日',
    lead:'在弯道旁立起望台，把守军调到两路交汇处。依次守住六城，带着新图纸进入下一个时代。',
    citiesTitle:'选择战场', citiesIntro:'任一难度通关都能解锁下一城，三档难度各自计星。点击地图即可预览同一座城的七个时代。',
    erasTitle:'七个时代的城墙', erasIntro:'从木栅聚落到星环要塞，选一座城，看看它在历代的城门样式。',
    openArt:'查看历代城防概念图',
    route:'依次守住锦州、西安、成都、杭州、南京和北京，再进入下一个时代。每座城都有自己的道路、地块和城门。',
    rally:'拖动步兵、骑兵或集结旗到营地范围内的道路上，升级兵营可增加守军。医舍直接附建在兵营或骑营上，不再占用独立地块。',
    fortNote:'点地块即可在旁边建造、升级或出售。敌军能分路并排前进，注意岔路口和汇合点两侧的空当。',
    records:'v1 · 初代战役',saves:'原来的六时代战役统一归为 v1，历次平衡测试单独归档。在原网站用同一浏览器打开，战绩、星级和图纸都会保留。',
    footer:'一款以中国城市与城防建筑为灵感的独立网页游戏。', navigation:'主导航',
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
let era=/^\d$/.test(params.get('era')) && Number(params.get('era'))<ERA_COUNT ? Number(params.get('era')) : getNextStage(loadProgress())?.era ?? ERA_COUNT-1;
const L=(en,zh)=>lang==='zh'?zh:en;
const make=(tag,cls='')=>Object.assign(document.createElement(tag),{className:cls});
const missionLink=(city,era)=>'./play.html?'+new URLSearchParams({city,era,lang,difficulty});
const total=STAGE_ORDER.length;
const counts=Object.fromEntries(DIFFICULTIES.map(difficulty=>{
  const sizes=STAGE_ORDER.map(({cityId,era})=>getStage(cityId,era,{difficulty}).arrivals.length);
  return [difficulty,Math.min(...sizes)+'–'+Math.max(...sizes)];
}));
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
  card.id='mission-'+city.id;
  card.tabIndex=-1;
  const info=make('div','city-info'), heading=make('div','city-heading');
  const name=make('h3'), region=make('span'), caption=make('div','chapter-status');
  const tactic=make('p'), reward=make('p','reward'), action=make('div','mission-action');
  heading.append(name,region);
  info.append(heading,caption,tactic,reward,action);
  const inspect=make('button','inspect'), label=make('span');
  inspect.type='button';
  inspect.append(preview,label);
  inspect.addEventListener('click',()=>openMap(city.id,era));
  card.append(inspect,info);
  el('city-grid').append(card);
  return {city,card,name,region,caption,tactic,reward,action,inspect,label,renderer:createRenderer(preview)};
});

// Use the actual battle models and economy in the collection. A locked
// blueprint takes the reader to the map, never into a locked mission.
const plans=Object.keys(TYPES).map(type=>{
  const {cityId,era:wonIn,minEra}=getBlueprintRequirement(type);
  const city=CITIES.find(c=>c.id===cityId);
  const index=city?STAGE_ORDER.findIndex(s=>s.cityId===cityId && s.era===wonIn):-1;
  const tile=make('article'), portrait=make('canvas'), name=make('h3');
  const body=make('p'),status=make('small'), link=make(city?'a':'span','source');
  portrait.setAttribute('aria-hidden','true');
  paintTowerPortrait(portrait,type,Math.max(wonIn??0,minEra),2);
  if(city) {
    link.href='#mission-'+cityId;
    link.addEventListener('click',()=>{
      era=wonIn;
      remember('era',era);
      updateCampaign();
    });
  }
  tile.append(portrait,status,name,body,link);
  return {type,index,tile,name,body,status,city,link,wonIn,minEra};
}).sort((a,b)=>a.index-b.index);
el('plans').append(...plans.map(p=>p.tile));
function labelPlans(owned){
  for(const {type,tile,name,body,status,city,link,wonIn,minEra} of plans){
    const text=typeText(type,lang), unlocked=owned.includes(type);
    tile.classList.toggle('earned',unlocked);
    status.textContent=(unlocked?L('✓ Owned','✓ 已获得'):L('Locked','未解锁'))+'  ·  '+text.cost+L(' gold',' 军资');
    name.textContent=text.name;
    body.textContent=text.desc+(minEra?L(' From '+eraText(minEra,lang).name+' onward.','自'+eraText(minEra,lang).name+'起可用。'):'');
    link.textContent=city?eraText(wonIn,lang).name+' · '+city.name[lang]+' ↗':L('Starting blueprint','初始图纸');
  }
}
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
  labelPlans(blueprints);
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
    small.textContent=counts[key]+L(' troops',' 人');
    b.append(small);
  });
  el('campaign-progress').textContent=[
    L(cleared+'/'+total+' held','守住 '+cleared+'/'+total+' 关'),
    copy[lang][difficulty]+' '+modeWins+'/'+total,
    L(blueprints.length+'/'+BLUEPRINT_COUNT+' blueprints','图纸 '+blueprints.length+'/'+BLUEPRINT_COUNT)
  ].join('   ·   ');
  cards.forEach((entry,i)=>{
    const {city,card,name,region,caption,tactic,reward,action}=entry;
    const result=getStageProgress(progress,city.id,era,difficulty);
    const active=city.id===next?.cityId && era===next.era;
    const game=entry.game=createGame(city.id,era,{difficulty,progress});
    card.classList.toggle('locked-chapter',!result.unlocked);
    card.classList.toggle('current',active);
    entry.label.textContent=sceneryName(era,lang)+'  ⤢';
    entry.inspect.setAttribute('aria-label',[copy[lang].preview,city.name[lang],eraText(era,lang).name,sceneryName(era,lang)].join(' · '));
    name.textContent=city.name[lang];
    region.textContent=city.tagline[lang];
    const n=game.map.entrances.length;
    caption.textContent=L('Stage '+(game.stageIndex+1)+'  ·  '+game.totalEnemies+' troops  ·  '+n+(n===1?' entrance':' entrances'),
      '第 '+(game.stageIndex+1)+' 关  ·  '+game.totalEnemies+' 名来敌  ·  '+n+' 个入口');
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
// A read-only scout view can compare eras even before a first clear. A
// preview never starts a mission or writes to the campaign record.
const gallery=el('map-gallery'), mapCity=el('map-city'), mapCanvas=el('map-canvas');
const mapRenderer=createRenderer(mapCanvas);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let scouted=null, mapEra=0, frame=0, lastFrame=0;
for(const city of CITIES)mapCity.add(new Option(city.name[lang],city.id));
const mapEras=Array.from({length:ERA_COUNT},(_,i)=>{
  const btn=make('button');
  btn.type='button';
  btn.addEventListener('click',()=>{mapEra=i;drawMap();});
  el('map-eras').append(btn);
  return btn;
});
function mapFrame(t){
  if(!gallery.open || reduced.matches)return;
  if(t-lastFrame>65) {
    scouted.time=t*.001;
    mapRenderer.draw(scouted);
    lastFrame=t;
  }
  frame=requestAnimationFrame(mapFrame);
}
function drawMap(){
  const city=CITIES.find(c=>c.id===mapCity.value);
  const progress=loadProgress(),g=scouted=createGame(city.id,mapEra,{difficulty,progress});
  const title=sceneryName(mapEra,lang);
  mapEras.forEach((btn,i)=>{
    btn.setAttribute('aria-pressed',String(i===mapEra));
    btn.textContent=eraText(i,lang).name;
  });
  el('map-kicker').textContent=eraText(mapEra,lang).name+'   /   '+eraText(mapEra,lang).fort;
  el('map-title').textContent=title;
  mapCanvas.setAttribute('aria-label',city.name[lang]+' · '+title);
  const points=g.map.slots.length, starts=g.map.entrances.length, paths=g.map.routes.length;
  const stats=L(starts+(starts===1?' entry':' entries')+' · '+paths+(paths===1?' path':' paths')+' · '+points+' sites',
    starts+' 个入口 · '+paths+' 条路线 · '+points+' 个地块');
  const pressure=make('span');
  pressure.textContent=copy[lang][difficulty]+' · '+g.totalEnemies+L(' troops',' 名敌人');
  el('map-details').replaceChildren(stats,pressure);
  const go=el('map-go');
  if(g.stageUnlocked) {
    go.href=missionLink(city.id,mapEra);
    go.textContent=L('Defend '+city.name.en,'守卫'+city.name.zh);
  } else {
    go.removeAttribute('href');
    go.textContent=L('Preview only','尚未解锁');
  }
  mapRenderer.draw(g);
  remember('view',city.id);
  remember('era',mapEra);
}
function openMap(id,age){
  mapCity.value=id;
  mapEra=age;
  gallery.showModal();
  drawMap();
  if(!reduced.matches)frame=requestAnimationFrame(mapFrame);
}
gallery.addEventListener('close',()=>{
  cancelAnimationFrame(frame);
  const url=new URL(location.href);
  url.searchParams.delete('view');
  url.searchParams.set('era',era);
  try{history.replaceState(null,'',url);}catch{}
});
gallery.addEventListener('click',e=>{
  if(e.target!==gallery)return;
  const r=gallery.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gallery.close();
});
window.addEventListener('resize',()=>{if(gallery.open)mapRenderer.draw(scouted);});
mapCity.addEventListener('change',drawMap);
el('look-ahead').addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  openMap('hangzhou',ERA_COUNT-1);
});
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
  CITIES.forEach((city,i)=>mapCity.options[i].text=city.name[lang]);
  el('map-city').setAttribute('aria-label',L('Preview city','预览城市'));
  el('map-close').setAttribute('aria-label',L('Close preview','关闭预览'));
  el('map-eras').setAttribute('aria-label',L('Compare eras','切换时代'));
  el('look-ahead').href='?'+new URLSearchParams({lang,era:ERA_COUNT-1,view:'hangzhou',difficulty});
  drawGallery();
  el('siege-note').textContent=L('Five waves per siege, with nine seconds to rebuild after each of the first four. Call the next wave early for gold. Hard sends '+counts.hard+' attackers per stage in larger groups with more time between them.',
    '每关五波。前四波清场后各有 9 秒整备，提前开波可赚军资。困难模式每关有 '+counts.hard+' 名敌人，每队人数更多，出兵间隔更长。');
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

if(CITIES.some(city=>city.id===params.get('view')))openMap(params.get('view'),era);
