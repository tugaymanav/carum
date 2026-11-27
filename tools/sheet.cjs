// Seviye sayfası: seviyeleri + solutions.json'daki çözüm ve top yolunu küçük resimler halinde çizer (başsız Chrome ile PNG).
// Kullanım: node tools/sheet.cjs ilk-son [çıktı.png]
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const Ph = require('../js/physics.js'), LEVELS = require('../js/levels.js');
const [a, b] = (process.argv[2] || '1-24').split('-').map(Number);
const outPng = path.resolve(process.argv[3] || path.join(__dirname, 'test-out', `sheet-${a}-${b}.png`));
let sols = JSON.parse(fs.readFileSync(path.join(__dirname, 'solutions.json'), 'utf8'));
// POOL=dosya.jsonl: gen4.cjs çıktısını çiz (sıra numarası id olur, çözüm = üreticinin en iyi çizgileri)
const POOL = process.env.POOL ? fs.readFileSync(process.env.POOL, 'utf8').trim().split(/\r?\n/).map(JSON.parse) : null;
if (POOL) { sols = {}; POOL.forEach((p, i) => { p.level.id = i + 1; p.level.name = `${p.kind}/${p.tier} w${Math.max(p.w1, p.w2)} r${p.rAvg}`; sols[i + 1] = { ...p.best, minLines: p.best.lines.length, findRate: p.rBest }; }); }
const S = +process.env.SCALE || 0.5, cols = +process.env.COLS || 6, CW = 400 * S, CH = 700 * S + 22;
const lvs = (POOL ? POOL.map(p => p.level) : LEVELS).filter(l => l.id >= a && l.id <= (b || a));
let svg = '';
lvs.forEach((lv, i) => {
  const ox = (i % cols) * (CW + 8), oy = Math.floor(i / cols) * (CH + 8);
  let g = `<g transform="translate(${ox},${oy})"><text x="4" y="15" fill="#ccd" font-size="13" font-family="sans-serif">${lv.id} ${lv.name} · ink ${lv.ink}${lv.maxLines ? ' · max ' + lv.maxLines : ''}</text><g transform="translate(0,22) scale(${S})">`;
  g += `<rect width="400" height="700" fill="#0e1120" stroke="#334"/>`;
  for (const r of lv.noDraw || []) g += `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="#ffffff14" stroke="#ffffff33" stroke-dasharray="6 6"/>`;
  const COL = { hazard: '#ff4d6d', wall: '#8a90ad', spring: '#4ade80', glass: '#bdeeff', ice: '#7cc6e8', snow: '#ffffff', belt: '#ffd166', gate: '#ff9f1c' };
  const segSvg = (q, o, extra = '') => `<line x1="${q[0]}" y1="${q[1]}" x2="${q[2]}" y2="${q[3]}" stroke="${COL[o.type]}" stroke-width="${o.w || 12}" stroke-linecap="round" ${extra}/>`;
  for (const o of lv.obstacles) {
    if (o.type === 'bumper') { g += `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r}" fill="#ff9f1c"/>`; continue; }
    if (Ph.ZONES && Ph.ZONES.has(o.type)) { const C = { water: '#3fa0e655', wind: '#ffffff22', grav: '#9b5de544' }[o.type]; g += `<rect x="${o.rect[0]}" y="${o.rect[1]}" width="${o.rect[2]}" height="${o.rect[3]}" fill="${C}" stroke="#ffffff55" stroke-dasharray="5 5"/><text x="${o.rect[0] + 6}" y="${o.rect[1] + 20}" fill="#fff" font-size="16">${o.type === 'wind' ? 'wind ' + o.f.map(Math.round) : o.type === 'grav' ? 'g×' + o.g : 'water'}</text>`; continue; }
    if (o.type === 'peg') { g += `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r}" fill="#8a90ad"/>`; continue; }
    if (o.type === 'magnet') { const col = (o.k ?? 1800) > 0 ? '#4361ee' : '#ff4d6d'; g += `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r || 120}" fill="none" stroke="${col}" stroke-dasharray="4 6"/><circle cx="${o.c[0]}" cy="${o.c[1]}" r="12" fill="${col}"/>`; continue; }
    if (o.type === 'button') { g += `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r || 14}" fill="#ff9f1c"/><text x="${o.c[0] - 5}" y="${o.c[1] + 5}" fill="#fff" font-size="14">${o.id}</text>`; continue; }
    if (o.type === 'portal') { for (const [m, c] of [[o.a, '#c084fc'], [o.b, '#38bdf8']]) g += `<circle cx="${m[0]}" cy="${m[1]}" r="${o.r || 20}" fill="none" stroke="${c}" stroke-width="5"/>`; continue; }
    if (Ph.isDyn(o)) for (let k = 1; k <= 6; k++) g += segSvg(Ph.poseAt(o, k * 0.25), o, 'opacity=".18"');   // 0.25 s aralıklı hayaletler
    g += segSvg([o.a[0], o.a[1], o.b[0], o.b[1]], o);
  }
  g += `<circle cx="${lv.goal.x}" cy="${lv.goal.y}" r="${lv.goal.r}" fill="none" stroke="#ffd166" stroke-width="4"/>`;
  g += `<circle cx="${lv.ball[0]}" cy="${lv.ball[1]}" r="10" fill="#fff"/>`;
  const s = sols[lv.id];
  if (s) {
    for (const l of s.lines) g += `<line x1="${l[0][0]}" y1="${l[0][1]}" x2="${l[1][0]}" y2="${l[1][1]}" stroke="#5ee6ff" stroke-width="5" stroke-linecap="round"/>`;
    const r = Ph.run(lv, s.lines, true);
    g += `<polyline fill="none" stroke="${r.state === 'win' ? '#4ade80' : '#f80'}" stroke-width="2" opacity=".8" points="${r.path.filter((_, k) => k % 3 === 0).map(p => p.map(v => v.toFixed(0)).join(',')).join(' ')}"/>`;
    g += `<text x="8" y="690" fill="#8f8" font-size="22" font-family="sans-serif">${s.ink} ink · ${s.minLines}L · ${s.manual ? 'manual' : s.findRate + '%'}</text>`;
  } else g += `<text x="8" y="690" fill="#f66" font-size="26" font-family="sans-serif">NO SOLUTION</text>`;
  svg += g + '</g></g>';
});
const rows = Math.ceil(lvs.length / cols), W = cols * (CW + 8), H = rows * (CH + 8);
const html = path.join(__dirname, 'test-out', 'sheet.html');
fs.mkdirSync(path.dirname(html), { recursive: true });
fs.writeFileSync(html, `<html><body style="margin:0;background:#05060c"><svg width="${W}" height="${H}">${svg}</svg></body></html>`);
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
execFileSync(exe, ['--headless=new', '--disable-gpu', `--screenshot=${outPng}`, `--window-size=${W},${H}`, '--hide-scrollbars', 'file:///' + html.split(path.sep).join('/')], { stdio: 'ignore' });
console.log(outPng);
