// Hedefli arama: çözücünün kaçırdığı çok çizgili çözümler için. Her çizgi için bir bölge verilir; bölgelerden başlayıp
// tepe tırmanma yapılır (skor: hedefe en yakın mesafe, kazanınca sağlamlık + mürekkep). Sağlam (±3 uç kaymasında %75+)
// en az mürekkepli çözüm manual-solutions.json'a yazılır (--save).
// Kullanım: node tools/search2.cjs <id> "x0,y0,x1,y1;x0,y0,x1,y1[;...]" [başlangıç=600] [--save]
const Ph = require('../js/physics.js'), LEVELS = require('../js/levels.js'), fs = require('fs'), path = require('path');
const [id, regs, startsArg] = process.argv.slice(2);
const lv = LEVELS.find(l => l.id === +id), boxes = regs.split(';').map(r => r.split(',').map(Number));
const STARTS = +startsArg || 600, SAVE = process.argv.includes('--save');
let seed = 777 + +id; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const valid = l => Ph.validLine(lv, l[0], l[1]);
const randIn = b => {
  for (let k = 0; k < 200; k++) {
    const c = [b[0] + rnd() * (b[2] - b[0]), b[1] + rnd() * (b[3] - b[1])], ang = rnd() * Math.PI * 2, h = 20 + rnd() * 50;
    const l = [[c[0] - Math.cos(ang) * h, c[1] - Math.sin(ang) * h], [c[0] + Math.cos(ang) * h, c[1] + Math.sin(ang) * h]].map(p => p.map(Math.round));
    if (valid(l)) return l;
  }
  return null;
};
const robust = (lines, N) => { let ok = 0; for (let k = 0; k < N; k++) { const j = lines.map(l => l.map(p => [p[0] + (rnd() - .5) * 6, p[1] + (rnd() - .5) * 6])); if (Ph.run(lv, j).state === 'win') ok++; } return ok / N; };
function score(lines) {
  const ink = Ph.inkOf(lines);
  if (ink > lv.ink) return { s: 1e9 };
  const r = Ph.run(lv, lines, true);
  if (r.state === 'win') { const rb = robust(lines, 12); return rb >= 0.75 ? { s: -10000 + ink, win: true, ink } : { s: 5 + 20 * (1 - rb) }; }
  let md = 1e9; for (const [x, y] of r.path) md = Math.min(md, Math.hypot(x - lv.goal.x, y - lv.goal.y));
  return { s: md + (r.why === 'hazard' ? 40 : 0) };
}
function mutate(lines, amt) {
  const n = lines.map(l => l.map(p => [...p]));
  const l = n[Math.floor(rnd() * n.length)];
  if (rnd() < 0.3) { const dx = (rnd() - .5) * amt, dy = (rnd() - .5) * amt; for (const p of l) { p[0] = Math.round(clamp(p[0] + dx, 0, 400)); p[1] = Math.round(clamp(p[1] + dy, 0, 700)); } }
  else { const p = l[Math.floor(rnd() * 2)]; p[0] = Math.round(clamp(p[0] + (rnd() - .5) * amt, 0, 400)); p[1] = Math.round(clamp(p[1] + (rnd() - .5) * amt, 0, 700)); }
  return n.every(valid) ? n : lines;
}
let best = null, found = 0;
for (let st = 0; st < STARTS; st++) {
  let cur = boxes.map(randIn); if (cur.some(l => !l)) continue;
  let cs = score(cur);
  for (let i = 0, stale = 0; i < 500 && stale < 150; i++) {
    const nx = mutate(cur, cs.win ? 20 : 50), ns = score(nx);
    if (ns.s < cs.s) { cur = nx; cs = ns; stale = 0; } else stale++;
  }
  if (cs.win) { found++; if (!best || cs.ink < best.ink) best = { ink: Math.round(cs.ink), lines: cur }; }
}
if (best) best.robust = robust(best.lines, 200);
console.log(`#${id} bulunan ${found}/${STARTS}`, best ? `en iyi: ink ${best.ink} sağlam %${Math.round(best.robust * 100)} ${JSON.stringify(best.lines)}` : 'sağlam çözüm yok');
if (best && best.robust >= 0.7 && SAVE) {
  const MP = path.join(__dirname, 'manual-solutions.json'), m = JSON.parse(fs.readFileSync(MP, 'utf8'));
  m[id] = best.lines;
  fs.writeFileSync(MP, '{' + Object.keys(m).sort((a, b) => a - b).map(k => `"${k}":${JSON.stringify(m[k])}`).join(',\n') + '}\n');
}
