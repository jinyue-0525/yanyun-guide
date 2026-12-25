// 伪 3D 引擎：地面用 WebGL 透视投影，角色是手绘立牌。视频和互动网页共用。
// 场地坐标以 BOSS 场中心为原点，半径 100，y 朝向镜头；素材在 art.js（tools/pack.mjs 生成）。
const R = 100, RIM = 106, INK = '#2a1c1c', PAPER = '#f6ead2', RED = '#d8402a';
const GOLD = '#ffc93c', GREEN = '#4fe39a', LRED = '#ff5340', SILK = '#e6f7ff';
const BRUSH = "'Ma Shan Zheng','Xingkai SC','STXingkai','Kaiti SC','STKaiti',serif";
const SANS = "'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC',sans-serif";
const ORB = { yaw: 0, zoom: 1 }; // 观众自己转的视角，视频里不动
let c, V = {}, Q = [], OVER = [], POP = [], tagA = 1, impact = 0, hudHp = null;

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ez = x => x * x * (3 - 2 * x);
const pr = (t, a, b) => cl((t - a) / (b - a));
const win = (t, a, b, f = .25) => Math.min(pr(t, a, a + f), 1 - pr(t, b - f, b));
const lerp = (a, b, p) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * p) : a + (b - a) * p;
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const pol = (r, deg, o = [0, 0]) => [o[0] + r * Math.cos(deg * Math.PI / 180), o[1] + r * Math.sin(deg * Math.PI / 180)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function kf(t, ...k) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], ez(pr(t, k[i - 1][0], k[i][0])));
  return k[k.length - 1][1];
}

// ---------- 镜头 ----------
const DIST = 430;
// 让整个场地落进 w×h；pitch 传范围时取能放下的最大俯角
function fit(w, h, { top = 0, bot = 0, pitch = [36, 36], minU = 0 } = {}) {
  let s = w / 222, u, sp, cp, far, nearE;
  for (let k = 0; k < 60; k++) {
    let ok = 0;
    for (let a = pitch[1]; a >= pitch[0]; a -= 2) {
      sp = Math.sin(a * Math.PI / 180); cp = Math.cos(a * Math.PI / 180); u = Math.max(s / 4.9, minU);
      far = s * DIST * RIM * sp / (DIST + RIM * cp); nearE = s * DIST * RIM * sp / (DIST - RIM * cp);
      if (far + nearE + top + bot + 118 * u + 7 * s <= h) { ok = 1; break; }
    }
    if (ok) break; s *= .975;
  }
  const free = Math.max(0, h - (far + nearE + top + bot + 118 * u + 7 * s));
  V = { w, h, s, u, sp, cp, f: s * DIST, cx: w / 2, cy: top + 118 * u + far + free * .55, yaw: 0, tx: 0, ty: 0, zoom: 1, dist: DIST };
}
function P(x, y, z = 0) {
  const a = V.yaw, X = x - V.tx, Y = y - V.ty, xr = X * Math.cos(a) + Y * Math.sin(a), yr = -X * Math.sin(a) + Y * Math.cos(a);
  const D = V.dist - yr * V.cp - z * V.sp, k = V.f / D; return [V.cx + xr * k, V.cy - (z * V.cp - yr * V.sp) * k, V.dist / D * V.zoom];
}
function unP(px, py) {
  const a = (px - V.cx) / V.f, b = (py - V.cy) / V.f, yr = b * V.dist / (V.sp + b * V.cp), xr = a * (V.dist - yr * V.cp), q = V.yaw;
  return [xr * Math.cos(q) - yr * Math.sin(q) + V.tx, xr * Math.sin(q) + yr * Math.cos(q) + V.ty];
}
const depth = p => -(p[0] - V.tx) * Math.sin(V.yaw) + (p[1] - V.ty) * Math.cos(V.yaw);
function camera(o) { const f0 = V.f / V.zoom; Object.assign(V, o); V.f = f0 * V.zoom; }

const spr = (p, f) => Q.push([depth(p), f]);
const over = f => OVER.push(f);
function at(x, y, k, f) { c.save(); c.translate(x, y); c.scale(V.u * k, V.u * k); f(); c.restore(); }
function shape(fill, line, w, f) {
  c.beginPath(); f();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
}
const ell = (x, y, a, b = a, r = 0) => c.ellipse(x, y, a, b, r, 0, 7);

