// Chapter 4 seçimi: tools/gen-out/*.jsonl havuzundan (gen4.cjs) bölümlere 10'ar seviye seçer, bölüm içinde kolaydan zora sıralar.
// Kullanım: node tools/pick4.cjs [--out tools/gen-out/chapter4.jsonl]
// Önce node tools/score4.cjs (puanlar). Her seviye lib4.presentable'dan geçmeli.
const fs = require('fs'), path = require('path'), { presentable, extrasOf } = require('./lib4.cjs');
const dir = path.join(__dirname, 'gen-out');
const all = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.jsonl') && !/^(pool|smoke|chapter4)/.test(f) && (!f.includes('rico') || f.startsWith('c-rico'))))
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/).filter(Boolean)) all.push(JSON.parse(line));
// Puanlar (score4.cjs): findRate = resmî çözücünün bulma oranı (insan zorluğuyla en iyi uyuşan ölçü), wNat = topun düşüş
// sütununa konan tek kısa çizgiyle kazanma %. Bölümler bulma oranı bandıyla dolar, bölüm içinde kolaydan zora sıralanır.
const scores = JSON.parse(fs.readFileSync(path.join(dir, 'scores.json'), 'utf8'));
const seen = new Set(), pool = [];
for (const p of all) {
  const k = JSON.stringify(p.level.obstacles); if (seen.has(k)) continue; seen.add(k);
  const sc = scores[k]; if (!sc || !sc.solved || !(sc.findRate > 0)) continue;
  const why = presentable(p.level, p.best.lines, p.kind === 'rico' || (p.kind === 'mix' && extrasOf(p.level).length > 0));
  if (why) continue;
  Object.assign(p, sc); p.wMax = Math.max(p.w1, p.w2); p.ease = Math.log(p.findRate) + 0.02 * p.wNat;
  pool.push(p);
}
const used = new Set();
// band içindekilerden n tane (kolaydan zora eşit aralıklı); yetmezse banda en yakınlarla tamamla
function band(kinds, lo, hi, n, maxNat = 100, perKind = 99) {
  const c = pool.filter(p => !used.has(p) && kinds.includes(p.kind) && p.wNat <= maxNat);
  const inB = c.filter(p => p.findRate >= lo && p.findRate <= hi).sort((x, y) => y.ease - x.ease);
  const dist = p => p.findRate < lo ? Math.log(lo / p.findRate) : Math.log(p.findRate / hi);
  let out = [];
  if (inB.length >= n) for (let i = 0; i < n; i++) out.push(inB[Math.round(i * (inB.length - 1) / Math.max(1, n - 1))]);
  else out = inB.concat(c.filter(p => !inB.includes(p)).sort((x, y) => dist(x) - dist(y)));
  const res = [], cnt = {};
  for (const p of out) { if (res.length >= n || res.includes(p)) continue; if ((cnt[p.kind] || 0) >= perKind) continue; cnt[p.kind] = (cnt[p.kind] || 0) + 1; res.push(p); used.add(p); }
  return res.sort((x, y) => y.ease - x.ease);
}
// Summit önce (en zorlar ondan önce başka bölüme gitmesin), sonra diğerleri
const summit = band(['mix', 'cup', 'twin', 'pad', 'rico'], 0.3, 3, 10, 2, 4);
const sections = [
  { name: 'Launch Pads', list: band(['pad'], 8, 45, 10) },
  { name: 'Cup Shots', list: band(['cup'], 3, 25, 10) },
  { name: 'Twin Springs', list: band(['twin'], 2.5, 15, 10) },
  { name: 'Ricochet', list: band(['rico'], 1.5, 10, 10) },
  { name: 'Summit', list: summit },
];
console.log(`havuz: ${all.length} → uygun ${pool.length}  (${['pad', 'cup', 'twin', 'rico', 'mix'].map(k => k + ' ' + pool.filter(p => p.kind === k).length).join(', ')})`);
const out = [];
for (const s of sections) {
  s.list.sort((a, b) => b.ease - a.ease);
  console.log(`\n${s.name} (${s.list.length})`);
  for (const p of s.list) { out.push({ section: s.name, ...p }); console.log(`  ${p.kind}/${p.tier}  bulma %${p.findRate}  wNat %${p.wNat}  ${p.minLines} çizgi  rAvg ${p.rAvg}`); }
}
const oi = process.argv.indexOf('--out'), of = oi >= 0 ? process.argv[oi + 1] : path.join(dir, 'chapter4.jsonl');
fs.writeFileSync(of, out.map(p => JSON.stringify(p)).join('\n') + '\n');
console.log(`\n${out.length} seviye → ${of}`);
