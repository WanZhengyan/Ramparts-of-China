import test from 'node:test';
import assert from 'node:assert/strict';
import {createCamera,nextView,viewLabel} from '../src/camera.mjs';
import {STAGE_ORDER} from '../src/campaign.mjs';
import {createGame} from '../src/engine.mjs';

const modes=['perspective','low','plan'];
function close(a,b){assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);}

test('camera controls cycle through three bilingual views and tolerate an invalid link',()=>{
  for(const [i,mode] of modes.entries()){
    assert.equal(nextView(mode),modes[(i+1)%3]);
    assert.ok(viewLabel(mode,'en'));
    assert.ok(viewLabel(mode,'zh'));
    assert.notEqual(viewLabel(mode,'en'),viewLabel(mode,'zh'));
  }
  assert.equal(createCamera('unknown').mode,'perspective');
});

test('overhead preserves coordinates and the low angle gives the strongest depth',()=>{
  const [normal,low,plan]=modes.map(createCamera);
  for(let y=0;y<=600;y+=25){
    const p=plan.project(171,y);
    close(p.x,171);close(p.y,y);close(plan.size(y),1);
    assert.equal(plan.pitch(y),undefined);
    assert.ok(low.pitch(y)<normal.pitch(y));
    if(y>0)for(const camera of [low,normal]){
      assert.ok(camera.size(y)>camera.size(y-25));
      assert.ok(camera.pitch(y)>=camera.pitch(y-25));
    }
  }
  const ratio=c=>c.size(600)/c.size(0);
  assert.ok(ratio(low)>ratio(normal)&&ratio(normal)>ratio(plan));
});

test('ground overscan covers the visible valley, including the far corners',()=>{
  for(const camera of modes.map(createCamera)){
    for(let y=camera.skyline;y<=600;y++){
      const left=camera.unproject(0,y),right=camera.unproject(1000,y);
      assert.ok(left.x>=-370&&right.x<=1370);
      assert.ok(left.y>=0&&left.y<=670);
      close(left.x+right.x,1000);
      close(left.y,right.y);
      close(camera.project(left.x,left.y).y,y);
    }
  }
});

test('sites, fortresses and road bends map to their original positions in all views',()=>{
  for(const stage of STAGE_ORDER){
    const {map}=createGame(stage.cityId,stage.era,{seed:39});
    for(const camera of modes.map(createCamera)){
      for(const {x,y} of [...map.slots,...map.exits]){
        const p=camera.project(x,y);
        assert.ok(p.x>40&&p.x<960&&p.y>camera.skyline+20&&p.y<560);
      }
      for(const {x,y} of [...map.slots,...map.exits,...map.roadSegments.flatMap(r=>r.path)]){
        const p=camera.project(x,y),q=camera.unproject(p.x,p.y);
        close(q.x,x);close(q.y,y);
      }
    }
  }
});

test('a projected upright stays vertical and keeps its local width-to-height ratio',()=>{
  for(const camera of modes.map(createCamera)){
    for(const [x,y] of [[30,10],[725,277],[962,573]]){
      const p=camera.project(x,y),{skew,stretch}=camera.upright(x,y);
      const dy=.00001,q=camera.project(x+skew*dy,y+stretch*dy);
      close(q.x,p.x);
      close((q.y-p.y)/dy,p.scale);
    }
  }
});
