// Çözücü: her seviye için 1–3 düz çizgiyle çözüm arar (rastgele başlangıç + tepe tırmanma).
// Seviyenin çözülebildiğini ve bulunan en az mürekkebi gösterir.
// Kullanım: node tools/solve.cjs [seviyeId] [--budget N] [--json]
const Ph = require('../js/physics.js');
// LEVEL_FILE=dosya.json: levels.js yerine bu dosyadaki seviye(ler)i çöz (gen4 havuzunu puanlamak için)
const LEVELS = process.env.LEVEL_FILE ? [].concat(JSON.parse(require('fs').readFileSync(process.env.LEVEL_FILE, 'utf8'))) : require('../js/levels.js');
const args = process.argv.slice(2);
const only = args.find(a => /^\d+$/.test(a));
const bi = args.indexOf('--budget'), BUDGET = bi >= 0 ? +args[bi + 1] : 40000;
const JSON_OUT = args.includes('--json');
// --plain: yardımcılar (yay/bumper/portal) çıkarılır, hareketli parçalar dondurulur. Yardımcı seviyesinde çözüm ÇIKMAMALI.
const PLAIN = args.includes('--plain'), HELP = new Set(['spring', 'bumper', 'portal']);
if (PLAIN) for (const l of LEVELS) l.obstacles = l.obstacles.filter(o => !HELP.has(o.type)).map(o => { const { move, spin, ...r } = o; return r; });
const JIT = 3, ROBUST_N = 8;
const fs = require('fs'), MPATH = require('path').join(__dirname, 'manual-solutions.json');
const MANUAL = fs.existsSync(MPATH) ? JSON.parse(fs.readFileSync(MPATH, 'utf8')) : {};

let seed = 12345;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const W = Ph.P.W, H = Ph.P.H, R = Ph.P.R;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

const validLine = (lv, l) => Ph.validLine(lv, l[0], l[1]);
function randLine(lv) {
  for (;;) {
    const ax = rnd() * W, ay = rnd() * H, ang = rnd() * Math.PI * 2, len = 40 + rnd() * 220;
    const l = [[ax, ay], [clamp(ax + Math.cos(ang) * len, 0, W), clamp(ay + Math.sin(ang) * len, 0, H)]].map(p => p.map(Math.round));
    if (validLine(lv, l)) return l;
  }
}
function underBall(lv) {
  for (let k = 0; k < 50; k++) {
    const cx = lv.ball[0] + (rnd() - 0.5) * 80, cy = lv.ball[1] + 40 + rnd() * 160;
    const ang = (rnd() - 0.5) * Math.PI * 0.8, h = 20 + rnd() * 80;
    const l = [[cx - Math.cos(ang) * h, cy - Math.sin(ang) * h], [cx + Math.cos(ang) * h, cy + Math.sin(ang) * h]].map(p => p.map(Math.round));
    if (validLine(lv, l)) return l;
  }
  return null;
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
    // tam önizlemeli seviyede (preview: Infinity) oyuncu yolu görerek ayarlar → %50 sağlamlık yeter (bumper tanıtımı gibi)
    if (ok >= ROBUST_N * (lv.preview === Infinity ? 0.5 : 0.75)) return { s: -10000 + ink, ink, win: true, t: r.t, robust: ok / ROBUST_N };
    return { s: 5 + 20 * (1 - ok / ROBUST_N), ink };
  }
  let md = 1e9;
  for (const [x, y] of r.path) md = Math.min(md, Math.hypot(x - lv.goal.x, y - lv.goal.y));
  return { s: md + (r.why === 'hazard' ? 40 : 0), ink };
}

// Zorluk: "bulma oranı" = tepe tırmanma başlangıçlarının yüzde kaçı sağlam çözüme ulaştı (düşük = zor).
// minLines = bulunan en az çizgi sayısı.
function solve(lv) {
  let best = null, miss = null, evals = 0, starts = 0, found = 0, minLines = Infinity;
  const maxL = Math.min(3, lv.maxLines || 3);
  while (evals < BUDGET) {
    const count = 1 + Math.floor(rnd() * maxL); starts++;
    let cur = Array.from({ length: count }, () => randLine(lv));
    if (rnd() < 0.3) cur[0] = underBall(lv) || cur[0];   // insanın ilk denediği: topun hemen altına bir çizgi
    let cs = score(lv, cur); evals++;
    for (let i = 0, stale = 0; i < 400 && stale < 120 && evals < BUDGET; i++) {
      const amt = cs.win ? 25 : 70;
      const nxt = mutate(lv, cur, amt), ns = score(lv, nxt); evals++;
      if (ns.s < cs.s) { cur = nxt; cs = ns; stale = 0; } else stale++;
    }
    if (cs.win) { found++; minLines = Math.min(minLines, cur.length); } else if (!miss || cs.s < miss.s) miss = { s: Math.round(cs.s), lines: cur };
    if (cs.win && (!best || cs.ink < best.ink)) best = { ink: Math.round(cs.ink), t: +cs.t.toFixed(2), robust: cs.robust, lines: cur };
  }
  if (best) { best.findRate = +(100 * found / starts).toFixed(1); best.minLines = minLines; }
  else lastMiss = miss;
  return best;
}

let lastMiss = null;
const out = {};
for (const lv of LEVELS) {
  if (only && lv.id !== +only) continue;
  let best = solve(lv);
  // Rastgele arama bulamazsa elle bulunmuş çözümü aynı kurallarla doğrula (geçerli + kazanıyor + ±3'te %75 sağlam)
  if (!best && MANUAL[lv.id] && !PLAIN) {
    const m = MANUAL[lv.id];
    const ok = m.length <= (lv.maxLines || Infinity) && m.every(l => validLine(lv, l)) && Ph.inkOf(m) <= lv.ink;
    let rob = 0; const N = 200;
    if (ok && Ph.run(lv, m).state === 'win') for (let k = 0; k < N; k++) {
      const j = m.map(l => l.map(p => [p[0] + (rnd() - 0.5) * 2 * JIT, p[1] + (rnd() - 0.5) * 2 * JIT]));
      if (Ph.run(lv, j).state === 'win') rob++;
    }
    if (rob / N >= 0.7) best = { ink: Math.round(Ph.inkOf(m)), robust: rob / N, lines: m, findRate: 0, minLines: m.length, manual: true };
    else console.error(`#${lv.id} elle çözüm doğrulanamadı (sağlam %${Math.round(100 * rob / N)})`);
  }
  out[lv.id] = best;
  if (!JSON_OUT) console.log(`#${String(lv.id).padStart(2)} ${lv.name.padEnd(16)} ink ${String(lv.ink).padStart(3)}  ` +
    (best ? `ÇÖZÜLDÜ  mürekkep ${String(best.ink).padStart(3)} (%${String(Math.round(100 * best.ink / lv.ink)).padStart(2)})  ${best.minLines} çizgi  ${best.manual ? `ELLE (sağlam %${Math.round(best.robust * 100)})` : `bulma %${String(best.findRate).padStart(4)}`}  ${JSON.stringify(best.lines)}` : `ÇÖZÜM BULUNAMADI — en yakın deneme skoru ${lastMiss && lastMiss.s} ${lastMiss && JSON.stringify(lastMiss.lines)}`));
}
if (JSON_OUT) console.log(JSON.stringify(out));
