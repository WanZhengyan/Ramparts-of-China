import { getView, saveView, nextView, viewLabel } from './camera.mjs';
import { createMusicPlayer, getTrackInfo } from './music.mjs';
import { EXIT_COLORS, exitLabel } from './exits.mjs';
import { paintFortPortrait } from './models.mjs';
import { CITIES, CITY_BY_ID, ERAS, TYPES, getRegiment, getRegimentCounts, addWard, earlyCallBonus, callNextWave, attachInfirmary, upgradeInfirmary, sellInfirmary, eraText, typeText, stageLockText, getMessage, statRows, getStats, getStage, createGame, startCampaign, build, upgrade, sell, tick, getOptions } from './engine.mjs';
import { nudgeRally, cycleRallyRoute, rallyPoint, rallyPreview, setRally } from './deployment.mjs';
import { createRenderer, paintUnitPortrait, paintTowerPortrait } from './renderer.mjs';
import { VERSION, ERA_COUNT, DIFFICULTIES, STAGE_ORDER, getNextStageInOrder, isProgressStorageKey, createRunId, loadProgress, saveProgress, recordVictory, isStageUnlocked, getStageProgress, getNextStage, getStageRewards, getBlueprintRequirement, getAvailableBlueprints, getUnlockedBlueprints } from './campaign.mjs';

const totalHealth=hp=>L(hp.toLocaleString('en-US')+' total HP','总生命 '+hp.toLocaleString('zh-CN'));
const $ = id => document.getElementById(id);
const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const unitIcon = type => `<span class="unit-icon"><canvas data-design="${type}" aria-hidden="true"></canvas></span>`;
function paintDesigns(root){
  for(const canvas of root.querySelectorAll('canvas[data-design]')){
    paintTowerPortrait(canvas,canvas.dataset.design,game.era,1,0,.5);
  }
}
const typeOrder = ['archer','artillery','barracks','fire','frost','drum','stable','ballista','volley','mint','infirmary','beacon','repeater','tempest','drone','laser','pulse','gravity'].filter(type=>Object.hasOwn(TYPES,type) && getBlueprintRequirement(type));
const buildKeys = ['1','2','3','4','5','6','7','8','9','0','','w','e','t','y','u','i','o'];
const buildGroups = [
  { id:'troops', types:['barracks','stable'] },
  { id:'towers', types:['archer','artillery','fire','frost','ballista','volley','repeater','tempest','drone','laser','pulse','gravity'] },
  { id:'support', types:['drum','mint','beacon'] }
];
const params = new URLSearchParams(location.search);
const localeKey = 'ramparts-lang';
function readLocal(key) { try { return localStorage.getItem(key); } catch { return null; } }
function writeLocal(key, value) { try { localStorage.setItem(key,value); } catch { /* file URLs and private tabs can disable storage */ } }
const requestedLang = params.get('lang');
let lang = ['en','zh'].includes(requestedLang) ? requestedLang : readLocal(localeKey) === 'zh' ? 'zh' : 'en';
if (['en','zh'].includes(requestedLang)) writeLocal(localeKey,lang);
const L = (en,zh) => lang === 'zh' ? zh : en;
const modeKey='ramparts-difficulty';
const requestedMode=params.get('difficulty');
let difficulty=[requestedMode,readLocal(modeKey)].find(mode=>DIFFICULTIES.includes(mode)) || 'normal';
if(DIFFICULTIES.includes(requestedMode)) writeLocal(modeKey,difficulty);
const modeName=mode=>({easy:L('Easy','简单'),normal:L('Normal','普通'),hard:L('Hard','困难')})[mode];
const starText=stars=>'★'.repeat(stars)+'☆'.repeat(3-stars);
const getEra = (i = game.era) => eraText(i,lang);
const cityName = () => game.map.name[lang];
const shortDescription = type => ({
  archer:L('Single target','单体速射'), artillery:L('Blast damage','范围轰击'),
  barracks:L('Infantry','步兵驻防'), fire:L('Burns over time','持续灼烧'),
  frost:L('Slows targets','减缓移动'), drum:L('Boosts fire rate','提升射速'),
  stable:L('Mounted patrol','骑兵截击'), ballista:L('Piercing bolts','直线贯穿'),
  volley:L('Multiple targets','多目标齐射'), mint:L('Local kill bounty','邻近击杀奖赏'),
  infirmary:L('Heals defenders','治疗守军'), beacon:L('Marks enemies','标记增伤'), repeater:L('Rapid bursts','连发齐射'), tempest:L('Chain lightning','连锁闪电'), drone:L('Patrol sorties','巡航打击'), laser:L('Focused beam','持续聚焦'), pulse:L('Area stun','群体震晕'), gravity:L('Slowing field','引力减速场')
})[type];
let progress=loadProgress();
const lastStage=STAGE_ORDER.at(-1);
const stageCount=STAGE_ORDER.length;
const initialStage=getNextStage(progress) || lastStage;
const requestedCity=params.get('city'), requestedEra=params.get('era');
const validCity=Object.hasOwn(CITY_BY_ID,requestedCity);
const validEra=requestedEra===null || (/^\d$/.test(requestedEra) && Number(requestedEra)<ERA_COUNT);
const hasRoute=requestedCity!==null || requestedEra!==null;
const requested={cityId:requestedCity ?? initialStage.cityId,era:requestedEra===null ? (requestedCity===initialStage.cityId ? initialStage.era : 0) : Number(requestedEra)};
let startStage=initialStage;
let routeNotice='';
if(hasRoute) {
  if((requestedCity===null || validCity) && validEra && isStageUnlocked(progress,requested.cityId,requested.era)) startStage=requested;
  else routeNotice=validCity && validEra ? 'locked' : 'invalid';
}
function newMission(cityId,era) {
  const seed=Math.floor(Math.random()*0x100000000);
  return createGame(cityId,era,{difficulty,progress,seed,allowedTypes:getAvailableBlueprints(progress,era)});
}
function stageName(cityId,era) {
  return `${CITY_BY_ID[cityId].name[lang]} · ${eraText(era,lang).name}`;
}
function stageNumber(cityId,era) { return STAGE_ORDER.findIndex(stage=>stage.cityId===cityId && stage.era===era)+1; }
function followingStage(cityId,era) {
  const next=getNextStageInOrder(cityId,era);
  if(next && isStageUnlocked(progress,next.cityId,next.era)) return next;
  return getNextStage(progress);
}
function unlockHint(type) {
  const requirement=getBlueprintRequirement(type);
  if(!requirement) return '';
  const earned=getUnlockedBlueprints(progress).includes(type);
  if(!earned && requirement.cityId) {
    const name=stageName(requirement.cityId,requirement.era);
    const minimum=game.era<requirement.minEra ? eraText(requirement.minEra,lang).name : '';
    return L(`Clear ${name}${minimum ? ` · deploy from ${minimum}` : ''}`,`通关${name}${minimum ? ` · ${minimum}起可建` : ''}`);
  }
  if(game.era<requirement.minEra) {const name=eraText(requirement.minEra,lang).name; return L(`Available from ${name}`,`${name}起可建`);}
  return '';
}
const speeds = [1, 2, 4];
const atlasURL = './assets/fortress-eras.webp';
const atlas = new Image();
atlas.src = atlasURL;
const canvas = $('battle');
const renderer = createRenderer(canvas);
const dialog = $('dialog');

let game=newMission(startStage.cityId,startStage.era);
let runId=createRunId(), victory=null;
let buildGroup='all';
let focusedExit=null;
let speed = 1;
let paused = false;
let soundOn = false;
let audioContext = null;
const musicKey='ramparts-music', volumeKey='ramparts-music-volume';
const storedVolume=readLocal(volumeKey);
let musicVolume=storedVolume!==null && /^\d{1,3}$/.test(storedVolume) ? Math.min(100,Number(storedVolume)) : 40;
let musicEnabled=readLocal(musicKey)==='on';
let musicScene='', musicPaused=null, musicUnlocking=false, musicUnlocked=false, musicFailed=false;
const score=createMusicPlayer({volume:musicVolume/100,muted:!musicEnabled});
let selectedSlot = null;
let hoverSlot = null;
let pendingType = null;
let statusOverride = '';
let snapshot = '';
let dialogMode='', cityTarget='', eraTarget=0, pickerEra=game.era, difficultyTarget=difficulty, galleryFocus=0;
let lastFrame = performance.now();
const tutorialKey='ramparts-tutorial-v1';
let tutorial=null;
let offerTutorial=!readLocal(tutorialKey);
let lastIncome=0;
let incomeUntil=0;
let lastClock=-1;
let rallyMode=null, rallyDrag=null, rallyCandidate=null, rallyFeedback='', suppressClick=false;

function setText(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}

function tone(frequency, duration = .10, delay = 0) {
  if (!soundOn || !audioContext || audioContext.state !== 'running') return;
  const time = audioContext.currentTime + delay;
  const source = audioContext.createOscillator(), volume = audioContext.createGain();
  source.type = 'sine';
  source.frequency.setValueAtTime(frequency, time);
  volume.gain.setValueAtTime(.0001, time);
  volume.gain.exponentialRampToValueAtTime(.055, time + .014);
  volume.gain.exponentialRampToValueAtTime(.0001, time + duration);
  source.connect(volume).connect(audioContext.destination);
  source.start(time);
  source.stop(time + duration + .01);
}

function signal(event) {
  if (event === 'start') { tone(294,.13); tone(392,.23,.13); }
  else if (event === 'era') { [392,494,587,784].forEach((f,i) => tone(f,.2,i*.1)); }
  else if (event === 'build') { tone(523,.085); tone(659,.12,.065); }
  else if (event === 'lost') { tone(262,.2); tone(196,.3,.16); }
  else if (event === 'pick') tone(392,.065);
}

function towerAt(id) {
  return game.towers.find(tower => tower.slotId === id);
}

function terminal() {
  return game.phase === 'won' || game.phase === 'lost';
}

function liveMessage() {
  if(statusOverride==='watch-fort' && focusedExit!==null) return L(`Tracking the roads to ${exitLabel(focusedExit,lang)}.`,`正在追踪通往${exitLabel(focusedExit,lang)}的道路。`);
  if(statusOverride==='rallied' && game.phase==='build') return L('Guards deployed at the new post.','守军已在新驻点就位。');
  if(statusOverride==='rallied') return L('Orders sent. The defenders will move to their new post.','已下达指令，守军正移往新驻点。');
  if(statusOverride==='rally-invalid') return rallyInstruction(rallyFeedback);
  if (statusOverride === 'locked') return L('Blueprint locked. Open the defense guide in the menu for its requirement.','此图纸尚未解锁。在菜单的工事图鉴中可查看条件。');
  if (statusOverride === 'poor') return L('Defeat enemies to earn more funds.','军资不足，先迎击来敌获取军资。');
  if (statusOverride === 'tower') return L('Defense selected. You can upgrade or sell it.','已选中工事，可加固或拆除。');
  if (statusOverride === 'site') return L('Site selected. Choose a defense to build.','已选中空地，请选择要建造的工事。');
  if (statusOverride === 'type' && pendingType) return L(`Place ${getEra().units[pendingType]} on a + site.`,`已选${getEra().units[pendingType]}，请点战场上的加号。`);
  if (statusOverride === 'audio') return L('Sound effects are unavailable in this browser.','当前浏览器无法启用音效。');
  return getMessage(game,lang);
}

function announce(key = '') {
  statusOverride = key;
  setText('sr-status',liveMessage());
}

function selectSlot(id) {
  if (terminal() || paused || (tutorial && id!==lessonSite())) return;
  clearRally();
  if(id!==selectedSlot) buildGroup='all';
  const tower = towerAt(id);
  if(id!==null && !tutorial) routeNotice='';
  if (id !== null && pendingType && !tower) {
    selectedSlot = id;
    if (build(game,id,pendingType)) { pendingType = null; announce(); signal('build'); }
    else announce('poor');
  } else {
    selectedSlot = id;
    pendingType = null;
    announce(id === null ? '' : tower ? 'tower' : 'site');
    if (id !== null) signal('pick');
  }
  updateUI();
}

function chooseType(type) {
  if (!type || type==='infirmary' || terminal() || paused || (tutorial && type!==lessonType())) return;
  clearRally();
  if (!game.allowedTypes.includes(type)) { announce('locked'); }
  else if (game.gold < TYPES[type].cost) announce('poor');
  else if (selectedSlot !== null && !towerAt(selectedSlot)) {
    if (build(game,selectedSlot,type)) { pendingType = null; announce(); signal('build'); }
  } else if (pendingType === type) {
    pendingType = null; announce();
  } else {
    selectedSlot = null; pendingType = type; announce('type'); signal('pick');
    if(tutorial)revealSite(lessonSite());
  }
  updateUI();
}

function beginDefense() {
  if (paused || dialog.open || (tutorial && tutorial.step!=='start')) return;
  if(game.phase==='wave') {showSheet('intel');return;}
  if(game.phase==='intermission') { const bonus=earlyCallBonus(game); if(callNextWave(game)){showIncome(bonus);announce();signal('start');updateUI();}return;}
  if (startCampaign(game)) { announce(); signal('start'); updateUI(); }
}

