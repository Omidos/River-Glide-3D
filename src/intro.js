// Epic intro / trailer: Amiga-era flat polygons morph into a 3D wireframe,
// then into the modern game look. Own artwork and own synthesized music,
// inspired by the feeling of 1988 flight sims and 80s jet films — nothing
// copied. Skippable; ?trailer=1 plays the long cut, ?intro=amiga|wire|modern
// freezes a phase (for screenshots), ?nointro skips entirely.
export const INTRO_SECONDS = 14;
export const INTRO_SEEN_KEY = 'river-glide-3d-intro-seen-v1';
export function hasSeenIntro(storage) { try { return storage?.getItem(INTRO_SEEN_KEY) === '1'; } catch { return false; } }
export function markIntroSeen(storage) { try { storage?.setItem(INTRO_SEEN_KEY, '1'); } catch {} }
export function introPhase(t) {
  if (t < 2.6) return 'scanner';
  if (t < 6.4) return 'desert';
  if (t < 9.2) return 'wire';
  if (t < INTRO_SECONDS) return 'modern';
  return 'done';
}
export const NARRATOR_LINES = [
  [0.4, 'En ensam pilot…'],
  [2.9, 'Ett plan som tänker snabbare än vinden.'],
  [6.7, 'Tolv uppdrag. En himmel.'],
  [9.6, 'Det här är River Glide.'],
];
export function narratorLine(t) {
  let line = '';
  for (const [at, text] of NARRATOR_LINES) if (t >= at) line = text;
  return line;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);

// Jet outline (own drawing), nose right, in unit space.
const JET = [[1,0],[.55,-.07],[.1,-.1],[-.05,-.42],[-.28,-.44],[-.34,-.14],[-.72,-.16],[-.95,-.34],[-1,-.3],[-.88,-.06],[-.88,.08],[-1,.3],[-.95,.34],[-.72,.16],[-.34,.14],[-.28,.44],[-.05,.42],[.1,.1],[.55,.07]];
const WIRE_EXTRA = [[[.55,-.07],[.3,0],[.55,.07]],[[.1,-.1],[.1,.1]],[[-.34,-.14],[-.34,.14]],[[-.72,-.16],[-.72,.16]],[[-.05,-.42],[-.05,.42]]];

function jetPath(c, x, y, s, bank) {
  c.beginPath();
  JET.forEach(([px, py], i) => {
    const yy = py * Math.cos(bank), xx = px;
    i ? c.lineTo(x + xx * s, y + yy * s) : c.moveTo(x + xx * s, y + yy * s);
  });
  c.closePath();
}


