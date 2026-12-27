import {arcadeControls} from "@@arcade-boost.js@@";
import {regionHeight,regionOf,regionSites,spawnRegion} from "@@biomes.js@@";
import {checkPass,clearChannel,solid} from "@@passes.js@@";
import {acquire,difficulty,pilot,visible} from "@@targeting.js@@";
import {followTurn} from "@@atmosphere.js@@";
import {amount} from "@@stick.js@@";
import {createGame,clamp,levelAt} from "@@engine.js@@";
import {bossAt} from "@@campaign.js@@";
import {flattenAirfield} from "@@airport.js@@";
const {sin,cos,hypot,max,min,abs}=Math;
// Stable coordinates. Distance flown drives time of day, never terrain position.
export function elevation(x,z){return flattenAirfield(x,z,clearChannel(x,z,regionHeight(x,z)));} // airfield flatten last: no tunnel ditch through the runway
export function local(g,x,z){
 const a=x-g.x,b=z-g.z,c=cos(g.yaw),s=sin(g.yaw);
 return [a*c-b*s,a*s+b*c];
}
export function startFlight(mode,level,peace=false){
 const start=spawnRegion(level);return Object.assign(createGame(mode,level),{free:true,peace,x:start.x,z:start.z,y:8+max(0,elevation(start.x,start.z)),yaw:start.yaw,bank:0,trail:0,yawRate:0,turn:0,climb:0,alt:8,
  found:[],speed:8,loopAngle:0,loopBaseAlt:0,loopCooldown:0,looping:false,objects:[],nextWave:22,waves:0,lock:null,guide:0});
}
export function lockOn(g){
 let best=null,rank=Infinity;
 for(const o of g.objects){
  const [side,forward]=local(g,o.x,o.d),cost=abs(side)*1.5+forward;
  const cone=(g.lock===o.id?.41:.31)-difficulty(g)*.075;
  if(forward>1&&forward<130&&abs(side)<forward*cone+1.6&&abs((o.y??g.y)-g.y)<forward*.48+6&&cost<rank&&visible(g,o,elevation)){rank=cost;best=o}
 }
 return best;
}
function wave(g){
 const boss=++g.waves%7===0,n=boss||g.waves<3?1:difficulty(g)>.72?3:2;
 for(let i=0;i<n;i++){
  const a=g.yaw+(g.waves<=2?.12:[.23,-.41,.49][i])*Math.sin(g.waves*2),x=g.x+sin(a)*94,d=g.z+cos(a)*94;
  const boat=!boss&&g.waves%2===0&&elevation(x,d)<-1;
  g.objects.push({id:++g.serial,x,d,y:boat?0:max(g.y,elevation(x,d)+7),type:boss?'boss':boat?'enemy':'fighter',variant:boat?'boat':'',phase:a,flight:0,hp:boss?9:1,maxHP:boss?9:1,boss:boss?bossAt(g.d):null,encounter:true,fired:false});
 }
 g.nextWave=g.elapsed+(boss?18:g.waves<3?14:11-4*difficulty(g));
 if(boss)g.events.push({type:'region',label:bossAt(g.d).name});
}
export function fly(g,dt,k={}){
 if(g.over)return;
 g.elapsed+=dt;
 const bonus=arcadeControls(g,dt,g.crashTime?{}:k);
 if(g.crashTime>0){
  g.crashTime=Math.max(0,g.crashTime-dt);
  if(!g.crashTime){
   g.x=g.recover.x;g.z=g.recover.z;g.alt=8;g.y=8+max(0,elevation(g.x,g.z));
   g.yaw=cos(g.yaw)<0?Math.PI:0;g.turn=g.trail=g.bank=g.yawRate=g.climb=0;
   g.hostile=[];g.lock=g.tracking=null;
  }
  return;
 }
 const t=g.elapsed,steer=amount(k.right)- amount(k.left);
 followTurn(g,dt,steer);
 g.climb+=((amount(k.up)- amount(k.down))-g.climb)*(1-Math.exp(-5*dt));
 g.alt=clamp(g.alt+dt*g.climb*13,5,85);
 g.speed=(8+(g.p.initial-8)*clamp((t-6)/32,0,1))*bonus.speed;
 // Manual loop (Top Gun): hold pitch-up at speed+altitude and fly the whole
 // loop yourself — no button. Too slow/low or releasing pitch aborts it.
 const pitchIn=amount(k.up);
 if(!g.looping&&pitchIn>.72&&g.speed>15&&g.alt>20&&!g.loopCooldown){
  g.looping=true;g.loopAngle=0;g.loopBaseAlt=g.alt;g.events.push({type:'loopStart'});
 }
 if(g.looping){
  if(pitchIn<.35||g.speed<9){g.looping=false;g.loopAngle=0;g.events.push({type:'loopAbort'});}
  else{
   g.loopAngle+=dt*(1.55+g.speed*.022);
   g.alt=clamp(g.loopBaseAlt+Math.sin(g.loopAngle)*17,5,95);
   g.climb=Math.cos(g.loopAngle);
   if(g.loopAngle>=Math.PI*2){
    g.looping=false;g.loopAngle=0;g.alt=g.loopBaseAlt;g.loopCooldown=20;
    const behind=g.objects.some(o=>{if(o.dead||o.variant==='boat')return false;const[side,fwd]=local(g,o.x,o.d);return fwd>4&&fwd<95&&abs(side)<fwd*.45+4;});
    if(behind&&!g.peace){g.bonus+=500;g.events.push({type:'loopBonus',label:'🔄 LOOP! +500'});}
    else g.events.push({type:'loopDone'});
   }
  }
 }
 const s=sin(g.yaw),c=cos(g.yaw),step=dt*g.speed;
 g.x+=s*step;g.z+=c*step;g.d+=step;g.level=levelAt(g.d);
 const h=max(0,elevation(g.x,g.z)),ahead=max(0,elevation(g.x+s*10,g.z+c*10),elevation(g.x+s*19,g.z+c*19));
 g.y=max(h+5,g.y+(max(h+g.alt,ahead+6)-g.y)*(1-Math.exp(-dt*2.7)));
 g.shield=max(0,g.shield-dt);g.loopCooldown=max(0,(g.loopCooldown||0)-dt);
 checkPass(g,dt);
 if(g.crashTime>0)return;
 if((g.scan??0)<=t){
  g.scan=t+.25;
  for(const o of landmarks(g.x,g.z,38))if(!g.found.includes(o.name)){
   g.found.push(o.name);g.bonus+=250;g.events.push({type:'region',label:o.name+' · +250'});
  }
 }
 if(!g.peace&&!g.inside&&t>=g.nextWave)wave(g);
 for(const o of g.objects){
  o.flight+=dt;
  if(o.variant!=='boat'){
   pilot(g,o,dt,elevation);
   for(const p of g.gates){
    if(abs(o.d-p.z)<p.length/2+12&&abs(o.x-p.x)<p.width+2&&abs(o.x-p.x)>p.half-3)o.y=max(o.y,p.top+13);
   }
  }
  const skill=difficulty(g);
  const r=hypot(g.x-o.x,g.z-o.d);
  if(t>55&&r<65&&r>27&&local(g,o.x,o.d)[1]>0&&t>=(g.enemyReady||0)&&visible(g,o,elevation)){
   g.enemyReady=t+4.4-2.6*skill;
   const eta=r/(g.speed+17+skill*10),miss=(1-skill)*Math.sin(o.id*3.71)*3.3;
   g.hostile.push({id:++g.serial,x:o.x,d:o.d,y:o.y+1,speed:23,vx:(g.x+s*g.speed*eta-o.x+miss*c)/eta,vd:(g.z+c*g.speed*eta-o.d-miss*s)/eta,vy:(g.y-o.y-1)/eta,ttl:eta+.4});
  }
 }
 const target=lockOn(g);acquire(g,target,dt);g.fireTimer-=dt;
 if(k.fire&&g.fireTimer<=0){
  g.fireTimer=.21;g.events.push({type:'fire'});
  g.shots.push({id:++g.serial,x:g.x,d:g.z,y:g.y,target:g.lock,vx:s*105,vd:c*105,vy:0,ttl:1.75});
 }
 if(bonus.rocket){g.shots.push({id:++g.serial,x:g.x,d:g.z,y:g.y,target:g.lock,vx:s*105,vd:c*105,vy:0,ttl:1.75,rocket:true});g.events.push({type:'rocket'});}
 for(const b of [...g.shots,...g.hostile]){
  b.ttl-=dt;
  const o=b.speed?null:g.objects.find(o=>o.id===b.target&&!o.dead);
  if(o){
   const dx=o.x-b.x,dz=o.d-b.d,dy=(o.y||1)-b.y,r=hypot(dx,dz,dy);
   if(r<dt*105+1.4){
    b.ttl=0;
    o.hp-=b.rocket?2:1;
    if(o.hp<=0){
     o.dead=true;g.bonus+=o.boss?1200:150;
     g.events.push({type:o.boss?'bossDown':'hit',kind:o.variant||o.type,x:o.x,d:o.d,y:o.y||1,boss:o.boss?.index});
    }else g.events.push({type:'bossHit'});
    continue;
   }
   b.vx=105*dx/r;b.vd=105*dz/r;b.vy=105*dy/r;
  }
  b.x+=dt*b.vx;b.d+=dt*b.vd;b.y+=dt*b.vy;
  if(b.y<elevation(b.x,b.d)||g.gates.some(p=>solid(p,b.x,b.y,b.d))){b.ttl=0;continue}
  if(b.speed&&hypot(g.x-b.x,g.z-b.d,g.y-b.y)<1.9&&!g.shield){
   g.shield=6;b.ttl=0;g.events.push({type:'damage',reason:'Träffad'});if(--g.lives===0)g.over=true;
  }
 }
 g.objects=g.objects.filter(o=>!o.dead&&o.flight<24&&hypot(o.x-g.x,o.d-g.z)<180);
 g.hostile=g.hostile.filter(b=>b.ttl>0);g.shots=g.shots.filter(b=>b.ttl>0);
 g.score=Math.floor((g.d-g.startDistance)/5)+g.bonus;
}
export const sites=[
 {x:0,z:100,name:'Sundshamnen',type:'port'},
 {x:-20,z:176,name:'Fyrholmen',type:'light'},
 {x:55,z:210,name:'Höjdstaden',type:'city'},
 {x:-68,z:340,name:'Den gömda porten',type:'secret'}
];
export function landmarks(x,z,radius=330){
 const near=regionSites(x,z,radius,sites);
 for(let i=Math.floor((x-radius)/240);i<=Math.floor((x+radius)/240);i++)
 for(let j=Math.floor((z-radius)/240);j<=Math.floor((z+radius)/240);j++){
  const a=i*240+110,b=j*240+115;
  const r=regionOf(a);if(hypot(a-r.origin,b)<(r.stage===0?380:650)||hypot(a-x,b-z)>radius)continue;
  const h=elevation(a,b),kind=r.stage===1?(h<0?'light':'resort'):r.stage===2?'city':r.stage===4?(h<0?'glacier':'research'):r.stage===5?(h>8?'ruins':'oasis'):h<0?'port':h>8?'secret':h>4?'city':'light';
  near.push({x:a,z:b,type:kind,name:({port:'Havsstationen',city:'Bergsstaden',secret:'Den gömda porten',light:'Kustfyren',resort:'Öbyn',research:'Polarstationen',glacier:'Isfälten',ruins:'Ruinerna',oasis:'Oasen'})[kind]+' '+i+'·'+j});
 }
 return near;
}
export function structures(o){
 const blocks=[],h=max(0,elevation(o.x,o.z));
 const add=(a,b,y,w,t,l,c)=>blocks.push({x:o.x+a,z:o.z+b,y,w,t,l,c});
 if(o.type==='light'){
  for(let i=0;i<5;i++)add(0,0,h+i*1.35,2.1-i*.15,1.35,2.1-i*.15,i%2?0xc24329:0xfff0d7);
  add(0,0,h+6.75,2,1,2,0xffcf56);add(0,0,h+7.75,2.3,.55,2.3,0x263e48);
 }else if(o.type==='port'){
  add(-7,0,h+.25,18,.5,2,0x885738);add(-15,0,h+.25,2,.5,14,0xb88955);
  for(const a of [-6,-11]){
   add(a,-3,.18,2,.7,4.7,0xb34530);add(a,-3,.88,1.4,.85,2,0xe5e4d7);
  }
  add(-14,0,h+.75,.6,5,.6,0xf6b345);add(-11,0,h+5.75,7,.55,.65,0xf6b345);
 }else if(o.type==='city'){
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
   if(!i||!j)continue;
   const a=i*5,b=j*5,y=elevation(o.x+a,o.z+b);
   if(y<0)continue;
   const t=2+abs(sin(i*7+j*3))*8;
   add(a,b,y-.5,3.2,t,3.6,i%2?0x51778b:0xc2b59b);
   add(a,b,y+t-.5,3.4,.4,3.8,0xe6d6ad);
   add(a,b-1.82,y+t-1.6,2.5,.4,.1,0xffcf56);
  }
 }else{
  for(const a of [-5,5])add(a,0,h-2,2,12,2,0x385566);
  add(0,0,h+10,13,2,2,0x395964);add(0,0,h+9.5,9,.5,1.9,0x7affed);
 }
 return blocks;
}
