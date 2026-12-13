// Art is drawn on a 4:1 working grid. (0,0) is the ground between the
// feet. Soft shapes describe skin and cloth; edges are sharper on armour.
const periods = [
  {ally:'#548879',foe:'#a66644',metal:'#967d59',polish:'#e2c99a',lining:'#d1ae73',ink:'#413c36'},
  {ally:'#317e74',foe:'#a55646',metal:'#879476',polish:'#e8cc86',lining:'#cca456',ink:'#383f3a'},
  {ally:'#467f84',foe:'#9e514b',metal:'#66797a',polish:'#b8c7ae',lining:'#cf9956',ink:'#363c42'},
  {ally:'#327d80',foe:'#ab5143',metal:'#999e86',polish:'#e8d9a1',lining:'#e4b16a',ink:'#3b4042'},
  {ally:'#4f8990',foe:'#9b554f',metal:'#787c83',polish:'#c6ccc2',lining:'#dcaa65',ink:'#383f48'},
  {ally:'#577e72',foe:'#926650',metal:'#78857a',polish:'#c0c6ae',lining:'#bda278',ink:'#383f3d'},
  {ally:'#307579',foe:'#9f5446',metal:'#a0aaa2',polish:'#e7ebd6',lining:'#ebbc7a',ink:'#2e3e49'}
];
const features = {
  guard:  {skin:'#db9f79',hair:'#403630',width:1.00,lean:.024,hip:0},
  raider: {skin:'#d29770',hair:'#46342f',width:.96,lean:.066,hip:0},
  runner: {skin:'#daa57b',hair:'#443a36',width:.80,lean:.16,hip:-2.05},
  brute:  {skin:'#c48a68',hair:'#49332f',width:1.20,lean:.052,hip:0},
  captain:{skin:'#d7a483',hair:'#453438',width:1.00,lean:.009,hip:0},
  courier:{skin:'#c99673',hair:'#483835',width:.91,lean:.085,hip:0}
};

function blend(from,to,k){
  let output='#';
  for(const i of [1,3,5]){
    const a=parseInt(from.slice(i,i+2),16),b=parseInt(to.slice(i,i+2),16);
    output+=Math.round(a+(b-a)*k).toString(16).padStart(2,'0');
  }
  return output;
}
const colours=new Map();
function costume(role,age){
  const key=role+age;
  if(colours.has(key))return colours.get(key);
  const e=periods[age],f=features[role];
  const dye=role==='guard'?e.ally:role==='runner'?blend(e.foe,'#dd9c55',.46):
    role==='captain'?['#9f6045','#8e563f','#8e3c4c','#bd6842','#9c4151','#85624e','#865266'][age]:role==='brute'?blend(e.foe,'#784f58',.32):
    role==='courier'?['#c75f37','#d56b42','#db593b'][Math.max(0,age-4)]:e.foe;
  const p={...e,...f,dye,dark:blend(dye,e.ink,.54),fold:blend(dye,e.ink,.27),
    lit:blend(dye,'#fff0ca',.39),metalShade:blend(e.metal,e.ink,.51),
    skinShade:blend(f.skin,'#704345',.41),skinLight:blend(f.skin,'#ffe4bc',.58),
    pants:role==='guard'?blend(e.ally,e.ink,.53):blend(dye,e.ink,.55),
    boots:age<3?'#6c5044':age===6?'#45505a':'#584944',
    accent:role==='guard'?'#f1c776':role==='captain'?'#f5ca74':role==='courier'?'#ffcf78':'#edb271',
    signal:role==='guard'?'#89f1df':role==='captain'?'#f9a8da':'#ffaf76'};
  colours.set(key,p);return p;
}

// A compact absolute path notation avoids browser-specific Path2D objects.
// Its curves are parsed once and then rendered into transparent sprite pieces.
const paths=new Map();
function trace(c,source){
  let path=paths.get(source);
  if(!path){
    path=source.match(/[MLQCZ]|-?(?:\d+(?:\.\d*)?|\.\d+)/g).map(token=>/^[A-Z]$/.test(token)?token:Number(token));
    paths.set(source,path);
  }
  c.beginPath();
  for(let i=0;i<path.length;){
    const op=path[i++];
    if(op==='M')c.moveTo(path[i++],path[i++]);
    else if(op==='L')c.lineTo(path[i++],path[i++]);
    else if(op==='Q')c.quadraticCurveTo(path[i++],path[i++],path[i++],path[i++]);
    else if(op==='C')c.bezierCurveTo(path[i++],path[i++],path[i++],path[i++],path[i++],path[i++]);
    else c.closePath();
  }
}
function piece(c,shape,fill,edge=null,width=1){
  trace(c,shape);
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
function stroke(c,shape,ink,width=1){
  piece(c,shape,null,ink,width);
}
function oval(c,x,y,w,h,fill,outline=null,lineWidth=1){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}
  if(outline){c.strokeStyle=outline;c.lineWidth=lineWidth;c.stroke();}
}
function wash(c,x1,y1,x2,y2,from,to){
  const g=c.createLinearGradient(x1,y1,x2,y2);g.addColorStop(0,from);g.addColorStop(1,to);return g;
}

function leg(c,p,age,back){
  const outline=p.ink,cloth=back?blend(p.pants,p.ink,.35):p.pants;
  piece(c,'M-4 -1 Q-1 -3 3 -1 Q5 2 3.2 6 L2.7 10.6 Q.5 12 -3 10.5 L-4.6 5 Q-5.5 2 -4 -1Z',cloth,outline,1.15);
  if(age===0){
    piece(c,'M-3.1 5.2 Q-.5 6.5 2.8 5.3 L1.8 12 L-2.8 12Z',back?p.skinShade:p.skin,outline,.8);
    stroke(c,'M-2.6 7.4 L2.2 8.5 M-2.7 9.2 L1.7 10',p.boots,.85);
  }else if(age===2||age===3||age===6){
    piece(c,'M-3.3 5.5 Q.5 4.2 3.4 5.7 L2.7 10.8 L-.2 12.3 L-2.8 10.4Z',back?p.metalShade:p.metal,outline,.85);
    stroke(c,'M.1 6 L2.1 6.3 L1.9 8.5',age===6?p.signal:p.polish,.75);
  }else{
    stroke(c,'M-3.1 5.4 Q-.8 6.55 2.7 5.7 M-2.8 7.7 Q-.2 8.55 2.5 7.7',back?p.fold:p.lit,.78);
  }
  piece(c,'M-3.3 9.7 Q-.7 10.5 2.45 9.6 L2.65 12 L5.25 13 Q6.15 13.6 5.35 14.55 Q1.8 15.6 -3.6 14.95 Q-4.35 14.1 -3.65 12.75Z',back?blend(p.boots,p.ink,.32):p.boots,outline,1.05);
  if(!back)stroke(c,'M.7 13.2 Q2.9 12.85 4.3 13.65',p.lining,.68);
}

