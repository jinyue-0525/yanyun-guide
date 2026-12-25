// 互动演练：每个机制返回一个 sim。drag 类可摆位后验证，dodge 类实时走位。
const inR = (p, r = 94) => { const d = Math.hypot(...p); return d > r ? [p[0] * r / d, p[1] * r / d] : p; };
const still = (s, q) => q;
const angD = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
const degOf = p => Math.atan2(p[1], p[0]) * 180 / Math.PI;
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const CLEFT = { c: CS, silk: 1 };

function base(o) { return { t: 0, ev: [], say(p, s, col) { this.ev.push([p, this.t, s, col]); }, run: 0, ...o }; }
function step(sim, dt) {
  sim.t += dt; if (sim.run) sim.rt = sim.t - sim.run; sim.tick?.(dt); sim.draw(sim.t);
  sim.ev = sim.ev.filter(e => sim.t - e[1] < 1.3); sim.ev.forEach(([p, t0, s, col]) => { pop(p, sim.t, t0, s, col, 165); burst(p, sim.t, t0, col, 110); });
}

// ---------- 摆位 ----------
function rotMirrors(sim, ms) {
  sim.pick = (p) => { let b = null; ms.forEach((m, i) => { const d = Math.min(dist(p, [m.x, m.y]), dist(p, pol(24, m.a, [m.x, m.y]))); if (d < 26 && (!b || d < b.d)) b = { d, i }; }); return b && (q => { ms[b.i].a = degOf([q[0] - ms[b.i].x, q[1] - ms[b.i].y]); }); };
  sim.mirrors = () => ms.forEach(m => { bronze(m.x, m.y, m.a, { name: '铜镜' }); const k = pol(24, m.a, [m.x, m.y]); line([m.x, m.y], k, 1.6, GOLD, .8); over(() => { const [x, y] = P(...k); shape('#ffe27a', INK, 4 * V.u, () => ell(x, y, 24 * V.u)); shape(INK, null, 0, () => ell(x, y, 8 * V.u)); }); });
}
function ship(lock) {
  const from = SHIP.from, ms = [{ ...shipMs(0, 0)[0] }, { ...shipMs(0, 0)[1] }], s = base({ n: 0, need: lock ? 3 : 4, sealed: [], hint: '拖金色圆点转铜镜，让货路接到飞天镜' });
  const deal = () => { s.sealed = lock ? shuffle([0, 1, 2, 3]).slice(0, 2) : []; if (s.sealed.includes(0) && s.sealed.includes(1)) s.sealed = [0, 3]; ms[0].a = A1 + 40 + Math.random() * 60; ms[1].a = A2N + 45 + Math.random() * 70; s.run = 0; };
  rotMirrors(s, ms); deal();
  const route1 = () => { const r = shipRoute(ms); r.ok = r.goal && r.hits > 0 && !s.sealed.includes(SKY.indexOf(r.goal)); return r; }, pick0 = s.pick;
  s.pick = p => s.run ? null : pick0(p);
  s.btns = [['送货', () => { if (s.run || s.n >= s.need) return; if (route1().ok) s.run = s.t; else s.say([0, 20], '路线不通！', '#ffe08a'); }], ['直接摆正', () => { if (s.run) return; ms[0].a = A1; ms[1].a = s.sealed.includes(0) ? A2E : A2N; }]];
  s.draw = t => {
    skies(t, i => ({ sealed: s.sealed.includes(i), name: s.sealed.includes(i) ? '被封' : 0 })); SHOPS.slice(0, 3).forEach((p, i) => turtle(p, t, { name: i ? 0 : '商人', on: !i })); s.mirrors(); qi([10, 40], t, 5); miaosuan([10, 40], t, { cast: 1 });
    const r = route1(); s.ok = r.ok; s.goal = r.goal; route(r.pts, r.ok ? GREEN : GOLD, t);
    if (s.run) { const k = s.rt / 2.6, p = pathPos(r.pts, k), q = pathPos(r.pts, k + .02); if (k < 1) cat(p, t, { name: '妙妙喵', face: q[0] < p[0] ? -1 : 1 }); else { s.say(r.goal, '送达！', '#c9ffdf'); s.n++; if (s.n < s.need) deal(); else s.run = 0; } }
  };
  s.msg = () => s.n >= s.need ? ['ok', `${s.need} 次全部送达`] : s.run ? ['ok', '妙妙喵送货中'] : s.ok ? ['ok', `绿色，路线正确，点「送货」（${s.n}/${s.need}）`] : ['no', s.goal && s.sealed.includes(SKY.indexOf(s.goal)) ? '接到的飞天镜被封了，换一面' : `黄色，路线不对，继续转镜子（${s.n}/${s.need}）`];
  return s;
}
function drags(sim, list) { sim.h = list; sim.pick = p => { let b = null; list.forEach((q, i) => { const d = dist(p, q); if (d < 24 && (!b || d < b.d)) b = { d, i }; }); return b && !sim.run && (q => { list[b.i] = inR(q); }); }; }
const stay = (sim, i) => () => sim.h[i];

