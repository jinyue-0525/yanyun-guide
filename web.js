// 互动网页：横屏全屏、可转视角、先看演示再上手。画面由 engine/scenes/play 提供。
{
const $ = i => document.getElementById(i), app = $('app'), cv = $('cv'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
c = cv.getContext('2d');
let sc, mode = 'demo', t = 0, ended = false, sim, live = true, over1 = false, last = 0, sayKey = '', W = 0, H = 0, rot = false, res = Math.min(devicePixelRatio || 1, 2), slow = 0;
let mute = localStorage.mute === '1'; const did = new Set(JSON.parse(localStorage.did || '[]'));
const view = { yaw: 0, pitch: 40, zoom: 1 }, eye = { ...view };
const bold = s => s.split('*').map((p, i) => i % 2 ? `<b>${p}</b>` : p).join('');

// ---------- 横屏 ----------
function layout() { // 手机竖着拿时把整个界面转 90 度，方向锁定也能横着看
  const w = innerWidth, h = innerHeight; rot = touch && h > w; W = rot ? h : w; H = rot ? w : h;
  app.style.width = W + 'px'; app.style.height = H + 'px'; app.style.transform = rot ? `translateX(${w}px) rotate(90deg)` : ''; document.documentElement.classList.toggle('rot', rot);
  document.documentElement.classList.toggle('embed', touch && window.top !== window && !document.fullscreenElement); // 魔搭把网页嵌在它的页面里，右侧有浮标；全屏后浮标消失
}
addEventListener('resize', layout); document.addEventListener('fullscreenchange', layout); layout();
const local = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];

// ---------- 镜头 ----------
function look() {
  const w = Math.round(W * res), h = Math.round(H * res); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; for (const k in vig) delete vig[k]; }
  for (const k in view) eye[k] += (view[k] - eye[k]) * .22; ORB.yaw = eye.yaw; ORB.zoom = eye.zoom;
  const D = 330, a = (sc.side ? 40 : eye.pitch) * Math.PI / 180, sp = Math.sin(a), cp = Math.cos(a), top = 6 * res, bot = Math.min(56, H * .1) * res, A = D * RIM * sp / (D + RIM * cp), B = D * RIM * sp / (D - RIM * cp);
  const s = Math.min(w / 226, (h - top - bot) / (A + B + 118 / 4.6 + 7)), u = Math.max(s / 4.6, .44 * res), free = Math.max(0, h - top - bot - s * (A + B + 7) - 118 * u);
  V = { w, h, s, u, sp, cp, f: s * D, cx: w / 2, cy: top + 118 * u + A * s + free * .5, yaw: 0, tx: 0, ty: 0, zoom: 1, dist: D, tu: .3 * res, tm: 12.5 * res };
}
backdrop = kind => { // 背景左右镜像接成一圈，跟着视角转
  const L = LOOK[kind], i = IM['bg' + L.n]; c.fillStyle = L.fog; c.fillRect(0, 0, V.w, V.h); if (pend.side) return;
  const h = Math.max(V.h * 1.16, V.w * 1.1 / i.naturalWidth * i.naturalHeight) * (1 + (V.zoom - 1) * .3), w = h * i.naturalWidth / i.naturalHeight, y = -(eye.pitch - 24) / 46 * (h - V.h) * .5, x0 = (V.w - w) / 2 + V.yaw * w / Math.PI - V.tx * V.s * .3;
  for (let n = Math.floor(-x0 / w); x0 + n * w < V.w; n++) { c.save(); c.translate(x0 + n * w, y); if (n & 1) { c.translate(w, 0); c.scale(-1, 1); } c.drawImage(i, 0, 0, w + 1, h); c.restore(); }
};

