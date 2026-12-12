import {regimentProfile} from './regiments.mjs';

export const WARD_COST=40;

export function initDurability(tower,era,role){
  const vulnerable=era>=4 && (role==='ranged'||role==='marker');
  tower.maxHp=tower.hp=vulnerable?100:0;
  tower.lastHitAt=-Infinity;
  tower.ward=false;
  tower.wardCooldown=0;
  tower.offline=false;
}

function effect(g,kind,source,t,amount=0){
  g.siegeFx.push({kind,fromX:source.x,fromY:source.y,toX:t.x,toY:t.y,
    amount,life:.6,maxLife:.6});
}

export function restoreTowers(g,dt){
  for(const event of g.siegeFx)event.life-=dt;
  if(g.siegeFx.length)g.siegeFx=g.siegeFx.filter(event=>event.life>1e-9);
  const rest=g.phase==='intermission';
  for(const t of g.towers){
    if(!t.maxHp)continue;
    if(t.wardCooldown>0)t.wardCooldown=Math.max(0,12-(g.time-t.lastHitAt));
    if(t.wardCooldown<1e-9)t.wardCooldown=0;
    if(t.hp>=t.maxHp)continue;
    // Count only the fraction of a frame that lies past the grace period.
    const duration=rest?dt:Math.max(0,Math.min(dt,g.time-t.lastHitAt-5));
    const heal=Math.min(t.maxHp-t.hp,t.maxHp*(rest?.15:.05)*duration);
    t.hp+=heal;
    if(t.maxHp-t.hp<1e-8)t.hp=t.maxHp;
    g.siegeStats.healed+=heal;
    if(t.offline && t.hp+1e-8>=.30*t.maxHp){
      t.offline=false;
      g.siegeStats.restored++;
      effect(g,'reboot',t,t);
    }
  }
}

function strike(g,enemy,t,damage){
  const stats=g.siegeStats;
  t.lastHitAt=g.time;
  if(t.ward){
    const ready=t.wardCooldown===0;
    t.wardCooldown=12;
    if(ready){
      stats.blocked++;
      effect(g,'block',enemy,t);
      return;
    }
    damage/=2;
  }
  const amount=Math.min(t.hp,damage);
  t.hp-=amount;
  stats.hits++;
  stats.damage+=amount;
  if(t.hp<=1e-8){
    t.hp=0;
    t.offline=true;
    t.burstRemaining=0;
    t.laserStacks=0;
    t.beamTarget=null;
    stats.outages++;
  }
  effect(g,t.offline?'offline':'hit',enemy,t,amount);
}

export function cancelAim(enemy){
  enemy.aimTime=0;
  enemy.aimSlot=null;
  enemy.aimX=enemy.aimY=null;
  enemy.aimCooldown=2;
}

// An attacker spends a charge only after it has completed the visible windup.
// Returning true holds its ground for this step. No target means normal travel.
export function siegeAct(g,e,dt,interrupted){
  const profile=regimentProfile(g.era,e.kind,true);
  if((e.strikes??0)>=profile.charges)return false;
  if(interrupted){
    if(e.aimTime>0)cancelAim(e);
    return false;
  }
  if(e.aimTime>0){
    const target=g.towers.find(t=>t.slotId===e.aimSlot);
    if(!target || target.offline){
      cancelAim(e);
      return false;
    }
    e.aimTime-=dt;
    if(e.aimTime<=1e-9){
      strike(g,e,target,profile.power);
      e.lastTarget=target.slotId;
      e.strikes=(e.strikes??0)+1;
      cancelAim(e);
      e.aimCooldown=g.era===5?2.4:3.6;
    }
    return true;
  }
  if(e.aimCooldown>0){
    e.aimCooldown=Math.max(0,e.aimCooldown-dt);
    return false;
  }
  let best=profile.range**2,chosen=null;
  for(const t of g.towers){
    if(!t.maxHp||t.offline||(g.era===6&&t.slotId===e.lastTarget))continue;
    const d=(e.x-t.x)**2+(e.y-t.y)**2;
    if(d<=best){chosen=t;best=d;}
  }
  if(!chosen)return false;
  e.aimTime=e.aimDuration=profile.windup;
  e.aimSlot=chosen.slotId;
  e.aimX=chosen.x;
  e.aimY=chosen.y;
  return true;
}