function togglePause() {
  if (terminal() || dialog.open || tutorial?.step==='complete') return;
  clearRally(); paused = !paused;
  updateUI();
}

function changeSpeed(direction = 1) {
  if (tutorial) return;
  speed = speeds[(speeds.indexOf(speed) + direction + speeds.length) % speeds.length];
  updateUI();
}

function updateAddress() {
  const url = new URL(location.href);
  url.searchParams.set('city',tutorial?.saved.game.cityId ?? game.cityId);
  url.searchParams.set('era',String(tutorial?.saved.game.era ?? game.era));
  url.searchParams.set('lang',lang);
  url.searchParams.set('difficulty',difficulty);
  try { history.replaceState(null,'',url); } catch { /* Standalone file URLs may restrict URL updates. */ }
}

function hasProgress() {
  return !terminal() && (game.phase !== 'build' || game.towers.length > 0 || game.gold !== game.stage.startGold);
}

function resetGame(cityId=game.cityId,era=game.era) {
  if(!isStageUnlocked(progress,cityId,era)) return;
  clearRally(); focusedExit=null;game=newMission(cityId,era);
  runId=createRunId(); victory=null; routeNotice=''; pickerEra=era;
  lastIncome=incomeUntil=0; lastClock=-1;
  selectedSlot = hoverSlot = pendingType = null;
  speed = 1; paused = false; snapshot = '';
  resetCamera(); rebuildSlots();
  updateAddress();
  announce(); updateUI();
  renderer.draw(game,{lang});
}

function storeSheet() {
  const existing=$('dialog-body').querySelector('[data-sheet]');
  if(existing) $('sheet-store').append(existing);
}
function showSheet(mode) {
  const intel=mode==='intel';
  openDialog(intel ? L('Enemy intelligence','敌情侦察') : L('Command menu','守城菜单'),'',mode);
  $('dialog-body').append(intel ? $('enemy-report') : $('operations'));
  if(intel) renderRegiments();
}
function openDialog(title,content,mode) {
  storeSheet();
  clearRally();
  dialogMode = mode;
  $('dialog-language').hidden=mode==='menu';
  setText('dialog-title',title);
  $('dialog-body').innerHTML = content;
  if (!dialog.open) dialog.showModal();
}

function showGallery(focus = game.era) {
  galleryFocus = focus;
  const cards = ERAS.map((unused,i) => {
    const era = getEra(i);
    const alt = L(`${game.map.name.en} · ${era.name} fortress`,`${game.map.name.zh} · ${era.name}城楼`);
    return `<article class="gallery-card ${i === focus ? 'focus-era' : ''}"><canvas class="gallery-art" role="img" aria-label="${alt}"></canvas><div class="gallery-copy"><h3>${era.name}</h3><p>${era.fort}</p></div></article>`;
  }).join('');
  const intro = L('Defend all six cities in one era to open the next fortress era.','每个时代都有六座城市。全部守住后，即可进入下一时代，见到新的城防。');
  openDialog(game.map.name[lang]+' · '+L('Fortress atlas','历代城防图鉴'), `<p class="dialog-intro">${intro}</p><div class="gallery">${cards}</div>${atlas.complete && !atlas.naturalWidth ? '' : `<button class="art-link text-btn" type="button" data-open-art>${L('View the six historical fortress concepts','查看六个历史时代的城防概念图')} ↗</button>`}`, 'gallery');
  dialog.querySelectorAll('.gallery-art').forEach((image,i)=>paintFortPortrait(image,game.cityId,i));
}

function showFullArt() {
  const alt = L('Fortress designs from Prehistory, Shang–Zhou, Qin–Han, Tang–Song, Ming–Qing and the Modern era, in reading order.','上排为远古、商周、秦汉，下排为唐宋、明清、现代的城防概念图。');
  openDialog(L('Historical fortress concepts','历史城防概念图'),`<img class="full-atlas" src="${atlasURL}" alt="${alt}"><button type="button" class="art-link text-btn" data-back-gallery>← ${L('Back to the atlas','返回图鉴')}</button>`,'full-art');
}

function showHelp() {
  const tips=[
    [L('Build along the road.','沿路布防。'),L('Tap a + site or choose one from Sites. The construction menu opens beside the plot. Select a defense to build it there.','点地图上的加号，或从「地块」选择空地。建造菜单会出现在地块旁，点选工事即可建造。')],
    [L('Hold the road.','守住道路。'),L('Garrisons field infantry to block enemies. Cavalry camps send riders with a longer interception reach. Drag a soldier, rider or selected camp’s flag onto a nearby road. You can also select its camp, choose Move troops, then tap the road.','步兵营派守军堵路，骑营派出拦截距离更远的骑兵。拖动步兵、骑兵或选中营地的旗帜到附近道路，即可调兵。也可以选择营地，点击「调兵」再点道路。')],
    [L('Combine effects.','组合火力。'),L('Watchtowers hit single targets and heavy towers hit groups. Fire keeps damaging a target after impact. Frost slows the enemy so nearby defenses can attack for longer. Drums increase the attack speed of nearby ranged towers.','哨塔单攻，重塔群攻。火攻台命中后造成持续伤害，寒雾台减速，让敌军在火力范围内停留更久。战鼓提高邻近远攻塔的攻击速度。')],
    [L('Reinforce a camp.','营地救护。'),L('Once its blueprint is unlocked, attach an infirmary from an infantry or cavalry camp’s menu. Upgrade or remove it independently.','解锁救护图纸后，可在步兵营或骑营的菜单中附设医舍，并单独升级或拆除。')],
    [L('Watch the forts.','盯紧城寨。'),L('A map has one, two or three forts. Read the numbered counters to see planned arrivals before a wave and attackers still on the road during battle. Select a number to follow its approach. Scout shows the full schedule. Any breach costs points from the city’s 15 defense.','每张地图有一至三座城寨，由北向南编号。编号旁的数字在开战前显示本波预计来敌，交战时显示在途敌军。点编号可追踪对应道路，在「侦察」可查看各波人数。全城共用 15 点城防，任一城寨失守都会扣除相应点数。')],
    [L('Interrupt siege attacks.','打断攻塔。'),L('From Ming–Qing onward, some enemies stop and aim at ranged towers and beacons. Tap a siege alert to inspect the tower. Kill or stun the attacker, or have guards block it before it fires. Scout identifies the siege troops for each era.','明清起，部分敌军会停步瞄准远攻塔或号台。点战场警报可查看受威胁的塔。在敌军出手前击败、震晕它，或派守军将其拦下，即可打断攻塔。「侦察」可查看各时代的攻塔兵种。')],
    [L('Repair and shield towers.','自修与护盾。'),L('After 5 seconds without a hit, a damaged tower recovers 5% of its maximum durability each second. Between waves it immediately repairs 15% per second. At zero it goes offline and restarts at 30%. Fit a tower shield once at its site to block the next hit. Further hits deal half damage until 12 hit-free seconds recharge it.','塔身连续 5 秒未受击后，每秒自修耐久上限的 5%。波次间立即自修，每秒恢复 15%。耐久归零会停用，恢复至 30% 后重新运作。在原地块加装一次塔身护盾，即可抵消下一击。护盾充能时所受伤害减半，连续 12 秒未受击后充满。')],
    [L('Read the routes.','查看行军路线。'),L('Open Scout to inspect entrances, branching roads and upcoming waves. Use the magnifier for a closer view. Drag empty ground to pan, or tap the overview to jump across the map.','点击「侦察」查看入口、岔路与各波来敌。用放大镜切换视图，拖动地图空白处平移，点击小地图可快速定位。')],
    [L('Change the viewing angle.','切换视角。'),L('Use the view button beside the magnifier to cycle through Perspective, Low angle and Overhead. The game remembers your choice.','点放大镜旁的视角按钮，可在透视、低角度和俯视之间切换。游戏会记住你的选择。')],
    [L('Read a defense.','查看属性。'),L('Open the Defense guide to compare your blueprints. Select a built defense to see its range on the map and the exact changes from its next upgrade.','打开工事图鉴可比较已知工事。选择已建工事即可查看地图上的作用范围和下一级的具体变化。')],
    [L('Start the defense.','迎击敌军。'),L('Attackers enter one at a time, with uneven gaps and small differences in pace. Once the last one falls or gets through, use the countdown to build or call the next wave early for funds.','敌军逐个入场，间隔有长有短，行军速度也略有差异。每波清场后进入备战倒计时，可继续布防，也可提前开战获得军资。')],
    [L('Listen to the local score.','聆听城市配乐。'),L('Turn on Background music in the game menu and adjust its volume there. Each city has its own theme, with a different arrangement for each era. Pausing the battle or switching away from the tab pauses the music. Sound effects have their own switch.','在守城菜单开启「背景音乐」，可单独调节音量。每座城市都有自己的主题，各时代采用不同编曲。暂停战斗或切换到其他标签页时，配乐会暂停。音效可单独开关。')],
    [L('Advance through the eras.','跨时代守关。'),L('Defend Jinzhou, Xi’an, Chengdu, Hangzhou, Nanjing and Beijing in each era. Clearing all six opens the next era. Easy, Normal and Hard share unlocks and track stars separately.','每个时代依次守卫锦州、西安、成都、杭州、南京、北京。守住六城即可进入下一时代。三种难度共享解锁进度，分别记录星级。')]
  ];
  const keys=L('Space pauses. V changes the view. N starts or calls the next wave. Use the site selector or a defense’s guide shortcut to build. + / − changes speed. Esc closes site orders.','空格暂停，V 切换视角，N 开战或呼叫下一波。用地块选择器或图鉴显示的快捷键建造，+ / − 调速，Esc 关闭地块指令。');
  openDialog(L('How to play','守城玩法'), `<ol class="help-list">${tips.map(([heading,body])=>`<li><strong>${heading}</strong> ${body}</li>`).join('')}</ol><p class="hotkeys">${keys}</p><button type="button" class="main-btn lesson-replay" id="tutorial-replay">${L('Replay the interactive tutorial','重玩互动教学')}</button><a class="art-link text-btn" href="./index.html?lang=${lang}&difficulty=${difficulty}#updates" target="_blank" rel="noopener">${L('Read the patch notes','查看更新日志')} ↗</a>`,'help');
}

const thumbnails = new Map();

function stageRequirement(cityId,era) {
  return stageLockText(progress,cityId,era,lang);
}

function showCities(era=pickerEra) {
  pickerEra=Number.isInteger(era) ? era : game.era;
  const tabs=ERAS.map((_,i)=>{
    const complete=CITIES.filter(city=>getStageProgress(progress,city.id,i).cleared).length;
    return `<button type="button" class="era-tab" data-campaign-era="${i}" aria-pressed="${i===pickerEra}"><strong>${getEra(i).name}</strong><span>${complete}/6</span></button>`;
  }).join('');
  const cards=CITIES.map(city=>{
    const stage=getStageProgress(progress,city.id,pickerEra,difficulty), current=city.id===game.cityId && pickerEra===game.era;
    const key=city.id+'-'+pickerEra;
    const scout=getStage(city.id,pickerEra,{difficulty});
    const tag=!stage.unlocked ? stageRequirement(city.id,pickerEra) : stage.difficultyCleared ? L(`Best city defense ${stage.bestLives}/15`,`最佳城防 ${stage.bestLives}/15`) : stage.cleared ? L(`Cleared · no ${modeName(difficulty)} score`,`已通关 · ${modeName(difficulty)}暂无战绩`) : current ? L('Current stage','当前关卡') : L('Ready to defend','可挑战');
    const stars=stage.difficultyCleared ? `<b class="stage-stars" aria-label="${stage.stars}/3">${starText(stage.stars)}</b>` : '';
    const art=thumbnails.has(key)?`<img src="${thumbnails.get(key)}" alt="">`:`<canvas data-preview="${city.id}" aria-hidden="true"></canvas>`;
    return `<button type="button" class="mission-card ${current?'current':''} ${stage.unlocked?'':'locked-city'}" data-stage-city="${city.id}" data-stage-era="${pickerEra}" ${stage.unlocked?'':'disabled'}><span class="mission-art">${art}</span><span class="mission-copy"><strong>${city.name[lang]}</strong>${stars}<small>${L(`${scout.arrivals.length} attackers`,`${scout.arrivals.length} 名来敌`)} · ${timeLabel(scout.duration)}</small><small>${totalHealth(scout.totalHp)}</small><span>${stage.unlocked?'':icon('lock')}${tag}</span></span></button>`;
  }).join('');
  openDialog(L('Campaign','守城战役'),`<p class="dialog-intro">${L('Hold all six cities to enter the next era. A victory on any difficulty opens the next stage.','每个时代依次守卫六城。任一难度获胜即可开启下一关，六城全守住后进入下一时代。')}</p><div class="era-tabs">${tabs}</div><div class="stage-picker-title"><h3>${getEra(pickerEra).name}</h3><span>${L('Stars','星级')} · ${modeName(difficulty)}</span></div><div class="mission-grid">${cards}</div>`,'cities');
  for(const preview of dialog.querySelectorAll('[data-preview]')) {
    const painter=createRenderer(preview), city=preview.dataset.preview;
    painter.draw(createGame(city,pickerEra),{showRange:false,lang});
    thumbnails.set(city+'-'+pickerEra,preview.toDataURL('image/webp',.72)); painter.destroy();
  }
}

