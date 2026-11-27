// tools/gen-out/chapter4.jsonl (pick4.cjs) → js/levels.js içine 151–200 olarak yazar (önceki 151+ seviyeleri silinir),
// her seviyenin üretici çözümünü manual-solutions.json'a yedek olarak koyar. İsimler tools/names4.json'dan (yoksa "Canyon N").
// Kullanım: node tools/write4.cjs
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), LF = path.join(root, 'js', 'levels.js'), MF = path.join(__dirname, 'manual-solutions.json');
const picks = fs.readFileSync(path.join(__dirname, 'gen-out', 'chapter4.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse);
const NF = path.join(__dirname, 'names4.json'), names = fs.existsSync(NF) ? JSON.parse(fs.readFileSync(NF, 'utf8')) : {};
const raw = fs.readFileSync(LF, 'utf8'), crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
// eski Chapter 4 bloğunu sil
const mark = '\n    // ---- Chapter 4: Sunset Canyon';
if (s.includes(mark)) s = s.slice(0, s.indexOf(mark)) + s.slice(s.indexOf('\n  ];', s.indexOf(mark)));
const fmt = v => JSON.stringify(v).replace(/,/g, ', ').replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'");
let block = '\n    // ---- Chapter 4: Sunset Canyon (151–200) — 149 tarzı: yay fırlatır, hedef kapalı kutuda (portal) ya da havadaki kupada.'
  + ' Üretildi: tools/gen4.cjs → pick4.cjs → write4.cjs ----';
let sec = '';
const manual = JSON.parse(fs.readFileSync(MF, 'utf8'));
picks.forEach((p, i) => {
  const id = 151 + i, L = p.level;
  if (p.section !== sec) { sec = p.section; block += `\n    // ${sec}`; }
  const name = names[id] || `Canyon ${id}`;
  const head = `{ id: ${id}, name: '${name.replace(/'/g, "\\'")}', maxLines: 2,`;
  block += `\n    ${head}\n      ball: ${fmt(L.ball)}, goal: ${fmt(L.goal)}, ink: ${L.ink},` + (id === 151 ? `\n      hint: 'Springs launch, portals warp. Get the ball into the box!',` : '')
    + `\n      noDraw: ${fmt(L.noDraw)},\n      obstacles: [\n        ${L.obstacles.map(fmt).join(',\n        ')}] },`;
  manual[id] = p.best.lines;
});
s = s.replace('\n  ];', block + '\n  ];');   // ilk '];' = LEVELS sonu
// chapter + bölümler
if (!s.includes("theme: 'canyon'")) s = s.replace("    { name: 'Clockwork Garden', from: 101, theme: 'garden' },", "    { name: 'Clockwork Garden', from: 101, theme: 'garden' },\n    { name: 'Sunset Canyon', from: 151, theme: 'canyon' },");
if (!s.includes("'Launch Pads'")) s = s.replace("{ name: 'Grand Clockwork', from: 141 },", "{ name: 'Grand Clockwork', from: 141 },\n    { name: 'Launch Pads', from: 151 }, { name: 'Cup Shots', from: 161 }, { name: 'Twin Springs', from: 171 },\n    { name: 'Ricochet', from: 181 }, { name: 'Summit', from: 191 },");
fs.writeFileSync(LF, crlf ? s.replace(/\n/g, '\r\n') : s);
fs.writeFileSync(MF, JSON.stringify(manual));
console.log(`${picks.length} seviye yazıldı (151–${150 + picks.length})`);
