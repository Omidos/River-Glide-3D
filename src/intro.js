// Cinematic intro sequence, directed shot by shot (no cheesy clichés):
//  1. raid     (0.0 - 3.6s): Authentic top-down 1982 pixel river flyover.
//  2. amiga    (3.6 - 6.2s): 1988 flat-shaded 3D chase flight over valley.
//  3. wire     (6.2 - 9.8s): Clean aerospace CAD wireframe flyover, sharp
//                            high-G snap-turn, and nose-on return charge.
//  4. approach (9.8 - 13.8s): Real-time scan-wipe morph from wireframe ->
//                            flat -> shaded -> lit metallic sunset jet
//                            with dual afterburners, lens flare & flash.
//  5. title    (13.8 - 16.5s): Clean RIVER GLIDE 3D title reveal.
// Preserves all exported symbols and phase timings tested by tests/check.mjs.

export const INTRO_SECONDS = 16.5;
export const INTRO_SEEN_KEY = 'river-glide-3d-intro-seen-v1';

export function hasSeenIntro(storage) {
  try { return storage?.getItem(INTRO_SEEN_KEY) === '1'; } catch { return false; }
}
export function markIntroSeen(storage) {
  try { storage?.setItem(INTRO_SEEN_KEY, '1'); } catch {}
}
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

// ---------- Sculpted 3D F/A-18 fighter mesh (nose +Z, X right, Y up) ----------
function buildJetGeometry() {
  const verts = [];
  const faces = []; // [i0, i1, i2, group] groups: 'body'|'wing'|'tail'|'canopy'|'nozzle'|'intake'
  const addV = (x, y, z) => (verts.push([x, y, z]), verts.length - 1);
  const addQ = (a, b, c, d, g = 'body') => { faces.push([a, b, c, g]); faces.push([a, c, d, g]); };
  const addT = (a, b, c, g = 'body') => { faces.push([a, b, c, g]); };

  // Fuselage loft stations: [z, halfWidth, topY, botY]
  const stations = [
    [1.85, 0.015, 0.02, -0.02], // nose tip
    [1.35, 0.14, 0.11, -0.07],  // radome
    [0.85, 0.24, 0.18, -0.11],  // forward cockpit
    [0.30, 0.30, 0.20, -0.13],  // LERX root / intakes
    [-0.35, 0.34, 0.19, -0.13], // mid fuselage
    [-1.00, 0.32, 0.16, -0.12], // aft fuselage
    [-1.42, 0.27, 0.12, -0.10], // engine bay end
  ];
  const rings = stations.map(([z, w, ty, by]) => [
    addV(0, ty, z),           // 0 top center
    addV(w * 0.78, ty * 0.55, z), // 1 top-right shoulder
    addV(w, 0.0, z),          // 2 right chine
    addV(w * 0.75, by, z),    // 3 bot-right
    addV(-w * 0.75, by, z),   // 4 bot-left
    addV(-w, 0.0, z),         // 5 left chine
    addV(-w * 0.78, ty * 0.55, z), // 6 top-left shoulder
  ]);
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    for (let k = 0; k < 7; k++) {
      const n = (k + 1) % 7;
      addQ(r0[k], r0[n], r1[n], r1[k], 'body');
    }
  }
  // Aft bulkhead cap
  const last = rings[rings.length - 1];
  const aftC = addV(0, 0.01, -1.42);
  for (let k = 0; k < 7; k++) addT(last[k], aftC, last[(k + 1) % 7], 'nozzle');

  // Bubble canopy loft
  const c0 = addV(0, 0.19, 0.92);
  const c1L = addV(-0.11, 0.18, 0.48), c1T = addV(0, 0.35, 0.48), c1R = addV(0.11, 0.18, 0.48);
  const c2L = addV(-0.12, 0.19, -0.05), c2T = addV(0, 0.34, -0.02), c2R = addV(0.12, 0.19, -0.05);
  const c3 = addV(0, 0.20, -0.36);
  addT(c0, c1R, c1T, 'canopy'); addT(c0, c1T, c1L, 'canopy');
  addQ(c1R, c2R, c2T, c1T, 'canopy'); addQ(c1T, c2T, c2L, c1L, 'canopy');
  addT(c2R, c3, c2T, 'canopy'); addT(c2T, c3, c2L, 'canopy');

  // Symmetric wings, LERX, horizontal stabs, twin canted vertical tails, intakes, nozzles
  for (const s of [1, -1]) {
    // LERX strake
    const l0 = addV(s * 0.22, 0.04, 0.80);
    const l1 = addV(s * 0.48, 0.04, 0.22);
    const l2 = addV(s * 0.30, 0.04, 0.10);
    addT(l0, l1, l2, 'wing'); addT(l0, l2, l1, 'wing');

    // Main swept wing (slight airfoil thickness)
    const rF = addV(s * 0.31, 0.06, 0.22), rB = addV(s * 0.31, 0.05, -0.58);
    const tF = addV(s * 1.48, 0.02, -0.44), tB = addV(s * 1.48, 0.015, -0.78);
    const rFB = addV(s * 0.31, -0.02, 0.22), rBB = addV(s * 0.31, -0.01, -0.58);
    const tFB = addV(s * 1.48, -0.015, -0.44), tBB = addV(s * 1.48, -0.01, -0.78);
    if (s === 1) {
      addQ(rF, tF, tB, rB, 'wing'); addQ(rBB, tBB, tFB, rFB, 'wing');
      addQ(rF, rFB, tFB, tF, 'wing'); addQ(tB, tBB, rBB, rB, 'wing');
    } else {
      addQ(rB, tB, tF, rF, 'wing'); addQ(rFB, tFB, tBB, rBB, 'wing');
      addQ(tF, tFB, rFB, rF, 'wing'); addQ(rB, rBB, tBB, tB, 'wing');
    }

    // Horizontal stabilator
    const hRF = addV(s * 0.28, 0.02, -0.82), hRB = addV(s * 0.28, 0.01, -1.32);
    const hTF = addV(s * 0.86, -0.02, -1.16), hTB = addV(s * 0.86, -0.02, -1.44);
    addQ(hRF, hTF, hTB, hRB, 'wing');

    // Canted twin vertical stabilizer (signature F/A-18 silhouette)
    const vRF = addV(s * 0.22, 0.14, -0.68), vRB = addV(s * 0.22, 0.12, -1.32);
    const vTF = addV(s * 0.44, 0.62, -1.12), vTB = addV(s * 0.44, 0.60, -1.46);
    addQ(vRF, vRB, vTB, vTF, 'tail');
    addQ(vTF, vTB, vRB, vRF, 'tail');

    // Rectangular side air intake fairing
    const i0 = addV(s * 0.26, 0.05, 0.42), i1 = addV(s * 0.40, 0.04, 0.36);
    const i2 = addV(s * 0.40, -0.10, 0.36), i3 = addV(s * 0.26, -0.11, 0.42);
    const i4 = addV(s * 0.38, 0.04, -0.45), i5 = addV(s * 0.38, -0.09, -0.45);
    addQ(i0, i1, i2, i3, 'intake');
    addQ(i1, i4, i5, i2, 'intake');

    // Twin engine nozzle ring
    const nx = s * 0.145;
    const nPts = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      nPts.push(addV(nx + Math.cos(a) * 0.088, 0.0 + Math.sin(a) * 0.088, -1.56));
    }
    const nBase = nPts.map((_, k) => {
      const a = (k / 6) * Math.PI * 2;
      return addV(nx + Math.cos(a) * 0.105, 0.0 + Math.sin(a) * 0.105, -1.38);
    });
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      addQ(nBase[k], nBase[n], nPts[n], nPts[k], 'nozzle');
    }
  }

  // Deduplicate edges for crisp CAD wireframe pass
  const edgeSet = new Set();
  const edges = [];
  for (const [a, b, c] of faces) {
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = u < v ? u + '|' + v : v + '|' + u;
      if (!edgeSet.has(key)) { edgeSet.add(key); edges.push([u, v]); }
    }
  }
  return { verts, faces, edges };
}

