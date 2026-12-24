import {solid} from "@@passes.js@@";
export function difficulty(g){
 return Math.min(1,Math.max(0,(g.elapsed-50)/300+(g.level-1)*.065));
}
export function visible(g,o,height){
 const n=Math.ceil(Math.hypot(o.x-g.x,o.d-g.z)/3);
 for(let i=1;i<n;i++){
  const t=i/n,x=g.x+(o.x-g.x)*t,z=g.z+(o.d-g.z)*t,y=g.y+((o.y||1)-g.y)*t;
  if(height(x,z)>y||g.gates?.some(p=>solid(p,x,y,z)))return false;
 }
 return true;
}
export function acquire(g,target,dt){
 const id=target?.id??null;
 if(id!==g.tracking){g.tracking=id;g.focus=0;g.lock=null}
 if(id===null)return;
 g.focus=Math.min(1,g.focus+dt/(.28+.12*difficulty(g)));
 if(g.focus>=1&&g.lock!==id){g.lock=id;g.events.push({type:'locked'})}
}
export function pilot(g,o,dt,height){
 const skill=difficulty(g),a=o.phase;
 const range=Math.hypot(g.x-o.x,g.z-o.d);
 const closing=(g.x-o.x)*Math.sin(a)+(g.z-o.d)*Math.cos(a);
 const evade=g.lock===o.id&&range<66&&skill>.18;
 const weave=Math.sin(o.flight*(.75+skill)+o.id)*(.8+skill*4);
 const lateral=evade?Math.sign(Math.cos(o.id)||1)*(3+skill*4):weave;
 const v=o.type==='boss'?g.speed*.65:closing>0?g.speed*.64:-2-skill*3;
 o.bank=lateral*.055;
 o.x+=dt*(Math.sin(a)*v+Math.cos(a)*lateral);
 o.d+=dt*(Math.cos(a)*v-Math.sin(a)*lateral);
 o.y=Math.max(height(o.x,o.d)+6,o.y+(g.y+Math.sin(o.flight)*skill*4-o.y)*dt*.48);
}
