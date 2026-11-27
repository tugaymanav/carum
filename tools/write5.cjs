// gen-out/ch<N>/chapter.jsonl (pick5.cjs) → js/levels.js içine Chapter N olarak yazar (id 201+(N−5)·50 …), eski bloğu siler.
// Chapter bilgileri tools/chapters5.json (ad, tema, NEW etiketi, bölüm adları, tanıtım metinleri, seviye adları).
// Chapter'ın ilk seviyesi tam önizlemeli (preview: Infinity) + tanıtım metni. Çözümler solutions.json'a (score4'ün çözücü çıktısı),
// manual-solutions.json'a yedek. Kullanım: node tools/write5.cjs <N>
const fs = require('fs'), path = require('path');
const N = +process.argv[2], meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'chapters5.json'), 'utf8'))[N];
const picks = fs.readFileSync(path.join(__dirname, 'gen-out', 'ch' + N, 'chapter.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse);
if (picks.length !== 50) { console.error(`UYARI: ${picks.length} seviye (50 bekleniyordu)`); }
const LF = path.join(__dirname, '..', 'js', 'levels.js'), SP = path.join(__dirname, 'solutions.json'), MP = path.join(__dirname, 'manual-solutions.json');
const raw = fs.readFileSync(LF, 'utf8'), crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const from = 201 + (N - 5) * 50, mark = `\n    // ---- Chapter ${N}: `;
if (s.includes(mark)) s = s.slice(0, s.indexOf(mark)) + s.slice(s.indexOf('\n  ];', s.indexOf(mark)));
const fmt = v => JSON.stringify(v).replace(/,/g, ', ').replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'");
const q = t => "'" + t.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const sols = JSON.parse(fs.readFileSync(SP, 'utf8')), man = JSON.parse(fs.readFileSync(MP, 'utf8'));
let block = `\n    // ---- Chapter ${N}: ${meta.name} (${from}–${from + 49}) — yeni: ${meta.feature}. Üretildi: gen5 → score4 → pick5 → write5 ----`, sec = 0;
picks.forEach((p, i) => {
  const id = from + i, L = p.level;
  let hint = null, extra = '';
  if (p.sec !== sec) { sec = p.sec; block += `\n    // ${meta.sections[sec - 1]}`; hint = meta.hints[sec] || null; if (i === 0) extra = ' preview: Infinity,'; }
  block += `\n    { id: ${id}, name: ${q(meta.names[i] || 'Level ' + id)}, maxLines: 2,${extra}\n      ball: ${fmt(L.ball)}, goal: ${fmt(L.goal)}, ink: ${L.ink},`
    + (hint ? `\n      hint: ${q(hint)},` : '') + `\n      noDraw: ${fmt(L.noDraw)},\n      obstacles: [\n        ${L.obstacles.map(fmt).join(',\n        ')}] },`;
  sols[id] = { ink: p.sol.ink, t: p.sol.t, robust: p.sol.robust, lines: p.sol.lines, findRate: p.findRate, minLines: p.minLines };
  man[id] = p.sol.lines;
});
s = s.replace('\n  ];', block + '\n  ];');
const chLine = `    { name: '${meta.name}', from: ${from}, theme: '${meta.theme}', feature: '${meta.feature}' },`;
if (!s.includes(`from: ${from}, theme:`)) s = s.replace(/(\n  const CHAPTERS = \[[\s\S]*?)(\n  \];)/, `$1\n${chLine}$2`);
if (!s.includes(`{ name: '${meta.sections[0]}', from: ${from} }`)) s = s.replace(/(\n  const SECTIONS = \[[\s\S]*?)(\n  \];)/, `$1\n    ${meta.sections.map((n, k) => `{ name: ${q(n)}, from: ${from + k * 10} }`).join(', ')},$2`);
fs.writeFileSync(LF, crlf ? s.replace(/\n/g, '\r\n') : s);
const sorted = {}; for (const k of Object.keys(sols).map(Number).sort((a, b) => a - b)) sorted[k] = sols[k];
fs.writeFileSync(SP, JSON.stringify(sorted)); fs.writeFileSync(MP, JSON.stringify(man));
console.log(`Chapter ${N} ${meta.name}: ${picks.length} seviye yazıldı (${from}–${from + picks.length - 1})`);