const JET = buildJetGeometry();

function xform(p, yaw, pitch, roll) {
  let [x, y, z] = p;
  let c = Math.cos(roll), s = Math.sin(roll);
  [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(pitch); s = Math.sin(pitch);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(yaw); s = Math.sin(yaw);
  [x, z] = [x * c + z * s, -x * s + z * c];
  return [x, y, z];
}

function projJet(cx, cy, scale, yaw, pitch, roll) {
  const world = JET.verts.map(v => xform(v, yaw, pitch, roll));
  const screen = world.map(([x, y, z]) => {
    const persp = 3.8 / Math.max(0.8, 3.8 - z * 0.62);
    return [cx + x * scale * persp, cy - y * scale * persp, z, persp];
  });
  return { world, screen };
}

function faceNormal(w, i0, i1, i2) {
  const a = w[i0], b = w[i1], c = w[i2];
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function drawAfterburners(c, cx, cy, scale, yaw, pitch, roll, intensity, t) {
  if (intensity <= 0.01) return;
  const flicker = 0.88 + 0.12 * Math.sin(t * 48) + 0.06 * Math.cos(t * 71);
  for (const side of [-1, 1]) {
    const p0 = xform([side * 0.145, 0.0, -1.56], yaw, pitch, roll);
    const p1 = xform([side * 0.145, 0.0, -1.56 - (1.05 + 0.75 * intensity) * flicker], yaw, pitch, roll);
    const s0 = 3.8 / Math.max(0.8, 3.8 - p0[2] * 0.62);
    const s1 = 3.8 / Math.max(0.8, 3.8 - p1[2] * 0.62);
    const x0 = cx + p0[0] * scale * s0, y0 = cy - p0[1] * scale * s0;
    const x1 = cx + p1[0] * scale * s1, y1 = cy - p1[1] * scale * s1;
    // Outer orange/cyan glow halo
    c.save();
    c.globalCompositeOperation = 'lighter';
    const r = scale * (0.19 + 0.12 * intensity) * s0;
    const g = c.createRadialGradient(x0, y0, r * 0.08, x0, y0, r * 2.2);
    g.addColorStop(0, `rgba(255,248,225,${0.95 * intensity})`);
    g.addColorStop(0.28, `rgba(110,210,255,${0.7 * intensity})`);
    g.addColorStop(0.55, `rgba(255,140,60,${0.42 * intensity})`);
    g.addColorStop(1, 'rgba(255,90,20,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x0, y0, r * 2.2, 0, Math.PI * 2); c.fill();
    // Tapered jet plume
    const grad = c.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, `rgba(255,252,240,${0.95 * intensity})`);
    grad.addColorStop(0.32, `rgba(120,215,255,${0.75 * intensity})`);
    grad.addColorStop(0.7, `rgba(255,130,50,${0.4 * intensity})`);
    grad.addColorStop(1, 'rgba(255,60,10,0)');
    c.strokeStyle = grad;
    c.lineCap = 'round';
    c.lineWidth = Math.max(2, scale * 0.11 * s0);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.restore();
  }
}

// mode: 0 wire, 1 flat (1988), 2 shaded, 3 modern sunset metallic + rim + spec
function drawJet3D(c, cx, cy, scale, yaw, pitch, roll, mode, t, wireColor = 'rgba(80,245,210,0.9)') {
  const { world, screen } = projJet(cx, cy, scale, yaw, pitch, roll);
  if (mode === 0) {
    c.save();
    c.strokeStyle = wireColor;
    c.lineWidth = Math.max(0.85, Math.min(1.6, scale * 0.0055));
    c.shadowColor = wireColor;
    c.shadowBlur = Math.min(12, scale * 0.045);
    c.beginPath();
    for (const [a, b] of JET.edges) {
      c.moveTo(screen[a][0], screen[a][1]);
      c.lineTo(screen[b][0], screen[b][1]);
    }
    c.stroke();
    c.restore();
    return;
  }

  const lightDir = [-0.45, 0.72, 0.52];
  const lLen = Math.hypot(...lightDir);
  const lx = lightDir[0] / lLen, ly = lightDir[1] / lLen, lz = lightDir[2] / lLen;
  const sunWarm = [1.0, 0.78, 0.56];

  const sorted = JET.faces.map(([a, b, d, grp]) => ({
    a, b, d, grp,
    z: (world[a][2] + world[b][2] + world[d][2]) / 3,
  })).sort((p, q) => p.z - q.z);

  for (const { a, b, d, grp } of sorted) {
    const [nx, ny, nz] = faceNormal(world, a, b, d);
    const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
    const rim = Math.pow(1 - Math.abs(nz), 2.6);
    c.beginPath();
    c.moveTo(screen[a][0], screen[a][1]);
    c.lineTo(screen[b][0], screen[b][1]);
    c.lineTo(screen[d][0], screen[d][1]);
    c.closePath();

    if (mode === 1) {
      const base = grp === 'canopy' ? [68, 125, 165] : grp === 'nozzle' ? [55, 62, 70] : grp === 'tail' ? [125, 138, 152] : [132, 146, 162];
      const sh = 0.52 + 0.58 * diff;
      c.fillStyle = `rgb(${base[0] * sh | 0},${base[1] * sh | 0},${base[2] * sh | 0})`;
      c.fill();
    } else if (mode === 2) {
      const base = grp === 'canopy' ? [45, 110, 155] : grp === 'nozzle' ? [44, 48, 56] : grp === 'intake' ? [28, 34, 42] : [118, 132, 148];
      const sh = 0.34 + 0.72 * diff;
      c.fillStyle = `rgb(${Math.min(255, base[0] * sh) | 0},${Math.min(255, base[1] * sh) | 0},${Math.min(255, base[2] * sh) | 0})`;
      c.fill();
      c.strokeStyle = 'rgba(20,30,45,0.28)';
      c.lineWidth = 0.6;
      c.stroke();
    } else {
      // Mode 3: metallic fuselage with golden sunset rim & sky bounce + glossy canopy
      const spec = Math.pow(Math.max(0, (nx * lx + ny * ly + nz * (lz + 0.8)) / 1.65), grp === 'canopy' ? 20 : 12);
      const skyBounce = Math.max(0, ny) * 0.22;
      let r, g, bl;
      if (grp === 'canopy') {
        r = 22 + 90 * spec + 130 * rim * 0.7;
        g = 62 + 135 * spec + 115 * rim * 0.6;
        bl = 98 + 150 * spec + 110 * rim * 0.5;
      } else if (grp === 'nozzle') {
        r = 32 + 55 * diff + 120 * rim * 0.35;
        g = 34 + 52 * diff + 80 * rim * 0.3;
        bl = 40 + 55 * diff;
      } else if (grp === 'intake') {
        r = 14 + 18 * diff; g = 18 + 20 * diff; bl = 26 + 24 * diff;
      } else {
        const base = grp === 'tail' ? [92, 108, 128] : [112, 126, 144];
        const hemi = 0.34 + 0.30 * (ny * 0.5 + 0.5);        // sky/ground bounce
        const fill = Math.max(0, -nx * 0.6 + nz * 0.35) * 0.16; // cool fill light
        const shade = hemi + 0.62 * diff + skyBounce + fill;
        r = base[0] * shade + sunWarm[0] * (rim * 130 + spec * 110);
        g = base[1] * shade + sunWarm[1] * (rim * 102 + spec * 98);
        bl = base[2] * shade + sunWarm[2] * (rim * 74 + spec * 82) + fill * 60;
      }
      c.fillStyle = `rgb(${Math.min(255, r) | 0},${Math.min(255, g) | 0},${Math.min(255, bl) | 0})`;
      c.fill();
      if (rim > 0.35) {
        c.strokeStyle = `rgba(255,195,125,${(rim - 0.35) * 0.55})`;
        c.lineWidth = 0.85;
        c.stroke();
      }
    }
  }
  if (mode === 3) { // panel seams + nav strobes, modern phase only
    c.save();
    c.strokeStyle = 'rgba(18,28,42,0.20)';
    c.lineWidth = 0.7;
    c.beginPath();
    for (const [a, b] of JET.edges) { c.moveTo(screen[a][0], screen[a][1]); c.lineTo(screen[b][0], screen[b][1]); }
    c.stroke();
    const blink = (t % 1.15) < 0.09;
    if (blink) for (const [vi, col] of [[38, '255,70,70'], [55, '80,255,140']]) {
      const pt = screen[vi]; if (!pt) continue;
      const gr = c.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], scale * 0.09);
      gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gr; c.beginPath(); c.arc(pt[0], pt[1], scale * 0.09, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
}

// ---------- Phase 1: Clean 1982 top-down river homage ----------
let pixBuf = null;
function drawRaid(c, w, h, t) {
  if (!pixBuf && typeof document !== 'undefined') {
    pixBuf = document.createElement('canvas');
    pixBuf.width = 192;
    pixBuf.height = 144;
  }
  const g = pixBuf ? pixBuf.getContext('2d') : c;
  const W = pixBuf ? 192 : w;
  const H = pixBuf ? 144 : h;
  const scroll = t * 54;

  g.fillStyle = '#176b2c';
  g.fillRect(0, 0, W, H);
  // Subtle riverbank trees
  g.fillStyle = '#114d20';
  for (let i = 0; i < 110; i++) {
    const x = (i * 47) % W;
    const y = ((i * 31 + scroll) % (H + 8)) - 4;
    g.fillRect(x, y, 3, 3);
  }
  // Winding river with lighter center current
  g.fillStyle = '#1d4fc4';
  for (let y = 0; y < H; y += 2) {
    const cx = W / 2 + Math.sin((y + scroll) * 0.042) * 26;
    const rw = 32 + Math.sin((y + scroll) * 0.02) * 8;
    g.fillRect(cx - rw / 2, y, rw, 2);
  }
  g.fillStyle = '#5da4f5';
  for (let y = 0; y < H; y += 6) {
    const cx = W / 2 + Math.sin((y + scroll) * 0.042) * 26;
    g.fillRect(cx - 1, y, 2, 3);
  }
  // Bridge & fuel depot
  const by = (scroll % (H + 64)) - 32;
  const bcx = W / 2 + Math.sin((by + scroll) * 0.042) * 26;
  g.fillStyle = '#c8b088'; g.fillRect(bcx - 36, by, 72, 5);
  g.fillStyle = '#866538'; g.fillRect(bcx - 36, by + 5, 72, 2);
  const fy = ((scroll + 76) % (H + 40)) - 20;
  const fcx = W / 2 + Math.sin((fy + scroll) * 0.042) * 26 + 22;
  g.fillStyle = '#ececec'; g.fillRect(fcx, fy, 7, 10);
  g.fillStyle = '#d42c2c'; g.fillRect(fcx, fy, 7, 3);

  // Classic top-down fighter + twin tracers
  const jx = W / 2 + Math.sin(t * 1.9) * 16;
  const jy = H - 36 + Math.sin(t * 2.5) * 2;
  g.fillStyle = '#fff8c4';
  for (let i = 0; i < 3; i++) {
    const yy = jy - 14 - ((t * 145 + i * 24) % 58);
    g.fillRect(jx - 1, yy, 2, 5);
  }
  g.fillStyle = '#e2e6ec';
  g.beginPath();
  g.moveTo(jx, jy - 13); g.lineTo(jx + 3, jy - 2); g.lineTo(jx + 13, jy + 7); g.lineTo(jx + 13, jy + 10);
  g.lineTo(jx + 4, jy + 7); g.lineTo(jx + 4, jy + 12); g.lineTo(jx + 8, jy + 15); g.lineTo(jx - 8, jy + 15);
  g.lineTo(jx - 4, jy + 12); g.lineTo(jx - 4, jy + 7); g.lineTo(jx - 13, jy + 10); g.lineTo(jx - 13, jy + 7);
  g.lineTo(jx - 3, jy - 2); g.closePath(); g.fill();
  g.fillStyle = '#d42c2c'; g.fillRect(jx - 1, jy - 7, 3, 6);

  // Clean classic bottom bar
  g.fillStyle = '#05070a'; g.fillRect(0, H - 13, W, 13);
  g.fillStyle = '#f8e05c'; g.font = 'bold 8px monospace'; g.textAlign = 'left';
  g.fillText('SCORE ' + (1200 + Math.floor(t * 420)), 5, H - 4);
  g.fillStyle = '#eef4f8'; g.fillText('FUEL', W - 56, H - 4);
  g.fillStyle = '#32d45a'; g.fillRect(W - 32, H - 10, 26 - (t * 2.5 % 8), 6);

  if (pixBuf) {
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(pixBuf, 0, 0, w, h);
    c.restore();
  }
  // Subtle CRT scanlines + radial phosphor vignette
  c.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2);
  const vig = c.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.52)');
  c.fillStyle = vig; c.fillRect(0, 0, w, h);

  // Year stamp, subtle and cool (no cheesy prose)
  c.save();
  c.fillStyle = 'rgba(255,255,255,0.72)';
  c.font = '700 13px ui-monospace,monospace';
  c.textAlign = 'center';
  c.fillText('1982', w / 2, h * 0.08);
  c.restore();
}

// ---------- Phase 2: 1988 flat-shaded 3D chase flight ----------
function drawAmiga(c, w, h, t) {
  const tq = Math.floor(t * 15) / 15; // crisp retro 15fps cadence
  const sky = c.createLinearGradient(0, 0, 0, h * 0.56);
  sky.addColorStop(0, '#183768'); sky.addColorStop(1, '#6898c8');
  c.fillStyle = sky; c.fillRect(0, 0, w, h * 0.56);
  const horizon = h * 0.56;
  c.fillStyle = '#f4e6c8'; c.beginPath(); c.arc(w * 0.76, h * 0.16, Math.min(w, h) * 0.04, 0, Math.PI * 2); c.fill();

  // Flat-shaded mountain silhouettes
  for (let i = 0; i < 9; i++) {
    const x = ((i * 230 - tq * 110) % (w + 300) + w + 300) % (w + 300) - 150;
    const ph = 55 + (i % 3) * 38;
    c.fillStyle = i % 2 ? '#235e4a' : '#1b4a3c';
    c.beginPath(); c.moveTo(x, horizon); c.lineTo(x + 92, horizon - ph); c.lineTo(x + 195, horizon); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.12)';
    c.beginPath(); c.moveTo(x + 92, horizon - ph); c.lineTo(x + 195, horizon); c.lineTo(x + 115, horizon); c.fill();
  }
  // River valley perspective floor
  c.fillStyle = '#123a2c'; c.fillRect(0, horizon, w, h - horizon);
  c.fillStyle = '#1b523f';
  c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.34, horizon); c.lineTo(w * 0.66, horizon); c.lineTo(w, h); c.fill();
  const sway = Math.sin(tq * 1.4) * w * 0.035;
  c.fillStyle = '#1f4f9e';
  c.beginPath(); c.moveTo(w * 0.43 + sway, h); c.lineTo(w * 0.486, horizon); c.lineTo(w * 0.514, horizon); c.lineTo(w * 0.59 + sway, h); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const p = ((i / 8 + tq * 0.9) % 1), y = horizon + p * p * (h - horizon);
    c.beginPath(); c.moveTo(w / 2 - p * w * 0.055 + sway * p, y); c.lineTo(w / 2 + p * w * 0.055 + sway * p, y); c.stroke();
  }

  const bank = Math.round(Math.sin(tq * 1.3) * 5) / 5 * 0.34;
  drawAfterburners(c, w / 2 + sway * 0.9, h * 0.50, Math.min(w, h) * 0.21, Math.PI, 0.14, bank, 0.45, t);
  drawJet3D(c, w / 2 + sway * 0.9, h * 0.50, Math.min(w, h) * 0.21, Math.PI, 0.14, bank, 1, t);

  c.fillStyle = 'rgba(255,255,255,0.82)';
  c.font = '700 13px ui-monospace,monospace';
  c.textAlign = 'center'; c.fillText('1988', w / 2, h * 0.08);
  c.textAlign = 'left'; c.fillStyle = 'rgba(210,245,220,0.75)';
  c.fillText('SPD 420   ALT 1500   HDG 000', 18, h - 18);
  c.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2);
}