// ---------- 声音 ----------
const vo = new Audio(); let ac, bus, fired = new Set();
function hit(f0, f1, d, g, ty = 'sine', at = 0) { const n = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + d); v.gain.setValueAtTime(g, n); v.gain.exponentialRampToValueAtTime(.0008, n + d); o.connect(v).connect(bus); o.start(n); o.stop(n + d); }
function sfx(s) {
  if (mute || !ac) return;
  if (/金币/.test(s)) for (let i = 0; i < 5; i++) hit(2300 + rnd(i) * 1500, 2300 + rnd(i) * 1500, .22, .12, 'sine', i * .055);
  else if (/卸势|格|挡住/.test(s)) [1180, 1890, 2760, 3910].forEach((f, i) => hit(f, f, .45 - i * .07, .18 - i * .03));
  else if (/破/.test(s)) { hit(170, 40, .7, .8); [1180, 1890, 2760].forEach(f => hit(f, f, .4, .13)); }
  else if (/80|吃一个|不通|翻车|中了|进圈|漏了|飞出|滑出|团灭|追上|太远|空圈/.test(s)) { hit(330, 110, .4, .3, 'triangle'); hit(160, 48, .4, .5); }
  else [587, 740, 880, 1175].forEach((f, i) => hit(f, f, .5, .14, 'sine', i * .07));
}
const pop0 = pop; pop = (p, now, t0, s, ...a) => { const k = s + t0.toFixed(2); if (now >= t0 && now < t0 + .12 && !fired.has(k)) { fired.add(k); sfx(s); } pop0(p, now, t0, s, ...a); };
const src = i => `voice/${sc.id}_${i}.mp3`, talk = i => { vo.src = src(i); vo.muted = mute; vo.play().catch(() => {}); };
function icon() { document.querySelector('.on').style.display = mute ? 'none' : ''; document.querySelector('.off').style.display = mute ? '' : 'none'; }
$('sound').onclick = () => { mute = !mute; localStorage.mute = mute ? '1' : '0'; vo.muted = mute; icon(); }; icon();

