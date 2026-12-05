import { ERAS, TYPES, SLOTS, TOTAL_WAVES, createGame, startWave, advanceEra, build, upgrade, sell, tick, getOptions } from './engine.mjs';
import { createRenderer } from './renderer.mjs';

const $ = id => document.getElementById(id);
const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const unitIcon = type => `<span class="unit-icon"><svg aria-hidden="true"><use href="#i-${type}"/></svg></span>`;
const typeOrder = ['archer', 'artillery', 'barracks'];
const shortDescription = { archer: '快速单攻', artillery: '范围攻击', barracks: '守军拦截' };
const speeds = [1, 2, 4];
const atlasURL = './assets/fortress-eras.webp';
const atlas = new Image();
atlas.src = atlasURL;
const canvas = $('battle');
const renderer = createRenderer(canvas);
const dialog = $('dialog');

let game = createGame();
let speed = 1;
let paused = false;
let soundOn = false;
let audioContext = null;
let selectedSlot = null;
let hoverSlot = null;
let pendingType = null;
let statusOverride = '';
let snapshot = '';
let dialogMode = '';
let lastFrame = performance.now();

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
  if (event === 'wave') { tone(294,.13); tone(392,.23,.13); }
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

function announce(text) {
  statusOverride = text;
  setText('sr-status', text);
}

function selectSlot(id) {
  if (terminal() || paused) return;
  const tower = towerAt(id);
  if (id !== null && pendingType && !tower) {
    const type = pendingType;
    selectedSlot = id;
    if (build(game, id, type)) {
      pendingType = null;
      announce(game.message);
      signal('build');
    } else {
      announce('军资不足，先迎击来敌获取军资。');
    }
  } else {
    selectedSlot = id;
    pendingType = null;
    announce(id === null ? '' : tower ? '已选中工事，可加固或拆除。' : '已选中空地，请选择要建造的工事。');
    if (id !== null) signal('pick');
  }
  updateUI();
}

function chooseType(type) {
  if (terminal() || paused) return;
  if (game.gold < TYPES[type].cost) {
    announce('军资不足，先迎击来敌获取军资。');
  } else if (selectedSlot !== null && !towerAt(selectedSlot)) {
    if (build(game, selectedSlot, type)) {
      pendingType = null;
      announce(game.message);
      signal('build');
    }
  } else if (pendingType === type) {
    pendingType = null;
    announce('');
  } else {
    selectedSlot = null;
    pendingType = type;
    announce(`已选${ERAS[game.era].units[type]}，请点战场上的加号。`);
    signal('pick');
  }
  updateUI();
}

function beginWave() {
  if (paused || dialog.open) return;
  const era = game.era;
  if (startWave(game)) {
    announce(game.message);
    signal(game.era === era ? 'wave' : 'era');
    updateUI();
  }
}

function togglePause() {
  if (terminal() || dialog.open) return;
  paused = !paused;
  updateUI();
}

function changeSpeed(direction = 1) {
  speed = speeds[(speeds.indexOf(speed) + direction + speeds.length) % speeds.length];
  updateUI();
}

function resetGame() {
  game = createGame();
  selectedSlot = hoverSlot = pendingType = null;
  speed = 1;
  paused = false;
  announce('');
  updateUI();
}

function openDialog(title, content, mode) {
  dialogMode = mode;
  setText('dialog-title', title);
  $('dialog-body').innerHTML = content;
  if (!dialog.open) dialog.showModal();
}

function showGallery(focus = game.era) {
  const cards = ERAS.map((era, i) => {
    const column = (i % 3) * 50, row = Math.floor(i / 3) * 100;
    return `<article class="gallery-card ${i === focus ? 'focus-era' : ''}"><div class="gallery-art" role="img" aria-label="${era.name}时期城防概念画" style="background-image:url('${atlasURL}'); background-position:${column}% ${row}%"></div><div class="gallery-copy"><h3>${era.name}</h3><p>${era.fort}</p></div></article>`;
  }).join('');
  openDialog('历代城防图鉴', `<p class="dialog-intro">每守住两波，就能推进一个时代。关城、工事和守军随时代一起升级。</p><div class="gallery">${cards}</div>${atlas.complete && !atlas.naturalWidth ? '' : `<button class="art-link text-btn" type="button" data-open-art>查看完整城防概念图 ↗</button>`}`, 'gallery');
}