const PLAY = {
  jingguang() {
    const M = [[-46, -6], [46, -6], [0, 52]], s = base({ hint: '拖动甲、乙，躲到铜镜背后，再点「放金光」' }); drags(s, [[-27, 32], [27, 32]]);
    const back = p => M.findIndex(m => angD(degOf(p), degOf(m)) < 17 && Math.hypot(...p) > Math.hypot(...m) + 7), judge = () => { const [a, b] = s.h.map(back); return a < 0 || b < 0 ? ['no', `${a < 0 && b < 0 ? '两人都' : a < 0 ? '甲' : '乙'}还没躲到镜子背后`] : a === b ? ['no', '两人躲在同一面镜子后，会翻车'] : ['ok', '站位正确，可以放金光']; };
    s.btns = [['放金光', () => { if (!s.run) { s.run = s.t; s.res = judge(); s.done = 0; } }], ['标准站位', () => { if (!s.run) { s.h[0] = [-72, -9]; s.h[1] = [72, -9]; } }]];
    s.draw = t => {
      skies(t); const r = s.run ? s.rt : 0, ok = s.res?.[0] === 'ok';
      M.forEach((m, i) => { bronze(m[0], m[1], [65, 115, 0][i], { name: '铜镜', hot: r > .6 && r < 2 }); ground(() => { c.beginPath(); const a = degOf(m), R0 = Math.hypot(...m) + 7; c.arc(0, 0, 92, (a - 17) * Math.PI / 180, (a + 17) * Math.PI / 180); c.arc(0, 0, R0, (a + 17) * Math.PI / 180, (a - 17) * Math.PI / 180, true); c.closePath(); c.fillStyle = 'rgba(120,230,240,.14)'; c.fill(); c.setLineDash([4, 3]); c.strokeStyle = 'rgba(160,240,250,.6)'; c.lineWidth = .8; c.stroke(); c.setLineDash([]); }); });
      s.h.forEach((p, i) => { const b = back(p); if (!r) beam([0, 0], b < 0 ? p : M[b], 1.6, GOLD, .7); else if (r < 2) { beam([0, 0], b < 0 ? p : M[b], 5, GOLD, win(r, .3, 2)); if (b >= 0) for (const d of [-24, 24]) beam(M[b], pol(44 * pr(r, .6, .9), degOf(M[b]) + d, M[b]), 3.4, LRED, win(r, .6, 2)); }
        who(stay(s, i), t, { c: i ? CB : CA, name: i ? '乙' : '甲', parry: ok && r > 1.1 && r < 1.8, hurt: r > 1.1 && !ok }); if (ok) coins([p[0] * .92, p[1] + 14], r, 1.6, 9, 9); });
      if (r > 1.1 && !s.done) { s.done = 1; s.h.forEach(p => s.say(p, ok ? '卸势！' : '翻车', ok ? '#ffd9d0' : '#ff8d7d')); }
      if (r > 3.4) { s.run = 0; } miaosuan([0, 0], t, { cast: r > 0 });
    };
    s.msg = () => s.run && s.done ? (s.res[0] === 'ok' ? ['ok', '两条红光都卸掉，掉出金币'] : ['no', s.res[1]]) : judge(); return s;
  },
  songhuo: () => ship(0), fengjing: () => ship(1),
  zhishen() {
    const G = shuffle([20, 65, 110, 155, 200, 340]).slice(0, 3).map(a => pol(58, a)), s = base({ hint: '把三名机制手各拖进一个绿圈，再点「卸势」' }); drags(s, [[-20, 74], [0, 80], [20, 74]]);
    const cover = () => G.filter(g => s.h.some(p => dist(p, g) < 14)).length;
    s.btns = [['卸势', () => { if (s.got) return; if (cover() === 3) { s.got = 1; s.h.forEach(p => s.say(p, '+缠丝', SILK)); } else s.say([0, 40], '还有空圈！', '#ff8d7d'); }]];
    s.draw = t => { if (!s.got) G.forEach(g => disk(g[0], g[1], 15, GREEN, .9 + .3 * Math.sin(t * 6))); s.h.forEach((p, i) => who(stay(s, i), t, { c: CS, silk: s.got, name: '机制手' })); wuming([0, -20], t, { cast: !s.got }); };
    s.msg = () => s.got ? ['ok', '三人都拿到缠丝'] : cover() === 3 ? ['ok', '三个绿圈都有人，点「卸势」'] : ['no', `已站 ${cover()}/3 个绿圈`]; return s;
  },
  huizhuan() {
    const Y = [-22, 22, 66], X0 = [-82, -84, -62], X1 = [72, 74, 58], s = base({ hint: '把缠丝团拖到红箭头路径上，再点「开始冲」' }), x = [...X0]; drags(s, [[-20, -76], [4, -80], [28, -76]]);
    const on = i => s.h.some(p => Math.abs(p[1] - Y[i]) < 9 && p[0] > X0[i] && p[0] < X1[i] - 20), n = () => Y.filter((_, i) => on(i)).length;
    s.btns = [['开始冲', () => { if (!s.run) { X0.forEach((v, i) => x[i] = v); s.res = 0; s.run = s.t; } }], ['一键铺丝', () => { if (!s.run) Y.forEach((y, i) => s.h[i] = [-10 + i * 4, y]); }]];
    s.tick = dt => { if (!s.run) return; Y.forEach((y, i) => { if (x[i] >= X1[i]) return; const slow = s.h.some(p => dist(p, [x[i], y]) < 15); x[i] += dt * (slow ? 5 : 32); if (x[i] >= X1[i]) s.say([X1[i], y], '进圈了', '#ff8d7d'); }); if (s.rt > 6) { s.res = x.every((v, i) => v < X1[i]) ? 1 : -1; s.run = 0; if (s.res > 0) s.say([0, 30], '安全！', '#c9ffdf'); } };
    s.draw = t => { Y.forEach((y, i) => { disk(X1[i], y, 14, GOLD); arrow([X0[i] + 8, y], [X1[i] - 14, y], 2.6, on(i) ? '#ffb0a6' : LRED, 1, t); who(q => [q < t ? x[i] - (s.run ? 1 : 0) : x[i], y], t, { c: CA, name: '点名', hurt: x[i] >= X1[i], face: 1 }); }); s.h.forEach(p => { web(p, 15); tag(p, '缠丝', '#9fe4ff', -30); }); wuming([-52, -62], t, { cast: s.run }); };
    s.msg = () => s.run ? ['', '队友正在冲向黄圈'] : s.res ? s.res > 0 ? ['ok', '三个人都被拖住，没有进圈'] : ['no', '有人进了黄圈，每条路上都要铺丝'] : [n() === 3 ? 'ok' : 'no', `已铺 ${n()}/3 条路径`]; return s;
  },
  sanjiao() {
    const s = base({ hint: '拖动丝手和茧，让三条丝线各拦住一条边' }), std = () => [...EDGE.map(e => off(e, 17)), ...EDGE.map(e => off(e, -17))]; drags(s, [[-70, -40], [70, -40], [30, 80], [-16, 10], [16, 10], [0, 30]].map(p => p));
    const side = (e, p) => (p[0] - e.m[0]) * e.n[0] + (p[1] - e.m[1]) * e.n[1], inside = p => EDGE.every(e => side(e, p) < 0);
    const info = i => { const a = s.h[i], b = s.h[i + 3], L = dist(a, b), st = L > 43 ? -1 : L < 25 ? 0 : 1; let e = -1; if (inside(b) && !inside(a)) e = EDGE.findIndex(E => { const x = side(E, a), y = side(E, b); if (x <= 0) return 0; const q = lerp(b, a, -y / (x - y)), k = ((q[0] - E.a[0]) * (E.b[0] - E.a[0]) + (q[1] - E.a[1]) * (E.b[1] - E.a[1])) / dist(E.a, E.b) ** 2; return k > .1 && k < .9; }); return { st, e }; };
    const cov = () => { const I = [0, 1, 2].map(info); return [0, 1, 2].map(e => I.some(q => q.e === e && q.st === 1)); };
    s.btns = [['BOSS 三连冲撞', () => { if (!s.run) { s.c = cov(); s.k = 0; s.res = 0; s.hp = 1; s.run = s.t; } }], ['标准站位', () => { if (!s.run) std().forEach((p, i) => s.h[i] = p); }]];
    s.draw = t => {
      triZone(1); const cv = cov(); EDGE.forEach((e, i) => line(e.a, e.b, 3, cv[i] ? GREEN : LRED, .9));
      [0, 1, 2].forEach(i => { const q = info(i), a = s.h[i], b = s.h[i + 3]; who(stay(s, i), t, { ...CLEFT, th: a[1] > 40 ? -34 : 0, name: q.st < 0 ? '太远，断了' : q.st ? q.e < 0 ? '没拦在边上' : '拉直' : '太松', tag: q.st === 1 && q.e >= 0 ? CS : '#ff7a63' }); cocoon(b, t); silkLine(a, b, q.st, t); });
      let B = [0, 8]; if (s.run) { const i = Math.min(2, Math.floor(s.rt / 1.5)), r = s.rt - i * 1.5, e = EDGE[i], ok = s.c[i], m = lerp(e.a, e.b, .45); B = kf(r, [0, i ? EDGE[i - 1].b : [0, 8]], [.45, e.a], [.85, ok ? m : e.b], [1.4, e.b]); if (r < .85) arrow(e.a, e.b, 3.6, LRED, .95, t); if (r > .8 && s.k === i) { s.k++; s.hp -= ok ? .2 : .6; s.say(ok ? e.m : B, ok ? '挡住！' : '漏了', ok ? '#fff' : '#ff8d7d'); } if (s.rt > 4.8) { s.res = s.c.every(Boolean) ? 1 : -1; s.run = 0; } }
      wuming(B, t, { cast: s.run }); teamHp(cl(s.hp ?? 1));
    };
    s.msg = () => { const n = cov().filter(Boolean).length; return s.run ? ['', 'BOSS 沿三条边冲撞'] : s.res ? s.res > 0 ? ['ok', '三次全挡住。每次仍会掉血，奶妈给 Q'] : ['no', '有边没拦住，团灭'] : [n === 3 ? 'ok' : 'no', `已拦住 ${n}/3 条边（绿边 = 已拦）`]; }; return s;
  },
  kunyu() {
    const s = base({ hint: '拖动丝手和茧，把丝线拉直，横拦在两条金光上' }); drags(s, [[-24, -56], [24, -56], [-30, 66], [30, 66]]);
    const info = i => { const g = i ? 1 : -1, a = s.h[i], b = s.h[i + 2], L = dist(a, b), st = L > 84 ? -1 : L < 46 ? 0 : 1, k = (2 - a[1]) / (b[1] - a[1]), x = (a[0] + (b[0] - a[0]) * k) * g; return { st, x, ok: st === 1 && k > 0 && k < 1 && x > 28 && x < 88 }; };
    s.btns = [['测试击飞', () => { if (!s.run) { s.I = [info(0), info(1)]; s.res = 0; s.k = 0; s.run = s.t; } }], ['标准站位', () => { if (!s.run) [[-54, -34], [54, -34], [-54, 38], [54, 38]].forEach((p, i) => s.h[i] = p); }]];
    s.draw = t => {
      [0, 1].forEach(i => { const g = i ? 1 : -1, q = info(i); beam([g * 18, 2], [g * 92, 2], 6, GOLD, .6); arrow([g * 24, 2], [g * 94, 2], 3, '#ffe27a', 1, t); who(stay(s, i), t, { ...CLEFT, name: q.ok ? '拦住' : q.st < 0 ? '太远，断了' : q.st ? '没拦在金光上' : '太松', tag: q.ok ? CS : '#ff7a63' }); cocoon(s.h[i + 2], t, { name: '茧', th: -34 }); silkLine(s.h[i], s.h[i + 2], q.st, t);
        const r = s.run ? s.rt : 0, I = s.I?.[i], end = s.run ? I.ok ? I.x - 7 : 104 : 20; who(() => [g * lerp(20, end, pr(r, .4, .8)), 2], t, { c: CA, name: '金光点名', lift: r > .4 && r < 1.2 ? 16 : 0, tilt: r > .4 ? -.4 : 0, face: -g, hurt: s.run && !I.ok && r > .7 }); if (r > .8 && !(s.k & 1 << i)) { s.k |= 1 << i; s.say([g * Math.min(end, 84), 2], I.ok ? '挡住！' : '飞出去了', I.ok ? '#fff' : '#ff8d7d'); } });
      if (s.run && s.rt > 2.4) { s.res = s.I.every(q => q.ok) ? 1 : -1; s.run = 0; } wuming([0, -6], t, { cast: s.run });
    };
    s.msg = () => { const n = [info(0), info(1)].filter(q => q.ok).length; return s.res && !s.run ? s.res > 0 ? ['ok', '两人都被丝线接住'] : ['no', '有人被击飞，检查丝线是否拉直并横在金光上'] : [n === 2 ? 'ok' : 'no', `已拦住 ${n}/2 条金光`]; }; return s;
  },
  zhuwang() {
    const s = base({ hint: '把三名点名拖到同一条白线抱团，再把缠丝叠上去' }); drags(s, [[34, 0], pol(34, 120), pol(34, 240), [-62, 74], [-40, 84], [-16, 90], [10, 92]]);
    const ln = p => { const r = Math.hypot(...p), k = Math.round(degOf(p) / 60), off = Math.abs(r * Math.sin((degOf(p) - k * 60) * Math.PI / 180)); return r > 10 && off < 9 ? (k + 6) % 6 : -1; }, webs = k => s.h.slice(3).filter(p => k >= 0 && ln(p) === k).length;
    s.btns = [['开始外滑', () => { if (!s.run) { s.p0 = s.h.slice(0, 3); s.res = 0; s.run = s.t; } }], ['示范站位', () => { if (!s.run) [[34, -5], [34, 5], [42, 0], [56, 0], [60, 5], [60, -5], [66, 0]].forEach((p, i) => s.h[i] = p); }]];
    s.tick = dt => { if (!s.run) return; for (let i = 0; i < 3; i++) { const k = ln(s.h[i]); if (k < 0) continue; const e = HEX(1, k), v = 17 / (1 + 1.1 * webs(k)) * dt; s.h[i] = [s.h[i][0] + e[0] * v, s.h[i][1] + e[1] * v]; if (Math.hypot(...s.h[i]) > 90) { s.res = -1; s.run = 0; s.say(s.h[i], '滑出去了', '#ff8d7d'); [0, 1, 2].forEach(j => s.h[j] = s.p0[j]); return; } } if (s.rt > 5) { const k = s.h.slice(0, 3).map(ln); s.res = k[0] >= 0 && k.every(v => v === k[0]) ? 1 : -2; s.run = 0; } };
    s.draw = t => { cobweb(t); s.h.slice(3).forEach(p => { web(p, 14, .9); }); if (!s.run && !s.h.slice(3).some(p => ln(p) >= 0)) tag(s.h[4], '缠丝，拖到白线上', '#9fe4ff', 34); [0, 1, 2].forEach(i => { const k = ln(s.h[i]); if (k >= 0) { const r = Math.hypot(...s.h[i]); arrow(HEX(r + 8, k), HEX(Math.min(r + 26, 94), k), 3, LRED, webs(k) ? .4 : .95, t * (webs(k) ? .3 : 1)); } who(stay(s, i), t, { c: CA, name: '点名' + '一二三'[i], run: s.run && k >= 0 ? .5 : 0 }); }); wuming([0, -4], t, { cast: s.run }); };
    s.msg = () => { const k = s.h.slice(0, 3).map(ln), same = k[0] >= 0 && k.every(v => v === k[0]), n = webs(k[0]); return s.run ? ['', '正在被带着往外滑'] : s.res ? s.res === 1 ? ['ok', '撑住了，没有滑出边界'] : ['no', s.res === -1 ? '滑到红线外了，多叠几团缠丝' : '没有抱团到同一条白线'] : [same && n > 1 ? 'ok' : 'no', same ? `已抱团，叠了 ${n} 团缠丝` : '三人还没站到同一条白线']; }; return s;
  },
};

