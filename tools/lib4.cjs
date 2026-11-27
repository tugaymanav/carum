// Chapter 4 seviye kontrolleri (gen4.cjs ve pick4.cjs ortak).
// presentable: en iyi çözüm tam sayıya yuvarlanınca da kazanıyor, top ekranın üstünden çıkmıyor,
// havadaki ekler (duvar/diken) varsa çözüm yolu en az birine yaklaşıyor (süs değil). Sorun yoksa null, varsa neden.
const Ph = require('../js/physics.js'), R = Ph.P.R;
const segDist = (x, y, o) => { const c = Ph.closest(x, y, { ax: o.a[0], ay: o.a[1], bx: o.b[0], by: o.b[1] }); return Math.hypot(x - c[0], y - c[1]); };
// havadaki ek: yay değil, alt diken değil, kutu/kupa duvarı değil (onlar eksenlere paralel ve hedefe yakın)
function extrasOf(lv) {
  const g = lv.goal;
  return lv.obstacles.filter(o => (o.type === 'wall' || o.type === 'hazard') && !(o.a[1] >= 690 && o.b[1] >= 690)
    && !((o.a[0] === o.b[0] || o.a[1] === o.b[1]) && Math.hypot((o.a[0] + o.b[0]) / 2 - g.x, (o.a[1] + o.b[1]) / 2 - g.y) < 90));
}
function presentable(lv, lines, needExtra) {
  const ls = lines.map(l => l.map(p => p.map(Math.round)));
  const r = Ph.run(lv, ls, true);
  if (r.state !== 'win') return 'yuvarlanınca kaybediyor';
  if (Math.min(...r.path.map(p => p[1])) < 15) return 'top ekranın üstünden çıkıyor';
  const ex = extrasOf(lv);
  if (needExtra && !ex.length) return 'havada ek yok';
  if (needExtra && !ex.some(o => r.path.some(p => segDist(p[0], p[1], o) < R + 14))) return 'havadaki ekler kullanılmıyor';
  return null;
}
module.exports = { presentable, extrasOf };
