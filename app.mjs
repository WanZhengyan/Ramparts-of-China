import { CITIES, CITY_BY_ID, ERAS, TYPES, eraProgress, eraText, typeText, getMessage, statRows, getStats, getStage, createGame, startCampaign, build, upgrade, sell, tick, getOptions } from './engine.mjs';
import { createRenderer } from './renderer.mjs';
import { PROGRESS_PREFIX, LEGACY_PROGRESS_KEY, createRunId, loadProgress, saveProgress, recordVictory, isStageUnlocked, getStageProgress, getNextStage, getStageRewards, getBlueprintRequirement, getAvailableBlueprints, getUnlockedBlueprints } from './campaign.mjs';

const $ = id => document.getElementById(id);
const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const unitIcon = type => `<span class="unit-icon"><svg aria-hidden="true"><use href="#i-${type}"/></svg></span>`;
const typeOrder = ['archer','artillery','barracks','fire','frost','drum','stable','ballista','volley','mint','infirmary','beacon'];
const buildKeys = ['1','2','3','4','5','6','7','8','9','0','q','w'];
const buildGroups = [
  { id:'troops', types:['barracks','stable'] },
  { id:'towers', types:['archer','artillery','fire','frost','ballista','volley'] },
  { id:'support', types:['drum','mint','infirmary','beacon'] }
];
const params = new URLSearchParams(location.search);
const localeKey = 'ramparts-lang';
function readLocal(key) { try { return localStorage.getItem(key); } catch { return null; } }
function writeLocal(key, value) { try { localStorage.setItem(key,value); } catch { /* file URLs and private tabs can disable storage */ } }
const requestedLang = params.get('lang');
let lang = ['en','zh'].includes(requestedLang) ? requestedLang : readLocal(localeKey) === 'zh' ? 'zh' : 'en';
if (['en','zh'].includes(requestedLang)) writeLocal(localeKey,lang);
const L = (en,zh) => lang === 'zh' ? zh : en;
const getEra = (i = game.era) => eraText(i,lang);
const cityName = () => game.map.name[lang];
const shortDescription = type => ({
  archer:L('Single target','单体速射'), artillery:L('Blast damage','范围轰击'),
  barracks:L('Infantry','步兵驻防'), fire:L('Burns over time','持续灼烧'),
  frost:L('Slows targets','减缓移动'), drum:L('Boosts fire rate','提升射速'),
  stable:L('Mounted patrol','骑兵截击'), ballista:L('Piercing bolts','直线贯穿'),
  volley:L('Multiple targets','多目标齐射'), mint:L('Local kill bounty','邻近击杀奖赏'),
  infirmary:L('Heals defenders','治疗守军'), beacon:L('Marks enemies','标记增伤')
})[type];
let progress=loadProgress();
const lastStage={cityId:CITIES.at(-1).id,era:5};
const stageCount=CITIES.length*ERAS.length;
const initialStage=getNextStage(progress) || lastStage;
const requestedCity=params.get('city'), requestedEra=params.get('era');
const validCity=Object.hasOwn(CITY_BY_ID,requestedCity);
const validEra=requestedEra===null || /^[0-5]$/.test(requestedEra);
const hasRoute=requestedCity!==null || requestedEra!==null;
const requested={cityId:requestedCity ?? initialStage.cityId,era:requestedEra===null ? (requestedCity===initialStage.cityId ? initialStage.era : 0) : Number(requestedEra)};
let startStage=initialStage;
let routeNotice='';
if(hasRoute) {
  if((requestedCity===null || validCity) && validEra && isStageUnlocked(progress,requested.cityId,requested.era)) startStage=requested;
  else routeNotice=validCity && validEra ? 'locked' : 'invalid';
}
function newMission(cityId,era) {
  return createGame(cityId,era,{progress,allowedTypes:getAvailableBlueprints(progress,era)});
}
function stageName(cityId,era) {
  return `${CITY_BY_ID[cityId].name[lang]} · ${eraText(era,lang).name}`;
}
function stageNumber(cityId,era) { return CITIES.findIndex(city=>city.id===cityId)*ERAS.length+era+1; }
function followingStage(cityId,era) {
  return era<5 ? {cityId,era:era+1} : CITIES[CITIES.findIndex(c=>c.id===cityId)+1] ? {cityId:CITIES[CITIES.findIndex(c=>c.id===cityId)+1].id,era:0} : null;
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
let speed = 1;
let paused = false;
let soundOn = false;
let audioContext = null;
let selectedSlot = null;
let hoverSlot = null;
let pendingType = null;
let statusOverride = '';
let snapshot = '';
let dialogMode='', cityTarget='', eraTarget=0, pickerCity=game.cityId, galleryFocus=0;
let lastFrame = performance.now();
const tutorialKey='ramparts-tutorial-v1';
let tutorial=null;
let offerTutorial=!readLocal(tutorialKey);
let lastIncome=0;
let incomeUntil=0;
let lastClock=-1;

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
  if (statusOverride === 'locked') return L('This blueprint is locked for this stage. Open Locked blueprints to see its requirement.','本关暂不能建造此工事。展开「待解锁工事」可查看条件。');
  if (statusOverride === 'poor') return L('Defeat enemies to earn more funds.','军资不足，先迎击来敌获取军资。');
  if (statusOverride === 'tower') return L('Defense selected. You can upgrade or sell it.','已选中工事，可加固或拆除。');
  if (statusOverride === 'site') return L('Site selected. Choose a defense to build.','已选中空地，请选择要建造的工事。');
  if (statusOverride === 'type' && pendingType) return L(`Place ${getEra().units[pendingType]} on a + site.`,`已选${getEra().units[pendingType]}，请点战场上的加号。`);
  if (statusOverride === 'audio') return L('Sound is unavailable in this browser.','当前浏览器无法启用音效。');
  return getMessage(game,lang);
}

