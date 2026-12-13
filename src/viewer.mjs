// A read-only turntable shared by the blueprint catalog and the city atlas.
// The campaign's selected era, inventory and save are deliberately independent.
import {CITIES, TYPES, eraText, typeText} from './engine.mjs';
import {ERA_COUNT, getBlueprintRequirement} from './campaign.mjs';
import {paintTowerPortrait} from './renderer.mjs';
import {paintFortPortrait} from './models.mjs';

const stops=24;
const isTower=id=>Object.hasOwn(TYPES,id);
const cityFor=id=>CITIES.find(c=>c.id===id);
const minAge=id=>isTower(id)?getBlueprintRequirement(id).minEra:0;

export function createModelViewer(language){
  const byId=id=>document.getElementById('model-'+id);
  const panel=byId('viewer'),canvas=byId('canvas'),model=byId('kind'),age=byId('age');
  const tier=byId('levels'),levels=[...tier.querySelectorAll('button')];
  const left=byId('left'),right=byId('right');
  let level=2,stop=0,drag=null;
  const L=(en,zh)=>language()==='zh'?zh:en;

  function remember(){
    const url=new URL(location.href),q=url.searchParams;
    for(const key of ['model','level','age'])q.delete(key);
    if(panel.open){
      q.set('model',model.value);q.set('age',age.value);
      if(isTower(model.value))q.set('level',level);
    }
    try {history.replaceState(null,'',url);} catch { /* Embedded preview. */ }
  }
  function draw(){
    const key=model.value,i=Number(age.value),angle=stop*Math.PI*2/stops;
    if(isTower(key))paintTowerPortrait(canvas,key,i,level,angle,1.5);
    else paintFortPortrait(canvas,key,i,angle);
    canvas.setAttribute('aria-valuenow',String(stop*360/stops));
    canvas.setAttribute('aria-valuetext',stop*360/stops+'°');
    byId('dial').style.setProperty('--angle',stop*360/stops+'deg');
  }
  function update(){
    const key=model.value,lang=language(),tower=isTower(key);
    const minimum=minAge(key);
    for(const option of age.options)option.disabled=Number(option.value)<minimum;
    if(Number(age.value)<minimum)age.value=String(minimum);
    const era=eraText(Number(age.value),lang);
    byId('name').textContent=tower?era.units[key]:era.fort;
    byId('subtitle').textContent=era.name+'  ·  '+(tower?typeText(key,lang).name:cityFor(key).name[lang]);
    tier.hidden=!tower;
    levels.forEach((button,index)=>button.setAttribute('aria-pressed',String(level===index+1)));
    draw();
    remember();
  }
  function turn(to){
    stop=(to%stops+stops)%stops;draw();
  }
  left.onclick=()=>turn(stop-1);
  right.onclick=()=>turn(stop+1);
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowDown')turn(stop-1);
    else if(e.key==='ArrowRight'||e.key==='ArrowUp')turn(stop+1);
    else if(e.key==='Home')turn(0);
    else if(e.key==='End')turn(stops-1);
    else return;
    e.preventDefault();
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,initial:stop,step:Math.max(10,canvas.clientWidth/stops)};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId)turn(drag.initial+Math.round((e.clientX-drag.x)/drag.step));
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  model.onchange=age.onchange=update;
  levels.forEach((b,i)=>{b.onclick=()=>{level=i+1;update();};});
  panel.addEventListener('close',remember);
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
  });

  return function open(id,period,lvl=2){
    if(!isTower(id)&&!cityFor(id))return;
    const lang=language();
    level=[1,2,3].includes(lvl)?lvl:2;
    stop=0;
    const towers=document.createElement('optgroup'),walls=document.createElement('optgroup');
    towers.label=L('Defenses','防御建筑');walls.label=L('City walls','城寨');
    for(const key of Object.keys(TYPES))towers.append(new Option(typeText(key,lang).name,key));
    for(const city of CITIES)walls.append(new Option(city.name[lang],city.id));
    model.replaceChildren(towers,walls);
    model.value=id;
    age.replaceChildren(...Array.from({length:ERA_COUNT},(_,i)=>new Option(eraText(i,lang).name,String(i))));
    age.value=String(Number.isInteger(period)&&period>=0&&period<ERA_COUNT?period:minAge(id));
    for(const [node,en,zh] of [
      [model,'Building or city','建筑或城市'],[age,'Era','时代'],[tier,'Upgrade level','建筑等级'],
      [left,'Turn left','向左旋转'],[right,'Turn right','向右旋转'],[canvas,'Viewing angle','查看角度'],
      [byId('close'),'Close viewer','关闭模型预览']
    ])node.setAttribute('aria-label',L(en,zh));
    byId('hint').textContent=L('Drag to rotate','左右拖动旋转');
    byId('rank').textContent=L('Level','等级');
    panel.showModal();
    update();
  };
}