// ---------- Phase 3: Clean aerospace CAD wireframe flyover & snap-turn ----------
function drawWire(c, w, h, t) {
  const lt = t - 6.2; // 0..3.6
  const bg = c.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#020710'); bg.addColorStop(0.62, '#041320'); bg.addColorStop(1, '#020a12');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);

  const horizon = h * 0.62;
  // Subtle horizon glow
  const hg = c.createLinearGradient(0, horizon - 70, 0, horizon + 60);
  hg.addColorStop(0, 'rgba(40,220,200,0)');
  hg.addColorStop(0.5, 'rgba(40,220,200,0.2)');
  hg.addColorStop(1, 'rgba(40,220,200,0)');
  c.fillStyle = hg; c.fillRect(0, horizon - 70, w, 130);

  // Clean CAD perspective terrain grid (NO cheesy Matrix katakana)
  c.strokeStyle = 'rgba(60,235,205,0.28)';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -14; i <= 14; i++) {
    c.moveTo(w / 2 + i * 24, horizon);
    c.lineTo(w / 2 + i * w * 0.145, h);
  }
  for (let i = 0; i < 15; i++) {
    const p = ((i / 15 + t * 0.65) % 1);
    const y = horizon + p * p * (h - horizon);
    c.moveTo(0, y); c.lineTo(w, y);
  }
  c.stroke();

  // Crisp wireframe canyon ridges on the horizon
  c.strokeStyle = 'rgba(85,245,215,0.55)';
  c.lineWidth = 1.25;
  c.beginPath();
  for (let m = 0; m < 7; m++) {
    const x = ((m * 260 - t * 130) % (w + 320) + w + 320) % (w + 320) - 160;
    const peak = horizon - 58 - (m % 3) * 44;
    c.moveTo(x, horizon);
    c.lineTo(x + 70, peak);
    c.lineTo(x + 112, horizon - 26);
    c.lineTo(x + 185, horizon);
  }
  c.stroke();

  // Subtle radar scan sweep line
  const scanX = ((lt * w * 0.55) % (w + 180)) - 90;
  const sg = c.createLinearGradient(scanX - 60, 0, scanX, 0);
  sg.addColorStop(0, 'rgba(80,255,220,0)');
  sg.addColorStop(1, 'rgba(80,255,220,0.12)');
  c.fillStyle = sg; c.fillRect(scanX - 60, 0, 60, h);

  // Choreography: fly overhead away -> crisp high-G snap-turn -> nose-on charge
  let jx, jy, scale, yaw, pitch, roll, ab = 0.6;
  if (lt < 1.45) {
    const k = ease(lt / 1.45);
    jx = lerp(w * 0.5, w * 0.62, k);
    jy = lerp(h * 0.58, horizon - 18, k);
    scale = lerp(Math.min(w, h) * 0.36, Math.min(w, h) * 0.06, k);
    yaw = Math.PI; pitch = 0.16; roll = Math.sin(lt * 2.2) * 0.18;
    ab = 0.7;
  } else if (lt < 2.25) {
    const k = (lt - 1.45) / 0.8;
    const q = Math.floor(k * 6) / 6; // homage to classic snap-turn
    jx = lerp(w * 0.62, w * 0.5, ease(k)) + Math.sin(q * Math.PI) * w * 0.08;
    jy = horizon - 18 - Math.sin(k * Math.PI) * h * 0.11;
    scale = Math.min(w, h) * (0.06 + 0.11 * k);
    yaw = Math.PI - q * Math.PI;
    pitch = 0.14;
    roll = -1.05 * Math.sin(q * Math.PI);
    ab = 0.85;
  } else {
    const k = (lt - 2.25) / 1.35;
    const e = k * k;
    jx = w / 2 + Math.sin(lt * 3.5) * 3;
    jy = lerp(horizon - 22, h * 0.48, e);
    scale = lerp(Math.min(w, h) * 0.13, Math.min(w, h) * 0.36, e);
    yaw = 0.24; pitch = 0.28; roll = Math.sin(lt * 2.0) * 0.12;
    ab = 1.0;

    // Clean airflow speed lines radiating from center
    c.strokeStyle = 'rgba(110,250,225,0.32)';
    c.lineWidth = 1.6;
    c.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.12;
      const r0 = scale * (0.72 + ((i * 37 + t * 280) % 45) / 45 * 0.85);
      c.moveTo(jx + Math.cos(a) * r0, jy + Math.sin(a) * r0 * 0.55);
      c.lineTo(jx + Math.cos(a) * (r0 + 52), jy + Math.sin(a) * (r0 + 52) * 0.55);
    }
    c.stroke();
  }

  drawAfterburners(c, jx, jy, scale, yaw, pitch, roll, ab * 0.65, t);
  drawJet3D(c, jx, jy, scale, yaw, pitch, roll, 0, t, 'rgba(85,250,220,0.95)');

  // Minimal aerospace corner brackets (clean, not noisy)
  c.strokeStyle = 'rgba(85,250,220,0.35)';
  c.lineWidth = 1.5;
  const m = 34, L = 20;
  c.beginPath();
  c.moveTo(m, m + L); c.lineTo(m, m); c.lineTo(m + L, m);
  c.moveTo(w - m - L, m); c.lineTo(w - m, m); c.lineTo(w - m, m + L);
  c.moveTo(m, h - m - L); c.lineTo(m, h - m); c.lineTo(m + L, h - m);
  c.moveTo(w - m - L, h - m); c.lineTo(w - m, h - m); c.lineTo(w - m, h - m - L);
  c.stroke();
}


