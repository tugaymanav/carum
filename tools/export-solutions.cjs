// Oyundaki "Show solution" için çözümleri tarayıcıya aktarır: tools/solutions.json (yoksa manual-solutions.json) → js/solutions.js.
// Her çözümü oyunun fiziğiyle oynatır; kazanmayan, mürekkep/çizgi sınırını aşan ya da geçersiz çizgili çözüm yazılmaz (uyarı).
// Kullanım: node tools/export-solutions.cjs   (seviye/çözüm değiştikten sonra, star3'ten sonra çalıştır)
const fs = require('fs'), path = require('path');
const Ph = require('../js/physics.js'), LEVELS = require('../js/levels.js');
const sols = JSON.parse(fs.readFileSync(path.join(__dirname, 'solutions.json'), 'utf8'));
const manual = JSON.parse(fs.readFileSync(path.join(__dirname, 'manual-solutions.json'), 'utf8'));
const r1 = v => Math.round(v * 10) / 10;
const ok = (lv, lines) => lines.length && Ph.inkOf(lines) <= lv.ink && lines.length <= (lv.maxLines || Infinity)
  && lines.every(s => Ph.validLine(lv, s[0], s[1])) && Ph.run(lv, lines).state === 'win';
const out = {}, bad = [];
for (const lv of LEVELS) {
  const cands = [(sols[lv.id] || {}).lines, manual[lv.id]].filter(Boolean).map(ls => ls.map(s => s.map(p => p.map(r1))));
  const hit = cands.find(ls => ok(lv, ls));
  if (hit) out[lv.id] = hit; else bad.push(lv.id);
}
const body = `// Üretildi: node tools/export-solutions.cjs — elle düzenleme. Seviye id → çözüm çizgileri [[[ax,ay],[bx,by]], ...]\n`
  + `(function (root) { root.SOLUTIONS = ${JSON.stringify(out)}; })(typeof window !== 'undefined' ? window : globalThis);\n`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'solutions.js'), body);
console.log(`${Object.keys(out).length}/${LEVELS.length} çözüm yazıldı (${(body.length / 1024).toFixed(1)} KB)` + (bad.length ? `; ÇÖZÜMSÜZ: ${bad.join(',')}` : ''));