function commandSilk(c,p,age){
  if(age===0){
    piece(c,'M-4 -37 Q-12.7 -39.4 -16.1 -30 L-20.25 -20.5 L-22 -15.2 L-18.7 -17.5 L-18.8 -13.65 L-14.4 -17.9 L-13.25 -15.1 L-8.5 -19.3 L-7.4 -18.1 L-.7 -29.4Z',wash(c,-17,-38,-7,-14,'#d2aa7b','#896349'),p.ink,1.35);
    stroke(c,'M-15.3 -24.8 L-17 -20.5 M-10.6 -25.9 L-13.7 -20.4 M-14 -29.3 L-13.85 -26','#e4cca0',1.05);
    stroke(c,'M-9.6 -29 L-18.85 -63.8',p.ink,2.75);
    stroke(c,'M-9.6 -29 L-18.85 -63.8','#9e784f',1.6);
    piece(c,'M-18.1 -62.5 Q-23.9 -62.1 -26.4 -69.3 Q-21.55 -65.1 -18.5 -66.5 Q-15.55 -66.5 -14.75 -72.2 Q-10.9 -65.35 -15.2 -62.2Z','#e1cda4',p.ink,1.1);
    for(const x of [-22,-18])piece(c,'M'+x+' -62.8 L'+(x+1.7)+' -60.7 L'+(x+.65)+' -56.7 L'+(x-.9)+' -61Z',p.polish,p.ink,.67);
    return;
  }
  if(age===5){
    piece(c,'M-11.55 -34.9 L-16.8 -32.7 Q-18 -31 -17.85 -26.95 L-17 -20.2 L-12.55 -18.45 L-8.2 -20.65 L-9.25 -32.5Z',p.dark,p.ink,1.2);
    piece(c,'M-17.15 -32.1 L-11.65 -34.1 L-9.45 -31.3 L-11.45 -28.1 L-16.55 -27.7Z',p.metal,p.ink,.85);
    stroke(c,'M-15.85 -32.6 L-19.2 -52.95',p.ink,1.63);
    oval(c,-19.3,-53.85,.8,1.25,p.lining);
    return;
  }
  piece(c,'M-6.3 -36 Q-13.8 -36 -15.1 -28.6 Q-17 -19.7 -24 -12.2 Q-18.3 -11.4 -13.2 -16.6 L-13.6 -12.7 Q-7.3 -16.1 -1.3 -26.9Z',wash(c,-14,-31,-6,-14,p.lit,p.dark),p.ink,1.35);
  stroke(c,'M-21 -13.9 Q-16.35 -15.55 -12.2 -21.9',age===6?p.signal:p.accent,1.05);
  const tops=[0,-65,-70,-66,-69,0,-68];
  const peak=tops[age];
  stroke(c,'M-8.4 -30.4 L-15.7 '+peak,p.ink,2.75);
  stroke(c,'M-8.45 -31 L-15.65 '+peak,p.lining,1.12);
  if(age===1){
    piece(c,'M-15.8 -64.8 L-27.8 -63.3 L-25.7 -51.7 L-14.3 -54.1Z',wash(c,-27,-65,-15,-52,p.polish,p.metal),p.ink,1.1);
    piece(c,'M-21.3 -62 L-17.1 -59.1 L-19.25 -55.2 L-23.8 -56.65 L-24.75 -59.9Z',p.metalShade,p.lining,.8);
    oval(c,-21,-58.85,1.05,1.1,p.polish);
  }else if(age===2){
    stroke(c,'M-28.7 -68 L-14.1 -70.2',p.ink,2.1);
    piece(c,'M-27.1 -67.9 L-16.1 -69.4 L-13.8 -50.3 L-17.4 -48.75 L-22.25 -49.2Z',p.dye,p.ink,1.15);
    piece(c,'M-26.9 -67.8 L-16.35 -69.1 L-15.85 -65.25 L-26.1 -63.85Z',p.dark);
    piece(c,'M-20.9 -63.5 L-18 -60.3 L-19.2 -56.3 L-22.35 -59.35Z',p.accent);
    stroke(c,'M-19.4 -54.2 L-16.1 -54.8',p.lining,.94);
  }else if(age===3){
    piece(c,'M-15.65 -65.65 C-21.75 -60.9 -26.75 -69.9 -34.5 -64.4 L-27.85 -61.95 L-32.6 -57.75 Q-22.4 -60.65 -14.55 -58.25Z','#e9ab56',p.ink,1.1);
    stroke(c,'M-17.1 -63 C-23.3 -61.25 -26.8 -65.35 -30.1 -64.2',p.dye,1.28);
  }else if(age===4){
    piece(c,'M-15.55 -68.4 L-29.25 -64.35 L-24.4 -62.85 L-31 -59.6 L-23.9 -60.2 L-27.8 -55.65 L-14.2 -60Z','#b74847',p.ink,1.08);
    stroke(c,'M-17.3 -66.35 L-24 -64.3 L-19.9 -63.8 L-24.5 -61.3',p.accent,1);
    oval(c,-16.1,-69.2,1.25,1.45,p.accent,p.ink,.62);
  }else{
    piece(c,'M-15.65 -68.8 L-22.9 -70.65 L-27.6 -66.35 L-24.2 -56.75 L-18.35 -53.8 L-15.15 -57.85Z',p.dark,p.ink,1.2);
    piece(c,'M-21.8 -68.6 L-24.95 -65.95 L-22.95 -60.05 L-19.2 -57.15 L-19.85 -62.8Z',p.signal);
    stroke(c,'M-15.2 -54.8 L-13.8 -48.5',p.signal,.95);
  }
}
function flyingScarf(c,p,age){
  const silk=age===6?p.signal:p.lit;
  piece(c,'M-1.6 -38 C-10 -41.7 -11.75 -35 -17.5 -37 Q-23 -39.2 -26.7 -36 Q-21.65 -35.3 -20.25 -32.9 C-13.1 -29.8 -9.9 -36.45 -.2 -33.5Z',wash(c,-22,-41,-8,-31,silk,p.dye),p.dark,1.05);
  stroke(c,'M-22.8 -36 Q-19.2 -36.1 -17.1 -34.6 Q-14 -33.5 -10.1 -35.45',p.accent,.85);
}
function mantle(c,p,age,heavy){
  if(age===0){
    piece(c,'M-10 -37 Q-5.6 -41 1.5 -38.9 Q4.9 -36.8 9.2 -38.3 L11 -33.95 L8.2 -31.7 L9.7 -30.8 L4.8 -29.15 L2.4 -26.9 L.4 -29.6 L-2.5 -28 L-3.7 -31.4 L-7.8 -29.9 L-8.5 -33.1 L-12.7 -32.1Z',wash(c,-8,-40,6,-27,'#dbc49a','#9c765a'),p.ink,1.15);
    stroke(c,'M-8.1 -35.1 L-6.3 -33.4 M-2.4 -36.9 Q-.8 -35.7 .4 -35.8 M4 -33 L5.6 -33.9','#f2dcad',1.08);
  }else if(age<=4&&age>0){
    piece(c,'M-7.45 -35.2 Q-.4 -39.6 7.75 -36.8 L9.25 -30.35 Q7.9 -26.75 2.1 -25.5 Q-3.1 -26.4 -6.2 -29Z',wash(c,-5.5,-38,7.3,-25,p.metal,p.metalShade),p.ink,1.05);
    if(age===1){
      piece(c,'M-4.3 -33.7 Q-.7 -36.55 4.15 -34.9 Q5.8 -33.95 7 -31.9 L3.8 -29.05 L-.05 -29.55Z',p.metal,p.lining,.95);
      stroke(c,'M-2.4 -33.3 Q-.5 -34.6 .3 -32.8 L2.1 -31.4 Q4 -32 4.15 -33.25',p.polish,.88);
    }else{
      stroke(c,'M-4.9 -32.6 Q.35 -30.8 7.1 -32.9 M-4.35 -29.9 Q1.2 -27.75 7.15 -30.6',p.metalShade,1.22);
      stroke(c,'M-4.6 -33 Q.45 -31.15 7 -33.25 M-3.8 -30.15 Q1.4 -28.3 6.8 -30.85',p.polish,.69);
      if(heavy)oval(c,1.2,-32.3,1.35,1.45,p.lining,p.ink,.6);
    }
  }else if(age===5){
    piece(c,'M-8.5 -36.4 L-3.4 -38.4 L.55 -34.6 L4.8 -38.1 L8.1 -36.15 L5 -32.15 L2.25 -33.6 L.35 -31.5 L-1.85 -33.85 L-4.8 -32.25Z',p.lit,p.dark,.8);
    piece(c,'M-9.2 -29.7 L-3.25 -29.35 L-3.4 -23.7 L-6.5 -21.9 L-9.8 -23.6Z',p.fold,p.ink,.75);
    stroke(c,'M-9.5 -28.45 L-6.8 -27.2 L-3.3 -28.3',p.lining,.88);
  }else{
    piece(c,'M-8.3 -35.65 L-4.4 -38 L-.45 -35.85 L4.3 -37.35 L8.9 -35.15 L9.4 -31.65 L5.3 -27.7 L.7 -25.65 L-3.8 -28.3 L-8.8 -30.3Z',wash(c,-9,-37,8,-26,p.polish,p.metal),p.ink,1.3);
    piece(c,'M-5.85 -32.6 L-1.3 -32.2 L.85 -29.8 L4 -32.1 L7.35 -32.9 L5 -29.2 L.8 -27.25 L-2.3 -29.2Z',p.dark);
    stroke(c,'M-4.8 -31.6 L-1.85 -31.3 L.8 -28.9 L4.15 -31.1',p.signal,.98);
  }
}
function torso(c,p,role,age){
  if(role==='captain')commandSilk(c,p,age);
  if(role==='runner')flyingScarf(c,p,age);
  // Far elbow and sleeve are kept in shadow behind the tunic.
  piece(c,'M5.6 -35.8 Q12.8 -36.7 16.9 -30.35 L15.4 -25 L12.15 -22.9 L7.65 -24.3 L3.6 -30Z',p.fold,p.ink,1.2);
  piece(c,'M-6.9 -38.5 Q-.5 -40.5 6.6 -38.15 Q10 -37.6 11.45 -34.3 L9 -25.3 L8.1 -19.4 L12.15 -14.3 Q8.1 -12.55 4.1 -12.15 L2.6 -13.55 L.4 -10.9 Q-5.5 -11 -12.3 -13.75 Q-10.05 -18.35 -10.4 -22.4 L-13.1 -28.1 Q-14.95 -34.6 -6.9 -38.5Z',
    wash(c,-10,-36,9,-12,p.lit,p.dye),p.ink,1.45);
  piece(c,'M-9.8 -33 Q-7.6 -30.25 -6.75 -27.3 Q-8.4 -22.65 -6.7 -19.7 L-8.65 -13.55 L-11.6 -14.1 L-9.7 -20.5 L-10.1 -26.3Z',p.fold);
  stroke(c,'M.15 -19.15 Q-1.1 -15.7 -2.2 -13.35 M6.05 -19 Q6.45 -15.8 8.1 -14.15',p.fold,.82);
  if(role==='runner'){
    piece(c,'M-5.9 -36.7 Q-1.5 -35.3 3.4 -31.2 L8.4 -26.75 L6.8 -23.75 Q.2 -29.05 -6.4 -32.25Z',p.lit,p.dark,.85);
    piece(c,'M-5.75 -37.7 Q1 -40.7 8.55 -37.05 L7.3 -34.7 Q2.2 -33 -5.1 -35.25Z',p.accent,p.dark,.86);
  }else if(role==='courier'){
    piece(c,'M-8.9 -37.8 Q-3.7 -41.1 .8 -37.85 Q5.25 -39.15 9.75 -36.85 L7.45 -32.4 L2.95 -31.8 L2 -33.45 L-3.5 -32.5Z',p.accent,p.ink,.91);
    piece(c,'M-6.25 -30.3 L.3 -31 L5.9 -27.8 L4.5 -22 L-2.85 -21.5 L-6.3 -24.35Z',p.fold,p.ink,.9);
    stroke(c,'M-5 -28.55 Q-.5 -29.85 3 -27.5',p.accent,1.15);
  }else mantle(c,p,age,role==='brute');
  if(age===2||age===4){
    if(age===2&&role!=='runner'){
      piece(c,'M-8.3 -30.1 Q-3.2 -27.6 5.1 -29.45 L7.6 -26.75 L4.5 -22.65 L-4.95 -21.8 L-9.15 -24.5Z',p.metalShade,p.ink,.93);
      stroke(c,'M-7.2 -26.75 Q-1 -24.7 5.4 -26.6 M-5.9 -24.4 Q-1.05 -22.6 3.4 -24.25',p.metal,1.17);
      stroke(c,'M-4.75 -26 L-4.8 -24.8 M-.55 -25.55 L-.65 -24.45 M2.86 -26.1 L2.7 -24.75',p.polish,.73);
    }
    const wrap=role==='guard'?p.lit:p.lining;
    piece(c,'M-8.3 -36.7 Q-4.2 -34.8 1.7 -28.7 L6.9 -25.6 L5.3 -23.55 L-.1 -26.4 Q-6.25 -32.1 -9.7 -33.6Z',wrap,p.dark,.85);
  }
  piece(c,'M-10.05 -22.4 Q-2.5 -19.65 8.8 -22.75 L9.28 -19.6 Q.1 -16.5 -10.25 -19.25Z',p.dark,p.ink,.9);
  piece(c,'M-.45 -20.5 L3.5 -20.85 L3.8 -18.35 L-.12 -17.95Z',p.accent,p.ink,.78);
  if(role==='captain'){
    piece(c,'M.6 -18.05 L4.3 -18.6 L4.7 -12.3 L7.3 -8.95 L2.95 -10.55 L-.85 -9.1Z',p.dye,p.ink,.85);
    stroke(c,'M1.6 -17.4 L1.1 -12.2',p.accent,.8);
  }
}

