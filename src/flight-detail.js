// Decorative responses to existing game state. No flight physics or combat changes.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function controlPose(g){
 const bank=clamp(g.bank??g.vx*.052,-1,1),pitch=clamp(g.climb||0,-1,1);
 return {bank,pitch,sprite:Math.max(Math.abs(bank),Math.abs(pitch))<.20?'':Math.abs(bank)>=Math.abs(pitch)?(bank<0?'-left':'-right'):(pitch>0?'-up':'-down')};
}
export function vaporTrail(){
 let trails=[[],[]],last=-1,identity;
 return function update(g,weather={}){
  const time=g.elapsed||0;
  if(identity!==g.scenerySeed||time<last||g.crashTime){trails=[[],[]];last=-1;identity=g.scenerySeed;}
  for(const trail of trails)while(trail.length&&time-trail[0].t>1.8)trail.shift();
  if(g.crashTime||time-last<.045)return trails;
  last=time;const {bank,pitch}=controlPose(g),force=clamp(Math.abs(bank)*1.3+Math.abs(pitch)*.62+(.12*(weather.rain||0))-.17,0,1);
  const yaw=g.free?g.yaw:0,roll=-bank+(g.roll>0?(1-g.roll/.85)*Math.PI*2:0),c=Math.cos(yaw),s=Math.sin(yaw),x=g.x,y=g.y??2.8,z=g.free?g.z:g.d+(g.lead||0);
  for(let i=0;i<2;i++){
   const sign=i===0?-1:1,wing=sign*2.35,u=wing*Math.cos(roll)-.13*Math.sin(roll),v=wing*Math.sin(roll)+.13*Math.cos(roll),aft=-.72;
   trails[i].push({x:x+c*u+s*aft,y:y+v,z:z-s*u+c*aft,t:time,a:force});
   if(trails[i].length>43)trails[i].shift();
  }
  return trails;
 }
}
export function paintVapor(ctx,trails,time,project,quality=2){
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(const path of trails)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],age=Math.max(0,time-b.t),fade=clamp(1-age/1.8,0,1),alpha=Math.min(a.a,b.a)*fade*fade;if(alpha<.025)continue;
  const p=project(a.x,a.y,a.z),q=project(b.x,b.y,b.z);if(!p||!q||!p.every(Number.isFinite)||!q.every(Number.isFinite)||Math.hypot(p[0]-q[0],p[1]-q[1])>250)continue;
  const width=clamp((q[2]||10)*(.04+age*.16),.65,15),strokes=quality>0?[[width*2.8,alpha*.095],[width*1.35,alpha*.20],[width*.48,alpha*.50]]:[[width*1.4,alpha*.34]];
  for(const [w,opacity] of strokes){ctx.globalAlpha=opacity;ctx.strokeStyle='#e7f2f7';ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();}
 }
 ctx.restore();
}
