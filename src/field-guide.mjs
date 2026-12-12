import {ERA_COUNT} from './campaign.mjs';
import {eraText, getRegiment, createGame, build, addWard} from './engine.mjs';
import {paintTowerPortrait, paintUnitPortrait} from './renderer.mjs';
import {restoreTowers, siegeAct, WARD_COST} from './siege.mjs';
import {paintSiege} from './siege-art.mjs';

// A single exposed tower and a fresh specialist for each attempt. Use the
// campaign rules for timing, effects and purchases, but never load a save.
function practice(era) {
  const g=createGame('jinzhou',era,{allowedTypes:['archer'],startingGold:200});
  build(g,0,'archer');
  const tower=g.towers[0];
  Object.assign(tower,{x:163,y:64});
  g.gold=WARD_COST;
  g.phase='wave';
  const unit=()=>({id:g.nextId++,kind:'raider',siege:true,x:40,y:64,hp:1});
  g.enemies=[unit()];
  return {
    g,tower,
    start(){
      if(tower.offline||g.enemies[0].aimTime>0||g.siegeFx.length)return;
      g.enemies=[unit()];
      siegeAct(g,g.enemies[0],0,false);
    },
    advance(delta){
      for(let left=delta;left>1e-8;left-=.05){
        const dt=Math.min(.05,left);
        g.time+=dt;
        restoreTowers(g,dt);
        const e=g.enemies[0];
        if(e.aimTime>0)siegeAct(g,e,dt,false);
      }
    }
  };
}

export function createFieldGuide() {
  const $=id=>document.getElementById(id);
  const guide=$('regiments'), select=$('guide-era'), cards=$('guide-cards');
  const board=$('drill'), canvas=$('drill-scene'), ctx=canvas.getContext('2d');
  const attacker=document.createElement('canvas'), defense=document.createElement('canvas');
  const fire=$('drill-start'), ward=$('drill-ward'), reset=$('drill-reset');
  const entry=new URLSearchParams(location.search).get('troops');
  let era=/^[0-6]$/.test(entry)?Number(entry):4;
  let language='en', demo, frame=0, lastTime=0;
  const L=(en,zh)=>language==='zh'?zh:en;
  function render(){
    if(!demo)return;
    const {g,tower:t}=demo,e=g.enemies[0];
    ctx.setTransform(3,0,0,3,0,0);
    ctx.clearRect(0,0,208,94);
    ctx.drawImage(attacker,13,18,54,54);
    ctx.drawImage(defense,124,17,78,54);
    paintSiege(ctx,g,{tower:1.6,unit:1.9});
    const hp=Math.ceil(t.hp-1e-7);
    const shield=t.wardCooldown>0 ? L('Shield in ','护盾恢复 ')+Math.ceil(t.wardCooldown)+'s' : L('Shield ready','护盾就绪');
    const timer=Math.max(0,Math.ceil(5-g.time+t.lastHitAt));
    const action=e.aimTime>0 ? L('Incoming strike','即将受击')
      : g.siegeFx.at(-1)?.kind==='block'?L('Blocked','已抵挡')
      : t.offline?L('Offline','停火中')
      : t.hp>=t.maxHp?L('Ready','待命')
      : timer?L('Repairs in ','开始自愈 ')+timer+'s':L('Repairing','自愈中');
    const line=L('Tower ','塔身 ')+hp+'/100 · '+action+(t.ward?' · '+shield:'');
    if($('drill-state').textContent!==line)$('drill-state').textContent=line;
    fire.disabled=t.offline||e.aimTime>0||g.siegeFx.length>0;
    ward.disabled=t.ward;
    ward.textContent=t.ward?L('Shield fitted','已加装护盾'):L('Fit shield · ','加装护盾 · ')+WARD_COST;
    return e.aimTime>0||g.siegeFx.length||t.hp<t.maxHp||t.wardCooldown>0;
  }
  function run(time){
    frame=0;
    if(!guide.open||!demo||document.hidden)return;
    demo.advance(Math.min(.1,Math.max(0,(time-lastTime)/1000)));
    lastTime=time;
    if(render())frame=requestAnimationFrame(run);
  }
  function resume(){
    if(!frame&&guide.open&&demo&&!document.hidden){
      lastTime=performance.now();
      if(render())frame=requestAnimationFrame(run);
    }
  }
  function restart(){
    cancelAnimationFrame(frame);
    frame=0;
    demo=era>=4?practice(era):null;
    board.hidden=!demo;
    if(!demo)return;
    paintUnitPortrait(attacker,'siege',era);
    paintTowerPortrait(defense,'archer',era,1);
    render();
  }
  function refresh(){
    if(!guide.open)return;
    const list=getRegiment(era,language);
    cards.replaceChildren(...list.map(row=>{
      const item=document.createElement('article');
      const icon=document.createElement('canvas'), title=document.createElement('h4'), note=document.createElement('p');
      icon.setAttribute('aria-hidden','true');
      paintUnitPortrait(icon,row.kind,era);
      title.textContent=row.name;
      note.textContent=row.description;
      item.append(icon,title,note);
      return item;
    }));
    $('guide-hint').textContent=era<4
      ?L('Select Ming–Qing, Modern or Future to try the tower shield.','选择明清、现代或未来，可演练塔身护盾。')
      :L('Stop a charge by blocking, stunning or defeating the attacker.','守军拦截、眩晕或击败敌人，都能打断它的蓄力。');
    if(era>=4){
      $('drill-title').textContent=L('Shield drill','护盾演练')+' · '+list.at(-1).name;
      $('drill-info').textContent=L('Try a hit, then fit a shield and try again. Each tap brings a fresh attacker. Repairs start after 5 seconds without a hit. Practice uses its own funds.',
        '先试一次受击，再装护盾对比。每次派出一名新敌兵，5 秒未受击后开始自愈。演练不消耗战役军资。');
      fire.textContent=L('Test a hit','模拟受击');
      reset.textContent=L('Reset','重置');
    }
    if(!demo||demo.g.era!==era)restart();
    else {render();resume();}
  }
  select.addEventListener('change',()=>{
    era=Number(select.value);
    const url=new URL(location.href);
    url.searchParams.set('troops',era);
    try{history.replaceState(null,'',url);}catch{}
    refresh();
  });
  fire.addEventListener('click',()=>{demo.start();render();resume();});
  ward.addEventListener('click',()=>{addWard(demo.g,0);render();resume();});
  reset.addEventListener('click',restart);
  guide.addEventListener('toggle',()=>{
    if(guide.open)refresh();
    else {cancelAnimationFrame(frame);frame=0;}
  });
  document.addEventListener('visibilitychange',resume);
  return lang=>{
    language=lang;
    select.replaceChildren(...Array.from({length:ERA_COUNT},(_,i)=>new Option(eraText(i,lang).name,i)));
    select.value=String(era);
    select.setAttribute('aria-label',L('Army era','查看时代兵种'));
    refresh();
  };
}
