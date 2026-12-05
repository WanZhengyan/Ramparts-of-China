import { CITIES, CITY_BY_ID, ERAS, TYPES, eraProgress, eraText, typeText, getMessage, statRows, getStats, createGame, startCampaign, build, upgrade, sell, tick, getOptions } from './engine.mjs';
import { createRenderer } from './renderer.mjs';

const $ = id => document.getElementById(id);
const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const unitIcon = type => `<span class="unit-icon"><svg aria-hidden="true"><use href="#i-${type}"/></svg></span>`;
const typeOrder = ['archer','artillery','barracks','fire','frost','drum','stable'];
const buildGroups = [
  { id:'troops', types:['barracks','stable'] },
  { id:'towers', types:['archer','artillery','fire','frost'] },
  { id:'support', types:['drum'] }
];
const params = new URLSearchParams(location.search);
const localeKey = 'ramparts-lang';
const clearKey = 'ramparts-cleared';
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
  stable:L('Mounted patrol','骑兵截击')
})[type];
let clearedCities;
try { const value = JSON.parse(readLocal(clearKey)); clearedCities = new Set(Array.isArray(value) ? value.filter(id => Object.hasOwn(CITY_BY_ID,id)) : []); }
catch { clearedCities = new Set(); }
const speeds = [1, 2, 4];
const atlasURL = './assets/fortress-eras.webp';
const atlas = new Image();
atlas.src = atlasURL;
const canvas = $('battle');
const renderer = createRenderer(canvas);
const dialog = $('dialog');

let game = createGame(Object.hasOwn(CITY_BY_ID,params.get('city')) ? params.get('city') : CITIES[0].id);
let speed = 1;
let paused = false;
let soundOn = false;
let audioContext = null;
let selectedSlot = null;
let hoverSlot = null;
let pendingType = null;
let statusOverride = '';
let snapshot = '';
let dialogMode = '', cityTarget = '', galleryFocus = 0;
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
  if (game.gold < TYPES[type].cost) announce('poor');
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
  url.searchParams.set('lang',lang);
  try { history.replaceState(null,'',url); } catch { /* Standalone file URLs may restrict URL updates. */ }
}

function hasProgress() {
  return !terminal() && (game.phase !== 'build' || game.towers.length > 0 || game.gold !== createGame(game.cityId).gold);
}

function resetGame(cityId = game.cityId) {
  game = createGame(cityId);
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
  const intro = L('Time advances the eras as enemies keep coming. Your fortress, towers, and garrison evolve together.','战斗期间，时间推进，时代自动更迭。关城、工事和守军一起升级。');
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
    [L('Read a defense.','查看属性。'),L('Open the Defense guide to compare all seven types. Select a built defense to see its range on the map and the exact changes from its next upgrade.','打开工事图鉴可比较七类工事。选择已建工事即可查看地图上的作用范围和下一级的具体变化。')],
    [L('Start the defense.','迎击敌军。'),L('Start once after placing your first defenses. Enemies keep arriving. Each defeat credits funds immediately, and you can build, upgrade, or sell while they march.','布防后点击一次「开始守城」，敌人会持续抵达。每次击杀立即获得军资，战斗中可以继续建造、加固和拆除。')],
    [L('Defend through six eras.','跨时代守关。'),L('The era clock advances your defenses and repairs the gate during combat. Defend the city until the last attackers have left the road.','时代进度走满后，关城会在战斗中自动升级并修复。守到最后一批来敌离开道路，且城防仍大于零，即可获胜。')]
  ];
  const keys=L('Keys: Space to pause, N to start the defense, 1–7 to pick a defense, + / − for speed, Esc to cancel.','键盘操作：空格暂停或继续，N 开始守城，1–7 选工事，+ / − 调速，Esc 取消选择。');
  openDialog(L('How to play','守城玩法'), `<ol class="help-list">${tips.map(([heading,body])=>`<li><strong>${heading}</strong> ${body}</li>`).join('')}</ol><p class="hotkeys">${keys}</p><button type="button" class="main-btn lesson-replay" id="tutorial-replay">${L('Replay the interactive tutorial','重玩互动教学')}</button>`,'help');
}