function scannerLight(c, x, y, wdt, t, scale=1) {
  // Pulsing scanner bar sweeping left-right, own design: amber core, red halo.
  const sweep = (Math.sin(t * 2.6) * .5 + .5);
  const sx = x - wdt/2 + sweep * wdt;
  c.save();
  c.fillStyle = 'rgba(20,4,4,.9)';
  c.beginPath(); c.roundRect(x - wdt/2 - 8*scale, y - 9*scale, wdt + 16*scale, 18*scale, 9*scale); c.fill();
  for (let i = 0; i < 9; i++) {
    const lx = x - wdt/2 + (i/8) * wdt;
    const d = Math.abs(lx - sx) / (wdt/2);
    const glow = Math.max(0, 1 - d * 1.6);
    c.fillStyle = `rgba(255,${Math.round(40+90*glow)},30,${.18+.82*glow})`;
    c.shadowColor = 'rgba(255,50,20,.95)'; c.shadowBlur = 26*glow*scale;
    c.beginPath(); c.arc(lx, y, (4.5+3.5*glow)*scale, 0, 7); c.fill();
  }
  c.restore();
}
function narratorText(c, w, h, t) {
  const line = narratorLine(t);
  if (!line) return;
  const starts = NARRATOR_LINES.filter(([at]) => t >= at).pop()[0];
  const a = clamp((t - starts) / .45, 0, 1);
  c.save(); c.globalAlpha = a; c.textAlign = 'center';
  c.font = `600 ${Math.max(17, Math.min(w*.032,30))}px Georgia,serif`;
  c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 12;
  c.fillStyle = '#ffe9c9'; c.fillText(line, w/2, h*.88);
  c.restore();
}
function drawScanner(c, w, h, t) {
  c.fillStyle = '#050203'; c.fillRect(0,0,w,h);
  // faint desert horizon glow rising
  const g = c.createLinearGradient(0,h*.45,0,h);
  g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,`rgba(160,50,20,${.12+.3*clamp(t/2.6,0,1)})`);
  c.fillStyle=g; c.fillRect(0,0,w,h);
  // jet nose silhouette close-up, scanner across it
  const s=Math.min(w,h)*1.05, jx=w*.42, jy=h*.5;
  jetPath(c,jx,jy,s,0);
  const body=c.createLinearGradient(jx,jy-s*.45,jx,jy+s*.45);
  body.addColorStop(0,'#2a2f36'); body.addColorStop(.5,'#0c0e12'); body.addColorStop(1,'#050607');
  c.fillStyle=body; c.fill();
  c.strokeStyle='rgba(255,140,80,.35)'; c.lineWidth=2; c.stroke();
  scannerLight(c, jx+s*.62, jy, s*.34, t, Math.max(1,s/420));
  narratorText(c,w,h,t);
}
function drawDesert(c, w, h, t) {
  const k=clamp((t-2.6)/.5,0,1);
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#241040'); sky.addColorStop(.42,'#8c2f3f'); sky.addColorStop(.6,'#e86a2e'); sky.addColorStop(.62,'#3a1c14'); sky.addColorStop(1,'#170c08');
  c.fillStyle=sky; c.fillRect(0,0,w,h);
  // huge low sun
  const sunX=w*.5, sunY=h*.6, R=h*.21;
  const glow=c.createRadialGradient(sunX,sunY,4,sunX,sunY,h*.7);
  glow.addColorStop(0,'rgba(255,220,150,.95)'); glow.addColorStop(.3,'rgba(255,130,60,.4)'); glow.addColorStop(1,'rgba(255,100,40,0)');
  c.fillStyle=glow; c.fillRect(0,0,w,h);
  c.fillStyle='#ffd98f'; c.beginPath(); c.arc(sunX,sunY,R,0,7); c.fill();
  // mesas
  c.fillStyle='#4a2030';
  [[0,.6,.24,.1],[.72,.6,.3,.13],[.18,.62,.2,.06]].forEach(([x,y,ww,hh])=>{c.fillRect(w*x,h*(y-hh),w*ww,h*hh);});
  // desert floor + road/runway rushing to horizon
  c.fillStyle='#2a140d'; c.fillRect(0,h*.62,w,h*.38);
  c.fillStyle='#14100e'; c.beginPath();
  c.moveTo(w*.485,h*.62); c.lineTo(w*.515,h*.62); c.lineTo(w*.78,h); c.lineTo(w*.22,h); c.closePath(); c.fill();
  c.strokeStyle='rgba(255,210,130,.9)'; c.lineWidth=3;
  for(let i=0;i<9;i++){const p=((i/9+t*.7)%1), y=h*.62+p*p*h*.38, ww=2+p*10;
    c.beginPath(); c.moveTo(w/2-ww,y); c.lineTo(w/2+ww,y); c.stroke();}
  // jet low over road, dramatic cut scale pulses
  const cut = 1 + .12*Math.sin(t*1.7);
  const s=Math.min(w,h)*.42*cut, jx=w*.5+Math.sin(t*.9)*w*.03, jy=h*.47+Math.sin(t*1.5)*7;
  jetPath(c,jx,jy,s,Math.sin(t*.8)*.18);
  const body=c.createLinearGradient(jx,jy-s*.45,jx,jy+s*.45);
  body.addColorStop(0,'#3d4652'); body.addColorStop(.5,'#14181e'); body.addColorStop(1,'#05070a');
  c.fillStyle=body; c.shadowColor='rgba(0,0,0,.6)'; c.shadowBlur=24; c.shadowOffsetY=16; c.fill();
  c.shadowBlur=0; c.shadowOffsetY=0;
  c.strokeStyle='rgba(255,170,90,.95)'; c.lineWidth=2; c.stroke();
  scannerLight(c, jx+s*.68, jy, s*.2, t, Math.max(.7,s/520));
  // letterbox bars for drama
  c.fillStyle='#000'; c.fillRect(0,0,w,h*.07*k); c.fillRect(0,h*(1-.07*k),w,h*.07*k);
  narratorText(c,w,h,t);
}

