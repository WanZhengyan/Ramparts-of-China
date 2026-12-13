// Late-era siege warnings, impacts and tower status. Coordinates are local
// to the 1000 × 600 battlefield. The simulation owns the timers and health.
const TAU = Math.PI * 2;
const ink = '#553d35';
const amber = '#ffb25c';
const light = '#ffedb5';
const ward = '#95ffec';
const jade = '#68dfb0';
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

function stroke(c, points, color, width) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const p of points.slice(1)) c.lineTo(...p);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}

function shape(c, points, fill, edge, width = 1) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const p of points.slice(1)) c.lineTo(...p);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); }
}

function circle(c, x, y, r, color) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  c.fillStyle = color; c.fill();
}

function arc(c, x, y, r, start, end, color, width) {
  c.beginPath(); c.arc(x, y, r, start, end);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

function star(c, x, y, r, color) {
  shape(c, [[x,y-r],[x+r*.24,y-r*.24],[x+r,y],[x+r*.24,y+r*.24],
    [x,y+r],[x-r*.24,y+r*.24],[x-r,y],[x-r*.24,y-r*.24]], color);
}

function towerScale(t, sizes) {
  return t?.type === 'barracks' || t?.type === 'stable' ? sizes.production : sizes.tower;
}

function shield(c, x, y, size, filled) {
  c.save();
  c.translate(x, y); c.scale(size, size);
  const outline = [[0,-5],[4.4,-3.4],[3.7,.8],[2.2,3.5],[0,5],[-2.2,3.5],[-3.7,.8],[-4.4,-3.4]];
  shape(c, outline, filled ? '#437e77' : '#58635e', filled ? '#c8f7db' : '#abae99', 1.2);
  if (filled) stroke(c, [[-2,-1],[0,1],[2.6,-2.1]], ward, 1.2);
  c.restore();
}

function power(c, x, y, size, color) {
  arc(c, x, y, size, -Math.PI*.27, Math.PI*1.27, color, size*.3);
  stroke(c, [[x,y-size*1.38],[x,y-size*.03]], color, size*.33);
}

function towerCondition(c, tower, g, sizes) {
  if (!(tower.maxHp > 0)) return;
  const hp = clamp(tower.hp / tower.maxHp);
  if (hp >= 1 && !tower.ward && !tower.offline) return;
  const scale = towerScale(tower, sizes);
  const x = tower.x, y = tower.y + 10*scale;
  const damaged = hp < 1 || tower.offline;
  const radius = 8.8*scale;
  c.save();
  if (damaged) {
    const railHeight = 2.7*scale;
    c.fillStyle = '#394741'; c.fillRect(x-radius-.65,y-.65,radius*2+1.3,railHeight+1.3);
    c.fillStyle = tower.offline ? '#804941' : '#795d4c';
    c.fillRect(x-radius,y,radius*2,railHeight);
    c.fillStyle = tower.offline ? '#efac6b' : hp < .32 ? '#ff8864' : '#a6d3a0';
    c.fillRect(x-radius,y,radius*2*hp,railHeight);
    // A thin highlight keeps the bar readable on both bright and dark roads.
    if (hp > .04) {
      c.fillStyle = '#eacfa3'; c.fillRect(x-radius,y,radius*2*hp,.55*scale);
    }
    if (tower.offline) {
      const badgeX = x-radius-4*scale;
      circle(c,badgeX,y+scale,3.8*scale,'#643e38');
      power(c,badgeX,y+1.3*scale,2.1*scale,'#ffca88');
      for (let i = 0; i < 2; i++) {
        const phase = (g.time*.53 + i*.5 + tower.slotId*.17) % 1;
        c.save(); c.globalAlpha *= Math.sin(phase*Math.PI)*.55;
        const sx = x + (i*3-2 + Math.sin(phase*3.5+i)*2)*scale;
        const sy = tower.y - (17 + 8*phase)*scale;
        arc(c,sx,sy,(1.8+phase*1.6)*scale,-1.25,1.72,'#554c45',1.4*scale);
        c.restore();
      }
    }
    const healing = g.phase === 'intermission' || (g.phase === 'wave' && g.time-tower.lastHitAt >= 5);
    if (healing) {
      const phase = (g.time*.8 + tower.slotId*.19) % 1;
      const hx = x+radius*.56, hy = y-(2.4+phase*5)*scale;
      c.save(); c.globalAlpha *= .34+.66*Math.sin(phase*Math.PI);
      const r = 1.7*scale;
      stroke(c,[[hx-r,hy],[hx+r,hy]],'#274f44',2.1*scale);
      stroke(c,[[hx,hy-r],[hx,hy+r]],'#274f44',2.1*scale);
      stroke(c,[[hx-r,hy],[hx+r,hy]],jade,scale);
      stroke(c,[[hx,hy-r],[hx,hy+r]],jade,scale);
      c.restore();
    }
  }
  if (tower.ward) {
    const sx = damaged ? x+radius+4.6*scale : x+8*scale;
    const sy = damaged ? y+1.1*scale : y-.7*scale;
    shield(c,sx,sy,.7*scale,!(tower.wardCooldown>0));
    if (tower.wardCooldown>0) {
      const spin=g.time*1.8;
      arc(c,sx,sy,4.1*scale,spin,spin+Math.PI*.8,'#bad3ba',.75*scale);
    }
  }
  c.restore();
}

function kite(c, x, y, r, angle) {
  c.save(); c.translate(x,y); c.rotate(angle);
  shape(c,[[-r*.55,0],[-r*.15,-r*.77],[r,0],[-r*.18,r*.49]],'#d97745',ink,1);
  shape(c,[[-r*.55,0],[r,0],[-r*.18,r*.49]],'#ffce76');
  stroke(c,[[-r*.45,0],[-r*1.1,r*.36],[-r*1.65,-r*.15]],'#ed9256',1.4);
  c.restore();
}

function wavefront(c, x, y, angle, radius, color, width) {
  arc(c,x,y,radius,angle-.71,angle+.71,color,width);
}

function targetBrackets(c, target, progress, phase, scale) {
  c.save();
  c.translate(target.x,target.y); c.scale(scale,scale);
  const r=13-5*progress, alpha=c.globalAlpha;
  c.globalAlpha = alpha*(.65+.35*progress);
  for (let i=0; i<4; i++) {
    const angle=Math.PI*.24+i*Math.PI/2;
    arc(c,0,0,r,angle,angle+.52,ink,2.4);
    arc(c,0,0,r,angle,angle+.52,progress>.77 ? '#ffdf92' : '#dd863f',1.2);
  }
  if (progress>.6) {
    // A closing ring plus a small inward arrow reads as a threat even
    // against foliage or behind friendly attack particles of similar color.
    c.globalAlpha = alpha*progress;
    const lift=1+Math.sin(phase)*.7;
    shape(c,[[-2.4,-r-3.6-lift],[2.4,-r-3.6-lift],[0,-r+1-lift]],light,ink,.7);
  }
  c.restore();
}

function drawWarning(c, enemy, target, age, g, sizes) {
  const p=clamp(1-enemy.aimTime/(enemy.aimDuration||1));
  const x=enemy.x, y=enemy.y-10.6*sizes.unit;
  const tx=target.x, ty=target.y;
  const dx=tx-x, dy=ty-y, length=Math.hypot(dx,dy);
  const angle=Math.atan2(dy,dx);
  const phase=g.time*9+enemy.id*.37;
  const scale=clamp(sizes.unit/1.6,.78,1.35);
  c.save();
  c.globalAlpha *= .3+.63*p;
  c.setLineDash([2.4*scale,(6.3-2.4*p)*scale]);
  c.lineDashOffset=-g.time*13;
  c.beginPath(); c.moveTo(x,y);
  if (age===4) c.quadraticCurveTo((x+tx)/2,(y+ty)/2-Math.min(39,length*.2),tx,ty);
  else c.lineTo(tx,ty);
  c.strokeStyle=age===6?'#d88096':'#ed974c'; c.lineWidth=(1.35+.4*p)*scale; c.stroke();
  c.setLineDash([]);
  if (age===4) {
    kite(c,x+Math.cos(angle)*6*scale,y-3*scale,(3.6+2*p)*scale,angle-.35);
  } else if (age===5) {
    const r=(4+2*p)*scale;
    circle(c,x,y,1.8*scale,light);
    wavefront(c,x,y,angle,r,amber,1.5*scale);
    wavefront(c,x,y,angle,r+4*scale,light,scale);
  } else {
    c.save(); c.translate(x,y); c.rotate(angle);
    const r=(4+p*3)*scale;
    shape(c,[[-r,0],[0,-r*.65],[r,0],[0,r*.65]],'#784858','#ffb987',1.3*scale);
    star(c,0,0,2.4*scale,'#ffe2ad');
    c.restore();
  }
  c.restore();
  targetBrackets(c,target,p,phase,scale);
}

function attackTrace(c, age, ax, ay, bx, by, t, s) {
  const dx=bx-ax, dy=by-ay, length=Math.hypot(dx,dy)||1, angle=Math.atan2(dy,dx);
  c.save();
  if (age===4) {
    const lift=Math.min(39,length*.17);
    const along=u=>[ax+dx*u,ay+dy*u-4*u*(1-u)*lift];
    const end=clamp(.34+t*2.5), tail=clamp(end-.32*(1-t));
    const trail=Array.from({length:7},(_,i)=>along(tail+(end-tail)*i/6));
    c.globalAlpha*=1-t;
    stroke(c,trail,'#9d573b',3.9*s); stroke(c,trail,amber,2.15*s);
    if (end<1) {
      const [x,y]=along(end);
      kite(c,x,y,5.4*s,Math.atan2(dy-4*(1-2*end)*lift,dx));
    }
  } else if (age===5) {
    c.globalAlpha*=1-t;
    const end=clamp(.35+t*2);
    c.setLineDash([6*s,7*s]); c.lineDashOffset=-t*24;
    stroke(c,[[ax,ay],[ax+dx*end,ay+dy*end]],'#c78044',1.6*s); c.setLineDash([]);
    for(let i=0;i<4;i++){
      const u=end-i*.13;
      if(u<=0 || u>1)continue;
      const r=(4.2+5.5*u)*s;
      const x=ax+dx*u,y=ay+dy*u;
      wavefront(c,x,y,angle,r,ink,2.7*s);
      wavefront(c,x,y,angle,r,i===0?light:amber,1.5*s);
    }
  } else {
    c.globalAlpha*=Math.max(0,1-t*1.45);
    const nx=-dy/length,ny=dx/length;
    const seam=[0,.22,.41,.48,.63,.78,1].map((u,i)=>{
      const lateral=[0,2,-3,5.5,-3.5,2,0][i]*s;
      return [ax+dx*u+nx*lateral,ay+dy*u+ny*lateral];
    });
    stroke(c,seam,'#77516c',5.6*s); stroke(c,seam,'#ea938b',2.9*s);
    stroke(c,seam,'#ffe4aa',1.05*s);
    for (const i of [2,4]) {
      const [x,y]=seam[i], side=i===2 ? -1 : 1;
      shape(c,[[x,y],[x+nx*side*8*s-dx/length*2*s,y+ny*side*8*s-dy/length*2*s],
        [x+dx/length*3*s,y+dy/length*3*s]],'#f8b595');
    }
  }
  c.restore();
}

function impact(c, fx, age, x, y, t, s) {
  const alpha=1-t;
  c.save(); c.translate(x,y); c.scale(s,s);
  if (fx.kind==='block') {
    c.globalAlpha*=Math.min(1,alpha*1.6);
    const r=10+6*t;
    shape(c,[[0,-r*1.1],[r*.86,-r*.68],[r*.7,r*.36],[0,r],[-r*.7,r*.36],[-r*.86,-r*.68]],
      'rgba(81,167,158,.28)','#b2ffea',2*alpha+.6);
    stroke(c,[[-r*.46,-1],[-1,r*.34],[r*.54,-r*.39]],ward,2);
    const side=fx.toX>=fx.fromX?-1:1;
    for(let i=0;i<3;i++){
      const px=side*(r+4+14*t), py=-9+i*7+(i-1)*6*t;
      stroke(c,[[px,py],[px+side*(2+alpha*3),py-2]],light,1.25*alpha+.45);
    }
  } else if (fx.kind==='reboot') {
    c.globalAlpha*=alpha;
    const r=7+13*t;
    c.beginPath(); c.ellipse(0,5,r,r*.39,0,0,TAU); c.strokeStyle=jade; c.lineWidth=1.8; c.stroke();
    for(let i=0;i<2;i++){
      const cy=-2-i*5-7*t;
      stroke(c,[[-4,cy+2.6],[0,cy],[4,cy+2.6]],i===0?'#befbd5':'#64c9a1',2);
    }
  } else {
    c.globalAlpha*=Math.min(1,alpha*1.55);
    if (age===4) {
      for(let i=0;i<7;i++){
        const a=i*TAU/7+.18, r=5+18*t;
        stroke(c,[[Math.cos(a)*r,Math.sin(a)*r*.8],[Math.cos(a)*(r+4*alpha),Math.sin(a)*(r+4*alpha)*.8]],
          i%2===0?amber:'#c87448',1.7);
      }
      star(c,0,0,2+9*alpha*alpha,light);
    } else if (age===5) {
      const r=6+14*t;
      for (let i=0;i<3;i++) arc(c,0,0,r,i*TAU/3+.22,i*TAU/3+1.38,amber,1.45+.9*alpha);
      stroke(c,[[-8*alpha,-1],[0,-1],[2,-5*alpha],[4,2],[8*alpha,2]],light,1.7);
    } else {
      const r=6+11*t;
      for(let i=0;i<4;i++){
        const a=i*TAU/4+.45, x0=Math.cos(a)*r,y0=Math.sin(a)*r;
        shape(c,[[x0,y0],[x0+Math.cos(a+.8)*5,y0+Math.sin(a+.8)*5],
          [x0+Math.cos(a)*8*alpha,y0+Math.sin(a)*8*alpha]],i%2===0?amber:'#efacba');
      }
      star(c,0,0,3+9*alpha*alpha,'#ffe8b8');
    }
    if (fx.kind==='offline') {
      c.globalAlpha=alpha;
      circle(c,0,-11-6*t,5.8,'#563c3d');
      power(c,0,-10-6*t,3.1,'#ffbb84');
    }
    if (fx.amount>0) {
      c.font='bold 9px system-ui,sans-serif'; c.textAlign='center'; c.textBaseline='middle';
      c.lineWidth=2.15; c.strokeStyle='#694b3d'; c.fillStyle=light;
      const number='−'+Math.round(fx.amount), nx=11+4*t, ny=-9-11*t;
      c.strokeText(number,nx,ny); c.fillText(number,nx,ny);
    }
  }
  c.restore();
}

export function paintSiege(c,g,sizes,lens) {
  if (g.era<4) return;
  const ground=(x,y)=>lens?lens.project(x,y):{x,y};
  const size=y=>lens?lens.size(y):1;
  c.save(); c.lineCap='round'; c.lineJoin='round';
  for (const enemy of g.enemies) {
    if (!(enemy.aimTime>0) || enemy.hp<=0) continue;
    const tower=g.towers.find(t=>t.slotId===enemy.aimSlot);
    if (!tower || !(tower.maxHp>0) || tower.offline) continue;
    const target=ground(enemy.aimX??tower.x,enemy.aimY??tower.y);
    target.y-=12*towerScale(tower,sizes)*size(tower.y);
    const attacker={...enemy,...ground(enemy.x,enemy.y)};
    drawWarning(c,attacker,target,g.era,g,{unit:sizes.unit*size(enemy.y)});
  }
  for (const fx of g.siegeFx??[]) {
    if (!(fx.life>0) || !(fx.maxLife>0)) continue;
    const t=clamp(1-fx.life/fx.maxLife);
    const tower=g.towers.find(item=>item.x===fx.toX && item.y===fx.toY);
    const effectScale=clamp(sizes.unit*size(fx.toY)/1.55,.8,1.4);
    const {x,y:base}=ground(fx.toX,fx.toY);
    const y=base-12*towerScale(tower,sizes)*size(fx.toY);
    if (fx.kind!=='reboot') {
      const start=ground(fx.fromX,fx.fromY);
      attackTrace(c,g.era,start.x,start.y-10.6*sizes.unit*size(fx.fromY),x,y,t,effectScale);
    }
    impact(c,fx,g.era,x,y,t,effectScale);
  }
  for (const tower of g.towers) {
    const {x,y}=ground(tower.x,tower.y),s=size(tower.y);
    c.save();
    if (lens) c.transform(s,0,0,s,x-s*tower.x,y-s*tower.y);
    towerCondition(c,tower,g,sizes);
    c.restore();
  }
  c.restore();
}
