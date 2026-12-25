// Epic intro, directed shot by shot:
//  1. Top-down Atari-era river (own pixel art, River Raid feeling)
//  2. Morph into old 3D flat-polygon flight (Interceptor era, chase view)
//  3. Morph into Matrix-like 3D wireframe: the jet flies over the scene,
//     past the screen, turns with the old game's jerk, and comes back
//     straight at the camera, fast
//  4. On the approach the graphics get better and better:
//     wireframe -> flat -> shaded -> modern light and bloom
//  5. Flyby flash into the title: RIVER GLIDE 3D
// Own artwork and own synthesized epic score (deep bass, drums, synth,
// lead) that builds with the graphics. Skippable; ?intro=raid|amiga|wire|
// approach|title freezes a phase, ?nointro skips.
export const INTRO_SECONDS = 16.5;
export const INTRO_SEEN_KEY = 'river-glide-3d-intro-seen-v1';
export function hasSeenIntro(storage) { try { return storage?.getItem(INTRO_SEEN_KEY) === '1'; } catch { return false; } }
export function markIntroSeen(storage) { try { storage?.setItem(INTRO_SEEN_KEY, '1'); } catch {} }
export function introPhase(t) {
  if (t < 3.6) return 'raid';
  if (t < 6.2) return 'amiga';
  if (t < 9.8) return 'wire';
  if (t < 13.8) return 'approach';
  if (t < INTRO_SECONDS) return 'title';
  return 'done';
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const smooth = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));

// ---------- tiny 3D jet (own model) ----------
// x right, y up, z toward viewer; nose +z.
// Jet as an extruded top-view outline: reads as a jet from every angle.
const OUTLINE=[[0,1.55],[.17,.72],[.27,.08],[1.42,-.58],[1.42,-.82],[.34,-.66],[.3,-1.12],[.64,-1.34],[.17,-1.24],[-.17,-1.24],[-.64,-1.34],[-.3,-1.12],[-.34,-.66],[-1.42,-.82],[-1.42,-.58],[-.27,.08],[-.17,.72]];
const V={cock:[0,.1,.52],finB:[0,.08,-.95],fin:[0,.3,-1.28],finT:[0,.08,-1.3]};
OUTLINE.forEach(([x,z],i)=>{V['t'+i]=[x,.07,z];V['b'+i]=[x,-.07,z];});
const FACES=[];
for(let i=1;i<OUTLINE.length-1;i++){FACES.push(['t0','t'+i,'t'+(i+1),.92]);FACES.push(['b0','b'+(i+1),'b'+i,.34]);}
for(let i=0;i<OUTLINE.length;i++){const j=(i+1)%OUTLINE.length;FACES.push(['t'+i,'b'+i,'b'+j,.58]);FACES.push(['t'+i,'b'+j,'t'+j,.66]);}
FACES.push(['finB','fin','finT',.7]);
const EDGES=[...new Set(FACES.flatMap(f=>[[f[0],f[1]],[f[1],f[2]],[f[2],f[0]]].map(e=>e.sort().join('|'))))].map(x=>x.split('|'));