function farShoulder(c,p,role,age){
  if(role!=='brute'&&role!=='captain')return;
  if(role==='brute'){
    piece(c,'M-5.4 -36.5 Q-10.4 -40.4 -15.6 -37.7 Q-20.45 -35.3 -19.15 -30.2 L-17.5 -27.4 L-13.4 -28.05 L-11.6 -26.1 L-8.4 -28.5 L-5.5 -29.1Z',
      wash(c,-18,-39,-7,-27,age===0?'#d0b08b':p.polish,age===0?'#805e49':p.metalShade),p.ink,1.35);
    if(age===0){
      stroke(c,'M-17 -33.9 L-15.8 -31.9 M-13.8 -35.1 L-12.1 -33.4 M-11.1 -34.1 L-9.7 -32.6','#e8cd9e',1.2);
    }else if(age===6){
      piece(c,'M-16.4 -35.45 L-13.9 -36.5 L-9 -35.5 L-11.45 -31.65 L-16.7 -30.55Z',p.dark);
      stroke(c,'M-16.25 -33.45 L-13.7 -34.2 L-10.6 -33.9',p.signal,1.15);
    }else{
      stroke(c,'M-17.65 -32.05 Q-13.1 -33.7 -9.1 -31.45',p.metalShade,1.05);
      oval(c,-16.1,-34.35,.95,.94,p.polish,p.ink,.49);oval(c,-10.7,-34.1,.91,.85,p.lining,p.ink,.49);
    }
  }else{
    piece(c,'M-5.65 -36.5 Q-11.5 -38.6 -14.55 -34.55 L-14.2 -30.85 Q-8.75 -29.6 -5.1 -32.6Z',
      wash(c,-13,-37,-5,-31,p.polish,p.lining),p.ink,1.03);
    stroke(c,'M-13.2 -33.45 Q-9.65 -35.5 -6.55 -33.95',p.metalShade,.91);
  }
}

function face(c,p,role,age){
  // Below the brow, the cheek, small turned nose and jaw form a continuous
  // outline. A second eye near the temple produces the three-quarter view.
  piece(c,'M-8.9 -17.4 Q-5.25 -23 2.4 -22.85 Q9.4 -22.75 12.1 -16.8 Q13.6 -13.3 12.25 -10.35 L14.2 -7.75 Q14.55 -6.7 12.3 -6.05 L11.6 -3.3 Q10.35 -.7 7.4 -.35 L5.1 .95 Q1.05 2.1 -3.4 -1 L-6.7 -4.8 Q-10.1 -6.1 -11.1 -9.45 Q-12.2 -13.35 -8.9 -17.4Z',
    wash(c,-6,-21,12,2,p.skinLight,p.skin),p.ink,1.3);
  piece(c,'M-9.2 -11.2 Q-5.9 -13.4 -4.5 -10.1 Q-3.6 -6.4 .4 -4.6 Q3.2 -2.5 7.7 -2 Q9.75 -1.75 11.5 -3.25 Q10 -.4 7.1 -.1 L4.9 1 Q.65 1.65 -4.25 -1.9 L-7.7 -5.8Z',p.skinShade);
  piece(c,'M-8.7 -11.9 Q-12.1 -14.15 -13.1 -11.5 Q-14.1 -8.8 -11 -6.7 Q-8.35 -5.4 -7.7 -7.2Z',p.skin,p.ink,.9);
  stroke(c,'M-11.55 -10.4 Q-10.7 -11.2 -9.3 -9.15',p.skinShade,1.06);
  piece(c,'M-3.9 -14.65 Q-.65 -16.7 3 -15.1 L3.6 -13.25 Q-.05 -14.5 -3.2 -12.9Z',p.hair);
  piece(c,'M7.3 -15 Q10.15 -15.7 11.8 -14.6 L11.85 -13.55 Q9.9 -14.1 7.6 -13.35Z',p.hair);
  if(role==='brute'){
    stroke(c,'M-3.25 -14.9 L2.8 -13.45 M7.6 -13.95 L11.3 -14.7',p.hair,1.65);
  }else if(role==='runner'){
    stroke(c,'M-3 -14.55 Q-.25 -15.6 2.4 -14.5',p.hair,1.05);
  }
  piece(c,'M-2.5 -11.85 Q-.12 -13.35 2.6 -11.82 Q.1 -10.2 -2.3 -11.2Z','#f9e4c6');
  oval(c,.8,-11.78,.94,1.02,p.ink);
  oval(c,.52,-12.06,.26,.24,'#fff2d8');
  stroke(c,'M-2.8 -11.75 Q-.25 -13.05 2.65 -11.88',p.ink,.86);
  stroke(c,'M8.3 -12 Q9.8 -12.8 11.6 -12',p.ink,.88);
  oval(c,10.25,-11.82,.68,.8,p.ink);
  stroke(c,'M6.75 -11.7 Q6.56 -9.3 7.63 -8.4 L6.45 -7.7',p.skinShade,.8);
  stroke(c,'M2.8 -4.85 Q5.4 -4.12 8.35 -5.05',blend(p.ink,p.skin,.29),.82);
  stroke(c,'M1.9 -3.2 Q4.15 -2.9 5.7 -3.28',p.skinLight,.73);
  stroke(c,'M4.7 -7.57 L6.25 -7.45',p.skinLight,.76);
  if(role==='runner'){
    for(const [x,y] of [[-4.1,-8.7],[-2.7,-8.2],[-1.8,-8.8]])oval(c,x,y,.34,.29,p.skinShade);
  }else if(role==='raider'||role==='brute'){
    stroke(c,'M-4.65 -9.3 L-3.14 -6.6',p.skinShade,.98);
    stroke(c,'M-4.05 -9.55 L-2.7 -7.05',p.skinLight,.65);
  }
  if(role==='brute'&&age<5){
    piece(c,'M-3.4 -6.2 Q-1.3 -4.3 2 -3.9 L1.7 -2.2 Q5 -.3 8.5 -2.45 Q7.85 .45 4.1 .9 L1.7 2.35 L-.25 .8 L-1.95 1.35 L-4.05 -1.2Z',blend(p.hair,p.skin,.23));
  }
  if(role==='captain'&&age<5){
    piece(c,'M3.2 -5.6 Q4.75 -7.1 6 -5.6 Q7.5 -6.85 9 -5.3 L10.45 -4.5 Q7.7 -4.35 6.1 -5 Q4.9 -4.6 2.5 -4.35Z',p.hair);
    piece(c,'M2.1 -.15 Q4.15 1.3 7 -.15 L5.6 3.8 L3.65 2.3Z',p.hair);
  }
}

