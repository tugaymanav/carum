// Çözücü: her seviye için 1–3 düz çizgiyle çözüm arar (rastgele başlangıç + tepe tırmanma).
// Seviyenin çözülebildiğini ve bulunan en az mürekkebi gösterir.
// Kullanım: node tools/solve.cjs [seviyeId] [--budget N] [--json]
const Ph = require('../js/physics.js');
const LEVELS = require('../js/levels.js');
const args = process.argv.slice(2);
const only = args.find(a => /^\d+$/.test(a));
const bi = args.indexOf('--budget'), BUDGET = bi >= 0 ? +args[bi + 1] : 40000;
const JSON_OUT = args.includes('--json');
const JIT = 3, ROBUST_N = 8;

let seed = 12345;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const W = Ph.P.W, H = Ph.P.H, R = Ph.P.R;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function validLine(lv, l) {
  const c = Ph.closest(lv.ball[0], lv.ball[1], { ax: l[0][0], ay: l[0][1], bx: l[1][0], by: l[1][1] });
  return Math.hypot(c[0] - lv.ball[0], c[1] - lv.ball[1]) >= R + 8 && Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) >= Ph.P.MIN_STROKE;
}
function randLine(lv) {
  for (;;) {
    const ax = rnd() * W, ay = rnd() * H, ang = rnd() * Math.PI * 2, len = 40 + rnd() * 220;
    const l = [[ax, ay], [clamp(ax + Math.cos(ang) * len, 0, W), clamp(ay + Math.sin(ang) * len, 0, H)]].map(p => p.map(Math.round));
    if (validLine(lv, l)) return l;
  }
}
function mutate(lv, lines, amt) {
  const n = lines.map(l => l.map(p => [...p]));
  const l = n[Math.floor(rnd() * n.length)], p = l[Math.floor(rnd() * 2)];
  p[0] = Math.round(clamp(p[0] + (rnd() - 0.5) * amt, 0, W)); p[1] = Math.round(clamp(p[1] + (rnd() - 0.5) * amt, 0, H));
  return n.every(l => validLine(lv, l)) ? n : lines;
}
// Düşük skor iyi. Kazanırsa skor negatif ve mürekkeple artar.
function score(lv, lines) {
  const ink = Ph.inkOf(lines);
  if (ink > lv.ink) return { s: 1e9 + ink, ink };
  const r = Ph.run(lv, lines, true);
  if (r.state === 'win') {
    // Sağlamlık: uçlar ±JIT kaydırılınca da çoğunlukla kazanmalı (insanın çizebileceği çözüm)
    let ok = 0;
    for (let k = 0; k < ROBUST_N; k++) {
      const j = lines.map(l => l.map(p => [p[0] + (rnd() - 0.5) * 2 * JIT, p[1] + (rnd() - 0.5) * 2 * JIT]));
      if (Ph.run(lv, j).state === 'win') ok++;
    }
    if (ok >= ROBUST_N * 0.75) return { s: -10000 + ink, ink, win: true, t: r.t, robust: ok / ROBUST_N };
    return { s: 5 + 20 * (1 - ok / ROBUST_N), ink };
  }
  let md = 1e9;
  for (const [x, y] of r.path) md = Math.min(md, Math.hypot(x - lv.goal.x, y - lv.goal.y));
  return { s: md + (r.why === 'hazard' ? 40 : 0), ink };
}

function solve(lv) {
  let best = null, evals = 0;
  while (evals < BUDGET) {
    const count = 1 + Math.floor(rnd() * 3);
    let cur = Array.from({ length: count }, () => randLine(lv)), cs = score(lv, cur); evals++;
    for (let i = 0, stale = 0; i < 400 && stale < 120 && evals < BUDGET; i++) {
      const amt = cs.win ? 25 : 70;
      const nxt = mutate(lv, cur, amt), ns = score(lv, nxt); evals++;
      if (ns.s < cs.s) { cur = nxt; cs = ns; stale = 0; } else stale++;
    }
    if (cs.win && (!best || cs.ink < best.ink)) best = { ink: Math.round(cs.ink), t: +cs.t.toFixed(2), robust: cs.robust, lines: cur };
  }
  return best;
}

const out = {};
for (const lv of LEVELS) {
  if (only && lv.id !== +only) continue;
  const best = solve(lv);
  out[lv.id] = best;
  if (!JSON_OUT) console.log(`#${String(lv.id).padStart(2)} ${lv.name.padEnd(16)} ink ${String(lv.ink).padStart(3)}  ` +
    (best ? `ÇÖZÜLDÜ  en az ${String(best.ink).padStart(3)}  sağlam %${Math.round(best.robust * 100)}  t=${best.t}s  ${JSON.stringify(best.lines)}` : 'ÇÖZÜM BULUNAMADI'));
}
if (JSON_OUT) console.log(JSON.stringify(out));