function announce(key = '') {
  statusOverride = key;
  setText('sr-status',liveMessage());
}

function selectSlot(id) {
  if (terminal() || paused || (tutorial && id!==lessonSite())) return;
  const tower = towerAt(id);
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
  if (terminal() || paused || (tutorial && type!==lessonType())) return;
  if (!game.allowedTypes.includes(type)) { announce('locked'); }
  else if (game.gold < TYPES[type].cost) announce('poor');
  else if (selectedSlot !== null && !towerAt(selectedSlot)) {
    if (build(game,selectedSlot,type)) { pendingType = null; announce(); signal('build'); }
  } else if (pendingType === type) {
    pendingType = null; announce();
  } else {
    selectedSlot = null; pendingType = type; announce('type'); signal('pick');
  }
  updateUI();
}

function beginDefense() {
  if (paused || dialog.open || (tutorial && tutorial.step!=='start')) return;
  if (startCampaign(game)) { announce(); signal('start'); updateUI(); }
}

function togglePause() {
  if (terminal() || dialog.open || tutorial?.step==='complete') return;
  paused = !paused;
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
  try { history.replaceState(null,'',url); } catch { /* Standalone file URLs may restrict URL updates. */ }
}

function hasProgress() {
  return !terminal() && (game.phase !== 'build' || game.towers.length > 0 || game.gold !== game.stage.startGold);
}

function resetGame(cityId=game.cityId,era=game.era) {
  if(!isStageUnlocked(progress,cityId,era)) return;
  game=newMission(cityId,era);
  runId=createRunId(); victory=null; routeNotice=''; pickerCity=cityId;
  lastIncome=incomeUntil=0; lastClock=-1;
  selectedSlot = hoverSlot = pendingType = null;
  speed = 1; paused = false; snapshot = '';
  rebuildSlots();
  updateAddress();
  announce(); updateUI();
  renderer.draw(game,{lang});
}

function openDialog(title,content,mode) {
  dialogMode = mode;
  setText('dialog-title',title);
  $('dialog-body').innerHTML = content;
  if (!dialog.open) dialog.showModal();
}

function showGallery(focus = game.era) {
  galleryFocus = focus;
  const cards = ERAS.map((unused,i) => {
    const era = getEra(i);
    const alt = L(`${era.name} fortress artwork`,`${era.name}时期城防概念画`);
    return `<article class="gallery-card ${i === focus ? 'focus-era' : ''}"><div class="gallery-art" role="img" aria-label="${alt}" style="background-image:url('${atlasURL}'); background-position:${(i%3)*50}% ${Math.floor(i/3)*100}%"></div><div class="gallery-copy"><h3>${era.name}</h3><p>${era.fort}</p></div></article>`;
  }).join('');
  const intro = L('Each fortress belongs to one historical era. Defend the city in that era to open its next stage.','每种城防对应一个历史时代。守住该时代的城市，即可开启下一关。');
  openDialog(L('Fortress atlas','历代城防图鉴'), `<p class="dialog-intro">${intro}</p><div class="gallery">${cards}</div>${atlas.complete && !atlas.naturalWidth ? '' : `<button class="art-link text-btn" type="button" data-open-art>${L('View the complete illustration','查看完整城防概念图')} ↗</button>`}`, 'gallery');
}

function showFullArt() {
  const alt = L('Fortress designs from Prehistory, Shang–Zhou, Qin–Han, Tang–Song, Ming–Qing and the Modern era, in reading order.','上排为远古、商周、秦汉，下排为唐宋、明清、现代的城防概念图。');
  openDialog(L('Fortresses through the ages','历代城防概念图'),`<img class="full-atlas" src="${atlasURL}" alt="${alt}"><button type="button" class="art-link text-btn" data-back-gallery>← ${L('Back to the atlas','返回图鉴')}</button>`,'full-art');
}

