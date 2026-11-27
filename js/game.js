// Carom — oyun döngüsü, çizgi düzenleme, arayüz.
// Çizgiler düz doğru parçasıdır: bas (A) → sürükle → bırak (B). Seçili çizginin ucunu sürükle: merkezi etrafında döner
// (uzunluk/mürekkep sabit). Ortasından sürükle: taşınır. Fare tekerleği: döndürür.
(function () {
  const Ph = window.Physics, P = Ph.P, LEVELS = window.LEVELS;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');

  // ---- Kayıt ----
  const SAVE_KEY = 'carom.v1';
  let save = {};
  try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  const starsOf = id => (save[id] || 0);
  const UNLOCK_ALL = /[?&]all\b/.test(location.search);   // test için: index.html?all
  const unlocked = id => UNLOCK_ALL || id === 1 || starsOf(id - 1) > 0;

  // ---- İpuçları ----
  // İpucu = o seviyede topun tüm yolunu göster. Jetonla (başlangıçta HINT_START) ya da reklam izleyerek açılır; açılan seviye kalıcı.
  // Öğretici seviyeler (1..TUTORIAL) zaten tam önizlemeli.
  const HINT_KEY = 'carom.hints.v1', HINT_START = 3, TUTORIAL = 10;
  let hints = { tokens: HINT_START, used: [] };
  try { hints = Object.assign(hints, JSON.parse(localStorage.getItem(HINT_KEY)) || {}); } catch (e) {}
  const persistHints = () => { try { localStorage.setItem(HINT_KEY, JSON.stringify(hints)); } catch (e) {} };
  const hinted = id => hints.used.includes(id);
  let debugFull = false;   // test kancası: tüm seviyelerde tam önizleme
  const fullPreview = () => debugFull || level.id <= TUTORIAL || hinted(level.id) || solved(level.id);

  // ---- Günlük ödüller + çözüm (27 Kas, kullanıcı isteği) ----
  // Her gün girişte bir ödül; 7 günlük döngü. Gün atlanırsa döngü 1. güne döner. Çözüm (🔑) yalnız buradan kazanılır:
  // 4. ve 7. günler (3–4 günde bir). Çözüm = o seviyede çözücünün çizgilerini yerleştirir (js/solutions.js) + tam yol;
  // açılan seviye kalıcı (tekrar yerleştirmek bedava). Çözüm çizgileri aynen atılırsa en fazla 1★.
  const DAILY_KEY = 'carom.daily.v1', SOL_KEY = 'carom.sol.v1', SOLUTIONS = window.SOLUTIONS || {};
  const REWARDS = [{ h: 1 }, { h: 1 }, { h: 2 }, { s: 1 }, { h: 1 }, { h: 2 }, { s: 1, h: 2 }];
  let daily = { last: null, streak: 0 };   // last = son alınan gün (yerel gün numarası), streak = art arda gün sayısı
  let sols = { tokens: 0, used: [] };
  try { daily = Object.assign(daily, JSON.parse(localStorage.getItem(DAILY_KEY)) || {}); } catch (e) {}
  try { sols = Object.assign(sols, JSON.parse(localStorage.getItem(SOL_KEY)) || {}); } catch (e) {}
  const persistDaily = () => { try { localStorage.setItem(DAILY_KEY, JSON.stringify(daily)); localStorage.setItem(SOL_KEY, JSON.stringify(sols)); } catch (e) {} };
  const solved = id => sols.used.includes(id);
  let dayShift = 0;   // test kancası: takvimi ileri al (gün)
  const now = () => Date.now() + dayShift * 864e5;
  const today = () => { const t = now(); return Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5); };
  const canClaim = () => daily.last !== today();
  const alive = () => daily.last != null && daily.last >= today() - 1;          // seri sürüyor mu (dün ya da bugün alındı)
  const nextStreak = () => !canClaim() ? daily.streak : alive() ? daily.streak + 1 : 1;   // bugünün gün numarası
  const rewardOf = day => REWARDS[(day - 1) % REWARDS.length];
  // sıradaki çözüme kaç gün var (0 = bugün alınabilir)
  function daysToSolution() {
    const k0 = canClaim() ? 0 : 1, first = nextStreak() + k0;
    for (let k = 0; k < REWARDS.length; k++) if (rewardOf(first + k).s) return k0 + k;
    return Infinity;
  }
  const rewardHtml = r => (r.s ? '<span>🔑</span>' : '') + (r.h ? `<span>💡${r.h > 1 ? '<sub>×' + r.h + '</sub>' : ''}</span>` : '');
  function renderDaily() {
    const cur = nextStreak(), week = Math.floor((cur - 1) / REWARDS.length), got = alive() ? daily.streak : 0;
    $('dDays').innerHTML = REWARDS.map((r, i) => {
      const d = week * REWARDS.length + i + 1, cls = d <= got ? ' got' : d === cur && canClaim() ? ' today' : '';
      return `<div class="day${cls}${r.s ? ' key' : ''}"><small>Day ${d}</small><div>${rewardHtml(r)}</div>${d <= got ? '<i>✓</i>' : ''}</div>`;
    }).join('');
    const c = $('bClaim'); c.disabled = !canClaim();
    if (canClaim()) c.textContent = 'Claim';
    else {
      const t = now(), mid = new Date(t); mid.setHours(24, 0, 0, 0); const m = Math.max(1, Math.ceil((mid - t) / 6e4));
      c.textContent = `Next reward in ${Math.floor(m / 60)}h ${m % 60}m`;
    }
    $('dStreak').textContent = got ? `🔥 ${got}-day streak` : 'Start your streak today';
    $('dHave').textContent = `You have 💡 ${hints.tokens} · 🔑 ${sols.tokens}`;
  }
  function openDaily() { renderDaily(); $('daily').classList.remove('hidden'); }
  function claimDaily() {
    if (!canClaim()) return null;
    const d = nextStreak(), r = rewardOf(d);
    hints.tokens += r.h || 0; sols.tokens += r.s || 0;
    daily = { last: today(), streak: d }; persistHints(); persistDaily();
    renderDaily(); updateMenuBar(); if (level && !$('play').classList.contains('hidden')) updateUI();
    const el = $('dDays').querySelectorAll('.day')[(d - 1) % REWARDS.length]; if (el) el.classList.add('pop');
    return r;
  }
  function updateMenuBar() {
    $('mHints').textContent = hints.tokens; $('mSols').textContent = sols.tokens;
    $('bDaily').classList.toggle('ready', canClaim());
  }

  // Reklam: şimdilik yer tutucu (3 sn geri sayım). Mobilde AdMob ödüllü reklamla değiştirilecek; söz true = ödül hak edildi.
  const Ads = {
    showRewarded() {
      return new Promise(res => {
        const box = $('ad'), n = $('adCount'); let k = 3;
        n.textContent = k; box.classList.remove('hidden');
        const tick = setInterval(() => { if (--k > 0) n.textContent = k; else { clearInterval(tick); box.classList.add('hidden'); res(true); } }, 1000);
      });
    },
  };

  // ---- Durum ----
  let level = null, lines = [], sim = null, state = 'edit', trail = [], acc = 0, last = 0, flash = 0;
  let brokeAt = {};   // cam kırılma anı (engel sırası → sim.t), kırıntı animasyonu için
  let ghost = [], runPath = [];   // ghost: son atışın yolu, runPath: süren atış
  // Deneme geçmişi (27 Kas): son HIST_MAX atışın yolu + o atıştaki çizgiler, her biri kendi renginde (renk deneme numarasına bağlı).
  // solo = tek gösterilen denemenin numarası (0 = hepsi); solo modunda çizgilerin açıları yazılır ve çizgiler geri yüklenebilir.
  const HIST_MAX = 5;
  let history = [], attemptNo = 0, solo = 0, dropLines = [];
  // Açı ince ayarı: − / + düğmeleri rotStep derece döndürür (×0.1 / ×1 / ×10)
  const STEP_KEY = 'carom.step';
  let rotStep = 1;
  try { rotStep = [0.1, 1, 10].includes(+localStorage.getItem(STEP_KEY)) ? +localStorage.getItem(STEP_KEY) : 1; } catch (e) {}
  let sel = -1;          // seçili çizgi
  let drag = null;       // {mode:'draw'|'rot'|'move', ...}
  let scale = 1, ox = 0, oy = 0, dpr = 1;

  const segLen = s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
  const inkUsed = () => Ph.inkOf(lines) + (drag && drag.mode === 'draw' ? segLen(drag.seg) : 0);
  const inkLeft = () => Math.max(0, level.ink - inkUsed());
  // 3★ eşiği: level.star3 (çözücüden: en az mürekkep × 1.5) yoksa sınırın %35'i. 2★: 3★ eşiği ile sınırın ortası.
  const star3 = () => level.star3 ?? level.ink * 0.35;
  const starsFor = used => used <= star3() ? 3 : used <= (star3() + level.ink) / 2 ? 2 : 1;

  // ---- Ekran ölçekleme (400x700 dünyayı sahneye sığdır) ----
  function resize() {
    const r = $('stage').getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    scale = Math.min(r.width / P.W, r.height / P.H);
    ox = (r.width - P.W * scale) / 2; oy = (r.height - P.H * scale) / 2;
  }
  window.addEventListener('resize', resize);
  const toWorld = e => {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left - ox) / scale, (e.clientY - r.top - oy) / scale];
  };

  // ---- Menü ----
  function showMenu() {
    $('play').classList.add('hidden'); $('win').classList.add('hidden'); $('menu').classList.remove('hidden');
    const g = $('grid'); g.innerHTML = '';
    const CH = window.CHAPTERS || [], SE = window.SECTIONS || [];
    const next = (LEVELS.find(l => unlocked(l.id) && !starsOf(l.id)) || {}).id;
    for (const lv of LEVELS) {
      const ci = CH.findIndex(c => c.from === lv.id);
      if (ci >= 0) {
        const c = CH[ci], end = ci + 1 < CH.length ? CH[ci + 1].from - 1 : LEVELS.length, T = window.Themes.THEMES[c.theme];
        let got = 0; for (let i = c.from; i <= end; i++) got += starsOf(i);
        const h = document.createElement('div'); h.className = 'chapter' + (unlocked(c.from) ? '' : ' locked');
        h.innerHTML = `<i style="background:linear-gradient(160deg,${T.sky[0]},${T.sky[1]})"><em style="background:${T.line}"></em><em style="background:${T.goalRing}"></em></i>
          <div><small>Chapter ${ci + 1}</small><b>${c.name}</b>${c.feature ? `<em class="new">NEW · ${c.feature}</em>` : ''}</div><span>★ ${got}/${(end - c.from + 1) * 3}</span>`;
        g.appendChild(h);
      }
      const se = SE.find(x => x.from === lv.id);
      if (se) { const h = document.createElement('div'); h.className = 'section'; h.textContent = se.name; g.appendChild(h); }
      const b = document.createElement('button'), s = starsOf(lv.id), open = unlocked(lv.id);
      b.className = 'lv' + (open ? '' : ' locked') + (s ? ' done' : '') + (lv.id === next ? ' next' : '');
      b.innerHTML = `<b>${lv.id}</b><small>${open ? '★'.repeat(s) + '<span class="off">' + '★'.repeat(3 - s) + '</span>' : '🔒'}</small>`;
      if (open) b.onclick = () => load(lv.id);
      g.appendChild(b);
    }
    const n = g.querySelector('.lv.next'); if (n) n.scrollIntoView({ block: 'center' });
    updateMenuBar();
    if (canClaim() && autoShown !== today()) { autoShown = today(); openDaily(); }   // günde bir kez kendiliğinden açılır
  }
  let autoShown = null;

  // ---- Seviye ----
  function load(id) {
    level = LEVELS.find(l => l.id === id); lines = []; drag = null; sel = -1; runPath = []; ghost = [];
    history = []; attemptNo = 0; solo = 0; solKey = ''; toEdit(); renderHist();
    $('menu').classList.add('hidden'); $('win').classList.add('hidden'); $('play').classList.remove('hidden');
    $('lvNum').textContent = level.id; $('lvName').textContent = level.name;
    $('hint').textContent = level.hint || '';
    resize(); updateUI();
  }
  function toEdit() {
    if (runPath.length > 1) {   // biten/durdurulan atış geçmişe girer (aynı çizgilerle tekrar atış öncekinin yerine geçer)
      ghost = runPath;
      const same = history[0] && JSON.stringify(history[0].lines) === JSON.stringify(dropLines);
      const h = { n: same ? history[0].n : ++attemptNo, path: runPath, lines: dropLines };
      if (same) history[0] = h; else history.unshift(h);
      if (history.length > HIST_MAX) history.length = HIST_MAX;
      if (solo && !history.some(x => x.n === solo)) solo = 0;
      renderHist();
    }
    runPath = []; state = 'edit'; sim = null; trail = []; brokeAt = {};
    $('bGo').textContent = 'Drop'; $('bGo').classList.remove('reset');
  }
  function drop() {
    if (state !== 'edit' || !level) return;
    drag = null; sel = -1; updateUI();
    dropLines = lines.map(s => s.map(p => [...p]));
    sim = Ph.create(level, lines); state = 'run'; trail = []; acc = 0; runPath = [[sim.x, sim.y]];
    $('bGo').textContent = 'Reset'; $('bGo').classList.add('reset');
    $('hint').textContent = '';
  }
  function updateUI() {
    $('inkBar').style.width = (100 * inkLeft() / level.ink) + '%';
    const ml = level.maxLines, chip = $('linesLeft');
    chip.classList.toggle('hidden', !ml);
    if (ml) { const left = ml - lines.length; chip.textContent = `${left}/${ml}`; chip.classList.toggle('empty', left <= 0); }
    $('bUndo').textContent = sel >= 0 ? 'Delete' : 'Undo';
    const hb = $('bHint');
    hb.classList.toggle('hidden', level.id <= TUTORIAL || level.preview === Infinity);   // tam önizlemeli seviyede ipucu gereksiz
    hb.classList.toggle('on', hinted(level.id));
    $('hintCount').textContent = hinted(level.id) ? '✓' : hints.tokens;
    const sb = $('bSol');
    sb.classList.toggle('hidden', level.id <= TUTORIAL || level.preview === Infinity || !SOLUTIONS[level.id]);
    sb.classList.toggle('on', solved(level.id));
    $('solCount').textContent = solved(level.id) ? '✓' : sols.tokens;
    const rotOn = sel >= 0 && state === 'edit';
    $('rot').classList.toggle('hidden', !rotOn); $('hist').classList.toggle('hidden', rotOn);
    if (rotOn) $('angle').textContent = angleF(lines[sel]).toFixed(1) + '°';
  }

  // ---- Deneme geçmişi ----
  const HIST_PAL = ['#ff7a3d', '#e84a8f', '#8b5cf6', '#d4a000', '#9c6644'];
  const histColor = n => (window.Themes.themeOf(level.id).history || HIST_PAL)[(n - 1) % HIST_MAX];
  function renderHist() {
    const el = $('hist');
    if (!history.length) { el.innerHTML = '<span class="tip">Tap a line to fine-tune its angle</span>'; return; }
    el.innerHTML = '<small>Tries</small>' + history.slice().reverse().map(h =>
      `<button class="hc${solo === h.n ? ' on' : solo ? ' dim' : ''}" data-n="${h.n}" style="--c:${histColor(h.n)}">${h.n}</button>`).join('')
      + (solo ? '<button class="hr" data-restore="1">↺ Restore</button>' : '');
  }
  $('hist').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || state === 'run') return;
    if (b.dataset.restore) {
      const h = history.find(x => x.n === solo); if (!h) return;
      lines = h.lines.map(s => s.map(p => [...p])); sel = -1; solo = 0;
      updateUI(); renderHist(); toast(`Lines from try ${h.n} restored`, true); return;
    }
    const n = +b.dataset.n; solo = solo === n ? 0 : n; renderHist();
  });

  // ---- Açı ince ayarı ----
  // + = saat yönünün tersine (ekrandaki açı büyür), − = saat yönünde. Döndürme merkez etrafında, uzunluk sabit.
  function rotateSel(deg) {
    if (state !== 'edit' || sel < 0) return false;
    const s = lines[sel], a = Math.atan2(s[1][1] - s[0][1], s[1][0] - s[0][0]) - deg * Math.PI / 180;
    const n = rotated(s, 1, a);
    if (!validSeg(n)) { toast("Blocked — can't rotate there"); return false; }
    lines[sel] = n; updateUI(); return true;
  }
  function holdRepeat(btn, fn) {   // basılı tutunca tekrar eder
    let t1 = 0, t2 = 0;
    const stop = () => { clearTimeout(t1); clearInterval(t2); };
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); stop();
      if (fn()) t1 = setTimeout(() => { t2 = setInterval(() => { if (!fn()) stop(); }, 60); }, 380);
    });
    for (const k of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(k, stop);
  }
  holdRepeat($('bRotL'), () => rotateSel(-rotStep));
  holdRepeat($('bRotR'), () => rotateSel(rotStep));
  const steps = [...document.querySelectorAll('.steps button')];
  const showStep = () => steps.forEach(b => b.classList.toggle('on', +b.dataset.s === rotStep));
  steps.forEach(b => b.onclick = () => { rotStep = +b.dataset.s; showStep(); try { localStorage.setItem(STEP_KEY, rotStep); } catch (e) {} });
  showStep();

  // ---- İpucu akışı ----
  function grantHint() {
    if (!hinted(level.id)) hints.used.push(level.id);
    persistHints(); prevKey = ''; $('hintBox').classList.add('hidden'); updateUI(); toast('Full path revealed', true);
  }
  function openHint() {
    if (state === 'run' || hinted(level.id)) { if (hinted(level.id)) toast('Hint is on for this level', true); return; }
    const t = hints.tokens, use = $('bUseHint');
    use.disabled = t <= 0; use.textContent = t > 0 ? `Use a hint (${t} left)` : 'No hints left';
    $('hintBox').classList.remove('hidden');
  }
  $('bHint').onclick = openHint;
  $('bUseHint').onclick = () => { if (hints.tokens > 0) { hints.tokens--; grantHint(); } };
  $('bAdHint').onclick = () => { $('hintBox').classList.add('hidden'); Ads.showRewarded().then(ok => { if (ok) grantHint(); }); };
  $('bNoHint').onclick = () => $('hintBox').classList.add('hidden');

  // ---- Çözüm akışı ----
  let solKey = '';   // yerleştirilen çözümün çizgileri (JSON); aynen atılırsa yıldız 1 ile sınırlı
  function placeSolution() {
    toEdit(); lines = SOLUTIONS[level.id].map(s => s.map(p => [...p])); sel = -1; solo = 0;
    solKey = JSON.stringify(lines); prevKey = ''; renderHist(); updateUI();
    toast('Solution placed — press Drop', true);
  }
  function openSol() {
    if (state === 'run' || !SOLUTIONS[level.id]) return;
    if (solved(level.id)) { placeSolution(); return; }
    const t = sols.tokens, use = $('bUseSol'), d = daysToSolution();
    use.disabled = t <= 0; use.textContent = t > 0 ? `Show solution (${t} left)` : 'No solutions left';
    $('solTxt').textContent = t > 0 ? 'Places lines that solve this level. Solving it this way gives 1 ★.'
      : d === 0 ? "Claim today's daily reward to get one!" : `Earn solutions from Daily Rewards — next one in ${d} day${d > 1 ? 's' : ''}.`;
    $('solBox').classList.remove('hidden');
  }
  $('bSol').onclick = openSol;
  $('bUseSol').onclick = () => {
    if (sols.tokens <= 0) return;
    sols.tokens--; if (!solved(level.id)) sols.used.push(level.id); persistDaily();
    $('solBox').classList.add('hidden'); placeSolution();
  };
  $('bSolDaily').onclick = () => { $('solBox').classList.add('hidden'); openDaily(); };
  $('bNoSol').onclick = () => $('solBox').classList.add('hidden');
  $('bDaily').onclick = openDaily;
  $('bClaim').onclick = claimDaily;
  $('bDailyClose').onclick = () => $('daily').classList.add('hidden');

  function toast(msg, good) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show'); t.classList.toggle('good', !!good);
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 1100);
  }

  function onWin() {
    const used = Ph.inkOf(lines), withSol = !!solKey && JSON.stringify(dropLines) === solKey, s = withSol ? 1 : starsFor(used);
    save[level.id] = Math.max(starsOf(level.id), s); persist();
    $('stars').innerHTML = [1, 2, 3].map(i => `<span class="${i <= s ? '' : 'off'}">★</span>`).join('');
    $('winInk').textContent = withSol ? 'Solved with the solution — draw your own lines for more ★' : `Ink used: ${Math.round(100 * used / level.ink)}%`;
    $('bNext').style.display = LEVELS.some(l => l.id === level.id + 1) ? '' : 'none';
    setTimeout(() => $('win').classList.remove('hidden'), 450);
  }
  function onLose(why) {
    toast(why === 'hazard' ? 'Ouch! Red is deadly.' : why === 'stuck' ? 'The ball got stuck.' : 'Missed!');
    flash = 1;
    setTimeout(() => { if (state === 'lose') toEdit(); }, 900);
  }

  // ---- Çizgi geometrisi ----
  const inside = p => p[0] >= 0 && p[0] <= P.W && p[1] >= 0 && p[1] <= P.H;
  const clampW = p => [Math.max(0, Math.min(P.W, p[0])), Math.max(0, Math.min(P.H, p[1]))];
  const distToSeg = (p, s) => { const c = Ph.closest(p[0], p[1], { ax: s[0][0], ay: s[0][1], bx: s[1][0], by: s[1][1] }); return Math.hypot(p[0] - c[0], p[1] - c[1]); };
  // Geçerli: alanın içinde ve topun başlangıç noktasına değmiyor
  // Geçerlilik kuralları physics.js'te (çözücüyle aynı): alan içi, topa değmiyor, yasak bölgede değil, en az uzunluk
  const validSeg = s => Ph.validLine(level, s[0], s[1]);
  const inZone = p => (level.noDraw || []).some(r => p[0] >= r[0] && p[0] <= r[0] + r[2] && p[1] >= r[1] && p[1] <= r[1] + r[3]);
  const maxLines = () => level.maxLines || Infinity;
  // Ekrandaki açı (0–180, saat yönünün tersine), 0.1° hassasiyet; etiketlerde tam sayıysa ondalıksız
  const angleF = s => { const a = Math.atan2(-(s[1][1] - s[0][1]), s[1][0] - s[0][0]) * 180 / Math.PI, r = Math.round(((a % 180) + 180) % 180 * 10) / 10; return r >= 180 ? 0 : r; };
  const fmtAng = s => { const a = angleF(s); return (Number.isInteger(a) ? a : a.toFixed(1)) + '°'; };
  const center = s => [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2];
  const snap = (ang, e) => { const st = (e && e.shiftKey ? 15 : 1) * Math.PI / 180; return Math.round(ang / st) * st; };
  // i ucunu verilen açıya getirerek merkez etrafında döndür
  function rotated(s, i, ang) {
    const c = center(s), h = segLen(s) / 2, dx = Math.cos(ang) * h, dy = Math.sin(ang) * h;
    const pi = [c[0] + dx, c[1] + dy], po = [c[0] - dx, c[1] - dy];
    return i === 1 ? [po, pi] : [pi, po];
  }
  const handleR = () => 24 / scale;   // ekranda ~24px dokunma yarıçapı

  // ---- Girdi ----
  cv.addEventListener('pointerdown', e => {
    if (!level) return;
    if (state === 'run') { toEdit(); return; }
    if (state !== 'edit') return;
    const p = toWorld(e);
    $('hint').textContent = '';
    // 1) seçili çizginin uç tutamakları → döndür
    if (sel >= 0) {
      const s = lines[sel];
      for (let i = 0; i < 2; i++) if (Math.hypot(p[0] - s[i][0], p[1] - s[i][1]) < handleR()) {
        drag = { mode: 'rot', i }; cv.setPointerCapture(e.pointerId); return;
      }
    }
    // 2) bir çizginin gövdesi → seç + taşı
    let hit = -1, hd = Math.max(12, 16 / scale);
    for (let k = lines.length - 1; k >= 0; k--) { const d = distToSeg(p, lines[k]); if (d < hd) { hd = d; hit = k; } }
    if (hit >= 0) {
      sel = hit; drag = { mode: 'move', from: p, orig: lines[hit].map(q => [...q]) };
      cv.setPointerCapture(e.pointerId); updateUI(); return;
    }
    // 3) boş alan → yeni çizgi (A noktası)
    sel = -1; updateUI();
    if (!inside(p)) return;
    if (lines.length >= maxLines()) { toast(`Only ${maxLines()} line${maxLines() > 1 ? 's' : ''} allowed`); return; }
    if (inkLeft() < P.MIN_STROKE) { toast('Out of ink'); return; }
    if (inZone(p)) { toast("Can't draw in striped areas"); return; }
    if (Math.hypot(p[0] - level.ball[0], p[1] - level.ball[1]) < P.R + 8) return;
    drag = { mode: 'draw', seg: [p, [...p]] };
    cv.setPointerCapture(e.pointerId);
  });

  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = toWorld(e);
    if (drag.mode === 'draw') {
      const a = drag.seg[0]; let b = clampW(p);
      const max = level.ink - Ph.inkOf(lines), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > max) { const t = max / d; b = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
      if (e.shiftKey && d > 1) { const ang = snap(Math.atan2(b[1] - a[1], b[0] - a[0]), e), l = Math.hypot(b[0] - a[0], b[1] - a[1]); b = [a[0] + Math.cos(ang) * l, a[1] + Math.sin(ang) * l]; }
      drag.seg[1] = b; updateUI();
    } else if (drag.mode === 'rot') {
      const s = lines[sel], c = center(s);
      if (Math.hypot(p[0] - c[0], p[1] - c[1]) < 4) return;
      const n = rotated(s, drag.i, snap(Math.atan2(p[1] - c[1], p[0] - c[0]), e));
      if (validSeg(n)) { lines[sel] = n; updateUI(); }
    } else if (drag.mode === 'move') {
      const dx = p[0] - drag.from[0], dy = p[1] - drag.from[1];
      const n = drag.orig.map(q => [q[0] + dx, q[1] + dy]);
      if (validSeg(n)) lines[sel] = n;
      else { // kenara yaslanabilsin: eksenleri ayrı dene
        const nx = drag.orig.map(q => [q[0] + dx, q[1]]), ny = drag.orig.map(q => [q[0], q[1] + dy]);
        if (validSeg(nx)) lines[sel] = nx; else if (validSeg(ny)) lines[sel] = ny;
      }
    }
  });

  function endDrag() {
    if (!drag) return;
    if (drag.mode === 'draw') {
      const s = drag.seg;
      if (segLen(s) < P.MIN_STROKE) { if (segLen(s) > 4) toast('Too short — drag further'); }
      else if (!validSeg(s)) toast(distToSeg(level.ball, s) < P.R + 8 ? "Can't draw through the ball" : (level.noDraw || []).some(r => Ph.segHitsRect(s[0], s[1], r)) ? "Can't draw in striped areas" : "Lines can't cross walls");
      else { lines.push(s); sel = lines.length - 1; }
    }
    drag = null; updateUI();
  }
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('wheel', e => {
    if (state !== 'edit' || sel < 0) return;
    e.preventDefault();
    const s = lines[sel], a = Math.atan2(s[1][1] - s[0][1], s[1][0] - s[0][0]) + Math.sign(e.deltaY) * (e.shiftKey ? 15 : 3) * Math.PI / 180;
    const n = rotated(s, 1, a);
    if (validSeg(n)) { lines[sel] = n; updateUI(); }
  }, { passive: false });

  // ---- Düğmeler ----
  $('bGo').onclick = () => state === 'edit' ? drop() : toEdit();
  $('bUndo').onclick = () => {
    if (state === 'run') return;
    toEdit();
    if (sel >= 0) { lines.splice(sel, 1); sel = -1; } else lines.pop();
    updateUI();
  };
  $('bClear').onclick = () => { if (state !== 'run') { toEdit(); lines = []; sel = -1; updateUI(); } };
  $('bBack').onclick = showMenu;
  $('bRetry').onclick = () => { $('win').classList.add('hidden'); toEdit(); };
  $('bNext').onclick = () => load(level.id + 1);
  window.addEventListener('keydown', e => {
    if ($('play').classList.contains('hidden') || ['hintBox', 'ad', 'solBox', 'daily'].some(k => !$(k).classList.contains('hidden'))) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('bGo').onclick(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') $('bUndo').onclick();
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0) $('bUndo').onclick();
    if (e.key === 'Escape') { sel = -1; updateUI(); }
    if (sel >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); rotateSel(e.key === 'ArrowRight' ? rotStep : -rotStep); }
  });

  // ---- Döngü ----
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (state === 'run' && sim) {
      acc += dt;
      while (acc >= P.DT && state === 'run') {
        acc -= P.DT;
        const st = Ph.step(sim);
        trail.push([sim.x, sim.y]); if (trail.length > 24) trail.shift();
        if (Math.round(sim.t / P.DT) % 3 === 0 || st !== 'run') runPath.push([sim.x, sim.y]);
        if (st === 'win') { state = 'win'; onWin(); }
        else if (st === 'lose') { state = 'lose'; onLose(sim.why); }
      }
    }
    flash = Math.max(0, flash - dt * 2.5);
    draw(ts / 1000);
    requestAnimationFrame(frame);
  }

  // ---- Yol önizlemesi ----
  // Kısa önizleme (26 Kas): yol, top ilk kez bir oyuncu çizgisine değene kadar + ~0.3 s kuyruk (sekme yönü) gösterilir.
  // Sonrası oyuncunun tahmini; son atışın izi (ghost) yardım eder. Tam yol: öğretici seviyeler, ipucu alınmış seviye, level.preview = Infinity.
  const TAIL = 36;   // adım (1/120 s)
  let prevKey = '', prevDots = [], prevEnd = null;
  function computePreview() {
    const cur = drag && drag.mode === 'draw' && segLen(drag.seg) >= P.MIN_STROKE && validSeg(drag.seg) ? lines.concat([drag.seg]) : lines;
    const full = fullPreview() || level.preview === Infinity;
    const key = level.id + ':' + full + JSON.stringify(cur);
    if (key === prevKey) return;
    prevKey = key; prevDots = []; prevEnd = null;
    const s = Ph.create(level, cur);
    let n = 0, tail = -1;
    while (Ph.step(s) === 'run' && n < 2400) {
      n++;
      if (n % 4 === 0) prevDots.push([s.x, s.y]);
      if (!full && tail < 0 && s.lineTouch) tail = TAIL;
      if (tail >= 0 && --tail === 0) break;
    }
    if (s.state === 'win') prevEnd = 'win';
    else if (s.state === 'lose' && s.why === 'hazard') prevEnd = 'hazard';
  }

  // ---- Render ----
  // Oyun alanı chapter temasıyla çizilir (js/themes.js). Arka plan (gökyüzü + süs) seviye/ölçek değişince önbelleğe alınır.
  const TH = window.Themes, LINE_VIS = 6;   // görünen çizgi kalınlığı (fizik: P.LINE_W)
  let theme = TH.THEMES.pastel, bgCache = null, bgKey = '';
  const PAGE = '#fff4ec';
  function seg(s) { ctx.beginPath(); ctx.moveTo(s[0][0], s[0][1]); ctx.lineTo(s[1][0], s[1][1]); ctx.stroke(); }
  function label(txt, x, y) {
    ctx.font = '600 13px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(txt).width + 14;
    ctx.fillStyle = theme.label; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 11, w, 22, 11); ctx.fill();
    ctx.fillStyle = theme.labelText; ctx.fillText(txt, x, y + 0.5);
  }
  function background() {
    const k = level.id + ':' + scale + ':' + dpr;
    if (k !== bgKey) {
      bgKey = k; theme = TH.themeOf(level.id);
      bgCache = document.createElement('canvas');
      bgCache.width = Math.ceil(P.W * scale * dpr); bgCache.height = Math.ceil(P.H * scale * dpr);
      const c = bgCache.getContext('2d'); c.scale(bgCache.width / P.W, bgCache.height / P.H);
      TH.Draw.field(c, theme, P.W, P.H);
    }
    return bgCache;
  }

  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PAGE; ctx.fillRect(0, 0, cv.width, cv.height);
    if (!level) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    const D = TH.Draw, T = theme;

    // oyun alanı (yuvarlak köşeli)
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, P.W, P.H, 18); ctx.clip();
    ctx.drawImage(background(), 0, 0, P.W, P.H);
    if (T.fx) T.fx(ctx, t);

    for (const r of level.noDraw || []) D.zone(ctx, T, r);
    D.goal(ctx, T, level.goal, t);
    // Engeller. Hareketli parçalar topun düşüşünden beri geçen zamana göre çizilir (sim.t); düzenlemede t=0 konumu
    // (top bırakıldığı an) dolu, hareketin izi soluk hayaletler ve döngüyle gidip gelen yarı saydam bir kopya olarak gösterilir.
    const simT = sim && state !== 'edit' ? sim.t : 0;
    const live = sim && state !== 'edit' ? sim : null;   // kırılan cam / basılan düğme yalnız atış sırasında
    if (live) for (const k of live.broken) if (!brokeAt[k]) brokeAt[k] = live.t;
    const gateOpen = o => { let n = 0; if (live) for (const k of live.pressed) if (level.obstacles[k].id === o.id) n++; return !!o.open !== (n % 2 === 1); };
    for (const o of level.obstacles) if (Ph.ZONES.has(o.type)) D.area(ctx, T, o, t);   // bölgeler en altta
    let pi = 0;
    level.obstacles.forEach((o, oi) => {
      if (Ph.ZONES.has(o.type)) return;
      if (o.type === 'portal') { D.portal(ctx, T, o, t, pi++); return; }
      if (o.type === 'bumper') { D.bumper(ctx, T, o, t); return; }
      if (o.type === 'peg') { D.peg(ctx, T, o); return; }
      if (o.type === 'magnet') { D.magnet(ctx, T, o, t); return; }
      if (o.type === 'button') { D.button(ctx, T, o, !!live && live.pressed.includes(oi)); return; }
      if (o.type === 'gate') { D.gate(ctx, T, o, gateOpen(o)); return; }
      if (o.type === 'glass') { if (live && live.broken.includes(oi)) D.shards(ctx, T, o, live.t - brokeAt[oi]); else D.glass(ctx, T, o); return; }
      if (o.type === 'ice') { D.ice(ctx, T, o); return; }
      if (o.type === 'snow') { D.snow(ctx, T, o); return; }
      if (o.type === 'belt') { D.belt(ctx, T, o, t); return; }
      const drawSeg = q => { const s = { ...o, a: [q[0], q[1]], b: [q[2], q[3]] }; o.type === 'hazard' ? D.hazard(ctx, T, s, t) : o.type === 'spring' ? D.spring(ctx, T, s) : D.wall(ctx, T, s); };
      if (!Ph.isDyn(o)) { drawSeg([o.a[0], o.a[1], o.b[0], o.b[1]]); return; }
      if (state === 'edit') {
        const period = o.move ? o.move.T : 1 / Math.abs(o.spin.rps);
        ctx.save(); ctx.globalAlpha = .1;
        for (let k = 1; k < 8; k++) drawSeg(Ph.poseAt(o, period * k / 8));
        ctx.globalAlpha = .3; drawSeg(Ph.poseAt(o, t % period)); ctx.restore();
      }
      drawSeg(Ph.poseAt(o, simT));
    });

    // deneme geçmişi (yalnızca düzenlemede): eskiden yeniye, yeni olan en belirgin. Çizgiler kesikli, yol noktalı, sonu halka.
    const shown = state === 'edit' ? (solo ? history.filter(h => h.n === solo) : history) : [];
    for (let i = shown.length - 1; i >= 0; i--) {
      const h = shown[i], rank = history.indexOf(h), path = h.path;
      ctx.globalAlpha = solo ? 1 : [0.95, 0.7, 0.55, 0.42, 0.32][rank];
      ctx.strokeStyle = histColor(h.n); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
      for (const q of h.lines) seg(q);
      ctx.lineWidth = rank === 0 || solo ? 3 : 2.4; ctx.setLineDash([2, 7]);
      ctx.beginPath(); ctx.moveTo(path[0][0], path[0][1]); for (const q of path) ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.setLineDash([]);
      const e = path[path.length - 1]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(e[0], e[1], P.R * .8, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // oyuncu çizgileri
    lines.forEach((s, k) => D.line(ctx, T, s, k === sel && state === 'edit', LINE_VIS));

    // çizilmekte olan çizgi
    if (drag && drag.mode === 'draw') {
      const s = drag.seg, L = segLen(s), ok = L >= P.MIN_STROKE && validSeg(s);
      if (ok) D.line(ctx, T, s, false, LINE_VIS);
      else { ctx.strokeStyle = T.lineBad; ctx.lineWidth = LINE_VIS; ctx.lineCap = 'round'; ctx.setLineDash([8, 8]); seg(s); ctx.setLineDash([]); }
      ctx.fillStyle = T.line; ctx.beginPath(); ctx.arc(s[0][0], s[0][1], 5, 0, 7); ctx.fill();
      if (L > 10) label(fmtAng(s), (s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2 - 20);
    }

    // seçili çizgi: döndürme çemberi + uç tutamakları
    if (sel >= 0 && state === 'edit') {
      const s = lines[sel], c = center(s), h = segLen(s) / 2;
      ctx.strokeStyle = T.ring; ctx.lineWidth = 2; ctx.setLineDash([4, 7]);
      ctx.beginPath(); ctx.arc(c[0], c[1], h, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.handleEdge; ctx.beginPath(); ctx.arc(c[0], c[1], 3, 0, 7); ctx.fill();
      for (const q of s) {
        ctx.fillStyle = T.shadow; ctx.beginPath(); ctx.arc(q[0], q[1] + 3, 10, 0, 7); ctx.fill();
        ctx.fillStyle = T.handle; ctx.strokeStyle = T.handleEdge; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(q[0], q[1], 10, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = T.handleEdge; ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, 7); ctx.fill();
      }
      if (drag && drag.mode === 'rot') label(fmtAng(s), c[0], c[1] - 22);
    }
    // tek deneme gösterilirken o denemenin çizgilerinin açıları
    if (solo && state === 'edit') for (const h of shown) for (const q of h.lines) { const c = center(q); label(fmtAng(q), c[0], c[1] + 20); }


    // yol önizlemesi (yalnızca düzenleme sırasında)
    if (state === 'edit') {
      computePreview();
      const N = prevDots.length, cut = prevEnd ? 0 : Math.min(8, N); // kesilen yol sonda solar
      ctx.fillStyle = T.dot;
      for (let i = 0; i < N; i += 2) {
        const fade = i >= N - cut ? (N - i) / (cut + 1) : 1;
        ctx.globalAlpha = fade; ctx.beginPath(); ctx.arc(prevDots[i][0], prevDots[i][1], 3, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const e = prevDots[N - 1];
      if (e && prevEnd === 'hazard') {
        ctx.strokeStyle = T.x; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(e[0] - 6, e[1] - 6); ctx.lineTo(e[0] + 6, e[1] + 6); ctx.moveTo(e[0] + 6, e[1] - 6); ctx.lineTo(e[0] - 6, e[1] + 6); ctx.stroke();
      }
    }

    // top
    const bx = sim ? sim.x : level.ball[0], by = sim ? sim.y : level.ball[1];
    for (let i = 0; i < trail.length; i++) {
      const a = i / trail.length;
      ctx.fillStyle = T.trail + (a * 0.3) + ')';
      ctx.beginPath(); ctx.arc(trail[i][0], trail[i][1], P.R * (0.4 + a * 0.6), 0, 7); ctx.fill();
    }
    D.ball(ctx, T, bx, by, P.R, flash);
    ctx.restore();
  }

  // Test kancası (başsız tarayıcı testi için)
  window.Game = {
    load, drop, setLines: l => { lines = l.map(s => s.map(p => [...p])); sel = -1; updateUI(); },
    get lines() { return lines; }, get sel() { return sel; },
    get preview() { if (level) computePreview(); return { dots: prevDots.length, end: prevEnd, last: prevDots[prevDots.length - 1] }; },
    get state() { return state; }, get level() { return level; }, get ghost() { return ghost.length; },
    get history() { return history.map(h => ({ n: h.n, lines: h.lines.length, path: h.path.length })); },
    get solo() { return solo; }, select(i) { sel = i; updateUI(); }, rotate: d => rotateSel(d), angle: i => angleF(lines[i]),
    set debugFull(v) { debugFull = v; prevKey = ''; }, get hints() { return JSON.parse(JSON.stringify(hints)); },
    resetHints() { hints = { tokens: HINT_START, used: [] }; persistHints(); if (level) updateUI(); },
    get daily() { return { ...daily, today: today(), canClaim: canClaim(), next: nextStreak(), toSol: daysToSolution(), sols: JSON.parse(JSON.stringify(sols)) }; },
    set dayShift(v) { dayShift = v; updateMenuBar(); }, claim: () => claimDaily(), openDaily,
    resetDaily() { daily = { last: null, streak: 0 }; sols = { tokens: 0, used: [] }; persistDaily(); updateMenuBar(); if (level) updateUI(); },
    giveSolutions(n) { sols.tokens += n; persistDaily(); updateMenuBar(); if (level) updateUI(); },
  };

  showMenu();
  requestAnimationFrame(frame);
})();
