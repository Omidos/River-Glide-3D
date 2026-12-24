import {arcadeState,arcadeControls} from "@@arcade-boost.js@@";
import {amount} from "@@stick.js@@";
// Distance increases forward in the world. The same simulation drives both renderers.
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const hash=(n)=>{const a=Math.sin(n*127.1+311.7)*43758.5453123;return a-Math.floor(a)};
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
import {CAMPAIGN,LEVEL_DISTANCE,levelAt,weatherName,weatherAt,missionAt,stageAt,bossAt,blends} from "@@campaign.js@@";
export {LEVEL_DISTANCE,levelAt,weatherName,weatherAt};
export const cycle=d=>((d%1500)+1500)%1500;
export const coastFactor=d=>{const s=cycle(d);return smooth(260,390,s)*(1-.68*smooth(820,1040,s))*(1-smooth(1300,1500,s))};
export const regionAt=d=>{const s=cycle(d);return s<300||s>=1410?'river':s<920?'sea':'islands'};
export const regionName=d=>missionAt(d).name;
// Use a single stage calculation for most samples; only blend near boundaries.
function stageValue(d,fn){const i=stageAt(d),within=Math.max(0,d)%LEVEL_DISTANCE;if(within>=150&&within<=LEVEL_DISTANCE-150||d<150)return fn(i);const b=blends(d);let result=0;for(let j=0;j<6;j++)if(b[j])result+=b[j]*fn(j);return result;}
export const riverCenter=d=>{const base=4.8*Math.sin(d/48)+3.6*Math.sin(d/83)+1.4*Math.sin(d/22);return base+stageValue(d,i=>i===1?8*Math.sin(d/139):i===2?-base*.64:i===3?4.2*Math.sin(d/56):i===4?6*Math.sin(d/102):i===5?5*Math.sin(d/38):0);};
export const riverWidth=d=>{const sea=coastFactor(d),wave=3.3*Math.sin(d/71+1)+1.1*Math.cos(d/29);return Math.max(19,24+wave+stageValue(d,i=>sea*[130,145,35,63,175,24][i]+[0,18,5,0,9,-4][i]));};
export const banks=d=>{const c=riverCenter(d),w=riverWidth(d)/2;return {left:c-w,right:c+w,center:c}};
export const flightHalf=d=>Math.min(riverWidth(d)/2,22);
export function islandsForChunk(index){
 const d=index*48+24;
 if(regionAt(d)!=='islands'||riverWidth(d)<61)return [];
 return [-1,1].filter(side=>hash(index*11+side)>.18).map(side=>({d:d+(hash(index*21+side)-.5)*12,x:riverCenter(d)+side*(30+hash(index*7+side)*2),r:3.2+hash(index*17+side)*1.8,h:1.6+hash(index*3+side)*1.6}));
}
export const presets={relaxed:{initial:22,min:13,max:32},normal:{initial:28,min:16,max:40},fast:{initial:35,min:21,max:50}};
export function createGame(mode='relaxed',startLevel=1){
 const p=presets[mode]||presets.relaxed;
 const start=clamp(Math.floor(Number(startLevel)||1),1,6);
 const startDistance=(start-1)*LEVEL_DISTANCE;
 const g={...arcadeState(),mode,p,scenerySeed:Math.floor(Math.random()*10000),d:startDistance,startDistance,level:start,x:riverCenter(startDistance),vx:0,speed:p.initial,fuel:100,lives:3,score:0,bonus:0,elapsed:0,shield:0,roll:0,rollCooldown:0,weapon:0,fireTimer:0,objects:[],shots:[],hostile:[],events:[],nextEnemy:startDistance+53,nextFuel:startDistance+95,nextBridge:startDistance+190,nextWave:startDistance+105,nextPower:startDistance+245,nextBoss:startDistance+355,serial:0,over:false,region:regionAt(startDistance)};
 fillAhead(g);return g;
}
export function spawn(g,type,d,offset=0,extra={}){
 const o={id:++g.serial,type,d,x:riverCenter(d)+offset,offset,dead:false,passed:false,...extra};
 if(type==='bridge'){o.gap=7.6;o.width=riverWidth(d);o.x=riverCenter(d)}
 if(type==='enemy'){o.variant=hash(o.id*5)>.27?missionAt(d).enemy:missionAt(d).enemy==='boat'?'drone':'boat';o.phase=hash(o.id)*6.28;}
 if(type==='fighter'){o.hp=o.hp||1;o.phase=o.phase??hash(o.id)*6.28;o.flight=0;o.fireIn=1.4+hash(o.id+3)*1.6;}
 if(type==='boss'){o.boss=bossAt(d);o.hp=o.maxHP=8+o.boss.index*2+Math.min(8,Math.floor(d/3000)*2);o.flight=0;o.fireIn=1.5;o.encounter=false;}
 g.objects.push(o);return o;
}
function wave(g,d){
 const wide=regionAt(d)!=='river',n=wide?5:3,pattern=(Math.floor(hash(d+19)*3)+stageAt(d))%3,spacing=wide?5.0:3.3;
 for(let i=0;i<n;i++){
   const j=i-(n-1)/2;
   let off=j*spacing,dd=d;
   if(pattern===0)dd+=Math.abs(j)*5;
   if(pattern===1)dd+=i*3.4;
   if(pattern===2)off+=Math.sin(i*1.3)*2;
   spawn(g,'fighter',dd,off,{wave:Math.floor(d),pattern,leader:i===Math.floor(n/2),hp:wide&&i===Math.floor(n/2)?2:1,phase:pattern===1?i*.4:hash(d)*6});
 }
}
export function fillAhead(g){
 const ahead=g.d+230;
 while(g.nextEnemy<ahead){
   const d=g.nextEnemy,off=(hash(d)*2-1)*(flightHalf(d)-3.1);
   spawn(g,'enemy',d,off,{});
   g.nextEnemy+=65+hash(d+7)*31;
 }
 while(g.nextFuel<ahead){const d=g.nextFuel;spawn(g,'fuel',d,(hash(d+9)*2-1)*3.2);g.nextFuel+=105+hash(d+2)*34;}
 while(g.nextBridge<ahead){const d=g.nextBridge;if(regionAt(d)==='river'&&coastFactor(d)<.12)spawn(g,'bridge',d);g.nextBridge+=200+hash(d)*55;}
 while(g.nextWave<ahead){const d=g.nextWave;if(Math.abs(d-g.nextBoss)>65)wave(g,d);g.nextWave+=Math.max(105,125-Math.floor(d/1500)*3)+hash(d+11)*40;}
 while(g.nextPower<ahead){const d=g.nextPower;spawn(g,'power',d,(hash(d+91)*2-1)*4,{kind:hash(d+3)>.27?'twin':'shield'});g.nextPower+=190+hash(d+2)*50;}
 while(g.nextBoss<ahead){spawn(g,'boss',g.nextBoss,0);g.nextBoss+=500;}
}
export function damage(g,reason){
 if(g.over||g.shield>0||g.roll>0)return false;
 g.lives=Math.max(0,g.lives-1);g.shield=2.2;g.x=riverCenter(g.d);g.vx=0;g.speed=g.p.initial;g.cruiseSpeed=g.p.initial;g.boostVisual=0;g.boostActive=false;
 g.fuel=Math.max(35,g.fuel);g.events.push({type:'damage',reason});
 if(g.lives===0){g.over=true;g.events.push({type:'over'});}
 return true;
}
function hostileShot(g,o,boss=false){
 // Slow visible pulses; a straight projectile travels towards the player's current lane.
 const d=o.d-2,delta=Math.max(12,d-g.d),style=o.boss?.index||0,speed=boss?20+style:19;
 const vx=clamp((g.x-o.x)/(delta/(speed+g.speed)),-8,8);
 for(const offset of boss?([[-2.8,0,2.8],[-4,-2,2,4],[-1.4,1.4],[-4,0,4],[-3,-1,1,3],[-4,-2,0,2,4]][style]):[0])g.hostile.push({id:++g.serial,x:o.x+offset,d,prev:d,vx:vx+offset*.32,speed,dead:false});
 g.events.push({type:'hostile'});
}
function collectPower(g,o){o.dead=true;g.bonus+=80;if(o.kind==='shield'){g.shield=Math.max(g.shield,8);g.events.push({type:'power',label:'Skydd aktiverat'});}else{g.weapon=18;g.events.push({type:'power',label:'Dubbelskott · 18 sek'});}}
export function stepGame(g,dt,k={}){
 if(g.over||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(.05,dt);
 g.elapsed+=dt;g.shield=Math.max(0,g.shield-dt);g.fireTimer=Math.max(0,g.fireTimer-dt);g.roll=Math.max(0,g.roll-dt);g.rollCooldown=Math.max(0,g.rollCooldown-dt);g.weapon=Math.max(0,g.weapon-dt);
 if(k.roll&&!g.roll&&!g.rollCooldown){g.roll=.85;g.rollCooldown=7;g.events.push({type:'roll'});}
 const direction=amount(k.right)-amount(k.left),accel=amount(k.up)-amount(k.down);
 const bonus=arcadeControls(g,dt,k);g.cruiseSpeed=clamp((g.cruiseSpeed??g.speed)+accel*10*dt,g.p.min,g.p.max);g.speed=g.cruiseSpeed*bonus.speed;
 g.vx+=(direction*12-g.vx)*Math.min(1,dt*9);const prior=g.d;g.x+=g.vx*dt;g.d+=g.speed*dt;
 g.fuel=Math.max(0,g.fuel-(.82+g.speed*.021)*dt);
 const level=levelAt(g.d);
 if(level!==g.level){g.level=level;g.bonus+=200;g.fuel=Math.min(100,g.fuel+15);g.shield=Math.max(g.shield,2);g.events.push({type:'level',label:'Nivå '+level+' · '+weatherName(g.d)});}
 else if(Math.floor(prior/500)!==Math.floor(g.d/500)){g.fuel=Math.min(100,g.fuel+15);g.bonus+=200;g.shield=Math.max(g.shield,2);}
 const region=regionAt(g.d);if(region!==g.region){g.region=region;g.events.push({type:'region',label:({river:'Flod',sea:'Öppet hav',islands:'Övärlden'})[region]});}
 if(k.fire&&g.fireTimer===0){for(const x of g.weapon>0?[g.x-.85,g.x+.85]:[g.x])g.shots.push({id:++g.serial,x,d:g.d+2,prev:g.d+2});g.fireTimer=g.weapon>0?.19:.22;g.events.push({type:'fire'});}
 if(bonus.rocket){g.shots.push({id:++g.serial,x:g.x,d:g.d+2,prev:g.d+2,rocket:true});g.events.push({type:'rocket'});}
 for(const s of g.shots){s.prev=s.d;s.d+=84*dt;}
 fillAhead(g);
 for(const o of g.objects){
  if(o.dead)continue;
  if(o.type==='fighter'){
   const ahead=o.d-g.d;if(ahead<108&&ahead>-12){o.flight+=dt;o.d-=10*dt;const drift=o.pattern===2?3.5:1.55;o.x=riverCenter(o.d)+o.offset+Math.sin(o.flight*(o.pattern===1?2.3:1.3)+o.phase)*drift;
    const half=flightHalf(o.d);o.x=clamp(o.x,riverCenter(o.d)-half+1.6,riverCenter(o.d)+half-1.6);
    o.fireIn-=dt;if(o.fireIn<=0&&ahead>22&&ahead<70){hostileShot(g,o);o.fireIn=Math.max(1.7,2.6-(g.level-1)*.07)+hash(o.id)*2;}
   }
  }
  if(o.type==='boss'){
   const ahead=o.d-g.d;
   if(ahead<115&&ahead>-12){
    if(!o.encounter){o.encounter=true;g.events.push({type:'boss',label:'Varning: '+o.boss.name});}
    o.flight+=dt;
    if(o.flight<25){o.d+=dt*clamp(g.speed+(44-ahead)*.8,-9,g.speed+13);o.x=riverCenter(o.d)+Math.sin(o.flight*(.44+o.boss.index*.075))*Math.min(9,flightHalf(o.d)-5);o.fireIn-=dt;if(o.fireIn<=0&&ahead<80){hostileShot(g,o,true);o.fireIn=2.4-o.boss.index*.16;}}
    else {o.d-=dt*12;if(!o.passed){o.passed=true;g.events.push({type:'bossEscape'});}}
   }
  }
  if(o.type==='enemy'){
   o.x=riverCenter(o.d)+o.offset+Math.sin(g.elapsed*1.6+o.phase)*.85;
   const b=banks(o.d);o.x=clamp(o.x,b.left+1.6,b.right-1.6);
  }
  const hitRange=o.type==='boss'?4.4:1.9,depth=o.type==='boss'?3.2:1.8;
  for(const s of g.shots){
   if(s.dead||s.prev>o.d+depth||s.d<o.d-depth)continue;
   if(['enemy','fighter','boss'].includes(o.type)&&Math.abs(s.x-o.x)<hitRange){
    s.dead=true;o.hp=(o.hp||1)-(s.rocket?2:1);
    if(o.hp<=0){o.dead=true;g.bonus+=o.type==='boss'?1200:o.type==='fighter'?150:100;g.events.push({type:o.type==='boss'?'bossDown':'hit',kind:o.type==='enemy'?o.variant:o.type,boss:o.boss?.index,x:o.x,d:o.d});
     if(o.type==='boss'){g.fuel=Math.min(100,g.fuel+25);g.shield=Math.max(g.shield,3);}
    }else if(o.type==='boss')g.events.push({type:'bossHit',x:o.x,d:o.d});
    break;
   }
   if(o.type==='bridge'&&Math.abs(s.x-o.x)<o.width/2&&Math.abs(s.x-o.x)>o.gap/2){s.dead=true;o.dead=true;g.bonus+=250;g.events.push({type:'hit',kind:'bridge',x:s.x,d:o.d});break;}
  }
  if(o.dead)continue;
  const delta=o.d-g.d;
  if(Math.abs(delta)<(o.type==='bridge'?1.5:2.1)){
   if(o.type==='fuel'&&Math.abs(g.x-o.x)<2.6){o.dead=true;g.fuel=Math.min(100,g.fuel+35);g.bonus+=60;g.events.push({type:'fuel'});}
   if(o.type==='power'&&Math.abs(g.x-o.x)<2.8)collectPower(g,o);
   if(['enemy','fighter','boss'].includes(o.type)&&Math.abs(g.x-o.x)<(o.type==='boss'?4.6:2.3)){if(o.type!=='boss')o.dead=true;damage(g,'Kollision');}
   if(o.type==='bridge'&&Math.abs(g.x-o.x)+1.1>o.gap/2){damage(g,'Bro');o.dead=true;}
  }
  if(delta<-3&&!o.passed&&!o.dead){o.passed=true;if(o.type==='bridge'){g.bonus+=150;g.events.push({type:'bridge'});}}
 }
 for(const s of g.hostile){s.prev=s.d;s.d-=s.speed*dt;s.x+=s.vx*dt;if(s.prev>=g.d-1.3&&s.d<=g.d+1.3&&Math.abs(s.x-g.x)<1.25){s.dead=true;damage(g,'Träffad');}}
 const half=flightHalf(g.d),center=riverCenter(g.d),left=center-half+1.1,right=center+half-1.1;
 if(g.x<left||g.x>right){
  if(half>=21.99){g.x=clamp(g.x,left,right);g.vx=0;}
  else if(!damage(g,'Flodbanken')){g.x=clamp(g.x,left,right);g.vx=0;}
 }
 if(g.fuel<=0)damage(g,'Slut på bränsle');
 g.objects=g.objects.filter(o=>!o.dead&&o.d>g.d-25);
 g.shots=g.shots.filter(s=>!s.dead&&s.d<g.d+110);
 g.hostile=g.hostile.filter(s=>!s.dead&&s.d>g.d-12);
 g.score=Math.floor((g.d-(g.startDistance||0))*3)+g.bonus;
}
