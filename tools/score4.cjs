// gen4 havuzunu resmî çözücüyle puanlar: findRate (bulma %) + wNat (topun düşüş sütununa konan tek çizgiyle kazanma %).
// Sonuçlar tools/gen-out/scores.json'da önbelleğe alınır (anahtar: engeller). Kullanım: node tools/score4.cjs [--budget 12000]
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const Ph = require('../js/physics.js');
// --dir gen-out/ch5: yalnız o klasörün tüm .jsonl dosyaları (Chapter 5+). Önbellek her zaman gen-out/scores.json.
const di = process.argv.indexOf('--dir'), SUB = di >= 0 ? path.resolve(process.argv[di + 1]) : null;
const root = path.join(__dirname, 'gen-out'), dir = SUB || root, SF = path.join(root, 'scores.json'), tmp = path.join(root, 'tmp');
fs.mkdirSync(tmp, { recursive: true });
const bi = process.argv.indexOf('--budget'), BUDGET = bi >= 0 ? process.argv[bi + 1] : '12000';
const scores = fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, 'utf8')) : {};
const files = fs.readdirSync(dir).filter(f => f.endsWith('.jsonl') && (SUB ? !/^(smoke|chapter)/.test(f) : !/^(pool|smoke|chapter4)/.test(f) && (!f.includes('rico') || f.startsWith('c-rico'))));
const todo = [];
for (const f of files) for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/).filter(Boolean)) {
  const p = JSON.parse(line), key = JSON.stringify(p.level.obstacles);
  if (!scores[key] && !todo.some(t => t.key === key)) todo.push({ key, lv: p.level });
}
let seed = 77; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
function wNat(lv) {   // insanın ilk hamlesi: topun düştüğü sütuna, çizim alanına kısa bir çizgi
  let win = 0, n = 0;
  for (let k = 0; k < 4000 && n < 1500; k++) {
    const cx = lv.ball[0] + (rnd() - .5) * 70, cy = lv.noDraw[0][3] + 10 + rnd() * (680 - lv.noDraw[0][3]), a = rnd() * Math.PI, h = 20 + rnd() * 50;
    const l = [[cx - Math.cos(a) * h, cy - Math.sin(a) * h], [cx + Math.cos(a) * h, cy + Math.sin(a) * h]];
    if (!Ph.validLine(lv, l[0], l[1])) continue;
    n++; if (Ph.run(lv, [l]).state === 'win') win++;
  }
  return n ? +(100 * win / n).toFixed(2) : 0;
}
console.log(`${todo.length} seviye puanlanacak`);
let i = 0, running = 0, done = 0; const N = os.cpus().length;
const save = () => fs.writeFileSync(SF, JSON.stringify(scores));
const next = () => {
  if (i >= todo.length) { if (!running) { save(); console.log('bitti'); } return; }
  const t = todo[i++], f = path.join(tmp, `lv${i}.json`); running++;
  fs.writeFileSync(f, JSON.stringify({ ...t.lv, id: 9000 + i, name: 'pool' }));
  const p = spawn(process.execPath, [path.join(__dirname, 'solve.cjs'), String(9000 + i), '--json', '--budget', BUDGET], { env: { ...process.env, LEVEL_FILE: f } });
  let o = ''; p.stdout.on('data', d => o += d);
  p.on('close', () => {
    running--; done++;
    let b = null; try { b = Object.values(JSON.parse(o))[0]; } catch (e) {}
    scores[t.key] = { findRate: b ? b.findRate : 0, solved: !!b, minLines: b ? b.minLines : 0, wNat: wNat(t.lv), sol: b ? { ink: b.ink, t: b.t, robust: b.robust, lines: b.lines } : null };
    if (done % 8 === 0) { save(); console.log(`${done}/${todo.length}`); }
    next();
  });
  if (running < N) next();
};
for (let k = 0; k < N; k++) next();
