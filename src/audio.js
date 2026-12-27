// Recorded CC0 effects with procedural fallback.
import {acoustics,shotGain} from "@@mix.js@@";
let gunBus,filter,echo,wet,room=acoustics({},true),lastGun=-10,count=0,duckUntil=0;
export function environment(w,water,tunnel=false){
 room=acoustics(w,water);
 if(tunnel)Object.assign(room,{delay:.09,echo:.36,cutoff:5100,tunnel:true});
 if(!ctx)return;
 const t=ctx.currentTime;
 filter.frequency.setTargetAtTime(room.cutoff,t,.12);
 wet.gain.setTargetAtTime(room.echo,t,.16);
 echo.delayTime.setTargetAtTime(room.delay,t,.22);
}
function priority(seconds){
 if(!ctx||!enabled)return;
 const t=ctx.currentTime,g=gunBus.gain;
 duckUntil=Math.max(t+seconds,duckUntil);
 g.cancelScheduledValues(t);g.setTargetAtTime(.14,t,.006);
 g.setTargetAtTime(1,duckUntil,.19);
}
let volume=.65;export function setVolume(n){volume=n*.008;if(master&&enabled)master.gain.setTargetAtTime(volume,ctx.currentTime,.02)}
let ctx,master,noise,enabled=false,lastBeat=-1;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function init(){
 if(ctx)return ctx;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 ctx=new AC();master=ctx.createGain();master.gain.value=volume;const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-12;compressor.knee.value=9;compressor.ratio.value=5;compressor.attack.value=.004;compressor.release.value=.15;master.connect(compressor).connect(ctx.destination);
 gunBus=ctx.createGain();filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=room.cutoff;
 echo=ctx.createDelay();wet=ctx.createGain();wet.gain.value=room.echo;echo.delayTime.value=room.delay;
 filter.connect(gunBus).connect(master);filter.connect(echo).connect(wet).connect(gunBus);
 noise=ctx.createBuffer(1,ctx.sampleRate*1.1,ctx.sampleRate);const data=noise.getChannelData(0);let prev=0;
 for(let i=0;i<data.length;i++){prev=(prev+Math.random()*.32-.16)*.79;data[i]=clamp(prev*3+(Math.random()*2-1)*.65,-1,1);}
 for(const [name,file] of files)file.then(bytes=>bytes&&ctx.decodeAudioData(bytes)).then(buf=>{if(buf)bank.set(name,buf)}).catch(()=>{});
 return ctx;
}
export function audioEnabled(on){enabled=on;if(on){try{init()?.resume();if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.015);}catch{}}else if(master)master.gain.setTargetAtTime(.0001,ctx.currentTime,.02);}
function pulse(freq,end,len,type,vol,delay=0){
 if(!enabled)return;const c=init();if(!c)return;const t=c.currentTime+delay,osc=c.createOscillator(),gain=c.createGain();osc.type=type;
 osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(Math.max(28,end),t+len);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.connect(gain).connect(master);osc.start(t);osc.stop(t+len+.01);
}
function burst(len,cut,volume,delay=0){
 if(!enabled)return;const c=init();if(!c)return;const t=c.currentTime+delay,src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
 src.buffer=noise;filter.type='lowpass';filter.frequency.setValueAtTime(cut,t);filter.frequency.exponentialRampToValueAtTime(Math.max(100,cut*.22),t+len);filter.Q.value=.55;
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
 src.connect(filter).connect(gain).connect(master);src.start(t,Math.random()*.08);src.stop(t+len+.02);
}
const bank=new Map();
const files=['cannon','cannon2','fighter','drone','boat','impact','boss','jet-loop','cabin-loop'].map(name=>[name,fetch(globalThis.rgAssets['./sounds/'+name+'.wav']).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]);
let alternating=0;
function play(name,volume,delay=0){
 if(!enabled)return true;
 const buf=bank.get(name);if(!buf||!ctx)return false;
 const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buf;
 const shot=name.startsWith('cannon');
 src.playbackRate.value=(.95+Math.random()*.10)*room.pitch*(shot?1-.008*Math.min(count,9):1);gain.gain.value=volume;
 src.connect(gain).connect(shot?filter:master);src.start(ctx.currentTime+delay);return true;
}
export function gun(twin=false){
 if(!enabled||!ctx)return;
 const t=ctx.currentTime,gap=t-lastGun;
 if(gap<.055)return;
 count=gap<.43?count+1:0;lastGun=t;
 const name=alternating++%2?'cannon':'cannon2',v=shotGain(gap,count)*(twin?.8:1);
 if(!play(name,v)&&t>duckUntil){burst(.09,2400,v*.42);pulse(162,66,.12,'sine',v*.34);}
 if(twin)play(name==='cannon'?'cannon2':'cannon',v*.53,.045);
}
export function splash(){burst(.15,2400,.095);pulse(240,70,.09,'sine',.04)}
export function boom(kind){
 priority(kind==='boss'?1.25:.63);
 if(room.tunnel)play('impact',.42,.115);
 if(kind==='boss'||kind==='bridge')play('boat',.36,.16+Math.random()*.15);
 if(kind==='boat')burst(.65,3300,.16,.19);
 if(!play(kind==='bridge'?'fighter':kind,kind==='boss'?1.13:.92)){
  burst(.64,1750,.54);pulse(107,38,.51,'sine',.42);
 }
}
export function signal(freq=440,len=.12,vol=.09){pulse(freq,freq*.89,len,'sine',vol);}
export function impact(){priority(.42);if(play("impact",.85))return;burst(.22,850,.28);pulse(105,35,.28,'sine',.32)}
export function resetMusic(){lastBeat=-1;}
// Own Top Gun-inspired celebration: driving power-chord riff + soaring lead,
// all synthesized here (no copied melody). Played on mission complete.
export function celebrate(){
 if(!enabled)return;init();if(!ctx)return;
 const riff=[45,45,52,45,48,45,52,55,45,45,52,45,50,48,45,43];
 riff.forEach((n,i)=>{
  const f=440*2**((n-69)/12),t=i*.16;
  pulse(f,f*.999,.15,'sawtooth',.05,t);
  pulse(f*1.5,f*1.499,.15,'square',.028,t);
  if(i%4===0)pulse(f/2,f/2,.3,'triangle',.06,t);
 });
 [69,72,76,81,76,81,84].forEach((n,i)=>{
  const f=440*2**((n-69)/12);
  pulse(f,f*.998,.42,'sawtooth',.045,.32+i*.24);
 });
 for(let i=0;i<5;i++)burst(.22,3200,.05,.5+i*.42); // firework pops
}
export function ambient(elapsed,mission){
 if(!enabled)return;const beat=Math.floor(elapsed*2.35);if(beat===lastBeat)return;lastBeat=beat;
 const note=mission.notes[beat%mission.notes.length],freq=440*2**((note-69)/12);
 pulse(freq,freq*.999,.33,'sine',.021);
 if(beat%4===0)pulse(freq/2,freq/2,.67,'triangle',.028);
}

