// Paralel çözücü: her seviyeyi ayrı süreçte çözer, sonuçları tools/solutions.json'a birleştirir.
// Kullanım: node tools/solve-all.cjs [ilk-son | id,id,...] [--budget N]
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const LEVELS = require('../js/levels.js');
const args = process.argv.slice(2), sel = args.find(a => /^\d/.test(a));
const bi = args.indexOf('--budget'), extra = bi >= 0 ? ['--budget', args[bi + 1]] : [];
let ids = LEVELS.map(l => l.id);
if (sel && sel.includes('-')) { const [a, b] = sel.split('-').map(Number); ids = ids.filter(i => i >= a && i <= b); }
else if (sel) { const s = new Set(sel.split(',').map(Number)); ids = ids.filter(i => s.has(i)); }
const SP = path.join(__dirname, 'solutions.json');
const all = fs.existsSync(SP) ? JSON.parse(fs.readFileSync(SP, 'utf8')) : {};
const N = require('os').cpus().length, queue = [...ids]; let running = 0;
const run = () => new Promise(done => {
  const next = () => {
    if (!queue.length) { if (!running) done(); return; }
    const id = queue.shift(); running++;
    const p = spawn(process.execPath, [path.join(__dirname, 'solve.cjs'), String(id), '--json', ...extra]);
    let o = '', e = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => e += d);
    p.on('close', () => {
      running--;
      try { Object.assign(all, JSON.parse(o)); } catch (x) { console.error('#' + id, 'çıktı okunamadı', e); }
      const b = all[id], lv = LEVELS.find(l => l.id === id), Ph = require('../js/physics.js');
      if (Ph.run(lv, []).state === 'win') console.log('#' + id + ' UYARI: çizgisiz kazanılıyor');
      console.log(`#${String(id).padStart(3)} ${lv.name.padEnd(16)} ${b ? `ink ${String(b.ink).padStart(3)}/${lv.ink} (%${Math.round(100 * b.ink / lv.ink)})  ${b.minLines} çizgi  ${b.manual ? 'ELLE' : 'bulma %' + b.findRate}` : 'ÇÖZÜM YOK'}${e ? '  ' + e.trim() : ''}`);
      next();
    });
    if (running < N) next();
  };
  for (let i = 0; i < N; i++) next();
});
run().then(() => {
  const sorted = {}; for (const l of LEVELS) if (all[l.id] !== undefined) sorted[l.id] = all[l.id];
  fs.writeFileSync(SP, JSON.stringify(sorted));
});