const thumbnails = new Map();
function showCities() {
  const cards = CITIES.map(city => {
    const current = city.id === game.cityId;
    const tag = clearedCities.has(city.id) ? L('Cleared ✓','已守住 ✓') : current ? L('Current','当前') : '';
    return `<button class="mission-card${current ? ' current' : ''}" data-city="${city.id}" aria-current="${current}"><span class="mission-art">${thumbnails.has(city.id) ? `<img src="${thumbnails.get(city.id)}" alt="">` : `<canvas data-preview="${city.id}" aria-hidden="true"></canvas>`}</span><span class="mission-copy"><strong>${city.name[lang]}</strong>${tag ? `<small>${tag}</small>` : ''}<span>${city.tagline[lang]}</span></span></button>`;
  }).join('');
  openDialog(L('Choose a city','选择城池'),`<p class="dialog-intro">${L('Every city has its own road and building sites. Defend it through a continuous assault spanning six eras.','六座城各有自己的道路和建造点，每场战役都要在持续进攻中守过六个时代。')}</p><div class="mission-grid">${cards}</div>`,'cities');
  for (const preview of dialog.querySelectorAll('[data-preview]')) {
    const painter = createRenderer(preview);
    painter.draw(createGame(preview.dataset.preview),{showRange:false,lang});
    thumbnails.set(preview.dataset.preview,preview.toDataURL('image/webp',.72));
    painter.destroy();
  }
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
    title=mode === 'home' ? L('Return to the home page?','返回首页？') : mode === 'city' ? L(`Move to ${CITY_BY_ID[cityTarget].name[lang]}?`,`转战${CITY_BY_ID[cityTarget].name[lang]}？`) : L('Restart this mission?','重新开始战役？');
    detail=L('Your current defenses, funds, and mission progress will reset. Cleared cities stay on record.','当前工事、军资和本场进度将重置。已守住的城市仍会保留记录。');
    keep=L('Keep playing','继续本场'); action=mode === 'home' ? L('Return home','返回首页') : mode === 'city' ? L('Change city','转战新城') : L('Restart','重新开始');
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
  return L(`${value('drumPercent')} · radius ${value('range')}`,`${value('drumPercent')} · 半径 ${value('range')}`);
}