function showHelp() {
  openDialog('守城玩法', `<ol class="help-list"><li><strong>沿路布防。</strong>点战场上的加号，再选工事。也可以先选工事，再点空地。</li><li><strong>搭配三类工事。</strong>哨塔适合打单个敌人，重塔能同时击中多个敌人。兵营派守军堵路，给附近的塔争取时间。</li><li><strong>迎击敌军。</strong>点「迎击」开始下一波。消灭敌人获得军资，战斗中也可以建造、加固和拆除。</li><li><strong>跨时代守关。</strong>每守住两波可推进时代，修复城门、强化全军。守完十二波且城防仍大于零，即获胜。</li></ol><p class="hotkeys">键盘操作 · 空格暂停或继续，N 迎击，1 / 2 / 3 选工事，+ / − 调速，Esc 取消选择。</p>`, 'help');
}

function confirmAction(mode) {
  if (mode === 'restart') {
    openDialog('重新开始战役？', '<p class="confirm-detail">本场的工事、军资和时代进度将重置。</p><div class="dialog-actions"><button class="small-control" data-cancel>继续本场</button><button class="main-btn" data-confirm>重新开始</button></div>', mode);
  } else {
    const tower = towerAt(selectedSlot);
    if (!tower) return;
    openDialog('拆除这座工事？', `<p class="confirm-detail">拆除${ERAS[game.era].units[tower.type]}可收回 ${getOptions(game, selectedSlot).sellValue} 军资，地块可重新建造。</p><div class="dialog-actions"><button class="small-control" data-cancel>保留工事</button><button class="main-btn" data-confirm>拆除</button></div>`, mode);
  }
  dialog.querySelector('[data-cancel]').focus();
}

function renderBuild(tower, options, era) {
  const showTower = Boolean(tower);
  $('tower-options').hidden = !showTower;
  $('build-options').hidden = showTower;
  $('command-panel').classList.toggle('with-tower', showTower);
  $('slot').value = selectedSlot === null ? '' : String(selectedSlot);
  if (!tower) {
    setText('panel-title', '营造工事');
    setText('panel-desc', pendingType ? '点击沿路的加号，安放已选工事。' : selectedSlot === null ? '选好工事，再点战场上的空地。' : `第 ${selectedSlot + 1} 号空地 · 选择工事即可建造。`);
    for (const type of typeOrder) {
      const card = $('build-options').querySelector(`[data-build="${type}"]`);
      card.disabled = terminal() || paused || game.gold < options.build[type];
      card.classList.toggle('selected', pendingType === type);
      card.setAttribute('aria-pressed', String(pendingType === type));
      card.setAttribute('aria-label', `建造${era.units[type]}，${shortDescription[type]}，${options.build[type]} 军资`);
      setText(`type-${type}`, era.units[type]);
    }
  } else {
    setText('panel-title','工事管理');
    setText('panel-desc', `第 ${selectedSlot + 1} 号地块 · ${TYPES[tower.type].name}`);
    const node = $('tower-options');
    const sig = [tower.slotId,tower.type,tower.level,game.era,options.upgradeCost,options.sellValue].join('|');
    if (node.dataset.signature !== sig) {
      node.dataset.signature = sig;
      node.innerHTML = `<div class="building">${unitIcon(tower.type)}<div><h3>${era.units[tower.type]}</h3><strong class="level">${tower.level} 级工事</strong></div></div><p>${TYPES[tower.type].desc}</p><div class="tower-actions"><button id="upgrade" class="main-btn">${icon('up')}${options.upgradeCost === null ? '已加固至最高级' : `加固 · ${options.upgradeCost} 军资`}</button><button id="sell" class="sell-btn">拆除 · 回收 ${options.sellValue} 军资</button></div>`;
    }
    $('upgrade').disabled = options.upgradeCost === null || game.gold < options.upgradeCost || terminal() || paused;
    $('sell').disabled = terminal() || paused;
  }
  for (const option of $('slot').options) {
    if (!option.value) continue;
    const id = Number(option.value);
    const at = towerAt(id);
    const label = `${id + 1} 号 · ${at ? era.units[at.type] : '空地'}`;
    if (option.textContent !== label) option.textContent = label;
  }
}

