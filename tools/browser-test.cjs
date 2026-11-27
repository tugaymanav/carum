// Tarayıcı testi: oyunu başsız Chrome'da açar (DevTools Protokolü, ek paket yok).
// Her seviyeye solutions.json'daki çizgileri koyar, gerçek zamanlı oynatır, kazanmayı bekler.
// Ayrıca 1. seviyede fareyle gerçek çizim yapar. Ekran görüntüleri: tools/test-out/
// Kullanım: node tools/solve.cjs --json > tools/solutions.json && node tools/browser-test.cjs
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const out = path.join(__dirname, 'test-out'); fs.mkdirSync(out, { recursive: true });
const sols = JSON.parse(fs.readFileSync(path.join(__dirname, 'solutions.json'), 'utf8'));
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const PORT = 9300 + Math.floor(Math.random() * 500);
const br = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(out, 'profil')}`, '--no-first-run',
  '--allow-file-access-from-files', '--window-size=420,780', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, seq = 0; const pending = {}, errors = [];
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending[id] = { res, rej }); };
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text);
  return r.result.value;
}
const shot = async name => { await sleep(100); const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(r.data, 'base64')); };
const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
(async () => {
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (targets.length) break; } catch (e) {} await sleep(200); }
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', m => {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { (d.error ? pending[d.id].rej : pending[d.id].res)(d.error || d.result); delete pending[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push(d.params.entry.text);
  });
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 400, height: 760, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'file:///' + path.resolve(__dirname, '..', 'index.html').split(path.sep).join('/') });
  await sleep(800);
  await ev(`localStorage.clear()`); await ev(`document.getElementById('bDailyClose').click()`);
  await shot('00-menu');

  // 1) Gerçek fare çizimi: 1. seviye, topun altına sağa eğik çizgi
  await ev(`Game.load(1)`); await sleep(200);
  const box = await ev(`(()=>{const r=document.getElementById('cv').getBoundingClientRect();const s=Math.min(r.width/400,r.height/700);return {l:r.left+(r.width-400*s)/2,t:r.top+(r.height-700*s)/2,s}})()`);
  const W = (x, y) => [box.l + x * box.s, box.t + y * box.s];
  const dragPath = async (pts) => {                 // dünya koordinatlarında bas–sürükle–bırak
    await mouse('mousePressed', ...W(...pts[0]));
    for (let k = 1; k < pts.length; k++) for (let i = 1; i <= 10; i++)
      await mouse('mouseMoved', ...W(pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * i / 10, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * i / 10));
    await mouse('mouseReleased', ...W(...pts[pts.length - 1]));
  };
  const L = async () => (await ev(`JSON.stringify(Game.lines)`));
  const len = s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
  const check = (name, cond) => { console.log((cond ? 'TAMAM ' : 'HATA  ') + name); if (!cond) errors.push(name); };
  // a) dalgalı sürükleme bile düz A–B çizgisi olmalı
  await dragPath([[60, 240], [150, 200], [200, 380], [260, 330]]);
  let ls = JSON.parse(await L());
  check(`çizim düz doğru parçası (${JSON.stringify(ls)})`, ls.length === 1 && ls[0].length === 2 && Math.abs(ls[0][0][0] - 60) < 1 && Math.abs(ls[0][1][0] - 260) < 1);
  check('yeni çizgi seçili', await ev(`Game.sel`) === 0);
  await shot('01-drawn');
  // b) B ucunu sürükle → merkez etrafında döner, uzunluk sabit
  const L0 = len(ls[0]);
  await dragPath([[260, 330], [230, 400], [180, 420]]);
  ls = JSON.parse(await L());
  const c0 = [160, 285], c1 = [(ls[0][0][0] + ls[0][1][0]) / 2, (ls[0][0][1] + ls[0][1][1]) / 2];
  check(`döndürme: uzunluk korundu (${L0.toFixed(1)} → ${len(ls[0]).toFixed(1)}) ve merkez sabit`, Math.abs(len(ls[0]) - L0) < 0.5 && Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) < 0.5);
  check(`döndürme: B ucu imleç yönünde (${ls[0][1].map(Math.round)})`, ls[0][1][1] > 380);
  await mouse('mousePressed', ...W(...ls[0][1])); await mouse('mouseMoved', ...W(250, 330)); await shot('01b-rotating'); await mouse('mouseReleased', ...W(250, 330));
  ls = JSON.parse(await L());
  // c) ortadan sürükle → taşınır
  const before = ls[0].map(p => [...p]);
  await dragPath([[160, 285], [190, 255]]);
  ls = JSON.parse(await L());
  check('taşıma: +30,-30 kaydı', Math.abs(ls[0][0][0] - before[0][0] - 30) < 1 && Math.abs(ls[0][0][1] - before[0][1] + 30) < 1);
  // d) boş alana tıkla → seçim kalkar; kısa sürükleme çizgi oluşturmaz
  await dragPath([[330, 120], [345, 125]]);
  check('kısa çizgi reddedildi', JSON.parse(await L()).length === 1 && await ev(`Game.sel`) === -1);
  // e) topun içinden geçen çizgi reddedilir
  await dragPath([[60, 70], [200, 70]]);
  check('topa değen çizgi reddedildi', JSON.parse(await L()).length === 1);
  // f) çizgi sınırı: 14. seviyede 1 çizgi hakkı
  await ev(`Game.load(14)`); await sleep(100);
  await dragPath([[40, 300], [160, 340]]); await dragPath([[200, 150], [330, 200]]);
  check(`çizgi sınırı (maxLines 1) → ${JSON.parse(await L()).length} çizgi, çip "${await ev(`document.getElementById('linesLeft').textContent`)}"`, JSON.parse(await L()).length === 1);
  // g) yasak bölge: 13. seviyede taralı alana çizgi konamaz, taşınarak da sokulamaz
  await ev(`Game.load(13)`); await sleep(100);
  await dragPath([[100, 200], [250, 260]]);              // tamamen bölge içinde
  await dragPath([[100, 520], [250, 560]]);              // bölge dışında (y>490) → geçerli
  await dragPath([[175, 540], [175, 300]]);              // geçerli çizgiyi bölgeye taşımayı dene
  const z = JSON.parse(await L());
  check(`yasak bölge: içine çizilemez, içine taşınamaz (${JSON.stringify(z)})`, z.length === 1 && Math.min(z[0][0][1], z[0][1][1]) > 490);
  await shot('04-nodraw');
  await ev(`Game.drop()`); await sleep(500); await shot('02-falling');
  for (let i = 0; i < 40 && await ev(`Game.state`) === 'run'; i++) await sleep(150);
  console.log('fare çizimiyle sonuç:', await ev(`Game.state`));
  await sleep(600); await shot('03-after-drawn');

  // h) kısa önizleme + son atış izi + ipucu (26 Kas)
  {
    const id = 21, sl = JSON.stringify(sols[id].lines);
    await ev('Game.resetHints()'); await ev(`Game.load(${id})`); await ev(`Game.setLines(${sl})`); await sleep(80);
    const short = await ev('Game.preview');
    await ev('Game.debugFull = true'); const full = await ev('Game.preview'); await ev('Game.debugFull = false');
    check(`#${id} kısa önizleme çizgiye değince kesiliyor (${short.dots} < ${full.dots} nokta, son: ${short.end})`, short.dots < full.dots && short.end !== 'win' && full.end === 'win');
    await ev('Game.load(5)'); await ev(`Game.setLines(${JSON.stringify(sols[5].lines)})`);
    check('öğretici seviyede (5) tam önizleme', (await ev('Game.preview')).end === 'win');
    // ipucu kutusu: jetonla aç → tam yol, jeton 3→2
    await ev(`Game.load(${id})`); await ev(`Game.setLines(${sl})`); await sleep(80);
    await ev("document.getElementById('bHint').click()"); await sleep(150); await shot('05-hintbox');
    await ev("document.getElementById('bUseHint').click()"); await sleep(150);
    const h = await ev('Game.hints'), pv = await ev('Game.preview');
    check(`ipucu jetonla: jeton ${h.tokens}, açık ${JSON.stringify(h.used)}, önizleme ${pv.end}`, h.tokens === 2 && h.used.includes(id) && pv.end === 'win');
    await shot('06-hinted');
    // reklamla: 22. seviye
    await ev('Game.load(22)'); await ev("document.getElementById('bHint').click()"); await sleep(100);
    await ev("document.getElementById('bAdHint').click()"); await sleep(600); await shot('07-ad'); await sleep(3000);
    const h2 = await ev('Game.hints');
    check(`ipucu reklamla: jeton ${h2.tokens} (değişmedi), açık ${JSON.stringify(h2.used)}`, h2.tokens === 2 && h2.used.includes(22));
    // son atış izi: kaçıran atıştan sonra iz kalır
    await ev('Game.load(30)'); await ev('Game.setLines([])'); await ev('Game.drop()');
    for (let i = 0; i < 60 && await ev('Game.state') === 'run'; i++) await sleep(150);
    await sleep(1100);
    check(`kaçan atıştan sonra iz (${await ev('Game.ghost')} nokta), durum ${await ev('Game.state')}`, await ev('Game.ghost') > 5 && await ev('Game.state') === 'edit');
    await shot('08-ghost');
    await ev('Game.resetHints()');
  }

  // i) deneme geçmişi (son 5) + açı ince ayarı (27 Kas)
  {
    await ev('Game.load(149)'); await sleep(80);
    const base = sols[149].lines;
    for (let k = 0; k < 6; k++) {
      await ev(`Game.setLines(${JSON.stringify(base.map(q => q.map(p => [p[0] - k * 6, p[1]])))})`);
      await ev('Game.drop()'); await sleep(900); await ev("document.getElementById('bGo').click()"); await sleep(60);
    }
    let H = await ev('Game.history');
    check(`geçmiş en fazla 5 deneme, en yeni başta (${H.map(h => h.n)})`, H.length === 5 && H[0].n === 6 && H[4].n === 2 && H.every(h => h.lines === 2 && h.path > 5));
    await ev('Game.drop()'); await sleep(500); await ev("document.getElementById('bGo').click()"); await sleep(60);
    H = await ev('Game.history');
    check(`aynı çizgilerle tekrar atış yeni deneme açmıyor (${H.map(h => h.n)})`, H.length === 5 && H[0].n === 6);
    check('şeritte 5 çip', await ev("document.querySelectorAll('#hist .hc').length") === 5);
    await shot('09-history');
    await ev("document.querySelector('#hist .hc[data-n=\"4\"]').click()"); await sleep(60);
    check('çipe dokununca tek deneme (solo 4)', await ev('Game.solo') === 4);
    await shot('10-history-solo');
    await ev("document.querySelector('#hist .hr').click()"); await sleep(60);
    const got = JSON.parse(await L()), want = base.map(q => q.map(p => [p[0] - 18, p[1]]));
    check('Restore: 4. denemenin çizgileri geri geldi', JSON.stringify(got) === JSON.stringify(want) && await ev('Game.solo') === 0);
    // açı düğmeleri
    await ev('Game.load(1)'); await ev('Game.setLines([[[80,300],[260,380]]])'); await ev('Game.select(0)'); await sleep(60);
    check('çizgi seçiliyken açı şeridi görünür', await ev("!document.getElementById('rot').classList.contains('hidden') && document.getElementById('hist').classList.contains('hidden')"));
    const press = id => ev(`(()=>{const b=document.getElementById('${id}');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));})()`);
    const step = v => ev(`document.querySelector('.steps button[data-s="${v}"]').click()`);
    const ang = () => ev('Game.angle(0)');
    const a0 = await ang(), L0 = len(JSON.parse(await L())[0]);
    await step(1); await press('bRotR'); const a1 = await ang();
    await step(0.1); await press('bRotR'); const a2 = await ang();
    await step(10); await press('bRotL'); await press('bRotL'); const a3 = await ang();
    const d = (x, y) => Math.round((x - y) * 10) / 10;
    check(`+1° → ${a0}→${a1}, ×0.1 → ${a2}, ×10 iki kez − → ${a3}`, d(a1, a0) === 1 && d(a2, a1) === 0.1 && d(a2, a3) === 20);
    check('döndürmede uzunluk sabit', Math.abs(len(JSON.parse(await L())[0]) - L0) < 0.01);
    check(`açı göstergesi "${await ev("document.getElementById('angle').textContent")}"`, await ev("document.getElementById('angle').textContent") === a3.toFixed(1) + '°');
    await step(1);
    await shot('11-rotate');
  }

  // j) günlük ödüller + çözüm (27 Kas)
  {
    await ev('Game.resetDaily()'); await ev('Game.resetHints()'); await ev('Game.dayShift = 0');
    const vis = id => ev(`!document.getElementById('${id}').classList.contains('hidden')`);
    const click = id => ev(`document.getElementById('${id}').click()`);
    await ev('Game.load(122)'); await sleep(80);
    check('çözüm düğmesi görünür (122)', await vis('bSol'));
    await click('bSol'); await sleep(100);
    check('jeton yokken çözüm kutusu: düğme kapalı', await ev("document.getElementById('bUseSol').disabled") && /Daily|daily/.test(await ev("document.getElementById('solTxt').textContent")));
    await shot('12-sol-empty');
    await click('bSolDaily'); await sleep(100);
    check('kutudan günlük ödüle geçiş', await vis('daily') && !(await vis('solBox')));
    // 7 gün art arda: 1+1+2+0+1+2+2 = 9 ipucu, 2 çözüm (4. ve 7. gün)
    const got = [];
    for (let d = 0; d < 7; d++) { await ev(`Game.dayShift = ${d}`); got.push(await ev('JSON.stringify(Game.claim())')); }
    let D = await ev('Game.daily'), H = await ev('Game.hints');
    check(`7 gün: seri ${D.streak}, çözüm ${D.sols.tokens}, ipucu ${H.tokens} (${got.join(' ')})`, D.streak === 7 && D.sols.tokens === 2 && H.tokens === 3 + 9);
    check('aynı gün ikinci kez alınamaz', await ev('Game.claim()') === null);
    await ev('Game.openDaily()'); await sleep(100); await shot('13-daily-week');
    check(`8. gün döngü başı, sıradaki çözüm ${D.toSol} gün sonra`, D.toSol === 4);
    // gün atlanınca seri sıfırlanır
    await ev('Game.dayShift = 8'); D = await ev('Game.daily');
    check(`bir gün atlanınca seri 1'e döner (sıradaki ${D.next})`, D.next === 1 && D.canClaim);
    await ev('Game.openDaily()'); await sleep(100); await shot('14-daily-reset');
    await click('bDailyClose');
    // çözümü kullan → çizgiler yerleşir, tam yol, kazanınca 1★
    await ev('Game.dayShift = 0'); await ev('Game.load(122)'); await sleep(80);
    await click('bSol'); await sleep(100); await click('bUseSol'); await sleep(100);
    D = await ev('Game.daily'); const pv = await ev('Game.preview');
    check(`çözüm kullanıldı: jeton ${D.sols.tokens}, çizgi ${(await ev('Game.lines')).length}, önizleme ${pv.end}`, D.sols.tokens === 1 && D.sols.used.includes(122) && pv.end === 'win');
    await shot('15-solution');
    await ev('localStorage.removeItem("carom.v1")');
    await ev('Game.drop()');
    for (let i = 0; i < 80 && await ev('Game.state') === 'run'; i++) await sleep(150);
    await sleep(600);
    const stars = await ev("document.querySelectorAll('#stars span:not(.off)').length");
    check(`çözümle kazanınca 1★ (${await ev('Game.state')}, ${stars}★)`, await ev('Game.state') === 'win' && stars === 1);
    await shot('16-solution-win');
    await click('bRetry'); await ev('Game.setLines([])'); await click('bSol'); await sleep(100);
    check('açılmış seviyede çözüm bedava yeniden yerleşir', (await ev('Game.lines')).length > 0 && (await ev('Game.daily')).sols.tokens === 1 && !(await vis('solBox')));
    await ev('Game.resetDaily()'); await ev('Game.resetHints()');
    await ev('Game.dayShift = 0');
  }
  if (process.env.QUICK) { console.log('hatalar:', errors.length ? errors : 'yok'); br.kill(); process.exit(0); }

  // Seviye döngüsünde tüm yol kontrol edilir (çözümün hedefe vardığı)
  await ev('Game.debugFull = true');
  // 2) Her seviye çözücü çizgileriyle
  let ok = 0;
  for (const id of Object.keys(sols)) {
    const s = sols[id];
    await ev(`Game.load(${id})`);
    if (!s) { console.log(`#${id} çözüm yok`); continue; }
    await sleep(60);
    const p0 = await ev(`Game.preview`);
    if (id === '1') check(`önizleme: çizgisiz serbest düşüş ekrandan çıkıyor (${p0.dots} nokta, son y=${Math.round(p0.last[1])})`, p0.dots > 10 && p0.last[1] > 690);
    await ev(`Game.setLines(${JSON.stringify(s.lines)})`);
    await sleep(60);
    const pv = await ev(`Game.preview`);
    check(`#${id} önizleme tüm yolu gösterip hedefe varıyor`, pv.end === 'win');
    await shot(`L${String(id).padStart(3, '0')}`);
    await ev(`Game.drop()`);
    let st = 'run';
    for (let i = 0; i < 200 && st === 'run'; i++) { await sleep(100); st = await ev(`Game.state`); }
    console.log(`#${id} ${st}`); if (st === 'win') ok++;
  }
  console.log(`\n${ok}/${Object.keys(sols).length} seviye oyunda kazanıldı`);
  await sleep(700); await shot('99-win');
  console.log('hatalar:', errors.length ? errors : 'yok');
  br.kill(); process.exit(0);
})().catch(e => { console.error(e); br.kill(); process.exit(1); });