function hairBase(c,p,role){
  piece(c,'M-9.4 -7.7 L-11.4 -9.4 Q-13.7 -13.7 -11.4 -18.4 Q-8 -24.65 -.45 -24.4 Q7.55 -25 11.55 -18.55 Q7.25 -20.25 4.45 -18.25 L1.8 -16.65 L-.15 -17.3 L-2.3 -14.55 L-4.3 -15.55 L-6.6 -10.75 L-8.1 -11.25Z',wash(c,-12,-24,4,-11,blend(p.hair,p.lining,.24),p.hair),p.ink,1);
  if(role!=='runner')stroke(c,'M-9.1 -18.8 Q-6.8 -21.5 -3.4 -21.2',blend(p.hair,p.lining,.44),.82);
}

function ancientHead(c,p,role,age){
  hairBase(c,p,role);
  if(age===0){
    if(role==='brute'){
      piece(c,'M-12.25 -17.8 Q-12.4 -23.55 -7.55 -25.2 L-9.7 -26.4 Q-3.8 -28.5 .35 -26.1 L1.7 -27.15 Q6.8 -25.9 9.6 -22.3 L7.8 -21.75 Q3.55 -23.7 -.55 -22Z',p.hair,p.ink,1);
    }else{
      piece(c,'M-8.1 -22.3 Q-11.2 -24.75 -9.6 -28 Q-7.4 -31.5 -3.75 -29.25 Q-1.25 -27.25 -3.35 -23.7Z',p.hair,p.ink,1.08);
      stroke(c,'M-8.6 -26.3 Q-6.85 -28.35 -4.9 -27.6',blend(p.hair,p.lining,.42),.9);
    }
    piece(c,'M-11.3 -17.15 Q-2.05 -20.9 10.2 -18.5 L11.15 -16.5 Q-.7 -17.9 -10.35 -14.5Z',p.dye,p.dark,.85);
    // Ochre on the bare cheek and a feather tie distinguish the field scouts.
    stroke(c,'M-5.4 -9.15 L-1.45 -8.4 M-5.4 -7.65 L-2.9 -7.05',p.dye,1.02);
    if(role==='guard'||role==='captain'||role==='runner'){
      piece(c,'M-8.65 -18.2 Q-17.55 -22.3 -15.3 -27.25 Q-10.15 -25.8 -7.5 -20.15Z',p.accent,p.ink,.82);
      stroke(c,'M-14.1 -25.8 L-9.1 -20.05',p.boots,.71);
    }
    return;
  }
  if(age===1){
    piece(c,'M-11.7 -13.15 L-13 -18.55 Q-12.75 -23.65 -7.15 -26.2 Q-2.8 -28.4 2.5 -27.1 L4.25 -28.5 L5.7 -25.75 Q10.4 -24.1 12.4 -19.7 L13 -17.1 L9.8 -16.55 Q3.15 -18.75 -3.25 -16.7 L-8.6 -14.4 L-9.2 -8.2 L-12.55 -9.7Z',
      wash(c,-9,-28,7,-12,p.polish,p.metal),p.ink,1.22);
    piece(c,'M-12.2 -17 Q-1.6 -22.85 11.85 -19.35 L12.5 -17.5 Q.7 -19.9 -8.2 -15.35 L-11.7 -12.9Z',p.metalShade);
    stroke(c,'M-8.4 -20 Q-7.65 -23.45 -4.5 -23.8 Q-1.85 -24.15 -1.8 -21.95 Q-2.8 -20.45 -4.15 -21.3',p.metalShade,1);
    stroke(c,'M1.05 -24.8 Q5.55 -24.6 8.45 -21.4',p.polish,1.15);
    if(role==='brute'){
      piece(c,'M-13.35 -12.7 L-14.45 -21.1 L-17.7 -24.6 L-17.15 -29.95 Q-12.8 -24.2 -8.6 -24.1 L-3.85 -28.65 L-1.45 -28.1 L-1 -24.1 Q-5.1 -22.3 -6.55 -19.15 L-8.2 -16.55 L-9.2 -9.2Z',wash(c,-16,-27,-3,-12,p.polish,p.metal),p.ink,1.2);
      stroke(c,'M-12.65 -20.85 Q-12 -18.3 -10.7 -17.5',p.metalShade,.96);
    }
    return;
  }
  if(age===2){
    const felt=role==='guard'?'#82644d':'#985447';
    piece(c,'M-10.8 -16.75 Q-10.9 -23.55 -6.8 -25.9 L-9.4 -29.35 L-3.65 -31.4 L2.8 -29.65 L5.3 -25.55 Q9.2 -23.45 11.15 -19.15 Q2.4 -21.05 -6.6 -17.5 L-8.6 -14Z',wash(c,-10,-30,8,-16,blend(felt,p.lining,.35),felt),p.ink,1.18);
    piece(c,'M-8.45 -28.85 L-3.8 -30.2 L.6 -28.85 L-4.3 -26.2Z',p.dark);
    stroke(c,'M-8.85 -20.2 Q-2.5 -23.5 6.25 -21.75',p.lining,1.25);
    if(role==='brute'||role==='captain')piece(c,'M-10.85 -17.9 L-7.6 -19.05 L-8.8 -9.2 L-12.6 -6.45 L-12.15 -13.3Z',p.metal,p.ink,.9);
    return;
  }
  if(age===3){
    piece(c,'M-9.6 -19.55 Q-11.1 -25.35 -17.4 -28.35 Q-12.1 -30.25 -6.9 -26.5 L-7.7 -29.1 Q-2.9 -28.5 .6 -24.65 L.25 -22.55Z',p.dye,p.ink,.92);
    stroke(c,'M-13.35 -27.15 Q-9.35 -26.8 -6.2 -23.6',p.lit,1);
    piece(c,'M-12.5 -14.7 L-11.25 -20.35 Q-9.25 -25.95 -2.4 -26.5 Q5 -27.4 9.7 -21.55 L11.75 -19.1 L14.1 -17.15 Q9 -16.6 4 -17.3 Q-2.85 -17.6 -7.15 -15.05 L-9.2 -9.35 L-12.25 -8.35Z',
      wash(c,-7,-26,8,-12,p.polish,p.metal),p.ink,1.2);
    stroke(c,'M-10.2 -17.2 Q-1.25 -22 10.7 -19.25',p.metalShade,1.55);
    stroke(c,'M-7.55 -20.85 Q-5.6 -23.55 -3.3 -23.85',p.polish,1.25);
    return;
  }
  // A lacquered brim and a soft red crown give the Qing silhouette its sweep.
  if(role!=='runner'){
    piece(c,'M-11 -16.5 Q-6.9 -20.85 -2.25 -26 Q-.5 -29.25 1.45 -28.45 Q4.4 -26.1 6.35 -23.35 L13 -18.55 L16.15 -16.65 Q9.8 -14.55 1.1 -15 L-8.15 -14 L-14 -14.45Z',wash(c,-6,-27,9,-14,p.dye,p.dark),p.ink,1.25);
    stroke(c,'M-12.35 -15.4 Q.5 -16.35 6.3 -15.85 Q11.15 -15.65 14.15 -16.65',p.lining,1.13);
    oval(c,.2,-28.35,1.35,1.7,p.accent,p.ink,.65);
  }else{
    piece(c,'M-11.5 -15.2 Q-12.35 -22.65 -6.2 -25.15 Q1.05 -28.1 7.5 -23.1 L11.7 -18.2 Q3.25 -20.45 -6.8 -16.1Z',p.dye,p.ink,1.1);
    stroke(c,'M-8.35 -19.7 Q-.65 -23.65 7.8 -20.2',p.lit,1.3);
  }
}
function modernHead(c,p,role){
  hairBase(c,p,role);
  if(role==='runner'||role==='courier'||role==='captain'){
    piece(c,'M-11.55 -14.9 L-11.95 -19.5 Q-11.4 -24.5 -6.1 -25.45 Q.7 -27.4 8.2 -23 L10.7 -20.15 L15 -18.65 L15.6 -17.55 Q10.6 -16.3 5.95 -17.25 Q-1.4 -18.05 -7.35 -15.55 L-10.1 -13Z',wash(c,-9,-26,8,-16,role==='courier'?p.lit:p.metal,p.dye),p.ink,1.2);
    stroke(c,'M-8.75 -18.35 Q-.6 -21.9 9.7 -19.55',p.dark,1.36);
    if(role==='captain')oval(c,3.5,-21.5,1.55,1.42,p.accent,p.ink,.57);
  }else{
    piece(c,'M-12.45 -14.8 Q-13.45 -21.7 -8.1 -25.2 Q-1.15 -29 6.4 -25 Q11.8 -22.15 12.1 -18.75 L14.35 -17.05 Q9.9 -15.65 3.55 -16.4 Q-4.6 -16.95 -9.85 -13.85Z',wash(c,-8,-26,7,-15,p.polish,p.metalShade),p.ink,1.3);
    stroke(c,'M-7.15 -21.55 Q-4.1 -24.6 -.55 -24.35',p.polish,1.15);
    stroke(c,'M-11.35 -15.55 Q-.3 -18.65 12.75 -17.25',p.ink,1.05);
    stroke(c,'M-9.15 -13.4 Q-7.2 -7.75 -3.35 -4.8',p.boots,.98);
  }
}
function futureHead(c,p,role){
  const courier=role==='courier';
  piece(c,'M-10.65 -6.75 L-13.15 -11.1 L-13.55 -17.15 L-8.6 -23.35 L-.5 -26.2 L6.75 -24.75 L11.8 -20.75 L14.35 -15.3 L12.85 -11.85 L8.65 -11.25 L5.6 -13.1 L.65 -12.15 L-5.05 -8.2 L-7.4 -5.1Z',wash(c,-11,-25,9,-6,courier?p.lit:p.polish,courier?p.dye:p.metal),p.ink,1.35);
  piece(c,'M-8.4 -17.3 L-3.5 -22.9 L2.05 -24.15 L7 -22.75 L2.6 -20.7 L1.1 -18.15Z',courier?p.accent:p.metalShade);
  piece(c,'M-6.25 -14.25 L.4 -16.6 L8 -17.5 L13.45 -16 L13.4 -13.7 L10.8 -12.4 L6.8 -12.05 L5.45 -12.85 L-.2 -11.55 L-3.45 -9.6 L-6.5 -10.05Z',p.ink,p.ink,.8);
  piece(c,'M-3.65 -13.75 L.85 -15.1 L8.3 -16.05 L11.9 -15.2 L10.9 -14.16 L5.95 -13.65 L4.95 -13.85 L.1 -12.85 L-2.7 -11.65Z',p.signal);
  stroke(c,'M-9.9 -13.45 L-9.5 -9.35 L-7.95 -8.05',p.polish,.85);
  if(role==='brute'||courier)piece(c,'M-.3 -4.9 L3.4 -6.2 L7.8 -6.4 L11.65 -8 L12.2 -4.9 L9.1 -.85 L4.25 .65 L.2 -1.1Z',p.metalShade,p.ink,.86);
}
function captainHead(c,p,age){
  if(age===0){
    // A fur hood with a bone crescent reads from either side of the field.
    piece(c,'M-11 -12.7 Q-14.55 -18.1 -11.85 -23.65 L-13.5 -25.2 L-9.95 -25.45 L-11 -27.15 L-6.1 -27.35 Q2.6 -30 8.9 -24.75 L11.25 -20.75 Q5.8 -22.85 1.2 -20.65 L-2.85 -19.95 L-4.15 -17.35 L-6.25 -17.7 L-8.4 -12.1Z',wash(c,-9,-28,5,-15,'#e2c494','#aa805b'),p.ink,1.16);
    piece(c,'M-7.7 -23.55 Q-14.5 -24.8 -15 -32.6 Q-11 -27.15 -6.7 -27.25Z','#eee0ae',p.ink,1.06);
    piece(c,'M3.1 -25.65 Q7.6 -28.6 7.4 -33.3 Q11.7 -29 8.35 -24.1Z','#e3cda4',p.ink,1.06);
    stroke(c,'M-7.3 -23.4 L-5.4 -22.8 M-3.7 -25.6 L-1.1 -25.1','#f5d9aa',.94);
  }else if(age===1){
    piece(c,'M-10.5 -17 Q-12.9 -23.25 -8.1 -27.5 L-5.45 -27.75 L-5.6 -34.2 L-.45 -32.8 L2 -27.8 Q8.95 -26.45 10.5 -21.55 L12.35 -20.15 Q3.75 -21.15 -3.65 -18.4Z',wash(c,-9,-32,9,-18,p.polish,p.metalShade),p.ink,1.16);
    piece(c,'M-6.35 -25.5 Q-13.85 -26 -16.9 -31.1 Q-17.1 -24.85 -10.35 -21.55Z',p.lining,p.ink,1);
    stroke(c,'M-3.2 -31.3 L-2.15 -28.3 M-7.45 -24 Q-.15 -26.4 5.45 -23.75',p.polish,1.05);
  }else if(age===2){
    // Rectangular felt crown and a swept-back peak echo the Qin–Han command cap.
    piece(c,'M-10.9 -16.6 L-11.65 -22.65 L-7.6 -24.5 L-11.2 -32.7 L-3.1 -35 L3.3 -29.05 L6.55 -27.65 L8.05 -21.25 L12 -18.9 Q.5 -21.15 -9.3 -15.75Z',wash(c,-11,-34,8,-17,'#a95445','#743f42'),p.ink,1.26);
    piece(c,'M-9.5 -31.8 L-3.5 -33.45 L1.25 -29.2 L-3.5 -28.7Z','#60474a');
    stroke(c,'M-9.25 -20.65 Q-1.95 -23.8 6.1 -23',p.accent,1.08);
  }else if(age===3){
    piece(c,'M-8.55 -20.2 Q-15 -20.6 -19.8 -27.7 Q-14.65 -26.15 -9.4 -26.05 L-9.6 -29.65 Q-4.45 -28.5 -.9 -25.1Z',p.lining,p.ink,1.12);
    piece(c,'M3.8 -24.2 Q7.75 -27.95 8.8 -31.65 Q12.7 -28.65 8.6 -22.45Z',p.polish,p.ink,1);
    stroke(c,'M-16.2 -26 L-9.45 -22.7',p.polish,.95);
    oval(c,2.05,-21.3,1.65,1.85,p.accent,p.ink,.69);
  }else if(age===4){
    piece(c,'M-12.15 -16.15 Q-7.9 -21.5 -2.15 -29.9 Q-.55 -32.2 1 -30.7 Q3.65 -25.8 6.15 -23.6 L12.7 -19.4 L16.55 -17.15 Q7.9 -16.1 1.5 -16.85 L-8.6 -15.85Z',wash(c,-7,-28,8,-17,'#d6664d','#983b45'),p.ink,1.12);
    stroke(c,'M-5.7 -22.65 L-9.6 -17.55 M-3.6 -23.8 L-6.45 -17.95 M-.8 -25.5 L-3 -18.2','#e09c68',.8);
    oval(c,.2,-31.2,1.53,1.95,p.accent,p.ink,.65);
    stroke(c,'M-9.35 -12.1 Q-8.1 -8.3 -4.9 -6.15',p.lining,1);
  }else if(age===5){
    piece(c,'M-11.65 -15.85 L-12.2 -20.3 L-13.75 -24.4 Q-9.6 -27 -1.5 -27.4 L7.6 -26.1 L11.3 -23.25 L9.65 -20.4 L15.9 -17.8 Q10.9 -15.85 5.35 -17.4 Q-2.55 -17.85 -8.85 -14.5Z',wash(c,-8,-27,10,-17,p.metal,p.dark),p.ink,1.15);
    stroke(c,'M-9.15 -18.4 Q.3 -22 9.1 -20.4',p.lining,1.24);
    oval(c,2.65,-23.1,1.48,1.65,p.accent,p.ink,.6);
  }else{
    piece(c,'M-11.9 -13 L-14.75 -19.3 L-15.05 -28.65 L-11.65 -26.4 L-8.45 -22.65 L-2.1 -25.5 L2.85 -31.6 L4.1 -26.2 L7.85 -23.9 L10.8 -21.15 L6.65 -21.3 L1.05 -19.5 L-6.75 -17.2 L-8.65 -12Z',wash(c,-14,-29,7,-15,p.polish,p.metalShade),p.ink,1.21);
    stroke(c,'M-12.4 -25.5 L-9.1 -20.25 L-5.6 -21.65 M-.15 -22.1 L2.65 -25.8',p.signal,1.3);
  }
}
function head(c,p,role,age){
  c.save();c.translate(role==='brute'?-1:role==='runner'?1.6:0,role==='captain'?-36.5:role==='brute'?-33.1:-35.3);
  if(role==='brute')c.scale(.94,.94);
  if(role==='runner')c.scale(1.07,.96);
  face(c,p,role,age);
  if(age===6)futureHead(c,p,role);
  else if(age===5)modernHead(c,p,role);
  else ancientHead(c,p,role,age);
  if(role==='captain')captainHead(c,p,age);
  if(role==='courier'&&age===4){
    piece(c,'M-2 -7.3 Q4.85 -8.8 12.2 -8.35 L11.35 -2.3 L6.1 .7 L1.5 -.2 L-3.5 -3Z',p.dark,p.ink,.95);
    stroke(c,'M.6 -4.9 L6.9 -5.8',p.lining,.9);
  }
  c.restore();
}

