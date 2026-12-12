// Original modular score. A city has a key, a recurring melodic answer and a
// cadence. An era supplies the principal tune, scale, metre and ensemble.
// Each numbered step is a pentatonic scale degree; "-" sustains, "." rests.
const cities={
  jinzhou:{title:['Salt Wind','辽西海风'],key:57,pan:-.28,voice:'flute',motif:'0 - 2 3 . 2 0 -',answer:'5 . 3 2 - . 1 0',bass:0},
  xian:{title:['The Western Bell','长安晚钟'],key:55,pan:.30,voice:'bronze',motif:'3 . 3 1 - 2 0 -',answer:'1 2 . 4 3 - 1 -',bass:-1},
  chengdu:{title:['Bamboo Rain','蜀竹听雨'],key:59,pan:-.36,voice:'zither',motif:'1 2 4 . 2 3 1 -',answer:'4 . 2 1 3 . 0 -',bass:1},
  hangzhou:{title:['Oars on the Lake','西湖桨声'],key:60,pan:.33,voice:'harp',motif:'2 - . 3 5 - 4 2',answer:'3 5 - 4 2 - 0 -',bass:0},
  nanjing:{title:['Across the River','金陵江渡'],key:56,pan:-.21,voice:'reed',motif:'0 2 - . 5 4 2 -',answer:'5 - 2 3 1 2 0 -',bass:-1},
  beijing:{title:['North Courtyard','北庭回响'],key:58,pan:.24,voice:'glass',motif:'0 . 3 - 4 3 1 -',answer:'4 3 . 1 2 - 0 -',bass:1}
};
const eras=[
  {title:['Embers at Dawn','原野初火'],tempo:67,beats:3,scale:[0,3,5,7,10],shift:0,lead:'clay',answer:'plucked',bass:'woodbass',pulse:'hide',
    roots:[0,0,-2,0,-1,-2,-3,0],pattern:[0,3],harmony:[0,2],form:[
      '0 - . 2 1 -','2 . 3 - 1 0','-1 - 0 . 2 -','3 - 2 0 . -1',
      '0 2 . 4 3 -','2 - 1 . -1 0','-2 - 0 1 . 2','1 - 0 - . .']},
  {title:['Bronze in the Valley','空谷金声'],tempo:74,beats:4,scale:[0,2,4,7,9],shift:-1,lead:'bronze',answer:'reed',bass:'woodbass',pulse:'wood',
    roots:[0,-2,-1,0,-3,-2,-1,0],pattern:[0,2.5,5.5],harmony:[0,3,2],form:[
      '0 - . 3 - . 4 3','1 . 2 - 0 - . .','-1 1 - . 3 - 2 .','2 - 1 0 . -2 - .',
      '3 - . 5 4 - 3 .','2 1 . 2 - . 0 -','-1 - 1 3 . 2 1 .','0 - - . -3 - . .']},
  {title:['Snow on the Rampart','关山落雪'],tempo:63,beats:4,scale:[0,2,5,7,10],shift:0,lead:'flute',answer:'qin',bass:'bowed',pulse:'hide',
    roots:[0,-2,-3,-2,0,-1,-3,0],pattern:[0,4,6.5],harmony:[0,3,1],form:[
      '2 - - 3 2 . 0 -','1 . 2 - 0 - . -1','0 - . 3 4 - 2 -','1 - 0 . -2 - . .',
      '3 - 5 - 4 3 . 2','1 - . 2 3 - 1 .','-1 . 1 - 0 - -2 .','0 - - - . . . .']},
  {title:['Lanterns on Water','灯影渡桥'],tempo:87,beats:3,scale:[0,2,4,7,9],shift:0,lead:'zither',answer:'flute',bass:'plucked',pulse:'wood',
    roots:[0,-1,-3,-2,0,-2,-1,0],pattern:[0,2,4,5],harmony:[0,2,4,3],form:[
      '2 3 5 - 3 4','2 - 1 2 . 0','1 2 4 3 2 -','3 - 1 . 0 -',
      '4 5 7 - 5 3','4 3 . 2 1 -','1 3 2 . 1 0','0 - 2 0 - .']},
  {title:['Beyond the Vermilion Gate','朱门向晚'],tempo:72,beats:4,scale:[0,2,5,7,9],shift:-2,lead:'reed',answer:'qin',bass:'bowed',pulse:'wood',
    roots:[0,-2,-3,-1,0,-2,-1,0],pattern:[0,3,4.5,7],harmony:[0,2,3,2],form:[
      '1 - 3 - . 4 3 -','2 1 0 . 1 - . 2','-1 - 1 2 3 - 1 .','2 - 0 - . -1 0 .',
      '3 - 5 4 . 3 2 -','2 - . 4 3 1 2 .','1 0 - . -2 0 1 .','0 - - . 2 0 - .']},
  {title:['The Last Tram','末班电车'],tempo:84,beats:4,scale:[0,2,4,7,9],shift:-1,lead:'keys',answer:'clarion',bass:'roundbass',pulse:'brush',
    roots:[0,-2,-1,-3,0,-2,-3,-1],pattern:[0,2.5,4,6.5],harmony:[0,3,4,2],form:[
      '. 2 - 3 . 5 - 4','3 . 1 - . 0 2 .','1 - . 4 - 3 1 .','0 . 2 1 - . -1 .',
      '. 3 5 - 7 . 5 4','2 - . 4 3 . 1 -','1 . 2 - 0 1 . -2','0 - . . 3 1 0 -']},
  {title:['Jade Orbit','玉环星轨'],tempo:60,beats:3,scale:[0,2,5,7,9],shift:1,lead:'glass',answer:'halo',bass:'sub',pulse:'spark',
    roots:[0,-3,-1,-2,0,-1,-2,0],pattern:[0,1.5,3,4.5],harmony:[0,3,5,4],form:[
      '2 - . 5 - -','4 . 2 3 - .','1 - 4 - . 2','3 - - 0 . .',
      '4 . 7 - 5 -','3 - 2 . 5 .','1 - . 3 1 -','0 - - . . .']}
];
const credit={en:'Original score · Ramparts of China',zh:'《九州城防》原创配乐'};
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
function selection(cityId,era){
  const id=Object.hasOwn(cities,cityId)?cityId:'jinzhou';
  return {id,age:limit(Number.isInteger(era)?era:0,0,eras.length-1)};
}
export function getTrackInfo(cityId,era){
  const {id,age}=selection(cityId,era),city=cities[id],theme=eras[age];
  return {title:{en:theme.title[0]+' · '+city.title[0],zh:theme.title[1]+' · '+city.title[1]},credit:{...credit}};
}

