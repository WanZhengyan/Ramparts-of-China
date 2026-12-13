import {getView, nextView, viewLabel, saveView} from './camera.mjs';
import {createModelViewer} from './viewer.mjs';
import {createFieldGuide} from './field-guide.mjs';
import { EXIT_COLORS, exitLabel } from './exits.mjs';
import { sceneryName } from './scenery.mjs';
import { CITIES } from './cities.mjs';
import { createGame, previewMarch, eraText, typeText, stageLockText, getStage, TYPES } from './engine.mjs';
import { VERSION, DIFFICULTIES, STAGE_ORDER, BLUEPRINT_COUNT, ERA_COUNT, getNextStage, getStageProgress, getStageRewards, getBlueprintRequirement,
  getUnlockedBlueprints, loadProgress, isProgressStorageKey } from './campaign.mjs';
import { paintFortPortrait } from './models.mjs';
import { createRenderer, paintTowerPortrait } from './renderer.mjs';

const copy = {
  en: {
    brand:'Ramparts of China', title:'Ramparts of China · Tower defense campaign',
    cities:'Campaign', screenshots:'Gameplay screenshots', forts:'City walls', tutorial:'Play tutorial', updates:'Updates',
    headline:'Across the valley', painted:'Painted landscapes',
    depthUpdate:'Look across the rooftops toward the distant hills, or switch to Overhead to inspect a crowded junction. Tap the camera angle button in any map preview or press V in battle to cycle through three views.',
    openDepth:'View Hangzhou by moonlight ↗', underSiege:'Under siege', inspectModels:'Explore the models ↗',
    artUpdate:'All 18 defenses now have 3D models. Rotate a gatehouse, compare rooflines across eras or follow a tower through its upgrades. On the map, look for sunlit ridges, bamboo in the snow and lanterns along the waterfront.',
    oldFronts:'Hold every fort', army:'Troops', regiments:'Enemy guide and shield drill', openGuide:'Try the shield drill ↗',
    units:'Each era has a different army. Look for bronze armor in Shang–Zhou and mounted couriers in Tang–Song. From Ming–Qing onward, specialists can damage ranged towers and signal beacons. Intercept them before they finish charging.',
    siege:'Fit a tower shield for 40 funds. It blocks one strike, then halves damage until it recharges after 12 seconds without another hit. Towers repair themselves after 5 seconds without a hit and recover faster between waves. A disabled tower resumes fire at 30% health.',
    maps:'Eight stages now lead to a single fort, including Modern Chengdu. Twenty-one stages have two forts and thirteen have three. A single fort can still face attacks from several roads.', landscapes:'Seven changing landscapes',
    music:'Each era has a different score. In battle, open the menu to turn on Background music and adjust its volume. Travel to another city to hear a different melody.',
    credits:'© 2026 Zhengyan Wan · An independent game made with ChatGPT.',
    visitors:'Visitors today', visitorHelp:'Each browser counts once across the homepage and the game. The count resets at midnight in Los Angeles, including during daylight saving time. A dash means the count is unavailable.',
    fronts:'On maps with multiple forts, each wave splits evenly between them, with at most one extra enemy heading to any fort. They all share 15 city defense points.',
    marching:'Troops leave one at a time. Their spacing, speed and position on the road vary each run. Choose a wave on any map to preview the march, then tap a numbered fort to follow its routes.',
    track:'Tap a fort to trace its routes', future:'Beyond the city walls',
    lookAhead:'Watch the three-fort siege in Hangzhou ↗', preview:'View map',
    sceneryNote:'The same city changes from a firelit settlement to harvest fields, snowy outposts, a lantern market, vermilion courtyards, riverside blocks and a glowing skyline. Open a map to compare eras, including locked stages.', crossroads:'At the crossroads',
    catalog:'Blueprints', catalogLead:'Tap a model to rotate it and compare upgrades. Select a city name to find the mission that awards the blueprint.',
    expansion:'Six Future missions follow Modern Beijing. Earn the Repeater and Storm Tower in earlier cities, then add drones, a laser beam, electromagnetic pulses and a gravity field to your defenses.', date:'December 13, 2026',
    lead:'One road forks toward two forts. Send guards to the crossing, then watch for runners slipping through on the other bank.',
    citiesTitle:'Choose a battlefield', citiesIntro:'A win on any difficulty opens the next city. Each difficulty keeps its own stars. Tap a map to preview any wave, even in locked cities.',
    erasTitle:'Seven eras of city walls', erasIntro:'Follow one city from timber gates to the Orbital Citadel. Tap a gatehouse to rotate it.',
    openArt:'View the historical concept art',
    route:'Hold Jinzhou, Xi’an, Chengdu, Hangzhou, Nanjing and Beijing to advance an era. Each city has its own routes, building sites and gatehouse.',
    rally:'Drag guards, riders or a rally flag to a road within the camp’s reach. Upgrade to call in more troops. The infirmary attaches to a garrison or cavalry camp and leaves a site free.',
    fortNote:'Tap a site to build, upgrade or sell right on the battlefield. Cover both shoulders of the road and watch where the columns split and meet.',
    records:'v1.0 · The original campaign', saves:'The six-era campaign was the first release. Its balance experiments are archived separately. Wins, stars and blueprints carry over in the same browser on the same site.',
    footer:'An independent browser game inspired by Chinese cities and architecture.', navigation:'Navigation',
    easy:'Easy', normal:'Normal', hard:'Hard',
  },
  zh: {
    brand:'九州城防', title:'九州城防 · 城市塔防战役',
    cities:'战役', screenshots:'游戏实景', forts:'历代城防', tutorial:'新手教程', updates:'更新公告',
    headline:'山河纵深', painted:'山河画卷',
    depthUpdate:'放低视角，越过屋檐看远山和江面。路口太挤时，可以切回俯视查看全局。点地图预览或战场里的视角按钮，即可在透视、低角度和俯视之间切换。战斗中也可按 V 键。',
    openDepth:'看月色下的杭州 ↗', underSiege:'塔下交锋', inspectModels:'查看建筑模型 ↗',
    artUpdate:'18 种防御建筑都换上了立体模型。点开图鉴，可以转动城楼，比较不同时代的屋檐和城墙，也可以逐级查看防御塔的变化。战场上新添了山脊的光影、雪中的竹林和水畔的灯火。',
    oldFronts:'分兵围城', army:'兵种', regiments:'敌军图鉴与护盾演练', openGuide:'试一试塔身护盾 ↗',
    units:'七个时代各有兵种。商周铜卫披重甲，唐宋驿骑纵马赶路。从明清起，火鸢使、干扰员和裂隙师会远程攻击远攻塔和号台。趁敌人蓄力，派兵拦下他们。',
    siege:'花 40 军资可在原地块加装塔身护盾。护盾抵挡一次攻击，之后伤害减半，连续 12 秒未受击即可重新充能。塔身 5 秒未受击后自动修复，波次间修得更快。耐久归零时暂时停火，恢复到 30% 后重新作战。',
    maps:'包括现代成都在内，8 关改为单城寨，21 关设双城寨，13 关设三城寨。只守一座城寨，也可能面对多路来敌。', landscapes:'一城七景',
    music:'七个时代各有配乐主题，换座城还能听见不同的旋律。进入战场后，在菜单里开启背景音乐并调节音量。',
    credits:'© 2026 Zhengyan Wan · 独立游戏，由 ChatGPT 协助制作。',
    visitors:'今日访客', visitorHelp:'每天按洛杉矶当地时间零点重新计数，自动适应夏令时。同一浏览器访问首页、进入游戏或刷新页面都只计一次。横线表示暂时无法获取人数。',
    fronts:'多城寨关卡每波按人数分兵，各寨来敌最多相差 1 人。全城共用 15 点城防，点编号能查看各寨的进攻路线。',
    marching:'敌军逐个进场。每次重开，出兵间隔、个人步速和在路上的位置都会变化。即使是同一兵种，也有脚程快慢之分。在地图预览里选择波次，就能看他们如何分路。',
    track:'点城寨编号查看路线', future:'未来六城',
    lookAhead:'预演未来杭州三寨分兵 ↗', preview:'查看地图',
    sceneryNote:'远古有篝火聚落，商周有黍田粮仓，秦汉边关飘雪，唐宋夜市灯火映水，明清朱墙映晚霞，现代街区通车，未来城亮起霓虹。点击战场缩略图，未解锁的时代也能预览。', crossroads:'岔路守城',
    catalog:'工事图鉴', catalogLead:'点建筑可旋转模型、比较升级外观。点城市名可查看解锁图纸的关卡。',
    expansion:'守住现代北京后进入未来六城。唐宋起陆续解锁连发楼、风雷台和巡航站，未来用激光塔持续追击强敌，配合电磁塔和引力塔控场。', date:'2026 年 12 月 13 日',
    lead:'敌军在岔路口分兵，直奔各座城寨。把守军调到险要处，别让快兵从另一条路溜过去。',
    citiesTitle:'选择战场', citiesIntro:'任一难度通关都能解锁下一城，三档难度各自计星。点开地图即可预演任意一波，未解锁的城市也能看。',
    erasTitle:'七个时代的城墙', erasIntro:'从木栅聚落到星环要塞，选一座城，点开城楼就能转动查看。',
    openArt:'查看历代城防概念图',
    route:'依次守住锦州、西安、成都、杭州、南京和北京，再进入下一个时代。每座城都有自己的道路、地块和城门。',
    rally:'拖动步兵、骑兵或集结旗到营地范围内的道路上，升级兵营可增加守军。医舍直接附建在兵营或骑营上，不再占用独立地块。',
    fortNote:'点地块即可在旁边建造、升级或出售。敌军能分路并排前进，注意岔路口和汇合点两侧的空当。',
    records:'v1.0 · 初代战役',saves:'初版收录六个时代，历次平衡测试单独归档。使用同一浏览器打开官网，战绩、星级和图纸都会保留。',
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
let cameraMode=getView();
const missionLink=(city,era)=>'./play.html?'+new URLSearchParams({city,era,lang,difficulty,camera:cameraMode});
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

// Defer offscreen canvases. Opening a shared model or a map shouldn't
// require baking every other illustration on the page first.
const pendingPaints=new WeakMap();
const nearby=typeof IntersectionObserver==='function'?new IntersectionObserver(changes=>{
  for(const {target,isIntersecting} of changes)if(isIntersecting){
    nearby.unobserve(target);
    pendingPaints.get(target)?.();
    pendingPaints.delete(target);
  }
},{rootMargin:'220px'}):null;
function paintWhenNear(canvas,paint){
  if(!nearby){paint();return;}
  pendingPaints.set(canvas,paint);
  nearby.observe(canvas);
}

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
  return {city,card,name,region,caption,tactic,reward,action,inspect,label,preview,renderer:createRenderer(preview)};
});