function shield(c,p,age){
  c.save();c.translate(-11.8,-22.65);c.rotate(-.12);
  if(age===0||age===3){
    const hide=age===0;
    oval(c,0,0,7.45,9.25,hide?'#ac835a':p.dark,p.ink,1.35);
    oval(c,-.45,-.5,5.95,7.4,hide?'#d0aa73':p.dye,p.lining,.98);
    if(hide){
      stroke(c,'M-3.5 -5.3 Q-4.7 -.9 -3.3 4.95 M2.95 -5.1 Q4.4 -.3 3.2 4.75','#92704f',1);
    }else{
      piece(c,'M-3.9 3.6 Q-3.6 .8 -1.9 -.6 Q-3.45 -1.5 -4.3 -4.9 Q-.7 -4 1.1 -2 Q3.4 -3.3 4.2 -5.25 Q4.45 -1.65 1.9 .6 Q.75 1.6 .2 4Z',p.lining);
    }
    oval(c,-.2,-.25,2.05,2.4,hide?'#9a7857':p.metal,p.ink,.9);
    oval(c,-.8,-1.1,.75,.76,hide?'#d6b685':p.polish);
  }else{
    const rim=age===6?p.metal:age===5?p.metalShade:p.lining;
    piece(c,'M-6.15 -6.5 Q-5.9 -7.55 -3.9 -8.2 L.2 -10.3 L5.6 -7.5 Q7.15 -6.75 7.25 -4 L6.5 2.25 Q5.5 6.6 -.4 10.3 Q-6.2 7.4 -7.1 2.6 L-7.4 -3.85Z',wash(c,-7,-10,7,9,p.polish,rim),p.ink,1.4);
    piece(c,'M-4.95 -5.65 L.1 -8.2 L5.2 -5.6 L5.5 -.1 Q5.18 4.25 -.35 7.7 Q-5.15 5.65 -5.45 .8Z',wash(c,-5,-7,5,7,p.dye,p.dark),p.ink,.9);
    if(age===6){
      piece(c,'M-3.65 -4.75 L-1.8 -5.8 L-1.1 -.8 L.5 .3 L-.15 4.95 L-2.8 2.15Z',p.signal);
    }else if(age===2||age===4){
      piece(c,'M-.15 -5.4 L1.25 -2.1 L.9 -.65 Q3.65 -.85 3.5 -3 Q5.35 .45 1.15 1.5 L.05 4.6 L-.9 1.4 Q-4.2 .2 -3.85 -2.2 Q-2.75 -.55 -1 -.75 L-1.35 -2.05Z',p.lining);
    }else{
      oval(c,.1,-.15,1.45,1.7,p.lining,p.ink,.74);
    }
  }
  c.restore();
}