function drawAmiga(c, w, h, t) {
  // 1988: flat colour bands, chunky polygons, scanlines handled by caller.
  c.fillStyle = '#3a6ea5'; c.fillRect(0, 0, w, h * .58);
  c.fillStyle = '#7fb2d9'; c.fillRect(0, h * .34, w, h * .24);
  c.fillStyle = '#1d5c46'; c.fillRect(0, h * .58, w, h * .42); // sea/land flat
  c.fillStyle = '#2e7d5b';
  for (let i = 0; i < 7; i++) { // flat triangle hills scrolling
    const x = ((i * 190 - t * 60) % (w + 220) + w + 220) % (w + 220) - 110;
    c.beginPath(); c.moveTo(x, h * .58); c.lineTo(x + 70, h * .58 - 46 - (i % 3) * 18); c.lineTo(x + 150, h * .58); c.fill();
  }
  c.fillStyle = '#e8e4d8'; c.fillRect(w * .78, h * .1, 26, 26); // square sun
  const bob = Math.sin(t * 1.6) * 6, bank = Math.sin(t * .9) * .35;
  jetPath(c, w * .5, h * .46 + bob, Math.min(w, h) * .34, bank);
  c.fillStyle = '#9aa3ad'; c.fill();
  c.strokeStyle = '#222'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#31556e'; c.beginPath(); c.ellipse(w * .56, h * .44 + bob, 26, 8, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 15px monospace'; c.textAlign = 'left';
  c.fillText('SPD 420   ALT 1500   HDG 090', 14, 24);
  c.fillText('1988', 14, h - 16);
  if (t > 1.2) { c.textAlign = 'center'; c.font = 'bold 21px monospace'; c.fillText('EN DRÖM BÖRJADE HÄR…', w / 2, h * .82); }
}

function drawWire(c, w, h, t) {
  const k = ease(clamp((t - 6.4) / 2.8, 0, 1));
  c.fillStyle = '#020812'; c.fillRect(0, 0, w, h);
  const horizon = h * .62;
  c.strokeStyle = `rgba(64,224,255,${.25 + .55 * k})`; c.lineWidth = 1;
  // perspective ground grid rushing toward viewer
  for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(w / 2 + i * 26, horizon); c.lineTo(w / 2 + i * w * .16, h); c.stroke(); }
  for (let i = 0; i < 12; i++) {
    const p = ((i / 12 + t * .55) % 1), y = horizon + p * p * (h - horizon);
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
  }
  // wireframe mountains
  c.strokeStyle = 'rgba(120,255,190,.8)';
  for (let m = 0; m < 5; m++) {
    const x = ((m * 320 - t * 130) % (w + 340) + w + 340) % (w + 340) - 170, peak = horizon - 70 - (m % 3) * 42;
    c.beginPath(); c.moveTo(x, horizon); c.lineTo(x + 80, peak); c.lineTo(x + 120, horizon - 34); c.lineTo(x + 180, horizon); c.stroke();
  }
  const s = Math.min(w, h) * (.34 + .3 * k), bob = Math.sin(t * 1.6) * 6, bank = Math.sin(t * 1.1) * .5;
  c.strokeStyle = '#7df3ff'; c.lineWidth = 2; c.shadowColor = '#19c8ff'; c.shadowBlur = 14 * k;
  jetPath(c, w / 2, h * .46 + bob, s, bank); c.stroke();
  for (const seg of WIRE_EXTRA) {
    c.beginPath();
    seg.forEach(([px, py], i) => i ? c.lineTo(w / 2 + px * s, h * .46 + bob + py * Math.cos(bank) * s) : c.moveTo(w / 2 + px * s, h * .46 + bob + py * Math.cos(bank) * s));
    c.stroke();
  }
  c.shadowBlur = 0;
  c.fillStyle = 'rgba(160,240,255,.95)'; c.font = '600 15px ui-monospace,monospace'; c.textAlign = 'center';
  narratorText(c,w,h,t);
}