function showDefenseGuide() {
  const cards = typeOrder.map((type,i) => {
    const role=typeText(type,lang), stats=statRows(game,type,1,null,lang);
    return `<details class="guide-entry" data-guide-type="${type}"><summary>${unitIcon(type)}<span><strong>${getEra().units[type]}</strong><small>${shortDescription(type)}</small></span><kbd>${i+1}</kbd></summary><p>${role.desc}</p>${statsList(stats)}</details>`;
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
    setText('panel-title',L('Build defenses','营造工事'));
    setText('panel-desc', pendingType ? L('Tap a + site on the road to place it.','点击沿路的加号，安放已选工事。') : selectedSlot === null ? L('Pick a defense, then an empty site.','选好工事，再点战场上的空地。') : L(`Site ${selectedSlot+1} · Choose a defense.`,`第 ${selectedSlot+1} 号空地 · 选择工事即可建造。`));
    for (const type of typeOrder) {
      const card = $('build-options').querySelector(`[data-build="${type}"]`);
      const name=era.units[type], cost=options.build[type], desc=shortDescription(type);
      const rows=statRows(game,type,1,selectedSlot,lang);
      const metric=cardAttribute(rows,type);
      card.disabled = terminal() || paused || game.gold < cost || Boolean(tutorial && type!==lessonType());
      card.classList.toggle('selected',pendingType === type);
      card.setAttribute('aria-pressed',String(pendingType === type));
      card.setAttribute('aria-label',L(`Build ${name}, ${desc}, ${metric}, ${cost} funds`,`建造${name}，${desc}，${metric}，${cost} 军资`));
      card.title=typeText(type,lang).desc;
      setText(`type-${type}`,name); setText(`role-${type}`,desc); setText(`metric-${type}`,metric);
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

function nextCity() {
  return CITIES[CITIES.findIndex(city=>city.id === game.cityId)+1];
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
    ['cities-label','Cities','城池'],['scout-label','Field notes','地形简报'],['health-label','Gate','城防'],['gold-label','Funds','军资'],['kills-label','Defeated','击退'],
    ['eras-title','Era progression','时代进程'],['view-atlas','View atlas','查看图鉴'],['fort-label','Current fortress','当前城防'],['site-label','Site','建造点'],['overlay-replay','Replay city','重守本城']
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
  const finale=game.era===ERAS.length-1;
  let text;
  if(terminal()) text=game.phase==='won' ? L('The city is secure.','城池已守住。') : L('The city gate fell.','城门已失守。');
  else if(game.phase==='build') text=L('The era clock starts with the defense.','开始守城后，时代进度自动推进。');
  else if(finale && remaining===0) text=L('All attackers have entered. Hold the gate.','敌军已全部入场，守住城门。');
  else if(finale) text=L(`Final enemy arrives in ${timeLabel(remaining)}.`,`最后的来敌将在 ${timeLabel(remaining)} 后抵达。`);
  else { const next=getEra(game.era+1).name; text=L(`${next} in ${timeLabel(remaining)}.`,`${timeLabel(remaining)} 后进入${next}。`); }
  setText('next-era-info',text);
  $('era-clock').value=progress.fraction;
  setLabel('era-clock',L('Era progress','时代进度'));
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
  game=createGame('jinzhou');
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
  setText('scout-road',game.map.tagline[lang]);setText('scout-tactic',game.map.tactic[lang]);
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
    const next=nextCity();
    setText('overlay-title',over ? won ? L(`${cityName()} defended`,`${cityName()}大捷`):L('The gate has fallen','关城失守') : L('Paused','已暂停'));
    setText('overlay-detail',over ? L(`${era.name} · ${game.kills} defeated · ${game.lives} gate health`,`${era.name} · 击退 ${game.kills} 人 · 剩余城防 ${game.lives}`) : L('The battle is on hold.','战场与守军正在等候你的号令。'));
    setText('overlay-button',won ? next ? L(`Next: ${next.name[lang]}`,`下一城：${next.name[lang]}`) : L('Choose a city','选择城池') : over ? L('Try again','再战一局') : L('Resume battle','继续战斗'));
    $('overlay-replay').hidden=!won;
    $('overlay-icon').setAttribute('href',over?'#i-gate':'#i-pause');
  }
  [...$('era-track').children].forEach((li,i)=>{
    li.className=i===game.era?'current':i<game.era?'past':'';
    if(i===game.era) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current');
  });
  renderBuild(towerAt(selectedSlot),options,era);
}

function rebuildSlots() {
  $('slot').replaceChildren(new Option('',''));
  for (const slot of game.map.slots) $('slot').add(new Option('',String(slot.id)));
}

$('build-options').innerHTML=buildGroups.map(group=>`<section class="defense-group group-${group.id}" aria-labelledby="group-${group.id}"><h3 id="group-${group.id}"></h3><div class="card-grid">${group.types.map(type=>`<button type="button" data-build="${type}" class="build-card" aria-keyshortcuts="${typeOrder.indexOf(type)+1}">${unitIcon(type)}<span class="build-copy"><strong id="type-${type}"></strong><small id="role-${type}"></small><span class="card-metric" id="metric-${type}"></span></span><span class="cost">${icon('coin')}${TYPES[type].cost}</span></button>`).join('')}</div></section>`).join('');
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
  if(game.phase==='won'){ const next=nextCity(); if(next)resetGame(next.id);else showCities(); }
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
$('cities-open').addEventListener('click',showCities);
$('fort-thumb').style.backgroundImage=`url("${atlasURL}")`;
$('fort-thumb').addEventListener('click',()=>showGallery());
$('codex-open').addEventListener('click',()=>showGallery());
$('era-details').addEventListener('click',()=>showGallery());
$('era-track').addEventListener('click',event=>{const btn=event.target.closest('[data-era]');if(btn)showGallery(Number(btn.dataset.era));});
$('help-open').addEventListener('click',showHelp);
$('dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
  if(event.target.closest('#tutorial-replay')) { dialog.close(); startTutorial(); return; }
  if(event.target===dialog || event.target.closest('[data-cancel]')) {dialog.close();return;}
  if(event.target.closest('[data-open-art]')) {showFullArt();return;}
  if(event.target.closest('[data-back-gallery]')){showGallery(galleryFocus);return;}
  const cityButton=event.target.closest('[data-city]');
  if(cityButton){
    cityTarget=cityButton.dataset.city;
    if(cityTarget===game.cityId && !terminal()) {dialog.close();return;}
    if(hasProgress()){confirmAction('city');return;}
    dialog.close();resetGame(cityTarget);return;
  }
  if(!event.target.closest('[data-confirm]'))return;
  const mode=dialogMode;dialog.close();
  if(mode==='restart')resetGame();
  else if(mode==='city')resetGame(cityTarget);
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
  else if (/^[1-7]$/.test(k)) chooseType(typeOrder[Number(k)-1]);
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
      if (!tutorial && game.phase === 'won') { clearedCities.add(game.cityId); writeLocal(clearKey,JSON.stringify([...clearedCities])); }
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

refreshLanguage();
if(params.get('tutorial')==='1') startTutorial();
requestAnimationFrame(frame);