// ---------- 关卡 ----------
function menu() { document.querySelectorAll('.grid').forEach((g, b) => g.innerHTML = SCENES.filter(s => s.boss === b + 1).map(s => `<button data-id="${s.id}" class="${did.has(s.id) ? 'did' : ''}" aria-current="${s === sc}">${s.name}</button>`).join('')); }
function pick(id, m = 'demo') {
  sc = SCENES.find(s => s.id === id) || SCENES[0]; mode = PLAY[sc.id] ? m : 'demo'; document.documentElement.dataset.boss = sc.boss; $('name').textContent = sc.name; history.replaceState(null, '', '#' + sc.id); start();
}
const next = () => pick(SCENES[(SCENES.indexOf(sc) + 1) % SCENES.length].id);
function acts(list) { // [文字, 动作, {go 提示, press 按下即触发}]，第一个是主按钮
  $('act').textContent = ''; list.slice().reverse().forEach(([s, f, o = {}], i) => { const b = document.createElement('button'), main = i === list.length - 1; b.textContent = s; if (main) b.className = 'main' + (s.length > 3 ? ' long' : '') + (o.go ? ' go' : ''); if (o.press) b.onpointerdown = e => { e.preventDefault(); f(); }; else b.onclick = f; $('act').append(b); });
}
function finish() { did.add(sc.id); localStorage.did = JSON.stringify([...did]); }
function start() {
  t = 0; ended = false; over1 = false; sayKey = ''; last = 0; fired = new Set(); drag = null; touched = false; pts.clear(); stick(0, 0); vo.pause(); $('mode').hidden = !PLAY[sc.id];
  document.querySelectorAll('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); $('seek').hidden = $('pips').hidden = mode !== 'demo'; $('stick').hidden = true; live = true;
  if (mode === 'demo') { sim = null; $('pips').innerHTML = sc.steps.map(() => '<i></i>').join(''); acts([PLAY[sc.id] ? ['自己试', () => { mode = 'play'; start(); }] : ['下一个', next]]); return; }
  sim = PLAY[sc.id]();
  if (sim.keys) { $('stick').hidden = false; live = false; acts([['开始', () => { live = true; acts(sim.btns ? [[sim.btns[0][0], sim.btns[0][1], { press: 1 }], ['重来', start]] : [['重来', start]]); }, { go: 1 }]]); }
  else acts([...sim.btns.map(b => [b[0], () => { touched = true; b[1](); }]), ['重来', start]]);
}
const won = () => sim.res > 0 || sim.got || sim.n >= sim.need || (sim.done && sim.res?.[0] === 'ok');

function demo(dt) {
  const st = sc.steps, i = st.findLastIndex(s => t >= s[0]), a = st[i][0], b = st[i + 1]?.[0] ?? sc.dur;
  if (sayKey !== i) { sayKey = i; $('say').className = ''; $('say').innerHTML = bold(st[i][1]); talk(i); }
  if (!ended) { t += dt * Math.min(1, (b - a) / ((VOICE[`${sc.id}_${i}`] || 0) + .4)); if (t >= sc.dur) { t = sc.dur - .01; ended = true; if (!PLAY[sc.id]) finish(); acts([PLAY[sc.id] ? ['轮到你了', () => { mode = 'play'; start(); }, { go: 1 }] : ['下一个', next, { go: 1 }], ['再看一遍', start]]); } } // 解说比动作长时，动作放慢等它
  [...$('pips').children].forEach((p, j) => p.style.setProperty('--k', j < i ? 1 : j > i ? 0 : pr(t, a, b - .02))); drawScene(sc, t, calm);
}
function play(dt) {
  if (sim.keys && live) { const kx = (keys.ArrowRight || keys.d || 0) - (keys.ArrowLeft || keys.a || 0) + joy[0], ky = (keys.ArrowDown || keys.s || 0) - (keys.ArrowUp || keys.w || 0) + joy[1], n = Math.hypot(kx, ky), q = eye.yaw; if (n > .2) { sim.keys((kx * Math.cos(q) - ky * Math.sin(q)) / n, (kx * Math.sin(q) + ky * Math.cos(q)) / n); moved = true; } else if (moved) { moved = false; sim.to = null; } }
  hudHp = null; impact = 0; camera({ yaw: eye.yaw, zoom: eye.zoom }); floor(sc.floor); step(sim, live ? dt || .001 : 1e-6); flush(sim.t);
  const [k, s] = live || !sim.keys ? sim.msg() : ['', sim.hint], wait = !sim.keys && sim.t < 5 && k !== 'ok' && !touched, m = wait ? ['', sim.hint] : [k, s]; if (sayKey !== m.join()) { sayKey = m.join(); $('say').className = m[0]; $('say').textContent = m[1]; }
  if (!over1 && won()) { over1 = true; finish(); setTimeout(() => sfx('过关'), 350); acts([['下一个', next, { go: 1 }], ['再练一次', start]]); }
  if (!over1 && sim.keys && sim.res < 0) { over1 = true; acts([['再来一次', start, { go: 1 }], ['看演示', () => { mode = 'demo'; start(); }]]); }
}
function loop(now) {
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
  if (dt) { slow = slow * .97 + dt * .03; if (slow > .03 && res > 1) { res = Math.max(1, res - .25); slow = .016; } } // 帧率低于 33 就降一档清晰度
  if ($('sheet').hidden) {
    look(); if (mode === 'demo') demo(dt); else play(dt); $('view').hidden = sc.side || (Math.abs(view.yaw) < .05 && Math.abs(view.pitch - 40) < 2 && Math.abs(view.zoom - 1) < .03);
    if (hudHp != null) { const w = Math.min(220, W * .24) * res, x = (V.w - w) / 2, y = 20 * res, h = 12 * res; shape('rgba(20,9,14,.8)', '#fff6e4', 1.5 * res, () => c.roundRect(x, y, w, h, h / 2)); if (hudHp > .02) shape(hudHp < .5 ? LRED : '#4fcf6b', null, 0, () => c.roundRect(x + 3 * res, y + 3 * res, (w - 6 * res) * hudHp, h - 6 * res, h / 2)); }
  }
  requestAnimationFrame(loop);
}

// ---------- 操作：拖人物或镜子 = 摆位，拖空地 = 转视角，双指或滚轮 = 缩放 ----------
const pts = new Map(), keys = {}, joy = [0, 0]; let drag = null, pinch = 0, travel = 0, touched = false, moved = false;
const grab = p => { const [x, y] = [p[0] * res, p[1] * res], g = unP(x, y), body = unP(x, y + 45 * V.u); return sim.mirrors ? sim.pick(g) || sim.pick(body) : sim.pick(body) || sim.pick(g); };
cv.onpointerdown = e => { const p = local(e); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, p); travel = 0; pinch = 0; if (pts.size > 1) { drag = null; return; } if (mode === 'play' && !sim.keys && !over1) { const f = grab(p); if (f) { drag = { f, dy: sim.mirrors ? 0 : 45 * V.u }; touched = true; } } };
cv.onpointermove = e => {
  const o = pts.get(e.pointerId); if (!o) return; const p = local(e), dx = p[0] - o[0], dy = p[1] - o[1]; pts.set(e.pointerId, p); travel += Math.hypot(dx, dy);
  if (drag) { if (!sim.run) drag.f(unP(p[0] * res, p[1] * res + drag.dy)); return; }
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = dist(a, b); if (pinch) view.zoom = cl(view.zoom * d / pinch, .8, 2.4); pinch = d; return; }
  view.yaw += dx * .0065; view.pitch = cl(view.pitch + dy * .16, 24, 70); $('tip').style.opacity = 0;
};
cv.onpointerup = cv.onpointercancel = e => { if (e.type === 'pointerup' && pts.size === 1 && !drag && travel < 8 && mode === 'play' && sim.keys && live) { const p = local(e); sim.pick(unP(p[0] * res, p[1] * res)); } pts.delete(e.pointerId); drag = null; pinch = 0; };
cv.onwheel = e => { e.preventDefault(); view.zoom = cl(view.zoom * Math.exp(-e.deltaY * .0012), .8, 2.4); };
$('view').onclick = () => { eye.yaw = ((eye.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; Object.assign(view, { yaw: 0, pitch: 40, zoom: 1 }); };
function stick(x, y) { joy[0] = x; joy[1] = y; $('stick').firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
const lean = e => { const p = local(e), s = $('stick'), x = p[0] - s.offsetLeft - 64, y = p[1] - s.offsetTop - 64, n = Math.max(40, Math.hypot(x, y)); stick(x / n, y / n); };
$('stick').onpointerdown = e => { e.preventDefault(); $('stick').setPointerCapture(e.pointerId); lean(e); }; $('stick').onpointermove = e => { if ($('stick').hasPointerCapture(e.pointerId)) lean(e); }; $('stick').onpointerup = $('stick').onpointercancel = () => stick(0, 0);
addEventListener('keydown', e => { keys[e.key] = 1; if (e.key === ' ' && mode === 'play' && sim.keys && live && sim.btns && !e.repeat) { sim.btns[0][1](); e.preventDefault(); } }); addEventListener('keyup', e => { delete keys[e.key]; });
$('mode').onclick = e => { const b = e.target.closest('button'); if (b) { mode = b.dataset.m; start(); } };
$('seek').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = sc.steps.findLastIndex(s => t >= s[0]) + +b.dataset.d; if (i >= sc.steps.length) { t = sc.dur; return; } if (ended) start(); t = sc.steps[Math.max(0, i)][0] + .001; sayKey = ''; fired = new Set(); };
$('menu').onclick = () => { menu(); vo.pause(); $('sheet').hidden = false; }; $('shut').onclick = () => { $('sheet').hidden = true; if (mode === 'demo') sayKey = ''; };
$('sheet').onclick = e => { const b = e.target.closest('[data-id]'); if (b) { $('sheet').hidden = true; pick(b.dataset.id); } };
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) vo.pause(); });