function applyDifficulty(mode) {
  difficulty=mode;
  writeLocal(modeKey,mode);
  resetGame();
}

function requestStage(cityId,era) {
  if(tutorial || !isStageUnlocked(progress,cityId,era)) return;
  cityTarget=cityId; eraTarget=era;
  if(cityId===game.cityId && era===game.era && !terminal()) { if(dialog.open) dialog.close(); return; }
  if(hasProgress()){confirmAction('city');return;}
  if(dialog.open) dialog.close();
  resetGame(cityId,era);
}

function confirmAction(mode) {
  let title,detail,keep,action;
  if (mode === 'sell-ward') {
    title=L('Remove the infirmary?','拆除附设医舍？');detail=L(`Recover ${getOptions(game,selectedSlot).infirmarySellValue} funds. The camp keeps its soldiers.`,`收回 ${getOptions(game,selectedSlot).infirmarySellValue} 军资，营内守军保留。`);keep=L('Keep infirmary','保留医舍');action=L('Remove','拆除');
  } else if (mode === 'sell') {
    const tower = towerAt(selectedSlot);
    if (!tower) return;
    const name = getEra().units[tower.type], funds = getOptions(game,selectedSlot).sellValue;
    title=L('Sell this defense?','拆除这座工事？'); detail=L(`Sell ${name} for ${funds} funds and reopen this site.`,`拆除${name}可收回 ${funds} 军资，地块可重新建造。`);
    keep=L('Keep defense','保留工事'); action=L('Sell','拆除');
  } else {
    title=mode==='difficulty' ? L(`Restart on ${modeName(difficultyTarget)}?`,`以${modeName(difficultyTarget)}难度重新开始？`) : mode === 'home' ? L('Return to the home page?','返回首页？') : mode === 'city' ? L(`Move to ${stageName(cityTarget,eraTarget)}?`,`转战${stageName(cityTarget,eraTarget)}？`) : L('Restart this stage?','重开本关？');
    detail=L('Your current defenses, funds, and stage progress will reset. Cleared stages and blueprints stay unlocked.','当前工事、军资和本场进度将重置。已通关记录和工事图纸仍会保留。');
    keep=L('Keep playing','继续本场'); action=mode==='difficulty' ? L('Change difficulty','更改难度') : mode === 'home' ? L('Return home','返回首页') : mode === 'city' ? L('Enter stage','进入关卡') : L('Restart','重新开始');
  }
  openDialog(title,`<p class="confirm-detail">${detail}</p><div class="dialog-actions"><button class="small-control" data-cancel>${keep}</button><button class="main-btn" data-confirm>${action}</button></div>`,mode);
  dialog.querySelector('[data-cancel]').focus();
}

function statsList(rows,nextRows = null) {
  const next = new Map((nextRows || []).map(row => [row.key,row.value]));
  return `<dl class="defense-stats">${rows.map(row => {
    const newValue = next.get(row.key);
    const improved = newValue !== undefined && newValue !== row.value;
    return `<div><dt>${row.label}</dt><dd>${row.value}${improved ? ` <span class="stat-up"><span aria-hidden="true">→</span> ${newValue}</span>` : ''}</dd></div>`;
  }).join('')}</dl>`;
}

function cardAttribute(rows,type) {
  const value=key=>rows.find(row=>row.key===key)?.value;
  if(type==='barracks'||type==='stable') return L(`${value('troops')} × ${value('troopHp')} HP`,`${value('troops')} 人 × ${value('troopHp')} 生命`);
  if(type==='archer') return L(`${value('damage')} hit · ${value('interval')}`,`伤害 ${value('damage')} · ${value('interval')}`);
  if(type==='artillery') return L(`${value('damage')} hit · radius ${value('splash')}`,`伤害 ${value('damage')} · 溅射 ${value('splash')}`);
  if(type==='fire') return L(`${value('burnDps')}/s for ${value('burnDuration')}`,`每秒 ${value('burnDps')} · ${value('burnDuration')}`);
  if(type==='frost') return L(`${value('slowPercent')} for ${value('slowDuration')}`,`减速 ${value('slowPercent')} · ${value('slowDuration')}`);
  if(type==='drum') return L(`${value('drumPercent')} · radius ${value('range')}`,`${value('drumPercent')} · 半径 ${value('range')}`);
  const row=rows.find(row=>!['range','interval'].includes(row.key)) || rows[0];
  return row ? `${row.label} · ${row.value}` : '';
}

function showDefenseGuide() {
  const cards = typeOrder.map((type,i) => {
    const role=typeText(type,lang), stats=statRows(game,type,1,null,lang), hint=unlockHint(type);
    return `<details class="guide-entry" data-guide-type="${type}"><summary>${unitIcon(type)}<span><strong>${getEra().units[type]}</strong><small>${shortDescription(type)}</small></span>${buildKeys[i] ? `<kbd>${buildKeys[i].toUpperCase()}</kbd>` : ''}</summary><p>${role.desc}</p>${hint ? `<p class="lock-detail">${icon('lock')} ${hint}</p>` : ''}${statsList(stats)}</details>`;
  }).join('');
  const intro=L('Base level 1 values for the current era. Select a defense to see all attributes.','下表为当前时代一级工事的基础数值。展开工事可查看所有属性。');
  openDialog(L('Defense guide','工事图鉴'),`<p class="dialog-intro">${intro}</p><div class="guide-entries">${cards}</div>`,'defenses');
  paintDesigns(dialog);
}

function groupLabel(group) {
  return ({troops:L('Troop camps','驻军营地'),towers:L('Towers','防御塔'),support:L('Support','辅助工事')})[group];
}

function towerConditionMarkup(tower,cost) {
  if(!tower.maxHp) return '';
  const fit=cost===null ? '' : `<button type="button" id="add-ward">${icon('shield')} ${L('Fit shield','加装护盾')} · ${cost}</button>`;
  return `<section class="tower-condition" id="tower-condition" aria-labelledby="durability-label">
    <div class="condition-heading"><strong id="durability-label">${L('Tower durability','塔身耐久')}</strong><span id="tower-hp"></span></div>
    <progress id="tower-health" max="${tower.maxHp}" aria-labelledby="durability-label"></progress>
    <p id="repair-state"></p><p id="siege-aim" hidden></p>
    <div class="shield-line">${tower.ward ? `<strong>${icon('shield')} ${L('Tower shield','塔身护盾')}</strong><span id="shield-charge"></span>` : `${fit}<small>${L('Blocks one hit. Damage stays halved until 12s pass without a hit.','抵消一击，充能期间受伤减半。连续 12 秒未受击即充满。')}</small>`}</div></section>`;
}

function renderTowerCondition(tower,aimed) {
  const condition=$('tower-condition');
  if(!tower?.maxHp || !condition || $('command-panel').hidden) return;
  const hp=tower.hp>0 ? Math.max(1,Math.floor(tower.hp+1e-8)) : 0;
  const waiting=game.phase==='intermission' ? 0 : Math.max(0,Math.ceil(5-(game.time-tower.lastHitAt)));
  const state=tower.offline ? 'offline' : tower.hp<tower.maxHp ? 'damaged' : 'ready';
  condition.dataset.state=state;
  $('tower-health').value=tower.hp;
  setText('tower-hp',`${hp} / ${tower.maxHp}`);
  const restart=tower.offline ? L(`Offline until ${Math.ceil(tower.maxHp*.3)} HP · `,`停用至耐久恢复为 ${Math.ceil(tower.maxHp*.3)} · `) : '';
  const rate=game.phase==='intermission' ? 15 : 5;
  const repair=waiting>0 ? L(`Repair starts in ${waiting}s`,`${waiting} 秒后自修`) : L(`Repairing ${rate}% per second`,`自修中 · 每秒 ${rate}%`);
  setText('repair-state',tower.hp<tower.maxHp ? restart+repair : L('Operational','运作正常'));
  $('siege-aim').hidden=!aimed;
  if(aimed) setText('siege-aim',L('Under aim. Stun the attacker or block it with guards.','敌军正在瞄准。震晕敌军或派守军拦截可打断。'));
  if(tower.ward) {
    const seconds=Math.ceil(tower.wardCooldown);
    setText('shield-charge',seconds ? L(`Half damage · ready in ${seconds}s`,`受伤减半 · ${seconds} 秒后充满`) : L('Charged · blocks next hit','已充能 · 抵消下一击'));
  }
}

function renderSiegeStatus() {
  const warning=$('tower-warning');
  if(game.era<4 || tutorial || paused || terminal()) { warning.hidden=true; return; }
  const underAim=new Set();
  for(const enemy of game.enemies) {
    if(enemy.hp>0 && enemy.aimTime>0) underAim.add(enemy.aimSlot);
  }
  const alert=$('siege-status'), targets=[...underAim].map(id=>id+1).sort((a,b)=>a-b);
  const alertKey=lang+'|'+targets.join(',');
  if(alert.dataset.key!==alertKey){
    alert.dataset.key=alertKey;
    alert.textContent=targets.length ? L(`Siege troops aiming at site ${targets.join(', ')}. Block or stun the attacker.`,`攻塔兵正在瞄准 ${targets.join('、')} 号地。可拦截或震晕敌军。`) : '';
  }
  const inspected=towerAt(selectedSlot);
  renderTowerCondition(inspected,underAim.has(selectedSlot));
  if(rallyMode!==null || rallyDrag?.moved || game.phase!=='wave') { warning.hidden=true; return; }
  const towers=game.towers.filter(t=>t.maxHp && (t.slotId!==selectedSlot || $('command-panel').hidden));
  const target=towers.find(t=>underAim.has(t.slotId)) || towers.find(t=>t.offline) || towers.find(t=>game.time-t.lastHitAt<2);
  warning.hidden=!target;
  if(!target) return;
  const id=target.slotId+1;
  const label=underAim.has(target.slotId) ? L(`Site ${id} targeted`,`${id} 号地正被瞄准`) : target.offline ? L(`Site ${id} offline`,`${id} 号地工事停用`) : L(`Site ${id} hit`,`${id} 号地工事受击`);
  warning.dataset.slot=target.slotId;
  setText('warning-text',label);
  setLabel('tower-warning',label+' · '+L('Inspect tower','查看塔身'),true);
}

