import { CITIES } from './cities.mjs';
import { createGame } from './engine.mjs';
import { createRenderer } from './renderer.mjs';

const copy = {
  en: {
    brand: 'Ramparts of China', title: 'Ramparts of China · City tower defense',
    cities: 'Cities', forts: 'City walls', first: 'Start campaign', tutorial: 'Play tutorial', choose: 'Choose a city',
    lead: 'Enemy scouts are on the road. Build a watchtower at the bend and use the coins from each kill to extend your defenses as the siege unfolds.',
    citiesTitle: 'Choose your city', citiesIntro: 'Each city has its own road, building sites and mix of attackers. Pick any battlefield to begin.',
    erasTitle: 'Six eras of city walls', erasIntro: 'As the siege continues, your city advances through six eras. Your timber gate becomes a stone gatehouse and eventually a concrete fort. Your defenses grow stronger with it.',
    erasList: 'Prehistory · Shang–Zhou · Qin–Han · Tang–Song · Ming–Qing · Modern', openArt: 'View the full illustration',
    atlasAlt: 'Six illustrated Chinese gatehouses, from a timber palisade to a modern concrete fort.',
    footer: 'An independent browser game inspired by Chinese cities and architecture.', navigation: 'Navigation',
  },
  zh: {
    brand: '九州城防', title: '九州城防 · 中国城市塔防游戏',
    cities: '城市关卡', forts: '历代城防', first: '开始战役', tutorial: '新手教程', choose: '选择城市',
    lead: '敌军正沿城外的道路逼近。在弯道架起第一座哨塔，用击败敌兵赚来的军资增建工事，一路守到现代。',
    citiesTitle: '选择你要守的城', citiesIntro: '每座城的路线、建造点和敌军阵容各不相同。六关都可以直接开始。',
    erasTitle: '六个时代的城墙', erasIntro: '守城过程中，时代会自动推进。城门从远古木栅变为砖石城楼，最终成为现代堡垒，已有的工事也随之增强。',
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
  document.querySelector('#hero-tutorial').href = missionLink('jinzhou') + '&tutorial=1';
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