function drawModern(c, w, h, t) {
  const k = ease(clamp((t - 9.2) / 1.6, 0, 1));
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1b3a6b'); sky.addColorStop(.45, '#c65d3b'); sky.addColorStop(.62, '#f2a65a'); sky.addColorStop(.63, '#274b5e'); sky.addColorStop(1, '#10222e');
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  // sun + glow
  const sunX = w * .72, sunY = h * .55;
  const glow = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * .55);
  glow.addColorStop(0, 'rgba(255,214,140,.95)'); glow.addColorStop(.25, 'rgba(255,150,80,.45)'); glow.addColorStop(1, 'rgba(255,120,60,0)');
  c.fillStyle = glow; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(sunX, sunY, h * .055, 0, 7); c.fill();
  // layered mountains (alpine silhouettes) with snow caps
  const layers = [[.5, '#3d4a6e', 90, 60], [.56, '#2c3a58', 130, 95], [.63, '#1d2c44', 170, 130]];
  layers.forEach(([base, col, amp, speed], li) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 14) {
      const n = Math.sin((x + t * speed) * .008 + li * 7) * .6 + Math.sin((x + t * speed) * .021 + li * 3) * .4;
      c.lineTo(x, h * base - Math.abs(n) * amp * k);
    }
    c.lineTo(w, h); c.fill();
  });
  // water glitter
  c.fillStyle = 'rgba(255,190,110,.5)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 97 + t * 140) % w, y = h * .66 + (i * 53) % (h * .3);
    c.fillRect(x, y, 10 + (i % 4) * 7, 2);
  }
  // hero jet, shaded, afterburner
  const s = Math.min(w, h) * (.4 + .14 * k), bob = Math.sin(t * 1.4) * 8, bank = Math.sin(t * .8) * .3;
  const jx = w * .46, jy = h * .42 + bob;
  const flame = c.createRadialGradient(jx - s * 1.02, jy, 2, jx - s * 1.02, jy, s * .55);
  flame.addColorStop(0, 'rgba(255,240,190,.95)'); flame.addColorStop(.4, 'rgba(255,140,60,.75)'); flame.addColorStop(1, 'rgba(255,80,40,0)');
  c.fillStyle = flame; c.beginPath(); c.ellipse(jx - s * 1.18, jy, s * .34, s * .09, 0, 0, 7); c.fill();
  jetPath(c, jx, jy, s, bank);
  const body = c.createLinearGradient(jx, jy - s * .45, jx, jy + s * .45);
  body.addColorStop(0, '#d7e2ea'); body.addColorStop(.5, '#7e93a6'); body.addColorStop(1, '#33465a');
  c.fillStyle = body; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; c.shadowOffsetY = 14; c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = 'rgba(255,190,120,.9)'; c.lineWidth = 2; c.stroke(); // rim light
  const can = c.createLinearGradient(jx, jy - s * .16, jx, jy + s * .05);
  can.addColorStop(0, '#bfe9ff'); can.addColorStop(1, '#1d5f73');
  c.fillStyle = can; c.beginPath(); c.ellipse(jx + s * .34, jy - s * .045, s * .15, s * .04, -.08, 0, 7); c.fill();
  scannerLight(c, jx+s*.72, jy, s*.18, t, Math.max(.7,s/560));
  // speed streaks
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = w - ((i * 173 + t * 900) % (w + 200)), y = (i * 89) % h;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 46, y); c.stroke();
  }
  // title
  const tk = ease(clamp((t - 10.6) / 1.2, 0, 1));
  if (tk > 0) {
    c.save(); c.globalAlpha = tk; c.textAlign = 'center';
    const size = Math.min(w * .105, 92) * (0.92 + .08 * tk);
    c.font = `950 ${size}px Inter,system-ui,sans-serif`;
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 18;
    c.fillStyle = '#f6faf1'; c.fillText('RIVER GLIDE', w / 2, h * .8);
    c.fillStyle = '#d8f6a0'; c.font = `900 ${size * .42}px Inter,system-ui,sans-serif`;
    c.fillText('3 D', w / 2, h * .8 + size * .52);
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,240,220,.95)';
    c.font = `600 ${Math.max(13, size * .2)}px Inter,system-ui,sans-serif`;
    c.fillText('EN ENSAM PILOT. EN HIMMEL.', w / 2, h * .8 + size * .92);
    c.restore();
  }
}

export function drawIntroFrame(c, w, h, t) {
  const phase = introPhase(t);
  if (phase === 'scanner') {
    drawScanner(c, w, h, t);
    const fade = clamp((t - 2.25) / .35, 0, 1);
    if (fade) { c.fillStyle = `rgba(232,106,46,${fade * .8})`; c.fillRect(0, 0, w, h); }
  } else if (phase === 'desert') {
    drawDesert(c, w, h, t);
    const fade = clamp((t - 6.05) / .35, 0, 1);
    if (fade) { c.fillStyle = `rgba(2,8,18,${fade})`; c.fillRect(0, 0, w, h); }
  } else if (phase === 'amiga') {
    // render chunky: draw on the fly with pixel snap via low-res buffer
    drawAmiga(c, w, h, t);
    c.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2); // scanlines
    const fade = clamp((t - 3.0) / .4, 0, 1);
    if (fade) { c.fillStyle = `rgba(2,8,18,${fade})`; c.fillRect(0, 0, w, h); }
  } else if (phase === 'wire') {
    drawWire(c, w, h, t);
    const fade = clamp((t - 8.85) / .35, 0, 1);
    if (fade) { c.fillStyle = `rgba(242,166,90,${fade * .85})`; c.fillRect(0, 0, w, h); } // flash into modern
  } else if (phase === 'modern') {
    drawModern(c, w, h, t);
    const fade = clamp((t - (INTRO_SECONDS - .7)) / .7, 0, 1);
    if (fade) { c.fillStyle = `rgba(4,16,24,${fade})`; c.fillRect(0, 0, w, h); }
  }
  return phase;
}

