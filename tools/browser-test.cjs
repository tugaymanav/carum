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
  await ev(`localStorage.clear()`);
  await shot('00-menu');

  // 1) Gerçek fare çizimi: 1. seviye, topun altına sağa eğik çizgi
  await ev(`Game.load(1)`); await sleep(200);
  const box = await ev(`(()=>{const r=document.getElementById('cv').getBoundingClientRect();const s=Math.min(r.width/400,r.height/700);return {l:r.left+(r.width-400*s)/2,t:r.top+(r.height-700*s)/2,s}})()`);
  const W = (x, y) => [box.l + x * box.s, box.t + y * box.s];
  const a = W(60, 240), b = W(260, 330);
  await mouse('mousePressed', ...a);
  for (let i = 1; i <= 20; i++) await mouse('mouseMoved', a[0] + (b[0] - a[0]) * i / 20, a[1] + (b[1] - a[1]) * i / 20);
  await mouse('mouseReleased', ...b);
  const nLines = await ev(`Game.level && document.getElementById('inkBar').style.width`);
  console.log('fare çizimi sonrası mürekkep çubuğu:', nLines);
  await shot('01-drawn');
  await ev(`Game.drop()`); await sleep(500); await shot('02-falling');
  for (let i = 0; i < 40 && await ev(`Game.state`) === 'run'; i++) await sleep(150);
  console.log('fare çizimiyle sonuç:', await ev(`Game.state`));
  await sleep(600); await shot('03-after-drawn');

  // 2) Her seviye çözücü çizgileriyle
  let ok = 0;
  for (const id of Object.keys(sols)) {
    const s = sols[id];
    await ev(`Game.load(${id})`);
    if (!s) { console.log(`#${id} çözüm yok`); continue; }
    await ev(`Game.setLines(${JSON.stringify(s.lines)})`);
    await shot(`L${String(id).padStart(2, '0')}`);
    await ev(`Game.drop()`);
    let st = 'run';
    for (let i = 0; i < 60 && st === 'run'; i++) { await sleep(100); st = await ev(`Game.state`); }
    console.log(`#${id} ${st}`); if (st === 'win') ok++;
  }
  console.log(`\n${ok}/${Object.keys(sols).length} seviye oyunda kazanıldı`);
  await sleep(700); await shot('99-win');
  console.log('hatalar:', errors.length ? errors : 'yok');
  br.kill(); process.exit(0);
})().catch(e => { console.error(e); br.kill(); process.exit(1); });