// Cinematic atmosphere: stars fading in, drifting cloud bands, film grain,
// letterbox bars. Cheap canvas work, same on integrated GPU and mobile.
function drawAtmosphere(c, w, h, t, strength) {
  if (strength <= 0) return;
  c.save();
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % w, y = ((i * 97.7) % (h * 0.42));
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + i));
    c.fillStyle = `rgba(230,242,255,${0.5 * strength * tw * (1 - y / (h * 0.45))})`;
    c.fillRect(x, y, 1.6, 1.6);
  }
  for (let layer = 0; layer < 3; layer++) {
    const yBase = h * (0.30 + layer * 0.13), speed = 9 + layer * 13;
    for (let i = 0; i < 6; i++) {
      const x = ((i * w * 0.24 - t * speed) % (w * 1.3) + w * 1.3) % (w * 1.3) - w * 0.15;
      const rw = w * (0.16 + (i % 3) * 0.05), rh = h * 0.022;
      const g = c.createRadialGradient(x, yBase, 2, x, yBase, rw);
      g.addColorStop(0, `rgba(255,205,170,${0.13 * strength})`);
      g.addColorStop(1, 'rgba(255,205,170,0)');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(x, yBase, rw, rh * 2.2, 0, 0, Math.PI * 2); c.fill();
    }
  }
  // grain
  c.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 260; i++) c.fillRect((i * 613.7 + t * 977) % w, (i * 389.3 + t * 613) % h, 1.3, 1.3);
  // letterbox
  const bar = h * 0.055 * strength;
  c.fillStyle = 'rgba(2,6,12,0.92)';
  c.fillRect(0, 0, w, bar); c.fillRect(0, h - bar, w, bar);
  c.restore();
}