function project(p, cx, cy, scale, yaw, pitch, roll) {
  let [x,y,z] = p;
  let c=Math.cos(yaw), s=Math.sin(yaw); [x,z]=[x*c+z*s,-x*s+z*c];
  c=Math.cos(pitch); s=Math.sin(pitch); [y,z]=[y*c-z*s,y*s+z*c];
  c=Math.cos(roll); s=Math.sin(roll); [x,y]=[x*c-y*s,x*s+y*c];
  const persp = 3.4/(3.4-z*.5);
  return [cx+x*scale*persp, cy-y*scale*persp, z];
}
// mode: 0 wire, 1 flat, 2 shaded, 3 modern (gradient+rim+bloom handled by caller glow)
function drawJet3D(c, cx, cy, scale, yaw, pitch, roll, mode, t) {
  const P={}; for(const k in V) P[k]=project(V[k],cx,cy,scale,yaw,pitch,roll);
  if (mode===0) {
    c.save(); c.strokeStyle='rgba(110,255,170,.95)'; c.lineWidth=Math.max(1,scale*.008);
    c.shadowColor='rgba(40,255,140,.9)'; c.shadowBlur=scale*.05;
    for(const [a,b] of EDGES){c.beginPath();c.moveTo(P[a][0],P[a][1]);c.lineTo(P[b][0],P[b][1]);c.stroke();}
    c.restore(); return P;
  }
  const sorted=[...FACES].sort((a,b)=>(P[a[0]][2]+P[a[1]][2]+P[a[2]][2])-(P[b[0]][2]+P[b[1]][2]+P[b[2]][2]));
  for(const [a,b,d,sh] of sorted){
    c.beginPath(); c.moveTo(P[a][0],P[a][1]); c.lineTo(P[b][0],P[b][1]); c.lineTo(P[d][0],P[d][1]); c.closePath();
    if(mode===1){ const g=Math.round(90+110*sh); c.fillStyle=`rgb(${g*.82|0},${g*.9|0},${g})`; }
    else if(mode===2){ const g=Math.round(60+160*sh); c.fillStyle=`rgb(${g*.78|0},${g*.88|0},${g})`; }
    else { const g=70+175*sh; const gr=c.createLinearGradient(cx,cy-scale*.4,cx,cy+scale*.4);
      gr.addColorStop(0,`rgb(${Math.min(255,g*1.25)|0},${Math.min(255,g*1.18)|0},${Math.min(255,g*1.1)|0})`);
      gr.addColorStop(1,`rgb(${g*.42|0},${g*.55|0},${g*.72|0})`); c.fillStyle=gr; }
    c.fill();
    if(mode>=2){c.strokeStyle=mode===3?'rgba(255,190,120,.55)':'rgba(20,30,40,.5)';c.lineWidth=1;c.stroke();}
  }
  // canopy
  c.save();
  const cg=c.createRadialGradient(P.cock[0],P.cock[1],1,P.cock[0],P.cock[1],scale*.22);
  cg.addColorStop(0,mode===3?'rgba(190,240,255,.98)':'rgba(140,200,230,.9)'); cg.addColorStop(1,'rgba(20,70,100,.85)');
  c.fillStyle=cg; c.beginPath(); c.ellipse(P.cock[0],P.cock[1],scale*.05,scale*.03,roll,0,7); c.fill(); c.restore();
  return P;
}

// ---------- phase 1: top-down Atari river ----------
let pixBuf=null;
function drawRaid(c,w,h,t){
  if(!pixBuf && typeof document!=='undefined'){pixBuf=document.createElement('canvas');pixBuf.width=192;pixBuf.height=144;}
  const g=pixBuf?pixBuf.getContext('2d'):c, W=pixBuf?192:w, H=pixBuf?144:h;
  g.fillStyle='#1a7a2e'; g.fillRect(0,0,W,H);                    // banks
  g.fillStyle='#145c22';
  for(let i=0;i<130;i++){const x=(i*47)%W,y=((i*31+t*46)%(H+8))-4;g.fillRect(x,y,3,3);} // trees scrolling
  // winding river
  g.fillStyle='#2050c8';
  for(let y=0;y<H;y+=2){const cx=W/2+Math.sin((y+t*46)*.045)*26, rw=30+Math.sin((y+t*46)*.02)*9;g.fillRect(cx-rw/2,y,rw,2);}
  g.fillStyle='#7ab8ff';
  for(let y=0;y<H;y+=6){const cx=W/2+Math.sin((y+t*46)*.045)*26;g.fillRect(cx-1,y,2,3);}
  // bridge + fuel depot + enemy boat (own pixel shapes)
  const by=((t*46)%(H+60))-30, bcx=W/2+Math.sin((by+t*46)*.045)*26;
  g.fillStyle='#c8b088'; g.fillRect(bcx-34,by,68,5); g.fillStyle='#8a6a3a'; g.fillRect(bcx-34,by+5,68,2);
  const fy=((t*46+70)%(H+40))-20, fcx=W/2+Math.sin((fy+t*46)*.045)*26+22;
  g.fillStyle='#e8e8e8'; g.fillRect(fcx,fy,7,10); g.fillStyle='#d82828'; g.fillRect(fcx,fy,7,3);
  // player jet from above, nose up, weaving; bullets
  const jx=W/2+Math.sin(t*1.7)*17, jy=H-34+Math.sin(t*2.3)*2;
  g.fillStyle='#f8f8f8';
  for(let i=0;i<3;i++){const yy=jy-14-((t*130+i*26)%58);g.fillRect(jx-1,yy,2,5);}
  g.fillStyle='#d8d8e0';
  g.beginPath();g.moveTo(jx,jy-13);g.lineTo(jx+3,jy-2);g.lineTo(jx+13,jy+7);g.lineTo(jx+13,jy+10);g.lineTo(jx+4,jy+7);
  g.lineTo(jx+4,jy+12);g.lineTo(jx+8,jy+15);g.lineTo(jx-8,jy+15);g.lineTo(jx-4,jy+12);g.lineTo(jx-4,jy+7);
  g.lineTo(jx-13,jy+10);g.lineTo(jx-13,jy+7);g.lineTo(jx-3,jy-2);g.closePath();g.fill();
  g.fillStyle='#d82828'; g.fillRect(jx-1,jy-7,3,6);
  // HUD
  g.fillStyle='#000'; g.fillRect(0,H-13,W,13);
  g.fillStyle='#f8e858'; g.font='bold 8px monospace'; g.textAlign='left';
  g.fillText('SCORE '+(1200+Math.floor(t*350)),4,H-4);
  g.fillStyle='#f8f8f8'; g.fillText('FUEL',W-58,H-4);
  g.fillStyle='#28c848'; g.fillRect(W-34,H-10,30-(t*3%10),6);
  if(pixBuf){c.save();c.imageSmoothingEnabled=false;c.drawImage(pixBuf,0,0,w,h);c.restore();}
  // CRT scanlines + vignette
  c.fillStyle='rgba(0,0,0,.22)'; for(let y=0;y<h;y+=4)c.fillRect(0,y,w,2);
  if(t>1.4){c.save();c.textAlign='center';c.font=`bold ${Math.max(16,w*.028)}px monospace`;
    c.shadowColor='#000';c.shadowBlur=8;c.fillStyle='#fff';
    c.fillText('EN DRÖM BÖRJADE UPPIFRÅN…',w/2,h*.14);c.restore();}
}

