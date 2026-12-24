import {banks} from "@@engine.js@@";
export function pieces(e,random=Math.random){
 const big=e.type==='bossDown'||e.type==='crash',boat=e.kind==='boat';
 const wings=!boat&&e.kind!=='bridge'&&e.kind!=='drone'&&random()<.76;
 return Array.from({length:(big?13:5)+Math.floor(random()*6)},(_,i)=>{
  const angle=random()*6.283,speed=2+random()*9;
  return {shape:wings&&i<2?0:i%4===2?2:1,tumble:random()*11-5.5,drag:.08+random()*.38,bounces:0,airborne:(e.y??2.8)>3,x:e.x,d:e.d,y:e.y??(boat?1:2.8),vx:Math.cos(angle)*speed+(e.vx||0),vd:Math.sin(angle)*speed+(e.vd||0),
    vy:1+random()*6,spin:random()*14-7,angle,length:(wings&&i<2?2.2:.36+random()*.68)*(big?1.6:1),
    color:i%3===0?'#394756':boat?'#9ca8a3':e.kind==='drone'?'#38c8e8':'#e68448',age:0};
 });
}
export function bankHeight(x,d){const b=banks(d);return x>b.left&&x<b.right?-1:1}
export function advance(list,dt,height=bankHeight){
 let splashed=false;
 for(let i=list.length-1;i>=0;i--){
  const p=list[i];p.age+=dt;
  if(p.flash){if(p.age>.54)list.splice(i,1);continue}
  if(p.ring){if(p.age>1.55)list.splice(i,1);continue}
  const drag=Math.exp(-dt*p.drag);
  p.vx*=drag;p.vd*=drag;p.spin*=drag;p.vy*=drag;
  p.x+=dt*p.vx;p.d+=dt*p.vd;p.vy-=18*dt;p.y+=p.vy*dt;p.angle+=dt*p.spin;
  const h=height(p.x,p.d);
  if(p.y<=Math.max(0,h)||p.age>6){
   if(h<0&&p.y<=0){p.ring=true;p.age=0;p.y=.08;splashed=true}
   else if(p.airborne&&h>=0&&p.age<4&&p.bounces<2&&p.vy< -3){
    p.bounces++;p.y=h+.04;p.vy*=-.29;p.vd*=.52;p.vx*=.52;p.spin*=-.5;
   }else list.splice(i,1);
  }
 }
 return splashed;
}
export function paint(ctx,list,project,ringsOnly=false){
 ctx.save();
 for(const p of list){
  if(p.flash||(ringsOnly&&!p.ring))continue;const center=project(p.x,p.y,p.d);
  if(!center)continue;
  const [x,y,scale]=center;
  if(p.ring){
   ctx.strokeStyle='#d2fffc';ctx.lineWidth=Math.max(1,.08*scale);
   for(let i=0;i<3;i++){
    const t=p.age-i*.19;if(t<0)break;
    ctx.globalAlpha=(1-p.age/1.55)*.87;ctx.beginPath();
    for(let n=0;n<=32;n++){
     const a=n*Math.PI/16,r=.14+2.55*Math.sqrt(t);
     const pt=project(p.x+Math.sin(a)*r,.1,p.d+Math.cos(a)*r);
     if(pt)ctx.lineTo(pt[0],pt[1]);
    }
    ctx.stroke();
   }
   if(p.age<.42)for(let i=-2;i<=2;i++){
    ctx.fillStyle='#deffff';ctx.fillRect(x+scale*i*p.age,y-scale*p.age*(.42-p.age)*(25-3*Math.abs(i)),2,3);
   }
  }else{
   ctx.save();ctx.globalAlpha=1;ctx.translate(x,y);ctx.rotate(p.angle);ctx.scale(scale*p.length,scale*.27);
   ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(-.5,-1);ctx.lineTo(.5,-.35);ctx.lineTo(.35,.65);ctx.lineTo(-.5,1);ctx.fill();
   ctx.fillStyle='#263346';ctx.fillRect(-.48,.46,.78,.42);ctx.restore();
  }
 }
 ctx.restore();
}