// Hero backdrop shared by approach + title: the same light as the game —
// one low sun, volume clouds with lit tops and blue-grey bellies, alpine
// layers dissolving into haze, deep water with a fragmented sun path.
function drawHeroBackdrop(c, w, h, t, k, sunX, sunY) {
  // Volume cloud clusters drifting past, lit from the sun side.
  for (let i = 0; i < 7; i++) {
    const seed = i * 37.7;
    const cx = ((i * w * 0.19 - t * (14 + i * 4)) % (w * 1.35) + w * 1.35) % (w * 1.35) - w * 0.17;
    const cy = h * (0.16 + (i % 3) * 0.11) + Math.sin(seed) * h * 0.02;
    const cw = w * (0.13 + (i % 3) * 0.045);
    for (let puff = 0; puff < 9; puff++) {
      const px = cx + Math.sin(seed + puff * 2.4) * cw * 0.42;
      const py = cy + Math.cos(seed + puff * 1.7) * cw * 0.10 - puff * cw * 0.012;
      const pr = cw * (0.16 + ((puff * 29) % 10) / 55);
      const lit = Math.max(0, Math.min(1, 0.55 + (px - cx) / cw * 0.5 + (cy - py) / cw));
      const g = c.createRadialGradient(px, py - pr * 0.35, pr * 0.1, px, py, pr);
      g.addColorStop(0, `rgba(${Math.round(232 + 23 * lit)},${Math.round(196 + 40 * lit)},${Math.round(188 + 34 * lit)},${0.30 * k})`);
      g.addColorStop(0.65, `rgba(150,158,188,${0.20 * k})`);
      g.addColorStop(1, 'rgba(130,140,175,0)');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(px, py, pr * 1.35, pr * 0.72, 0, 0, Math.PI * 2); c.fill();
    }
  }
  // Alpine layers with snow caps and haze between them.
  const layers = [[0.56, [88, 102, 138], 95, 52], [0.62, [54, 70, 102], 122, 90], [0.68, [28, 42, 66], 145, 132]];
  layers.forEach(([base, col, amp, speed], li) => {
    const pts = [];
    for (let x = 0; x <= w; x += 8) {
      const p = (x + t * speed) * 0.0045 + li * 4.7;
      const r1 = 1 - Math.abs(Math.sin(p));
      const r2 = 1 - Math.abs(Math.sin(p * 2.17 + 1.3));
      const r3 = 1 - Math.abs(Math.sin(p * 4.6 + li));
      const hgt = (r1 * r1 * 0.62 + r2 * r2 * 0.26 + r3 * 0.12);
      pts.push([x, h * base - hgt * amp, hgt]);
    }
    c.beginPath(); c.moveTo(0, h);
    pts.forEach(([x, y]) => c.lineTo(x, y));
    c.lineTo(w, h); c.closePath();
    c.fillStyle = `rgba(${col},${clamp((k - 0.18) * 1.5, 0, 1)})`; c.fill();
    // snow only on the highest crests
    c.fillStyle = `rgba(242,246,252,${0.85 * k})`;
    pts.forEach(([x, y, hgt], idx) => {
      if (hgt > 0.78 && idx % 2 === 0) c.fillRect(x - 5, y, 10, 3 + (hgt - 0.78) * 22);
    });
    // haze band at the foot of each layer
    const hz = c.createLinearGradient(0, h * base - 6, 0, h * base + h * 0.09);
    hz.addColorStop(0, `rgba(246,196,150,${0.20 * k})`);
    hz.addColorStop(1, 'rgba(246,196,150,0)');
    c.fillStyle = hz; c.fillRect(0, h * base - 6, w, h * 0.09 + 6);
  });
  // Deep water, sun path fragmented by small waves.
  if (k > 0.3) {
    for (let i = 0; i < 150; i++) {
      const f = i / 150;
      const y = h * 0.665 + f * h * 0.31;
      const spread = (0.015 + f * 0.20) * w;
      const x = sunX + Math.sin(i * 19.3 + t * 5.2) * spread + Math.sin(i * 7.1 - t * 3.1) * spread * 0.4;
      const len = 5 + f * 34 * (0.4 + ((i * 31) % 10) / 14);
      c.fillStyle = `rgba(255,${Math.round(178 + f * 40)},110,${(0.10 + 0.42 * (1 - Math.abs(Math.sin(i * 19.3 + t * 5.2)))) * k})`;
      c.fillRect(x - len / 2, y, len, 1.6 + f * 1.6);
    }
  }
  // Birds crossing the light.
  c.strokeStyle = `rgba(16,24,38,${0.75 * k})`; c.lineWidth = 1.7; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const bx = ((i * w * 0.14 + t * (26 + i * 3)) % (w * 1.2)) - w * 0.1;
    const by = h * (0.24 + (i % 4) * 0.045) + Math.sin(t * 1.3 + i * 2.1) * 5;
    const flap = Math.sin(t * 7 + i * 1.9) * 3.2, s = 5 + (i % 3) * 2;
    c.beginPath();
    c.moveTo(bx - s, by + flap); c.quadraticCurveTo(bx - s * 0.3, by - 2, bx, by);
    c.quadraticCurveTo(bx + s * 0.3, by - 2, bx + s, by + flap);
    c.stroke();
  }
}

