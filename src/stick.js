// Each direction accepts either a digital key or a normalized touch pressure.
export function amount(v){
 return v===true?1:Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
}
export function vector(dx,dy,radius){
 const length=Math.hypot(dx,dy);
 if(!(radius>0)||!Number.isFinite(length)||length===0)return {x:0,y:0,dx:0,dy:0};
 const travel=Math.min(radius,length),dead=.11;
 const strength=Math.max(0,travel/radius-dead)/(1-dead);
 return {x:dx/length*strength,y:-dy/length*strength,dx:dx/length*travel,dy:dy/length*travel};
}

export function attachStick(base){
 const thumb=base.firstElementChild;
 let owner=null;
 const state={x:0,y:0};
 function set({x,y,dx,dy}){
  state.x=x;state.y=y;
  thumb.style.transform='translate3d('+dx+'px,'+dy+'px,0)';
 }
 function move(e){
  if(e.pointerId!==owner)return;
  const r=base.getBoundingClientRect();
  set(vector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.32));
 }
 function reset(){
  const id=owner;owner=null;
  if(id!==null&&base.hasPointerCapture(id))base.releasePointerCapture(id);
  base.classList.remove('active');set(vector(0,0,1));
 }
 base.addEventListener('pointerdown',e=>{
  if(owner!==null||e.button!==0)return;
  e.preventDefault();base.setPointerCapture(e.pointerId);owner=e.pointerId;
  base.classList.add('active');move(e);
 });
 base.addEventListener('pointermove',move);
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  base.addEventListener(type,e=>{if(owner===e.pointerId)reset()});
 }
 return {state,reset};
}