function showHelp() {
  const tips=[
    [L('Build along the road.','沿路布防。'),L('Select a + site, then choose a defense. You can also pick a defense first and tap a site to place it.','点战场上的加号，再选工事。也可以先选工事，再点空地。')],
    [L('Hold the road.','守住道路。'),L('Garrisons field infantry to block enemies. Cavalry camps send a mounted guard with a longer interception reach. Select a camp to see its troop count, health and respawn time.','步兵营派守军堵路，骑营派出拦截距离更远的骑兵。点选营地可查看人数、生命和重整时间。')],
    [L('Combine effects.','组合火力。'),L('Watchtowers hit single targets and heavy towers hit groups. Fire keeps damaging a target after impact. Frost slows the enemy so nearby defenses can attack for longer. Drums increase the attack speed of nearby ranged towers.','哨塔单攻，重塔群攻。火攻塔命中后造成持续伤害，寒雾塔减速，让敌军在火力范围内停留更久。战鼓提高邻近远攻塔的攻击速度。')],
    [L('Read a defense.','查看属性。'),L('Open the Defense guide to compare all twelve types. Select a built defense to see its range on the map and the exact changes from its next upgrade.','打开工事图鉴可比较十二类工事。选择已建工事即可查看地图上的作用范围和下一级的具体变化。')],
    [L('Start the defense.','迎击敌军。'),L('Start once after placing your first defenses. Enemies keep arriving. Each defeat credits funds immediately, and you can build, upgrade, or sell while they march.','布防后点击一次「开始守城」，敌人会持续抵达。每次击杀立即获得军资，战斗中可以继续建造、加固和拆除。')],
    [L('Defend through six eras.','跨时代守关。'),L('Each city has six separate era stages. Defeat the final attackers with the gate intact to unlock the next stage. Clear its modern stage to open the next city.','每座城市有六个独立时代关卡。守到最后一批来敌离开道路，且城防大于零，即可开启下一关。打通现代关后，解锁下一座城市。')]
  ];
  const keys=L('Keys: Space to pause, N to start the defense, 1–9, 0, Q and W to pick defenses, + / − for speed, Esc to cancel.','键盘操作：空格暂停或继续，N 开始守城，1–9、0、Q、W 选择工事，+ / − 调速，Esc 取消选择。');
  openDialog(L('How to play','守城玩法'), `<ol class="help-list">${tips.map(([heading,body])=>`<li><strong>${heading}</strong> ${body}</li>`).join('')}</ol><p class="hotkeys">${keys}</p><button type="button" class="main-btn lesson-replay" id="tutorial-replay">${L('Replay the interactive tutorial','重玩互动教学')}</button>`,'help');
}

const thumbnails = new Map();

function stageRequirement(cityId,era) {
  const prerequisite=getStageProgress(progress,cityId,era).prerequisite;
  if(!prerequisite) return '';
  const name=stageName(prerequisite.cityId,prerequisite.era);
  return L(`Clear ${name}`,`需通关${name}`);
}

function showCities(cityId=pickerCity) {
  pickerCity=Object.hasOwn(CITY_BY_ID,cityId) ? cityId : game.cityId;
  const cards=CITIES.map(city=>{
    const open=isStageUnlocked(progress,city.id,0), selected=city.id===pickerCity;
    const victories=ERAS.filter((_,i)=>getStageProgress(progress,city.id,i).cleared).length;
    const tag=open ? L(`${victories}/6 cleared`,`已守住 ${victories}/6`) : stageRequirement(city.id,0);
    return `<button type="button" class="mission-card ${selected?'current':''} ${open?'':'locked-city'}" data-city="${city.id}" aria-pressed="${selected}" ${open?'':'disabled'}><span class="mission-art">${thumbnails.has(city.id)?`<img src="${thumbnails.get(city.id)}" alt="">`:`<canvas data-preview="${city.id}" aria-hidden="true"></canvas>`}</span><span class="mission-copy"><strong>${city.name[lang]}</strong><span>${open?'':icon('lock')}${tag}</span></span></button>`;
  }).join('');
  const rows=ERAS.map((_,i)=>{
    const stage=getStageProgress(progress,pickerCity,i), current=pickerCity===game.cityId && game.era===i;
    const scenario=getStage(pickerCity,i);
    const strength=L(`${scenario.arrivals.length} attackers · ${timeLabel(scenario.duration)}`,`${scenario.arrivals.length} 名来敌 · ${timeLabel(scenario.duration)}`);
    const status=!stage.unlocked ? stageRequirement(pickerCity,i) : stage.cleared ? (stage.legacy&&!stage.victories ? L('Cleared · legacy record','已通关 · 旧版记录') : L(`Cleared · best gate ${stage.bestLives}`,`已通关 · 最佳城防 ${stage.bestLives}`)) : current ? L('Current stage','当前关卡') : L('Ready to defend','可挑战');
    return `<button type="button" class="stage-choice ${current?'current':''}" data-stage-city="${pickerCity}" data-stage-era="${i}" ${stage.unlocked?'':'disabled'}><strong>${getEra(i).name}</strong><span>${strength}</span><span>${stage.unlocked?'':icon('lock')}${status}</span></button>`;
  }).join('');
  const city=CITY_BY_ID[pickerCity];
  openDialog(L('Campaign','守城战役'),`<div class="mission-grid">${cards}</div><div class="stage-picker-title"><h3>${city.name[lang]}</h3><span>${city.tagline[lang]}</span></div><div class="stage-choices">${rows}</div>`,'cities');
  for(const preview of dialog.querySelectorAll('[data-preview]')) {
    const painter=createRenderer(preview);
    painter.draw(createGame(preview.dataset.preview,0),{showRange:false,lang});
    thumbnails.set(preview.dataset.preview,preview.toDataURL('image/webp',.72)); painter.destroy();
  }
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
  if (mode === 'sell') {
    const tower = towerAt(selectedSlot);
    if (!tower) return;
    const name = getEra().units[tower.type], funds = getOptions(game,selectedSlot).sellValue;
    title=L('Sell this defense?','拆除这座工事？'); detail=L(`Sell ${name} for ${funds} funds and reopen this site.`,`拆除${name}可收回 ${funds} 军资，地块可重新建造。`);
    keep=L('Keep defense','保留工事'); action=L('Sell','拆除');
  } else {
    title=mode === 'home' ? L('Return to the home page?','返回首页？') : mode === 'city' ? L(`Move to ${stageName(cityTarget,eraTarget)}?`,`转战${stageName(cityTarget,eraTarget)}？`) : L('Restart this mission?','重新开始战役？');
    detail=L('Your current defenses, funds, and mission progress will reset. Cleared stages and blueprints stay unlocked.','当前工事、军资和本场进度将重置。已通关记录和工事图纸仍会保留。');
    keep=L('Keep playing','继续本场'); action=mode === 'home' ? L('Return home','返回首页') : mode === 'city' ? L('Enter stage','进入关卡') : L('Restart','重新开始');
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
    return `<details class="guide-entry" data-guide-type="${type}"><summary>${unitIcon(type)}<span><strong>${getEra().units[type]}</strong><small>${shortDescription(type)}</small></span><kbd>${buildKeys[i].toUpperCase()}</kbd></summary><p>${role.desc}</p>${hint ? `<p class="lock-detail">${icon('lock')} ${hint}</p>` : ''}${statsList(stats)}</details>`;
  }).join('');
  const intro=L('Base level 1 values for the current era. Select a defense to see all attributes.','下表为当前时代一级工事的基础数值。展开工事可查看所有属性。');
  openDialog(L('Defense guide','工事图鉴'),`<p class="dialog-intro">${intro}</p><div class="guide-entries">${cards}</div>`,'defenses');
}