// Use the actual battle models and economy in the collection. A locked
// blueprint takes the reader to the map, never into a locked mission.
const inspectModel=createModelViewer(()=>lang);
function modelButton(canvas,open){
  const button=make('button','view-model');
  button.type='button';
  button.setAttribute('aria-haspopup','dialog');
  button.append(canvas);
  button.addEventListener('click',open);
  return button;
}
const plans=Object.keys(TYPES).map(type=>{
  const {cityId,era:wonIn,minEra}=getBlueprintRequirement(type);
  const city=CITIES.find(c=>c.id===cityId);
  const index=city?STAGE_ORDER.findIndex(s=>s.cityId===cityId && s.era===wonIn):-1;
  const tile=make('article'), portrait=make('canvas'), name=make('h3');
  const body=make('p'),status=make('small'), link=make(city?'a':'span','source');
  portrait.setAttribute('aria-hidden','true');
  const age=Math.max(wonIn??0,minEra);
  portrait.width=216;portrait.height=150;
  paintWhenNear(portrait,()=>paintTowerPortrait(portrait,type,age,2,0,.5));
  const inspect=modelButton(portrait,()=>inspectModel(type,age));
  if(city) {
    link.href='#mission-'+cityId;
    link.addEventListener('click',()=>{
      era=wonIn;
      remember('era',era);
      updateCampaign();
    });
  }
  tile.append(inspect,status,name,body,link);
  return {type,index,inspect,tile,name,body,status,city,link,wonIn,minEra};
}).sort((a,b)=>a.index-b.index);
el('plans').append(...plans.map(p=>p.tile));
function labelPlans(owned){
  for(const {type,inspect,tile,name,body,status,city,link,wonIn,minEra} of plans){
    const text=typeText(type,lang), unlocked=owned.includes(type);
    inspect.setAttribute('aria-label',L('Inspect '+text.name,'查看'+text.name+'模型'));
    tile.classList.toggle('earned',unlocked);
    status.textContent=(unlocked?L('✓ Owned','✓ 已获得'):L('Locked','未解锁'))+'  ·  '+text.cost+L(' funds',' 军资');
    name.textContent=text.name;
    body.textContent=text.desc+(minEra?L(' From '+eraText(minEra,lang).name+' onward.','自'+eraText(minEra,lang).name+'起可用。'):'');
    link.textContent=city?eraText(wonIn,lang).name+' · '+city.name[lang]+' ↗':L('Starting blueprint','初始图纸');
  }
}
function repaint() {
  for(const entry of cards)if(entry.game)paintWhenNear(entry.preview,()=>entry.renderer.draw(entry.game));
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
    const n=game.map.entrances.length, forts=game.map.exits.length;
    caption.textContent=L('Stage '+(game.stageIndex+1)+'  ·  '+game.totalEnemies+' troops  ·  '+n+(n===1?' entry':' entries')+' · '+forts+(forts===1?' fort':' forts'),
      '第 '+(game.stageIndex+1)+' 关  ·  '+game.totalEnemies+' 名来敌  ·  '+n+' 个入口 · '+forts+' 座城寨');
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
      link.textContent=stageLockText(progress,city.id,era,lang);
    }
    action.replaceChildren(link);
  });
  repaint();
}