// ---------- 开场 ----------
$('home').style.backgroundImage = `url(${ART.keyart})`;
$('begin').onclick = () => {
  if (touch) document.documentElement.requestFullscreen?.().then(() => screen.orientation.lock?.('landscape')).catch(() => {}); // 要对整页全屏：对 app 全屏会冲掉旋转。苹果手机不支持，靠旋转
  ac = new AudioContext(); bus = ac.createGain(); bus.gain.value = .3; bus.connect(ac.destination); ac.resume();
  $('home').remove(); pick(location.hash.slice(1) || 'jingguang'); $('tip').textContent = touch ? '拖动画面转视角，双指缩放' : '拖动画面转视角，滚轮缩放'; $('tip').hidden = false; setTimeout(() => $('tip').hidden = true, 6000); requestAnimationFrame(loop);
};
let n = 0; const all = Object.entries(ART), wait = [...all];
const img = async (u, k = 0) => { const i = new Image(); i.src = u; try { await i.decode(); return i; } catch { await new Promise(r => setTimeout(r, 600 * (k + 1))); return img(u, k + 1); } }; // 手机网络断一下就重取，不然会一直卡在加载
const lane = async () => { while (wait.length) { const [k, u] = wait.shift(); IM[k] = await img(u); $('begin').style.setProperty('--k', ++n / all.length); } };
Promise.all([document.fonts.load("60px 'Ma Shan Zheng'", '卸势'), ...Array.from({ length: 8 }, lane)]).then(() => { $('begin').disabled = false; $('begin').firstChild.textContent = '开始学习'; });
window.__web = { pick, get sim() { return sim; }, get state() { return { id: sc.id, mode, t, ended, over1, live, W, H, rot, res, slow }; }, view };
}
