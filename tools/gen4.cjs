// Chapter 4 seviye üreticisi — "149 tarzı" (27 Kas): top yaya düşer / çizgiyle yaya yollanır, yay fırlatır; hedef ya
// kapalı kutuda (yalnız havadaki portal ağzından girilir) ya da havadaki üstü açık kupada. Çizim alanı altta.
// Rastgele yerleşim üretir, portal ağzını/kupayı yay fırlatışlarının nadiren geçtiği bir noktaya koyar, sonra rastgele
// 1–2 çizgi yoklamasıyla zorluğu ölçer ve katman bandına uyanı yazar.
// Kullanım: node tools/gen4.cjs <tür> <katman> <adet> <tohum> [süreSn] > çıktı.jsonl
//   tür: pad (1 yay + portal kutu) | cup (1–2 yay + kupa) | twin (2 yay + portal kutu) | rico (yay + havada duvar/diken) | mix
//   katman: easy | mid | hard
// Ölçüler: w1/w2 = rastgele 1/2 çizgide kazanma %, rAvg = kazananların ±3 sağlamlık ortalaması, rBest = en iyisi.
const Ph = require('../js/physics.js'), { presentable } = require('./lib4.cjs');
const [KIND, TIER, COUNT = 5, SEED = 1, SECS = 900] = process.argv.slice(2).map((v, i) => i < 2 ? v : +v);
let seed = 1000 + SEED * 7919; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const U = (a, b) => a + rnd() * (b - a), I = (a, b) => Math.floor(U(a, b + 1)), pick = a => a[Math.floor(rnd() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, R = Ph.P.R;
const BANDS = {   // w = max(w1, w2)
  easy: { w: [1.5, 14], rAvg: 0.35, rBest: 0.75 },
  mid: { w: [0.6, 3.5], rAvg: 0.25, rBest: 0.6 },
  hard: { w: [0.2, 1.4], rAvg: 0.18, rBest: 0.5 },
};
const band = BANDS[TIER];
const r0 = v => Math.round(v);

function spring(cx, cy, half, deg) {
  const a = deg * Math.PI / 180, dx = Math.cos(a) * half, dy = Math.sin(a) * half;
  return { type: 'spring', a: [r0(cx - dx), r0(cy - dy)], b: [r0(cx + dx), r0(cy + dy)] };
}
const wall = (a, b, type = 'wall') => ({ type, a: a.map(r0), b: b.map(r0) });
function box(x0, y0) {   // iç 120x110, hedef zemine yakın, portal çıkışı üst ortada
  return { walls: [wall([x0, y0], [x0 + 120, y0]), wall([x0, y0], [x0, y0 + 110]), wall([x0 + 120, y0], [x0 + 120, y0 + 110]), wall([x0, y0 + 110], [x0 + 120, y0 + 110])],
    goal: { x: x0 + 60, y: y0 + 80, r: 28 }, exit: [x0 + 60, y0 + 36], rect: [x0 - 6, y0 - 6, 132, 122] };
}
function cup(cx, cy) {   // üstü açık: cy = ağız, zemin cy+70
  return { walls: [wall([cx - 48, cy], [cx - 48, cy + 70]), wall([cx - 48, cy + 70], [cx + 48, cy + 70]), wall([cx + 48, cy], [cx + 48, cy + 70])],
    goal: { x: cx, y: cy + 44, r: 26 }, rect: [cx - 54, cy - 6, 108, 82] };
}
const inRect = (x, y, r, m = 0) => x > r[0] - m && x < r[0] + r[2] + m && y > r[1] - m && y < r[1] + r[3] + m;
const segDist = (x, y, o) => { const c = Ph.closest(x, y, { ax: o.a[0], ay: o.a[1], bx: o.b[0], by: o.b[1] }); return Math.hypot(x - c[0], y - c[1]); };

function randLine(lv, y0) {
  for (let k = 0; k < 400; k++) {
    const ax = U(0, 400), ay = U(y0 + 2, 698), ang = U(0, Math.PI * 2), len = U(40, 200);
    const l = [[ax, ay], [clamp(ax + Math.cos(ang) * len, 0, 400), clamp(ay + Math.sin(ang) * len, 0, 700)]];
    if (Ph.validLine(lv, l[0], l[1])) return l;
  }
  return null;
}
function sample(lv, k) { const ls = []; for (let i = 0; i < k; i++) { const l = randLine(lv, lv.noDraw[0][3]); if (!l) return null; ls.push(l); } return Ph.inkOf(ls) <= lv.ink ? ls : null; }
const jit = ls => ls.map(l => l.map(p => [p[0] + (rnd() - .5) * 6, p[1] + (rnd() - .5) * 6]));
const robust = (lv, ls, n = 16) => { let ok = 0; for (let i = 0; i < n; i++) if (Ph.run(lv, jit(ls)).state === 'win') ok++; return ok / n; };

function evaluate(lv, N) {
  const out = { w: {}, robs: [], best: null };
  for (const k of [1, 2]) {
    let win = 0, tried = 0;
    for (let n = 0; n < N; n++) {
      const ls = sample(lv, k); if (!ls) continue; tried++;
      if (Ph.run(lv, ls).state !== 'win') continue;
      win++;
      if (out.robs.length < 40) {
        const r = robust(lv, ls); out.robs.push(r);
        if (!out.best || r > out.best.r || (r === out.best.r && Ph.inkOf(ls) < out.best.ink)) out.best = { r, ink: r0(Ph.inkOf(ls)), lines: ls.map(l => l.map(p => p.map(r0))) };
      }
    }
    out.w[k] = tried ? 100 * win / tried : 0;
  }
  out.wMax = Math.max(out.w[1], out.w[2]);
  out.rAvg = out.robs.length ? out.robs.reduce((a, b) => a + b, 0) / out.robs.length : 0;
  out.rBest = out.best ? out.best.r : 0;
  return out;
}
const passes = (e, loose) => {
  const lo = loose ? band.w[0] * 0.5 : band.w[0], hi = loose ? band.w[1] * 1.6 : band.w[1];
  return e.wMax >= lo && e.wMax <= hi && e.rBest >= (loose ? band.rBest - 0.2 : band.rBest) && e.rAvg >= (loose ? band.rAvg - 0.1 : band.rAvg);
};

// ---- yerleşim ----
function layout() {
  const y0 = pick([480, 500, 520, 540]), ball = [I(40, 360), 60], obs = [];
  const nSpr = KIND === 'pad' ? 1 : KIND === 'twin' ? 2 : KIND === 'cup' ? I(1, 2) : I(1, 2);
  const springs = [];
  for (let i = 0; i < nSpr; i++) {
    for (let t = 0; t < 30; t++) {
      const steep = KIND === 'mix' && rnd() < 0.25;
      const deg = (rnd() < .5 ? -1 : 1) * (steep ? U(35, 55) : U(12, 30)), half = U(48, 68);
      const cx = nSpr === 2 ? (i === 0 ? U(60, 170) : U(230, 340)) : U(60, 340), cy = U(Math.max(y0 + 70, 590), 655);
      const s = spring(cx, cy, half, deg);
      if ([s.a, s.b].some(p => p[0] < 8 || p[0] > 392 || p[1] > 682 || p[1] < y0 + 30)) continue;
      springs.push(s); break;
    }
  }
  if (springs.length < nSpr) return null;
  obs.push(...springs);
  // havadaki ekler (rico/mix): sekme duvarı ya da diken
  const extras = KIND === 'rico' ? I(1, 2) : KIND === 'mix' ? I(0, 2) : 0;
  for (let i = 0, guard = 0; i < extras && guard < 60; guard++) {
    const haz = rnd() < 0.45, len = U(60, haz ? 140 : 120), ang = haz ? U(-20, 20) : U(-70, 70);
    const cx = U(40, 360), cy = U(140, y0 - 40), a = ang * Math.PI / 180;
    const o = wall([cx - Math.cos(a) * len / 2, cy - Math.sin(a) * len / 2], [cx + Math.cos(a) * len / 2, cy + Math.sin(a) * len / 2], haz ? 'hazard' : 'wall');
    if ([o.a, o.b].some(p => p[0] < 0 || p[0] > 400)) continue;
    if (segDist(ball[0], cy, o) < R + 14 || Math.min(Math.abs(o.a[0] - ball[0]), Math.abs(o.b[0] - ball[0])) < 20 && Math.min(o.a[0], o.b[0]) < ball[0] && Math.max(o.a[0], o.b[0]) > ball[0]) continue;
    obs.push(o); i++;
  }
  if (KIND === 'rico' && obs.length - springs.length < 1) return null;
  obs.push(wall([0, 696], [400, 696], 'hazard'));
  const goalType = KIND === 'cup' ? 'cup' : KIND === 'rico' || KIND === 'mix' ? pick(['box', 'box', 'cup']) : 'box';
  return { y0, ball, obs, springs, goalType };
}

function build(L, target) {
  const lv = { id: 0, name: 'gen', ball: L.ball, ink: pick([300, 320, 340, 360]), maxLines: 2, noDraw: [[0, 0, 400, L.y0]], obstacles: L.obs.slice(), goal: { x: -999, y: -999, r: 1 } };
  if (!target) return lv;
  if (L.goalType === 'box') {
    const B = target.box;
    lv.obstacles.push(...B.walls, { type: 'portal', a: target.mouth, b: B.exit, r: target.r });
    lv.goal = B.goal;
  } else { lv.obstacles.push(...target.cup.walls); lv.goal = target.cup.goal; }
  return lv;
}

// Kutu yeri (portal türü): yaylardan ve top sütunundan uzak, noDraw içinde
function placeBox(L) {
  for (let t = 0; t < 40; t++) {
    const x0 = I(10, 270), y0b = I(140, L.y0 - 140), B = box(x0, y0b);
    if (Math.abs(L.ball[0] - (x0 + 60)) < 60 + R + 14) continue;
    if (L.obs.some(o => o.type !== 'spring' && o.a[1] < 690 && [o.a, o.b, [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2]].some(p => inRect(p[0], p[1], B.rect, 16)))) continue;
    return B;
  }
  return null;
}

// Yay temasından sonra yolun geçtiği noktalar (aday ağız/kupa)
function launchPoints(lv, L, M) {
  const pts = [];
  for (let n = 0; n < M; n++) {
    const ls = sample(lv, rnd() < .5 ? 1 : 2); if (!ls) continue;
    const path = Ph.run(lv, ls, true).path;
    const hit = path.findIndex(p => L.springs.some(s => segDist(p[0], p[1], s) < R + 10));
    if (hit < 0) continue;
    for (let i = hit + 12; i < path.length; i += 4) pts.push({ x: path[i][0], y: path[i][1], vy: path[i][1] - path[i - 1][1], n });
  }
  return pts;
}

function tryLayout() {
  const L = layout(); if (!L) return null;
  const base = build(L);
  // top önce çizim alanına inmeli (havadaki bir şeye çarpmadan)
  const free = Ph.run({ ...base, goal: { x: -999, y: -999, r: 1 } }, [], true).path;
  const dev = free.findIndex(p => Math.abs(p[0] - L.ball[0]) > 1);
  if (dev >= 0 && free[dev][1] < L.y0 - 10) return null;
  const B = L.goalType === 'box' ? placeBox(L) : null;
  if (L.goalType === 'box' && !B) return null;
  const probe = B ? { ...base, obstacles: base.obstacles.concat(B.walls) } : base;
  const pts = launchPoints(probe, L, 260);
  if (pts.length < 20) return null;
  // ızgara: hücre başına kaç farklı deneme geçti
  const cells = new Map();
  for (const p of pts) {
    const key = Math.round(p.x / 20) + ',' + Math.round(p.y / 20);
    if (!cells.has(key)) cells.set(key, { x: p.x, y: p.y, vy: p.vy, ns: new Set() });
    cells.get(key).ns.add(p.n);
  }
  const ok = [];
  for (const c of cells.values()) {
    const { x, y } = c;
    if (L.goalType === 'box') {
      const r = 22;
      if (x < r + 8 || x > 400 - r - 8 || y < r + 30 || y > L.y0 - r - 12) continue;
      if (inRect(x, y, B.rect, r + 14) || Math.abs(x - L.ball[0]) < r + R + 14) continue;
      if (L.obs.some(o => o.type !== 'spring' && o.a[1] < 690 && segDist(x, y, o) < r + 12)) continue;
      if (TIER === 'hard' && Math.hypot(x - (B.rect[0] + 66), y - (B.rect[1] + 61)) < 150) continue;   // 149 gibi: ağız hedeften uzak
      ok.push({ c, mouth: [r0(x), r0(y)], box: B, r });
    } else {
      if (c.vy <= 0) continue;
      const cx = r0(x), cy = r0(y - 10), C = cup(cx, cy);
      if (cx < 60 || cx > 340 || cy < 120 || cy + 80 > L.y0 - 10) continue;
      if (Math.abs(cx - L.ball[0]) < 54 + R + 14) continue;
      if (L.obs.some(o => o.type !== 'spring' && o.a[1] < 690 && [o.a, o.b, [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2]].some(p => inRect(p[0], p[1], C.rect, 18)))) continue;
      ok.push({ c, cup: C });
    }
  }
  // nadir hücreler önce (zor), ama en az 2 farklı denemenin geçtiği
  const hits = c => c.c.ns.size;
  const order = ok.filter(o => hits(o) >= 2).sort((a, b) => TIER === 'easy' ? hits(b) - hits(a) : hits(a) - hits(b));
  const tryList = TIER === 'easy' ? order.slice(0, 4) : order.filter((_, i) => i % Math.max(1, Math.floor(order.length / 5)) === 0).slice(0, 5);
  for (const t of tryList) {
    const lv = build(L, t);
    const nl = Ph.run(lv, []); if (nl.state === 'win') continue;
    const e0 = evaluate(lv, 700); if (!passes(e0, true)) continue;
    // yardımcısız (yay/portal yok) kazanılmamalı
    const plain = { ...lv, obstacles: lv.obstacles.filter(o => o.type !== 'spring' && o.type !== 'portal') };
    let pw = 0; for (let n = 0; n < 500 && !pw; n++) { const ls = sample(plain, 1 + (n % 2)); if (ls && Ph.run(plain, ls).state === 'win') pw++; }
    if (pw) continue;
    if (presentable(lv, e0.best.lines, KIND === 'rico')) continue;
    const e = evaluate(lv, 5000); if (!passes(e, false)) continue;
    if (presentable(lv, e.best.lines, KIND === 'rico')) continue;
    return { kind: KIND, tier: TIER, w1: +e.w[1].toFixed(2), w2: +e.w[2].toFixed(2), rAvg: +e.rAvg.toFixed(2), rBest: e.rBest, best: e.best, level: lv };
  }
  return null;
}

const t0 = Date.now(); let got = 0, tries = 0;
while (got < COUNT && (Date.now() - t0) / 1000 < SECS) {
  tries++;
  const r = tryLayout();
  if (r) { got++; process.stdout.write(JSON.stringify(r) + '\n'); process.stderr.write(`${KIND}/${TIER} #${got} (deneme ${tries}) w1 ${r.w1} w2 ${r.w2} rAvg ${r.rAvg} rBest ${r.rBest}\n`); }
}
process.stderr.write(`${KIND}/${TIER}: ${got}/${COUNT}, ${tries} yerleşim, ${Math.round((Date.now() - t0) / 1000)} sn\n`);
