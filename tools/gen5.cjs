// Chapter 5–10 seviye üreticisi (27 Kas). Her chapter yeni bir mekanik getirir; bölüm (section) = mekaniğin bir kullanımı.
// Akış: yerleşim (yay/portal isteğe bağlı + bölümün parçaları) → hedef, mekaniğin devreye girdiği yolların nadir geçtiği yere
// (çizgiyle tek başına ulaşılamayan) → kontroller: çizgisiz kaybeder, mekanik etkisizleşince (neutral) hiçbir çizgi kazanmaz,
// yuvarlanmış en iyi çözüm kazanır (lib4.presentable). Zorluk sonra score4.cjs (resmî çözücü) ile ölçülür.
// Kullanım: node tools/gen5.cjs <chapter 5-10> <section 1-5> <adet> <tohum> [sn] > gen-out/ch5-s1-<tohum>.jsonl
const Ph = require('../js/physics.js'), { presentable } = require('./lib4.cjs');
const [CHN, SEC, COUNT = 6, SEED = 1, SECS = 500] = process.argv.slice(2).map(Number);
// mulberry32 (eski LCG, çarpım 2^53'ü aşınca kısa döngüye giriyor ve aynı yerleşimleri tekrar üretiyordu)
let seed = (5000 + CHN * 1009 + SEC * 101 + SEED * 7919) >>> 0;
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const U = (a, b) => a + rnd() * (b - a), I = (a, b) => Math.floor(U(a, b + 1)), pick = a => a[Math.floor(rnd() * a.length)], chance = p => rnd() < p;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, R = Ph.P.R, r0 = v => Math.round(v);
const segDist = (x, y, o) => { const c = Ph.closest(x, y, { ax: o.a[0], ay: o.a[1], bx: o.b[0], by: o.b[1] }); return Math.hypot(x - c[0], y - c[1]); };
const inRect = (x, y, r, m = 0) => x > r[0] - m && x < r[0] + r[2] + m && y > r[1] - m && y < r[1] + r[3] + m;