function groupLabel(group) {
  return ({troops:L('Troop camps','驻军营地'),towers:L('Towers','防御塔'),support:L('Support','辅助工事')})[group];
}

function renderBuild(tower, options, era) {
  $('tower-options').hidden = !tower;
  $('build-options').hidden = Boolean(tower);
  $('catalog-bar').hidden = Boolean(tower);
  $('build-preview').hidden = Boolean(tower) || !pendingType;
  $('find-site').hidden = !pendingType;
  $('slot').value = selectedSlot === null ? '' : String(selectedSlot);
  if (!tower) {
    for(const group of buildGroups) $('group-'+group.id).parentElement.hidden=!group.types.some(type=>game.allowedTypes.includes(type));
    const lockedCount=typeOrder.filter(type=>!game.allowedTypes.includes(type)).length;
    $('locked-blueprints').hidden=!lockedCount || Boolean(tutorial);
    setText('locked-label',L(`Locked blueprints (${lockedCount})`,`待解锁工事（${lockedCount}）`));
    setText('panel-title',L('Build defenses','营造工事'));
    setText('panel-desc', pendingType ? L('Tap a + site on the road to place it.','点击沿路的加号，安放已选工事。') : selectedSlot === null ? L('Pick a defense, then an empty site.','选好工事，再点战场上的空地。') : L(`Site ${selectedSlot+1} · Choose a defense.`,`第 ${selectedSlot+1} 号空地 · 选择工事即可建造。`));
    for (const type of typeOrder) {
      const card = $('build-options').querySelector(`[data-build="${type}"]`);
      const name=era.units[type], cost=options.build[type], desc=shortDescription(type);
      const locked=!game.allowedTypes.includes(type);
      const group=buildGroups.find(group=>group.types.includes(type));
      const container=locked ? $('locked-list') : $('cards-'+group.id);
      if(card.parentElement!==container) container.append(card);
      const rows=statRows(game,type,1,selectedSlot,lang);
      const metric=locked ? unlockHint(type) : cardAttribute(rows,type);
      card.disabled = locked || terminal() || paused || game.gold < cost || Boolean(tutorial && type!==lessonType());
      card.classList.toggle('is-locked',locked);
      card.classList.toggle('selected',pendingType === type);
      card.setAttribute('aria-pressed',String(pendingType === type));
      card.setAttribute('aria-label',L(`Build ${name}, ${desc}, ${metric}, ${cost} funds`,`建造${name}，${desc}，${metric}，${cost} 军资`));
      card.title=locked ? metric : typeText(type,lang).desc;
      setText(`type-${type}`,name); setText(`role-${type}`,locked ? typeText(type,lang).name : desc); setText(`metric-${type}`,metric);
    }
    if (pendingType) {
      const rows=statRows(game,pendingType,1,selectedSlot,lang);
      const preview=$('build-preview');
      const key=[lang,game.era,pendingType,...rows.map(row=>row.value)].join('|');
      if (preview.dataset.signature !== key) {
        preview.dataset.signature=key;
        preview.innerHTML=`<h3>${era.units[pendingType]}</h3><p>${typeText(pendingType,lang).desc}</p>${statsList(rows)}`;
      }
    }
  } else {
    const role=typeText(tower.type,lang);
    setText('panel-title',L('Manage defense','工事管理'));
    setText('panel-desc',L(`Site ${selectedSlot+1} · ${role.name}`,`第 ${selectedSlot+1} 号地块 · ${role.name}`));
    const node=$('tower-options');
    const current=statRows(game,tower.type,tower.level,tower.slotId,lang);
    const next=options.upgradeCost === null ? null : statRows(game,tower.type,tower.level+1,tower.slotId,lang);
    const sig=[lang,tower.slotId,tower.type,tower.level,game.era,options.upgradeCost,options.sellValue,...current.map(row=>row.value),...(next || []).map(row=>row.value)].join('|');
    if (node.dataset.signature !== sig) {
      node.dataset.signature=sig;
      const up=options.upgradeCost === null ? L('Fully upgraded','已加固至最高级') : L(`Upgrade · ${options.upgradeCost}`,`加固 · ${options.upgradeCost} 军资`);
      const refund=L(`Sell · ${options.sellValue} funds`,`拆除 · 回收 ${options.sellValue} 军资`);
      node.innerHTML=`<div class="building">${unitIcon(tower.type)}<div><h3>${era.units[tower.type]}</h3><strong class="level">${L(`Level ${tower.level}`,`${tower.level} 级工事`)}</strong></div></div><p>${role.desc}</p>${next ? `<div class="upgrade-legend">${L(`Current → Level ${tower.level+1}`,`当前 → ${tower.level+1} 级`)}</div>` : ''}${statsList(current,next)}<div class="tower-actions"><button id="upgrade" class="main-btn">${icon('up')}${up}</button><button id="sell" class="sell-btn">${refund}</button></div>`;
    }
    $('upgrade').disabled=Boolean(tutorial) || options.upgradeCost === null || game.gold < options.upgradeCost || terminal() || paused;
    $('sell').disabled=Boolean(tutorial) || terminal() || paused;
  }
  for (const option of $('slot').options) {
    if (!option.value) { option.textContent=L('Select a site','选择地块'); continue; }
    const id=Number(option.value), at=towerAt(id);
    const label=L(`${id+1} · ${at ? era.units[at.type] : 'Empty'}`,`${id+1} 号 · ${at ? era.units[at.type] : '空地'}`);
    if (option.textContent !== label) option.textContent=label;
  }
}


