// Tersten tasarım: hedefi, topun bir YARDIMCIYA (yay/bumper/portal) ya da HAREKETLİ parçaya değdikten sonraki yoluna koyar.
// Rastgele 1–2 geçerli çizgi dener; çizgili yol, mekanik çıkarılınca/dondurulunca ayrıştığı noktadan sonra
// "yalnızca mekanikle ulaşılan" bir noktadan geçiyorsa aday olur. Aday sağlamlığı: uçlar ±3 kayınca yol o noktanın R içinden geçiyor mu.
// Kullanım: node tools/design.cjs <id> [--lines 1|2] [--r 30] [--n 3000] [--yMax 700]
//   Çıktı: en iyi adaylar (hedef x,y · sağlam % · çizgiler). Seçileni levels.js'e goal olarak yaz, sonra solve-all + mech-check.
const Ph = require('../js/physics.js'), LEVELS = require('../js/levels.js');
const A = process.argv.slice(2), id = +A[0], opt = (k, d) => { const i = A.indexOf('--' + k); return i >= 0 ? +A[i + 1] : d; };
const NL = opt('lines', 1), GR = opt('r', 30), N = opt('n', 3000), YMAX = opt('yMax', 700), YMIN = opt('yMin', 0);
const base = LEVELS.find(l => l.id === id);
const lv = { ...base, goal: { x: -999, y: -999, r: 1 } };
const HELP = new Set(['spring', 'bumper', 'portal']);
const plain = { ...lv, obstacles: lv.obstacles.filter(o => !HELP.has(o.type)).map(o => { const { move, spin, ...r } = o; return r; }) };
let seed = 7 + id; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const W = 400, H = 700, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function randLine() {
  for (let k = 0; k < 500; k++) {
    const ax = rnd() * W, ay = rnd() * H, ang = rnd() * Math.PI * 2, len = 40 + rnd() * 160;
    const l = [[ax, ay], [clamp(ax + Math.cos(ang) * len, 0, W), clamp(ay + Math.sin(ang) * len, 0, H)]].map(p => p.map(Math.round));
    if (Ph.validLine(lv, l[0], l[1])) return l;
  }
  return null;
}
const near = (path, x, y, r) => path.some(p => Math.hypot(p[0] - x, p[1] - y) < r);
// Mekaniksiz (yalnızca çizgi) ulaşılabilir hücreler: 1–3 rastgele çizgiyle binlerce deneme, 10'luk ızgara
const CELL = 10, reach = new Uint8Array(41 * 71);
for (let n = 0; n < N * 3; n++) {
  const k = 1 + Math.floor(rnd() * Math.min(3, lv.maxLines || 3)), ls = [];
  for (let i = 0; i < k; i++) { const l = randLine(); if (l) ls.push(l); }
  if (Ph.inkOf(ls) > lv.ink) continue;
  for (const p of Ph.run(plain, ls, true).path) { const cx = Math.round(p[0] / CELL), cy = Math.round(p[1] / CELL); if (cx >= 0 && cx <= 40 && cy >= 0 && cy <= 70) reach[cy * 41 + cx] = 1; }
}
const plainNear = (x, y, r) => { const R = Math.ceil(r / CELL); const cx = Math.round(x / CELL), cy = Math.round(y / CELL);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = cx + i, Y = cy + j; if (X >= 0 && X <= 40 && Y >= 0 && Y <= 70 && reach[Y * 41 + X] && Math.hypot(i, j) * CELL <= r) return true; } return false; };
const cands = [];
for (let n = 0; n < N; n++) {
  const lines = []; for (let k = 0; k < NL; k++) { const l = randLine(); if (l) lines.push(l); }
  if (Ph.inkOf(lines) > lv.ink) continue;
  const a = Ph.run(lv, lines, true).path, b = Ph.run(plain, lines, true).path;
  // ayrışma: mekanikli yolun, mekaniksiz yoldan 30+ birim uzaklaştığı ilk adım
  let d = a.findIndex((p, i) => !b[i] || Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) > 30);
  if (d < 0) continue;
  // ayrışmadan sonra yolun, mekaniksiz yolun hiç yaklaşmadığı ve hiçbir engel/kenara sürtmeyen noktaları
  for (let i = d + 20; i < a.length; i += 6) {
    const [x, y] = a[i];
    if (x < GR + 4 || x > W - GR - 4 || y < GR + 4 || y > YMAX || y < YMIN) continue;
    if (near(b, x, y, GR * 2.5) || plainNear(x, y, GR + 25)) continue;
    cands.push({ x: Math.round(x), y: Math.round(y), lines, i });
  }
}
// sağlamlık + "çizgisiz kazanma yok"
const scored = [];
for (const c of cands.filter((_, i) => i % Math.max(1, Math.floor(cands.length / 400)) === 0)) {
  const g = { ...base, goal: { x: c.x, y: c.y, r: GR } };
  if (Ph.run(g, []).state === 'win') continue;
  if (Ph.run(g, c.lines).state !== 'win') continue;
  let ok = 0; for (let k = 0; k < 24; k++) { const j = c.lines.map(l => l.map(p => [p[0] + (rnd() - .5) * 6, p[1] + (rnd() - .5) * 6])); if (Ph.run(g, j).state === 'win') ok++; }
  scored.push({ ...c, rob: ok / 24, ink: Math.round(Ph.inkOf(c.lines)) });
}
scored.sort((p, q) => q.rob - p.rob || p.y - q.y);
console.log(`#${id} ${cands.length} aday, ${scored.length} kazanan`);
for (const c of scored.slice(0, 10)) console.log(`hedef ${c.x},${c.y}  sağlam %${Math.round(c.rob * 100)}  ink ${c.ink}  ${JSON.stringify(c.lines)}`);