// ---------- 实时走位 ----------
function dodge(o) {
  const s = base({ me: o.start || [0, 60], hp: 1, hits: 0, btnT: -9, vel: [0, 0], live: 1, hint: o.hint, ...o.state }); s.hz = o.make(s); let prev = 0;
  s.pick = p => { s.to = inR(p); return q => { s.to = inR(q); }; };
  s.keys = (kx, ky) => { if (kx || ky) s.to = inR([s.me[0] + kx * 12, s.me[1] + ky * 12]); };
  if (o.btn) s.btns = [[o.btn, () => { if (s.live && s.t - s.btnT > .6) { s.btnT = s.t; o.press?.(s); } }, 1]];
  s.tick = dt => {
    const old = s.me; if (s.live && s.to && !s.hid) { const d = dist(s.me, s.to), v = 62 * dt; s.me = d <= v ? s.to : lerp(s.me, s.to, v / d); if (d <= v) s.to = null; } s.vel = [(s.me[0] - old[0]) / dt, (s.me[1] - old[1]) / dt];
    if (s.live) { for (const h of s.hz) if (!h.done && h.touch(prev, s.t, s.me)) { h.done = 1; if (h.block && s.t - s.btnT < (h.win || .45) && (!h.can || h.can(s))) s.say(s.me, h.word || '格！', '#d6ecff'); else { s.hp -= h.dmg || .34; s.hits++; s.say(s.me, h.bad || '中了', '#ff8d7d'); } } o.tick?.(s, dt); if (s.hp <= .001) { s.live = 0; s.res = -1; } else if (o.won ? o.won(s) : s.t > o.dur) { s.live = 0; s.res = 1; } } prev = s.t;
  };
  s.draw = t => { s.hz.forEach(h => h.draw(t)); o.scene(t, s); if (!s.hid) { who(q => q >= t ? s.me : [s.me[0] - s.vel[0] * .06, s.me[1] - s.vel[1] * .06], t, { c: CB, name: '你', parry: t - s.btnT < .4, hurt: s.res < 0, th: 160 }); bar(s.me, 122, s.hp, s.hp > .5 ? '#4fcf6b' : LRED); if (s.to) ringZ(s.to[0], s.to[1], 3, 5, '#fff', .6); } };
  s.msg = () => s.res ? s.res > 0 ? ['ok', o.win?.(s) || (s.hits ? `撑过来了，中了 ${s.hits} 次` : '全部躲过')] : ['no', o.lose || '倒了，再来一次'] : ['', o.live?.(s) || o.hint]; return s;
}
const zoneHit = (w, T, f, inside, x = {}) => ({ draw: t => warn(t, w, T, f), touch: (a, b, p) => a < T && b >= T && inside(p), ...x });
const secHit = (w, T, a, half, x) => zoneHit(w, T, (k, al) => sector(0, 0, 94, a - half, a + half, k, al), p => angD(degOf(p), a) < half, x);
const diskHit = (w, T, q, r, x) => zoneHit(w, T, (k, al) => disk(q[0], q[1], r, k, al), p => dist(p, q) < r, x);
const outHit = (w, T, r, x) => zoneHit(w, T, (k, al) => ringZ(0, 0, r, 97, k, al), p => Math.hypot(...p) > r, x);
const waveRing = (T, v, x) => ({ draw: t => { const r = (t - T) * v; if (r > 1 && r < 97) ringZ(0, 0, Math.max(0, r - 5), r, GOLD, 1.3); }, touch: (a, b, p) => { const d = Math.max(4, Math.hypot(...p)); return (a - T) * v < d && (b - T) * v >= d; }, block: 1, bad: '吃一个', dmg: .5, ...x });
const b1 = (t, x) => { skies(t); miaosuan([0, 0], t, { cast: 1 }); x?.(); }, b2 = t => wuming([0, 0], t, { cast: 1 });

