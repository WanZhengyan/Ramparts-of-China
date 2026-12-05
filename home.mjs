import { CITIES } from './cities.mjs';
import { createGame, eraText, typeText } from './engine.mjs';
import { getNextStage, getStageProgress, getStageRewards, getUnlockedBlueprints, isStageUnlocked, loadProgress } from './campaign.mjs';
import { createRenderer } from './renderer.mjs';

const copy = {
  en: {
    brand:'Ramparts of China', title:'Ramparts of China · Tower defense campaign',
    cities:'Campaign', forts:'City walls', tutorial:'Play tutorial',
    lead:'Hold the timber gate at Jinzhou with a watchtower and a garrison. Every victory opens another front. Earn blueprints as you fight your way to modern Beijing.',
    citiesTitle:'The road to Beijing', citiesIntro:'Six cities, six eras each. Hold the gate to open the next stage. Select an open era to play or revisit a victory.',
    erasTitle:'Six eras of city walls', erasIntro:'Each era is a separate siege. Defend the gate in one era to enter the next. The strongest fortresses face the toughest attackers.',
    erasList:'Prehistory · Shang–Zhou · Qin–Han · Tang–Song · Ming–Qing · Modern', openArt:'View the full illustration',
    atlasAlt:'Six illustrated Chinese gatehouses, from a timber palisade to a modern concrete fort.',
    footer:'An independent browser game inspired by Chinese cities and architecture.', navigation:'Navigation',
  },
  zh: {
    brand:'九州城防', title:'九州城防 · 城市塔防战役',
    cities:'战役', forts:'历代城防', tutorial:'新手教程',
    lead:'从锦州木寨起步，先靠一座望台和一队守军站稳脚跟。每守住一关，就能继续进军；沿途赢取新工事的图纸，一路打到现代北京。',
    citiesTitle:'从锦州到北京', citiesIntro:'六座城，每城六个时代。守住城门即可解锁下一关，点选已开放的时代可以出战或重玩。',
    erasTitle:'六个时代的城墙', erasIntro:'每个时代都是一场独立的守城战。守住当代城门才能进入下一个时代。从木寨到现代堡垒，来敌也会逐渐变强。',
    erasList:'远古 · 商周 · 秦汉 · 唐宋 · 明清 · 现代', openArt:'查看完整城防概念图',
    atlasAlt:'六幅中国城防概念图，从远古木栅一直到现代混凝土堡垒。', footer:'一款以中国城市与城防建筑为灵感的独立网页游戏。', navigation:'主导航',
  },
};

const params = new URLSearchParams(location.search);
let saved;
try { saved = localStorage.getItem('ramparts-lang'); } catch { /* Storage is optional. */ }
const explicit = params.get('lang');
let lang = ['en','zh'].includes(explicit) ? explicit : (saved === 'zh' ? 'zh' : 'en');
const L = (en,zh) => lang==='zh' ? zh : en;
const languageButton = document.querySelector('#home-lang');
const grid = document.querySelector('#city-grid');
const make = (tag, cls) => Object.assign(document.createElement(tag), {className: cls});
const missionLink = (id,era) => './play.html?' + new URLSearchParams({city:id,era,lang});

const cards = CITIES.map(city => {
  const card = make('article', 'city-card');
  const preview = make('canvas', 'city-preview');
  preview.width = 1000;
  preview.height = 600;
  preview.setAttribute('aria-hidden','true');
  const info=make('div','city-info'), heading=make('div','city-heading');
  const name=document.createElement('h3'), region=document.createElement('span');
  const caption=make('div','chapter-status'), tactic=document.createElement('p'), stages=make('div','chapter-eras');
  heading.append(name,region);
  info.append(heading,caption,tactic,stages);
  card.append(preview,info);
  grid.append(card);
  return {city,card,name,region,caption,tactic,stages,renderer:createRenderer(preview),game:createGame(city.id)};
});

function repaint() {
  for (const entry of cards) entry.renderer.draw(entry.game);
}

