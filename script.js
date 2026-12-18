const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
let W = 0, H = 0;
function resize() {
  const r = cv.getBoundingClientRect();
  W = r.width; H = r.height;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize(); addEventListener('resize', resize);

/* ---------- helpers ---------- */
const TAU = Math.PI * 2, R = Math.random;
const cl = v => Math.max(0, Math.min(1, v));
const sm = v => { v = cl(v); return v * v * (3 - 2 * v); };
const bounce = x => {
  x = cl(x); const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) { x -= 1.5 / d; return n * x * x + .75; }
  if (x < 2.5 / d) { x -= 2.25 / d; return n * x * x + .9375; }
  x -= 2.625 / d; return n * x * x + .984375;
};
const FONT = 'ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace';
const CH = '.,:;+*#%@';

/* ---------- scene points ----------
   k: 0 foliage | 1 trunk | 2 garland | 3 ornament | 4 light
      5 star    | 6 gift  | 7 ground   | 8 star glyph          */
const pts = [];
const add = o => { o.tw = R() * TAU; if (o.sd === undefined) o.sd = R(); pts.push(o); };
const FLOOR = -1.38;

// tree tiers (cones)
const tiers = [];
for (let t = 0; t < 6; t++) tiers.push({ y0: -1.1 + t * .3, h: .7, r: 1.02 - t * .15 });
const surf = y => {
  let m = .03;
  for (const t of tiers) if (y >= t.y0 && y <= t.y0 + t.h) m = Math.max(m, t.r * (1 - (y - t.y0) / t.h));
  return m;
};

// foliage: grows bottom -> top
tiers.forEach((t, i) => {
  const n = 300 - i * 25;
  for (let j = 0; j < n; j++) {
    const u = Math.sqrt(R()), a = R() * TAU;
    const rad = t.r * u * (.82 + .18 * R()) * (1 + .06 * Math.sin(a * 9 + i * 2));
    const y = t.y0 + t.h * (1 - u) - .05 * u * (.5 + .5 * Math.sin(a * 9 + i * 2));
    add({ k: 0, x: Math.cos(a) * rad, y, z: Math.sin(a) * rad,
          r: (10 + R() * 40) | 0, g: (110 + R() * 125) | 0, b: (30 + R() * 50) | 0,
          at: (y + 1.2) / 2.4 * 4.3 + R() * .4 });
  }
});
// trunk
for (let i = 0; i < 70; i++) {
  const a = R() * TAU;
  add({ k: 1, x: Math.cos(a) * .13, y: FLOOR + R() * .35, z: Math.sin(a) * .13, r: 135, g: 85, b: 40, at: R() * .6 });
}
// garland spiral
for (let i = 0; i < 340; i++) {
  const s = i / 340, y = -1.0 + s * 1.95, a = s * TAU * 6.5, rad = surf(y) * 1.03 + .02;
  add({ k: 2, x: Math.cos(a) * rad, y: y + .04 * Math.sin(a * 3), z: Math.sin(a) * rad, r: 255, g: 215, b: 100, at: 4.6 + s * 1.8 });
}
// ornaments (balls)
const pal = [[255, 60, 70], [255, 200, 60], [90, 170, 255], [255, 110, 220], [120, 255, 170]];
for (let i = 0; i < 40; i++) {
  const y = -.95 + R() * 1.8, a = R() * TAU, rad = surf(y) * 1.04, c = pal[i % 5];
  add({ k: 3, x: Math.cos(a) * rad, y, z: Math.sin(a) * rad, r: c[0], g: c[1], b: c[2], at: 6 + R() * 2.2 });
}
// blinking lights
const pal2 = [[255, 240, 180], [255, 120, 120], [120, 200, 255], [160, 255, 160]];
for (let i = 0; i < 100; i++) {
  const y = -1.0 + R() * 2.0, a = R() * TAU, rad = surf(y) * 1.05 + .01, c = pal2[i % 4];
  add({ k: 4, x: Math.cos(a) * rad, y, z: Math.sin(a) * rad, r: c[0], g: c[1], b: c[2], at: 7 + R() * 1.5 });
}
// star (two crossed planes so it never goes flat)
function starPlane(rot) {
  const v = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .075 : .17, a = Math.PI / 2 + i * Math.PI / 5;
    v.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let i = 0; i < 10; i++) {
    const p = v[i], q = v[(i + 1) % 10];
    for (let j = 0; j < 9; j++) {
      const f = j / 9, x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f;
      add({ k: 5, x: x * Math.cos(rot), y: 1.22 + y, z: x * Math.sin(rot), r: 255, g: 225, b: 110, at: 9.2 });
    }
  }
}
starPlane(0); starPlane(Math.PI / 2);
add({ k: 8, x: 0, y: 1.22, z: 0, r: 255, g: 230, b: 130, at: 9.2 });