// ---------- Phase 4: Real-time laser scan-wipe morph into sunset PBR ----------
function drawApproach(c, w, h, t) {
  const lt = t - 9.8;
  const k = clamp(lt / 4.0, 0, 1);
  const mixC = (a, b, f = k) => `rgb(${Math.round(lerp(a[0], b[0], f))},${Math.round(lerp(a[1], b[1], f))},${Math.round(lerp(a[2], b[2], f))})`;

  // Rich sunset sky emerges cleanly from deep navy-black
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, mixC([2, 8, 16], [20, 44, 88]));
  sky.addColorStop(0.46, mixC([4, 16, 26], [168, 76, 56]));
  sky.addColorStop(0.64, mixC([6, 22, 30], [244, 162, 88]));
  sky.addColorStop(0.65, mixC([2, 10, 18], [26, 56, 78]));
  sky.addColorStop(1, mixC([1, 5, 10], [8, 18, 28]));
  c.fillStyle = sky; c.fillRect(0, 0, w, h);

  // Low sun + subtle horizontal anamorphic lens flare
  const sunX = w * 0.30, sunY = h * 0.60;
  const glow = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.62);
  glow.addColorStop(0, `rgba(255,226,162,${0.95 * k})`);
  glow.addColorStop(0.28, `rgba(255,138,68,${0.38 * k})`);
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  c.fillStyle = glow; c.fillRect(0, 0, w, h);
  if (k > 0.2) {
    c.fillStyle = `rgba(255,240,205,${k})`;
    c.beginPath(); c.arc(sunX, sunY, h * 0.048, 0, Math.PI * 2); c.fill();
    const flare = c.createLinearGradient(0, sunY, w, sunY);
    flare.addColorStop(0, 'rgba(255,190,120,0)');
    flare.addColorStop(0.7, `rgba(255,215,155,${0.28 * k})`);
    flare.addColorStop(1, 'rgba(255,190,120,0)');
    c.fillStyle = flare; c.fillRect(0, sunY - 5, w, 10);
  }

  drawHeroBackdrop(c, w, h, t, k, sunX, sunY);

  // Charging 3D jet with smooth horizontal scan-wipe shader upgrade!
  const e = k * k * (3 - 2 * k) * 0.4 + k * k * 0.6;
  const scale = lerp(Math.min(w, h) * 0.30, Math.min(w, h) * 0.52, e);
  const jx = w / 2 + Math.sin(t * 2.1) * w * 0.012;
  const jy = h * 0.48 + Math.sin(t * 2.6) * 4;
  const yaw = 0.62 + Math.sin(t * 1.0) * 0.10;
  const pitch = -0.04;
  const roll = -0.14 + Math.sin(t * 1.4) * 0.07;

  // Background bloom halo behind modern jet
  if (k > 0.45) {
    const halo = c.createRadialGradient(jx, jy, scale * 0.08, jx, jy, scale * 1.3);
    halo.addColorStop(0, `rgba(255,205,135,${0.34 * (k - 0.45) / 0.55})`);
    halo.addColorStop(1, 'rgba(255,140,60,0)');
    c.fillStyle = halo; c.fillRect(0, 0, w, h);
  }

  const wipeX = lerp(jx - scale * 1.35, jx + scale * 1.35, clamp((k - 0.08) / 0.78, 0, 1));
  // Left of scanline: upgraded render (flat -> shaded -> modern lit metallic)
  const rightMode = k < 0.35 ? 0 : k < 0.62 ? 1 : 2;
  const leftMode = k < 0.25 ? 1 : k < 0.52 ? 2 : 3;

  c.save();
  c.beginPath(); c.rect(0, 0, wipeX, h); c.clip();
  drawAfterburners(c, jx, jy, scale, yaw, pitch, roll, 0.5 + 0.5 * k, t);
  drawJet3D(c, jx, jy, scale, yaw, pitch, roll, leftMode, t);
  c.restore();

  c.save();
  c.beginPath(); c.rect(wipeX, 0, w - wipeX, h); c.clip();
  drawJet3D(c, jx, jy, scale, yaw, pitch, roll, rightMode, t, 'rgba(85,250,220,0.92)');
  c.restore();

  // Crisp glowing laser wipe edge while morphing
  if (k > 0.08 && k < 0.88) {
    c.save();
    c.strokeStyle = 'rgba(130,255,235,0.85)';
    c.shadowColor = 'rgba(80,255,220,0.95)';
    c.shadowBlur = 14;
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(wipeX, jy - scale * 0.8); c.lineTo(wipeX, jy + scale * 0.8); c.stroke();
    c.restore();
  }

  // Airflow speed streaks rushing past
  c.strokeStyle = `rgba(255,244,225,${0.12 + 0.38 * k})`;
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r0 = scale * (0.78 + ((i * 41 + t * (320 + 760 * k)) % 60) / 60 * 1.1);
    c.moveTo(jx + Math.cos(a) * r0, jy + Math.sin(a) * r0 * 0.52);
    c.lineTo(jx + Math.cos(a) * (r0 + 34 + 92 * k), jy + Math.sin(a) * (r0 + 34 + 92 * k) * 0.52);
  }
  c.stroke();

  drawAtmosphere(c, w, h, t, clamp((k - 0.25) / 0.75, 0, 1));
  // Crisp flyby flash into title
  const flash = smooth(t, 13.45, 13.8);
  if (flash > 0) {
    c.fillStyle = `rgba(255,244,222,${flash})`;
    c.fillRect(0, 0, w, h);
  }
}