function updateCampaign() {
  const progress=loadProgress(), next=getNextStage(progress);
  const mission=next ?? {cityId:CITIES[0].id,era:0};
  const city=CITIES.find(c=>c.id===mission.cityId);
  const play=document.querySelector('#hero-play');
  play.href=missionLink(city.id,mission.era);
  play.textContent=next ? L('Defend '+city.name.en+' · '+eraText(mission.era,'en').name,'守卫'+city.name.zh+' · '+eraText(mission.era,'zh').name) : L('Replay Jinzhou','重守锦州');
  let cleared=0;
  cards.forEach(({city,card,name,region,tactic,caption,stages},index)=>{
    const unlocked=isStageUnlocked(progress,city.id,0);
    card.classList.toggle('locked-chapter',!unlocked);
    name.textContent=city.name[lang];
    region.textContent=city.tagline[lang];
    tactic.textContent=city.tactic[lang];
    let wins=0;
    stages.replaceChildren();
    for(let era=0;era<6;era++) {
      const available=isStageUnlocked(progress,city.id,era), result=getStageProgress(progress,city.id,era);
      if(result.cleared) wins++;
      const chip=make(available?'a':'span','era-chip');
      const label=eraText(era,lang).name;
      const state=result.cleared ? L('Cleared','已通关') : available ? L('Open','可出战') : L('Locked','未解锁');
      chip.textContent=label;
      const rank=result.stars ? '★'.repeat(result.stars) : result.cleared ? '✓' : '';
      if(rank) {
        const badge=make('span','era-rank');
        badge.setAttribute('aria-hidden','true');
        badge.textContent=rank;
        chip.append(badge);
      }
      const record=result.victories ? L(' · Best gate '+result.bestLives+'/15',' · 最佳城防 '+result.bestLives+'/15') : '';
      chip.title=city.name[lang]+' · '+label+' · '+state+record;
      chip.setAttribute('aria-label',chip.title);
      if(available) chip.href=missionLink(city.id,era);
      else chip.setAttribute('aria-disabled','true');
      if(next?.cityId===city.id && next.era===era) chip.classList.add('next-stage');
      stages.append(chip);
    }
    cleared+=wins;
    const previous=CITIES[index-1];
    caption.textContent=unlocked ? L('Chapter '+(index+1)+' · '+wins+'/6 cleared','第 '+(index+1)+' 章 · 已通关 '+wins+'/6') :
      L('Opens after modern '+previous.name.en,'通关'+previous.name.zh+'现代后开放');
  });
  const blueprints=getUnlockedBlueprints(progress);
  const summary=[L(cleared+' / 36 stages cleared','已通关 '+cleared+' / 36 关'),L(blueprints.length+' / 12 blueprints', '已获图纸 '+blueprints.length+' / 12')];
  if(next) {
    const rewards=getStageRewards(next.cityId,next.era).filter(type=>!blueprints.includes(type));
    if(rewards.length) {
      const names=rewards.map(type=>typeText(type,lang).name).join(L(', ','、'));
      summary.push(L('Next victory unlocks '+names,'本关首胜解锁'+names));
    }
  }
  document.querySelector('#campaign-progress').textContent=summary.join(' · ');
}

function applyLanguage(next, updateURL) {
  lang=next;
  const t=copy[lang];
  document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
  document.title=t.title;
  document.querySelector('meta[name="description"]').content=t.lead;
  document.querySelectorAll('[data-key]').forEach(el=>{el.textContent=t[el.dataset.key];});
  document.querySelector('#home-nav').setAttribute('aria-label',t.navigation);
  document.querySelector('#atlas').alt=t.atlasAlt;
  document.querySelector('#hero-tutorial').href=missionLink('jinzhou',0)+'&tutorial=1';
  languageButton.textContent=L('中文','English');
  languageButton.lang=L('zh-Hans','en');
  languageButton.setAttribute('aria-label',L('切换到中文','Switch to English'));
  updateCampaign();
  try {localStorage.setItem('ramparts-lang',lang);} catch { /* Optional. */ }
  if(updateURL){
    const url=new URL(location.href);
    url.searchParams.set('lang',lang);
    try{history.replaceState(null,'',url);}catch{ /* Embedded preview. */ }
  }
}

languageButton.addEventListener('click',()=>applyLanguage(lang==='en'?'zh':'en',true));
window.addEventListener('pageshow',updateCampaign);
window.addEventListener('storage',updateCampaign);
applyLanguage(lang,false);
repaint();
if ('ResizeObserver' in window) new ResizeObserver(repaint).observe(grid);
else window.addEventListener('resize',repaint);
