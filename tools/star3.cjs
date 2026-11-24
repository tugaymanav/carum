// Yıldız eşikleri: solutions.json'daki en az mürekkep × 1.5 (en fazla sınırın %85'i), sınırın %35'inden büyükse level.star3 olarak yazar.
// Kullanım: node tools/star3.cjs  (önce mevcut star3 alanlarını siler)
const fs = require('fs'), dir = require('path').join(__dirname, '..');
const o = JSON.parse(fs.readFileSync(dir + '/tools/solutions.json', 'utf8'));
const L = require(dir + '/js/levels.js');
let s = fs.readFileSync(dir + '/js/levels.js', 'utf8').replace(/, star3: \d+,/g, ',');
for (const l of L) {
  const b = o[l.id]; if (!b) continue;
  const s3 = Math.min(Math.round(b.ink * 1.5), Math.round(l.ink * 0.85));
  if (s3 <= l.ink * 0.35) continue;
  const i = s.indexOf(`{ id: ${l.id}, `), j = s.indexOf(`ink: ${l.ink},`, i);
  s = s.slice(0, j) + `ink: ${l.ink}, star3: ${s3},` + s.slice(j + `ink: ${l.ink},`.length);
}
fs.writeFileSync(dir + '/js/levels.js', s);