// ---------- Phase 5: Clean, bold title reveal ----------
function drawTitle(c, w, h, t) {
  const lt = t - 13.8;
  const k = ease(clamp(lt / 1.05, 0, 1));

  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#142c58');
  sky.addColorStop(0.46, '#a84c38');
  sky.addColorStop(0.64, '#f4a258');
  sky.addColorStop(0.65, '#1a384e');
  sky.addColorStop(1, '#08121c');
  c.fillStyle = sky; c.fillRect(0, 0, w, h);

  const sunX = w * 0.40, sunY = h * 0.56;
  const glow = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.58);
  glow.addColorStop(0, 'rgba(255,222,155,0.95)');
  glow.addColorStop(0.26, 'rgba(255,142,72,0.42)');
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  c.fillStyle = glow; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffecc4'; c.beginPath(); c.arc(sunX, sunY, h * 0.052, 0, Math.PI * 2); c.fill();

  drawHeroBackdrop(c, w, h, t, 1, sunX, sunY);

  // Jet banks away into the sunset with twin glowing afterburners
  const jx = lerp(w * 0.48, w * 0.62, k);
  const jy = lerp(h * 0.42, h * 0.34, k);
  const scale = lerp(Math.min(w, h) * 0.36, Math.min(w, h) * 0.24, k);
  drawAfterburners(c, jx, jy, scale, 2.25, -0.02, -0.22, 0.9, t);
  drawJet3D(c, jx, jy, scale, 2.25, -0.02, -0.22, 3, t);

  // Subtle horizontal film letterbox glow + razor-sharp typography
  c.save();
  c.globalAlpha = k;
  c.textAlign = 'center';
  const size = Math.min(w * 0.095, 88) * (1.14 - 0.14 * k);
  c.shadowColor = 'rgba(0,0,0,0.65)';
  c.shadowBlur = 24;
  const tg = c.createLinearGradient(0, h * 0.79 - size, 0, h * 0.79 + size * 0.2);
  tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.45, '#dfe9f2');
  tg.addColorStop(0.55, '#8fa5ba'); tg.addColorStop(0.75, '#f4e3c2'); tg.addColorStop(1, '#c8d6e2');
  c.fillStyle = tg;
  c.font = `900 ${size}px system-ui,-apple-system,"Segoe UI",Inter,sans-serif`;
  c.fillText('RIVER GLIDE', w / 2, h * 0.79);
  const sweep = c.createLinearGradient(w * 0.22, 0, w * 0.78, 0);
  sweep.addColorStop(0, 'rgba(216,246,160,0)'); sweep.addColorStop(0.5, 'rgba(216,246,160,0.9)'); sweep.addColorStop(1, 'rgba(216,246,160,0)');
  c.fillStyle = sweep; c.fillRect(w * 0.22, h * 0.79 + size * 0.16, w * 0.56, 3);
  c.fillStyle = '#d8f6a0';
  c.font = `800 ${size * 0.34}px system-ui,-apple-system,"Segoe UI",Inter,sans-serif`;
  c.fillText('3 D', w / 2, h * 0.79 + size * 0.62);
  c.fillStyle = 'rgba(240,246,238,0.85)';
  c.font = `600 ${Math.max(12, size * 0.17)}px system-ui,sans-serif`;
  c.fillText('DRÖMMEN FRÅN AMIGA 500 — NU I 3D', w / 2, h * 0.79 + size * 0.95);
  c.restore();

  drawAtmosphere(c, w, h, t, 1);
  const fade = smooth(t, INTRO_SECONDS - 0.65, INTRO_SECONDS);
  if (fade > 0) {
    c.fillStyle = `rgba(4,16,24,${fade})`;
    c.fillRect(0, 0, w, h);
  }
}

export function drawIntroFrame(c, w, h, t) {
  const phase = introPhase(t);
  if (phase === 'raid') {
    drawRaid(c, w, h, t);
    const f = smooth(t, 3.25, 3.6);
    if (f > 0) { c.save(); c.globalAlpha = f; drawAmiga(c, w, h, t); c.restore(); }
  } else if (phase === 'amiga') {
    drawAmiga(c, w, h, t);
    const f = smooth(t, 5.85, 6.2);
    if (f > 0) { c.fillStyle = `rgba(2,7,16,${f})`; c.fillRect(0, 0, w, h); }
  } else if (phase === 'wire') {
    drawWire(c, w, h, t);
  } else if (phase === 'approach') {
    drawApproach(c, w, h, t);
  } else if (phase === 'title') {
    drawTitle(c, w, h, t);
  }
  return phase;
}