// ---- parça yardımcıları ----
const seg = (type, a, b, extra = {}) => ({ type, a: a.map(r0), b: b.map(r0), ...extra });
function airSeg(L, type, len, ang, extra) {   // havada (noDraw içinde) top sütununa değmeyen parça
  for (let t = 0; t < 40; t++) {
    const l = U(...len), a = U(...ang) * Math.PI / 180, cx = U(30, 370), cy = U(130, L.y0 - 40);
    const o = seg(type, [cx - Math.cos(a) * l / 2, cy - Math.sin(a) * l / 2], [cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2], extra);
    if ([o.a, o.b].some(p => p[0] < 4 || p[0] > 396)) continue;
    if (Math.min(o.a[0], o.b[0]) - 18 < L.ball[0] && Math.max(o.a[0], o.b[0]) + 18 > L.ball[0]) continue;
    if (L.obs.some(q => q.a && segDist((o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2, q) < 40)) continue;
    return o;
  }
  return null;
}
function colSeg(L, type, len, ang, extra) {   // topun düşüş sütununda: top ilk iş olarak bu parçaya düşer
  for (let t = 0; t < 30; t++) {
    const l = U(...len), a = U(...ang) * Math.PI / 180, cx = L.ball[0] + U(-l / 3, l / 3), cy = U(150, L.y0 - 60);
    const o = seg(type, [cx - Math.cos(a) * l / 2, cy - Math.sin(a) * l / 2], [cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2], extra);
    if ([o.a, o.b].some(p => p[0] < 4 || p[0] > 396)) continue;
    return o;
  }
  return null;
}
function lowSeg(L, type, len, ang, extra) {   // çizim alanında (alt kısım) parça — top üstüne düşebilir
  for (let t = 0; t < 40; t++) {
    const l = U(...len), a = U(...ang) * Math.PI / 180, cx = U(40, 360), cy = U(L.y0 + 40, 660);
    const o = seg(type, [cx - Math.cos(a) * l / 2, cy - Math.sin(a) * l / 2], [cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2], extra);
    if ([o.a, o.b].some(p => p[0] < 4 || p[0] > 396 || p[1] > 684)) continue;
    if (L.obs.some(q => q.a && segDist((o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2, q) < 40)) continue;
    return o;
  }
  return null;
}
function peg(L) {
  for (let t = 0; t < 30; t++) {
    const c = [r0(U(30, 370)), r0(U(140, L.y0 - 30))], r = I(10, 18);
    if (Math.abs(c[0] - L.ball[0]) < r + R + 10) continue;
    if (L.obs.some(q => (q.c && Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < 50) || (q.a && segDist(c[0], c[1], q) < r + 30))) continue;
    return { type: 'peg', c, r };
  }
  return null;
}
function zone(L, type, w, h, yr, extra) {
  const W = I(...w), H = I(...h), x = I(0, 400 - W), y = I(yr[0], Math.max(yr[0], yr[1] - H));
  return { type, rect: [x, y, W, H], ...extra };
}
function magnet(L, k, near = chance(.5)) {
  for (let t = 0; t < 30; t++) {
    const r = I(80, 140), c = near ? [r0(clamp(L.ball[0] + (chance(.5) ? 1 : -1) * U(40, r * .8), 30, 370)), r0(U(180, L.y0 - 20))] : [r0(U(50, 350)), r0(U(160, L.y0 + 60))];
    if (Math.abs(c[0] - L.ball[0]) < 30) continue;
    if (L.obs.some(q => q.type === 'magnet' && Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < 120)) continue;
    return { type: 'magnet', c, r, k: r0(k) };
  }
  return null;
}
function spring(L, i, n) {
  for (let t = 0; t < 30; t++) {
    const deg = (chance(.5) ? -1 : 1) * U(12, 30), half = U(48, 66);
    const cx = n === 2 ? (i === 0 ? U(60, 170) : U(230, 340)) : U(60, 340), cy = U(Math.max(L.y0 + 70, 590), 655);
    const a = deg * Math.PI / 180, o = seg('spring', [cx - Math.cos(a) * half, cy - Math.sin(a) * half], [cx + Math.cos(a) * half, cy + Math.sin(a) * half]);
    if ([o.a, o.b].some(p => p[0] < 8 || p[0] > 392 || p[1] > 682)) continue;
    return o;
  }
  return null;
}
const boxWalls = (x0, y0, w, h, top = 'wall', topExtra = {}) => [seg(top, [x0, y0], [x0 + w, y0], topExtra), seg('wall', [x0, y0], [x0, y0 + h]), seg('wall', [x0 + w, y0], [x0 + w, y0 + h]), seg('wall', [x0, y0 + h], [x0 + w, y0 + h])];

// ---- chapter yapılandırmaları ----
// sec: { name, springs:[min,max], goals:[...], y0:[...], make(L) → parçaları L.obs'a ekler }, neutral(o) → etkisiz hali (null = kaldır)
const glassTo = o => o.type === 'glass' || o.type === 'snow' || o.type === 'ice' ? { ...o, type: 'wall' } : o;
const CHAPTERS = {
  5: { neutral: glassTo, secs: [
    { name: 'Glass Panes', springs: [0, 1], goals: ['open', 'cup'], y0: [440, 480, 520], col: true, make(L) { L.add(colSeg(L, 'glass', [70, 130], [-35, 35])); if (chance(.5)) L.add(airSeg(L, 'glass', [70, 130], [-45, 45])); if (chance(.4)) L.add(peg(L)); } },
    { name: 'Glass Lids', springs: [0, 1], goals: ['lid'], y0: [440, 480, 520], make(L) { if (chance(.5)) L.add(airSeg(L, 'glass', [60, 120], [-45, 45])); if (chance(.5)) L.add(peg(L)); } },
    { name: 'Snowdrifts', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], col: true, make(L) { L.add(colSeg(L, 'snow', [70, 130], [-30, 30])); if (chance(.5)) L.add(chance(.5) ? airSeg(L, 'snow', [70, 130], [-30, 30]) : lowSeg(L, 'snow', [60, 110], [-25, 25])); } },
    { name: 'Peg Field', springs: [0, 1], goals: ['open', 'cup', 'lid'], y0: [440, 480, 520], make(L) { for (let i = 0; i < I(3, 6); i++) L.add(peg(L)); L.add(airSeg(L, 'glass', [60, 120], [-50, 50])); } },
    { name: 'Avalanche', springs: [1, 2], goals: ['open', 'cup', 'box', 'lid'], y0: [480, 520], make(L) { L.add(airSeg(L, 'glass', [60, 120], [-50, 50])); L.add(airSeg(L, 'snow', [60, 110], [-30, 30])); for (let i = 0; i < I(0, 3); i++) L.add(peg(L)); } },
  ] },
  6: { neutral: o => o.type === 'wind' ? null : o, secs: [
    { name: 'Breeze', springs: [0, 1], goals: ['open', 'cup'], y0: [440, 480, 520], make(L) { L.add(zone(L, 'wind', [140, 300], [100, 220], [120, L.y0 + 80], { f: [r0((chance(.5) ? 1 : -1) * U(400, 1000)), 0] })); } },
    { name: 'Updraft', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], make(L) { L.add(zone(L, 'wind', [70, 140], [250, 420], [100, 690], { f: [0, -r0(U(1150, 1700))] })); } },
    { name: 'Crosswinds', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], make(L) { const d = chance(.5) ? 1 : -1; L.add(zone(L, 'wind', [140, 260], [90, 160], [120, 330], { f: [r0(d * U(500, 1000)), 0] })); L.add(zone(L, 'wind', [140, 260], [90, 160], [340, L.y0 + 60], { f: [r0(-d * U(500, 1000)), 0] })); } },
    { name: 'Gusts & Springs', springs: [1, 2], goals: ['box', 'cup'], y0: [480, 520], make(L) { L.add(zone(L, 'wind', [120, 260], [100, 220], [120, L.y0], { f: [r0((chance(.5) ? 1 : -1) * U(400, 900)), r0(U(-300, 0))] })); } },
    { name: 'Storm', springs: [0, 2], goals: ['open', 'cup', 'box', 'lid'], y0: [480, 520], make(L) { for (let i = 0; i < 2; i++) L.add(zone(L, 'wind', [100, 220], [90, 200], [120, L.y0 + 60], { f: [r0(U(-1000, 1000)), r0(U(-900, 200))] })); for (let i = 0; i < I(0, 3); i++) L.add(peg(L)); } },
  ] },
  7: { neutral: o => o.type === 'magnet' ? null : o, secs: [
    { name: 'Attraction', springs: [0, 1], goals: ['open', 'cup'], y0: [440, 480, 520], make(L) { L.add(magnet(L, U(1400, 2600))); } },
    { name: 'Repulsion', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], make(L) { L.add(magnet(L, -U(1400, 2600))); } },
    { name: 'Orbits', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], make(L) { L.add(magnet(L, U(1400, 2400))); L.add(magnet(L, -U(1400, 2400))); } },
    { name: 'Magnetic Warp', springs: [1, 2], goals: ['box', 'lid'], y0: [480, 520], make(L) { L.add(magnet(L, (chance(.5) ? 1 : -1) * U(1400, 2400))); } },
    { name: 'Overload', springs: [0, 2], goals: ['open', 'cup', 'box', 'lid'], y0: [480, 520], make(L) { for (let i = 0; i < I(2, 3); i++) L.add(magnet(L, (chance(.5) ? 1 : -1) * U(1300, 2400))); if (chance(.5)) L.add(airSeg(L, 'glass', [60, 110], [-50, 50])); } },
  ] },
  8: { neutral: o => o.type === 'water' ? null : o, secs: [
    { name: 'Splash', springs: [0, 1], goals: ['open', 'cup'], y0: [440, 480, 520], make(L) { L.add(zone(L, 'water', [120, 260], [100, 200], [200, L.y0 + 60], {})); } },
    { name: 'Float', springs: [0, 1], goals: ['open'], y0: [440, 480, 520], make(L) { L.add(zone(L, 'water', [100, 220], [140, 260], [260, 690], { lift: +U(1.4, 2.2).toFixed(2) })); } },
    { name: 'Currents', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], make(L) { const z = zone(L, 'water', [140, 280], [110, 200], [200, L.y0 + 60], {}); L.add(z); L.add({ type: 'wind', rect: z.rect.slice(), f: [r0((chance(.5) ? 1 : -1) * U(700, 1400)), 0] }); } },
    { name: 'Deep Dive', springs: [1, 2], goals: ['box', 'cup'], y0: [480, 520], make(L) { L.add(zone(L, 'water', [120, 240], [100, 180], [180, L.y0], {})); } },
    { name: 'Abyss', springs: [0, 2], goals: ['open', 'cup', 'box', 'lid'], y0: [480, 520], make(L) { L.add(zone(L, 'water', [120, 240], [100, 200], [160, L.y0 + 60], {})); if (chance(.6)) L.add(magnet(L, (chance(.5) ? 1 : -1) * U(1300, 2200))); else L.add(zone(L, 'wind', [100, 200], [90, 160], [120, L.y0], { f: [r0(U(-900, 900)), 0] })); } },
  ] },
  9: { neutral: o => o.type === 'button' ? null : o.type === 'belt' ? { ...o, type: 'wall' } : o, secs: [
    { name: 'Buttons', springs: [0, 1], goals: ['gated'], y0: [440, 480, 520], make(L) {} },
    { name: 'Gates', springs: [0, 1], goals: ['gated'], y0: [440, 480, 520], make(L) { L.add(airSeg(L, 'gate', [80, 140], [-60, 60], { id: 'A', open: true })); } },
    { name: 'Conveyors', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], col: true, make(L) { L.add(colSeg(L, 'belt', [90, 150], [-15, 15], { speed: r0((chance(.5) ? 1 : -1) * U(180, 380)) })); for (let i = 0; i < I(0, 1); i++) L.add(chance(.5) ? airSeg(L, 'belt', [80, 150], [-25, 25], { speed: r0((chance(.5) ? 1 : -1) * U(180, 380)) }) : lowSeg(L, 'belt', [80, 140], [-20, 20], { speed: r0((chance(.5) ? 1 : -1) * U(180, 380)) })); } },
    { name: 'Belts & Buttons', springs: [0, 1], goals: ['gated'], y0: [480, 520], make(L) { L.add(airSeg(L, 'belt', [80, 140], [-25, 25], { speed: r0((chance(.5) ? 1 : -1) * U(180, 350)) })); } },
    { name: 'Assembly Line', springs: [0, 2], goals: ['gated', 'box', 'lid'], y0: [480, 520], make(L) { L.add(chance(.5) ? airSeg(L, 'belt', [80, 140], [-25, 25], { speed: r0((chance(.5) ? 1 : -1) * U(180, 350)) }) : lowSeg(L, 'belt', [80, 140], [-20, 20], { speed: r0((chance(.5) ? 1 : -1) * U(180, 350)) })); if (chance(.5)) L.add(peg(L)); } },
  ] },
  10: { neutral: o => o.type === 'grav' ? null : o, secs: [
    { name: 'Low Gravity', springs: [0, 1], goals: ['open', 'cup'], y0: [440, 480, 520], make(L) { L.add(zone(L, 'grav', [160, 340], [160, 300], [100, L.y0 + 60], { g: +U(0.15, 0.45).toFixed(2) })); } },
    { name: 'Flip Zones', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], make(L) { L.add(zone(L, 'grav', [100, 220], [120, 240], [140, L.y0 + 80], { g: -+U(0.5, 1.2).toFixed(2) })); } },
    { name: 'Gravity Wells', springs: [0, 1], goals: ['open', 'cup', 'box'], y0: [440, 480, 520], make(L) { L.add(zone(L, 'grav', [200, 360], [200, 320], [100, L.y0 + 40], { g: +U(0.2, 0.5).toFixed(2) })); L.add(magnet(L, U(1200, 2200))); } },
    { name: 'Star Gates', springs: [1, 2], goals: ['box', 'lid'], y0: [480, 520], make(L) { L.add(zone(L, 'grav', [120, 260], [120, 240], [120, L.y0], { g: +(chance(.5) ? U(0.2, 0.5) : -U(0.5, 1.1)).toFixed(2) })); } },
    { name: 'Grand Finale', springs: [0, 2], goals: ['open', 'cup', 'box', 'lid', 'gated'], y0: [480, 520], make(L) { L.add(zone(L, 'grav', [120, 260], [120, 240], [120, L.y0], { g: +(chance(.5) ? U(0.2, 0.5) : -U(0.5, 1.0)).toFixed(2) })); const e = pick(['glass', 'wind', 'magnet', 'water', 'belt']); if (e === 'glass') L.add(airSeg(L, 'glass', [60, 120], [-50, 50])); if (e === 'wind') L.add(zone(L, 'wind', [100, 200], [90, 160], [120, L.y0], { f: [r0(U(-900, 900)), 0] })); if (e === 'magnet') L.add(magnet(L, (chance(.5) ? 1 : -1) * U(1300, 2200))); if (e === 'water') L.add(zone(L, 'water', [100, 200], [90, 160], [200, L.y0 + 60], {})); if (e === 'belt') L.add(airSeg(L, 'belt', [80, 130], [-25, 25], { speed: r0((chance(.5) ? 1 : -1) * U(180, 350)) })); } },
  ] },
};
const CH = CHAPTERS[CHN], S = CH.secs[SEC - 1];
const neutralize = lv => ({ ...lv, obstacles: lv.obstacles.map(CH.neutral).filter(Boolean) });