// gifts: [cx, cz, sx, sy, sz, rotation]
const gcols = [
  [[220, 40, 60], [255, 230, 120]], [[50, 110, 235], [240, 240, 255]], [[250, 190, 40], [230, 40, 60]],
  [[40, 180, 110], [255, 255, 255]], [[170, 70, 220], [255, 210, 230]], [[255, 120, 50], [255, 255, 200]]
];
const gifts = [
  [1.2, .5, .46, .38, .46, .5], [-.9, .95, .38, .3, .38, -.3], [.1, 1.3, .5, .34, .4, .1],
  [-1.25, -.35, .42, .44, .42, .8], [.8, -1.1, .36, .3, .36, .2], [-.3, -1.35, .44, .3, .5, -.5]
];
gifts.forEach(([cx, cz, sx, sy, sz, rot], gi) => {
  const [c, rb] = gcols[gi], cr = Math.cos(rot), sr = Math.sin(rot), at = 7.4 + gi * .4;
  const put = (x, y, z, col, rib) => add({
    k: 6, x: cx + x * cr - z * sr, y: FLOOR + y, z: cz + x * sr + z * cr,
    r: col[0], g: col[1], b: col[2], at, rib
  });
  for (let i = 0; i < 150; i++) {
    let x = (R() - .5) * sx, y = R() * sy, z = (R() - .5) * sz;
    const f = (R() * 6) | 0;
    if (f === 0) x = -sx / 2; else if (f === 1) x = sx / 2;
    else if (f === 2) z = -sz / 2; else if (f === 3) z = sz / 2; else y = sy;
    const band = Math.abs(x) < sx * .09 || Math.abs(z) < sz * .09;
    put(x, y, z, band ? rb : c, band);
  }
  for (let i = 0; i < 20; i++) {           // bow
    const a = (i % 10) / 10 * TAU, s = i < 10 ? -1 : 1;
    put(s * sx * .14 + Math.cos(a) * sx * .1, sy + .03 + Math.abs(Math.sin(a)) * sx * .14, Math.sin(a) * sz * .04, rb, true);
  }
});
// snowy ground
for (let i = 0; i < 260; i++) {
  const a = R() * TAU, rad = Math.sqrt(R()) * 1.9;
  add({ k: 7, x: Math.cos(a) * rad, y: FLOOR - .02 + R() * .03, z: Math.sin(a) * rad, r: 200, g: 225, b: 255, at: R() * 1.5 });
}
// falling snow
const snow = [];
for (let i = 0; i < 140; i++) snow.push({ x: (R() - .5) * 4, y: R() * 3.2 - 1.5, z: (R() - .5) * 4, v: .004 + R() * .007, sd: R(), k: 9, r: 230, g: 240, b: 255 });

