import { CITIES } from './cities.mjs';
import { createGame } from './engine.mjs';
import { createRenderer } from './renderer.mjs';

const copy = {
  en: {
    brand: 'Ramparts of China', title: 'Ramparts of China · City tower defense',
    cities: 'Cities', forts: 'City walls', first: 'Start campaign', choose: 'Choose a city',
    lead: 'Choose a city and hold its gate for twelve waves. Post guards at a bend, slow the enemy with frost, then set the column ablaze as your fortress advances through six eras.',
    citiesTitle: 'Choose your city', citiesIntro: 'Each city has its own road, building sites and enemy waves. Pick any battlefield to begin.',
    erasTitle: 'Six eras of city walls', erasIntro: 'Wood gives way to rammed earth, brick and concrete. Every two waves, your gate takes a new form and the towers you have built grow stronger.',
    erasList: 'Prehistory · Shang–Zhou · Qin–Han · Tang–Song · Ming–Qing · Modern', openArt: 'View the full illustration',
    atlasAlt: 'Six illustrated Chinese gatehouses, from a timber palisade to a modern concrete fort.',
    footer: 'An independent browser game inspired by Chinese cities and architecture.', navigation: 'Navigation',
  },
  zh: {
    brand: '九州城防', title: '九州城防 · 中国城市塔防游戏',
    cities: '城市关卡', forts: '历代城防', first: '开始战役', choose: '选择城市',
    lead: '选一座城，在弯道派兵拦敌，让寒雾拖慢队伍，再用火攻击退来兵。守住十二波，看城门从远古木寨变为现代堡垒。',
    citiesTitle: '选择你要守的城', citiesIntro: '每座城各有一条进军路线、一组建造点和十二波敌军。六关都可以直接开始。',
    erasTitle: '六个时代的城墙', erasIntro: '从木栅、夯土到砖城和混凝土堡垒，每守过两波，就能进入下一个时代。城门会改变模样，已经建好的工事也会增强。',
    erasList: '远古 · 商周 · 秦汉 · 唐宋 · 明清 · 现代', openArt: '查看完整城防概念图',
    atlasAlt: '六幅中国城防概念图，从远古木栅一直到现代混凝土堡垒。', footer: '一款以中国城市与城防建筑为灵感的独立网页游戏。', navigation: '主导航',
  },
};

const params = new URLSearchParams(location.search);
let saved;
try { saved = localStorage.getItem('ramparts-lang'); } catch { /* Storage is optional. */ }
const explicit = params.get('lang');
let lang = ['en','zh'].includes(explicit) ? explicit : (saved === 'zh' ? 'zh' : 'en');
const languageButton = document.querySelector('#home-lang');
const grid = document.querySelector('#city-grid');
const make = (tag, cls) => Object.assign(document.createElement(tag), {className: cls});
const missionLink = id => `./play.html?city=${encodeURIComponent(id)}&lang=${lang}`;

const cards = CITIES.map(city => {
  const link = make('a', 'city-card');
  link.dataset.city = city.id;
  const preview = make('canvas', 'city-preview');
  preview.width = 1000;
  preview.height = 600;
  preview.setAttribute('aria-hidden', 'true');
  const info = make('div', 'city-info');
  const heading = make('div', 'city-heading');
  const name = document.createElement('h3');
  const region = document.createElement('span');
  const tactic = document.createElement('p');
  heading.append(name, region);
  info.append(heading, tactic);
  link.append(preview, info);
  grid.append(link);
  return {city, link, name, region, tactic, preview, renderer:createRenderer(preview), game:createGame(city.id)};
});

function repaint() {
  for (const card of cards) card.renderer.draw(card.game);
}

function applyLanguage(next, updateURL) {
  lang = next;
  const t = copy[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
  document.title = t.title;
  document.querySelector('meta[name="description"]').content = t.lead;
  document.querySelectorAll('[data-key]').forEach(el => { el.textContent = t[el.dataset.key]; });
  document.querySelector('#home-nav').setAttribute('aria-label', t.navigation);
  document.querySelector('#atlas').alt = t.atlasAlt;
  document.querySelector('#hero-play').setAttribute('href', missionLink('jinzhou'));
  languageButton.textContent = lang === 'en' ? '中文' : 'English';
  languageButton.lang = lang === 'en' ? 'zh-Hans' : 'en';
  languageButton.setAttribute('aria-label', lang === 'en' ? '切换到中文' : 'Switch to English');
  for (const {city, link, name, region, tactic} of cards) {
    name.textContent = city.name[lang];
    region.textContent = city.tagline[lang];
    tactic.textContent = city.tactic[lang];
    link.setAttribute('href', missionLink(city.id));
    link.setAttribute('aria-label', lang === 'en' ? `Play ${city.name.en} · ${city.tagline.en}` : `守卫${city.name.zh} · ${city.tagline.zh}`);
  }
  try { localStorage.setItem('ramparts-lang', lang); } catch { /* File and private sessions can disable storage. */ }
  if (updateURL) {
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    try { history.replaceState(null, '', url); } catch { /* Embedded previews can restrict the history API. */ }
  }
}

languageButton.addEventListener('click', () => applyLanguage(lang === 'en' ? 'zh' : 'en', true));
applyLanguage(lang, false);
repaint();
if ('ResizeObserver' in window) new ResizeObserver(repaint).observe(grid);
else window.addEventListener('resize', repaint);