// ---------- phase 2: old 3D flat polygons, chase view ----------
function drawAmiga(c,w,h,t){
  const tq=Math.floor(t*12)/12; // old frame rate
  c.fillStyle='#3a6ea5';c.fillRect(0,0,w,h*.56);
  c.fillStyle='#7fb2d9';c.fillRect(0,h*.36,w,h*.2);
  c.fillStyle='#e8e4d8';c.fillRect(w*.76,h*.09,34,34); // square sun
  const horizon=h*.56;
  // flat triangle mountains
  for(let i=0;i<8;i++){const x=((i*260-tq*90)%(w+300)+w+300)%(w+300)-150,ph=60+(i%3)*36;
    c.fillStyle=i%2?'#2e7d5b':'#256b4c';c.beginPath();c.moveTo(x,horizon);c.lineTo(x+95,horizon-ph);c.lineTo(x+200,horizon);c.fill();}
  // perspective river valley floor
  c.fillStyle='#17452f';c.fillRect(0,horizon,w,h-horizon);c.fillStyle='#1d5c46';c.beginPath();c.moveTo(0,h);c.lineTo(w*.34,horizon);c.lineTo(w*.66,horizon);c.lineTo(w,h);c.fill();
  c.fillStyle='#2050a8';c.beginPath();
  const sway=Math.sin(tq*1.3)*w*.03;
  c.moveTo(w*.44+sway,h);c.lineTo(w*.485,horizon);c.lineTo(w*.515,horizon);c.lineTo(w*.58+sway,h);c.fill();
  c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=2;
  for(let i=0;i<7;i++){const p=((i/7+tq*.8)%1),y=horizon+p*p*(h-horizon);
    c.beginPath();c.moveTo(w/2-p*w*.05+sway*p,y);c.lineTo(w/2+p*w*.05+sway*p,y);c.stroke();}
  // jet from behind-above, flat shaded, banking in steps
  const bank=Math.round(Math.sin(tq*1.1)*4)/4*.28;
  drawJet3D(c,w/2+Math.sin(tq*1.3)*w*.04,h*.5,Math.min(w,h)*.19,Math.PI,0.14,bank,1,t);
  c.fillStyle='#fff';c.font='bold 15px monospace';c.textAlign='left';
  c.fillText('SPD 420   ALT 1500   HDG 090',14,24);
  c.fillText('1988',14,h-16);
  c.fillStyle='rgba(0,0,0,.16)';for(let y=0;y<h;y+=4)c.fillRect(0,y,w,2);
  if(t>4.6){c.save();c.textAlign='center';c.font=`bold ${Math.max(16,w*.028)}px monospace`;
    c.shadowColor='#000';c.shadowBlur=8;c.fillStyle='#fff';
    c.fillText('…SEDAN BLEV DEN 3D',w/2,h*.14);c.restore();}
}