// ---------- Warm analog synth score (filtered bass, punchy drums, flyby) ----------
function introMusic() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0.62;
  const delay = ctx.createDelay(1); delay.delayTime.value = 0.34;
  const fb = ctx.createGain(); fb.gain.value = 0.34;
  const wet = ctx.createGain(); wet.gain.value = 0.16;
  delay.connect(fb).connect(delay); delay.connect(wet).connect(master);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 5;
  master.connect(comp).connect(ctx.destination);

  const freq = m => 440 * 2 ** ((m - 69) / 12);
  const note = (midi, at, len, type, vol, slideTo, cutoff = 2600) => {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq(midi), at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(freq(slideTo), at + len);
    f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, at);
    f.frequency.exponentialRampToValueAtTime(Math.max(240, cutoff * 0.35), at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(f).connect(g).connect(master);
    if (ctx.createStereoPanner && vol > 0.04 && midi > 60) {
      const pan = ctx.createStereoPanner(); pan.pan.value = Math.sin(midi) * 0.45;
      g.connect(pan).connect(delay);
    } else g.connect(delay);
    o.start(at); o.stop(at + len + 0.05);
  };
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = (at, len, vol, filterFreq, type = 'highpass', endFreq) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filterFreq, at);
    if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, at + len);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(master);
    s.start(at); s.stop(at + len + 0.05);
  };
  const kick = (at, vol = 0.55) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(145, at);
    o.frequency.exponentialRampToValueAtTime(36, at + 0.24);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
    o.connect(g).connect(master); o.start(at); o.stop(at + 0.36);
  };
  const sub = (midi, at, len, vol = 0.18) => note(midi, at, len, 'sawtooth', vol, null, 340);
  const t0 = ctx.currentTime + 0.06, beat = 0.46;

  // Phase 1 (raid): warm retro pulse
  const chip = [57, 64, 69, 64, 60, 64, 69, 72, 57, 64, 69, 64, 55, 60, 64, 67];
  for (let bar = 0; bar < 2; bar++) chip.forEach((n, i) => note(n, t0 + bar * 1.84 + i * 0.115, 0.1, 'square', 0.028, null, 1800));
  for (let i = 0; i < 8; i++) note(33, t0 + i * 0.46, 0.22, 'triangle', 0.08, null, 800);

  // Phase 2 (1988 3D): kick + bass pad
  for (let i = 0; i < 6; i++) { kick(t0 + 3.6 + i * beat, 0.38); sub(i % 2 ? 31 : 33, t0 + 3.6 + i * beat, 0.42, 0.14); }
  [45, 52, 57].forEach(n => note(n, t0 + 3.6, 2.5, 'sawtooth', 0.022, null, 1200));

  // Phase 3 (CAD wireframe): driving bass + crisp drums
  for (let i = 0; i < 8; i++) {
    const at = t0 + 6.2 + i * beat;
    kick(at, 0.54);
    if (i % 2 === 1) noise(at, 0.15, 0.15, 1600, 'bandpass');
    noise(at + beat / 2, 0.045, 0.045, 7200);
    sub([33, 33, 36, 33, 31, 31, 34, 36][i], at, 0.42, 0.2);
  }
  const arp = [45, 57, 60, 64, 57, 60, 64, 69, 57, 60, 64, 60, 55, 57, 60, 64];
  for (let bar = 0; bar < 2; bar++) arp.forEach((n, i) => note(n + 12, t0 + 6.2 + bar * 1.84 + i * 0.115, 0.1, 'sawtooth', 0.03, null, 2400));
  // Snap-turn tom fill + riser
  [0, 1, 2, 3].forEach(i => note(52 - i * 4, t0 + 8.55 + i * 0.12, 0.16, 'sine', 0.22, 38 - i * 3, 1200));
  noise(t0 + 8.85, 1.0, 0.08, 450, 'bandpass', 2600);

  // Phase 4 (approach): power chords + soaring lead
  const riff = [45, 45, 52, 45, 48, 45, 52, 55, 45, 45, 52, 45, 50, 48, 43, 43];
  riff.forEach((n, i) => {
    const at = t0 + 9.8 + i * 0.23;
    note(n, at, 0.21, 'sawtooth', 0.075, null, 2200);
    note(n + 7, at, 0.21, 'sawtooth', 0.05, null, 2200);
    sub(n - 12, at, 0.22, 0.18);
  });
  for (let i = 0; i < 9; i++) {
    const at = t0 + 9.8 + i * beat;
    kick(at, 0.56);
    if (i % 2 === 1) noise(at, 0.16, 0.18, 1750, 'bandpass');
    noise(at + beat / 2, 0.05, 0.055, 7400);
  }
  [69, 72, 76, 81, 79, 76, 72, 76].forEach((n, i) => note(n, t0 + 9.9 + i * 0.46, 0.52, 'sawtooth', 0.052, null, 3200));

  // Doppler jet flyby whoosh + title boom (13.8s)
  noise(t0 + 13.15, 0.9, 0.26, 1800, 'bandpass', 260);
  kick(t0 + 13.82, 0.72);
  noise(t0 + 13.82, 0.75, 0.16, 420, 'lowpass', 110);
  [45, 52, 57, 64, 69].forEach(n => note(n, t0 + 13.82, 2.2, 'sawtooth', 0.042, null, 2000));
  sub(21, t0 + 13.82, 2.4, 0.24);
  [81, 84, 88].forEach((n, i) => note(n, t0 + 14.1 + i * 0.42, 0.58, 'sawtooth', 0.05, null, 3000));
  for (let i = 0; i < 4; i++) kick(t0 + 14.28 + i * beat, 0.42);
  return ctx;
}

export function playIntro(root, onDone) {
  const params = new URLSearchParams(location.search);
  if (params.has('nointro') || params.has('autolanding')) { onDone(); return; }
  const freeze = params.get('intro');
  const el = document.createElement('div');
  el.id = 'intro';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'River Glide 3D intro');
  el.style.cssText = 'position:absolute;inset:0;z-index:20;background:#020710;overflow:hidden';

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block';

  const skip = document.createElement('button');
  skip.textContent = 'Hoppa över ⏭';
  skip.style.cssText = 'position:absolute;right:18px;top:16px;padding:10px 16px;border-radius:999px;border:1px solid #ffffff55;background:#06121bcc;color:#fff;font:700 13px system-ui;cursor:pointer;backdrop-filter:blur(6px)';

  const sound = document.createElement('button');
  sound.textContent = '🔊 Musik';
  sound.style.cssText = 'position:absolute;left:18px;top:16px;padding:10px 16px;border-radius:999px;border:1px solid #ffffff55;background:#06121bcc;color:#fff;font:700 13px system-ui;cursor:pointer;backdrop-filter:blur(6px)';

  el.append(canvas, sound, skip);
  root.append(el);
  const c = canvas.getContext('2d');
  let music = null, done = false, raf = 0;
  const startMusic = () => {
    if (!music) { try { music = introMusic(); music?.resume(); } catch {} }
    else music.resume();
  };
  startMusic();

  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    try { music?.close(); } catch {}
    markIntroSeen(localStorage);
    el.remove();
    onDone();
  };

  skip.addEventListener('click', finish);
  sound.addEventListener('click', e => {
    e.stopPropagation();
    startMusic();
    sound.textContent = '♪ Musik på';
  });
  el.addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') finish();
  });
  skip.focus({ preventScroll: true });

  const frozenAt = freeze === 'raid' ? 1.8
    : freeze === 'amiga' ? 5.0
    : freeze === 'wire' ? 8.9
    : freeze === 'approach' ? 11.9
    : freeze === 'title' ? 15.1
    : null;

  const t0 = performance.now();
  const frame = now => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = root.clientWidth;
    const h = root.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = frozenAt ?? (now - t0) / 1000;
    if (introPhase(t) === 'done' && frozenAt === null) { finish(); return; }
    drawIntroFrame(c, w, h, t);
    c.save();
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.fillRect(0, 0, w, 3);
    c.fillStyle = t < 6.2 ? '#ffd478' : t < 9.8 ? '#55fadc' : '#d8f6a0';
    c.fillRect(0, 0, w * Math.min(1, t / INTRO_SECONDS), 3);
    c.restore();
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