// ---------- 素材 ----------
const IM = {};
const SIZE = { boss1: 232, boss2: 236, pa: 128, pb: 128, ps: 128, ph: 128, pc: 132, pd: 126, cocoon: 128, silkball: 34, turtle: 84, cat: 88, rat: 44, skymirror: 140, coin: 27, goldball: 78 };
const kindOf = k => k.replace(/_.*|\d$/g, '') in SIZE ? k.replace(/_.*|\d$/g, '') : k.replace(/\d$/, '');
async function loadArt() {
  await Promise.all(Object.entries(window.ART || {}).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); IM[k] = i; }));
}
const baseH = k => (IM[k + '_idle'] || IM[k] || IM[k + '1'])?.naturalHeight || 700;
const shade = {};
function silhouette(k) {
  if (!shade[k]) { const i = IM[k], q = shade[k] = document.createElement('canvas'), n = 160 / i.naturalHeight; q.width = i.naturalWidth * n; q.height = 160; const g = q.getContext('2d'); g.drawImage(i, 0, 0, q.width, 160); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0c0610'; g.fillRect(0, 0, q.width, 160); }
  return shade[k];
}
// 画一张立牌：脚底在 (0,0)；o.flip 朝左，o.lift 离地，o.rot 绕身体中心转
function card(k, o = {}) {
  if (Math.cos(V.yaw) < 0) o = { ...o, flip: !o.flip }; // 转到背面时左右对调
  const i = IM[k], kd = kindOf(k), H = SIZE[kd] || 120, n = H / baseH(kd) * (o.k || 1), lift = o.lift || 0;
  if (!o.noShadow) { shape(`rgba(12,6,16,${.42 - Math.min(.25, lift / 300)})`, null, 0, () => ell(0, 0, (o.sw || H * .2), (o.sw || H * .2) * V.sp * .62)); }
  if (!i) { shape(o.c || '#889', INK, 3, () => c.roundRect(-20, -H - lift, 40, H, 18)); return; }
  const w = i.naturalWidth * n, h = i.naturalHeight * n;
  if (!o.noShadow && !lift) { c.save(); c.globalAlpha *= .3; c.transform(o.flip ? -1 : 1, 0, -.62, -.3, 0, 0); c.scale(1, -1); c.drawImage(silhouette(k), -w / 2, -h, w, h); c.restore(); }
  c.save(); c.translate(0, -lift); c.scale(o.flip ? -1 : 1, 1);
  if (o.rot) { c.translate(0, -h * .45); c.rotate(o.rot); c.translate(0, h * .45); }
  const sq = o.sq || 0; c.scale(1 - sq, 1 + sq); if (o.a != null) c.globalAlpha *= o.a;
  c.drawImage(i, -w / 2, -h, w, h); c.restore();
}

// ---------- 地面 ----------
const GN = innerWidth < 700 ? 1024 : 1536, GW = 224, gfx = document.createElement('canvas'), gcv = document.createElement('canvas');
gfx.width = gfx.height = GN; const gc = gfx.getContext('2d'); let gl, U = {}, floorTex = {}, pend = null;
function initGL() {
  gl = gcv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); const p = gl.createProgram();
  for (const [ty, s] of [[gl.VERTEX_SHADER, `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`], [gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;uniform vec2 res,ctr,rot,tgt;uniform float f,dist,sp,cp,rim,gw,glow;uniform vec3 side,lite;uniform sampler2D fl,fx;out vec4 o;
void main(){vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);float a=(q.x-ctr.x)/f,b=(q.y-ctr.y)/f;
float dy=-cp+sp*b,dz=-sp-cp*b,oy=dist*cp,oz=dist*sp;o=vec4(0);if(dz>-.02)return;
float D=-oz/dz;vec2 r=vec2(a*D,oy+dy*D);vec2 w=vec2(r.x*rot.x-r.y*rot.y,r.x*rot.y+r.y*rot.x)+tgt;float d=length(w);
float e=fwidth(d);vec2 uv=w/(2.*rim)+.5;vec3 col=vec3(0);float al=1.-smoothstep(rim-e,rim+e,d);
vec4 t=texture(fl,uv);col=t.rgb*mix(.62,1.18,smoothstep(rim*1.1,0.,d))*lite;
vec2 g=w/gw+.5;vec4 x=texture(fx,g);col=col*(1.-x.a)+x.rgb;col+=(textureLod(fx,g,4.).rgb*.5+textureLod(fx,g,6.).rgb*.75)*glow;
vec4 top=vec4(col,1.)*al;
vec2 wo=vec2(-oy*rot.y,oy*rot.x)+tgt,wd=vec2(a*rot.x-dy*rot.y,a*rot.y+dy*rot.x);float A=dot(wd,wd),B=dot(wo,wd),C=dot(wo,wo)-rim*rim,H=B*B-A*C;
if(H>0.&&al<1.){float T=(-B-sqrt(H))/A,z=oz+dz*T;if(z<.3&&z>-14.){vec2 h=wo+wd*T;float n=atan(h.y,h.x);float k=smoothstep(-14.,0.,z);vec3 s=side*(.25+.75*k)*(.86+.14*step(.5,fract(n*14.)));s=mix(s,side*2.1,smoothstep(-1.6,-1.2,z));s*=mix(.55,1.1,.5+.5*sin(n));top=top+vec4(s,1.)*(1.-al)*smoothstep(-14.,-9.,z);}}
o=top;}`]]) { const s2 = gl.createShader(ty); gl.shaderSource(s2, s); gl.compileShader(s2); if (!gl.getShaderParameter(s2, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s2)); gl.attachShader(p, s2); }
  gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(gl.getAttribLocation(p, 'p')); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
  for (const n of ['res', 'ctr', 'rot', 'tgt', 'f', 'dist', 'sp', 'cp', 'rim', 'gw', 'glow', 'side', 'lite', 'fl', 'fx']) U[n] = gl.getUniformLocation(p, n);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); U.fxT = tex();
}
function tex() { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }
const LOOK = {
  gold: { n: 1, side: [.42, .2, .15], lite: [1.06, .98, .92], fog: '#1a0a0c', mote: ['#ffcf6b', '#ff8a3c'] },
  silk: { n: 2, side: [.27, .23, .46], lite: [.98, .98, 1.08], fog: '#0e0b22', mote: ['#d9d2ff', '#ffffff'] },
  web: { n: 3, side: [.2, .36, .43], lite: [.98, 1.03, 1.05], fog: '#0a1a24', mote: ['#d6f6ff', '#ffffff'] },
};
function floor(kind, side) { pend = { kind, side }; gc.setTransform(1, 0, 0, 1, 0, 0); gc.clearRect(0, 0, GN, GN); if (side) backdrop(kind); }
function cover(i, x, y, w, h, fx = .5, fy = .5) { const k = Math.max(w / i.naturalWidth, h / i.naturalHeight), iw = i.naturalWidth * k, ih = i.naturalHeight * k; c.drawImage(i, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih); }
function backdrop(kind) {
  const L = LOOK[kind], i = IM['bg' + L.n]; c.fillStyle = L.fog; c.fillRect(0, 0, V.w, V.h); if (!i || pend.side) return;
  const m = .07, z = 1 + (V.zoom - 1) * .35, w = V.w * (1 + m * 2) * z, h = V.h * (1 + m * 2) * z; cover(i, (V.w - w) / 2 + V.yaw * V.w * .3 - V.tx * V.s * .3, (V.h - h) / 2 - V.ty * V.s * .15, w, h, .5, 0);
}
function drawGround() {
  const L = LOOK[pend.kind]; if (!gl) initGL(); if (gcv.width !== V.w || gcv.height !== V.h) { gcv.width = V.w; gcv.height = V.h; }
  gl.viewport(0, 0, V.w, V.h); gl.activeTexture(gl.TEXTURE0);
  if (!floorTex[L.n]) { floorTex[L.n] = tex(); let i = IM['floor' + L.n]; if (!i) { i = document.createElement('canvas'); i.width = i.height = 512; const g = i.getContext('2d'); g.fillStyle = ['', '#5b3440', '#3d3a75', '#27566a'][L.n]; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(255,255,255,.2)'; for (const r of [60, 140, 220]) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); }
  gl.bindTexture(gl.TEXTURE_2D, floorTex[L.n]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, U.fxT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gfx); gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(U.fl, 0); gl.uniform1i(U.fx, 1); gl.uniform2f(U.res, V.w, V.h); gl.uniform2f(U.ctr, V.cx, V.cy); gl.uniform2f(U.rot, Math.cos(V.yaw), Math.sin(V.yaw)); gl.uniform2f(U.tgt, V.tx, V.ty);
  for (const [k, v] of Object.entries({ f: V.f, dist: V.dist, sp: V.sp, cp: V.cp, rim: RIM, gw: GW, glow: .62 })) gl.uniform1f(U[k], v); gl.uniform3fv(U.side, L.side); gl.uniform3fv(U.lite, L.lite);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(gcv, 0, 0);
}
function flush(t = 0) {
  if (pend && !pend.side) { backdrop(pend.kind); motes(t, 0); drawGround(); }
  Q.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); Q = [];
  if (pend) { motes(t, 1); vignette(pend.kind); }
  OVER.forEach(f => f()); OVER = []; POP.forEach(f => f()); POP = [];
}
function motes(t, front) { // 空气里的火星 / 丝絮，前景虚化更大
  const L = LOOK[pend.kind]; c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (front ? 16 : 26); i++) {
    const j = i + front * 50, k = (t * (.03 + .05 * rnd(j)) + rnd(j + 9)) % 1, x = (rnd(j + 3) + Math.sin(t * .4 + j) * .025 + V.yaw * (front ? -.5 : .1) + 9) % 1 * V.w, y = (1.05 - k * 1.1) * V.h, r = (front ? 3 + 9 * rnd(j + 5) ** 3 : 1.6 + 1.6 * rnd(j + 5)) * V.u;
    c.globalAlpha = Math.sin(k * Math.PI) * (front ? .5 - r / V.u * .032 : .55); c.fillStyle = L.mote[i % 2]; c.beginPath(); c.ellipse(x, y, r, r, 0, 0, 7); c.fill();
  }
  c.restore();
}
const vig = {};
function vignette(kind) {
  const k = [kind, V.w, V.h].join(); let q = vig[k];
  if (!q) { q = vig[k] = document.createElement('canvas'); q.width = V.w; q.height = V.h; const g = q.getContext('2d'), r = g.createRadialGradient(V.w / 2, V.h * .5, V.h * .42, V.w / 2, V.h * .5, Math.hypot(V.w, V.h) * .56); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, LOOK[kind].fog + 'd0'); g.fillStyle = r; g.fillRect(0, 0, V.w, V.h); }
  c.drawImage(q, 0, 0);
}

// ---------- 地面提示 ----------
function ground(f, a = 1) { if (a <= 0) return; const keep = c; c = gc; c.save(); c.setTransform(GN / GW, 0, 0, GN / GW, GN / 2, GN / 2); c.globalAlpha = Math.min(1, a); f(); c.restore(); c = keep; }
function zone(col, f, a = 1, lw = 1.1) {
  ground(() => { c.beginPath(); f(); const k = c.globalAlpha; c.globalAlpha = k * .3; c.fillStyle = col; c.fill('evenodd'); c.globalAlpha = k; c.strokeStyle = col; c.lineWidth = lw; c.stroke(); c.globalAlpha = k * .8; c.strokeStyle = '#fffbe8'; c.lineWidth = lw * .32; c.stroke(); }, a);
}
const disk = (x, y, r, col, a) => zone(col, () => ell(x, y, r), a);
const ringZ = (x, y, r0, r1, col, a) => zone(col, () => { ell(x, y, r1); c.closePath(); c.moveTo(x + r0, y); ell(x, y, r0); }, a);
const sector = (x, y, r, a0, a1, col, a) => zone(col, () => { c.moveTo(x, y); c.arc(x, y, r, a0 * Math.PI / 180, a1 * Math.PI / 180); c.closePath(); }, a);
function warn(t, t0, t1, f) {
  if (t < t0 || t > t1 + .45) return;
  if (t < t1) f(GOLD, .4 + .5 * pr(t, t0, t1) + (t > t1 - .5 ? .15 * Math.sin(t * 30) : 0)); else f('#fff3c0', 1 - pr(t, t1, t1 + .45));
}
function line(a, b, w, col, al = 1, dash) { ground(() => { c.lineCap = dash ? 'butt' : 'round'; if (dash) { c.setLineDash(dash[0]); c.lineDashOffset = dash[1] || 0; } c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }, al); }
function beam(a, b, w, col, al = 1) { // 贴地光 + 离地的立体光束
  line(a, b, w * 2.4, col, al * .35); line(a, b, w, col, al * .8);
  spr(lerp(a, b, .5), () => { const [x0, y0, k0] = P(...a), [x1, y1, k1] = P(...b), h = 46 * V.u; c.save(); c.globalCompositeOperation = 'lighter'; for (const [m, cc, q] of [[3.2, col, .22], [1.5, col, .6], [.55, '#fffdf0', .95]]) { c.globalAlpha = al * q; const n = Math.max(1, w * V.s * m * .4), d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d; shape(cc, null, 0, () => { c.moveTo(x0 + nx * n * k0 * .5, y0 - h * k0 + ny * n * k0 * .5); c.lineTo(x1 + nx * n * k1 * .5, y1 - h * k1 + ny * n * k1 * .5); c.lineTo(x1 - nx * n * k1 * .5, y1 - h * k1 - ny * n * k1 * .5); c.lineTo(x0 - nx * n * k0 * .5, y0 - h * k0 - ny * n * k0 * .5); }); } c.restore(); });
}
function arrow(a, b, w, col, al = 1, t = 0) { // 流动的箭羽
  const d = dist(a, b) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], g = w * 3.4; line(a, b, w * 1.9, col, al * .3);
  ground(() => { c.fillStyle = col; for (let s = (t * 22) % g; s < d; s += g) { const e = s > d - g ? 1.5 : 1, m = [a[0] + u[0] * s, a[1] + u[1] * s], n = w * 1.05 * e; c.globalAlpha = al * Math.min(1, s / g, 1); c.beginPath(); c.moveTo(m[0] + u[0] * n * 1.3, m[1] + u[1] * n * 1.3); c.lineTo(m[0] - u[1] * n - u[0] * n * .7, m[1] + u[0] * n - u[1] * n * .7); c.lineTo(m[0] - u[0] * n * .1, m[1] - u[1] * n * .1); c.lineTo(m[0] + u[1] * n - u[0] * n * .7, m[1] - u[0] * n - u[1] * n * .7); c.fill(); } }, al);
}
function route(pts, col, t, al = 1) { for (let i = 1; i < pts.length; i++) arrow(pts[i - 1], pts[i], 2.6, col, al, t); }
function pathPos(pts, p) {
  const L = pts.slice(1).map((q, i) => dist(q, pts[i])); let d = cl(p) * L.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) { if (d <= L[i]) return lerp(pts[i], pts[i + 1], d / (L[i] || 1)); d -= L[i]; } return pts[pts.length - 1];
}
// 光路 / 货路：碰到铜镜反射，碰到目标结束
const mdir = (a, b, d) => { const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]], m = Math.hypot(...u), n = Math.hypot(...v); return Math.atan2(u[1] / m + v[1] / n, u[0] / m + v[0] / n) * 180 / Math.PI; };
function trace(o, d, ms, goals) {
  const pts = [o]; let last = null, hits = 0;
  for (let k = 0; k < 5; k++) {
    let best = 1e9, bm = null, bg = null;
    for (const m of ms) if (m !== last) {
      const e = pol(1, m.a), det = d[0] * -e[1] + d[1] * e[0]; if (Math.abs(det) < 1e-6) continue;
      const w = [m.x - o[0], m.y - o[1]], s = (w[0] * -e[1] + w[1] * e[0]) / det, q = (d[0] * w[1] - d[1] * w[0]) / det;
      if (s > .5 && Math.abs(q) < 15 && s < best) { best = s; bm = m; }
    }
    for (const g of goals) { const w = [g[0] - o[0], g[1] - o[1]], s = w[0] * d[0] + w[1] * d[1], off = Math.abs(w[0] * d[1] - w[1] * d[0]); if (s > 5 && off < 9 && s < best) { best = s; bg = g; bm = null; } }
    if (bg) { pts.push(bg); return { pts, goal: bg, hits }; }
    if (!bm) { let s = 0; while (Math.hypot(o[0] + d[0] * (s + 1), o[1] + d[1] * (s + 1)) < 97 && s < 220) s++; pts.push([o[0] + d[0] * s, o[1] + d[1] * s]); return { pts, goal: null, hits }; }
    o = [o[0] + d[0] * best, o[1] + d[1] * best]; pts.push(o); hits++;
    const e = pol(1, bm.a), k2 = 2 * (d[0] * e[0] + d[1] * e[1]); d = [k2 * e[0] - d[0], k2 * e[1] - d[1]]; last = bm;
  }
  return { pts, goal: null, hits };
}

// ---------- 角色 ----------
const CA = '#ff8a3c', CB = '#5aa9ff', CS = '#3fd6bd', CH = '#8fe08a';
const COLS = ['#c9b79c', '#b6a4d6', '#c9b79c', '#b6a4d6', '#c9b79c', '#b6a4d6', '#c9b79c', '#b6a4d6'];
const CHAR = { [CA]: 'pa', [CB]: 'pb', [CS]: 'ps', [CH]: 'ph', [COLS[0]]: 'pc', [COLS[1]]: 'pd' };
function person(o) {
  const k = CHAR[o.c] || 'pc', t = o.ph || 0, fr = Math.floor(t * 11); let pose = 'idle', q = {};
  if (o.hurt && IM[k + '_hurt']) pose = 'hurt'; else if (o.parry) pose = 'guard'; else if (o.atk) { pose = Math.floor(o.atk * 5) % 2 ? 'atk' : 'guard'; q.sq = Math.floor(o.atk * 5) % 2 ? .04 : -.03; }
  else if (o.roll) { pose = 'run2'; q = { rot: o.roll, k: .86 }; } else if (o.run > .12) { pose = 'run' + (Math.floor(t * (o.run < .6 ? 6 : 11)) % 4 + 1); q.lift = Math.abs(Math.sin(fr * 1.57)) * 3; } else q.sq = Math.sin(Math.floor(t * 12) / 12 * 2.6) * .012;
  if (!IM[k + '_' + pose]) pose = 'idle';
  card(`${k}_${pose}`, { flip: o.face < 0, c: o.c, rot: o.tilt, a: o.a, ...q, lift: (o.lift || 0) + (q.lift || 0) });
}
function who(fn, t, o = {}) {
  const p = fn(t), q = fn(t - .06), dx = p[0] - q[0], [x, y, k] = P(...p), run = o.run ?? cl(dist(p, q) / 1.2);
  spr(p, () => at(x, y, k, () => person({ ...o, run, ph: t + rnd((o.i || 0) + 3) * .7, face: o.face || (Math.abs(dx) > .05 ? Math.sign(dx) : p[0] > (o.look ?? 0) ? -1 : 1) })));
  if (o.silk) spr([p[0], p[1] + .1], () => at(x, y, k, () => { const s = (o.face || (p[0] > 0 ? -1 : 1)) * (Math.cos(V.yaw) < 0 ? -1 : 1); glowDot(s * 34, -62 + Math.sin(t * 4) * 3, 30, 'rgba(190,240,255,.5)'); if (IM.silkball) { c.translate(s * 34, -46 + Math.sin(t * 4) * 3); card('silkball', { noShadow: 1 }); } }));
  if (o.name) tag(p, o.name, o.tag || o.c, o.th || 150 + (o.lift || 0));
  return p;
}
function glowDot(x, y, r, col) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
const crowd = (list, t, fn, o = {}) => list.forEach((q, i) => who(s => fn(s, q, i), t, { c: i === 3 ? CH : COLS[i % 8], i, ...(typeof o === 'function' ? o(i) : o) }));
function boss(k, p, t, o, name, col) {
  const [x, y, z] = P(...p), hit = impact > 0 && !o.name0, dash = o.tilt, pose = dash || (hit && k === 'boss1') ? (k === 'boss1' ? 'strike' : 'dash') : o.cast ? 'cast' : 'idle', fl = k === 'boss2' ? 14 + Math.sin(t * 2.2) * 5 : 0;
  spr(p, () => at(x, y, z, () => { glowDot(0, -110, 190, k === 'boss1' ? 'rgba(255,140,50,.20)' : 'rgba(190,190,255,.20)'); card(`${k}_${pose}`, { flip: (o.face ?? (p[0] > 25 ? -1 : 1)) < 0, lift: fl, sw: 46, sq: Math.sin(Math.floor(t * 12) / 12 * 2.2) * .012 + (hit ? .03 : 0), c: col });
    if (o.shield > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55 + .15 * Math.sin(t * 8); shape('rgba(255,200,80,.22)', GOLD, 5, () => ell(0, -116, 104, 134)); shape(null, '#fff6d0', 3, () => c.ellipse(0, -116, 90, 118, 0, 3.5, 4.6)); c.restore(); } }));
}
const miaosuan = (p, t, o = {}) => boss('boss1', p, t, o, '妙算', '#ff7a4a');
const wuming = (p, t, o = {}) => boss('boss2', p, t, o, '温无名', '#b79cff');

// ---------- 物件 ----------
function prop(k, p, o = {}) { const [x, y, z] = P(...p); spr(p, () => at(x, y, z, () => { o.pre?.(); card(k, o); o.post?.(); })); }
function bronze(x, y, a, o = {}) { // 可旋转铜镜：贴图立板
  const w = 13, e = pol(w, a), z0 = 2, z1 = 28 * V.u * 4.9 / V.s, th = pol(1.6, a + 90);
  spr([x, y], () => {
    const [sx, sy, k] = P(x, y); shape('rgba(12,6,16,.4)', null, 0, () => ell(sx, sy, w * V.s * k, w * V.s * k * .3));
    const q = (m, z, s = 0) => P(x + e[0] * m + th[0] * s, y + e[1] * m + th[1] * s, z), front = depth([x + th[0], y + th[1]]) > depth([x, y]) ? 1 : -1;
    shape('#4a2c14', null, 0, () => { for (const [m, z, s] of [[-1, z0, -front], [1, z0, -front], [1, z1, -front], [-1, z1, -front]]) c.lineTo(...q(m, z, s).slice(0, 2)); });
    for (const m of [-1, 1]) shape('#7a4b1f', null, 0, () => { for (const [z, s] of [[z0, -front], [z0, front], [z1, front], [z1, -front]]) c.lineTo(...q(m, z, s).slice(0, 2)); });
    const N = 14, im = IM.bronze; for (let i = 0; i < N; i++) { const m0 = i / N * 2 - 1, m1 = (i + 1) / N * 2 - 1, A = q(m0, z0, front), B = q(m1, z0, front), C = q(m0, z1, front), dx = B[0] - A[0]; if (!im) { shape('#9fe0e6', '#c08a3c', 1, () => { c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); const E = q(m1, z1, front); c.lineTo(E[0], E[1]); c.lineTo(C[0], C[1]); }); continue; } const fl = dx < 0, sw = im.naturalWidth / N, si = fl ? N - 1 - i : i; c.save(); c.transform(dx / sw, (B[1] - A[1]) / sw, 0, (A[1] - C[1]) / im.naturalHeight, C[0], C[1]); c.drawImage(im, si * sw, 0, sw, im.naturalHeight, 0, 0, sw + 1.2 / Math.max(.01, Math.abs(dx / sw)), im.naturalHeight); c.restore(); }
    if (o.hot) { const [mx, my, mk] = P(x, y, z1 * .5); at(mx, my, mk, () => glowDot(0, 0, 110, 'rgba(255,220,120,.85)')); }
  });
  if (o.name) tag([x, y], o.name, '#e0a458', 158);
}
function skyMirror(p, t, o = {}) {
  prop(o.sealed ? 'skymirror_sealed' : 'skymirror', p, { sw: 34, pre: () => o.glow && glowDot(0, -80, 112, `rgba(130,240,255,${.55 * o.glow})`), post: () => { if (o.inside) { c.save(); c.beginPath(); ell(0, -80, 33, 37); c.clip(); c.globalAlpha = .9; c.translate(0, -46); c.scale(.52, .52); person({ c: o.inside, ph: t }); c.restore(); } } });
  if (o.name) tag(p, o.name, o.sealed ? '#b9b2a8' : '#7fe6f0', p[1] < -60 ? -26 : 158);
}
const SKY = [[0, -90], [90, 0], [0, 90], [-90, 0]];
const skies = (t, o = {}) => SKY.forEach((p, i) => skyMirror(p, t, typeof o === 'function' ? o(i) : o));
function turtle(p, t, o = {}) { prop('turtle', p, { flip: p[0] > 0, sw: 40, sq: Math.sin(t * 2 + p[0]) * .015 }); if (o.name) tag(p, o.name, o.on ? '#ffd257' : '#cfe08a', 106); }
function cat(p, t, o = {}) { prop('cat' + (Math.floor(t * 9) % 2 + 1), p, { flip: o.face < 0, lift: Math.floor(t * 9) % 2 * 4, sw: 46 }); puffs(p, t, o.face || 1); if (o.name) tag(p, o.name, '#ffb15c', 112); }
function rat(p, t, f = 1, a = 1) { prop('rat' + (Math.floor(t * 12 + p[1]) % 2 + 1), p, { flip: f < 0, a, sw: 20 }); }
function puffs(p, t, f) { for (let i = 0; i < 3; i++) { const k = (t * 1.8 + i / 3) % 1, [x, y, z] = P(p[0] - f * (8 + k * 12), p[1]); spr(p, () => at(x, y, z, () => { c.globalAlpha = .55 * (1 - k); shape('#f3e6d3', null, 0, () => ell(0, -8 - k * 14, 6 + k * 12)); })); } }
function cocoon(p, t, o = {}) { const j = o.hit ? Math.sin(t * 50) * 4 : 0, [x, y, z] = P(...p); spr(p, () => at(x + j * V.u, y, z * (o.k ?? 1), () => { glowDot(0, -62, 92, 'rgba(210,225,255,.28)'); card('cocoon', { sw: 30, sq: o.hit ? Math.sin(t * 40) * .03 : 0 }); })); if (o.name) tag(p, o.name, o.tag || '#dfe7ff', o.th || 148); if (o.hp != null) bar(p, 146, o.hp); }
function web(p, r = 13, a = 1) {
  ground(() => { c.translate(...p); c.rotate(p[0]); c.fillStyle = 'rgba(170,230,255,.28)'; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(...pol(r, i * 40)); c.fill(); c.strokeStyle = SILK; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { c.lineWidth = .7; c.beginPath(); c.moveTo(0, 0); c.lineTo(...pol(r * 1.12, i * 40)); c.stroke(); } for (const k of [.3, .55, .8, 1]) { c.lineWidth = .55; c.beginPath(); c.moveTo(...pol(r * k, 0)); for (let i = 1; i <= 9; i++) { const m = pol(r * k * .84, i * 40 - 20), e = pol(r * k, i * 40); c.quadraticCurveTo(...m, ...e); } c.stroke(); } }, a);
}
function silkLine(a, b, state = 1, t = 0) { // 1 绷直 0 松弛 -1 断
  spr(depth(a) > depth(b) ? a : b, () => { const [x0, y0, k0] = P(...a), [x1, y1, k1] = P(...b), h = 58 * V.u; c.save(); if (state < 0) c.setLineDash([7 * V.u, 15 * V.u]); for (let i = -1; i < 2; i++) { const o = i * 7 * V.u; for (const [w, col] of [[9, 'rgba(150,225,255,.28)'], [2.6, state < 0 ? '#ff9a8a' : '#fff']]) shape(null, col, w * V.u, () => { c.moveTo(x0, y0 - h * k0); c.quadraticCurveTo((x0 + x1) / 2, (y0 - h * k0 + y1 - h * k1) / 2 + o + (state === 0 ? 54 * V.u : Math.sin(t * 22 + i * 2) * 1.6 * V.u), x1, y1 - h * k1); }); } c.restore(); });
  if (state > 0) line(a, b, 1.6, SILK, .35);
}
function coin(x, y, k = 1, spin = 0) { const w = Math.max(.16, Math.abs(Math.cos(spin))); at(x, y, k, () => { c.scale(w, 1); c.translate(0, 13); card('coin', { noShadow: 1 }); }); }
function coins(p, t, t0, n = 8, end = 1e9, rad = 15) {
  if (t < t0 || t > end) return;
  for (let i = 0; i < n * 1.6; i++) { const q = pol(rad * (.3 + .8 * rnd(i + p[0])), i * 137), k = pr(t, t0, t0 + .55 + .3 * rnd(i)), g = [p[0] + q[0] * k, p[1] + q[1] * k], [x, y, z] = P(...g); spr(g, () => coin(x, y - (8 + Math.sin(k * Math.PI) * (70 + 70 * rnd(i + 2))) * V.u * z, z, k < 1 ? t * 14 + i : i * .4)); }
  const [x, y, z] = P(...p); over(() => at(x, y, z, () => glowDot(0, -20, 90, 'rgba(255,200,70,.35)')));
}
function toss(a, b, t, t0, n, gap = .12) { for (let i = 0; i < n; i++) { const k = pr(t, t0 + i * gap, t0 + i * gap + .5); if (k > 0 && k < 1) { const [x, y, z] = P(...lerp(a, b, k)); over(() => coin(x, y - (56 + Math.sin(k * Math.PI) * 70) * V.u, z, t * 14)); } } }
function lob(a, b, t, t0, d = .7) { const k = pr(t, t0, t0 + d); if (k > 0 && k < 1) for (let j = 3; j >= 0; j--) { const m = cl(k - j * .04), [x, y, z] = P(...lerp(a, b, m)); over(() => at(x, y - (56 * (1 - m) + Math.sin(m * Math.PI) * 90) * V.u, z, () => { c.globalAlpha = 1 - j * .27; glowDot(0, 0, 34, 'rgba(190,240,255,.6)'); c.translate(0, 17); card('silkball', { noShadow: 1 }); })); } }
function burst(p, t, t0, col = '#fff', r = 80, h = 62) { // 手绘感命中：尖刺星芒 + 弧光 + 烟团，按 12 帧走
  const k = pr(Math.floor(t * 15) / 15 + .034, t0, t0 + .5); if (k <= 0 || k >= 1 || t < t0) return; const [x, y, z] = P(...p);
  over(() => at(x, y - h * V.u * z, z, () => {
    for (let i = 0; i < 7; i++) { const a = i * .9 + p[0], d = r * (.35 + k * .75); c.globalAlpha = .75 * (1 - k); shape('#fff6e6', null, 0, () => ell(Math.cos(a) * d, Math.sin(a) * d * .6 + 14, 17 * (1 - k) + 4)); }
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k * .6; glowDot(0, 0, r * 1.5 * (1 - k * .5), 'rgba(255,240,200,.5)');
    for (const [q, cc] of [[1, col], [.55, '#fff']]) shape(cc, null, 0, () => { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + p[0], d = (i % 2 ? .16 : .75 + .5 * rnd(i + p[1])) * r * q * (i % 2 ? 1 - k : 1.05 - k * .25) * (.55 + k * .5) * (k > .45 ? 1 - (k - .45) * 1.6 : 1); c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); });
    shape(null, col, 9 * (1 - k), () => c.ellipse(0, 0, r * (.5 + k * .7), r * (.3 + k * .42), -.3, -2.6 + k, .3 + k)); c.restore();
  }));
}
function qi(o, t, n = 6, len = 70) { // 剑气：贴地月牙
  for (let i = 0; i < n; i++) { const m = t * .55 + rnd(i), k = m % 1, a = i * 360 / n + 20 + Math.floor(m) * 37, p = pol(12 + len * k, a, o); if (Math.hypot(...p) > 94) continue; const [x, y, z] = P(...p), q = P(...pol(18 + len * k, a, o)), r = Math.atan2(q[1] - y, q[0] - x);
    line(p, pol(6, a, p), 4, LRED, .5 * Math.sin(k * 3.14)); spr(p, () => at(x, y - 30 * V.u, z, () => { c.rotate(r); c.globalAlpha = Math.sin(k * 3.14); for (const [s, cc] of [[1, LRED], [.62, '#fff1ea']]) shape(cc, null, 0, () => { c.moveTo(-8 * s, -34 * s); c.quadraticCurveTo(26 * s, 0, -8 * s, 34 * s); c.quadraticCurveTo(8 * s, 0, -8 * s, -34 * s); }); })); }
}

// ---------- 文字 ----------
function tag(p, s, col = '#fff', h = 150, big = 0) {
  const [x, y, z] = P(...p); if (col === INK) col = '#fff';
  if (tagA > .02) over(() => { c.globalAlpha = tagA; const n = Math.max((big ? 30 : 25) * V.u * Math.sqrt(z), V.tm || 0), yy = y - h * V.u * z; c.font = `700 ${n}px ${SANS}`; const w = c.measureText(s).width, r = n * .22; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const x0 = x - (w - r * 3.4) / 2; c.strokeStyle = 'rgba(24,12,18,.82)'; c.lineWidth = n * .3; c.strokeText(s, x0, yy); shape(col, 'rgba(24,12,18,.82)', n * .13, () => ell(x0 - r * 2.2, yy, r)); c.fillStyle = big ? col : '#fff'; c.fillText(s, x0, yy); c.textBaseline = 'alphabetic'; c.globalAlpha = 1; });
}
function pop(p, t, t0, s, col = '#fff', h = 150, size = 78) {
  const k = t - t0; if (k < 0 || k > 1.25) return; const [x, y, z] = P(...p), q = k < .14 ? 1.9 - k / .14 * .9 : 1 + .05 * Math.exp(-(k - .14) * 9) * Math.sin(k * 40);
  POP.push(() => at(x, y - (h + 44 + k * 16) * V.u * z, q, () => { c.rotate(-.05); c.globalAlpha = 1 - pr(k, .9, 1.25); c.font = `${size}px ${BRUSH}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#2a1218'; c.lineWidth = 13; c.strokeText(s, 0, 0); c.fillStyle = col; c.fillText(s, 0, 0); }));
}
function bar(p, h, v, col = LRED) { const [x, y, z] = P(...p); over(() => at(x, y - h * V.u * z, 1, () => { shape('rgba(24,12,18,.85)', null, 0, () => c.roundRect(-44, -6, 88, 12, 6)); if (v > .01) shape(col, null, 0, () => c.roundRect(-41, -3, 82 * cl(v), 6, 3)); })); }
const teamHp = v => hudHp = v;