function updateUI() {
  const signature = [game.era,game.wave,game.phase,game.gold,game.lives,game.kills,game.towers.length,selectedSlot,selectedSlot === null ? '' : towerAt(selectedSlot)?.level,pendingType,paused,speed,statusOverride].join('|');
  if (snapshot === signature) return;
  snapshot = signature;
  const era = ERAS[game.era], options = getOptions(game, selectedSlot), over = terminal();
  setText('gold', String(game.gold));
  setText('lives', String(game.lives));
  setText('wave', `${game.wave} / ${TOTAL_WAVES}`);
  setText('map-status', paused ? '已暂停' : over ? (game.phase === 'won' ? '已守住' : '已失守') : game.phase === 'wave' ? '交战中' : '整备中');
  $('map-wrap').classList.toggle('in-wave', game.phase === 'wave');
  setText('status-line', statusOverride || game.message);
  setText('era-context', `${era.name}时期`);
  setText('fort-name', era.fort);
  $('fort-thumb').style.backgroundPosition = `${(game.era % 3) * 50}% ${Math.floor(game.era / 3) * 100}%`;
  $('fort-thumb').setAttribute('aria-label', `查看${era.name}时期${era.fort}概念画`);
  setText('next-era-info', game.era === ERAS.length-1 ? '已进入现代，守住最后的来敌。' : options.eraReady ? `城防可升级至${ERAS[game.era + 1].name}。` : `守住第 ${(game.era+1)*2} 波可进入${ERAS[game.era+1].name}。`);
  $('advance').hidden = !options.eraReady;
  $('advance').disabled = paused || over;
  if (options.eraReady) $('advance').lastElementChild.textContent = `推进至${ERAS[game.era + 1].name}`;
  $('start').disabled = paused || game.phase !== 'build';
  $('start').lastElementChild.textContent = game.phase === 'wave' ? `第 ${game.wave} 波交战中` : over ? (game.phase === 'won' ? '战役胜利' : '战役结束') : `迎击第 ${game.wave + 1} 波`;
  $('speed').textContent = speed + '×';
  $('speed').setAttribute('aria-label', `游戏速度 ${speed} 倍，点击切换`);
  $('pause').disabled = over;
  $('pause').firstElementChild.firstElementChild.setAttribute('href', paused ? '#i-play' : '#i-pause');
  $('pause').title = paused ? '继续（空格）' : '暂停（空格）';
  $('pause').setAttribute('aria-label', paused ? '继续' : '暂停');
  $('slot').disabled = paused || over;
  const overlay = $('board-overlay');
  overlay.hidden = !paused && !over;
  if (!overlay.hidden) {
    setText('overlay-title', over ? game.phase === 'won' ? '山河关大捷' : '关城失守' : '已暂停');
    setText('overlay-detail', over ? `${era.name} · 第 ${game.wave} 波 · 击退 ${game.kills} 名敌军` : '战场与守军正在等候你的号令。');
    setText('overlay-button', over ? '再战一局' : '继续战斗');
    $('overlay-icon').setAttribute('href', over ? '#i-gate' : '#i-pause');
  }
  [...$('era-track').children].forEach((li,i) => {
    li.className = i === game.era ? 'current' : i < game.era ? 'past' : '';
    if (i === game.era) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current');
  });
  renderBuild(towerAt(selectedSlot), options, era);
}