// ---- örnekleme / ölçüm ----
function randLine(lv) {
  for (let k = 0; k < 300; k++) {
    const ax = U(0, 400), ay = U(lv.noDraw[0][3] + 2, 698), ang = U(0, Math.PI * 2), len = U(40, 200);
    const l = [[ax, ay], [clamp(ax + Math.cos(ang) * len, 0, 400), clamp(ay + Math.sin(ang) * len, 0, 700)]];
    if (Ph.validLine(lv, l[0], l[1])) return l;
  }
  return null;
}
function sample(lv, k) { const ls = []; for (let i = 0; i < k; i++) { const l = randLine(lv); if (!l) return null; ls.push(l); } return Ph.inkOf(ls) <= lv.ink ? ls : null; }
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
      if (out.robs.length < 30) { const r = robust(lv, ls); out.robs.push(r); if (!out.best || r > out.best.r || (r === out.best.r && Ph.inkOf(ls) < out.best.ink)) out.best = { r, ink: r0(Ph.inkOf(ls)), lines: ls.map(l => l.map(p => p.map(r0))) }; }
    }
    out.w[k] = tried ? 100 * win / tried : 0;
  }
  out.wMax = Math.max(out.w[1], out.w[2]); out.rAvg = out.robs.length ? out.robs.reduce((a, b) => a + b, 0) / out.robs.length : 0; out.rBest = out.best ? out.best.r : 0;
  return out;
}
const fair = e => e.wMax > 0.15 && e.wMax < 25 && e.rBest >= 0.6 && e.rAvg >= 0.18;