function renderBuild(tower,options,era) {
  const panel=$('command-panel');
  panel.hidden=selectedSlot===null || paused || terminal() || Boolean(tutorial) || rallyMode!==null || Boolean(rallyDrag?.moved);
  $('slot').value=selectedSlot===null ? '' : String(selectedSlot);
  for(const option of $('slot').options) {
    const slot=game.map.slots[Number(option.value)], at=option.value==='' ? null : towerAt(slot.id);
    const label=option.value==='' ? L('Select a site','选择地块') : L(`${slot.id+1} · ${at ? era.units[at.type] : 'Empty'}`,`${slot.id+1} 号 · ${at ? era.units[at.type] : '空地'}`);
    if(option.textContent!==label) option.textContent=label;
  }
  if(panel.hidden) return;
  setText('panel-desc',L(`Site ${selectedSlot+1} · ${tower ? typeText(tower.type,lang).name : 'Construction'}`,`${selectedSlot+1} 号地 · ${tower ? typeText(tower.type,lang).name : '营造'}`));
  setText('panel-title',tower ? era.units[tower.type] : L('Build a defense','选择工事'));
  $('tower-options').hidden=!tower;
  $('build-options').hidden=Boolean(tower);
  if(!tower) {
    const available=typeOrder.filter(type=>type!=='infirmary' && game.allowedTypes.includes(type));
    const groups=buildGroups.filter(group=>group.types.some(type=>available.includes(type)));
    const tabs=$('build-tabs'); tabs.hidden=available.length<=6;
    const tabsKey=lang+'|'+groups.map(g=>g.id).join('|');
    if(tabs.dataset.key!==tabsKey) {
      tabs.dataset.key=tabsKey;
      tabs.innerHTML=['all',...groups.map(g=>g.id)].map(id=>`<button type="button" data-group="${id}">${id==='all' ? L('All','全部') : groupLabel(id)}</button>`).join('');
    }
    if(tabs.hidden || !groups.some(g=>g.id===buildGroup)) buildGroup='all';
    for(const btn of tabs.children) btn.setAttribute('aria-pressed',String(btn.dataset.group===buildGroup));
    const group=groups.find(g=>g.id===buildGroup);
    const offers=available.filter(type=>!group || group.types.includes(type));
    const list=$('build-list'),key=[lang,game.era,selectedSlot,...offers].join('|');
    if(list.dataset.key!==key) {
      list.dataset.key=key;
      list.innerHTML=offers.map(type=>{
        const name=era.units[type], cost=TYPES[type].cost;
        const key=buildKeys[typeOrder.indexOf(type)];
        return `<button type="button" class="build-card" data-build="${type}" ${key?`aria-keyshortcuts="${key.toUpperCase()}"`:''} title="${shortDescription(type)} · ${typeText(type,lang).desc}" aria-label="${L(`Build ${name}, ${cost} funds`,`建造${name}，${cost} 军资`)}">${unitIcon(type)}<span class="build-copy"><strong>${name}</strong><span class="unit-role">${shortDescription(type)}</span><small>${icon('coin')}${cost}</small></span></button>`;
      }).join('');
      paintDesigns(list);
      list.parentElement.scrollTop=0;
    }
    for(const card of list.children) card.disabled=game.gold<TYPES[card.dataset.build].cost;
  } else {
    const node=$('tower-options'), type=tower.type, level=tower.level;
    const rows=statRows(game,type,level,selectedSlot,lang);
    const next=options.upgradeCost===null ? null : statRows(game,type,level+1,selectedSlot,lang);
    const camp=['barracks','stable'].includes(type), med=tower.infirmaryLevel || 0;
    const sig=[lang,game.era,selectedSlot,type,level,med,tower.maxHp,tower.ward,options.wardCost,options.sellValue,options.attachCost,...rows.map(r=>r.value),...(next||[]).map(r=>r.value)].join('|');
    if(node.dataset.signature!==sig) {
      const wasExpanded=node.dataset.site===String(selectedSlot) && node.querySelector('details')?.open;
      node.dataset.signature=sig; node.dataset.site=String(selectedSlot);
      const price=options.upgradeCost;
      const up=price===null ? L('Maximum level','已满级') : L(`Upgrade · ${price}`,`升级 · ${price}`);
      let ward='';
      if(camp && game.allowedTypes.includes('infirmary')) {
        const cost=med ? options.infirmaryUpgradeCost : options.attachCost;
        const title=L(`${typeText('infirmary',lang).name}${med ? ' · Lv '+med : ''}`,`${typeText('infirmary',lang).name}${med ? ' · '+med+' 级' : ''}`);
        ward=`<div class="ward-row"><small>${title}</small>${cost!==null ? `<button data-ward="${med?'upgrade':'attach'}">${med ? L('Upgrade','升级') : L('Attach','附设')} · ${cost}</button>` : ''}${med ? `<button class="sell-ward" data-ward="sell">${L('Remove','拆除')} +${options.infirmarySellValue}</button>` : ''}</div>`;
      }
      node.innerHTML=`<p class="tower-brief">${L(`Level ${level}`,`${level} 级`)} · ${shortDescription(type)}</p><div class="tower-actions">${camp ? `<button id="rally-order">${icon('flag')} ${L('Move troops','调兵')}</button>` : ''}<button id="upgrade">${up}</button><button id="sell">${L('Sell','拆除')} +${options.sellValue}</button></div>${ward}${towerConditionMarkup(tower,options.wardCost)}<details class="tower-stats" ${wasExpanded?'open':''}><summary>${L('Combat stats & upgrades','战斗属性与升级')}</summary><p>${typeText(type,lang).desc}</p>${statsList(rows,next)}${med ? `<strong>${typeText('infirmary',lang).name}</strong>${statsList(statRows(game,'infirmary',med,selectedSlot,lang))}` : ''}</details>`;
    }
    $('upgrade').disabled=options.upgradeCost===null || game.gold<options.upgradeCost;
    const shield=$('add-ward');
    if(shield) shield.disabled=game.gold<options.wardCost;
    const buyWard=node.querySelector('[data-ward=attach],[data-ward=upgrade]');
    if(buyWard) buyWard.disabled=game.gold<(med ? options.infirmaryUpgradeCost : options.attachCost);
  }
  anchorPopup();
}

function setLabel(id,text,title=false) {
  $(id).setAttribute('aria-label',text);
  if (title) $(id).title=text;
}

function refreshMusic() {
  const info=getTrackInfo(game.cityId,game.era);
  setText('music-heading',L('Background music','背景音乐'));
  setText('music-track',info.title[lang]);
  setText('music-scene',stageName(game.cityId,game.era));
  setText('music-credit',info.credit[lang]);
  setText('music-visible-state',musicEnabled ? L('On','开') : L('Off','关'));
  setText('music-volume-label',L('Music volume','音乐音量'));
  setText('music-level',musicVolume+'%');
  $('music-volume').value=String(musicVolume);
  $('music-volume').setAttribute('aria-valuetext',musicVolume+'%');
  $('music-toggle').setAttribute('aria-checked',String(musicEnabled));
  const action=musicEnabled ? L('Turn background music off','关闭背景音乐') : L('Turn background music on','开启背景音乐');
  $('music-toggle').title=action;
  setLabel('music-quick',action,true);
  $('music-quick').setAttribute('aria-pressed',String(musicEnabled));
  $('music-error').hidden=!musicFailed;
  if(musicFailed) setText('music-error',L('Audio could not start. Turn music on to try again.','暂时无法播放，再次开启背景音乐即可重试。'));
  setText('release-tag','v'+VERSION);
}

function syncMusic() {
  const scene=game.cityId+'-'+game.era;
  if(scene!==musicScene) {
    musicScene=scene;
    score.setScene(game.cityId,game.era);
    refreshMusic();
  }
  if(musicPaused!==paused) {
    musicPaused=paused;
    score.setPaused(paused);
  }
}

function unlockScore() {
  if(!musicEnabled || musicUnlocking) return;
  musicUnlocking=true;
  // Web Audio must receive the request inside the same user gesture.
  score.unlock().catch(()=>false).then(activated=>{
    musicUnlocked=activated;
    if(musicEnabled && !activated) {
      musicFailed=true;musicEnabled=false;
      score.setMuted(true);
      writeLocal(musicKey,'off');
    }
    refreshMusic();
  }).finally(()=>{musicUnlocking=false;});
}

function toggleMusic() {
  musicEnabled=!musicEnabled;
  writeLocal(musicKey,musicEnabled?'on':'off');
  musicFailed=false;
  score.setMuted(!musicEnabled);
  if(musicEnabled) unlockScore();
  refreshMusic();
}

function restoreMusicOnGesture(event) {
  if(!event.isTrusted || musicUnlocked || !musicEnabled || document.hidden) return;
  if(event.target instanceof Element && event.target.closest('#music-toggle,#music-quick')) return;
  unlockScore();
}

function soundLabel() {
  setText('sound-text',soundOn ? L('Effects on','音效开') : L('Effects off','音效关'));
  setLabel('sound',soundOn ? L('Turn sound effects off','关闭音效') : L('Turn sound effects on','开启音效'),true);
}

function refreshLanguage() {
  document.documentElement.lang=L('en','zh-Hans');
  document.title=L('Ramparts of China','九州城防');
  const labels = [
    ['brand-title','Ramparts of China','九州城防'],['guide-label','Defense guide','工事图鉴'],['nav-atlas','Fortress atlas','城防图鉴'],['nav-help','How to play','玩法'],
    ['cities-label','Campaign','战役'],['health-label','Defense','城防'],['gold-label','Funds','军资'],['kills-label','Defeated','击退'],
    ['eras-title','Cities in this era','本时代城池'],['difficulty-label','Difficulty','难度'],['rally-cancel','Cancel','取消'],['site-label','Sites','地块'],['scout-button','Scout','侦察'],['restart-text','Restart stage','重开本关'],['overview-label','Move view','移动视野'],['overlay-replay','Replay stage','重打本关'],['route-campaign','View campaign','查看战役']
  ];
  for (const [id,en,zh] of labels) setText(id,L(en,zh));
  for (const [id,en,zh] of [
    ['game-nav','Game navigation','游戏导航'],['battle-heading','Campaign status','战役状态'],['battlefield','Battlefield','战场'],
    ['battle','Battlefield. Select a plus sign or use the build site menu.','战场。选择带加号的建造点，也可以使用建造点菜单。'],['build-options','Available defenses','工事选择'],
    ['era-track','Six cities in this era','本时代的六座城池'],['home-link','Ramparts of China home','九州城防首页'],
    ['help-open','How to play','玩法'],['codex-open','Fortress atlas','城防图鉴'],['restart','Restart stage','重开本关'],['dialog-close','Close','关闭']
  ]) setLabel(id,L(en,zh),['help-open','codex-open','restart','dialog-close'].includes(id));
  $('speed').title=L('Change game speed','切换游戏速度');
  $('home-link').href=`./index.html?lang=${lang}&difficulty=${difficulty}`;
  for(const option of $('difficulty').options) option.textContent=modeName(option.value);
  for (const id of ['language','dialog-language']) {
    setText(id,L('中文','English'));
    $(id).lang=L('zh-Hans','en');
    setLabel(id,L('切换到中文','Switch to English'),true);
  }
  setLabel('menu-open',L('Game menu','守城菜单'),true); setLabel('site-close',L('Close site orders','关闭地块菜单'),true); setLabel('slot',L('Select a site','选择地块')); setLabel('overview',L('Overview. Click to center the camera','小地图，点击移动视野'));
  soundLabel();refreshMusic();
  const nodes=$('era-track').children;
  for (let i=0;i<nodes.length;i++) {
    const name=CITIES[i].name[lang], btn=nodes[i].firstElementChild;
    btn.textContent=name;

  }
  const previousMode=dialog.open && dialogMode;
  if(previousMode==='intel' || previousMode==='menu') showSheet(previousMode);
  else if (previousMode === 'gallery') showGallery(galleryFocus);
  else if (previousMode === 'full-art') showFullArt();
  else if (previousMode === 'help') showHelp();
  else if (previousMode === 'defenses') {
    const opened=[...dialog.querySelectorAll('details[open]')].map(entry=>entry.dataset.guideType);
    showDefenseGuide();
    for (const type of opened) dialog.querySelector(`[data-guide-type="${type}"]`).open=true;
  }
  else if (previousMode === 'cities') showCities();
  else if (previousMode) confirmAction(previousMode);
  snapshot=''; lastClock=-1;updateViewLabel();sizeCamera();
  updateUI();
  setText('sr-status',liveMessage());
}

function timeLabel(seconds) {
  const whole=Math.max(0,Math.round(seconds));
  return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0');
}

function renderClock() {
  const index=game.pushIndex, stage=game.stage, inter=game.phase==='intermission';
  const current=stage.pushes[index], next=stage.pushes[index+1];
  const seconds=Math.ceil(game.intermissionRemaining || 0);
  const key=[lang,game.cityId,game.era,game.phase,index,game.spawned,seconds,paused,tutorial?.step].join('|');
  if(key===lastClock) return;
  lastClock=key;
  const number=inter && next ? index+2 : index+1;
  setText('wave-counter',L(`Wave ${number} / ${stage.pushes.length}`,`第 ${number} / ${stage.pushes.length} 波`));
  setText('wave-name',inter ? L(`Arrives in ${seconds}s`,`${seconds} 秒后抵达`) : current.name[lang]);
  const fraction=game.phase==='build' ? 0 : inter || terminal() ? 1 : Math.min(1,(game.spawned-current.first)/current.count);
  $('era-clock').value=fraction;
  setLabel('era-clock',L('Current wave deployment','本波入场进度'));
  const label=game.phase==='build' ? L('Start defense','开始守城') : inter ? L(`Call early +${earlyCallBonus(game)}`,`提前开战 +${earlyCallBonus(game)}`) : L('Wave intel','波次情报');
  $('start').lastElementChild.textContent=label;
  $('start').querySelector('use').setAttribute('href',inter || game.phase==='build'?'#i-play':'#i-spyglass');
  $('start').disabled=paused || terminal() || Boolean(tutorial && tutorial.step!=='start');
  $('start').classList.toggle('early-call',inter);
  setLabel('intel-open',L(`${$('wave-counter').textContent}: ${$('wave-name').textContent}. View wave intel.`,`${$('wave-counter').textContent}，${$('wave-name').textContent}。查看敌情。`));
}

function showIncome(amount) {
  lastIncome=amount; incomeUntil=performance.now()+1800;
  setText('income-pop','+'+amount);
  $('income-pop').hidden=false;
}

function lessonType() {
  if(!tutorial) return null;
  if(['pick-first','place-first'].includes(tutorial.step)) return 'archer';
  if(['pick-second','place-second'].includes(tutorial.step)) return 'barracks';
  return null;
}
function lessonSite() {
  const type=lessonType();
  return type==='archer' ? 0 : type==='barracks' ? 1 : null;
}

function startTutorial() {
  clearRally();
  const saved=tutorial?.saved || {game,focusedExit,speed,paused,selectedSlot,hoverSlot,pendingType,statusOverride,lastIncome,camera:{mode:vision.mode,center:cameraGround()}};
  tutorial={saved,step:'pick-first',payout:0};
  focusedExit=null;game=createGame('jinzhou',0,{difficulty:'normal',allowedTypes:['archer','barracks']});
  // One real bounty makes the second structure affordable in this practice scenario.
  game.gold=TYPES.archer.cost+TYPES.barracks.cost-1;
  selectedSlot=hoverSlot=pendingType=null;
  speed=1; paused=false; statusOverride=''; snapshot=''; lastIncome=incomeUntil=0; lastClock=-1;
  offerTutorial=false;
  rebuildSlots(); updateUI(); renderer.draw(game,{lang});
  resetCamera();
}