function setLabel(id,text,title=false) {
  $(id).setAttribute('aria-label',text);
  if (title) $(id).title=text;
}

function soundLabel() {
  setLabel('sound',soundOn ? L('Mute sound','关闭音效') : L('Turn sound on','开启音效'),true);
}

function refreshLanguage() {
  document.documentElement.lang=L('en','zh-Hans');
  document.title=L('Ramparts of China','九州城防');
  const labels = [
    ['brand-title','Ramparts of China','九州城防'],['guide-label','Defense guide','工事图鉴'],['find-site-label','Go to the map','前往布防'],['nav-atlas','Fortress atlas','城防图鉴'],['nav-help','How to play','玩法'],
    ['cities-label','Campaign','战役'],['scout-label','Field notes','地形简报'],['health-label','Gate','城防'],['gold-label','Funds','军资'],['kills-label','Defeated','击退'],
    ['eras-title','City stages','城池关卡'],['view-atlas','View atlas','查看图鉴'],['fort-label','Current fortress','当前城防'],['site-label','Site','建造点'],['overlay-replay','Replay stage','重打本关'],['route-campaign','View campaign','查看战役']
  ];
  for (const [id,en,zh] of labels) setText(id,L(en,zh));
  for (const [id,en,zh] of [
    ['game-nav','Game navigation','游戏导航'],['battle-heading','Campaign status','战役状态'],['battlefield','Battlefield','战场'],
    ['battle','Battlefield. Select a plus sign or use the build site menu.','战场。选择带加号的建造点，也可以使用建造点菜单。'],['build-options','Available defenses','工事选择'],
    ['era-track','Six historical eras','六个历史时代'],['home-link','Ramparts of China home','九州城防首页'],
    ['help-open','How to play','玩法'],['codex-open','Fortress atlas','城防图鉴'],['restart','Restart mission','重新开始战役'],['dialog-close','Close','关闭']
  ]) setLabel(id,L(en,zh),['help-open','codex-open','restart','dialog-close'].includes(id));
  $('speed').title=L('Change game speed','切换游戏速度');
  $('home-link').href=`./index.html?lang=${lang}`;
  for (const id of ['language','dialog-language']) {
    setText(id,L('中文','English'));
    $(id).lang=L('zh-Hans','en');
    setLabel(id,L('切换到中文','Switch to English'),true);
  }
  for (const group of buildGroups) setText(`group-${group.id}`,groupLabel(group.id));
  soundLabel();
  const nodes=$('era-track').children;
  for (let i=0;i<nodes.length;i++) {
    const name=getEra(i).name, btn=nodes[i].firstElementChild;
    btn.textContent=name;
    btn.setAttribute('aria-label',L(`View ${name} fortress in atlas`,`查看${name}时代城防图鉴`));
  }
  const previousMode=dialog.open && dialogMode;
  if (previousMode === 'gallery') showGallery(galleryFocus);
  else if (previousMode === 'full-art') showFullArt();
  else if (previousMode === 'help') showHelp();
  else if (previousMode === 'defenses') {
    const opened=[...dialog.querySelectorAll('details[open]')].map(entry=>entry.dataset.guideType);
    showDefenseGuide();
    for (const type of opened) dialog.querySelector(`[data-guide-type="${type}"]`).open=true;
  }
  else if (previousMode === 'cities') showCities();
  else if (previousMode) confirmAction(previousMode);
  snapshot='';
  updateUI();
  setText('sr-status',liveMessage());
}

function timeLabel(seconds) {
  const whole=Math.max(0,Math.ceil(seconds));
  return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0');
}