Object.assign(PLAY, {
  shanxing: () => dodge({ hint: '走位躲开扇形，或在落下瞬间格挡', btn: '格挡', dur: 13, scene: t => b1(t), make: s => [0, 1, 2, 3, 4, 5].map(i => secHit(1 + i * 1.9, 2.6 + i * 1.9, i % 2 ? Math.random() * 360 : 90 + Math.random() * 60 - 30, 38, { block: 1 })) }),
  qishu: () => dodge({ hint: '快跑，别被老鼠追上，到飞天镜旁点「交互」', btn: '交互', start: [-20, 30], state: { rats: [0, 1, 2, 3, 4, 5].map(i => [-90 + i * 3, 30 + i * 7 - 17]) }, make: () => [], press: s => { if (SKY.some(p => dist(p, s.me) < 24)) { s.hid = SKY.find(p => dist(p, s.me) < 24); s.say([s.hid[0] * .9, s.hid[1]], '躲进去了！', '#c8f7ff'); } else s.say(s.me, '离镜子太远', '#ffe08a'); },
    tick: (s, dt) => { if (s.t < 1 || s.hid) return; s.rats = s.rats.map((r, i) => { const to = [s.me[0] + pol(5, i * 60)[0], s.me[1] + pol(5, i * 60)[1]], d = dist(r, to); return lerp(r, to, Math.min(1, (43 - i * 2) * dt / d)); }); if (s.rats.some(r => dist(r, s.me) < 5.5)) { s.hp = 0; s.say(s.me, '被追上', '#ff8d7d'); } }, won: s => s.hid, win: () => '躲进飞天镜，老鼠散了', lose: '被老鼠追上了，直接往最近的镜子跑',
    scene: (t, s) => { skies(t, i => ({ glow: .5 + .3 * Math.sin(t * 5), inside: s.hid === SKY[i] ? CB : 0 })); miaosuan([0, -10], t, { cast: t < 1 }); s.rats.forEach((r, i) => rat(s.hid ? inR([r[0] * (1 + (t - s.btnT)), r[1] * (1 + (t - s.btnT))]) : r, t, s.me[0] < r[0] ? -1 : 1, s.hid ? 1 - pr(t - s.btnT, .3, 1) : 1)); } }),
  qianchao: () => dodge({ hint: '看清钱潮方向，跑到飞天镜旁，潮头到身前再点「交互」', btn: '交互', dur: 11.5, start: [0, 30], lose: '被钱潮拍倒了',
    make: s => shuffle([0, 1, 2, 3]).slice(0, 2).map((k, n) => { const u = pol(1, k * 90), T = 2 + n * 4.6, v = 52, D = t => -112 + (t - T) * v, dot = p => p[0] * u[0] + p[1] * u[1]; return { block: 1, win: 1.1, dmg: .8, bad: '−80%', word: '无敌！', can: q => SKY.some(p => dist(p, q.me) < 26), touch: (a, b, p) => D(a) < dot(p) && D(b) >= dot(p),
      draw: t => { const d = D(t); if (t > T - 1.4 && t < T + 1) arrow([-u[0] * 88, -u[1] * 88], [-u[0] * 52, -u[1] * 52], 5, LRED, 1, t); if (t < T || d > 104) return; for (let j = 0; j < 3; j++) for (let i = -11; i <= 11; i++) { const p = [u[0] * (d - j * 7) - u[1] * i * 8.4, u[1] * (d - j * 7) + u[0] * i * 8.4]; if (Math.hypot(...p) > 98) continue; const [x, y, z] = P(...p); spr(p, () => coin(x, y - ((3 - j) * 20 + 18 * Math.sin(i * 1.3 + t * 9)) * V.u * z, 2.3 * z, i * .7 + t * 5)); } } }; }),
    scene: (t, s) => { skies(t, i => ({ glow: dist(SKY[i], s.me) < 26 ? .9 : .2 })); miaosuan([0, 0], t, { cast: 1 }); if (t - s.btnT < 1.1 && SKY.some(p => dist(p, s.me) < 26)) dome(s.me, 74, 92, 1);  } }),
  yuanhuan: () => dodge({ hint: '圆环碰到你身上的瞬间点「格挡」，硬吃两个就倒', btn: '格挡', dur: 11, start: [-46, 34], lose: '硬吃了两个圆环', scene: t => b1(t), make: () => [1.2, 3, 4.4, 6.4, 7.6].map(T => waveRing(T, 34)) }),
  qiman: () => dodge({ hint: '贴近场边商人会自动投币，别进场中黄光', dur: 14, start: [0, 40], state: { coin: 0, acc: 0 }, live: s => `已投 ${s.coin} 枚，躲开场中黄光`, win: s => `投了 ${s.coin} 枚${s.hits ? `，中了 ${s.hits} 次` : '，一次没中'}`, make: () => [2.8, 6, 9, 12].map((T, i) => diskHit(T - 2, T, [0, 0], 52 + i * 5)),
    tick: (s, dt) => { s.near = SHOPS.find(p => dist(p, s.me) < 26); s.acc += dt; if (s.near && s.acc > .22) { s.acc = 0; s.coin++; } }, scene: (t, s) => b1(t, () => { SHOPS.forEach(p => turtle(p, t, { name: '商人', on: s.near === p })); if (s.near) toss(s.me, s.near, t % .66, 0, 3, .22); }) }),
  qiuhou: () => dodge({ hint: '去 BOSS 脚下就安全，站外面就得躲黄光', dur: 13, make: () => [...Array(24)].map((_, i) => { const q = pol(48 + Math.random() * 38, Math.random() * 360), T = 2.4 + Math.floor(i / 4) * 1.8; return diskHit(T - 1.5, T, q, 20); }), scene: t => { b1(t); ringZ(0, 6, 25, 28, GREEN, .7); } }),
  yixing: () => dodge({ hint: '走出扇形金光', dur: 11, scene: b2, make: () => [0, 1, 2, 3, 4].map(i => secHit(1 + i * 1.9, 2.7 + i * 1.9, Math.random() * 360, 48)) }),
  shaoshou: () => dodge({ hint: '你被点名了，带着金光去场边，离人群远点', dur: 5, start: [4, 40], win: () => '金光在场边炸开，没有伤到队友', lose: '在人群里炸了，要跑到场边', make: s => [{ draw: t => warn(t, .6, 4, (k, a) => disk(...(t < 4 ? (s.last = s.me) : s.last), 24, k, a)), touch: (a, b, p) => a < 4 && b >= 4 && Math.hypot(...p) < 68, dmg: 1, bad: '团灭' }], scene: t => { crowd([[-16, 60], [2, 70], [18, 58], [-8, 46], [20, 38]], t, still); wuming([0, -14], t, { cast: t < 2 }); } }),
  tianluo: () => dodge({ hint: '内圈亮就往外，外圈亮就往里；后面的扩散黄光要格挡', btn: '格挡', dur: 15, scene: b2, make: () => [diskHit(.8, 2.8, [0, 0], 48), outHit(3, 4.8, 48), diskHit(5.4, 7.2, [0, 0], 48), outHit(7.4, 9, 48), waveRing(9.8, 34), waveRing(11.8, 38)] }),
});
