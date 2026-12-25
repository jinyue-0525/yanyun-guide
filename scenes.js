// 每段机制：draw(t) 由时间决定画面；steps 为字幕，*星号* 内为重点。
const B1 = '老一 · 妙算', B2 = '老二 · 温无名';
const TEAM = [[-34, 46], [-14, 58], [10, 60], [34, 48], [-52, 26], [54, 28]];
const near = (t, a, b, f) => { if (t >= a && t < b) f(); };

// 送货：镜子角度决定货路，黄 = 错，绿 = 对
const SHIP = { from: [-55, 62], c1: [-55, -20], c2: [45, -45] };
const shipMs = (a1, a2) => [{ x: SHIP.c1[0], y: SHIP.c1[1], a: a1 }, { x: SHIP.c2[0], y: SHIP.c2[1], a: a2 }];
const shipRoute = ms => trace(SHIP.from, [0, -1], ms, SKY);
const A1 = mdir(SHIP.from, SHIP.c1, SHIP.c2), A2N = mdir(SHIP.c1, SHIP.c2, SKY[0]), A2E = mdir(SHIP.c1, SHIP.c2, SKY[1]);
const SHOPS = [[-55, 62], [55, 62], [-62, -56], [62, -56]];
function shipBase(t, a1, a2, sealed, on = 0) {
  skies(t, i => ({ sealed: sealed === i, name: i === sealed ? '被封' : i === 0 ? '飞天镜' : 0 }));
  SHOPS.forEach((p, i) => turtle(p, t, { name: i === 0 ? '商人' : 0, on: i === 0 && on }));
  shipMs(a1, a2).forEach((m, i) => bronze(m.x, m.y, m.a, { name: '铜镜' }));
}

// 三角：顶点、边中点、法线
const TRI = [-90, 30, 150].map(a => pol(92, a, [0, 8]));
const EDGE = [0, 1, 2].map(i => { const a = TRI[i], b = TRI[(i + 1) % 3], m = lerp(a, b, .5), d = dist(m, [0, 8]); return { a, b, m, n: [(m[0]) / d, (m[1] - 8) / d] }; });
const off = (e, k) => [e.m[0] + e.n[0] * k, e.m[1] + e.n[1] * k];
const triZone = (a = 1) => zone(GOLD, () => { c.moveTo(...TRI[0]); c.lineTo(...TRI[1]); c.lineTo(...TRI[2]); c.closePath(); }, a * .75, 2);
const HEX = (r, i) => pol(r, i * 60);
function cobweb(t) {
  ground(() => { for (const r of [30, 52, 74, 94]) { c.strokeStyle = r === 94 ? LRED : 'rgba(220,245,255,.5)'; c.lineWidth = r === 94 ? 1.8 : .7; if (r === 94) c.setLineDash([5, 3]); c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(...HEX(r, i)); c.stroke(); c.setLineDash([]); } });
  for (let i = 0; i < 6; i++) { line([0, 0], HEX(94, i), 4, '#fff', .25); line([0, 0], HEX(94, i), 1.6, '#fff', 1); }
}