/* ---------- interaction ---------- */
let spin = 0, vel = .006, drag = false, lx = 0, moved = 0, lastTap = 0, T0 = null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
cv.addEventListener('pointerdown', e => { drag = true; moved = 0; lx = e.clientX; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - lx; vel = dx * .01; spin += vel; lx = e.clientX; moved += Math.abs(dx);
});
const endDrag = () => {
  if (drag && moved < 6) {                        // double-tap / double-click => replay
    const n = performance.now();
    if (n - lastTap < 350) T0 = null;
    lastTap = n;
  }
  drag = false;
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', () => { drag = false; });

/* ---------- final message ---------- */
const MSG = 'Merry Christmas from the Software Department';
const msgEl = document.getElementById('msg');
let shown = -1;
const T_MSG = 10.6;                               // seconds when the message starts

/* ---------- render loop ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  if (T0 === null) T0 = now;
  const T = reduce ? 99 : (now - T0) / 1000;
  if (!drag && !reduce) { vel += (.006 - vel) * .03; spin += vel; }
  ctx.clearRect(0, 0, W, H);

  const cs = Math.cos(spin), sn = Math.sin(spin);
  const sc = Math.min(W / 3.0, H / 3.6), cx = W / 2, cy = H / 2 - sc * .05, CAM = 7;
  const fs = Math.max(8, sc / 24);
  const out = [];

  for (const p of pts) {
    let q, sx = 1, oy = 0;
    switch (p.k) {
      case 0: q = sm((T - p.at) * 1.8); sx = q; break;
      case 1: q = sm((T - p.at) * 3); break;
      case 2: q = sm((T - p.at) * 4); break;
      case 3: case 4: q = sm((T - p.at) * 3); break;
      case 5: case 8: q = sm((T - p.at) * 2.5); oy = (1 - q) * 1.6; break;
      case 6: { const tt = cl((T - p.at) / .9); q = cl(tt * 5); oy = (1 - bounce(tt)) * 2.4; break; }
      default: q = sm((T - p.at) * 2);
    }
    if (q <= .01) continue;
    const X0 = p.x * sx, Z0 = p.z * sx, y = p.y + oy;
    const X = X0 * cs - Z0 * sn, Z = X0 * sn + Z0 * cs, k = CAM / (Z + CAM) * sc;
    out.push([cx + X * k, cy - y * k, Z, p, q]);
  }
  if (T > 8.5) {
    const qs = sm(T - 8.5);
    for (const s of snow) {
      s.y -= s.v; if (s.y < -1.45) s.y = 1.7;
      const X = s.x * cs - s.z * sn, Z = s.x * sn + s.z * cs, k = CAM / (Z + CAM + 1) * sc;
      out.push([cx + X * k, cy - s.y * k, Z, s, qs]);
    }
  }
  out.sort((a, b) => b[2] - a[2]);                // far -> near

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let curFont = '', curBlur = 0, curComp = '';
  for (const [x, y, z, p, q] of out) {
    const depth = cl(1 - (z + 1.6) / 3.2);
    let ch = '*', size = fs, a = q, blur = 0, glow = false;
    switch (p.k) {
      case 0: ch = CH[Math.min(8, (depth * 6 + p.sd * 3) | 0)]; a = q * (.4 + .6 * depth); break;
      case 1: ch = '#'; a = q * (.5 + .5 * depth); break;
      case 2: ch = 'o'; a = q * (.7 + .3 * Math.sin(now * .004 + p.tw)); glow = true; break;
      case 3: ch = 'O'; size = fs * 1.7 * (1 + (1 - q) * .5); a = q * (.85 + .15 * Math.sin(now * .003 + p.tw)) * (.6 + .4 * depth); blur = 10; glow = true; break;
      case 4: ch = '*'; size = fs * 1.2; a = q * (.2 + .8 * (.5 + .5 * Math.sin(now * .004 + p.tw * 3))); blur = 12; glow = true; break;
      case 5: ch = '*'; size = fs * 1.1; a = q * (.7 + .3 * Math.sin(now * .006 + p.tw)); glow = true; break;
      case 8: ch = '\u2605'; size = fs * 3.2; blur = 18; glow = true; break;
      case 6: ch = p.rib ? '+' : '#%@'[(p.sd * 3) | 0]; a = q * (.55 + .45 * depth); break;
      case 7: ch = p.sd < .5 ? '.' : ','; a = q * .35 * (.5 + .5 * depth); break;
      case 9: ch = p.sd < .5 ? '*' : '.'; a = q * .85; glow = true; break;
    }
    const f = `bold ${size.toFixed(1)}px ${FONT}`;
    if (f !== curFont) { ctx.font = f; curFont = f; }
    const comp = glow ? 'lighter' : 'source-over';
    if (comp !== curComp) { ctx.globalCompositeOperation = comp; curComp = comp; }
    if (blur !== curBlur) { ctx.shadowBlur = blur; curBlur = blur; }
    const col = `${p.r},${p.g},${p.b}`;
    if (blur) ctx.shadowColor = `rgb(${col})`;
    ctx.fillStyle = `rgba(${col},${Math.min(1, a)})`;
    ctx.fillText(ch, x, y);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;

  /* ---- greeting typed in the heading, after the tree is finished ---- */
  const n = reduce ? MSG.length : Math.max(0, Math.min(MSG.length, Math.floor((T - T_MSG) * 16)));
  if (n !== shown) {
    shown = n;
    msgEl.innerHTML = MSG.slice(0, n) + '<span class="rest">' + MSG.slice(n) + '</span>';
  }
}
requestAnimationFrame(frame);