function phrase(score){
  const parts=score.split(' '),notes=[];
  for(let i=0;i<parts.length;i++){
    if(parts[i]==='.'||parts[i]==='-')continue;
    let sustain=1;
    while(parts[i+sustain]==='-')sustain++;
    notes.push({at:i/parts.length,step:Number(parts[i]),length:sustain/parts.length});
  }
  return notes;
}
for(const theme of eras)theme.lines=theme.form.map(phrase);
for(const city of Object.values(cities)){city.call=phrase(city.motif);city.reply=phrase(city.answer);}

function pitch(theme,city,step){
  const oct=Math.floor(step/5),degree=step-oct*5;
  return 440*2**((city.key+theme.shift+12*oct+theme.scale[degree]-69)/12);
}
function barEvents(id,age,bar){
  const city=cities[id],theme=eras[age],beat=60/theme.tempo,length=beat*theme.beats;
  const n=bar%8,cycle=Math.floor(bar/8),root=theme.roots[n],events=[];
  function add(at,step,duration,voice,gain,pan){
    events.push({offset:at*length,hz:pitch(theme,city,step),duration:duration*length,voice,gain,pan});
  }
  const cityLine=(n===0&&cycle%2===0)||(n===5&&cycle%3!==2);
  const notes=cityLine?(n===0?city.call:city.reply):theme.lines[n];
  // Begin with a city's signature. It returns as an answer in the middle
  // of the eight-bar phrase; the period's ensemble supplies its own tune.
  const melodyVoice=n===5?city.voice:theme.lead;
  for(const [i,note] of notes.entries()){
    let step=note.step;
    if(cycle%3===1&&n===6&&i===notes.length-1)step+=2;
    add(note.at,step,note.length*(i===notes.length-1?.93:.85),melodyVoice,
      .177*(i===0?1.1:i%3===1?.84:1),cityLine?city.pan:-.09);
  }
  // At the phrase peak a restrained city-specific descant answers the period melody.
  if(n===2||n===6)for(const [i,note] of city.reply.entries()){
    if(i%2!==0)continue;
    add(.08+note.at*.78,note.step+(age===0?-5:0),note.length*.67,theme.answer,.071,-city.pan);
  }
  const bass=root-5;
  add(.005,bass,(theme.bass==='bowed'||theme.bass==='sub')?.7:.37,theme.bass,.139,-.09);
  if(n%2===1&&age>0)add(.56,bass+(n===7?0:2),.26,theme.bass,.093,-.06);
  const grid=theme.beats*2;
  for(const [i,unit] of theme.pattern.entries()){
    if(n===7&&i>1)continue;
    if(age===0&&n%2===0&&i===1)continue;
    const variation=cycle%2&&i===2?1:0;
    const degree=root+theme.harmony[(i+variation)%theme.harmony.length]+(n===4&&i===2?city.bass:0);
    add(unit/grid+.014,degree,.16,age>=5?'harp':age===0?'plucked':'qin',i===0?.058:.072,.37);
  }
  if(age===6||age===5&&n%2===0){
    add(.025,root-3,.77,age===6?'halo':'keys',age===6?.052:.034,-.41);
    add(.04,root,.74,age===6?'halo':'keys',.039,.28);
  }
  if(n!==7){
    const taps=age===0?[.48]:age===3?[.0,.67]:age===5?[.24,.74]:age===6?[.66]:[.0,.52];
    for(const [i,at] of taps.entries())add(at+.016,-4+(i?2:0),.08,theme.pulse,i?.038:.049,i?.31:-.34);
  }
  return events.sort((a,b)=>a.offset-b.offset);
}