// ---------- phase 3: Matrix wireframe, fly over, jerk turn, return ----------
function drawWire(c,w,h,t){
  const lt=t-6.2; // 0..3.6
  c.fillStyle='#010604';c.fillRect(0,0,w,h);
  // digital rain, faint
  c.save();c.font='13px monospace';c.textAlign='left';
  for(let col=0;col<Math.floor(w/26);col++){
    const speed=40+(col%5)*23, off=(col*67)%h;
    for(let i=0;i<7;i++){const y=(off+t*speed+i*17)%(h+40)-20;
      c.fillStyle=`rgba(60,255,140,${.16-i*.02})`;
      c.fillText(String.fromCharCode(0x30a0+((col*7+i*13+Math.floor(t*8))%40)),col*26+4,y);}
  }
  c.restore();
  // wireframe terrain grid below, mountains
  const horizon=h*.64;
  c.strokeStyle='rgba(50,255,150,.4)';c.lineWidth=1;
  for(let i=-12;i<=12;i++){c.beginPath();c.moveTo(w/2+i*22,horizon);c.lineTo(w/2+i*w*.15,h);c.stroke();}
  for(let i=0;i<13;i++){const p=((i/13+t*.5)%1),y=horizon+p*p*(h-horizon);
    c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
  c.strokeStyle='rgba(90,255,180,.75)';
  for(let m=0;m<6;m++){const x=((m*300-t*120)%(w+320)+w+320)%(w+320)-160,peak=horizon-70-(m%3)*48;
    c.beginPath();c.moveTo(x,horizon);c.lineTo(x+75,peak);c.lineTo(x+115,horizon-32);c.lineTo(x+175,horizon);c.stroke();}
  // jet choreography: away over the scene -> past screen -> jerk turn -> back at camera
  let jx,jy,scale,yaw,pitch,roll;
  if(lt<1.5){ // flies away from camera, over the scene, shrinking toward horizon
    const k=ease(lt/1.5);
    jx=lerp(w*.5,w*.62,k); jy=lerp(h*.58,horizon-14,k);
    scale=lerp(Math.min(w,h)*.42,Math.min(w,h)*.05,k);
    yaw=Math.PI; pitch=.18; roll=Math.sin(lt*2)*.22;
  } else if(lt<2.3){ // the turn, with the old game's jerk: quantized heading snaps
    const k=(lt-1.5)/.8, steps=5, q=Math.floor(k*steps)/steps;
    jx=lerp(w*.62,w*.5,ease(k))+Math.sin(q*Math.PI)*w*.07;
    jy=horizon-14-Math.sin(k*Math.PI)*h*.1;
    scale=Math.min(w,h)*(.05+.1*k);
    yaw=Math.PI-q*Math.PI; pitch=.12; roll=-.95*Math.sin(q*Math.PI); // hard bank, snapping
  } else { // straight back at the camera, fast, growing
    const k=(lt-2.3)/1.3, e=k*k;
    jx=w/2+Math.sin(lt*3)*4; jy=lerp(horizon-24,h*.47,e);
    scale=lerp(Math.min(w,h)*.12,Math.min(w,h)*.4,e);
    yaw=.3; pitch=.34; roll=Math.sin(lt*2.2)*.14;
    // speed lines rushing outward
    c.strokeStyle='rgba(120,255,190,.4)';c.lineWidth=2;
    for(let i=0;i<22;i++){const a=i/22*Math.PI*2+t*.2,r0=scale*(.75+((i*37+t*260)%40)/40*.8);
      c.beginPath();c.moveTo(jx+Math.cos(a)*r0,jy+Math.sin(a)*r0*.6);
      c.lineTo(jx+Math.cos(a)*(r0+44),jy+Math.sin(a)*(r0+44)*.6);c.stroke();}
  }
  drawJet3D(c,jx,jy,scale,yaw,pitch,roll,0,t);
  if(lt>.4&&lt<2.2){c.save();c.textAlign='center';c.font=`600 ${Math.max(15,w*.026)}px ui-monospace,monospace`;
    c.fillStyle='rgba(170,255,210,.95)';c.shadowColor='rgba(40,255,140,.8)';c.shadowBlur=10;
    c.fillText('TRÅDMODELLEN VAKNAR…',w/2,h*.13);c.restore();}
}

// ---------- phase 4: approach, graphics better and better ----------
function drawApproach(c,w,h,t){
  const lt=t-9.8, k=clamp(lt/4,0,1); // 0..1 quality ramp
  // sky emerges from matrix black to sunset
  const sky=c.createLinearGradient(0,0,0,h);
  const mix=(a,b)=>a.map((v,i)=>Math.round(lerp(v,b[i],k)));
  const top=mix([1,6,4],[27,58,107]), mid=mix([2,16,10],[198,93,59]), low=mix([3,20,12],[242,166,90]);
  sky.addColorStop(0,`rgb(${top})`);sky.addColorStop(.5,`rgb(${mid})`);sky.addColorStop(.66,`rgb(${low})`);
  sky.addColorStop(.67,`rgb(${mix([2,14,8],[39,75,94])})`);sky.addColorStop(1,`rgb(${mix([1,8,5],[16,34,46])})`);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  // sun glow grows
  const sunX=w*.7,sunY=h*.6;
  const glow=c.createRadialGradient(sunX,sunY,4,sunX,sunY,h*.6);
  glow.addColorStop(0,`rgba(255,220,150,${.95*k})`);glow.addColorStop(.3,`rgba(255,140,70,${.4*k})`);glow.addColorStop(1,'rgba(255,120,60,0)');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  if(k>.25){c.fillStyle=`rgba(255,233,184,${k})`;c.beginPath();c.arc(sunX,sunY,h*.05,0,7);c.fill();}
  // mountains: wire -> flat -> shaded layers
  const layers=[[.52,[61,74,110],90,50],[.6,[44,58,88],130,85],[.68,[29,44,68],170,120]];
  layers.forEach(([base,col,amp,speed],li)=>{
    c.beginPath();c.moveTo(0,h);
    for(let x=0;x<=w;x+=12){const n=Math.sin((x+t*speed)*.008+li*7)*.6+Math.sin((x+t*speed)*.021+li*3)*.4;
      c.lineTo(x,h*base-Math.abs(n)*amp);}
    c.lineTo(w,h);
    if(k<.3){c.strokeStyle=`rgba(90,255,180,${.7-k})`;c.lineWidth=1.5;c.stroke();}
    else{c.fillStyle=`rgba(${col},${clamp((k-.25)*1.6,0,1)})`;c.fill();}
  });
  // water glitter appears with quality
  if(k>.45){c.fillStyle=`rgba(255,190,110,${.55*k})`;
    for(let i=0;i<90;i++){const x=(i*97+t*160)%w,y=h*.7+(i*53)%(h*.27);c.fillRect(x,y,10+(i%4)*7,2);}}
  // jet head-on, growing fast; render mode improves with k
  const e=k*k*(3-2*k)*.4+k*k*.6;
  const scale=lerp(Math.min(w,h)*.36,Math.min(w,h)*.8,e);
  const jx=w/2+Math.sin(t*1.8)*w*.012, jy=h*.47+Math.sin(t*2.1)*5;
  const yaw=.32+Math.sin(t*.9)*.14, roll=Math.sin(t*1.3)*.16;
  if(k>.65){ // afterburner glow + bloom halo
    const halo=c.createRadialGradient(jx,jy,scale*.1,jx,jy,scale*1.25);
    halo.addColorStop(0,`rgba(255,200,130,${.34*(k-.65)/.35})`);halo.addColorStop(1,'rgba(255,140,60,0)');
    c.fillStyle=halo;c.fillRect(0,0,w,h);
  }
  const mode=k<.22?0:k<.5?1:k<.78?2:3;
  drawJet3D(c,jx,jy,scale,yaw,.36,roll,mode,t);
  if(mode===0){/* wire stays green */} else if(k<.5){ // fading wire overlay during morph
    c.save();c.globalAlpha=1-k*2;drawJet3D(c,jx,jy,scale,yaw,.36,roll,0,t);c.restore();
  }
  // speed streaks, stronger as it nears
  c.strokeStyle=`rgba(255,255,255,${.14+.4*k})`;c.lineWidth=2;
  for(let i=0;i<30;i++){const a=i/30*Math.PI*2,r0=scale*(.8+((i*41+t*(300+700*k))%60)/60*1.1);
    c.beginPath();c.moveTo(jx+Math.cos(a)*r0,jy+Math.sin(a)*r0*.55);
    c.lineTo(jx+Math.cos(a)*(r0+30+90*k),jy+Math.sin(a)*(r0+30+90*k)*.55);c.stroke();}
  if(lt>.3&&lt<2.6){c.save();c.textAlign='center';c.font=`600 ${Math.max(15,w*.026)}px ui-monospace,monospace`;
    c.fillStyle='rgba(255,240,220,.95)';c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=10;
    c.fillText('GRAFIKEN VÄXER…',w/2,h*.12);c.restore();}
  // flyby flash at the end
  const flash=smooth(t,13.45,13.8);
  if(flash>0){c.fillStyle=`rgba(255,246,230,${flash})`;c.fillRect(0,0,w,h);}
}

// ---------- phase 5: title ----------
function drawTitle(c,w,h,t){
  const lt=t-13.8, k=ease(clamp(lt/1.1,0,1));
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#1b3a6b');sky.addColorStop(.45,'#c65d3b');sky.addColorStop(.64,'#f2a65a');
  sky.addColorStop(.65,'#274b5e');sky.addColorStop(1,'#10222e');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const sunX=w*.72,sunY=h*.56;
  const glow=c.createRadialGradient(sunX,sunY,4,sunX,sunY,h*.55);
  glow.addColorStop(0,'rgba(255,214,140,.95)');glow.addColorStop(.25,'rgba(255,150,80,.45)');glow.addColorStop(1,'rgba(255,120,60,0)');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  c.fillStyle='#ffe9b8';c.beginPath();c.arc(sunX,sunY,h*.055,0,7);c.fill();
  const layers=[[.5,'#3d4a6e',90,55],[.57,'#2c3a58',130,90],[.64,'#1d2c44',170,125]];
  layers.forEach(([base,col,amp,speed],li)=>{
    c.fillStyle=col;c.beginPath();c.moveTo(0,h);
    for(let x=0;x<=w;x+=14){const n=Math.sin((x+t*speed)*.008+li*7)*.6+Math.sin((x+t*speed)*.021+li*3)*.4;
      c.lineTo(x,h*base-Math.abs(n)*amp);}
    c.lineTo(w,h);c.fill();
  });
  c.fillStyle='rgba(255,190,110,.5)';
  for(let i=0;i<90;i++){const x=(i*97+t*140)%w,y=h*.68+(i*53)%(h*.28);c.fillRect(x,y,10+(i%4)*7,2);}
  // jet banks away into the sunset, afterburner lit
  const jx=lerp(w*.5,w*.6,k), jy=lerp(h*.4,h*.35,k), scale=lerp(Math.min(w,h)*.42,Math.min(w,h)*.3,k);
  const flame=c.createRadialGradient(jx-scale*.2,jy+scale*.12,2,jx-scale*.2,jy+scale*.12,scale*.6);
  flame.addColorStop(0,'rgba(255,240,190,.95)');flame.addColorStop(.4,'rgba(255,140,60,.7)');flame.addColorStop(1,'rgba(255,80,40,0)');
  c.fillStyle=flame;c.beginPath();c.ellipse(jx-scale*.32,jy+scale*.14,scale*.36,scale*.1,.25,0,7);c.fill();
  drawJet3D(c,jx,jy,scale,.55,.1,-.18,3,t);
  // title slams in
  c.save();c.globalAlpha=k;c.textAlign='center';
  const size=Math.min(w*.105,94)*(1.25-.25*k);
  c.font=`950 ${size}px Inter,system-ui,sans-serif`;
  c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=20;c.fillStyle='#f6faf1';
  c.fillText('RIVER GLIDE',w/2,h*.79);
  c.fillStyle='#d8f6a0';c.font=`900 ${size*.44}px Inter,system-ui,sans-serif`;
  c.fillText('3 D',w/2,h*.79+size*.54);
  c.shadowBlur=0;c.fillStyle='rgba(255,240,220,.95)';
  c.font=`600 ${Math.max(13,size*.2)}px Inter,system-ui,sans-serif`;
  c.fillText('DRÖMMEN FRÅN AMIGA 500 — NU I 3D',w/2,h*.79+size*.95);
  c.restore();
  const fade=smooth(t,INTRO_SECONDS-.65,INTRO_SECONDS);
  if(fade>0){c.fillStyle=`rgba(4,16,24,${fade})`;c.fillRect(0,0,w,h);}
}

export function drawIntroFrame(c,w,h,t){
  const phase=introPhase(t);
  if(phase==='raid'){drawRaid(c,w,h,t);
    const f=smooth(t,3.25,3.6); if(f>0){c.save();c.globalAlpha=f;drawAmiga(c,w,h,t);c.restore();}}
  else if(phase==='amiga'){drawAmiga(c,w,h,t);
    const f=smooth(t,5.85,6.2); if(f>0){c.fillStyle=`rgba(1,6,4,${f})`;c.fillRect(0,0,w,h);}}
  else if(phase==='wire')drawWire(c,w,h,t);
  else if(phase==='approach')drawApproach(c,w,h,t);
  else if(phase==='title')drawTitle(c,w,h,t);
  return phase;
}

// ---------- epic score: deep bass, drums, synth, lead, builds with graphics ----------
function introMusic(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  const ctx=new AC(), master=ctx.createGain(); master.gain.value=.62;
  const comp=ctx.createDynamicsCompressor();
  comp.threshold.value=-14; comp.ratio.value=5;
  master.connect(comp).connect(ctx.destination);
  const freq=m=>440*2**((m-69)/12);
  const note=(midi,at,len,type,vol,slideTo)=>{
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(freq(midi),at);
    if(slideTo)o.frequency.exponentialRampToValueAtTime(freq(slideTo),at+len);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.015);
    g.gain.exponentialRampToValueAtTime(.0001,at+len);
    o.connect(g).connect(master);o.start(at);o.stop(at+len+.05);
  };
  const noiseBuf=ctx.createBuffer(1,ctx.sampleRate*1,ctx.sampleRate);
  const nd=noiseBuf.getChannelData(0); for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const noise=(at,len,vol,filterFreq,type='highpass')=>{
    const s=ctx.createBufferSource();s.buffer=noiseBuf;
    const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=filterFreq;
    const g=ctx.createGain();g.gain.setValueAtTime(vol,at);
    g.gain.exponentialRampToValueAtTime(.0001,at+len);
    s.connect(f).connect(g).connect(master);s.start(at);s.stop(at+len+.05);
  };
  const kick=(at,vol=.5)=>{ // deep sine drop = chest bass
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type='sine';o.frequency.setValueAtTime(150,at);
    o.frequency.exponentialRampToValueAtTime(38,at+.22);
    g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+.3);
    o.connect(g).connect(master);o.start(at);o.stop(at+.35);
  };
  const sub=(midi,at,len,vol=.16)=>note(midi,at,len,'sine',vol);
  const t0=ctx.currentTime+.06, beat=.46; // ~130 BPM
  // Phase 1 (raid): chiptune square arp + simple pulse, lo-fi
  const chip=[57,64,69,64,60,64,69,72,57,64,69,64,55,60,64,67];
  for(let bar=0;bar<2;bar++)chip.forEach((n,i)=>note(n,t0+bar*1.84+i*.115,.1,'square',.035));
  for(let i=0;i<8;i++)note(33,t0+i*.46,.2,'triangle',.07);
  // Phase 2 (amiga 3D, 3.6s): bass + kick enters, synth pad
  for(let i=0;i<6;i++){kick(t0+3.6+i*beat,.34);sub(i%2?31:33,t0+3.6+i*beat,.4,.13);}
  [45,52,57].forEach(n=>note(n,t0+3.6,2.5,'sawtooth',.018));
  chip.forEach((n,i)=>note(n+12,t0+3.6+i*.16,.14,'square',.028));
  // Phase 3 (wire, 6.2s): full drums, driving bass, Knight-Rider-ish arp (own)
  for(let i=0;i<8;i++){
    const at=t0+6.2+i*beat;
    kick(at,.5); if(i%2===1)noise(at,.14,.16,1800,'bandpass'); // snare
    noise(at+beat/2,.05,.05,7000); noise(at+beat*.75,.04,.035,8000); // hats
    sub([33,33,36,33,31,31,34,36][i],at,.42,.18);
  }
  const arp=[45,57,60,64,57,60,64,69,57,60,64,60,55,57,60,64];
  for(let bar=0;bar<2;bar++)arp.forEach((n,i)=>note(n+12,t0+6.2+bar*1.84+i*.115,.1,'square',.032));
  // jerk-turn accent at ~8.6s: tom fill + riser into approach
  [0,1,2,3].forEach(i=>note(50-i*4,t0+8.55+i*.12,.16,'sine',.22,38-i*3));
  noise(t0+8.9,.95,.05,900,'bandpass');
  note(45,t0+8.9,.95,'sawtooth',.03,69);
  // Phase 4 (approach, 9.8s): power chords + lead soars, drums double-time feel
  const riff=[45,45,52,45,48,45,52,55,45,45,52,45,50,48,43,43];
  riff.forEach((n,i)=>{const at=t0+9.8+i*.23;
    note(n,at,.21,'sawtooth',.075);note(n+7,at,.21,'sawtooth',.05);sub(n-12,at,.23,.15);});
  for(let i=0;i<9;i++){const at=t0+9.8+i*beat;kick(at,.52);
    if(i%2===1)noise(at,.15,.17,1800,'bandpass');noise(at+beat/2,.05,.055,7000);}
  [69,72,76,81,79,76,72,76].forEach((n,i)=>note(n,t0+9.9+i*.46,.5,'sawtooth',.05));
  [45,48,43,45].forEach((n,i)=>{const at=t0+9.8+i*.92;
    [0,3,7].forEach(iv=>note(n+12+iv,at,.9,'sawtooth',.016));});
  // flyby whoosh + title impact (13.8s)
  noise(t0+13.35,.5,.22,600,'bandpass');
  kick(t0+13.82,.65); noise(t0+13.82,.7,.14,400,'lowpass');
  [45,52,57,64,69].forEach(n=>note(n,t0+13.82,2.2,'sawtooth',.045));
  sub(21,t0+13.82,2.4,.2);
  [81,84,88].forEach((n,i)=>note(n,t0+14.1+i*.42,.55,'sawtooth',.05));
  for(let i=0;i<4;i++)kick(t0+14.28+i*beat,.4);
  return ctx;
}