function spear(c,p,age){
  stroke(c,'M-2.3 6.3 L10.1 -15.6',p.ink,3.15);
  stroke(c,'M-2.3 6.3 L10.1 -15.6','#bb9466',1.7);
  piece(c,'M7.85 -12.45 L9.4 -19.25 L15.4 -26.45 L13.8 -17.55 L10.45 -12.65Z',
    age===0?'#cac4aa':age===1?p.polish:'#d1d6c8',p.ink,1.15);
  stroke(c,'M10 -15.9 L13.65 -23.35',p.metalShade,.91);
  if(age===1)piece(c,'M8.8 -16.1 Q4.1 -16.25 1.55 -19.4 Q2.65 -15 7.35 -13.25Z',p.lining,p.ink,.86);
  if(age===4)piece(c,'M9.23 -13.5 Q6.3 -10.9 1.9 -11.3 L3.3 -9.9 L.25 -8.85 Q6.9 -7.85 10.1 -12.22Z',p.dye,p.dark,.9);
}
function sword(c,p,age,short){
  c.save();if(short)c.scale(.82,.82);
  stroke(c,'M-1.85 3.65 L2.15 -2.65',p.ink,3);
  stroke(c,'M-1.65 3.45 L2.25 -2.7',p.boots,1.65);
  if(age===0){
    piece(c,'M.75 -3 L3 -7.9 L8 -12.1 L10.7 -15.8 L10.95 -11 L8.65 -6.15 L4.05 -1.15Z','#b6ad98',p.ink,1.12);
    stroke(c,'M3.55 -4.15 L8.7 -11.8','#e4d8ab',.95);
  }else if(age===6){
    piece(c,'M.1 -3.55 L3.3 -6.2 L9.35 -9.2 L17.7 -17.1 L16.3 -12.1 L12.35 -7.55 L5.15 -1.6 L2.3 -.6Z',p.signal,p.ink,1.12);
    stroke(c,'M4.1 -4.15 L10.75 -8.2 L14.95 -12.45','#f3ffe5',1.06);
  }else if(age===3||age===4){
    piece(c,'M.72 -2.9 Q8.2 -8.3 14.05 -16.1 L14.95 -18.4 Q16.45 -12.55 11.3 -7.15 L4.2 -1.45Z','#c8cec1',p.ink,1.03);
    stroke(c,'M4 -3.62 Q9.15 -7.9 12.92 -13.67','#f5ead0',1);
  }else{
    piece(c,'M.15 -3.2 L2.25 -5.7 L14.15 -17.85 L12.95 -13.25 L4.05 -1.6Z',age===1?p.polish:'#c7ccbf',p.ink,1.1);
    stroke(c,'M3.65 -4.6 L11.8 -13.95',age===1?p.metalShade:'#8c9a93',.85);
  }
  stroke(c,'M-.9 -4.8 L5.15 -1.25',p.ink,2.25);
  stroke(c,'M-.7 -4.65 L5 -1.4',p.lining,1.25);
  c.restore();
}
function heavyTool(c,p,age){
  if(age===6){
    piece(c,'M-3.4 1.7 L-4.4 -3.45 L-.05 -9.4 L5 -10.8 L10.5 -7.25 L10.6 -2 L6.15 2.85 L1.9 3.25Z',wash(c,-4,-9,10,4,p.polish,p.metal),p.ink,1.3);
    piece(c,'M.15 -7.2 L4.7 -8.5 L8.8 -5.85 L7.7 -3.5 L3.3 -4.65 L.85 -3.55Z',p.dark);
    stroke(c,'M1.4 -6.2 L4.65 -7.1 L7.85 -5.55',p.signal,1.3);
  }else{
    stroke(c,'M-2.1 4.4 L6.85 -10.4',p.ink,3.7);
    stroke(c,'M-1.95 4.25 L6.85 -10.4',p.boots,2);
    const mat=age===0?'#a7a58c':age===1?p.lining:p.metal;
    piece(c,'M3.32 -8.8 L.8 -12.65 L1.48 -16.35 L5.1 -18.15 L9.4 -17.9 L13.65 -15.1 L14.15 -11.15 L11.4 -8 L7.1 -6.8Z',wash(c,4,-18,11,-7,p.polish,mat),p.ink,1.35);
    piece(c,'M3.45 -11.8 L5.4 -13 L9.55 -12.85 L13.45 -14.1 L13.45 -11.35 L10.45 -8.7 L7.2 -7.65Z',age===0?'#8d8876':p.metalShade);
    stroke(c,'M3.2 -15.35 L5.4 -16.65 L9.1 -16.25',p.polish,1.05);
  }
}
function fieldCarbine(c,p){
  piece(c,'M-6.6 .7 L-7.95 -2.1 L-5.55 -4.0 L.9 -5.1 L8.2 -9.5 L11.65 -9.4 L13.55 -11.45 L17.7 -13.65 L18.75 -11.75 L12.3 -7.9 L11.8 -6.65 L4.25 -2.6 L3.3 .4 L1.35 1.2 L.4 -.9 L-1.55 -1.25Z',p.dark,p.ink,1.1);
  stroke(c,'M1.85 -4.8 L9.35 -8.1 L11.1 -8.1',p.metal,1.42);
  stroke(c,'M12.25 -8.65 L17.85 -12.08',p.polish,.74);
}
function leftArm(c,p,role,age){
  piece(c,'M-5.35 -32.2 Q-11.4 -33.8 -13.95 -29.45 Q-16.55 -24.8 -14.45 -21.4 L-10.45 -18.35 L-6.7 -20.5 L-9.45 -24.05 L-6.15 -27.4Z',wash(c,-14,-32,-6,-19,p.dye,p.fold),p.ink,1.2);
  if(role==='guard'){shield(c,p,age);return;}
  piece(c,'M-14.3 -23.8 Q-12.5 -24.9 -9.9 -22.7 L-7.25 -19.75 L-8.6 -17.5 L-11.25 -17.45 Q-14.15 -18.1 -15 -20.75Z',age===6?p.metal:p.skin,p.ink,1.12);
  if(role==='brute'){
    piece(c,'M-15.7 -26.5 Q-13 -27.6 -10.65 -25.6 L-8.9 -21.15 L-10.2 -17.35 L-14.2 -16.5 Q-18 -18.25 -18 -22.75Z',wash(c,-17,-25,-9,-17,age===0?p.lining:p.polish,age===0?p.boots:p.metalShade),p.ink,1.25);
    stroke(c,'M-16.2 -22.3 L-13.9 -22.95 L-11.45 -21.75',age===6?p.signal:p.lining,1.1);
  }
}
function forearm(c,p,role,age){
  // Coordinates are relative to the weapon shoulder at (6,-32).
  const staff=role==='guard'&&(age<=2||age===4)||role==='captain'&&(age===1||age===4);
  c.save();c.translate(9.35,7.05);
  if(role==='courier'){
    // The payload and its effects are separate world objects; its carrier
    // keeps a gloved hand free for the handle.
    piece(c,'M1.1 .55 L1.45 -3.85 L3.3 -6.1 L4.6 -5 L3.55 -2.6 L4.05 .4Z',p.lining,p.ink,.85);
  }else if(age===5&&role!=='runner')fieldCarbine(c,p);
  else if(role==='brute')heavyTool(c,p,age);
  else if(staff)spear(c,p,age);
  else sword(c,p,age,role==='runner');
  c.restore();
  piece(c,'M-3.2 -3.2 Q.05 -5 3.65 -3.6 Q6.7 -2.35 7.25 .65 L7.05 3.15 L9.05 4.4 L8.2 8.35 L5.15 9 L1.05 5.85 L-1 4.45 Q-3.85 2.3 -3.2 -3.2Z',wash(c,-2,-4,7,8,role==='brute'&&age===0?p.skinLight:p.lit,role==='brute'&&age===0?p.skin:p.dye),p.ink,1.12);
  piece(c,'M-2.45 -2.8 Q-.25 -4.2 2.45 -3.1 Q3.95 -2.4 4.5 -.9 Q2.35 -2.25 .1 -1.8 L-1.65 -.45Z',age===0&&role==='brute'?p.skinLight:p.lit);
  stroke(c,'M1.5 3.4 Q3.95 3.65 5.55 1.65',age===0&&role==='brute'?p.skinShade:p.fold,.93);
  if(age===6||role==='brute'&&age!==0){
    piece(c,'M-3.5 -2.15 Q-.3 -5.5 4.2 -3.95 L6.55 -1.6 L4.75 1.4 L1.6 2.55 L-2.9 1.15Z',wash(c,-3,-5,5,2,p.polish,p.metal),p.ink,1);
    if(age===6)stroke(c,'M-1.15 -.8 L1.15 .05 L3.8 -1.3',p.signal,.92);
  }
  piece(c,'M6.5 3.2 Q7.9 2 9.25 3.95 L9.3 6.8 L7.4 8.9 L5.5 7.7Z',age===6?p.metal:p.dark,p.ink,.88);
  piece(c,'M8.5 4.35 Q9.55 2.55 11 2.95 Q11.85 3.35 11.6 4.3 Q13.2 4.25 13.1 5.5 L12.75 7.8 Q12.35 9.05 11 9.2 L8.4 8.75 L7.7 7.05Z',age===6?p.metalShade:p.skin,p.ink,1);
  stroke(c,'M10.1 4.6 Q11 4.2 11.65 4.62',age===6?p.metal:p.skinLight,.82);
  stroke(c,'M11.15 6.65 L12.45 6.8',age===6?p.ink:p.skinShade,.7);
}