// ---- yerleşim ----
function layout() {
  const L = { y0: pick(S.y0), ball: [I(40, 360), 60], obs: [], feat: [] };
  L.add = o => { if (o) { L.obs.push(o); L.feat.push(o); } };
  const n = I(...S.springs);
  for (let i = 0; i < n; i++) { const s = spring(L, i, n); if (s) L.obs.push(s); }
  S.make(L);
  L.obs.push(seg('hazard', [0, 696], [400, 696]));
  L.goalType = pick(S.goals);
  return L;
}
const baseLevel = L => ({ id: 0, name: 'gen', ball: L.ball, ink: pick([300, 320, 340, 360]), maxLines: 2, noDraw: [[0, 0, 400, L.y0]], obstacles: L.obs.slice(), goal: { x: -999, y: -999, r: 1 } });
// kapak/kapılı kutu: yerleşimde sabitlenir (hücre gerekmez)
function fixedBox(L, kind) {
  for (let t = 0; t < 40; t++) {
    const w = 110, h = 90, x0 = I(10, 400 - w - 10), y0b = I(150, L.y0 - h - 30);
    if (Math.abs(L.ball[0] - (x0 + w / 2)) < w / 2 + R + 14) continue;
    const rect = [x0 - 8, y0b - 8, w + 16, h + 16];
    if (L.obs.some(o => (o.a && [o.a, o.b, [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2]].some(p => inRect(p[0], p[1], rect, 14))) || (o.c && inRect(o.c[0], o.c[1], rect, 30)) || (o.rect && inRect(o.rect[0] + o.rect[2] / 2, o.rect[1] + o.rect[3] / 2, rect, 0)))) continue;
    const walls = kind === 'lid' ? boxWalls(x0, y0b, w, h, 'glass') : boxWalls(x0, y0b, w, h, 'gate', { id: 'A' });
    return { walls, goal: { x: x0 + w / 2, y: y0b + h - 26, r: 26 }, rect };
  }
  return null;
}

