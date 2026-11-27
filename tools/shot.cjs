// Ekran görüntüsü aracı: oyunu başsız Chrome'da açar, verilen JS'i çalıştırır, bekler, PNG kaydeder.
// Kullanım: node tools/shot.cjs <çıktı.png> "<js>" [beklemeMs] ["<js2>" beklemeMs2 çıktı2.png ...]
//   ör. node tools/shot.cjs a.png "Game.load(201)" 300
//       deneme seviyesi: "LEVELS.push({id:999,name:'Demo',ball:[200,60],goal:{x:200,y:600,r:28},ink:300,obstacles:[...]});Game.load(999)"
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const PORT = 9800 + Math.floor(Math.random() * 150), prof = path.join(__dirname, 'test-out', 'profil-shot');
const br = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--no-first-run', '--allow-file-access-from-files', '--window-size=420,780', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, seq = 0; const pending = {};
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending[id] = { res, rej }); };
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
(async () => {
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (targets.length) break; } catch (e) {} await sleep(200); }
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { (d.error ? pending[d.id].rej : pending[d.id].res)(d.error || d.result); delete pending[d.id]; } if (d.method === 'Runtime.exceptionThrown') console.error('JS hata:', d.params.exceptionDetails.exception?.description); });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 400, height: 760, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'file:///' + path.resolve(__dirname, '..', 'index.html').split(path.sep).join('/') + '?all' });
  await sleep(700);
  const a = process.argv.slice(2), jobs = [];
  jobs.push({ out: a[0], js: a[1], ms: +(a[2] || 300) });
  for (let i = 3; i + 2 < a.length + 1; i += 3) if (a[i]) jobs.push({ js: a[i], ms: +(a[i + 1] || 300), out: a[i + 2] });
  for (const j of jobs) {
    const v = await ev(j.js); if (v !== undefined) console.log('→', JSON.stringify(v));
    await sleep(j.ms);
    const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.resolve(j.out), Buffer.from(r.data, 'base64')); console.log(path.resolve(j.out));
  }
  br.kill(); process.exit(0);
})().catch(e => { console.error(e); br.kill(); process.exit(1); });