// Harmonic spectra, low-pass brightness, attack and release define the palette.
// A few struck voices also use an independent, faster-decaying partial.
const instruments={
  clay:{h:[1,.11,.05,.018],cut:2300,a:.06,r:.22,hold:.75,bend:-12},
  flute:{h:[1,.29,.095,.09,.041,.025],cut:3300,a:.074,r:.27,hold:.8,bend:-11},
  reed:{h:[1,.31,.27,.1,.08,.035],cut:2800,a:.095,r:.25,hold:.76,bend:-8},
  clarion:{h:[1,.055,.30,.034,.095],cut:2600,a:.09,r:.23,hold:.77},
  qin:{h:[1,.49,.19,.12,.066,.035],cut:2450,a:.012,r:.41,hold:.27,bend:5},
  zither:{h:[1,.50,.24,.16,.094,.06,.04],cut:3700,a:.008,r:.44,hold:.24,bend:9},
  plucked:{h:[1,.42,.18,.066,.025],cut:1700,a:.015,r:.30,hold:.23},
  harp:{h:[1,.34,.12,.10,.06],cut:2950,a:.012,r:.46,hold:.27},
  bronze:{h:[1,.12,.15,.035],cut:3400,a:.009,r:.69,hold:.32,partial:2.43,mix:.25},
  glass:{h:[1,.12,.03],cut:3800,a:.024,r:.82,hold:.42,partial:3.012,mix:.18},
  keys:{h:[1,.34,.17,.056,.04],cut:2600,a:.013,r:.47,hold:.32,partial:1.998,mix:.13},
  halo:{h:[1,.11,.13,.08,.025],cut:1800,a:.30,r:.67,hold:.83,bend:-5},
  woodbass:{h:[1,.30,.075],cut:700,a:.037,r:.26,hold:.42},
  bowed:{h:[1,.32,.14,.09,.04],cut:930,a:.16,r:.42,hold:.81,bend:-4},
  roundbass:{h:[1,.34,.09],cut:940,a:.036,r:.28,hold:.51},
  sub:{h:[1,.20,.035],cut:670,a:.13,r:.47,hold:.80},
  hide:{h:[1,.25,.08],cut:470,a:.009,r:.17,hold:.07,drop:1.7},
  wood:{h:[1,.35,.15],cut:2250,a:.006,r:.105,hold:.05,partial:2.71,mix:.28},
  brush:{h:[1,.22,.04],cut:840,a:.01,r:.13,hold:.08,drop:1.24},
  spark:{h:[1,.12,.03],cut:3000,a:.016,r:.23,hold:.18,partial:2.52,mix:.14}
};
const silent=.0001;
function bank(ctx){
  const output=ctx.createGain(),mix=ctx.createGain(),parts=[mix,output],waves=new Map(),pans=new Map();
  output.gain.value=0;mix.gain.value=.84;
  mix.connect(output);output.connect(ctx.destination);
  // A short stereo room with early reflections and a damped tail; shared by
  // every voice. Devices lacking a convolver retain the same dry arrangement.
  if(ctx.createConvolver){
    const room=ctx.createConvolver(),send=ctx.createGain(),rate=ctx.sampleRate,len=Math.floor(rate*.94);
    const impulse=ctx.createBuffer(2,len,rate);
    for(let ch=0;ch<2;ch++){
      const a=impulse.getChannelData(ch);let seed=7381+ch*8782,warm=0;
      for(let i=0;i<len;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        warm=.62*warm+.38*(seed/2147483648-1);
        a[i]=i<rate*.022?0:warm*Math.exp(-i/(rate*.165))*.32;
      }
      for(const [ms,amp] of [[26,.92],[44,.67],[71,.39]])a[Math.round(rate*(ms+ch*3)/1000)]+=amp;
    }
    room.buffer=impulse;send.gain.value=.185;
    mix.connect(room);room.connect(send);send.connect(output);parts.push(room,send);
  }
  function channel(pan){
    if(!ctx.createStereoPanner)return mix;
    const key=Math.round(pan*10);
    if(!pans.has(key)){
      const p=ctx.createStereoPanner();p.pan.value=key/10;p.connect(mix);pans.set(key,p);parts.push(p);
    }
    return pans.get(key);
  }
  function wave(name){
    if(!ctx.createPeriodicWave)return null;
    if(!waves.has(name)){
      const h=instruments[name].h,real=new Float32Array(h.length+1),imag=new Float32Array(h.length+1);
      imag.set(h,1);waves.set(name,ctx.createPeriodicWave(real,imag));
    }
    return waves.get(name);
  }
  let air=null;
  function noise(){
    if(!air){
      const rate=ctx.sampleRate,len=Math.floor(rate*.63);
      air=ctx.createBuffer(1,len,rate);
      const data=air.getChannelData(0);let seed=4217;
      for(let i=0;i<len;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[i]=seed/2147483648-1;
      }
    }
    return air;
  }
  return {output,channel,wave,noise,dispose(){for(const part of parts)part.disconnect();waves.clear();pans.clear();air=null;}};
}