// The back of the neck overlaps the collar. Preserve the shape of each
// period's crown while replacing the face, visor and front insignia.
function backHead(c,p,role,age){
  const captain=role==='captain',runner=role==='runner',guard=role==='guard';
  c.save();c.translate(role==='brute'?-1:runner?1.6:0,captain?-36.5:role==='brute'?-33.1:-35.3);
  if(role==='brute')c.scale(.94,.94);
  if(runner)c.scale(1.07,.96);
  if(age===6){
    const top=role==='courier'?p.lit:p.polish;
    piece(c,'M-13 -10 L-13 -18 L-8 -24 L1 -26 L9 -23 L13 -17 L11 -9 L7 -4 L5 -1 L-5 -2 L-11 -5Z',wash(c,-9,-25,4,-3,top,p.metalShade),p.ink,1.35);
    piece(c,'M-12 -13 L0 -11 L6 -13 L10 -18 L12 -15 L10 -10 L4 -6 L-6 -7 L-12 -10Z',p.ink);
    stroke(c,'M-10 -11 L-3 -9.5 L1 -9.5 M5 -10 L8 -12',p.signal,1.45);
    stroke(c,'M-8 -19 L-4 -22 L.5 -23',top,1.35);
  }else{
    const hair=wash(c,-12,-18,5,-3,blend(p.hair,p.lining,.32),p.hair);
    oval(c,.15,-12,12.25,11.7,hair,p.ink,1.2);
    piece(c,'M5 -15 L12 -16 L11.6 -11 L13 -9.4 L11.6 -8.6 L9.8 -4 L5.2 -3.3Z',p.skinShade,p.ink,.98);
    if(age===5)modernHead(c,p,role);
    else ancientHead(c,p,role,age);
    piece(c,'M-11.8 -12.6 Q-3 -10 7.4 -15.7 L6 -6 L2 -.35 L-6 -1.1 L-10.9 -4.9Z',hair);
    const plated=age===1||age===3||age===2&&(captain||role==='brute');
    if(plated){
      piece(c,'M-12 -16.7 Q-6 -14 7 -17.8 L6 -9.4 L3.8 -3.1 Q-5 .3 -12 -5.1Z',wash(c,-11,-16,3,-3,p.metal,p.metalShade),p.ink,1);
      stroke(c,'M-10 -12.7 Q-4 -10.6 4 -13 M-10 -9.2 Q-4 -7 3 -9',p.polish,.8);
      stroke(c,'M-10 -12 Q-4 -9.6 4 -12 M-10 -8.4 Q-4 -6 3 -8.2',p.ink,.8);
    }else{
      stroke(c,'M-9 -11 Q-9 -6.5 -6.7 -5.1 M-5 -10 Q-5 -5 -3.6 -3.7',blend(p.hair,p.lining,.4),.98);
      if(age===4&&!runner){
        stroke(c,'M-3 -5 Q-8 1 -6 6 Q-5 9 -9 12',p.ink,3.3);
        stroke(c,'M-3 -5 Q-8 1 -6 6 Q-5 9 -9 12',p.boots,1.5);
        oval(c,-6.9,9.5,1.25,1,p.lining);
      }
    }
    oval(c,6.35,-8.1,2.35,3.15,p.skin,p.ink,.89);
    stroke(c,'M5.6 -8.9 Q6.35 -10.1 7 -8.35',p.skinShade,1);
    if(age===0){
      stroke(c,'M-10.9 -15.4 Q-4 -12.5 6.4 -15.3',guard?p.ally:p.dye,2.1);
      oval(c,-6.5,-14.5,1.6,1.8,p.lining,p.ink,.75);
    }
  }
  if(captain)captainHead(c,p,age);
  c.restore();
}
function backCoat(c,p,role,age){
  const captain=role==='captain',runner=role==='runner';
  torso(c,p,role,age);
  leftArm(c,p,role,age);
  farShoulder(c,p,role,age);
  if(captain&&age!==5){
    const edge=age===6?p.signal:p.accent;
    piece(c,'M-8 -37 Q-3 -39 6 -36 L6 -27 Q2 -22 4.5 -11 L-.5 -13 Q-5 -10 -13 -9.6 L-10.3 -14.7 L-17 -13 Q-10 -21 -12 -28Z',wash(c,-10,-34,5,-12,p.lit,p.dark),p.ink,1.3);
    stroke(c,'M-8.6 -17 Q-5 -20 -4.6 -28 M-.1 -28 Q-2 -21 .3 -16',p.fold,1.5);
    stroke(c,'M-10 -11.5 L-.7 -14.3 L2.6 -13',edge,1.05);
    piece(c,'M-7 -26 L-3.5 -30 L.2 -26 L-3.5 -20Z',edge,p.dark,.82);
  }else if(runner){
    stroke(c,'M-11.7 -33 Q-3 -31 8 -20',p.dark,3.8);
    stroke(c,'M-11.7 -33 Q-3 -31 8 -20',p.lining,2.14);
    flyingScarf(c,p,age);
  }else if(age===5||role==='courier'){
    piece(c,'M-10 -33 L0 -35 L6 -32 L5 -20 L1 -16 L-9 -17 L-12 -22Z',p.dark,p.ink,1.3);
    piece(c,'M-9 -31 L.5 -33 L4 -30 L3 -25 L-7 -24 L-10 -26Z',p.fold,p.ink,1);
    stroke(c,'M-8 -23 L1 -24 M-7 -19 L.8 -20',p.lit,1.06);
    stroke(c,'M-6 -32 L-5 -24 M-1 -32 L0 -25',p.lining,.9);
  }else if(age===0){
    piece(c,'M-11 -32 Q-5 -38 7 -35 L8 -25 L3 -22 L.5 -25 L-3 -23 L-4 -26 L-8 -24Z',wash(c,-10,-36,5,-24,'#ecd6a3','#937055'),p.ink,1.08);
    stroke(c,'M-7 -31 L-6 -28 M-4 -30 L-2 -28 M0 -30 L1.8 -28.5','#f6da9b',1.14);
  }else{
    piece(c,'M-11 -31 Q-6 -36 6 -32 L7 -23 L2 -20 L-7 -21 L-11 -24Z',wash(c,-9,-34,4,-20,p.metal,p.metalShade),p.ink,1.15);
    stroke(c,'M-9 -29 Q-3 -25 5 -28 M-9 -25 Q-3 -21 5 -24',p.ink,1.5);
    stroke(c,'M-9 -29.5 Q-3 -25.5 5 -28.5 M-9 -25.6 Q-3 -21.6 5 -24.6',p.polish,.85);
    stroke(c,'M-8 -34 L1.6 -21',age===6?p.signal:p.lining,1.6);
  }
  piece(c,'M-8 -37 Q-3 -41 5 -37 L5 -32.5 L-1 -30.7 L-8 -33Z',p.dark,p.ink,1);
  backHead(c,p,role,age);
}