function cells(probe, plain, M, diverge) {
  const pts = [], plainReach = new Set(), key = (x, y) => Math.round(x / 20) + ',' + Math.round(y / 20);
  for (let n = 0; n < M; n++) {
    const ls = sample(probe, chance(.5) ? 1 : 2); if (!ls) continue;
    const a = Ph.run(probe, ls, true).path, b = Ph.run(plain, ls, true).path;
    for (const p of b) plainReach.add(key(p[0], p[1]));
    let d = diverge ? a.findIndex((p, i) => !b[i] || Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) > 20) : 0;
    if (d < 0) continue;
    for (let i = d + 10; i < a.length; i += 4) pts.push({ x: a[i][0], y: a[i][1], vy: a[i][1] - a[i - 1][1], n });
  }
  const C = new Map();
  for (const p of pts) { const k = key(p.x, p.y); if (!C.has(k)) C.set(k, { x: p.x, y: p.y, vy: p.vy, ns: new Set(), k }); C.get(k).ns.add(p.n); }
  return [...C.values()].filter(c => c.ns.size >= 2 && (!diverge || !plainReach.has(c.k)));   // düğme yeri (diverge=false): dışlama yok
}

const DBG = {}; const why = k => { DBG[k] = (DBG[k] || 0) + 1; return null; };
function tryLayout() {
  const L = layout();
  if (!L.feat.length && L.goalType !== 'gated') return why('parça yok');
  const base = baseLevel(L);
  // top önce çizim alanına inmeli
  const field = base.obstacles.some(o => Ph.ZONES.has(o.type) || o.type === 'magnet');
  const free = Ph.run(base, [], true).path;
  // çarpma = ardışık iki adımda hızın aniden değişmesi (alan kuvvetleri yumuşak büker, çarpma sayılmaz)
  const hit = free.findIndex((p, i) => i > 1 && Math.hypot(p[0] - 2 * free[i - 1][0] + free[i - 2][0], p[1] - 2 * free[i - 1][1] + free[i - 2][1]) > 1.5);
  const dev = field ? hit : free.findIndex(p => Math.abs(p[0] - L.ball[0]) > 1);
  if (!S.col && dev >= 0 && free[dev][1] < L.y0 - 10) return why('top havada çarpıyor');
  const cands = [];
  if (L.goalType === 'lid' || L.goalType === 'gated') {
    const B = fixedBox(L, L.goalType); if (!B) return null;
    const lv = { ...base, obstacles: base.obstacles.concat(B.walls), goal: B.goal };
    if (L.goalType === 'lid') cands.push(lv);
    else {   // düğme: topun geçtiği ama nadir geçtiği bir noktaya
      // kapı açıkken kazanan yollar → düğme bu yolların üstüne (aynı çizgiler düğmeye basıp kutuya girer)
      const openLv = { ...lv, obstacles: lv.obstacles.map(o => o.type === 'gate' && o.id === 'A' ? { ...o, open: !o.open } : o) };
      const C = new Map();
      for (let n = 0; n < 400; n++) {
        const ls = sample(openLv, chance(.5) ? 1 : 2); if (!ls) continue;
        const r = Ph.run(openLv, ls, true); if (r.state !== 'win') continue;
        for (let i = 10; i < r.path.length - 20; i += 4) { const p = r.path[i], k = Math.round(p[0] / 20) + ',' + Math.round(p[1] / 20); if (!C.has(k)) C.set(k, { x: p[0], y: p[1], ns: new Set() }); C.get(k).ns.add(n); }
      }
      const cs = [...C.values()].filter(c => c.y < L.y0 - 20 && c.y > 100 && !inRect(c.x, c.y, B.rect, 30) && Math.abs(c.x - L.ball[0]) > 30 && !lv.obstacles.some(o => o.a && segDist(c.x, c.y, o) < 30));
      cs.sort((a, b) => a.ns.size - b.ns.size);
      for (const c of cs.filter((_, i) => i % Math.max(1, Math.floor(cs.length / 4)) === 0).slice(0, 4))
        cands.push({ ...lv, obstacles: lv.obstacles.concat([{ type: 'button', c: [r0(c.x), r0(c.y)], id: 'A' }]) });
    }
  } else {
    const plain = neutralize(base);
    const cs = cells(base, plain, 260, true).filter(c => c.y > 60 && c.y < L.y0 - 34 && c.x > 40 && c.x < 360 && Math.abs(c.x - L.ball[0]) > 46 && !base.obstacles.some(o => (o.a && segDist(c.x, c.y, o) < 40) || (o.c && Math.hypot(c.x - o.c[0], c.y - o.c[1]) < (o.r || 14) + 40)));
    cs.sort((a, b) => a.ns.size - b.ns.size);
    // RARE=1 (zor bölüm üretimi): en nadir hücreler önce; yoksa nadirden sık olana yayılmış 5 hücre
    const pickCells = process.env.RARE ? cs.slice(0, 5) : cs.filter((_, i) => i % Math.max(1, Math.floor(cs.length / 5)) === 0).slice(0, 5);
    for (const c of pickCells) {
      const x = r0(c.x), y = r0(c.y);
      if (L.goalType === 'open') cands.push({ ...base, goal: { x, y, r: 28 } });
      else if (L.goalType === 'cup') {
        if (c.vy <= 0 || y + 80 > L.y0 - 10 || y < 120) continue;
        cands.push({ ...base, obstacles: base.obstacles.concat([seg('wall', [x - 48, y - 10], [x - 48, y + 60]), seg('wall', [x - 48, y + 60], [x + 48, y + 60]), seg('wall', [x + 48, y - 10], [x + 48, y + 60])]), goal: { x, y: y + 34, r: 26 } });
      } else {   // box: ağız buraya, kutu başka yere
        for (let t = 0; t < 20; t++) {
          const x0 = I(10, 270), y0b = I(140, L.y0 - 140), rect = [x0 - 6, y0b - 6, 132, 122];
          if (inRect(x, y, rect, 40) || Math.abs(L.ball[0] - (x0 + 60)) < 60 + R + 14) continue;
          if (base.obstacles.some(o => (o.a && o.a[1] < 690 && [o.a, o.b].some(p => inRect(p[0], p[1], rect, 16))) || (o.c && inRect(o.c[0], o.c[1], rect, 30)))) continue;
          cands.push({ ...base, obstacles: base.obstacles.concat(boxWalls(x0, y0b, 120, 110), [{ type: 'portal', a: [x, y], b: [x0 + 60, y0b + 36], r: 22 }]), goal: { x: x0 + 60, y: y0b + 80, r: 28 } });
          break;
        }
      }
    }
  }
  if (!cands.length) why('aday hücre yok');
  for (const lv of cands) {
    if (Ph.run(lv, []).state === 'win') { why('çizgisiz kazanıyor'); continue; }
    const e0 = evaluate(lv, 700); if (!fair(e0)) { why(e0.wMax ? 'adil değil' : 'kazanan yok'); continue; }
    const plain = neutralize(lv);
    let pw = 0; for (let n = 0; n < 600 && !pw; n++) { const ls = sample(plain, 1 + (n % 2)); if (ls && Ph.run(plain, ls).state === 'win') pw++; }
    if (pw) { why('etkisizken de çözülüyor'); continue; }
    if (presentable(lv, e0.best.lines, false)) { why('görünüm'); continue; }
    const e = evaluate(lv, 3000); if (!fair(e) || presentable(lv, e.best.lines, false)) continue;
    return { chapter: CHN, sec: SEC, kind: `c${CHN}s${SEC}`, tier: L.goalType, w1: +e.w[1].toFixed(2), w2: +e.w[2].toFixed(2), rAvg: +e.rAvg.toFixed(2), rBest: e.rBest, best: e.best, level: lv };
  }
  return null;
}

const t0 = Date.now(); let got = 0, tries = 0;
while (got < COUNT && (Date.now() - t0) / 1000 < SECS) {
  tries++;
  const r = tryLayout();
  if (r) { got++; process.stdout.write(JSON.stringify(r) + '\n'); }
}
process.stderr.write(`ch${CHN} s${SEC} ${S.name}: ${got}/${COUNT}, ${tries} yerleşim, ${Math.round((Date.now() - t0) / 1000)} sn  ${JSON.stringify(DBG)}\n`);