const SCENES = [
{ id: 'jingguang', focus: [[3.6, [0, 0, 1]], [4.6, [0, 4, 1.12]], [6, [0, 4, 1.12]], [7.2, [0, 0, 1]]], boss: 1, name: '千金散尽', dur: 9.5, floor: 'gold', shakes: [4.2],
  steps: [[0, '妙算用*金光*点名两名玩家'], [2, '两人分开，各躲到*不同铜镜*背后'], [4.1, '金光打镜变*红光*，立刻*卸势*'], [6.4, '掉出金币，捡起来留着*买货*']],
  draw(t) {
    skies(t); const M = [[-46, -6], [46, -6]];
    const a = s => kf(s, [1.9, [-27, 32]], [3.6, [-72, -9]], [6.6, [-72, -9]], [7.4, [-66, 12]]), b = s => { const p = a(s); return [-p[0], p[1]]; };
    M.forEach((m, i) => bronze(m[0], m[1], i ? 115 : 65, { hot: t > 4.1 && t < 5.6, name: t < 4 ? '铜镜' : 0 }));
    [[a, -1, 0], [b, 1, 1]].forEach(([f, s, i]) => {
      if (t > .8 && t < 4.1) beam([0, 0], t < 3.2 ? f(t) : M[i], 1.6, GOLD, .75 * win(t, .8, 4.2));
      if (t >= 4.1 && t < 5.7) { beam([0, 0], M[i], 5, GOLD, win(t, 4.1, 5.7)); for (const d of [-24, 24]) beam(M[i], pol(44 * pr(t, 4.3, 4.6), (i ? 0 : 180) + d, M[i]), 3.4, LRED, win(t, 4.3, 5.7)); }
      who(f, t, { c: i ? CB : CA, name: i ? '点名乙' : '点名甲', parry: t > 5 && t < 5.7 });
      pop(f(5), t, 5.05, '卸势！', '#ffd9d0'); burst(f(5), t, 5.05, '#ffb3a6', 100);
      const g = [s * 66, 12]; coins(g, t, 5.4, 9, 7.35); if (t > 7.3) { pop(g, t, 7.3, '+金币', GOLD, 150, 62); }
    });
    crowd([[-30, 72], [30, 74], [44, 66]], t, (s, q) => q); miaosuan([0, 0], t, { cast: t < 5.7 });
  } },
{ id: 'shanxing', boss: 1, name: '算无遗策', dur: 7, floor: 'gold', shakes: [2.4, 5],
  steps: [[0, '身前亮起*扇形金光*'], [1.7, '正常走出范围就行'], [3.6, '来不及走也能*格挡*']],
  draw(t) {
    skies(t); warn(t, .6, 2.4, (k, a) => sector([0, 0][0], 0, 94, 55, 125, k, a)); warn(t, 3.4, 5, (k, a) => sector(0, 0, 94, -25, 45, k, a));
    crowd([[-18, 50], [4, 62], [20, 44], [-4, 40]], t, (s, q, i) => kf(s, [1, q], [2.2, [i % 2 ? 58 + i * 3 : -58 - i * 4, 26 + i * 9]]));
    const me = s => kf(s, [2.6, [70, -22]], [3.4, [56, 4]]); who(me, t, { c: CB, name: '你', face: -1, parry: t > 4.7 && t < 5.5 });
    pop(me(5), t, 4.98, '格！', '#d6ecff'); burst(me(5), t, 4.98, '#cfe9ff', 100); miaosuan([0, 0], t, { cast: 1 });
  } },
{ id: 'songhuo', focus: [[1.6, [0, 0, 1]], [2.4, [-22, 24, 1.22]], [4, [-22, 24, 1.22]], [5, [0, 0, 1]]], boss: 1, name: '立契通货', dur: 14.5, floor: 'gold', shakes: [],
  steps: [[0, '商人刷在*场地四周*，去投金币买货'], [1.9, '投满*16 金币*买下（移动端*长按*投币）'], [4.4, '*黄色*路线是错的，去转铜镜'], [8.2, '变成*绿色*就对了：商人→铜镜→飞天镜'], [11.4, '期间一直有*剑气*，记得卸势']],
  draw(t) {
    const a1 = kf(t, [5, A1 - 34], [6.2, A1]), a2 = kf(t, [6.8, A2N + 42], [8.1, A2N]), r = shipRoute(shipMs(a1, a2)), ok = r.goal;
    shipBase(t, a1, a2, -1, t > 1.6 && t < 4); qi([42, 28], t);
    if (t > 4) route(r.pts, ok ? GREEN : GOLD, t, pr(t, 4, 4.4));
    const buy = s => kf(s, [.3, [-10, 40]], [1.7, [-34, 66]], [4.2, [-34, 66]], [5, [-38, -8]], [6.2, [-38, -8]], [7, [30, -32]], [9, [30, -32]], [10.4, [4, 34]]);
    who(buy, t, { c: CB, name: '买货的', parry: t > 11.6 && t < 12.3 }); toss([-34, 66], SHIP.from, t, 1.9, 16, .11);
    near(t, 1.9, 4.2, () => tag(SHIP.from, `${Math.min(16, Math.floor(cl(t - 2.2, 0, 9) / .11))} / 16`, '#ff7a63', 150, 1));
    if (t > 8.4) { const k = pr(t, 8.6, 12.2), p = pathPos(r.pts, k), q = pathPos(r.pts, k + .02); if (k < 1) cat(p, t, { name: '妙妙喵', face: q[0] < p[0] ? -1 : 1 }); }
    pop([4, -84], t, 12.2, '送达！', '#c9ffdf', 170, 92); burst([0, -84], t, 12.2, GREEN, 130);
    pop([4, 34], t, 11.8, '卸势！', '#ffd9d0'); crowd([[18, 68], [34, 74], [72, 34]], t, (s, q) => q); miaosuan([42, 28], t, { cast: 1 });
  } },
{ id: 'jinqiu', boss: 1, name: '金球滚财', dur: 7.5, floor: 'gold', shakes: [4],
  steps: [[0, '金球滚过来，去*转铜镜*对准它'], [3.8, '金球炸开掉金币，*捡钱*']],
  draw(t) {
    skies(t); const M = [[-50, 14], [50, 14]];
    M.forEach((m, i) => {
      const s = i ? 1 : -1; bronze(m[0], m[1], kf(t, [1.2, i ? 10 : 170], [2.4, i ? 106 : 74]), { hot: t > 4 && t < 4.6 });
      const f = q => kf(q, [.2, [s * 30, 50]], [1.1, [s * 66, 18]], [4.7, [s * 66, 18]], [5.8, [s * 40, 24]]); who(f, t, { c: i ? CB : CA, name: '转镜子' });
      const k = pr(t, .9, 4); if (k < 1) { const p = lerp([0, 0], [s * 46, 13], k * k); prop('goldball', p, { rot: k * 14 * s, sw: 34, pre: () => glowDot(0, -40, 90, 'rgba(255,200,70,.5)') }); line(lerp([0, 0], p, .55), p, 5, GOLD, .35); }
      burst([s * 46, 13], t, 4, GOLD, 150); coins([s * 40, 24], t, 4, 12, 5.8, 17); pop([s * 40, 24], t, 5.8, '+金币', GOLD, 150, 62);
    });
    crowd([[-24, 74], [24, 76]], t, (s, q) => q); miaosuan([0, 0], t, { cast: t < 2 });
  } },
{ id: 'qishu', focus: [[1, [0, 0, 1]], [3.8, [22, 6, 1.16]], [6.4, [22, 6, 1.16]], [7.4, [0, 0, 1]]], boss: 1, name: '奇鼠清账', dur: 7.5, floor: 'gold', shakes: [],
  steps: [[0, '被点名的人会被*老鼠追*'], [1.8, '往最近的*飞天镜*跑'], [4, '到镜前*交互*，躲进去就安全']],
  draw(t) {
    const me = s => kf(s, [1.1, [-30, 34]], [2.4, [22, 48]], [4, [80, 6]]), hid = t > 4.15;
    skies(t, i => ({ name: i === 1 ? '飞天镜' : 0, glow: i === 1 ? .5 + .5 * Math.sin(t * 6) : 0, inside: hid && i === 1 ? CA : 0 }));
    if (!hid) { who(me, t, { c: CA, name: '被点名' }); const p = me(t); ringZ(p[0], p[1], 7, 9.5, LRED, .9); }
    for (let i = 0; i < 6; i++) { const base = me(Math.max(0, t - .55 - i * .13)), o = pol(9, i * 67), k = pr(t, 4.6, 6), p = t < .8 ? lerp([-80, 40 + i * 5], [-52 + o[0], 38 + o[1]], pr(t, 0, .8)) : lerp(lerp([-52 + o[0], 38 + o[1]], [base[0] + o[0] - 8, base[1] + o[1]], ez(pr(t, .8, 1.8))), pol(98, 100 + i * 34), ez(k)); rat(p, t, k > 0 && i > 2 ? -1 : 1, 1 - pr(t, 5.5, 6)); }
    pop([84, 0], t, 4.2, '交互！', '#c8f7ff', 190); burst([90, 0], t, 4.2, '#9ff4ff', 130, 80);
    crowd([[-28, 76], [28, 78], [-64, -20], [36, -46]], t, (s, q) => q); miaosuan([0, -8], t, { cast: t < 1.5 });
  } },
{ id: 'qianchao', boss: 1, name: '钱泉不息', dur: 10, floor: 'gold', shakes: [3.6, 7.6],
  steps: [[0, '会刷*两波钱潮*，先看清从哪边来'], [1.8, '跑到飞天镜，潮到时*交互*，靠*无敌*躲过'], [4.9, '第二波*换方向*，再来一次'], [7.9, '硬吃约掉 *80%* 血，负面状态不减伤']],
  draw(t) {
    skies(t, i => ({ name: i === 2 ? '飞天镜' : 0, glow: i === 2 ? .7 : 0 }));
    for (const [t0, dir] of [[1.2, 0], [5.2, 1]]) { const k = pr(t, t0, t0 + (dir ? 3 : 4)); if (k > 0 && k < 1) { const d0 = -104 + 215 * k; if (Math.abs(d0) < 98) { const half = Math.sqrt(98 * 98 - d0 * d0); beamGround(dir ? [-half, d0] : [d0, -half], dir ? [half, d0] : [d0, half]); } } if (k > 0 && k < 1) for (let j = 0; j < 4; j++) for (let i = -11; i <= 11; i++) { const along = i * 8.4, d = -104 + 215 * k - j * 7, p = dir ? [along, d] : [d, along]; if (Math.hypot(...p) > 98) continue; const [x, y, z] = P(...p), h = (4 - j) * 20 + 20 * Math.sin(i * 1.3 + t * 9); spr(p, () => coin(x, y - h * V.u * z, 2.3 * z, i * .7 + t * 5)); if (!j && i % 2) { const [X, Y, Z] = P(p[0], p[1]); spr(p, () => at(X, Y, Z, () => { c.globalAlpha = .5; shape('#ffe9b8', null, 0, () => ell(0, -14 - 6 * Math.sin(t * 12 + i), 30, 20)); })); } } }
    near(t, .3, 2, () => arrow([-88, 34], [-50, 34], 5, LRED, .9, t)); near(t, 4.4, 5.8, () => arrow([-38, -80], [-38, -42], 5, LRED, .9, t));
    const g = [[-25, 72], [-15, 80], [17, 80], [27, 72]], inv = win(t, 2.7, 4.6) + win(t, 6.9, 8.5), hurt = t > 7.2;
    crowd(g, t, (s, q, i) => kf(s, [.5, TEAM[i]], [2.1, q]));
    if (inv > 0) dome([1, 76], 232, 118, inv);
    pop([1, 78], t, 2.75, '无敌！', '#c8f7ff', 170); pop([1, 78], t, 7, '无敌！', '#c8f7ff', 170);
    const bad = s => kf(s, [.5, [56, 20]], [1.8, [62, 44]], [4.8, [62, 44]], [6, [56, 18]]); who(bad, t, { c: CA, name: '没跑到', hurt, tilt: hurt ? -.25 : 0 }); pop([56, 18], t, 7.2, '−80%', '#ff8d7d', 150, 84); bar(bad(t), 116, hurt ? .2 : 1);
    miaosuan([0, -8], t, { cast: 1 });
  } },
{ id: 'fengjing', boss: 1, name: '再次送货', dur: 9, floor: 'gold', shakes: [],
  steps: [[0, '打法同立契通货，但有的飞天镜*被封*'], [2.6, '通向封镜的路线走不通'], [4.2, '把铜镜转向*没封的*飞天镜，变绿再送']],
  draw(t) {
    const a2 = kf(t, [3.8, A2N], [5.1, A2E]), r = shipRoute(shipMs(A1, a2)), bad = !r.goal || r.goal === SKY[0];
    shipBase(t, A1, a2, 0); tag(SKY[1], '没封', '#7fe6f0', 146); route(r.pts, bad ? GOLD : GREEN, t); qi([10, 34], t, 5);
    pop([0, -80], t, 1.9, '不通！', '#ffe08a', 190); who(s => kf(s, [2.2, [-10, 60]], [3.7, [30, -30]]), t, { c: CB, name: '转镜子' });
    if (t > 5.4) { const k = pr(t, 5.5, 8), p = pathPos(r.pts, k); if (k < 1) cat(p, t, { name: '妙妙喵' }); }
    pop([88, 0], t, 8, '送达！', '#c9ffdf', 190, 92); burst([88, 0], t, 8, GREEN, 130); crowd([[24, 74], [-20, 80]], t, (s, q) => q); miaosuan([10, 34], t, { cast: 1 });
  } },
{ id: 'yuanhuan', focus: [[1, [0, 0, 1]], [2, [-14, 10, 1.14]], [5.4, [-14, 10, 1.14]], [6.8, [0, 0, 1]]], boss: 1, name: '扩散圆环', dur: 7, floor: 'gold', shakes: [2.35, 4.35],
  steps: [[0, '圆环从妙算脚下*向外扩散*，类似河伯'], [1.9, '圆环碰到身上时*格挡*'], [3.7, '硬吃*两个*可能会死，至少*格掉一个*']],
  draw(t) {
    skies(t); const me = s => [-46, 34], d = dist(me(0), [0, 0]);
    for (const t0 of [1, 3]) { const r = (t - t0) * d / 1.35; if (r > 2 && r < 97) ringZ(0, 0, Math.max(0, r - 5), r, GOLD, 1.3); }
    who(me, t, { c: CB, name: '你', face: 1, parry: t > 2.1 && t < 2.8, hurt: t > 4.35 && t < 5.4 }); bar(me(), 116, t > 4.35 ? .5 : 1);
    pop(me(), t, 2.3, '格！', '#d6ecff'); burst(me(), t, 2.3, '#cfe9ff', 110); pop(me(), t, 4.35, '吃一个', '#ff8d7d');
    crowd([[42, 40], [66, 6], [26, 70]], t, (s, q) => q, i => ({ parry: Math.abs(t - 1 - dist([[42, 40], [66, 6], [26, 70]][i], [0, 0]) / d * 1.35) < .3 })); miaosuan([0, 0], t, { cast: 1 });
  } },
{ id: 'qiman', boss: 1, name: '期满赎当', dur: 7.5, floor: 'gold', shakes: [3.2, 5.6],
  steps: [[0, '场中要亮黄光，*全员去场边*'], [2.4, '在场边*多投币*，别回场中']],
  draw(t) {
    skies(t); const S = [[-66, 46], [66, 46], [-68, -42], [68, -42]]; S.forEach(p => turtle(p, t, { name: '商人', on: 1 }));
    warn(t, .5, 3.2, (k, a) => disk(0, 0, 52, k, a)); warn(t, 3.8, 5.6, (k, a) => disk(0, 0, 52, k, a));
    crowd([[-46, 58], [46, 58], [-46, -30], [48, -30], [-28, 72], [30, 72]], t, (s, q, i) => kf(s, [.7, TEAM[i].map(v => v * .7)], [2.3, q]));
    [0, 1, 2, 3].forEach(i => toss([[-46, 58], [46, 58], [-46, -30], [48, -30]][i], S[i], t, 2.6 + i * .1, 14, .28)); miaosuan([0, 0], t, { cast: 1 });
  } },
{ id: 'qiuhou', focus: [[1.6, [0, 0, 1]], [2.6, [0, 6, 1.12]], [7, [0, 6, 1.12]]], boss: 1, name: '秋后算账', dur: 7.5, floor: 'gold', shakes: [2.6, 4.2, 5.8],
  steps: [[0, '最省事：*所有人去 BOSS 脚下*打'], [3.4, '站在外面的，就自己*躲黄光*']],
  draw(t) {
    skies(t); [[[-60, 20], [30, -66], [52, 50]], [[60, -14], [-40, -56], [-24, 74]], [[-72, -20], [22, 72], [70, 26]]].forEach((L, i) => L.forEach(p => warn(t, .9 + i * 1.6, 2.6 + i * 1.6, (k, a) => disk(p[0], p[1], 20, k, a))));
    ringZ(0, 6, 27, 30, GREEN, .8 * pr(t, .5, 1)); tag([0, 6], '脚下安全', GREEN, -46);
    crowd([[-22, 8], [-12, 22], [8, 25], [22, 12], [-18, -8]], t, (s, q, i) => kf(s, [.4, TEAM[i]], [1.7, q]), () => ({ atk: t > 1.8 ? t : 0 }));
    who(s => kf(s, [2.8, [-46, 56]], [3.7, [-30, 72].map((v, i) => i ? 46 : -50)], [4.5, [-50, 46]], [5.3, [-36, 62]]), t, { c: CA, name: '自己躲' }); miaosuan([0, 0], t, { cast: 1 });
  } },

{ id: 'dajian', focus: [[1, [0, 0, 1]], [2.6, [0, 6, 1.12]], [6, [0, 6, 1.12]]], boss: 2, name: '色尘形相', dur: 6, floor: 'silk', shakes: [4.4],
  steps: [[0, '场上刷出*两个茧*'], [1.6, '*所有人*转火，先把茧打掉']],
  draw(t) {
    const C = [[-48, 22], [48, 22]]; C.forEach((p, i) => { if (t < 4.4) cocoon(p, t, { k: ez(pr(t, .3, .9)), hp: 1 - pr(t, 1.8, 4.4), hit: t > 1.8 }); burst(p, t, 4.4, SILK, 170); });
    crowd([[-66, 30], [-50, 44], [-30, 30], [66, 30], [50, 44], [30, 30]], t, (s, q, i) => kf(s, [.8, TEAM[i]], [1.8, q]), i => ({ atk: t > 1.8 && t < 4.4 ? t + i : 0, face: t > 1.8 ? [1, 1, -1, -1, -1, 1][i] : 0 }));
    pop([0, 30], t, 4.4, '破！', '#fff', 190, 100); wuming([0, -26], t, { cast: t < 1 });
  } },
{ id: 'yixing', boss: 2, name: '意行颠倒', dur: 5.5, floor: 'silk', shakes: [2.6],
  steps: [[0, '*扇形金光*，看清方向'], [1.5, '走到扇形外面就行']],
  draw(t) { warn(t, .6, 2.6, (k, a) => sector(0, 0, 94, 40, 140, k, a)); crowd(TEAM, t, (s, q, i) => kf(s, [1.1, q], [2.3, [q[0] < 0 ? -66 - i * 3 : 60 + i * 3, -26 + i * 9]])); wuming([0, 0], t, { cast: t < 2.8 }); } },
{ id: 'zhishen', focus: [[2.4, [0, 0, 1]], [3.3, [0, 10, 1.14]], [5.6, [0, 10, 1.14]]], boss: 2, name: '知身无我', dur: 7, floor: 'silk', shakes: [3.4],
  steps: [[0, '刷出*三个绿圈*'], [1.6, '三名机制手各进一圈，*卸势*'], [3.8, '卸完拿到*缠丝*，后面都要用']],
  draw(t) {
    const G = [[-56, 20], [0, 56], [56, 20]]; if (t < 3.8) G.forEach(p => disk(p[0], p[1], 15, GREEN, win(t, .4, 3.8) * (1 + .3 * Math.sin(t * 7))));
    G.forEach((p, i) => { who(s => kf(s, [.9, [-14 + i * 14, 30]], [2.2, p]), t, { c: CS, name: '机制手' + '一二三'[i], parry: t > 3.2 && t < 3.8, silk: t > 3.8 }); pop(p, t, 3.4, '卸势！', '#c9ffdf', 170); burst(p, t, 3.4, GREEN, 110); pop(p, t, 4.7, '+缠丝', SILK, 170, 62); });
    crowd([[-28, 74], [30, 74], [-70, -20], [70, -20]], t, (s, q) => q); wuming([0, -34], t, { cast: t < 3.6 });
  } },
{ id: 'huizhuan', boss: 2, name: '回转愚心', dur: 11, floor: 'silk', shakes: [1],
  steps: [[0, '全员被*击退到场边*'], [2, '点名三人，沿*红箭头*往黄圈里走'], [4, '机制手把*缠丝丢在箭头路径上*'], [6.2, '踩丝减速，拖到结束就*不会进圈*']],
  draw(t) {
    const Y = [-22, 22, 66], X0 = [-82, -84, -66], X1 = [72, 74, 58]; if (t < 9.6) Y.forEach((y, i) => { disk(X1[i], y, 14, GOLD, pr(t, 1.9, 2.4) * (1 - pr(t, 9.2, 9.6))); arrow([X0[i] + 8, y], [X1[i] - 14, y], 2.6, LRED, pr(t, 2, 2.4) * (1 - pr(t, 9.2, 9.6)), t); });
    tag([72, -22], '致命黄圈', GOLD, 60);
    Y.forEach((y, i) => { const w = [-14 + i * 4, y]; if (t > 4.6) web(w, 15, pr(t, 4.6, 4.9)); lob([4 + i * 14, -52], w, t, 4 + i * .15);
      who(s => s < 2.6 ? kf(s, [.8, [-20, y * .5 + 14]], [1.3, [X0[i], y]]) : [s < 6 ? X0[i] + (s - 2.6) * (w[0] - 8 - X0[i]) / 3.4 : w[0] - 8 + Math.min(s - 6, 3.2) * 5, y], t, { c: CA, name: t > 6.2 && t < 9 ? '减速' : '点名', tag: t > 6.2 && t < 9 ? '#9fe4ff' : CA, run: t > 2.6 && t < 9.2 ? (t > 6 ? .35 : 1) : undefined }); });
    [0, 1, 2].forEach(i => who(s => kf(s, [.8, [10 + i * 6, 0]], [1.3, [40 + i * 14, -72 + i * 8]], [3, [40 + i * 14, -72 + i * 8]], [3.9, [4 + i * 14, -52]]), t, { c: CS, silk: t < 4.1 + i * .15, name: i === 1 ? '机制手' : 0 }));
    pop([0, 8], t, .95, '击退！', '#e0d4ff', 200); burst([-26, -56], t, .95, '#d6c9ff', 240); wuming([-30, -58], t, { cast: 1 });
    if (t > 9.3) pop([10, 20], t, 9.4, '安全！', '#c9ffdf', 150, 100);
  } },
{ id: 'shaoshou', boss: 2, name: '烧手之患', dur: 6, floor: 'silk', shakes: [4],
  steps: [[0, '点名两人，脚下带*金光*'], [1.5, '各自*滚去场边*，离人群远点']],
  draw(t) {
    [-1, 1].forEach((s, i) => { const f = q => kf(q, [1.4, [s * 14, 40]], [2.7, [s * 82, 14]], [3.9, [s * 82, 14]]), p = f(t); warn(t, .6, 4, (k, a) => disk(p[0], p[1], 22, k, a)); who(f, t, { c: i ? CB : CA, name: '点名', roll: t > 1.6 && t < 2.6 ? (t - 1.6) * 12.6 : 0, face: t > 1.4 ? s : 0 }); burst(p, t, 4, GOLD, 180); });
    crowd([[-16, 60], [2, 70], [18, 58], [-6, 44], [10, 40]], t, (s, q) => q); wuming([0, -14], t, { cast: t < 2 });
  } },
{ id: 'sanjiao', focus: [[4.4, [0, 0, 1]], [5.2, [16, -4, 1.12]], [6.2, [16, -4, 1.12]], [7, [0, 0, 1]], [13, [0, 0, 1]], [14.5, [0, 8, 1.2]]], boss: 2, name: '无处可逃', dur: 18, floor: 'silk', shakes: [7.6, 9.2, 10.8, 16.6],
  steps: [[0, '三名机制手先去*绿光*卸势拿丝'], [2.6, '每条边一组：*丝手在外，茧在内*'], [4.7, '丝线要*拉直*，但太远会*拉断*'], [6.6, 'BOSS 沿三条边*冲撞三次*，全部挡住'], [11, '每次都掉血，*奶妈给一个 Q*'], [13, '最后*破盾*，打不掉会*团灭*']],
  draw(t) {
    const on = win(t, 2.4, 12.8, .5), Tc = [7.6, 9.2, 10.8]; if (t < 2.4) EDGE.forEach(e => { const p = off(e, 6); disk(p[0], p[1], 13, GREEN, win(t, .2, 2.4)); }); if (on > 0) triZone(on);
    EDGE.forEach((e, i) => {
      const h = s => kf(s, [.2, off(e, -20)], [1.1, off(e, 6)], [2.8, off(e, 6)], [3.7, off(e, 17)], [4.9, off(e, 17)], [5.4, off(e, i ? 17 : 27)], [5.9, off(e, i ? 17 : 27)], [6.4, off(e, 17)], [12.9, off(e, 17)], [14, off(e, -8)]);
      const k = off(e, -17), wrap = t > 3.8 && t < 12.8; who(h, t, { c: CS, silk: t > 2, parry: t > 1.6 && t < 2.1, th: i === 1 ? -34 : 0, name: t < 13 ? '丝手' : 0, atk: t > 14 ? t : 0 }); pop(off(e, 6), t, 1.6, '卸势！', '#c9ffdf', 160, 64);
      if (wrap) { cocoon(k, t, { name: i ? 0 : '队友变茧', hit: Math.abs(t - Tc[i]) < .2 }); const far = i === 0 && t > 5.15 && t < 6.15; silkLine(h(t), k, far ? -1 : 1, t); if (far) tag(h(t), '太远会断', '#ff7a63', 168); } else who(s => kf(s, [2.6, off(e, -30)], [3.6, k], [12.9, k], [14, off(e, -20)]), t, { c: COLS[i + 4], atk: t > 14 ? t : 0 });
      burst(e.m, t, Tc[i], SILK, 180, 60); pop(e.m, t, Tc[i], '挡住！', '#fff', 170);
    });
    const b = s => { for (let i = 0; i < 3; i++) if (s < Tc[i] + .8) return kf(s, [Tc[i] - .95, i ? TRI[i] : [0, 2]], [Tc[i] - .45, EDGE[i].a], [Tc[i], lerp(EDGE[i].a, EDGE[i].b, .43)], [Tc[i] + .15, lerp(EDGE[i].a, EDGE[i].b, .38)], [Tc[i] + .6, i < 2 ? TRI[i + 1] : [0, 2]]); return [0, 2]; };
    EDGE.forEach((e, i) => { if (t > Tc[i] - .95 && t < Tc[i]) arrow(e.a, e.b, 3.6, LRED, .95, t); });
    const sh = t > 13 ? 1 - pr(t, 14, 16.6) : 0; crowd([[-13, 24], [13, 24], [-26, 21], [26, 21]], t, (s, q, i) => q, i => ({ atk: t > 14 && t < 16.6 && i !== 3 ? t + i : 0 }));
    wuming(b(t), t, { cast: 1, shield: sh, tilt: Tc.some(q => t > q - .4 && t < q) ? .25 : 0 }); if (sh > 0) bar([0, 2], 268, sh, GOLD);
    near(t, 11.4, 13, () => { ringZ(0, 16, 10, 14 + 24 * pr(t, 11.4, 12.2), '#7dff9a', win(t, 11.4, 13)); }); pop([26, 21], t, 11.4, '群疗 Q！', '#c9ffdf', 190);
    burst([0, 2], t, 16.6, GOLD, 260, 80); pop([0, 2], t, 16.6, '破盾！', GOLD, 190, 110);
    teamHp(1 - .22 * [0, 1, 2].filter(i => t > Tc[i]).length + .6 * pr(t, 11.6, 12.4));
  } },
{ id: 'nifeng', boss: 2, name: '逆风执矩', dur: 9.5, floor: 'silk', side: 1, shakes: [1.9],
  steps: [[0, '先*打掉茧*'], [1.9, '去绿圈*卸势*，拿到缠丝'], [3.7, '视角*往上抬*，看到提示就用缠丝'], [5.4, '抓着丝*荡过去*'], [7.6, '能不能直接飞过去，笔记作者没试过']],
  draw(t) {
    sideStage(q => {
      const tilt = ez(pr(t, 3.8, 4.8)) - ez(pr(t, 7, 8)), oy = -18 + tilt * 92, G = 778 + oy, hook = [960, 96 + oy]; sideImg('side1', -95, oy - 80, 2110, 1187);
      const act = pr(t, 3.9, 4.5), a0 = .74, L0 = 640, sw = t > 5.3 && t < 6.9, ang = a0 * Math.cos(Math.PI * ez(pr(t, 5.3, 6.9))), L = L0 * (1 - .16 * Math.sin(Math.PI * pr(t, 5.3, 6.9)));
      const hand = [hook[0] - Math.sin(ang) * L, hook[1] + Math.cos(ang) * L], C = [425, G]; let p = [kf(t, [.2, 230], [.8, 320], [2, 320], [2.6, 420], [4, 420], [4.9, hook[0] - Math.sin(a0) * L0]), G];
      if (sw) p = [hand[0], hand[1] + 190]; else if (t >= 6.9) { const k = pr(t, 6.9, 7.25), x0 = hook[0] + Math.sin(a0) * L0; p = [kf(t, [6.9, x0], [7.9, 1640]), lerp(hand[1] + 190, G, k) - Math.sin(k * 3.14) * 26]; }
      const free = sw || (t > 5 && t <= 5.3); shape(null, 'rgba(235,245,255,.35)', 2, () => { for (let i = -2; i < 3; i++) { c.moveTo(hook[0] + i * 70, -20); c.lineTo(...hook); } }); at(hook[0], hook[1], 1, () => { glowDot(0, 0, 60 + 40 * act, `rgba(170,235,255,${.3 + .6 * act})`); shape('#fff', null, 0, () => ell(0, 0, 9)); shape(null, '#e6f7ff', 3, () => ell(0, 0, 24 + 6 * act * Math.sin(t * 6))); });
      if (t < 1.9) at(C[0] + (t > .8 ? Math.sin(t * 50) * 5 : 0), G, 1.5, () => { glowDot(0, -62, 100, 'rgba(210,225,255,.35)'); card('cocoon', { sw: 30 }); });
      near(t, 1.9, 3.6, () => { glowDot(420, G, 170, 'rgba(79,227,154,.5)'); shape('rgba(79,227,154,.35)', GREEN, 4, () => ell(420, G, 120, 24)); });
      if (free) for (const [w, cc] of [[12, 'rgba(160,230,255,.3)'], [3.5, '#fff']]) shape(null, cc, w, () => { c.moveTo(...hook); c.lineTo(p[0] + 12, p[1] - 170); });
      if (sw) for (let i = 1; i < 5; i++) { const a = ang + i * .07; at(hook[0] - Math.sin(a) * L, hook[1] + Math.cos(a) * L + 190, 1.5, () => { c.globalAlpha = .16 / i * 2; card('ps_run2', { noShadow: 1 }); }); }
      at(p[0], p[1], 1.5, () => person({ c: CS, atk: t > .8 && t < 1.9 ? t : 0, parry: t > 2.9 && t < 3.4, run: (t > .2 && t < .8) || (t > 2 && t < 2.6) || (t > 4 && t < 4.9) || (t > 7.25 && t < 7.9) ? 1 : 0, ph: t, tilt: sw ? ang * .7 : 0, lift: sw ? .1 : 0, face: 1 }));
      sideBurst(C[0], G - 90, t, 1.9, SILK, 190); sideBurst(420, G - 90, t, 2.95, GREEN, 150); sidePop(420, G - 230, t, 2.95, '卸势！', '#c9ffdf', q); if (act > 0 && t < 6.9) sidePop(hook[0] + 130, hook[1] + 20, t, t - .5, '缠丝', '#e6f7ff', q);
    });
  } },
{ id: 'wangyou', boss: 2, name: '妄有轮转', dur: 7, floor: 'web', side: 1, shakes: [],
  steps: [[0, '视角*继续朝上*看'], [1.6, '看见*轻功*提示就按，一直按'], [5.3, '直到飞上*第二场地*']],
  draw(t) {
    sideStage(q => {
      const N = SIDE2, jt = i => 1 + i * .82, n = N.length - 1; let k = 0; while (k < n && t > jt(k)) k++;
      const seg = Math.max(0, k - 1), e = k ? ez(pr(t, jt(seg), jt(seg) + .7)) : 0, pos = k ? lerp(N[seg], N[seg + 1], e) : N[0], air = Math.sin(e * Math.PI) * (k ? 110 : 0), H = 2880, cam = cl(kf(t, ...N.map((p, i) => [i ? jt(i - 1) + .75 : .9, p[1] - 700])), 0, H - 1080), S = p => [p[0], p[1] - cam];
      sideImg('side2', 0, -cam, 1920, H); const up = e > 0 && e < 1;
      if (up) { c.save(); c.globalAlpha = .5 * Math.sin(e * 3.14); for (let i = 0; i < 22; i++) { const x = rnd(i) * 1920, y = (rnd(i + 40) * 1300 + t * 1900) % 1300 - 150; shape(null, '#e8fbff', 2 + 3 * rnd(i + 7), () => { c.moveTo(x, y); c.lineTo(x, y + 130); }); } c.restore(); }
      N.forEach((p, i) => { const [x, y] = S(p); if (i < n) { const b = k === i + 1 && t < jt(i) + .25 ? 12 * (1 - pr(t, jt(i), jt(i) + .25)) : 0; c.save(); c.translate(x, y + b); c.scale(1, .26); glowDot(0, 0, 230, 'rgba(180,240,255,.45)'); for (let j = 0; j < 9; j++) shape(null, '#effbff', 4, () => { c.moveTo(0, 0); c.lineTo(...pol(185, j * 40)); }); for (const r of [.35, .65, .95]) shape(null, '#effbff', 3.4, () => { c.moveTo(...pol(180 * r, 0)); for (let j = 1; j <= 9; j++) c.quadraticCurveTo(...pol(150 * r, j * 40 - 20), ...pol(180 * r, j * 40)); }); c.restore(); }
        if (i && t < jt(i - 1) + .12 && t > jt(i - 1) - .7) { const s = 1 + .08 * Math.sin(t * 14), on = t > jt(i - 1) - .08; at(x + (x < 960 ? 260 : -260), y - 130, s * Math.max(1, .9 * V.tu / q), () => { shape(on ? GOLD : 'rgba(255,250,238,.95)', INK, 5, () => ell(0, 0, 62)); c.fillStyle = INK; c.font = '56px ' + BRUSH; c.textAlign = 'center'; c.fillText('轻功', 0, 19); }); } });
      const f = k && N[seg + 1][0] < N[seg][0] ? -1 : 1, [x, y] = S(pos); if (up) for (let i = 1; i < 5; i++) { const g = cl(e - i * .06), m = lerp(N[seg], N[seg + 1], g), z = S(m); at(z[0], z[1] - Math.sin(g * 3.14) * 110, 1.5, () => { c.globalAlpha = .34 / i; card('pb_run2', { flip: f < 0, noShadow: 1 }); }); }
      at(x, y - air, 1.5, () => person({ c: CB, face: f, ph: t, run: 0, lift: up ? .1 : 0, roll: up ? .12 : 0 })); if (k === n) sidePop(x, y - 260, t, jt(n - 1) + .7, '到了！', '#e6f7ff', q);
    });
  } },
{ id: 'tianluo', boss: 2, name: '天罗地网', dur: 11, floor: 'web', shakes: [2.6, 4.9, 9],
  steps: [[0, '*天罗*是内圈，先往*外*跑'], [2.8, '*地网*是外圈，再往*里*跑'], [5.8, '后面还有一次地网，黄光类似*河伯*，注意看']],
  draw(t) {
    warn(t, .7, 2.6, (k, a) => disk(0, 0, 48, k, a)); warn(t, 3, 4.9, (k, a) => ringZ(0, 0, 48, 97, k, a));
    if (t > 7) { const r = (t - 7) * 34; if (r < 97) ringZ(0, 0, Math.max(0, r - 6), r, GOLD, 1.3); }
    near(t, .7, 2.6, () => tag([0, 0], '天罗 · 内圈', GOLD, 268, 1)); near(t, 3, 4.9, () => tag([0, 0], '地网 · 外圈', GOLD, 268, 1));
    const g = i => i * 60 + 60; crowd([0, 1, 2, 3, 4, 5], t, (s, q) => { const r = kf(s, [.9, 34], [2.2, 68], [3, 68], [4.4, 30], [6, 30], [6.8, 56]); return pol(r, g(q)); }, i => ({ parry: Math.abs(t - 8.65) < .3 }));
    for (let i = 0; i < 6; i++) if (Math.abs(t - 8.65) < .5) burst(pol(56, g(i)), t, 8.62, '#cfe9ff', 80); pop([0, 60], t, 8.62, '格！', '#d6ecff', 170, 90); wuming([0, 0], t, { cast: 1 });
  } },
{ id: 'kunyu', focus: [[4.6, [0, 0, 1]], [6, [0, 0, 1.1]], [8, [0, 0, 1.1]]], boss: 2, name: '困欲则生', dur: 10.5, floor: 'web', shakes: [6.4],
  steps: [[0, '绿圈卸势拿丝，同时点名*两道金光*'], [2.6, '同「无处可逃」：把队友*变成茧*'], [4.4, '在两条金光上各*拉一道直线*'], [6.3, '被击飞的人撞上丝线，*挡住*'], [8.4, '若出「入如欲网」：卸势后*抬头交互*']],
  draw(t) {
    [-1, 1].forEach((s, i) => {
      const x = s * 54, H = q => kf(q, [.4, [s * 26, -58]], [1, [s * 30, -52]], [2.3, [s * 30, -52]], [3.6, [x, -34]]), N = q => kf(q, [2.4, [s * 30, 66]], [3.7, [x, 38]]), hitX = x - s * 7;
      if (t < 2.4) disk(s * 30, -52, 13, GREEN, win(t, .3, 2.4)); pop([s * 30, -52], t, 1.8, '卸势！', '#c9ffdf', 160, 64);
      if (t < 7.2) { beam([s * 18, 2], [s * 92, 2], 6, GOLD, (.35 + .45 * pr(t, 1, 6.2)) * win(t, .9, 7.2)); arrow([s * 24, 2], [s * 94, 2], 3, '#ffe27a', win(t, .9, 7.2), t); }
      who(H, t, { c: CS, silk: t > 2.1, parry: t > 1.7 && t < 2.2, name: '丝手' }); if (t > 4) { cocoon(N(t), t, { name: '队友变茧', th: -34, hit: t > 6.4 && t < 6.7 }); silkLine(H(t), N(t), 1, t); } else who(N, t, { c: COLS[i + 2], name: '没被点名' });
      who(q => q < 6.1 ? [s * 20, 2] : kf(q, [6.1, [s * 20, 2]], [6.4, [hitX, 2]], [6.7, [hitX - s * 5, 2]]), t, { c: CA, name: t < 6 || t > 7 ? '金光点名' : 0, lift: t > 6.1 && t < 6.7 ? 16 : 0, tilt: t > 6.1 && t < 6.6 ? -.5 : 0, face: t > 6 ? -s : s, run: 0 });
      burst([hitX, 2], t, 6.4, SILK, 170); pop([hitX, 2], t, 6.42, '挡住！', '#fff', 170);
    });
    crowd([[-8, 74], [10, 78]], t, (s, q) => q); wuming([0, -6], t, { cast: t < 6.6 });
  } },
{ id: 'zhuwang', focus: [[2.2, [0, 0, 1]], [4, [20, 6, 1.14]], [9.6, [20, 6, 1.14]]], boss: 2, name: '蛛网主线', dur: 10, floor: 'web', shakes: [],
  steps: [[0, '站在*白色主线*上会被带着往外滑'], [2, '被点名的人*抱团到同一条主线*'], [4.2, '机制手把*缠丝叠在一起*丢上去'], [6, '越叠越慢，没点名的*避开白线*']],
  draw(t) {
    cobweb(t); const D = [[0, 26], [120, 26], [240, 26]], out = t => 34 + Math.min(Math.max(0, t - 3.4), 1.8) * 12 + Math.max(0, t - 5.2) * 1.7;
    D.forEach(([a, r], i) => who(s => { const p0 = pol(r + Math.min(s, 1.7) * 9, a), g = pol(out(s) + (i - 1) * 1, 0); return kf(s, [1.8, p0], [3.2, [g[0] + [0, -11, -11][i], g[1] + [0, 9, -9][i]]]); }, t, { c: CA, name: t < 2.6 ? '点名' + '一二三'[i] : i === 2 && t > 3.1 ? '抱团' : 0, run: t > 5.2 ? .25 : undefined }));
    if (t < 1.9) D.forEach(([a]) => arrow(pol(48, a), pol(72, a), 4, LRED, win(t, .2, 1.9), t)); near(t, 3.4, 9.6, () => arrow([74, 0], [92, 0], 4, LRED, t < 5 ? .95 : .35, t < 5 ? t : t * .2));
    for (let i = 0; i < 4; i++) { const t0 = 4.2 + i * .3, w = [62 + (i % 2) * 5, (i - 1.5) * 4], k = pr(t, t0, t0 + .6); if (k >= 1) web(w, 14, .9); lob([22 + (i % 3) * 14, 54], w, t, t0, .6); }
    [0, 1, 2].forEach(i => who(s => kf(s, [2.2, [-14 + i * 17, 76]], [3.8, [22 + i * 14, 54]]), t, { c: CS, silk: t < 4.4 + i * .3, name: i === 1 ? '机制手' : 0, look: 90 })); if (t > 5.6) tag([64, 0], '减速叠加', '#9fe4ff', -62, 1);
    crowd([[-58, 32], [-56, -34]], t, (s, q) => q); wuming([0, -4], t, { cast: t < 2 });
  } },
];

