// Chapter 5–10 seçimi: tools/gen-out/ch<N>/*.jsonl (gen5.cjs) + puanlar (score4.cjs --dir) → bölüm başına 10 seviye.
// Bölüm s (1–5) bulma oranı bandı: BANDS[s-1]; bölüm içinde kolaydan zora. Çıktı: gen-out/ch<N>/chapter.jsonl
// Kullanım: node tools/pick5.cjs <N>
const fs = require('fs'), path = require('path'), { presentable } = require('./lib4.cjs');
const N = +process.argv[2], dir = path.join(__dirname, 'gen-out', 'ch' + N);
const scores = JSON.parse(fs.readFileSync(path.join(__dirname, 'gen-out', 'scores.json'), 'utf8'));
const BANDS = [[8, 45], [5, 30], [4, 25], [2.5, 15], [0.4, 6]];
const all = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.jsonl') && !/^(smoke|chapter)/.test(f)))
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/).filter(Boolean)) all.push(JSON.parse(line));
const seen = new Set(), pool = [];
for (const p of all) {
  const k = JSON.stringify(p.level.obstacles); if (seen.has(k)) continue; seen.add(k);
  const sc = scores[k]; if (!sc || !sc.solved || !(sc.findRate > 0) || !sc.sol) continue;
  if (presentable(p.level, sc.sol.lines, false)) continue;   // çözücünün çözümü de yuvarlanmış + ekranda kalmalı
  Object.assign(p, sc); pool.push(p);
}
const out = [];
for (let s = 1; s <= 5; s++) {
  const [lo, hi] = BANDS[s - 1], c = pool.filter(p => p.sec === s);
  const inB = c.filter(p => p.findRate >= lo && p.findRate <= hi).sort((a, b) => b.findRate - a.findRate);
  const dist = p => p.findRate < lo ? Math.log(lo / p.findRate) : Math.log(p.findRate / hi);
  let list = [];
  if (inB.length >= 10) for (let i = 0; i < 10; i++) list.push(inB[Math.round(i * (inB.length - 1) / 9)]);
  else list = inB.concat(c.filter(p => !inB.includes(p)).sort((a, b) => dist(a) - dist(b)).slice(0, 10 - inB.length));
  list = [...new Set(list)].sort((a, b) => b.findRate - a.findRate);
  console.log(`bölüm ${s}: aday ${c.length}, bantta ${inB.length}, seçilen ${list.length}: ${list.map(p => p.findRate + '%' + (p.tier[0])).join(' ')}`);
  for (const p of list) out.push(p);
}
fs.writeFileSync(path.join(dir, 'chapter.jsonl'), out.map(p => JSON.stringify(p)).join('\n') + '\n');
console.log(`${out.length} seviye → ${path.join(dir, 'chapter.jsonl')}`);