const fortPicker=el('fort-city');
for(const city of CITIES) fortPicker.add(new Option(city.name[lang],city.id));
function drawGallery() {
  const gallery=el('atlas');
  for(const canvas of gallery.querySelectorAll('canvas'))nearby?.unobserve(canvas);
  gallery.replaceChildren();
  for(let i=0;i<ERA_COUNT;i++) {
    const figure=make('figure'), image=make('canvas'), caption=make('figcaption');
    image.width=420;image.height=288;
    paintWhenNear(image,()=>paintFortPortrait(image,fortPicker.value,i));
    caption.textContent=eraText(i,lang).name;
    const inspect=modelButton(image,()=>inspectModel(fortPicker.value,i));
    inspect.setAttribute('aria-label',L('Inspect ','查看')+caption.textContent+' · '+eraText(i,lang).fort);
    figure.append(inspect,caption);
    gallery.append(figure);
  }
}
fortPicker.addEventListener('change',drawGallery);
// A read-only scout view can compare eras even before a first clear. A
// preview never starts a mission or writes to the campaign record.
const gallery=el('map-gallery'), mapCity=el('map-city'), mapCanvas=el('map-canvas');
const mapRenderer=createRenderer(mapCanvas);
const mapView=el('map-view');
function labelView(){
  const current=viewLabel(cameraMode,lang),next=viewLabel(nextView(cameraMode),lang);
  mapView.dataset.view=cameraMode;
  mapView.querySelector('span').textContent=current;
  mapView.title=L(current+'. Switch to '+next,current+'，切换至'+next);
  mapView.setAttribute('aria-label',mapView.title);
}
mapView.addEventListener('click',()=>{
  cameraMode=nextView(cameraMode);
  saveView(cameraMode);
  labelView();
  mapRenderer.setView(cameraMode);
  paintMap();
  for(const card of cards)card.renderer.setView(cameraMode);
  for(const link of document.querySelectorAll('a[href*="play.html?"]')){
    const url=new URL(link.href);
    url.searchParams.set('camera',cameraMode);
    link.href=url;
  }
});
gallery.addEventListener('close',repaint);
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
const wavePicker=el('map-wave'),fortList=el('map-forts');
let focusedExit=null, preview=null, previewStart=0;
function paintMap(time=performance.now()){
  if(!gallery.open || !scouted)return;
  const seconds=Math.max(0,(time-previewStart)*.001);
  const elapsed=preview?(seconds*4)%(preview.duration+1):0;
  const enemies=preview?preview.at(elapsed,focusedExit):[];
  mapRenderer.draw({...scouted,enemies,time:reduced.matches?0:seconds},{focusedExit});
}
function mapFrame(t){
  if(!gallery.open)return;
  if(t-lastFrame>(preview?33:65)) {
    paintMap(t);
    lastFrame=t;
  }
  if(preview || !reduced.matches)frame=requestAnimationFrame(mapFrame);
}
function updatePreviewURL() {
  const url=new URL(location.href),q=url.searchParams;
  if(!gallery.open){
    for(const key of ['view','wave','fort'])q.delete(key);
    q.set('era',era);
  }else{
    q.set('view',scouted.cityId);
    q.set('era',mapEra);
    q.set('difficulty',difficulty);
    if(preview)q.set('wave',wavePicker.value);else q.delete('wave');
    if(focusedExit!=null)q.set('fort',focusedExit+1);else q.delete('fort');
  }
  try {history.replaceState(null,'',url);}catch{}
}
function focusFort(id){
  focusedExit=id===focusedExit?null:id;
  Array.from(fortList.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===focusedExit)));
  paintMap();
  updatePreviewURL();
}
function selectPreview(){
  const wave=Number(wavePicker.value);
  const distribution=wave?scouted.stage.pushes[wave-1].exitCounts:scouted.stage.exitCounts;
  preview=wave?previewMarch(scouted,wave-1):null;
  previewStart=performance.now();
  fortList.replaceChildren();
  distribution.forEach((n,id)=>{
    const button=make('button'),badge=make('b');
    button.type='button';
    button.style.setProperty('--fort',EXIT_COLORS[id]);
    const label=exitLabel(id,lang)+' · '+n+L(' attackers',' 名来敌');
    button.title=label;
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-pressed',String(id===focusedExit));
    badge.textContent=id+1;
    button.append(badge,String(n)+L('',' 人'));
    button.addEventListener('click',()=>focusFort(id));
    fortList.append(button);
  });
  const n=distribution.reduce((a,b)=>a+b,0);
  const info=el('map-details');
  const force=make('span');
  force.textContent=' '+copy[lang][difficulty]+' · '+n+L(' troops',' 名敌人')+(wave?L(' · 4× preview',' · 4 倍速预演'):'');
  const starts=scouted.map.entrances.length,forts=distribution.length;
  el('watch-help').textContent=forts===1?L('All roads lead to this fort','各路来敌都攻向这一座城寨'):copy[lang].track;
  info.replaceChildren(L(starts+(starts===1?' entry':' entries')+' · '+forts+(forts===1?' fort · ':' forts · ')+scouted.map.slots.length+' sites',
    starts+' 个入口 · '+forts+' 座城寨 · '+scouted.map.slots.length+' 个地块'),force);
  updatePreviewURL();
  cancelAnimationFrame(frame);
  paintMap();
  if(preview||!reduced.matches)frame=requestAnimationFrame(mapFrame);
}
wavePicker.addEventListener('change',selectPreview);
mapCanvas.addEventListener('click',e=>focusFort(mapRenderer.exitAt(e.clientX,e.clientY)));
function drawMap(initialFocus=null){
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
  focusedExit=Number.isInteger(initialFocus) && initialFocus>=0 && initialFocus<g.map.exits.length?initialFocus:null;
  selectPreview();
  const go=el('map-go');
  if(g.stageUnlocked) {
    go.href=missionLink(city.id,mapEra);
    go.textContent=L('Defend '+city.name.en,'守卫'+city.name.zh);
  } else {
    go.removeAttribute('href');
    go.textContent=L('Preview only','尚未解锁');
  }
}
function openMap(id,age,wave=0,focus=null){
  mapCity.value=id;
  mapEra=age;
  wavePicker.value=String(wave);
  gallery.showModal();
  drawMap(focus);
}
gallery.addEventListener('close',()=>{
  cancelAnimationFrame(frame);
  updatePreviewURL();
  preview=null;
  scouted=null;
});
gallery.addEventListener('click',e=>{
  if(e.target!==gallery)return;
  const r=gallery.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gallery.close();
});
window.addEventListener('resize',()=>paintMap());
mapCity.addEventListener('change',()=>drawMap());
el('look-ahead').addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  openMap('hangzhou',ERA_COUNT-1,reduced.matches?0:1);
});
const updateGuide=createFieldGuide();
function applyLanguage() {
  updateGuide(lang);
  labelView();
  el('see-depth').href='?'+new URLSearchParams({lang,era:3,view:'hangzhou',camera:'low',wave:3,difficulty});
  const t=copy[lang];
  document.querySelectorAll('[data-version]').forEach(el=>el.textContent='v'+VERSION);
  document.documentElement.lang=L('en','zh-Hans');
  document.title=t.title;
  document.querySelector('meta[name="description"]').content=t.lead;
  document.querySelectorAll('[data-key]').forEach(node=>{node.textContent=t[node.dataset.key];});
  for(const shot of document.querySelectorAll('.shot-strip a')){
    const city=CITIES.find(c=>c.id===shot.dataset.city);
    const name=city.name[lang]+' · '+eraText(Number(shot.dataset.era),lang).name;
    shot.querySelector('span').textContent=name;
    shot.setAttribute('aria-label',name+L(' · Open full screenshot in a new tab',' · 在新标签页查看原图'));
  }
  el('home-nav').setAttribute('aria-label',t.navigation);
  el('era-picker').setAttribute('aria-label',L('Era','时代'));
  el('mode-picker').setAttribute('aria-label',L('Difficulty','难度'));
  fortPicker.setAttribute('aria-label',L('Fortress city','查看城市的历代城楼'));
  CITIES.forEach((city,i)=>fortPicker.options[i].text=city.name[lang]);
  CITIES.forEach((city,i)=>mapCity.options[i].text=city.name[lang]);
  el('map-city').setAttribute('aria-label',L('Preview city','预览城市'));
  el('map-close').setAttribute('aria-label',L('Close preview','关闭预览'));
  el('map-eras').setAttribute('aria-label',L('Compare eras','切换时代'));
  wavePicker.setAttribute('aria-label',L('Preview an unopposed wave','选择波次预演分兵'));
  fortList.setAttribute('aria-label',t.track);
  wavePicker.replaceChildren(new Option(L('Overview','全关总览'),'0'));
  for(let i=1;i<=5;i++)wavePicker.add(new Option(L('▶ Wave '+i,'▶ 第 '+i+' 波'),String(i)));
  el('look-ahead').href='?'+new URLSearchParams({lang,era:ERA_COUNT-1,view:'hangzhou',difficulty,wave:1});
  drawGallery();
  el('siege-note').textContent=L('Five waves per siege, with nine seconds to rebuild after each of the first four. Call the next wave early for funds. Hard sends '+counts.hard+' attackers per stage.',
    '每关五波。前四波清场后各有 9 秒整备，提前开波可赚军资。困难模式每关有 '+counts.hard+' 名敌人。');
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
// A link from the README opens the gallery. Normal visits keep it folded.
function revealPanel(){
  if(['#screenshots','#regiments'].includes(location.hash))el(location.hash.slice(1)).open=true;
}
revealPanel();
window.addEventListener('hashchange',revealPanel);
for(const link of document.querySelectorAll('a[href="#regiments"]')){
  link.addEventListener('click',()=>{el('regiments').open=true;});
}
if ('ResizeObserver' in window) new ResizeObserver(repaint).observe(el('city-grid'));
else window.addEventListener('resize',repaint);

if(CITIES.some(city=>city.id===params.get('view'))){
  const wave=!reduced.matches && /^[1-5]$/.test(params.get('wave'))?Number(params.get('wave')):0;
  openMap(params.get('view'),era,wave,Number(params.get('fort'))-1);
}
else if(params.has('model')){
  inspectModel(params.get('model'),Number(params.get('age')),Number(params.get('level')));
}