function renderClock() {
  const progress=eraProgress(game), remaining=Math.ceil(progress.remaining);
  const key=[lang,game.cityId,game.era,game.phase,remaining].join('|');
  if(key===lastClock) return;
  lastClock=key;
  let text;
  if(terminal()) text=game.phase==='won' ? L('Stage cleared.','本关已守住。') : L('The city gate fell.','城门已失守。');
  else if(game.phase==='build') text=L(`${game.totalEnemies} attackers are approaching this stage.`,`本关将有 ${game.totalEnemies} 名敌军来袭。`);
  else if(remaining===0) text=L('All attackers have entered. Hold the gate.','敌军已全部入场，守住城门。');
  else text=L(`Final arrival in ${timeLabel(remaining)}.`,`最后的来敌将在 ${timeLabel(remaining)} 后抵达。`);
  setText('next-era-info',text);
  $('era-clock').value=progress.fraction;
  setLabel('era-clock',L('Enemy arrival progress','敌军抵达进度'));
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
  const saved=tutorial?.saved || {game,speed,paused,selectedSlot,hoverSlot,pendingType,statusOverride,lastIncome};
  tutorial={saved,step:'pick-first',payout:0};
  game=createGame('jinzhou',0,{allowedTypes:['archer','barracks']});
  // One real bounty makes the second structure affordable in this practice scenario.
  game.gold=TYPES.archer.cost+TYPES.barracks.cost-1;
  selectedSlot=hoverSlot=pendingType=null;
  speed=1; paused=false; statusOverride=''; snapshot=''; lastIncome=incomeUntil=0; lastClock=-1;
  offerTutorial=false;
  rebuildSlots(); updateUI(); renderer.draw(game,{lang});
  $('tutorial-card').scrollIntoView({block:'nearest',behavior:'instant'});
}

