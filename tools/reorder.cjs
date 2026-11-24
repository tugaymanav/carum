// Bölüm içi sıralama: verilen aralıktaki her bölümün seviyelerini zorluğa göre (kolaydan zora) dizer, id'leri yeniden numaralar.
// solutions.json ve manual-solutions.json anahtarlarını da taşır. İpucu (hint) olan seviye bölüm başında kalır.
// Zorluk = en az çizgi + -log10(bulma oranı) (elle bulunan çözüm = 2.5).
// Kullanım: node tools/reorder.cjs <ilkId> [--dry]
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), LP = path.join(dir, 'js/levels.js');
const SP = path.join(__dirname, 'solutions.json'), MP = path.join(__dirname, 'manual-solutions.json');
const L = require(LP), CH = L.CHAPTERS, sols = JSON.parse(fs.readFileSync(SP, 'utf8')), man = JSON.parse(fs.readFileSync(MP, 'utf8'));
const from = +process.argv[2] || 25, DRY = process.argv.includes('--dry');
const hard = id => { const s = sols[id]; if (!s) return 99; return s.minLines + (s.manual ? 2.5 : -Math.log10(Math.max(s.findRate, 0.3) / 100)); };
const map = {}; // eski id -> yeni id
CH.forEach((c, k) => {
  const end = k + 1 < CH.length ? CH[k + 1].from - 1 : L.length;
  if (c.from < from) return;
  const ids = L.filter(l => l.id >= c.from && l.id <= end).map(l => l.id);
  const sorted = [...ids].sort((a, b) => {
    const ha = L[a - 1].hint ? -1 : hard(a), hb = L[b - 1].hint ? -1 : hard(b);
    return ha - hb;
  });
  sorted.forEach((old, i) => map[old] = c.from + i);
  console.log(c.name.padEnd(12), sorted.map(i => `${i}→${map[i]}(${hard(i).toFixed(1)})`).join(' '));
});
if (DRY) process.exit();
let s = fs.readFileSync(LP, 'utf8');
s = s.replace(/\{ id: (\d+), /g, (m, id) => `{ id: @${map[id] ?? id}@, `);
// girdileri yeni id sırasına koy: her bölüm bloğu içinde girdileri sırala
const parts = s.split(/\n(?=    \{ id: @\d+@, |    \/\/ ----|  \];)/);
const out = []; let buf = [];
const flush = () => { buf.sort((a, b) => +a.match(/@(\d+)@/)[1] - +b.match(/@(\d+)@/)[1]); out.push(...buf); buf = []; };
for (const p of parts) { if (/^    \{ id: @/.test(p)) buf.push(p.replace(/\s+$/, '')); else { flush(); out.push(p); } }
flush();
s = out.join('\n').replace(/@(\d+)@/g, '$1').replace(/\n+(    \/\/ ----)/g, '\n\n$1');
fs.writeFileSync(LP, s);
const remap = o => { const n = {}; for (const k of Object.keys(o)) n[map[k] ?? k] = o[k]; const r = {}; Object.keys(n).sort((a, b) => a - b).forEach(k => r[k] = n[k]); return r; };
fs.writeFileSync(SP, JSON.stringify(remap(sols)));
const m2 = remap(man);
fs.writeFileSync(MP, '{' + Object.keys(m2).map(k => `"${k}":${JSON.stringify(m2[k])}`).join(',\n') + '}\n');
delete require.cache[require.resolve(LP)];
const L2 = require(LP); console.log('kontrol:', L2.length, L2.every((l, i) => l.id === i + 1));