function finishTutorial(completed=false) {
  if(tutorial) {
    const saved=tutorial.saved;
    game=saved.game;focusedExit=saved.focusedExit; speed=saved.speed; paused=saved.paused;
    selectedSlot=saved.selectedSlot; pendingType=saved.pendingType; hoverSlot=saved.hoverSlot;
    statusOverride=saved.statusOverride; lastIncome=saved.lastIncome; incomeUntil=0;
    tutorial=null;vision.mode=saved.camera.mode;centerOn(saved.camera.center);sizeCamera();
    rebuildSlots();
  }
  offerTutorial=false;
  writeLocal(tutorialKey, completed || readLocal(tutorialKey)==='complete' ? 'complete' : 'skipped');
  const url=new URL(location.href);
  url.searchParams.delete('tutorial');
  try { history.replaceState(null,'',url); } catch {}
  snapshot=''; lastClock=-1; updateAddress(); updateUI(); renderer.draw(game,{lang,selectedSlot,hoverSlot});
}

function syncTutorial() {
  if(!tutorial) return;
  if(tutorial.step==='complete') return;
  if(terminal()) { tutorial.step='retry'; return; }
  if(game.phase==='build') {
    tutorial.step=towerAt(0)?.type==='archer' ? 'start' : pendingType==='archer' ? 'place-first' : 'pick-first';
  } else if(towerAt(1)?.type==='barracks') {
    tutorial.step='complete';
    writeLocal(tutorialKey,'complete');
  } else if(game.kills>0) {
    if(!tutorial.payout) {
      tutorial.payout=lastIncome;
      // Give a new player time to place live reinforcements after seeing the first bounty.
      speed=.5;
      // Clear the first tower selection so the training garrison can be chosen normally.
      selectedSlot=pendingType=null;
    }
    tutorial.step=pendingType==='barracks' ? 'place-second' : 'pick-second';
  } else tutorial.step='earn';
}

function renderTutorial() {
  const card=$('tutorial-card'), step=tutorial?.step || 'invite';
  card.hidden=!(tutorial || (offerTutorial && game.phase==='build' && !game.towers.length && selectedSlot===null && !pendingType));
  if(card.hidden) {
    $('slot').classList.remove('lesson-target');
    $('start').classList.remove('lesson-target');
    delete card.dataset.step;
    return;
  }
  card.dataset.step=step;
  const number=step.includes('first')?1:step==='start'?2:step==='earn'?3:step.includes('second')?4:0;
  const lookup=getEra(0).units, archer=lookup.archer, camp=lookup.barracks;
  const nextCityName=tutorial?.saved.game.map.name[lang] || cityName();
  const stepContent={
    invite:[L('First time defending a city?','第一次守城？'),L('Try a short practice battle. Build a tower, earn funds, and call in infantry.','用一场短教学学会建塔、击杀获资和战中增援。'),L('Play tutorial','开始教学')],
    'pick-first':[L('Choose your first tower','选择第一座塔'),L(`Choose the ${archer}. It costs ${TYPES.archer.cost} funds and fires at enemies on the road.`,`选择「${archer}」，花费 ${TYPES.archer.cost} 军资，可自动攻击经过的敌军。`),L(`Select ${archer}`,`选择${archer}`)],
    'place-first':[L('Build beside the entrance','在入口旁建塔'),L('Tap the marked site near the left entrance, or use the build button here.','点道路左侧入口旁的标记地块，也可以使用这里的建造按钮。'),L('Build at site 1','在 1 号地建造')],
    start:[L('Let the enemy enter','开始守城'),L('The tower is ready. Start the first wave. You can keep building as the enemy advances.','塔已就绪。点击开始迎击第一波敌军，战斗中仍可继续建造。'),L('Start defense','开始守城')],
    earn:[L('Watch your tower fire','观察第一次击杀'),L('The first raider is approaching. Watch the funds counter when your tower defeats it.','第一个敌人正在接近。留意塔击败它时军资的变化。'),''],
    'pick-second':[L('Spend your first bounty','使用第一笔赏金'),L(`You earned +${tutorial?.payout || 0} funds. Build ${camp} to block the road. Practice runs at half speed while you place it.`,`刚才的击杀获得 +${tutorial?.payout || 0} 军资。现在可以建「${camp}」派步兵拦路。练习暂缓为半速，方便布防。`),L(`Select ${camp}`,`选择${camp}`)],
    'place-second':[L('Add a garrison during combat','战斗中增派步兵'),L('Tap the second marked site while enemies are moving. Its guards will take up positions on the road.','趁敌军行进时点第二处标记地块，守军会自动走到路上拦截。'),L('Build at site 2','在 2 号地建造')],
    complete:[L('Reinforcements deployed','增援已到位'),L(`You built a second defense during combat with your kill income. Your ${nextCityName} mission is ready.`,`你已用击杀收益在战斗中建成第二座工事。现在可以回到${nextCityName}战役。`),L(`Return to ${nextCityName}`,`返回${nextCityName}`)],
    retry:[L('Try the training again','再试一次'),L('The training city fell. Your city mission is waiting where you left it.','练习城市已失守。正式战役保留在进入教学前的位置。'),L('Retry tutorial','重新练习')]
  };
  const [title,detail,action]=stepContent[step];
  setText('tutorial-kicker',number ? L(`Training · ${number}/4`,`实战教学 · ${number}/4`) : L('Training grounds','练兵场'));
  setText('tutorial-title',title); setText('tutorial-detail',detail);
  setText('tutorial-action',action); $('tutorial-action').hidden=!action; $('tutorial-action').disabled=paused && Boolean(tutorial);
  setText('tutorial-skip',tutorial ? L('Skip tutorial','跳过教学') : L('Skip','跳过'));
  $('tutorial-skip').hidden=step==='complete';
  $('slot').classList.toggle('lesson-target',step==='place-first' || step==='place-second');
  $('start').classList.toggle('lesson-target',step==='start');
}

function advanceTutorial() {
  if(!tutorial) {startTutorial();return;}
  if(paused) return;
  switch(tutorial.step) {
    case 'pick-first': chooseType('archer');break;
    case 'pick-second': chooseType('barracks');break;
    case 'place-first': case 'place-second': selectSlot(lessonSite());break;
    case 'start': beginDefense();break;
    case 'retry': startTutorial();break;
    case 'complete': finishTutorial(true);break;
  }
}

function enemyComposition(section,roster) {
  const counts=getRegimentCounts(section);
  return roster.filter(unit=>counts[unit.kind]>0).map(unit=>`${unit.name} ×${counts[unit.kind]}`).join(' · ');
}

function renderRegiments() {
  const list=$('regiment-roster'), roster=getRegiment(game.era,lang), counts=getRegimentCounts(game.stage);
  const key=[game.stage.id,game.difficulty,lang,...roster.map(unit=>counts[unit.kind])].join('|');
  setText('regiment-heading',L(`${getEra().name} regiments`,`${getEra().name}来敌图鉴`));
  if(list.dataset.key===key) return;
  list.dataset.key=key;
  list.innerHTML=roster.map(unit=>`<li class="regiment-card" data-kind="${unit.kind}">
    <canvas width="224" height="224" aria-hidden="true"></canvas>
    <div><div class="regiment-title"><h4>${unit.name}</h4><span class="regiment-count" aria-label="${L(`${counts[unit.kind]} this stage`,`本关 ${counts[unit.kind]} 人`)}">×${counts[unit.kind]}</span></div><p>${unit.description}</p></div></li>`).join('');
  for(const card of list.children) paintUnitPortrait(card.querySelector('canvas'),card.dataset.kind,game.era);
}

function fortBadge(id) {
  return `<b class="fort-badge" aria-hidden="true" style="--fort-color:${EXIT_COLORS[id]}">${id+1}</b>`;
}

function renderFortReport(exits) {
  const stage=game.stage, area=$('fort-intel');
  const key=[stage.id,stage.seed,game.difficulty,lang,exits.length].join('|');
  if(area.dataset.key===key) return;
  area.dataset.key=key;
  const heading=exits.map(exit=>`<th scope="col">${exitLabel(exit.id,lang)}</th>`).join('');
  const waves=stage.pushes.map((wave,i)=>{
    const counts=exits.map(exit=>`<td>${wave.exitCounts?.[exit.id] ?? 0}</td>`).join('');
    return `<tr><th scope="row">${L(`Wave ${i+1}`,`第 ${i+1} 波`)}</th>${counts}</tr>`;
  }).join('');
  const totals=exits.map(exit=>`<td>${stage.exitCounts?.[exit.id] ?? 0}</td>`).join('');
  const cards=exits.map(exit=>`<button type="button" class="fort-card" data-fort="${exit.id}">${fortBadge(exit.id)}<span><strong>${exitLabel(exit.id,lang)}</strong><small data-scout-status></small></span><span aria-hidden="true">↗</span></button>`).join('');
  area.innerHTML=`<div class="fort-cards">${cards}</div><p id="shared-forts"></p><table class="fort-table"><caption>${L('Planned arrivals by fort','各波来敌去向')}</caption><thead><tr><th scope="col">${L('Wave','波次')}</th>${heading}</tr></thead><tbody>${waves}</tbody><tfoot><tr><th scope="row">${L('Total','总计')}</th>${totals}</tr></tfoot></table>`;
}

function renderForts() {
  const rail=$('fort-rail'), area=$('fort-intel'), exits=game.map.exits;
  rail.hidden=area.hidden=!exits?.length;
  if(!exits?.length) return;
  renderFortReport(exits);
  const key=[exits.length,lang].join('|');
  if(rail.dataset.key!==key) {
    rail.dataset.key=key;
    $('fort-keys').innerHTML=exits.map(exit=>`<button type="button" class="fort-key" data-fort="${exit.id}" style="--fort-color:${EXIT_COLORS[exit.id]}">${fortBadge(exit.id)}<span class="fort-load"></span></button>`).join('');
  }
  const nextWave=game.phase==='build' ? game.stage.pushes[0] : game.phase==='intermission' ? game.stage.pushes[game.pushIndex+1] : null;
  const waveNumber=nextWave ? nextWave.index+1 : 0;
  setText('fort-rail-label',nextWave ? L(`Wave ${waveNumber}`,`第 ${waveNumber} 波`) : L('Inbound','在途'));
  setLabel('fort-rail',nextWave ? L(`Planned attackers in wave ${waveNumber}. Select a fort to track its approach.`,`第 ${waveNumber} 波各寨预计来敌。选择编号可追踪进攻路线。`) : L('Enemies on the road by fort. Select a fort to track its approach.','各寨在途敌军。选择编号可追踪进攻路线。'));
  const inbound=exits.map(()=>0);
  for(const e of game.enemies) if(e.hp>0 && Number.isInteger(e.exitId) && e.exitId<inbound.length) inbound[e.exitId]++;
  for(const exit of exits) {
    const id=exit.id,damage=game.exitDamage?.[id] ?? 0;
    const summary=L(`${inbound[id]} on road · ${damage} defense lost`,`在途 ${inbound[id]} 人 · 已损 ${damage} 城防`);
    const label=exitLabel(id,lang);
    const track=focusedExit===id;
    const card=area.querySelector(`[data-fort="${id}"]`);
    const key=$('fort-keys').children[id];
    key.disabled=card.disabled=Boolean(tutorial) || paused || terminal();
    key.setAttribute('aria-pressed',String(track));
    const action=track ? L('Show whole map','返回全图') : L('Track this fort','追踪此城寨');
    const count=nextWave ? nextWave.exitCounts[id] : inbound[id];
    const report=nextWave ? L(`Wave ${waveNumber}: ${count} attackers planned`,`第 ${waveNumber} 波预计 ${count} 人`) : summary;
    key.setAttribute('aria-label',`${label} · ${report} · ${action}`);key.title=key.getAttribute('aria-label');
    key.querySelector('.fort-load').textContent=String(count);
    const hit=game.exitHitAt?.[id];
    if(Number.isFinite(hit) && key.dataset.lastHit!==String(hit) && game.time-hit<.5) {
      key.dataset.lastHit=String(hit);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        key.animate([{boxShadow:'0 0 0 2px #f0ac7a',backgroundColor:'#854d3a'},{boxShadow:'0 0 0 0 transparent'}],{duration:720});
      }
      setText('sr-status',L(`${label} breached. City defense ${game.lives} of ${game.maxLives}.`,`${label}遭突破，全城剩余 ${game.lives} / ${game.maxLives} 城防。`));
    }
    if(!Number.isFinite(hit)) delete key.dataset.lastHit;
    card.setAttribute('aria-label',`${label} · ${summary} · ${L('View on map','在地图上查看')}`);
    card.querySelector('[data-scout-status]').textContent=summary;
  }
  [...area.querySelectorAll('tbody tr')].forEach((row,i)=>row.classList.toggle('active',game.phase==='wave' && i===game.pushIndex));
  setText('shared-forts',exits.length===1 ? L(`Every attacker heads for this fort. City defense ${game.lives}/${game.maxLives}.`,`所有敌军都以此寨为目标。当前城防 ${game.lives}/${game.maxLives}。`) : L(`All forts share ${game.lives}/${game.maxLives} city defense points. A breach at any fort reduces this total.`,`全城共享城防 ${game.lives}/${game.maxLives}。敌军突破任何一座城寨，都会消耗这份城防。`));
}