function finishTutorial(completed=false) {
  if(tutorial) {
    const saved=tutorial.saved;
    game=saved.game; speed=saved.speed; paused=saved.paused;
    selectedSlot=saved.selectedSlot; pendingType=saved.pendingType; hoverSlot=saved.hoverSlot;
    statusOverride=saved.statusOverride; lastIncome=saved.lastIncome; incomeUntil=0;
    tutorial=null;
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
  card.hidden=!(tutorial || (offerTutorial && game.phase==='build' && !game.towers.length));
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
    start:[L('Let the enemy enter','开始守城'),L('The tower is ready. Start once and enemies will keep coming while you build.','塔已就绪。点击开始，敌人会持续入场，你仍可随时建造。'),L('Start defense','开始守城')],
    earn:[L('Watch your tower fire','观察第一次击杀'),L('The first raider is approaching. Watch the funds counter when your tower defeats it.','第一个敌人正在接近。留意塔击败它时军资的变化。'),''],
    'pick-second':[L('Spend your first bounty','使用第一笔赏金'),L(`You earned +${tutorial?.payout || 0} funds. Build ${camp} to block the road. Practice runs at half speed while you place it.`,`刚才的击杀获得 +${tutorial?.payout || 0} 军资。现在可以建「${camp}」派步兵拦路。练习暂缓为半速，方便布防。`),L(`Select ${camp}`,`选择${camp}`)],
    'place-second':[L('Add a garrison during combat','战斗中增派步兵'),L('Tap the second marked site while enemies are moving. Its guards will take up positions on the road.','趁敌军行进时点第二处标记地块，守军会自动走到路上拦截。'),L('Build at site 2','在 2 号地建造')],
    complete:[L('Reinforcements deployed','增援已到位'),L(`You built a second defense during combat with your kill income. Your ${nextCityName} mission is ready.`,`你已用击杀收益在战斗中建成第二座工事。现在可以回到${nextCityName}战役。`),L(`Return to ${nextCityName}`,`返回${nextCityName}`)],
    retry:[L('Try the training again','再试一次'),L('The practice gate fell. Your city mission is waiting where you left it.','练习城门已失守。正式战役保留在进入教学前的位置。'),L('Retry tutorial','重新练习')]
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

function updateUI() {
  syncTutorial();
  renderClock();
  const signature=[lang,tutorial?.step,offerTutorial,game.cityId,game.era,game.phase,game.gold,game.lives,game.kills,game.towers.length,selectedSlot,towerAt(selectedSlot)?.level,pendingType,paused,speed,statusOverride].join('|');
  if(snapshot === signature) return;
  snapshot=signature;
  const era=getEra(), options=getOptions(game,selectedSlot), over=terminal(), won=game.phase==='won';
  const status=paused ? L('Paused','已暂停') : over ? won ? L('Defended','已守住') : L('Fallen','已失守') : game.phase==='wave' ? L('In battle','交战中') : L('Preparing','整备中');
  setText('force-title',L('Enemy force','敌情'));
  setText('force-total',L(`${game.totalEnemies} attackers`,`共 ${game.totalEnemies} 人`));
  setText('force-arrival',L(`Last arrival ${timeLabel(game.campaignDuration)}`,`末队抵达 ${timeLabel(game.campaignDuration)}`));
  const enemyNames={raider:L('Raiders','步兵'),runner:L('Runners','快兵'),brute:L('Brutes','重兵'),captain:L('Captains','领队')};
  const composition=Object.entries(game.stage.counts).filter(([,count])=>count>0).map(([kind,count])=>`${enemyNames[kind]} ${count}`);
  setText('force-types',composition.join(' · '));
  setText('scout-road',game.map.tagline[lang]);setText('scout-tactic',game.map.tactic[lang]);
  const position=stageNumber(game.cityId,game.era);
  setText('stage-label',L(`Stage ${position} / ${stageCount} · ${era.name}`,`第 ${position} / ${stageCount} 关 · ${era.name}`));
  const next=followingStage(game.cityId,game.era);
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
  for(const [id,label,value] of [['lives',L('Gate health','城防'),game.lives],['gold',L('Funds','军资'),game.gold],['kills',L('Enemies defeated','击退敌军'),game.kills]]) {
    $(id).parentElement.title=`${label} · ${value}`;
    $(id).parentElement.setAttribute('aria-label',`${label} ${value}`);
  }
  setText('map-status',status); $('map-wrap').classList.toggle('in-wave',game.phase==='wave');
  setText('status-line',liveMessage()); setText('era-context',L(era.name,`${era.name}时期`));setText('fort-name',era.fort);
  $('fort-thumb').style.backgroundPosition=`${(game.era%3)*50}% ${Math.floor(game.era/3)*100}%`;
  setLabel('fort-thumb',L(`View ${era.fort} artwork`,`查看${era.name}时期${era.fort}概念画`));
  $('start').hidden=game.phase!=='build';
  $('start').disabled=paused || Boolean(tutorial && tutorial.step!=='start');
  $('start').lastElementChild.textContent=L('Start defense','开始守城');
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
    setText('overlay-title',over ? won ? (getNextStage(progress) ? L('Stage cleared','守城胜利'):L('Campaign complete','战役通关')) : L('The gate has fallen','关城失守') : L('Paused','已暂停'));
    setText('overlay-detail',over ? L(`${stageName(game.cityId,game.era)} · ${game.kills} defeated · Gate ${game.lives}/${game.maxLives}`,`${stageName(game.cityId,game.era)} · 击退 ${game.kills} 人 · 城防 ${game.lives}/${game.maxLives}`) : L('The battle is on hold.','战场与守军正在等候你的号令。'));
    $('stage-result').hidden=!won || !victory;
    if(won && victory) {
      const stage=getStageProgress(progress,game.cityId,game.era);
      const prizes=victory.blueprints.map(id=>typeText(id,lang).name).join(L(', ','、'));
      const stars='★'.repeat(stage.stars)+'☆'.repeat(3-stage.stars);
      const benefit=prizes ? L(`New blueprint · ${prizes}`,`新图纸 · ${prizes}`) : '';
      setText('stage-result',`${stars} · ${L(`Best gate ${stage.bestLives}`,`最佳城防 ${stage.bestLives}`)}${benefit ? '\n'+benefit : ''}`);
    }
    setText('overlay-button',won ? following ? L(`Next · ${stageName(following.cityId,following.era)}`,`下一关 · ${stageName(following.cityId,following.era)}`) : L('View campaign','查看战役') : over ? L('Try again','再战一局') : L('Resume battle','继续战斗'));
    $('overlay-replay').hidden=!won;
    $('overlay-icon').setAttribute('href',over?'#i-gate':'#i-pause');
  }
  [...$('era-track').children].forEach((li,i)=>{
    const stage=getStageProgress(progress,game.cityId,i), btn=li.firstElementChild;
    li.className=i===game.era?'current':stage.cleared?'past':stage.unlocked?'open':'locked';
    if(i===game.era) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current');
    const status=!stage.unlocked ? stageRequirement(game.cityId,i) : stage.cleared ? L('Cleared','已通关') : L('Available','可挑战');
    btn.title=`${getEra(i).name} · ${status}`;
    btn.setAttribute('aria-label',btn.title); btn.disabled=!stage.unlocked || Boolean(tutorial);
  });
  renderBuild(towerAt(selectedSlot),options,era);
}

function rebuildSlots() {
  $('slot').replaceChildren(new Option('',''));
  for (const slot of game.map.slots) $('slot').add(new Option('',String(slot.id)));
}

$('build-options').innerHTML=buildGroups.map(group=>`<section class="defense-group group-${group.id}" aria-labelledby="group-${group.id}"><h3 id="group-${group.id}"></h3><div class="card-grid" id="cards-${group.id}">${group.types.map(type=>`<button type="button" data-build="${type}" class="build-card" aria-keyshortcuts="${buildKeys[typeOrder.indexOf(type)].toUpperCase()}">${unitIcon(type)}<span class="build-copy"><strong id="type-${type}"></strong><small id="role-${type}"></small><span class="card-metric" id="metric-${type}"></span></span><span class="cost">${icon('coin')}${TYPES[type].cost}</span></button>`).join('')}</div></section>`).join('');
$('build-options').insertAdjacentHTML('beforeend',`<details id="locked-blueprints" class="blueprint-fold"><summary>${icon('lock')}<span id="locked-label"></span></summary><div id="locked-list" class="locked-list"></div></details>`);
$('era-track').innerHTML=ERAS.map((_,i)=>`<li><button type="button" class="era-node" data-era="${i}"></button></li>`).join('');
rebuildSlots();
$('slot').addEventListener('change',()=>selectSlot($('slot').value===''?null:Number($('slot').value)));
$('build-options').addEventListener('click',event=>{
  const button=event.target.closest('[data-build]');if(button)chooseType(button.dataset.build);
});
$('tower-options').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.id==='upgrade' && upgrade(game,selectedSlot)){announce();signal('build');updateUI();}
  else if(button?.id==='sell')confirmAction('sell');
});
$('defense-guide').addEventListener('click',showDefenseGuide);
$('find-site').addEventListener('click',()=>canvas.scrollIntoView({block:'center',behavior:'instant'}));
$('tutorial-action').addEventListener('click',advanceTutorial);
$('tutorial-skip').addEventListener('click',()=>finishTutorial(false));
$('start').addEventListener('click',beginDefense);
$('pause').addEventListener('click',togglePause);
$('speed').addEventListener('click',()=>changeSpeed());
$('restart').addEventListener('click',()=>hasProgress()?confirmAction('restart'):resetGame());
$('overlay-button').addEventListener('click',()=>{
  if(game.phase==='won'){const next=followingStage(game.cityId,game.era);if(next)resetGame(next.cityId,next.era);else showCities(game.cityId);}
  else if(terminal()) resetGame();else togglePause();
});
$('overlay-replay').addEventListener('click',()=>resetGame());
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
$('cities-open').addEventListener('click',()=>showCities(game.cityId));
$('route-campaign').addEventListener('click',()=>showCities(game.cityId));
$('fort-thumb').style.backgroundImage=`url("${atlasURL}")`;
$('fort-thumb').addEventListener('click',()=>showGallery());
$('codex-open').addEventListener('click',()=>showGallery());
$('era-details').addEventListener('click',()=>showGallery());
$('era-track').addEventListener('click',event=>{const btn=event.target.closest('[data-era]');if(btn&&!btn.disabled)requestStage(game.cityId,Number(btn.dataset.era));});
$('help-open').addEventListener('click',showHelp);
$('dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
  if(event.target.closest('#tutorial-replay')) { dialog.close(); startTutorial(); return; }
  if(event.target===dialog || event.target.closest('[data-cancel]')) {dialog.close();return;}
  if(event.target.closest('[data-open-art]')) {showFullArt();return;}
  if(event.target.closest('[data-back-gallery]')){showGallery(galleryFocus);return;}
  const cityButton=event.target.closest('[data-city]');
  if(cityButton && !cityButton.disabled) {
    showCities(cityButton.dataset.city);
    dialog.querySelector(`[data-city="${cityButton.dataset.city}"]`)?.focus();
    return;
  }
  const stageButton=event.target.closest('[data-stage-city]');
  if(stageButton && !stageButton.disabled){requestStage(stageButton.dataset.stageCity,Number(stageButton.dataset.stageEra));return;}
  if(!event.target.closest('[data-confirm]'))return;
  const mode=dialogMode;dialog.close();
  if(mode==='restart')resetGame();
  else if(mode==='city')resetGame(cityTarget,eraTarget);
  else if(mode==='home')location.assign($('home-link').href);
  else if(mode==='sell' && sell(game,selectedSlot)){announce();signal('pick');updateUI();}
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  hoverSlot = renderer.slotAt(event.clientX,event.clientY)?.id ?? null;
  canvas.style.cursor = hoverSlot === null || paused || terminal() ? 'default' : 'pointer';
});
canvas.addEventListener('pointerleave', () => { hoverSlot = null; });
canvas.addEventListener('click', event => {
  const slot = renderer.slotAt(event.clientX,event.clientY);
  if (slot) selectSlot(slot.id);
  else if (!tutorial && !terminal() && !paused) { selectedSlot = pendingType = null; announce(''); updateUI(); }
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || dialog.open || /SELECT|INPUT|TEXTAREA/.test(event.target.tagName)) return;
  const k = event.key.toLowerCase();
  if (k === ' ' && event.target.closest('button,a')) return;
  if (k === ' ') { event.preventDefault(); togglePause(); }
  else if (k === 'n') beginDefense();
  else if (buildKeys.includes(k)) chooseType(typeOrder[buildKeys.indexOf(k)]);
  else if (k === '+' || k === '=') changeSpeed();
  else if (k === '-') changeSpeed(-1);
  else if (k === 'escape' && !tutorial) { pendingType = selectedSlot = null; announce(''); updateUI(); }
});

