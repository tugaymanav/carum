// Ara noktalı ışın araması: çizgiler sırayla kurulur. k. çizgi, ilk k çizgiyle top k. ara noktaya en yakın geçecek şekilde
// (öldüğü ana kadarki yol) tepe tırmanmayla bulunur; her aşamada en iyi BEAM aday tutulur. Son aşama hedefi kazanmaktır.
// Sonra en iyi adaylar ±3 sağlamlığa göre seçilir. Bulunan çözüm --save ile manual-solutions.json'a yazılır.
// Kullanım: node tools/search3.cjs <id> "bölge1;bölge2;..." "x,y;x,y;..." [--save]
//   bölge = x0,y0,x1,y1 (çizgi merkezi), ara nokta sayısı = çizgi sayısı - 1
const Ph = require('../js/physics.js'), LEVELS = require('../js/levels.js'), fs = require('fs'), path = require('path');
const [id, regs, wps] = process.argv.slice(2);
const lv = LEVELS.find(l => l.id === +id), boxes = regs.split(';').map(r => r.split(',').map(Number));
const way = (wps ? wps.split(';').filter(Boolean).map(w => w.split(',').map(Number)) : []).concat([[lv.goal.x, lv.goal.y]]);
const SAVE = process.argv.includes('--save'), BEAM = 6, STARTS = 60;
let seed = 99 + +id + 1000 * (+process.env.SEED || 0); const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const valid = l => Ph.validLine(lv, l[0], l[1]);
const randIn = b => {
  for (let k = 0; k < 300; k++) {
    const c = [b[0] + rnd() * (b[2] - b[0]), b[1] + rnd() * (b[3] - b[1])], ang = rnd() * Math.PI * 2, h = 20 + rnd() * 50;
    const l = [[c[0] - Math.cos(ang) * h, c[1] - Math.sin(ang) * h], [c[0] + Math.cos(ang) * h, c[1] + Math.sin(ang) * h]].map(p => p.map(Math.round));
    if (valid(l)) return l;
  }
  return null;
};
const robust = (lines, N) => { let ok = 0; for (let k = 0; k < N; k++) { const j = lines.map(l => l.map(p => [p[0] + (rnd() - .5) * 6, p[1] + (rnd() - .5) * 6])); if (Ph.run(lv, j).state === 'win') ok++; } return ok / N; };
function stageScore(lines, k) {
  if (Ph.inkOf(lines) > lv.ink) return 1e9;
  const r = Ph.run(lv, lines, true);
  if (k === way.length - 1) {
    if (r.state === 'win') return -1000 * robust(lines, 10) + Ph.inkOf(lines) * 0.1;
  }
  const [wx, wy] = way[k]; let md = 1e9;
  for (const [x, y] of r.path) md = Math.min(md, Math.hypot(x - wx, y - wy));
  return md;
}
function mutLine(l, amt) {
  const n = l.map(p => [...p]);
  if (rnd() < 0.35) { const dx = (rnd() - .5) * amt, dy = (rnd() - .5) * amt; for (const p of n) { p[0] = Math.round(clamp(p[0] + dx, 0, 400)); p[1] = Math.round(clamp(p[1] + dy, 0, 700)); } }
  else { const p = n[Math.floor(rnd() * 2)]; p[0] = Math.round(clamp(p[0] + (rnd() - .5) * amt, 0, 400)); p[1] = Math.round(clamp(p[1] + (rnd() - .5) * amt, 0, 700)); }
  return valid(n) ? n : l;
}
let beam = [[]];
for (let k = 0; k < boxes.length; k++) {
  const cands = [];
  for (const prefix of beam) for (let s = 0; s < STARTS; s++) {
    let l = randIn(boxes[k]); if (!l) continue;
    let cs = stageScore([...prefix, l], k);
    for (let i = 0, stale = 0; i < 300 && stale < 80; i++) {
      // son aşamada önceki çizgiler de hafifçe oynayabilir
      const nl = mutLine(l, cs < 30 ? 15 : 45);
      const ns = stageScore([...prefix, nl], k);
      if (ns < cs) { l = nl; cs = ns; stale = 0; } else stale++;
    }
    cands.push({ lines: [...prefix, l], s: cs });
  }
  cands.sort((a, b) => a.s - b.s);
  beam = cands.slice(0, BEAM).map(c => c.lines);
  console.log(`aşama ${k + 1}: en iyi skor ${cands[0].s.toFixed(1)}  ${JSON.stringify(cands[0].lines)}`);
}
// son ince ayar: tüm çizgiler birlikte, sağlamlık için
let best = null;
for (const lines of beam) {
  let cur = lines, cs = Ph.run(lv, cur).state === 'win' ? robust(cur, 40) : 0;
  for (let i = 0; i < 400; i++) {
    const n = cur.map(l => l.map(p => [...p])), j = Math.floor(rnd() * n.length);
    n[j] = mutLine(n[j], 6);
    if (Ph.inkOf(n) > lv.ink || Ph.run(lv, n).state !== 'win') continue;
    const r = robust(n, 40); if (r > cs) { cur = n; cs = r; }
  }
  if (cs > 0 && (!best || cs > best.r)) best = { lines: cur, r: cs };
}
if (!best) { console.log(`#${id} çözüm yok`); process.exit(); }
best.r = robust(best.lines, 300);
console.log(`#${id} çözüm: ink ${Math.round(Ph.inkOf(best.lines))} sağlam %${Math.round(best.r * 100)} ${JSON.stringify(best.lines)}`);
if (SAVE && best.r >= 0.7) {
  const MP = path.join(__dirname, 'manual-solutions.json'), m = JSON.parse(fs.readFileSync(MP, 'utf8'));
  m[id] = best.lines;
  fs.writeFileSync(MP, '{' + Object.keys(m).sort((a, b) => a - b).map(k => `"${k}":${JSON.stringify(m[k])}`).join(',\n') + '}\n');
  console.log('kaydedildi');
}