function focusFort(id,toggle=true) {
  const gate=game.map.exits?.find(exit=>exit.id===id);
  if(!gate || terminal() || paused || tutorial) return;
  if(dialog.open) dialog.close();
  clearRally();
  selectedSlot=hoverSlot=pendingType=null;
  const previous=focusedExit;
  focusedExit=toggle && previous===id ? null : id;
  if(focusedExit===null) {
    vision.mode='fit';vision.x=500;vision.y=300;
  } else {
    const route=game.map.routes.find(path=>path.exitId===id);
    const approach=route?.path[Math.max(0,route.path.length-12)] ?? gate;
    vision.mode='zoom';
    centerOn({x:gate.x*.8+approach.x*.2,y:gate.y*.8+approach.y*.2});
  }
  sizeCamera();announce(focusedExit===null?'':'watch-fort');updateUI();
}

const normalStageHP=new Map();
function renderEnemyReport() {
  const {stage}=game, index=game.pushIndex, push=stage.pushes[index];
  setText('force-title',L('Enemy force','敌情'));
  setText('force-total',L(`${game.totalEnemies} attackers`,`共 ${game.totalEnemies} 人`));
  setText('force-arrival',L(`${stage.pushes.length} waves`,`共 ${stage.pushes.length} 波`));
  setText('force-types',totalHealth(stage.totalHp));
  const inBattle=game.phase==='wave';
  const entries=game.map.entrances?.length || 1, routes=game.map.routes?.length || 1;
  const forts=game.map.exits?.length || 1;
  setText('scout-routes',L(`${entries} entrance${entries===1?'':'s'} · ${routes} route${routes===1?'':'s'} · ${forts} fort${forts===1?'':'s'}`,`${entries} 个入口 · ${routes} 条行军路线 · ${forts} 座城寨`));
  setText('push-title',inBattle ? L(`Wave ${index+1}/${stage.pushes.length} · ${push.name[lang]}`,`第 ${index+1}/${stage.pushes.length} 波 · ${push.name[lang]}`) : L(`Scout report · ${stage.pushes.length} waves`,`来敌阵容 · 共 ${stage.pushes.length} 波`));
  setText('push-help',inBattle ? L(`${game.spawned}/${game.totalEnemies} arrived`,`已入场 ${game.spawned}/${game.totalEnemies}`) : L('View forces','查看编成'));
  const hpKey=game.stage.id;
  if(!normalStageHP.has(hpKey)) normalStageHP.set(hpKey,getStage(game.cityId,game.era,{difficulty:'normal'}).totalHp);
  const hp=Math.round(stage.totalHp/normalStageHP.get(hpKey)*100);
  setText('mode-intel',L(`${modeName(game.difficulty)} · Total enemy health is ${hp}% of Normal for this stage. Clear one wave to start the next countdown.`,`${modeName(game.difficulty)} · 本关敌军总生命为普通难度的 ${hp}%。本波清场后进入下一波倒计时。`));
  const list=$('push-list'), key=[lang,stage.id,game.difficulty].join('|');
  if(list.dataset.key!==key) {
    list.dataset.key=key;
    const roster=getRegiment(game.era,lang);
    list.innerHTML=stage.pushes.map(section=>`<li><div><strong>${section.name[lang]}</strong><span>${L(`${section.count} troops`,`${section.count} 人`)}</span></div><small>${enemyComposition(section,roster)} · ${totalHealth(section.totalHp)}</small></li>`).join('');
  }
  Array.from(list.children).forEach((row,i)=>row.classList.toggle('active',inBattle && i===index));
  $('difficulty').value=game.difficulty; $('difficulty').disabled=Boolean(tutorial);
  $('home-link').href=`./index.html?lang=${lang}&difficulty=${difficulty}`;
}

function updateUI() {
  syncTutorial();syncMusic();
  renderClock();
  const signature=[lang,tutorial?.step,offerTutorial,game.cityId,game.era,game.difficulty,game.pushIndex,game.spawned,game.phase,game.gold,game.lives,game.kills,game.towers.length,focusedExit,selectedSlot,towerAt(selectedSlot)?.level,towerAt(selectedSlot)?.infirmaryLevel,towerAt(selectedSlot)?.ward,buildGroup,rallyMode,rallyDrag?.moved,pendingType,paused,speed,statusOverride].join('|');
  if(snapshot === signature) return;
  snapshot=signature;
  const era=getEra(), options=getOptions(game,selectedSlot), over=terminal(), won=game.phase==='won';
  const status=paused ? L('Paused','已暂停') : over ? won ? L('Defended','已守住') : L('Fallen','已失守') : game.phase==='intermission' ? L('Regrouping','备战中') : game.phase==='wave' ? L('In battle','交战中') : L('Preparing','整备中');
  renderForts();renderEnemyReport(); renderRally();
  setText('scout-road',game.map.tagline[lang]);setText('scout-tactic',game.map.tactic[lang]);
  const position=stageNumber(game.cityId,game.era);
  setText('stage-label',L(`Stage ${position} / ${stageCount} · ${era.name}`,`第 ${position} / ${stageCount} 关 · ${era.name}`));
  const next=getNextStageInOrder(game.cityId,game.era);
  const unlockText=next ? stageName(next.cityId,next.era) : '';
  const rewards=getStageRewards(game.cityId,game.era).map(type=>typeText(type,lang).name).join(L(', ','、'));
  const alreadyCleared=getStageProgress(progress,game.cityId,game.era).cleared;
  const goalText=next ? (alreadyCleared ? L(`Next stage · ${unlockText}.`,`下一关 · ${unlockText}。`) : L(`Victory opens ${unlockText}.`,`通关后可进入${unlockText}。`)) : L('Final stage of the campaign.','战役最终关。');
  setText('stage-goal',goalText+(rewards ? (alreadyCleared ? L(` Earned blueprint · ${rewards}.`,` 已获图纸 · ${rewards}。`) : L(` Blueprint reward · ${rewards}.`,` 图纸奖励 · ${rewards}。`)) : ''));
  $('route-notice').hidden=!routeNotice || Boolean(tutorial);
  if(routeNotice) {
    const actual=stageName(game.cityId,game.era);
    const text=routeNotice==='locked' ? L(`That stage is locked. ${stageRequirement(requested.cityId,requested.era)}. Opened ${actual}.`,`所选关卡尚未解锁，${stageRequirement(requested.cityId,requested.era)}。当前已进入${actual}。`) : L(`Unknown stage. Opened ${actual}.`,`未找到指定关卡，当前已进入${actual}。`);
    setText('route-message',text);
  }
  setText('city-name',cityName());setText('gold',String(game.gold));setText('lives',String(game.lives));setText('kills',String(game.kills));
  for(const [id,label,value] of [['lives',game.map.exits.length===1 ? L('City defense','城防') : L('Shared city defense','全城共享城防'),game.lives],['gold',L('Funds','军资'),game.gold],['kills',L('Enemies defeated','击退敌军'),game.kills]]) {
    $(id).parentElement.title=`${label} · ${value}`;
    $(id).parentElement.setAttribute('aria-label',`${label} ${value}`);
  }
  setText('map-status',status); $('map-wrap').classList.toggle('in-wave',game.phase==='wave');
  setText('status-line',liveMessage()); setText('era-context',L(era.name,`${era.name}时期`));setText('fort-name',era.fort);
  paintFortPortrait($('fort-miniature'),game.cityId,game.era);
  setLabel('fort-thumb',L(`View ${game.map.name.en} gatehouses`,`查看${game.map.name.zh}历代城楼`));
  $('cities-open').disabled=Boolean(tutorial);
  $('restart').disabled=Boolean(tutorial);
  $('speed').disabled=Boolean(tutorial);
  renderTutorial();
  setText('speed',(speed===.5 ? '½' : speed)+'×');setLabel('speed',tutorial ? L(`Practice speed ${speed}×`,`练习速度 ${speed} 倍`) : L(`Speed ${speed}×. Click to change.`,`游戏速度 ${speed} 倍，点击切换`));
  $('pause').disabled=over;
  $('pause').querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause');
  setLabel('pause',paused ? L('Resume','继续') : L('Pause','暂停'));
  $('pause').title=paused ? L('Resume (Space)','继续（空格）') : L('Pause (Space)','暂停（空格）');
  $('slot').disabled=paused||over;
  $('board-overlay').hidden=(!paused&&!over) || Boolean(tutorial && over);
  if (!$('board-overlay').hidden) {
    const following=followingStage(game.cityId,game.era);
    setText('overlay-title',over ? won ? (getNextStage(progress) ? L('Stage cleared','守城胜利'):L('Campaign complete','战役通关')) : L('The city has fallen','城池失守') : L('Paused','已暂停'));
    setText('overlay-detail',over ? L(`${stageName(game.cityId,game.era)} · ${game.kills} defeated · City defense ${game.lives}/${game.maxLives}`,`${stageName(game.cityId,game.era)} · 击退 ${game.kills} 人 · 城防 ${game.lives}/${game.maxLives}`) : L('The battle is on hold.','战场与守军正在等候你的号令。'));
    $('stage-result').hidden=!won || !victory;
    if(won && victory) {
      const stage=getStageProgress(progress,game.cityId,game.era,game.difficulty);
      const prizes=victory.blueprints.map(id=>typeText(id,lang).name).join(L(', ','、'));
      const stars=starText(game.lives===game.maxLives ? 3 : game.lives>=8 ? 2 : 1);
      const benefit=prizes ? L(`New blueprint · ${prizes}`,`新图纸 · ${prizes}`) : '';
      setText('stage-result',`${modeName(game.difficulty)} · ${stars} · ${L(`Best city defense ${stage.bestLives}/15`,`最佳城防 ${stage.bestLives}/15`)}${benefit ? '\n'+benefit : ''}`);
    }
    setText('overlay-button',won ? following ? L(`Next · ${stageName(following.cityId,following.era)}`,`下一关 · ${stageName(following.cityId,following.era)}`) : L('View campaign','查看战役') : over ? L('Try again','再战一局') : L('Resume battle','继续战斗'));
    $('overlay-replay').hidden=!won;
    $('overlay-icon').setAttribute('href',over?'#i-gate':'#i-pause');
  }
  [...$('era-track').children].forEach((li,i)=>{
    const city=CITIES[i], stage=getStageProgress(progress,city.id,game.era,game.difficulty), btn=li.firstElementChild;
    const current=game.cityId===city.id;
    li.className=current?'current':stage.cleared?'past':stage.unlocked?'open':'locked';
    if(current) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current');
    const status=!stage.unlocked ? stageRequirement(city.id,game.era) : stage.cleared ? L('Cleared','已通关') : L('Available','可挑战');
    btn.title=`${city.name[lang]} · ${status}${stage.stars ? ' · '+starText(stage.stars) : ''}`;
    btn.setAttribute('aria-label',btn.title); btn.disabled=!stage.unlocked || Boolean(tutorial);
  });
  renderBuild(towerAt(selectedSlot),options,era);
  renderSiegeStatus();
}

function rebuildSlots() {
  $('slot').replaceChildren(new Option('',''));
  for (const slot of game.map.slots) $('slot').add(new Option('',String(slot.id)));
}