$('build-options').innerHTML = typeOrder.map(type => `<button type="button" data-build="${type}" class="build-card">${unitIcon(type)}<span class="build-copy"><strong id="type-${type}"></strong><small>${shortDescription[type]}</small></span><span class="cost">${icon('coin')}${TYPES[type].cost}</span></button>`).join('');
$('era-track').innerHTML = ERAS.map((e,i) => `<li><button type="button" class="era-node" data-era="${i}" aria-label="查看${e.name}时代城防图鉴">${e.name}</button></li>`).join('');
for (const slot of SLOTS) $('slot').add(new Option(`${slot.id + 1} 号 · 空地`, String(slot.id)));
$('slot').addEventListener('change', () => selectSlot($('slot').value === '' ? null : Number($('slot').value)));
$('build-options').addEventListener('click', event => {
  const button = event.target.closest('[data-build]');
  if (button) chooseType(button.dataset.build);
});
$('tower-options').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.id === 'upgrade' && upgrade(game, selectedSlot)) {
    announce(game.message); signal('build'); updateUI();
  } else if (button?.id === 'sell') confirmAction('sell');
});
$('start').addEventListener('click', beginWave);
$('advance').addEventListener('click', () => {
  if (advanceEra(game)) { announce(game.message); signal('era'); updateUI(); }
});
$('pause').addEventListener('click', togglePause);
$('speed').addEventListener('click', () => changeSpeed());
$('restart').addEventListener('click', () => confirmAction('restart'));
$('overlay-button').addEventListener('click', () => terminal() ? resetGame() : togglePause());
$('sound').addEventListener('click', async () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!audioContext) audioContext = new Audio();
    await audioContext.resume();
    soundOn = !soundOn;
    $('sound').setAttribute('aria-label',soundOn ? '关闭音效' : '开启音效');
    $('sound').setAttribute('aria-pressed',String(soundOn));
    $('sound').title = soundOn ? '关闭音效' : '开启音效';
    $('sound').querySelector('use').setAttribute('href', soundOn ? '#i-sound' : '#i-mute');
    if (soundOn) signal('pick');
  } catch {
    announce('当前浏览器无法启用音效。'); updateUI();
  }
});
$('fort-thumb').style.backgroundImage = `url("${atlasURL}")`;
$('fort-thumb').addEventListener('click', () => showGallery());
$('codex-open').addEventListener('click', () => showGallery());
$('era-details').addEventListener('click', () => showGallery());
$('era-track').addEventListener('click', event => {
  const button = event.target.closest('[data-era]');
  if (button) showGallery(Number(button.dataset.era));
});
$('help-open').addEventListener('click', showHelp);
$('dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('[data-cancel]')) dialog.close();
  if (event.target.closest('[data-open-art]')) {
    openDialog('历代城防概念图', `<img class="full-atlas" src="${atlasURL}" alt="上排为远古、商周、秦汉，下排为唐宋、明清、现代的关城演变概念图"><button type="button" class="art-link text-btn" data-back-gallery>← 返回图鉴</button>`, 'full-art');
    return;
  }
  if (event.target.closest('[data-back-gallery]')) { showGallery(); return; }
  if (!event.target.closest('[data-confirm]')) return;
  const mode = dialogMode;
  dialog.close();
  if (mode === 'restart') resetGame();
  if (mode === 'sell' && sell(game, selectedSlot)) { announce(game.message); signal('pick'); updateUI(); }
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
  else if (!terminal() && !paused) { selectedSlot = pendingType = null; announce(''); updateUI(); }
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || dialog.open || /SELECT|INPUT|TEXTAREA/.test(event.target.tagName)) return;
  const k = event.key.toLowerCase();
  if (k === ' ' && event.target.closest('button,a')) return;
  if (k === ' ') { event.preventDefault(); togglePause(); }
  else if (k === 'n') beginWave();
  else if (['1','2','3'].includes(k)) chooseType(typeOrder[Number(k)-1]);
  else if (k === '+' || k === '=') changeSpeed();
  else if (k === '-') changeSpeed(-1);
  else if (k === 'escape') { pendingType = selectedSlot = null; announce(''); updateUI(); }
});

function frame(now) {
  const dt = Math.min(.1, Math.max(0,(now-lastFrame)/1000));
  lastFrame = now;
  if (!paused && !dialog.open && !document.hidden && game.phase === 'wave') {
    const before = game.phase;
    tick(game, dt * speed);
    if (game.phase !== before) {
      statusOverride = '';
      signal(game.phase === 'lost' ? 'lost' : 'era');
      setText('sr-status',game.message);
    }
    updateUI();
  }
  renderer.draw(game,{ selectedSlot, hoverSlot, showRange:true, lang:'zh' });
  requestAnimationFrame(frame);
}

updateUI();
requestAnimationFrame(frame);
