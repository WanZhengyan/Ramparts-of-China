import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame} from '../src/engine.mjs';
import {ERA_COUNT,STAGE_ORDER} from '../src/campaign.mjs';
import {paintEraEnvironment,paintEraAnimation,sceneryName} from '../src/scenery.mjs';

// Record geometry in a browser-free drawing context. The same scene must
// survive canvas resizing, repeated previews and mid-battle redraws.
function record() {
  const ops=[],stack=[];
  const c={ops,globalAlpha:1,save(){stack.push(c.globalAlpha);},
    restore(){assert.ok(stack.length);c.globalAlpha=stack.pop();},
    check(){assert.equal(stack.length,0);assert.equal(c.globalAlpha,1);}};
  for(const op of ['beginPath','moveTo','lineTo','quadraticCurveTo','rotate','transform','stroke','fill','closePath','fillRect','translate','scale','ellipse',
    'createLinearGradient','createRadialGradient']) {
    c[op]=(...args)=>{
      if(!args.every(Number.isFinite))assert.fail('Invalid '+op+' position');
      ops.push([op,...args,c.globalAlpha]);
      if(op.endsWith('Gradient'))return {addColorStop(offset,color){ops.push([offset,color]);}};
    };
  }
  return c;
}

function render(map,era){
  const ctx=record();
  const scene={map,art:{seed:42},roadWidth:map.roadWidth,occupied:[],props:[],
    roads:map.roadSegments.map(({path})=>({path,points:path.map(p=>[p.x,p.y])})),
    isWater:(_x,y)=>y>520,allowsLandmark:(_x,y)=>y<510};
  paintEraEnvironment(ctx,scene,era,'land');
  paintEraEnvironment(ctx,scene,era,'lights');
  ctx.check();
  return ctx.ops;
}

test('landscape names and illustration geometry differ across all eras',()=>{
  for(const lang of ['en','zh']) {
    const names=Array.from({length:ERA_COUNT},(_,i)=>sceneryName(i,lang));
    assert.ok(names.every(Boolean));
    assert.equal(new Set(names).size,ERA_COUNT);
  }
  const sameMap=createGame('hangzhou',0).map;
  const scenes=Array.from({length:ERA_COUNT},(_,i)=>JSON.stringify(render(sameMap,i)));
  assert.equal(new Set(scenes).size,ERA_COUNT);
});

test('all scenery redraws are reproducible and leave game geometry and canvas state intact',()=>{
  for(const {cityId,era} of STAGE_ORDER) {
    const map=createGame(cityId,era).map;
    const snapshot=()=>JSON.stringify([map.roadSegments,map.slots,map.gate]);
    const before=snapshot();
    const a=render(map,era),b=render(map,era);
    assert.deepEqual(a,b);
    const frame=t=>{const ctx=record();paintEraAnimation(ctx,map,era,t);ctx.check();return ctx.ops;};
    assert.equal(frame(0).length,0);
    if([0,2,3,6].includes(era))assert.notDeepEqual(frame(1),frame(2));
    assert.equal(snapshot(),before);
  }
});