function note(ctx,graph,event,at,live){
  const {voice,hz,pan}=event,spec=instruments[voice];
  const osc=ctx.createOscillator(),env=ctx.createGain(),filter=ctx.createBiquadFilter();
  const gain=env.gain,duration=Math.max(.08,event.duration),attack=Math.min(spec.a,duration*.44),end=at+duration;
  const level=event.gain,wave=graph.wave(voice);
  if(wave&&osc.setPeriodicWave)osc.setPeriodicWave(wave);else osc.type='triangle';
  const pitch=voice==='hide'?95:voice==='wood'?hz*1.8:voice==='brush'?132:voice==='spark'?hz*3:hz;
  osc.frequency.setValueAtTime(pitch*(spec.drop??1),at);
  if(spec.drop)osc.frequency.exponentialRampToValueAtTime(pitch*.80,at+.11);
  if(spec.bend){
    osc.detune.setValueAtTime(spec.bend,at);osc.detune.linearRampToValueAtTime(0,at+Math.min(.15,duration*.4));
    if(duration>.5&&spec.hold>.65){
      for(let d=.23;d<duration;d+=.117)osc.detune.linearRampToValueAtTime(3.4*Math.sin(d*29),at+d);
    }
  }
  filter.type='lowpass';filter.Q.value=.62;
  filter.frequency.setValueAtTime(Math.min(ctx.sampleRate*.43,spec.cut+pitch*1.2),at);
  filter.frequency.exponentialRampToValueAtTime(Math.max(280,Math.min(ctx.sampleRate*.43,spec.cut*(spec.hold>.6?.87:.38)+pitch)),end);
  gain.setValueAtTime(silent,at);gain.exponentialRampToValueAtTime(level,at+attack);
  gain.exponentialRampToValueAtTime(Math.max(silent*2,level*spec.hold),end);
  gain.exponentialRampToValueAtTime(silent,end+spec.r);
  osc.connect(filter);filter.connect(env);env.connect(graph.channel(pan));
  const sources=[osc],nodes=[osc,filter,env];
  if(spec.partial){
    const overtone=ctx.createOscillator(),envelope=ctx.createGain();
    overtone.type='sine';overtone.frequency.value=pitch*spec.partial;
    envelope.gain.setValueAtTime(silent,at);
    envelope.gain.exponentialRampToValueAtTime(spec.mix,at+attack);
    envelope.gain.exponentialRampToValueAtTime(.014,at+Math.min(duration*.7+.09,.5));
    overtone.connect(envelope);envelope.connect(env);sources.push(overtone);nodes.push(overtone,envelope);
  }
  // Brief breath and finger transients give air reeds, struck skin and the
  // brushed modern rhythm different attacks, including on small speakers.
  const grain=grainByVoice[voice];
  if(grain&&ctx.createBufferSource){
    const air=ctx.createBufferSource(),band=ctx.createBiquadFilter(),level=ctx.createGain();
    air.buffer=graph.noise();air.loop=true;
    band.type='bandpass';band.Q.value=.72;band.frequency.value=grain[0];
    level.gain.setValueAtTime(grain[1],at);
    level.gain.exponentialRampToValueAtTime(grain[2],at+Math.min(duration,.19));
    air.connect(band);band.connect(level);level.connect(env);sources.push(air);nodes.push(air,band,level);
  }
  let pending=sources.length,done=false;
  const handle={
    release(immediate=false){
      if(done)return;
      const now=ctx.currentTime;
      if(!immediate){
        if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);
        else gain.cancelScheduledValues(now);
        gain.setTargetAtTime(silent,now,.019);
      }
      for(const src of sources){try{src.stop(immediate?now:now+.10);}catch{}}
      if(immediate)clean();
    }
  };
  function clean(){
    if(done)return;done=true;live.delete(handle);
    for(const src of sources)src.onended=null;
    for(const n of nodes)n.disconnect();
  }
  live.add(handle);
  for(const s of sources){
    s.onended=()=>{if(--pending===0)clean();};
    s.start(at);s.stop(end+spec.r+.025);
  }
}