function frame(now) {
  const dt = Math.min(.1, Math.max(0,(now-lastFrame)/1000));
  lastFrame = now;
  if (!paused && !dialog.open && !document.hidden && game.phase === 'wave') {
    const before=game.phase, beforeEra=game.era, beforeGold=game.gold;
    if (tutorial?.step!=='complete') tick(game,dt*speed);
    if (game.gold>beforeGold) showIncome(game.gold-beforeGold);
    if (beforeEra!==game.era) { statusOverride=''; signal('era'); }
    if (game.phase !== before) {
      statusOverride = '';
      signal(game.phase === 'lost' ? 'lost' : 'era');
      if(!tutorial && game.phase==='won' && !victory) {
        const earned=new Set(getUnlockedBlueprints(progress));
        progress=saveProgress(recordVictory(progress,game.cityId,game.era,game.lives,runId));
        victory={blueprints:getUnlockedBlueprints(progress).filter(type=>!earned.has(type))};
      }
      setText('sr-status',getMessage(game,lang));
    }
    updateUI();
  }
  const range=pendingType ? getStats(game,pendingType,1,hoverSlot ?? selectedSlot).range : undefined;
  $('income-pop').hidden=!lastIncome || now>incomeUntil;
  const guidedSlot=tutorial && pendingType ? lessonSite() : null;
  renderer.draw(game,{ selectedSlot:guidedSlot ?? selectedSlot, hoverSlot:guidedSlot ?? hoverSlot, showRange:true, previewType:pendingType, range, lang });
  requestAnimationFrame(frame);
}

window.addEventListener('storage',event=>{
  if(event.key && event.key!==LEGACY_PROGRESS_KEY && !event.key.startsWith(PROGRESS_PREFIX)) return;
  progress=loadProgress();
  const active=tutorial?.saved.game || game;
  active.allowedTypes=getAvailableBlueprints(progress,active.era);
  snapshot='';
  if(dialog.open && dialogMode==='cities') showCities();
  updateUI();
});
updateAddress();
refreshLanguage();
if(params.get('tutorial')==='1') startTutorial();
requestAnimationFrame(frame);
