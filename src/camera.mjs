// The simulation and saves stay in map coordinates. The camera is a projection
// of a 1000 × 600 ground plane, with a common vanishing point for every lane.
const modes=['perspective','low','plan'];
const storageKey='ramparts-camera';
export function getView(){
  const query=new URLSearchParams(globalThis.location?.search).get('camera');
  if(modes.includes(query))return query;
  try{
    const value=localStorage.getItem(storageKey);
    if(modes.includes(value))return value;
  }catch{/* Storage may be disabled. */}
  return modes[0];
}
export function saveView(mode){
  if(!modes.includes(mode))return;
  try{localStorage.setItem(storageKey,mode);}catch{}
  try{
    const url=new URL(location.href);
    url.searchParams.set('camera',mode);
    history.replaceState(null,'',url);
  }catch{}
}
export function nextView(mode){return modes[(modes.indexOf(mode)+1)%modes.length];}
export function viewLabel(mode,lang='en'){
  const i=modes.indexOf(mode);
  return (lang==='zh'?['透视','低角度','俯视']:['Perspective','Low angle','Overhead'])[i];
}

export function createCamera(mode='perspective'){
  if(!modes.includes(mode))mode='perspective';
  const low=mode==='low',flat=mode==='plan';
  const skyline=flat?0:low?138:88;
  const bottom=flat?600:570;
  const span=bottom-skyline;
  const depth=flat?0:low?.68:.43,near=flat?1:1.034;
  const denominator=y=>1+depth*(1-y/600);
  function project(x,y){
    const inv=1/denominator(y);
    return {x:500+(x-500)*near*inv,y:skyline+span*y/600*inv,scale:near*inv};
  }
  function unproject(x,y){
    const v=(y-skyline)/span;
    const wy=600*v*(1+depth)/(1+v*depth);
    return {x:500+(x-500)*denominator(wy)/near,y:wy};
  }
  // Undo the local foreshortening and shear for upright scenery drawn to
  // the ground cache. The resulting verticals still vary in size with depth.
  function upright(x,y){
    const ratio=span*(1+depth)/(600*near*denominator(y));
    return {skew:-(x-500)*depth/(600*denominator(y)*ratio),stretch:1/ratio};
  }
  // Quantized only for static meshes; never quantize unit motion or picking.
  function pitch(y){
    if(flat)return undefined;
    return (low?.33:.44)+Math.round(Math.max(0,Math.min(1,y/600))*5)*.04;
  }
  function size(y){
    return flat?1:near/denominator(y)*(low?1.18:1.13);
  }
  return {mode,skyline,flat,project,unproject,upright,pitch,size};
}

// Project the continuous ground once per view. Every horizontal row is at
// constant camera depth; its two endpoints determine the whole texture span.
// Upright objects, gameplay overlays and pointer input use the same lens.
export function projectGround(c,plane,lens,margin,scale){
  const w=c.canvas.width,h=c.canvas.height;
  const top=Math.floor(lens.skyline*h/600);
  c.save();c.setTransform(1,0,0,1,0,0);
  for(let row=top;row<h;row++){
    const left=lens.unproject(0,(row+.5)*600/h);
    const right=1000-left.x;
    const x=(left.x+margin)*scale;
    const y=Math.max(0,left.y*scale-.5);
    c.drawImage(plane,x,y,(right-left.x)*scale,1,0,row,w,1);
  }
  c.restore();
}