// Own Top Gun-inspired synth score: driving power chords + soaring lead.
function introMusic() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC(), master = ctx.createGain(); master.gain.value = .5;
  const comp = ctx.createDynamicsCompressor(); master.connect(comp).connect(ctx.destination);
  const note = (midi, at, len, type, vol) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = 440 * 2 ** ((midi - 69) / 12);
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .02);
    g.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(g).connect(master); o.start(at); o.stop(at + len + .05);
  };
  const t0 = ctx.currentTime + .05;
  // pulsing synth arpeggio theme (own melody) under scanner + desert
  const arp=[45,57,60,64,57,60,64,69,57,60,64,60,55,57,60,64];
  for(let bar=0;bar<4;bar++) arp.forEach((n,i)=>note(n,t0+bar*2.24+i*.14,.13,'square',.045));
  for(let i=0;i<32;i++) note(i%8<6?33:31,t0+i*.28,.22,'triangle',.11); // driving bass pulse
  // power-chord riff kicks in with the wireframe
  const riff = [45, 45, 52, 45, 48, 45, 52, 55, 45, 45, 52, 45, 50, 48, 43, 43];
  riff.forEach((n, i) => {
    const at = t0 + 6.4 + i * .21;
    note(n, at, .2, 'sawtooth', .09); note(n + 7, at, .2, 'sawtooth', .06); note(n - 12, at, .24, 'triangle', .1);
  });
  // soaring lead over the modern reveal
  [69, 72, 76, 81, 79, 76, 72, 76, 81, 84].forEach((n, i) => note(n, t0 + 9.3 + i * .42, .5, 'sawtooth', .055));
  [45, 48, 43, 45].forEach((n, i) => { const at = t0 + 9.3 + i * 1.05; note(n, at, 1.0, 'triangle', .09); note(n + 7, at, 1.0, 'sawtooth', .04); });
  return ctx;
}

export function playIntro(root, onDone) {
  const params = new URLSearchParams(location.search);
  if (params.has('nointro') || params.has('autolanding')) { onDone(); return; }
  const freeze = params.get('intro');
  const el = document.createElement('div');
  el.id = 'intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'River Glide 3D intro');
  el.style.cssText = 'position:absolute;inset:0;z-index:20;background:#020812;overflow:hidden';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block';
  const skip = document.createElement('button');
  skip.textContent = 'Hoppa över ⏭';
  skip.style.cssText = 'position:absolute;right:18px;bottom:18px;padding:12px 18px;border-radius:999px;border:1px solid #ffffff66;background:#0b242ecc;color:#fff;font:700 15px system-ui;cursor:pointer';
  const sound = document.createElement('button');
  sound.textContent = '🔊 Musik';
  sound.style.cssText = 'position:absolute;left:18px;bottom:18px;padding:12px 18px;border-radius:999px;border:1px solid #ffffff66;background:#0b242ecc;color:#fff;font:700 15px system-ui;cursor:pointer';
  el.append(canvas, sound, skip); root.append(el);
  const c = canvas.getContext('2d');
  let music = null, done = false, raf = 0;
  const startMusic = () => { if (!music) { try { music = introMusic(); music?.resume(); } catch {} } else music.resume(); };
  startMusic(); // may start suspended until a gesture; sound button resumes
  const finish = () => {
    if (done) return; done = true; cancelAnimationFrame(raf);
    try { music?.close(); } catch {}
    markIntroSeen(localStorage);
    el.remove(); onDone();
  };
  skip.addEventListener('click', finish);
  sound.addEventListener('click', e => { e.stopPropagation(); startMusic(); sound.textContent = '🎸 Musik på'; });
  el.addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') finish(); });
  skip.focus({ preventScroll: true });
  const frozenAt = freeze === 'scanner' ? 1.6 : freeze === 'desert' ? 4.6 : freeze === 'amiga' ? 4.6 : freeze === 'wire' ? 7.8 : freeze === 'modern' ? 12.4 : null;
  const t0 = performance.now();
  const frame = now => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = root.clientWidth, h = root.clientHeight;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = frozenAt ?? (now - t0) / 1000;
    if (introPhase(t) === 'done' && frozenAt === null) { finish(); return; }
    drawIntroFrame(c, w, h, t);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