function upperBody(c,p,role,age){
  torso(c,p,role,age);
  farShoulder(c,p,role,age);
  // A short neck and collar overlap the tunic. The face remains framed by
  // an uninterrupted value change from cheek to neck.
  piece(c,'M-3.7 -39.1 L4.6 -38.7 L5.6 -35.25 L2.7 -33.3 L-.35 -33.85 L-3.7 -35.55Z',p.skinShade,p.dark,.9);
  head(c,p,role,age);
  leftArm(c,p,role,age);
}

// These rectangles are in the four-times working grid. Sprites are made once
// per material/role. Arms and legs rotate at their joints without rebaking.
const sprites=new Map();
const bodyBox=[-37,-76,60,70],legBox=[-7,-4,16,21],armBox=[-6,-22,38,39];
function artwork(c,key,box,portrait,draw,sun=0){
  const cacheKey=key+(portrait?'/detail':sun<0?'/west':sun>0?'/east':'');
  let sprite=sprites.get(cacheKey);
  if(!sprite){
    const density=portrait?3:1.65;
    const canvas=c.canvas?.ownerDocument?.createElement?.('canvas') ??
      (typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):null);
    if(!canvas){draw(c);return;}
    const [x,y,w,h]=box;
    canvas.width=Math.ceil(w*density);canvas.height=Math.ceil(h*density);
    const tc=canvas.getContext('2d');
    tc.setTransform(density,0,0,density,-x*density,-y*density);
    tc.lineCap='round';tc.lineJoin='round';draw(tc);
    // Keep the warm key light on screen left when the sprite is mirrored.
    if(sun){
      const tone=tc.createLinearGradient(-14*sun,-49,13*sun,-31);
      tone.addColorStop(0,'#fff0b73f');tone.addColorStop(.42,'#ffbb6500');
      tone.addColorStop(.7,'#2a183522');tone.addColorStop(1,'#16203a4c');
      tc.globalCompositeOperation='source-atop';
      tc.fillStyle=tone;tc.fillRect(x,y,w,h);
    }
    sprite={canvas,x,y,w:canvas.width/density,h:canvas.height/density};
    sprites.set(cacheKey,sprite);
  }
  c.drawImage(sprite.canvas,sprite.x,sprite.y,sprite.w,sprite.h);
}

function limb(c,key,p,role,age,back,step,portrait,depth){
  const wide=role==='brute'?1.2:role==='runner'?.88:1;
  const side=back?-1:1;
  c.save();c.translate(side*(role==='brute'?5.2:3.8),-14.9+features[role].hip);
  const reach=role==='runner'?.40:role==='brute'?.17:.265;
  // A stride projected along the road narrows as the path turns north or
  // south. The boot reaching toward the camera also lands a little lower.
  c.rotate(-side*(step*reach*(1-.68*depth*depth)+(role==='runner'?.135:.055)));
  c.scale(wide,(role==='runner'?1.13:1)+side*depth*step*.115);
  artwork(c,key+(back?'/far':'/near'),legBox,portrait,tc=>leg(tc,p,age,back));
  c.restore();
}

/** Complete three-quarter miniature, facing right. The origin is at its feet.
 * Riding mode omits both legs. The caller supplies the horse and its stirrups. */
export function paintCharacterGear(ctx,kind,friendly,age,time,phase,attacking=false,options={}){
  const era=Math.max(0,Math.min(6,age|0));
  const role=options.siege&&era>=4?'courier':friendly?'guard':
    kind==='runner'||kind==='brute'||kind==='captain'?kind:'raider';
  const p=costume(role,era),key=role+'/'+era,portrait=!!options.portrait;
  const onFoot=!portrait&&!options.riding;
  const depth=onFoot?(options.headingY??0):0;
  const rear=depth<-.45;
  const light=onFoot?(options.facing===-1?-1:1):0;
  const cycle=(time||0)*(role==='runner'?11.4:7.15)+(phase||0);
  const step=Number.isFinite(options.step)?Math.max(-1,Math.min(1,options.step)):Math.sin(cycle);
  const reach=attacking?Math.max(0,Math.sin(cycle*1.3)):0;
  ctx.save();ctx.scale(.25,.25);ctx.lineCap='round';ctx.lineJoin='round';
  if(!options.riding){
    limb(ctx,key,p,role,era,true,step,portrait,depth);
    limb(ctx,key,p,role,era,false,step,portrait,depth);
  }
  // Runner leans from its hips into the route. Its head and scarf move
  // with the torso, and its independent stride reaches beyond the coat.
  const lean=p.lean*(1-.62*depth*depth);
  ctx.transform(p.width,0,-lean,1,-15*lean,features[role].hip-Math.abs(step)*.65);
  // From behind the shoulder, the arm passes to the far side of the coat.
  if(!rear)artwork(ctx,key+'/coat',bodyBox,portrait,tc=>upperBody(tc,p,role,era),light);
  ctx.save();ctx.translate(6,-32+depth*2);
  ctx.rotate(step*.042+reach*(era===5?.12:.48)+depth*.13);
  ctx.scale(1-depth*depth*.22,1);
  artwork(ctx,key+'/arm',armBox,portrait,tc=>forearm(tc,p,role,era));
  ctx.restore();
  if(rear)artwork(ctx,key+'/back',bodyBox,false,tc=>backCoat(tc,p,role,era),light);
  ctx.restore();
}