// 侧视场景：以 1920 宽为基准的坐标
const SIDE2 = [[780, 2700], [1160, 2330], [760, 1960], [1170, 1590], [780, 1220], [1000, 800]];
function sideStage(f) { const q = V.w / 1920, keep = [V.u, V.sp]; c.save(); c.translate(0, (V.h - 1080 * q) * (V.h > 1080 * q ? .5 : .15)); c.scale(q, q); V.u = 1; V.sp = .3; f(q); [V.u, V.sp] = keep; c.restore(); }
function sideImg(k, x, y, w, h) { const i = IM[k]; if (i) c.drawImage(i, x, y, w, h); else { c.fillStyle = '#26315a'; c.fillRect(x, y, w, h); c.fillStyle = '#39457a'; if (k === 'side1') { c.fillRect(x, y + h * .72, w * .3, h); c.fillRect(x + w * .7, y + h * .72, w * .3, h); } } }
function sidePop(x, y, t, t0, s, col, q) { const k = t - t0; if (k < 0 || k > 1.25) return; at(x, y - k * 14, (k < .14 ? 1.9 - k / .14 * .9 : 1) * Math.max(1, 1.1 * V.tu / q), () => { c.rotate(-.05); c.globalAlpha = 1 - pr(k, .9, 1.25); c.font = '84px ' + BRUSH; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#2a1218'; c.lineWidth = 14; c.strokeText(s, 0, 0); c.fillStyle = col; c.fillText(s, 0, 0); }); }
function sideBurst(x, y, t, t0, col, r) { const k = pr(t, t0, t0 + .45); if (k <= 0 || k >= 1) return; at(x, y, 1, () => { c.globalAlpha = 1 - k; glowDot(0, 0, r, 'rgba(255,250,230,.7)'); for (const [m, cc] of [[1, col], [.55, '#fff']]) shape(cc, null, 0, () => { for (let i = 0; i < 16; i++) { const d = (i % 2 ? .18 : .7 + .5 * rnd(i)) * r * m * (.5 + k * .6); c.lineTo(Math.cos(i * .3927) * d, Math.sin(i * .3927) * d); } c.closePath(); }); }); }
function dome(p, a, b, al) { const [x, y, z] = P(...p); over(() => at(x, y - 50 * V.u * z, z, () => { c.save(); c.globalAlpha = al; c.globalCompositeOperation = 'lighter'; shape('rgba(120,225,255,.22)', '#c9f6ff', 4, () => ell(0, 0, a, b)); shape(null, '#fff', 5, () => c.ellipse(0, 0, a * .93, b * .88, 0, 3.6, 4.5)); c.restore(); })); }
const beamGround = (a, b) => line(a, b, 14, GOLD, .35);

function drawScene(sc, t, still, near = 0) {
  let sh = 0, punch = 0; impact = 0;
  for (const s of sc.shakes) { if (t > s && t < s + .4) sh = Math.sin(t * 80) * 11 * V.u * (1 - (t - s) / .4); if (t > s) punch += .075 * Math.exp(-(t - s) * 4.5); if (t > s - .14 && t < s + .32) impact = 1; }
  const intro = 1 - ez(pr(t, 0, 1.5)), f = sc.focus ? kf(t, ...sc.focus) : [0, 0, 1];
  camera({ yaw: sc.side ? 0 : ORB.yaw + (still ? 0 : .15 * intro + .055 * Math.sin(t * .42 + sc.name.charCodeAt(0))), tx: f[0], ty: f[1], zoom: (sc.side ? 1 : ORB.zoom) * (still ? 1 : f[2] * (1 + punch + .09 * intro + near)) });
  c.save(); if (sh) { c.translate(V.w / 2 + sh, V.h / 2 + sh * .6); c.scale(1.016, 1.016); c.translate(-V.w / 2, -V.h / 2); }
  floor(sc.floor, sc.side); hudHp = null; sc.draw(t); flush(t); c.restore();
}