$('era-track').innerHTML=CITIES.map((_,i)=>`<li><button type="button" class="era-node" data-route-city="${CITIES[i].id}"></button></li>`).join('');
rebuildSlots();
$('slot').addEventListener('change',()=>{const id=$('slot').value===''?null:Number($('slot').value);if(id!==null) revealSite(id); selectSlot(id);});
$('build-options').addEventListener('click',event=>{
  const filter=event.target.closest('[data-group]');if(filter){buildGroup=filter.dataset.group;updateUI();return;}
  const button=event.target.closest('[data-build]');if(button)chooseType(button.dataset.build);
});
$('tower-options').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.dataset.ward==='sell') confirmAction('sell-ward');
  else if(button?.dataset.ward && (button.dataset.ward==='attach' ? attachInfirmary : upgradeInfirmary)(game,selectedSlot)) {announce();signal('build');updateUI();}
  else if(button?.id==='add-ward' && addWard(game,selectedSlot)){announce();signal('build');updateUI();}
  else if(button?.id==='rally-order') beginRallyOrder();
  else if(button?.id==='upgrade' && upgrade(game,selectedSlot)){announce();signal('build');updateUI();}
  else if(button?.id==='sell')confirmAction('sell');
});
for(const [container,toggle] of [[$('fort-rail'),true],[$('fort-intel'),false]]) {
  container.addEventListener('click',event=>{
    const button=event.target.closest('[data-fort]');
    if(button && !button.disabled) focusFort(Number(button.dataset.fort),toggle);
  });
}
$('tower-warning').addEventListener('click',()=>{
  const id=Number($('tower-warning').dataset.slot);
  if(towerAt(id)){pendingType=null;revealSite(id);selectSlot(id);$('site-close').focus({preventScroll:true});}
});
$('defense-guide').addEventListener('click',showDefenseGuide);
$('site-close').addEventListener('click',()=>selectSlot(null));
$('intel-open').addEventListener('click',()=>showSheet('intel')); $('scout-open').addEventListener('click',()=>showSheet('intel')); $('menu-open').addEventListener('click',()=>showSheet('menu'));
dialog.addEventListener('close',()=>{if(!dialog.open)storeSheet();});
$('tutorial-action').addEventListener('click',advanceTutorial);
$('tutorial-skip').addEventListener('click',()=>finishTutorial(false));
$('start').addEventListener('click',beginDefense);
$('pause').addEventListener('click',togglePause);
$('speed').addEventListener('click',()=>changeSpeed());
$('restart').addEventListener('click',()=>{if(hasProgress())confirmAction('restart');else{dialog.close();resetGame();}});
$('overlay-button').addEventListener('click',()=>{
  if(game.phase==='won'){const next=followingStage(game.cityId,game.era);if(next)resetGame(next.cityId,next.era);else showCities(game.era);}
  else if(terminal()) resetGame();else togglePause();
});
$('overlay-replay').addEventListener('click',()=>resetGame());
$('music-toggle').addEventListener('click',toggleMusic);
$('music-quick').addEventListener('click',toggleMusic);
$('music-volume').addEventListener('input',()=>{
  musicVolume=Number($('music-volume').value);
  score.setVolume(musicVolume/100);
  writeLocal(volumeKey,String(musicVolume));
  refreshMusic();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)musicUnlocked=false;});
document.addEventListener('pointerup',restoreMusicOnGesture,{capture:true});
document.addEventListener('keydown',restoreMusicOnGesture,{capture:true});
window.addEventListener('pagehide',event=>{if(!event.persisted)score.destroy();});
$('sound').addEventListener('click',async()=>{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio){announce('audio');updateUI();return;}
  try {
    if(!audioContext) audioContext=new Audio();
    await audioContext.resume();soundOn=!soundOn;soundLabel();
    $('sound').setAttribute('aria-pressed',String(soundOn));
    $('sound').querySelector('use').setAttribute('href',soundOn?'#i-sound':'#i-mute');if(soundOn)signal('pick');
  } catch {announce('audio');updateUI();}
});
function toggleLanguage(){
  lang=L('zh','en');writeLocal(localeKey,lang);updateAddress();refreshLanguage();
}
$('language').addEventListener('click',toggleLanguage);
$('dialog-language').addEventListener('click',toggleLanguage);
$('home-link').addEventListener('click',event=>{
  if (!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&hasProgress()){event.preventDefault();confirmAction('home');}
});
$('difficulty').addEventListener('change',()=>{
  if(tutorial || !DIFFICULTIES.includes($('difficulty').value)) return;
  difficultyTarget=$('difficulty').value;
  if(difficultyTarget===difficulty) return;
  if(hasProgress()) { $('difficulty').value=difficulty; confirmAction('difficulty'); }
  else {if(dialog.open)dialog.close();applyDifficulty(difficultyTarget);}
});
$('cities-open').addEventListener('click',()=>showCities(game.era));
$('route-campaign').addEventListener('click',()=>showCities(game.era));
$('fort-thumb').addEventListener('click',()=>showGallery());
$('codex-open').addEventListener('click',()=>showGallery());

$('era-track').addEventListener('click',event=>{const btn=event.target.closest('[data-route-city]');if(btn&&!btn.disabled)requestStage(btn.dataset.routeCity,game.era);});
$('help-open').addEventListener('click',showHelp);
$('dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
  if(event.target.closest('#tutorial-replay')) { dialog.close(); startTutorial(); return; }
  if(event.target===dialog || event.target.closest('[data-cancel]')) {dialog.close();return;}
  if(event.target.closest('[data-open-art]')) {showFullArt();return;}
  if(event.target.closest('[data-back-gallery]')){showGallery(galleryFocus);return;}
  const cityButton=event.target.closest('[data-campaign-era]');
  if(cityButton && !cityButton.disabled) {
    showCities(Number(cityButton.dataset.campaignEra));
    dialog.querySelector(`[data-campaign-era="${cityButton.dataset.campaignEra}"]`)?.focus();
    return;
  }
  const stageButton=event.target.closest('[data-stage-city]');
  if(stageButton && !stageButton.disabled){requestStage(stageButton.dataset.stageCity,Number(stageButton.dataset.stageEra));return;}
  if(!event.target.closest('[data-confirm]'))return;
  const mode=dialogMode;dialog.close();
  if(mode==='difficulty')applyDifficulty(difficultyTarget);
  else if(mode==='restart')resetGame();
  else if(mode==='city')resetGame(cityTarget,eraTarget);
  else if(mode==='home')location.assign($('home-link').href);
  else if(mode==='sell-ward' && sellInfirmary(game,selectedSlot)){announce();signal('pick');updateUI();}
  else if(mode==='sell' && sell(game,selectedSlot)){announce();signal('pick');updateUI();}
});
function rallyInstruction(reason) {
  if(reason==='range') return L('Choose a road inside the camp’s marked radius.','请选择营地标示范围内的道路。');
  if(reason==='road') return L('Choose the road or its shoulder inside the marked radius.','请选择标示范围内的道路或路肩。');
  return L('Tap a nearby road. Use the arrow keys to move, R to change route and Enter to confirm.','点附近的道路。也可用方向键移动、R 切换路线，回车确认。');
}
function canOrder() { return !tutorial && !paused && !terminal() && !dialog.open; }
function clearRally() {
  if(rallyMode!==null || rallyDrag) snapshot='';
  const drag=rallyDrag;
  rallyMode=rallyDrag=rallyCandidate=null;
  if(drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
  $('rally-panel').hidden=true;
  canvas.classList.remove('placing-rally');
}
function renderRally() {
  const id=rallyMode ?? (rallyDrag?.moved ? rallyDrag.slotId : null);
  $('rally-panel').hidden=id===null;
  canvas.classList.toggle('placing-rally',id!==null);
  if(id===null) return;
  $('command-panel').hidden=true;
  const t=towerAt(id);
  setText('rally-title',L(`Move ${getEra().units[t.type]} · Site ${id+1}`,`调动${getEra().units[t.type]} · ${id+1} 号地`));
  setText('rally-instruction',rallyInstruction(rallyFeedback));
}
function beginRallyOrder() {
  if(!canOrder() || !rallyPoint(game,selectedSlot)) return;
  clearRally();
  rallyMode=selectedSlot;
  rallyFeedback='';
  const point=rallyPoint(game,selectedSlot);
  previewOrder(selectedSlot,point.x,point.y,point.routeId);
  $('command-panel').hidden=true;
  canvas.focus({preventScroll:true});
}
function previewOrder(slotId,x,y,routeId) {
  rallyCandidate={...rallyPreview(game,slotId,x,y,routeId),rawX:x,rawY:y};
  rallyFeedback=rallyCandidate.reason || '';
  renderRally();
}
function finishOrder(keepInvalid) {
  const point=rallyCandidate;
  if(!point) return;
  if(point.valid && setRally(game,point.slotId,point.rawX,point.rawY,point.routeId)) {
    selectedSlot=point.slotId; pendingType=null; clearRally(); announce('rallied'); signal('pick');
  } else {
    if(!keepInvalid) clearRally();
    announce('rally-invalid'); renderRally();
  }
  updateUI();
}
function keyboardOrder(event) {
  if(rallyMode===null) return false;
  if(event.key==='Escape') { clearRally(); announce(); updateUI(); return true; }
  if(event.target!==canvas) return false;
  if(event.key==='Enter' || event.key===' ') {finishOrder(true);return true;}
  const previous=rallyCandidate?.valid ? rallyCandidate : rallyPoint(game,rallyMode);
  const changes={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]};
  const step=changes[event.key];
  const point=step ? nudgeRally(game,rallyMode,previous,...step) : event.key.toLowerCase()==='r' ? cycleRallyRoute(game,rallyMode,previous) : null;
  if(!point) return false;
  previewOrder(rallyMode,point.x,point.y,point.routeId);
  return true;
}
$('rally-cancel').addEventListener('click',()=>{clearRally();announce();updateUI();});
canvas.addEventListener('pointerdown',event=>{
  if(!event.isPrimary || event.button!==0) return;
  suppressClick=false;
  if(!canOrder() || pendingType!==null) return;
  const manual=rallyMode!==null;
  const slotId=manual ? rallyMode : renderer.rallyAt(event.clientX,event.clientY);
  if(slotId==null) return;
  rallyDrag={id:event.pointerId,slotId,manual,startX:event.clientX,startY:event.clientY,moved:false};
  rallyFeedback='';
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
  if(rallyDrag && event.pointerId===rallyDrag.id) {
    if(Math.hypot(event.clientX-rallyDrag.startX,event.clientY-rallyDrag.startY)>=4) rallyDrag.moved=true;
    if(rallyDrag.moved) {
      selectedSlot=rallyDrag.slotId; hoverSlot=null;
      const world=renderer.worldAt(event.clientX,event.clientY);
      previewOrder(selectedSlot,world.x,world.y);
      updateUI();
    }
    return;
  }
  if(rallyMode!==null && event.pointerType!=='touch') {
    const world=renderer.worldAt(event.clientX,event.clientY);
    previewOrder(rallyMode,world.x,world.y,rallyCandidate?.routeId);
  } else if(event.pointerType!=='touch') {
    hoverSlot=renderer.slotAt(event.clientX,event.clientY)?.id ?? null;
    const troop=canOrder() && !pendingType && renderer.rallyAt(event.clientX,event.clientY)!==null;
    canvas.style.cursor=troop ? 'grab' : hoverSlot!==null && !paused && !terminal() ? 'pointer' : '';
  }
});
canvas.addEventListener('pointerup',event=>{
  if(!rallyDrag || event.pointerId!==rallyDrag.id) return;
  const {slotId,manual,moved}=rallyDrag;
  suppressClick=true;
  rallyDrag=null;
  if(canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  if(!canOrder()) {clearRally();return;}
  if(!moved && !manual) {selectSlot(slotId);return;}
  const world=renderer.worldAt(event.clientX,event.clientY);
  previewOrder(slotId,world.x,world.y);
  finishOrder(manual);
});
function cancelPointer(event) {
  if(rallyDrag?.id!==event.pointerId) return;
  suppressClick=true;
  clearRally(); announce(); updateUI();
}
canvas.addEventListener('pointercancel',cancelPointer);
canvas.addEventListener('lostpointercapture',cancelPointer);
canvas.addEventListener('pointerleave',()=>{hoverSlot=null;});
canvas.addEventListener('click',event=>{
  if(suppressClick) { suppressClick=false; return; }
  if(rallyMode!==null || rallyDrag) return;
  const slot=renderer.slotAt(event.clientX,event.clientY);
  if(slot) selectSlot(slot.id);
  else if(!tutorial && !terminal() && !paused) {
    const fort=pendingType ? null : renderer.exitAt(event.clientX,event.clientY);
    if(fort!=null) {focusFort(fort);return;}
    selectedSlot=pendingType=null;announce();updateUI();
  }
});
document.addEventListener('keydown', event => {
  if(!dialog.open && keyboardOrder(event)) {event.preventDefault();return;}
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || dialog.open || /SELECT|INPUT|TEXTAREA/.test(event.target.tagName)) return;
  const k = event.key.toLowerCase();
  if (k === ' ' && event.target.closest('button,a')) return;
  if (k === ' ') { event.preventDefault(); togglePause(); }
  else if (k === 'v') changeView();
  else if (k === 'n' && game.phase!=='wave') beginDefense();
  else if (buildKeys.includes(k)) chooseType(typeOrder[buildKeys.indexOf(k)]);
  else if (k === '+' || k === '=') changeSpeed();
  else if (k === '-') changeSpeed(-1);
  else if (k === 'escape' && !tutorial) { pendingType = selectedSlot = null; announce(''); updateUI(); }
});