export function playIntro(root,onDone){
  const params=new URLSearchParams(location.search);
  if(params.has('nointro')||params.has('autolanding')){onDone();return;}
  const freeze=params.get('intro');
  const el=document.createElement('div');
  el.id='intro';el.setAttribute('role','dialog');el.setAttribute('aria-label','River Glide 3D intro');
  el.style.cssText='position:absolute;inset:0;z-index:20;background:#010604;overflow:hidden';
  const canvas=document.createElement('canvas');
  canvas.style.cssText='width:100%;height:100%;display:block';
  const skip=document.createElement('button');
  skip.textContent='Hoppa över ⏭';
  skip.style.cssText='position:absolute;right:18px;top:16px;padding:10px 16px;border-radius:999px;border:1px solid #ffffff66;background:#0b242ecc;color:#fff;font:700 14px system-ui;cursor:pointer';
  const sound=document.createElement('button');
  sound.textContent='🔊 Musik';
  sound.style.cssText='position:absolute;left:18px;top:16px;padding:10px 16px;border-radius:999px;border:1px solid #ffffff66;background:#0b242ecc;color:#fff;font:700 14px system-ui;cursor:pointer';
  el.append(canvas,sound,skip);root.append(el);
  const c=canvas.getContext('2d');
  let music=null,done=false,raf=0;
  const startMusic=()=>{if(!music){try{music=introMusic();music?.resume();}catch{}}else music.resume();};
  startMusic();
  const finish=()=>{if(done)return;done=true;cancelAnimationFrame(raf);
    try{music?.close();}catch{} markIntroSeen(localStorage);el.remove();onDone();};
  skip.addEventListener('click',finish);
  sound.addEventListener('click',e=>{e.stopPropagation();startMusic();sound.textContent='🎸 Musik på';});
  el.addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='Space'||e.code==='Enter')finish();});
  skip.focus({preventScroll:true});
  const frozenAt=freeze==='raid'?1.8:freeze==='amiga'?5.0:freeze==='wire'?8.9:freeze==='approach'?12.2:freeze==='title'?14.8:null;
  const t0=performance.now();
  const frame=now=>{
    const dpr=Math.min(devicePixelRatio||1,2),w=root.clientWidth,h=root.clientHeight;
    if(canvas.width!==w*dpr){canvas.width=w*dpr;canvas.height=h*dpr;}
    c.setTransform(dpr,0,0,dpr,0,0);
    const t=frozenAt??(now-t0)/1000;
    if(introPhase(t)==='done'&&frozenAt===null){finish();return;}
    drawIntroFrame(c,w,h,t);
    c.save();c.fillStyle='rgba(255,255,255,.16)';c.fillRect(0,0,w,3);
    const pCol=t<6.2?'#ffd478':t<9.8?'#6effa8':'#d8f6a0';
    c.fillStyle=pCol;c.fillRect(0,0,w*Math.min(1,t/INTRO_SECONDS),3);c.restore();
    raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
}
