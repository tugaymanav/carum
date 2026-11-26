// Mekanik kontrolü: çözüm hareketli parçalar DONDURULUNCA ya da yardımcılar ÇIKARILINCA da kazanıyor mu?
// Kazanıyorsa mekanik süs kalmış demektir (seviye onu kullanmadan çözülüyor).
// Kullanım: node tools/mech-check.cjs [ilk-son]
const Ph = require('../js/physics.js'), LEVELS = require('../js/levels.js'), S = require('./solutions.json');
const [a, b] = (process.argv[2] || '101-999').split('-').map(Number);
const HELP = new Set(['spring', 'bumper', 'portal']);
for (const lv of LEVELS.filter(l => l.id >= a && l.id <= b)) {
  const s = S[lv.id]; if (!s) { console.log('#' + lv.id, 'çözüm yok'); continue; }
  const dyn = lv.obstacles.some(Ph.isDyn), hlp = lv.obstacles.some(o => HELP.has(o.type));
  const frozen = { ...lv, obstacles: lv.obstacles.map(o => { const { move, spin, ...r } = o; return r; }) };
  const nohelp = { ...lv, obstacles: lv.obstacles.filter(o => !HELP.has(o.type)) };
  const r0 = Ph.run(lv, s.lines);
  const out = [`#${lv.id} ${lv.name.padEnd(15)} çözüm ${r0.state}`];
  if (dyn) out.push('dondurunca ' + Ph.run(frozen, s.lines).state);
  if (hlp) out.push('yardımcısız ' + Ph.run(nohelp, s.lines).state + (r0.warps ? ` (portal ${r0.warps}x)` : ''));
  console.log(out.join('  ·  '));
}
