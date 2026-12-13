import test from 'node:test';
import assert from 'node:assert/strict';
import {CITIES, TYPES} from '../src/engine.mjs';
import {getBlueprintRequirement, ERA_COUNT} from '../src/campaign.mjs';
import {paintTowerPortrait} from '../src/renderer.mjs';
import {paintFortPortrait} from '../src/models.mjs';

// The vector fallback projects the same faces as the browser rasterizer. Compare
// projections instead of screenshots so these checks require no canvas package.
function capture(){
  let vertices=0,checksum=0,saves=0;
  const c={
    save(){saves++;},restore(){assert.ok(--saves>=0);},
    createRadialGradient(){return {addColorStop(){}};},
    createLinearGradient(){return {addColorStop(){}};}
  };
  for(const op of ['setTransform','scale','rotate','translate','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','arc','ellipse','fillRect']){
    c[op]=(...args)=>{
      for(const val of args){
        if(typeof val==='boolean')continue;
        assert.ok(Number.isFinite(val),'Invalid coordinate in '+op);
        checksum=Math.imul(checksum,31)+Math.round(val*1000)|0;
      }
      if(op==='lineTo')vertices++;
    };
  }
  for(const op of ['beginPath','closePath','stroke','fill','clip'])c[op]=()=>{};
  return {
    dataset:{},getContext:()=>c,
    result(){assert.equal(saves,0);assert.ok(vertices>20);return checksum;}
  };
}

test('each defense has distinct upgrade geometry and rotates on the same canvas',()=>{
  for(const type of Object.keys(TYPES)){
    const age=Math.max(getBlueprintRequirement(type).minEra,3);
    const levels=new Set();
    for(let level=1;level<=3;level++){
      const portrait=capture();
      paintTowerPortrait(portrait,type,age,level);
      const initial=portrait.result();
      levels.add(initial);
      paintTowerPortrait(portrait,type,age,level);
      assert.equal(portrait.result(),initial,'unchanged portraits skip redraw');
      const rotated=capture();
      paintTowerPortrait(rotated,type,age,level,Math.PI*.5);
      assert.notEqual(initial,rotated.result(),type+' rotates');
      paintTowerPortrait(portrait,type,age,level,Math.PI*.5);
      assert.notEqual(portrait.result(),initial,'angle invalidates the previous frame');
    }
    assert.equal(levels.size,3,type+' upgrades');
  }
});

test('all city portraits project valid geometry in every era',()=>{
  for(const city of CITIES){
    const shapes=new Set();
    for(let era=0;era<ERA_COUNT;era++){
      const canvas=capture();
      paintFortPortrait(canvas,city.id,era,Math.PI*.75);
      shapes.add(canvas.result());
    }
    assert.equal(shapes.size,ERA_COUNT,city.id);
  }
});
