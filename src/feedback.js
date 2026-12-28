import {effectStyle} from "@@effects.js@@";

export function readPad(pad){
 const held=i=>!!pad?.buttons?.[i]?.pressed||(pad?.buttons?.[i]?.value??0)>.35;
 const x=pad?.axes?.[0]??0,y=pad?.axes?.[1]??0;
 return {
  left:x<-.26||held(14),right:x>.26||held(15),
  up:y<-.26||held(12),down:y>.26||held(13),
  fire:held(7)||held(0),brake:held(1)||held(4),boost:held(5),rocket:held(2),
  combat:held(3),pause:held(9)
 };
}

export function controller(nav,previous){
 try{
  const pads=Array.from(nav.getGamepads?.()??[]).filter(p=>p&&p.connected!==false);
  return pads.find(p=>Object.values(readPad(p)).some(Boolean))??
   pads.find(p=>p.index===previous?.index)??pads[0]??null;
 }catch{return null}
}

function safe(fn){
 try{Promise.resolve(fn()).catch(()=>{})}catch{}
}

export function feedback(nav){
 let protectedUntil=0,actuator=null,mobileUntil=0,boostOn=false,boostNext=0;
 function stop(){
  if(actuator)safe(()=>actuator.reset?.());
  if(mobileUntil||boostOn)safe(()=>nav.vibrate?.(0));
  protectedUntil=mobileUntil=0;actuator=null;boostOn=false;
 }
 // Afterburner rumble (Omid 2026-12-28): a short kick when it lights, then
 // gentle pulses while held, stopping the instant it is released. Short
 // pulses keep it a felt tremor rather than a buzz. iOS Safari has no
 // navigator.vibrate; safe() swallows every failure so it can never crash.
 function boost(active,touch,now){
  if(active&&!boostOn){
   boostOn=true;boostNext=now+420;
   if(touch&&nav.vibrate&&now>=mobileUntil)safe(()=>nav.vibrate(28));
  }else if(active&&now>=boostNext){
   boostNext=now+420;
   if(touch&&nav.vibrate&&now>=mobileUntil&&now>=protectedUntil)safe(()=>nav.vibrate(16));
  }else if(!active&&boostOn){
   boostOn=false;
   if(nav.vibrate)safe(()=>nav.vibrate(0));
  }
 }
 function pulse(event,pad,touch,now){
  const shot=event.type==='fire'||event.type==='rocket',boss=event.type==='bossDown'||event.type==='crash';
  if(!shot&&!boss&&event.type!=='hit')return;
  const big=boss||(!shot&&effectStyle(event.kind).radius>=6);
  const duration=shot?42:boss?370:big?190:110;
  const strongMagnitude=shot?.08:boss?1:big?.78:.46;
  const weakMagnitude=shot?.38:boss?.88:big?.64:.42;
  if(now<protectedUntil&&(shot||now+duration<=protectedUntil))return;
  if(!shot)protectedUntil=now+duration;
  const motor=pad?.vibrationActuator??pad?.hapticActuators?.[0];
  if(motor){
   actuator=motor;
   if(motor.playEffect)safe(()=>motor.playEffect('dual-rumble',{startDelay:0,duration,strongMagnitude,weakMagnitude}));
   else if(motor.pulse)safe(()=>motor.pulse(Math.max(strongMagnitude,weakMagnitude),duration));
  }else if(touch&&big&&nav.vibrate&&now>=mobileUntil){
   mobileUntil=now+(boss?330:150);
   safe(()=>nav.vibrate(boss?[95,38,135]:85));
  }
 }
 return {pulse,stop,boost};
}