const grainByVoice={
  clay:[1150,.14,.014],flute:[2150,.15,.021],reed:[1890,.08,.009],
  zither:[2550,.095,.002],hide:[540,.20,.004],brush:[2350,.88,.042],wood:[1850,.12,.003]
};

function defaultContext(){
  const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
  return new Audio();
}

/** Call unlock() on a user gesture. Selecting or previewing a level is silent
 * until then. Positions are retained across pause, mute and tab visibility. */
export function createMusicPlayer(options={}){
  const doc=options.document??globalThis.document,clock=options.timers??globalThis;
  const later=clock.setTimeout?.bind(clock)??globalThis.setTimeout.bind(globalThis);
  const cancelLater=clock.clearTimeout?.bind(clock)??globalThis.clearTimeout.bind(globalThis);
  const contextFactory=options.contextFactory??defaultContext,live=new Set();
  let id='jinzhou',age=0,volume=limit(Number.isFinite(options.volume)?options.volume:.4,0,1);
  let muted=!!options.muted,paused=false,unlocked=false,disposed=false;
  let ctx=null,graph=null,resuming=null,suspending=null,timer=null,sleepTimer=null,anchor=null,position=0;
  let bar=0,cursor=0,events=[],barLength=0;
  const wanted=()=>!disposed&&unlocked&&!doc?.hidden&&!paused&&!muted&&volume>0;
  const target=()=>volume**.82*.91;
  function fadeOutput(to,time=.035){
    if(!graph)return;
    const g=graph.output.gain;g.cancelScheduledValues(ctx.currentTime);g.setTargetAtTime(to,ctx.currentTime,time);
  }
  function seek(seconds){
    barLength=60/eras[age].tempo*eras[age].beats;
    bar=Math.floor(seconds/barLength);events=barEvents(id,age,bar);cursor=0;
    const local=seconds-bar*barLength;
    while(cursor<events.length&&events[cursor].offset<local-.006)cursor++;
  }
  function pump(){
    if(anchor===null||!wanted())return;
    const now=ctx.currentTime,local=now-anchor;
    // Catch up after a busy browser frame without emitting a queue of old notes.
    if(local>(bar+1)*barLength+.2)seek(local);
    for(;;){
      if(cursor>=events.length){bar++;cursor=0;events=barEvents(id,age,bar);}
      const event=events[cursor],at=anchor+bar*barLength+event.offset;
      if(at>now+.18)break;
      cursor++;
      if(at>=now-.035)note(ctx,graph,event,Math.max(now+.002,at),live);
    }
  }
  function play(){
    if(!wanted()||timer!==null||ctx.state!=='running')return;
    if(!graph)graph=bank(ctx);
    anchor=ctx.currentTime+.065-position;seek(position);
    fadeOutput(target(),.10);pump();timer=clock.setInterval(pump,55);
  }
  function cancelSleep(){
    if(sleepTimer!==null){
      cancelLater(sleepTimer);sleepTimer=null;
    }
  }
  function stopTransport(immediate=false){
    if(timer!==null){clock.clearInterval(timer);timer=null;}
    if(anchor!==null){position=Math.max(0,ctx.currentTime-anchor);anchor=null;}
    for(const voice of live)voice.release(immediate);
    fadeOutput(0,.022);
  }
  function sleep(){
    cancelSleep();
    if(!ctx||ctx.state!=='running'||suspending)return;
    const suspend=()=>{
      sleepTimer=null;if(wanted()||disposed)return;
      let result;
      try{result=ctx.suspend?.();}catch{return;}
      suspending=Promise.resolve(result).catch(()=>{}).finally(()=>{
        suspending=null;
        // A tab can become visible again before the operating system has
        // finished suspending its audio device. Restore the latest choice.
        if(wanted())sync();
      });
    };
    if(doc?.hidden||!graph)suspend();
    else sleepTimer=later(suspend,115);
  }
  function resume(){
    if(ctx.state==='running')return Promise.resolve(true);
    if(resuming)return resuming;
    let attempt;
    try{attempt=ctx.resume();}catch{return Promise.resolve(false);}
    resuming=Promise.resolve(attempt).then(()=>!disposed&&ctx.state==='running',()=>false).finally(()=>{resuming=null;});
    return resuming;
  }
  function sync(){
    if(disposed||!ctx||!unlocked)return;
    if(!wanted()){stopTransport();sleep();return;}
    cancelSleep();
    if(suspending)return;
    if(ctx.state==='running')play();
    else resume().then(ok=>{if(ok&&wanted())play();else if(ok)sleep();});
  }
  function unlock(){
    if(disposed)return Promise.resolve(false);
    if(!ctx){try{ctx=contextFactory();}catch{return Promise.resolve(false);}}
    if(!ctx||ctx.state==='closed')return Promise.resolve(false);
    if(unlocked&&(!wanted()||ctx.state==='running')){sync();return Promise.resolve(true);}
    // resume() itself runs synchronously within the gesture, including on iOS.
    return resume().then(ok=>{
      if(!ok||disposed)return false;
      unlocked=true;sync();return true;
    });
  }
  doc?.addEventListener?.('visibilitychange',sync);
  return {
    unlock,
    setScene(cityId,era){
      const next=selection(cityId,era);
      if(disposed||next.id===id&&next.age===age)return;
      stopTransport();id=next.id;age=next.age;position=0;sync();
    },
    setPaused(value){value=!!value;if(value!==paused){paused=value;sync();}},
    setMuted(value){value=!!value;if(value!==muted){muted=value;sync();}},
    setVolume(value){
      if(!Number.isFinite(value))return;
      const next=limit(value,0,1);if(next===volume)return;
      volume=next;sync();if(wanted())fadeOutput(target());
    },
    destroy(){
      if(disposed)return;disposed=true;cancelSleep();stopTransport(true);
      doc?.removeEventListener?.('visibilitychange',sync);
      graph?.dispose();
      if(ctx&&ctx.state!=='closed')Promise.resolve(ctx.close?.()).catch(()=>{});
    }
  };
}