// Recorded flight bed, continuously mixed from the existing flight state. No synthetic source is added.
const flightBeds=new Map();
export function flightAudio(g,active){
 if(!ctx)return;const t=ctx.currentTime,run=active&&enabled&&!g.crashTime&&!g.over;
 for(const name of ['jet-loop','cabin-loop']){
  let bed=flightBeds.get(name);
  if(!bed&&run&&bank.has(name)){const src=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=bank.get(name);src.loop=true;eq.type='lowpass';eq.frequency.value=1800;gain.gain.value=0;src.connect(eq).connect(gain).connect(master);src.start();bed={src,eq,gain};flightBeds.set(name,bed)}
  if(!bed)continue;const speed=clamp((g.speed||0)/40,0,1.3),turn=clamp(Math.abs(g.bank??g.vx*.052),0,1),climb=Math.abs(g.climb||0);
  const jet=name==='jet-loop';bed.gain.gain.setTargetAtTime(run?(jet?.43+.30*speed+.25*(g.boostVisual||0):.24+.18*turn+.13*climb):0,t,.11);
  bed.src.playbackRate.setTargetAtTime(jet?.82+.36*speed+.09*climb:.92+.14*speed,t,.22);
  bed.eq.frequency.setTargetAtTime(jet?1350+2600*speed:950+2800*speed+1900*turn,t,.18);
 }
}
// 5-second Top Gun-inspired sting for a manual loop flown behind an enemy.
// Own power-chord riff + soaring lead + driving bass/drums, no copied melody.
export function topGunSting(){
 if(!enabled)return;init();if(!ctx)return;
 const riff=[45,45,52,45,48,45,52,55,45,45,52,45,50,48,45,43,45,45,52,45,48,45,52,55];
 riff.forEach((n,i)=>{
  const f=440*2**((n-69)/12),t=i*.19;
  pulse(f,f*.999,.18,'sawtooth',.055,t);
  pulse(f*1.5,f*1.499,.18,'square',.03,t);
  pulse(f/2,f/2,.2,'triangle',.07,t);
  if(i%2===0)pulse(150,38,.22,'sine',.16,t);       // kick
  if(i%4===2)burst(.13,1900,.07,t);                  // snare-ish
  burst(.04,7600,.018,t+.095);                       // hat
 });
 [69,72,76,81,79,76,81,84,81,76].forEach((n,i)=>{
  const f=440*2**((n-69)/12);
  pulse(f,f*1.004,.46,'sawtooth',.05,.2+i*.44);
  pulse(f*2,f*2.004,.3,'sine',.014,.2+i*.44);
 });
 pulse(55,55,4.6,'sine',.05,0); // deep root under it all
}