const mapWindow=$('map-wrap');
const vision={view:getView(),mode:'auto',x:500,y:300,scale:1,left:0,top:0,zoomed:false};
let pan=null, overviewDirty=true, overviewAt=0;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// Pan in projected canvas units so a finger drag tracks the same point on
// the screen. Convert between the map and canvas when jumping to a target.
function centerOn(world) {
  const p=renderer.project(world.x,world.y);
  vision.x=p.x;vision.y=p.y;
}
function cameraGround() {
  return renderer.unproject(vision.x,vision.y);
}
function resetCamera() {
  vision.mode='auto';vision.x=500;vision.y=300;
  if(mapWindow.clientWidth<mapWindow.clientHeight)centerOn(game.map.slots[0]);
  sizeCamera();
}
function updateViewLabel() {
  const mode=vision.view,name=viewLabel(mode,lang),next=viewLabel(nextView(mode),lang);
  $('camera-tilt').dataset.view=mode;
  setText('camera-label',name);
  setLabel('camera-tilt',L(`${name}. Switch to ${next} (V)`,`${name}，切换至${next}（V）`),true);
}
function changeView() {
  if(pan || rallyDrag || paused || terminal() || dialog.open)return;
  const target=game.map.slots[selectedSlot??(tutorial ? lessonSite() : null)] ?? cameraGround();
  vision.view=nextView(vision.view);
  renderer.setView(vision.view);
  saveView(vision.view);
  thumbnails.clear();
  hoverSlot=null;
  centerOn(target);
  updateViewLabel();
  sizeCamera();
  setText('sr-status',viewLabel(vision.view,lang));
}
$('camera-tilt').addEventListener('click',changeView);
function sizeCamera() {
  const w=mapWindow.clientWidth,h=mapWindow.clientHeight;
  if(!w || !h) return;
  const fit=Math.min(w/1000,h/600), portrait=w<h;
  const defaultZoom=portrait || w/h>2.28;
  vision.zoomed=vision.mode==='auto' ? defaultZoom : vision.mode==='zoom';
  const cover=Math.max(w/1000,h/600);
  vision.scale=vision.zoomed ? Math.max(fit*1.42,Math.min(cover,fit*3)) : fit;
  if(focusedExit!==null && vision.zoomed) vision.scale=Math.max(vision.scale,Math.min(1.9,h/385));
  const cw=1000*vision.scale,ch=600*vision.scale;
  vision.left=cw<=w ? (w-cw)/2 : clamp(w/2-vision.x*vision.scale,w-cw,0);
  vision.top=ch<=h ? (h-ch)/2 : clamp(h/2-vision.y*vision.scale,h-ch,0);
  vision.x=(w/2-vision.left)/vision.scale;vision.y=(h/2-vision.top)/vision.scale;
  Object.assign(canvas.style,{width:cw+'px',height:ch+'px',left:vision.left+'px',top:vision.top+'px'});
  mapWindow.classList.toggle('pannable',vision.zoomed);
  $('overview').hidden=!vision.zoomed;
  setLabel('camera-toggle',vision.zoomed ? L('Fit the whole map','查看全图') : L('Zoom in and pan','放大并平移地图'),true);
  $('camera-toggle').setAttribute('aria-pressed',String(vision.zoomed));
  $('camera-toggle').querySelector('use').setAttribute('href',vision.zoomed?'#i-fit':'#i-zoom');
  renderer.setCenter(vision.x,vision.y);
  overviewDirty=true;anchorPopup();
}
function revealSite(id) {
  if(focusedExit!==null){focusedExit=null;announce();updateUI();}
  if(!vision.zoomed)return;
  centerOn(game.map.slots[id]);sizeCamera();
}
function anchorPopup() {
  const panel=$('command-panel');
  if(panel.hidden || selectedSlot===null) return;
  const slot=game.map.slots[selectedSlot],point=renderer.clientAt(slot.x,slot.y);
  const rect=mapWindow.getBoundingClientRect();
  const x=point.x-rect.left,y=point.y-rect.top,w=panel.offsetWidth,h=panel.offsetHeight,m=6;
  const limits=(v,max)=>clamp(v,m,Math.max(m,max-m));
  const overview=$('overview');
  const controls=[$('camera-tilt').parentElement,$('intel-open'),overview]
    .filter(node=>!node.hidden).map(node=>node.getBoundingClientRect());
  const gap=18;
  const candidates=[
    [x+gap,y-h/2],[x-w-gap,y-h/2],[x-w/2,y+gap],[x-w/2,y-h-gap]
  ].map(([a,b])=>{
    const left=limits(a,rect.width-w);
    let top=limits(b,rect.height-h);
    if(!overview.hidden && left+w>overview.offsetLeft && top+h<y){
      top=Math.min(top,Math.max(m,overview.offsetTop-h-m));
    }
    const covers=left-5<x && x<left+w+5 && top-5<y && y<top+h+5;
    const occludes=controls.some(box=>rect.left+left<box.right && rect.left+left+w>box.left &&
      rect.top+top<box.bottom && rect.top+top+h>box.top);
    const distance=Math.hypot(left-a,top-b);
    return {left,top,score:distance+(covers?1000:0)+(occludes?450:0)};
  });
  candidates.sort((a,b)=>a.score-b.score);
  panel.style.left=candidates[0].left+'px';panel.style.top=candidates[0].top+'px';
}
function drawOverview(now) {
  if($('overview').hidden || (!overviewDirty && now-overviewAt<170)) return;
  overviewDirty=false;overviewAt=now;
  const minimap=$('overview-map'),ctx=minimap.getContext('2d');
  ctx.setTransform(minimap.width/1000,0,0,minimap.height/600,0,0);
  ctx.fillStyle='#475e4c';ctx.fillRect(0,0,1000,600);
  const routes=[...(game.map.routes || [game.map])].sort((a,b)=>Number(a.exitId===focusedExit)-Number(b.exitId===focusedExit));
  ctx.lineCap='round';
  for(const route of routes) {
    const track=route.exitId===focusedExit;
    ctx.lineWidth=track ? 18 : 10;ctx.strokeStyle=track ? EXIT_COLORS[route.exitId] : '#d6c293';
    ctx.beginPath();route.path.forEach((p,i)=>i ? ctx.lineTo(p.x,p.y) : ctx.moveTo(p.x,p.y));ctx.stroke();
  }
  ctx.fillStyle='#d6e3b1';
  for(const plot of game.map.slots)ctx.fillRect(plot.x-5,plot.y-5,10,10);
  ctx.fillStyle='#e5a377';
  for(const e of game.enemies){ctx.fillStyle=focusedExit!==null && e.exitId===focusedExit ? '#ffe398' : '#e5a377';ctx.fillRect(e.x-8,e.y-8,16,16);}
  const w=mapWindow.clientWidth,h=mapWindow.clientHeight;
  const x=clamp(-vision.left/vision.scale,0,1000),y=clamp(-vision.top/vision.scale,0,600);
  const right=clamp((w-vision.left)/vision.scale,0,1000),bottom=clamp((h-vision.top)/vision.scale,0,600);
  // A tilted view covers more ground at its far edge. Exclude the sky
  // before tracing the view footprint on the north-up overview.
  const far=renderer.project(500,0).y,near=renderer.project(500,600).y;
  const north=clamp(y,far,near),south=clamp(bottom,far,near);
  ctx.beginPath();
  for(const [u,v] of [[x,north],[right,north],[right,south],[x,south]]){
    const point=renderer.unproject(u,v);
    ctx.lineTo(point.x,point.y);
  }
  ctx.closePath();ctx.fillStyle='#e7dba52a';ctx.fill();
  ctx.strokeStyle='#fff5c6';ctx.lineWidth=11;ctx.stroke();
  ctx.font='bold 80px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const fort of game.map.exits || []) {
    const mx=clamp(fort.x,58,942),my=clamp(fort.y,58,542);
    ctx.beginPath();ctx.arc(mx,my,52,0,2*Math.PI);ctx.fillStyle='#fff2cf';ctx.fill();
    ctx.strokeStyle=EXIT_COLORS[fort.id];ctx.lineWidth=fort.id===focusedExit ? 17 : 11;ctx.stroke();
    ctx.fillStyle='#223d34';ctx.fillText(String(fort.id+1),mx,my);
  }
}
$('camera-toggle').addEventListener('click',()=>{
  if(focusedExit!==null){focusedExit=null;announce();updateUI();}
  vision.mode=vision.zoomed?'fit':'zoom';
  if(!vision.zoomed && selectedSlot!==null)centerOn(game.map.slots[selectedSlot]);
  sizeCamera();
});
$('overview').addEventListener('click',event=>{
  const r=$('overview-map').getBoundingClientRect();
  if(event.detail===0) {focusedExit=null;vision.mode='fit';sizeCamera();announce();updateUI();return;}
  let nearest=null,best=14;
  for(const fort of game.map.exits || []) {
    const dx=event.clientX-(r.left+clamp(fort.x,58,942)*r.width/1000);
    const dy=event.clientY-(r.top+clamp(fort.y,58,542)*r.height/600);
    const distance=Math.hypot(dx,dy);
    if(distance<best){nearest=fort.id;best=distance;}
  }
  if(nearest!==null && !tutorial){focusFort(nearest,false);return;}
  if(focusedExit!==null){focusedExit=null;announce();updateUI();}

  centerOn({x:clamp((event.clientX-r.left)/r.width*1000,0,1000),
    y:clamp((event.clientY-r.top)/r.height*600,0,600)});
  if(selectedSlot!==null && !tutorial) selectSlot(null);
  sizeCamera();
});
mapWindow.addEventListener('pointerdown',event=>{
  if(!event.isPrimary || event.button!==0 || event.target!==canvas || !vision.zoomed || rallyDrag || rallyMode!==null) return;
  pan={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:vision.x,y:vision.y,moved:false};
});
// The map owns drag gestures. Cancel native fling recognition so the next
// toolbar tap is delivered immediately after a fast touch pan.
canvas.addEventListener('touchmove',event=>{
  if((pan || rallyDrag) && event.cancelable) event.preventDefault();
},{passive:false});
mapWindow.addEventListener('pointermove',event=>{
  if(!pan || event.pointerId!==pan.id) return;
  const dx=event.clientX-pan.startX,dy=event.clientY-pan.startY;
  if(!pan.moved && Math.hypot(dx,dy)<7) return;
  if(!pan.moved) {
    if(focusedExit!==null){focusedExit=null;announce();updateUI();}
    pan.moved=true;canvas.setPointerCapture(event.pointerId);
    if(selectedSlot!==null && !tutorial){selectedSlot=null;snapshot='';updateUI();}
    mapWindow.classList.add('panning');
  }
  vision.x=pan.x-dx/vision.scale;vision.y=pan.y-dy/vision.scale;sizeCamera();
});
function endPan(event) {
  if(pan?.id!==event.pointerId) return;
  if(pan.moved){suppressClick=true;if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);}
  pan=null;mapWindow.classList.remove('panning');
}
mapWindow.addEventListener('pointerup',endPan);mapWindow.addEventListener('pointercancel',endPan);
new ResizeObserver(sizeCamera).observe(mapWindow);
new ResizeObserver(anchorPopup).observe($('command-panel'));

let siegeStatusAt=0;
function frame(now) {
  const dt = Math.min(.1, Math.max(0,(now-lastFrame)/1000));
  lastFrame = now;
  if (!paused && !dialog.open && !document.hidden && ['wave','intermission'].includes(game.phase)) {
    const before=game.phase, beforeEra=game.era, beforeGold=game.gold;
    if (tutorial?.step!=='complete') tick(game,dt*speed);
    if (game.gold>beforeGold) showIncome(game.gold-beforeGold);
    if (beforeEra!==game.era) { statusOverride=''; signal('era'); }
    if (game.phase !== before) {
      clearRally();
      statusOverride = '';
      signal(game.phase === 'lost' ? 'lost' : game.phase==='won' ? 'era' : 'start');
      if(!tutorial && game.phase==='won' && !victory) {
        const earned=new Set(getUnlockedBlueprints(progress));
        progress=saveProgress(recordVictory(progress,game.cityId,game.era,game.lives,runId,game.difficulty));
        victory={blueprints:getUnlockedBlueprints(progress).filter(type=>!earned.has(type))};
      }
      setText('sr-status',getMessage(game,lang));
    }
    updateUI();
    if(now-siegeStatusAt>=100 && game.era>=4) { renderSiegeStatus(); siegeStatusAt=now; }
  }
  const range=pendingType ? getStats(game,pendingType,1,hoverSlot ?? selectedSlot).range : undefined;
  $('income-pop').hidden=!lastIncome || now>incomeUntil;
  const guidedSlot=tutorial && pendingType ? lessonSite() : null;
  renderer.draw(game,{ focusedExit, selectedSlot:guidedSlot ?? selectedSlot, hoverSlot:guidedSlot ?? hoverSlot, showRange:true, previewType:pendingType, range, lang, rallySlotId:rallyMode ?? rallyDrag?.slotId, rallyPreview:rallyCandidate });
  drawOverview(now);
  requestAnimationFrame(frame);
}

window.addEventListener('storage',event=>{
  if(event.key && !isProgressStorageKey(event.key)) return;
  progress=loadProgress();
  const active=tutorial?.saved.game || game;
  active.allowedTypes=getAvailableBlueprints(progress,active.era);
  snapshot='';
  if(dialog.open && dialogMode==='cities') showCities();
  updateUI();
});
resetCamera(); updateAddress();
refreshLanguage();
if(params.get('tutorial')==='1') startTutorial();
requestAnimationFrame(frame);
