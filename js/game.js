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

  // ---- Durum ----
  let level = null, lines = [], sim = null, state = 'edit', trail = [], acc = 0, last = 0, flash = 0;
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
    for (const lv of LEVELS) {
      const ch = (window.CHAPTERS || []).find(c => c.from === lv.id);
      if (ch) { const h = document.createElement('div'); h.className = 'chapter'; h.textContent = ch.name; g.appendChild(h); }
      const b = document.createElement('button'), s = starsOf(lv.id), open = unlocked(lv.id);
      b.className = 'lv' + (open ? '' : ' locked') + (s ? ' done' : '');
      b.innerHTML = `<b>${lv.id}</b><small>${open ? '★'.repeat(s) + '<span style="opacity:.25">' + '★'.repeat(3 - s) + '</span>' : '🔒'}</small>`;
      if (open) b.onclick = () => load(lv.id);
      g.appendChild(b);
    }
  }

  // ---- Seviye ----
  function load(id) {
    level = LEVELS.find(l => l.id === id); lines = []; drag = null; sel = -1; toEdit();
    $('menu').classList.add('hidden'); $('win').classList.add('hidden'); $('play').classList.remove('hidden');
    $('lvNum').textContent = level.id; $('lvName').textContent = level.name;
    $('hint').textContent = level.hint || '';
    resize(); updateUI();
  }
  function toEdit() {
    state = 'edit'; sim = null; trail = [];
    $('bGo').textContent = 'Drop'; $('bGo').classList.remove('reset');
  }
  function drop() {
    if (state !== 'edit' || !level) return;
    drag = null; sel = -1; updateUI();
    sim = Ph.create(level, lines); state = 'run'; trail = []; acc = 0;
    $('bGo').textContent = 'Reset'; $('bGo').classList.add('reset');
    $('hint').textContent = '';
  }
  function updateUI() {
    $('inkBar').style.width = (100 * inkLeft() / level.ink) + '%';
    const ml = level.maxLines, chip = $('linesLeft');
    chip.classList.toggle('hidden', !ml);
    if (ml) { const left = ml - lines.length; chip.textContent = `${left}/${ml}`; chip.classList.toggle('empty', left <= 0); }
    $('bUndo').textContent = sel >= 0 ? 'Delete' : 'Undo';
  }

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 1100);
  }

  function onWin() {
    const used = Ph.inkOf(lines), s = starsFor(used);
    save[level.id] = Math.max(starsOf(level.id), s); persist();
    $('stars').innerHTML = [1, 2, 3].map(i => `<span class="${i <= s ? '' : 'off'}">★</span>`).join('');
    $('winInk').textContent = `Ink used: ${Math.round(100 * used / level.ink)}%`;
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
  const angleOf = s => { let a = Math.atan2(-(s[1][1] - s[0][1]), s[1][0] - s[0][0]) * 180 / Math.PI; return Math.round((a + 360) % 180); };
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
      if (validSeg(n)) lines[sel] = n;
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
    if (validSeg(n)) lines[sel] = n;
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
    if ($('play').classList.contains('hidden')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('bGo').onclick(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') $('bUndo').onclick();
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0) $('bUndo').onclick();
    if (e.key === 'Escape') { sel = -1; updateUI(); }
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
        if (st === 'win') { state = 'win'; onWin(); }
        else if (st === 'lose') { state = 'lose'; onLose(sim.why); }
      }
    }
    flash = Math.max(0, flash - dt * 2.5);
    draw(ts / 1000);
    requestAnimationFrame(frame);
  }

  // ---- Yol önizlemesi ----
  // Topun izleyeceği yol noktalarla gösterilir. level.preview = gösterilecek sekme sayısı
  // (verilmezse tüm yol — kullanıcı kararı 24 Kas: kısmi önizleme fazla zorlaştırıyor).
  let prevKey = '', prevDots = [], prevEnd = null;
  const previewBounces = () => level.preview ?? Infinity;
  function computePreview() {
    const cur = drag && drag.mode === 'draw' && segLen(drag.seg) >= P.MIN_STROKE && validSeg(drag.seg) ? lines.concat([drag.seg]) : lines;
    const key = level.id + JSON.stringify(cur);
    if (key === prevKey) return;
    prevKey = key; prevDots = []; prevEnd = null;
    const s = Ph.create(level, cur), limit = previewBounces();
    let n = 0, tail = -1;
    while (Ph.step(s) === 'run' && n < 2400) {
      n++;
      if (n % 4 === 0) prevDots.push([s.x, s.y]);
      if (tail < 0 && s.hits >= limit) tail = 30;   // sekme sınırına ulaşıldı → ~0.25 s'lik kısa kuyruk
      if (tail >= 0 && --tail === 0) break;
    }
    if (s.state === 'win') prevEnd = 'win';
    else if (s.state === 'lose' && s.why === 'hazard') prevEnd = 'hazard';
  }

  // ---- Render ----
  function seg(s) { ctx.beginPath(); ctx.moveTo(s[0][0], s[0][1]); ctx.lineTo(s[1][0], s[1][1]); ctx.stroke(); }
  function label(txt, x, y) {
    ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(txt).width + 12;
    ctx.fillStyle = 'rgba(14,17,32,.85)'; ctx.fillRect(x - w / 2, y - 10, w, 20);
    ctx.fillStyle = '#e8ebf7'; ctx.fillText(txt, x, y);
  }

  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0e1120'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (!level) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);

    // oyun alanı
    ctx.fillStyle = '#121629'; ctx.fillRect(0, 0, P.W, P.H);
    ctx.fillStyle = '#1e2440';
    for (let x = 20; x < P.W; x += 40) for (let y = 20; y < P.H; y += 40) ctx.fillRect(x - 1, y - 1, 2, 2);
    ctx.strokeStyle = '#262c47'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, P.W - 1, P.H - 1);

    // hedef
    const g = level.goal, pulse = 1 + Math.sin(t * 3) * 0.05;
    const grd = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r * 1.6);
    grd.addColorStop(0, 'rgba(255,209,102,.35)'); grd.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(g.x, g.y, g.r * 1.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 12;
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r * pulse, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(g.x, g.y, 4, 0, 7); ctx.fill();

    // çizim yasağı bölgeleri (taralı)
    for (const r of level.noDraw || []) {
      ctx.save();
      ctx.fillStyle = 'rgba(138,144,173,.07)'; ctx.fillRect(r[0], r[1], r[2], r[3]);
      ctx.beginPath(); ctx.rect(r[0], r[1], r[2], r[3]); ctx.clip();
      ctx.strokeStyle = 'rgba(138,144,173,.16)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let d = -r[3]; d < r[2]; d += 14) { ctx.moveTo(r[0] + d, r[1] + r[3]); ctx.lineTo(r[0] + d + r[3], r[1]); }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(138,144,173,.3)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.strokeRect(r[0], r[1], r[2], r[3]); ctx.setLineDash([]);
    }

    // engeller
    ctx.lineCap = 'round';
    for (const o of level.obstacles) {
      if (o.type === 'hazard') { ctx.strokeStyle = '#ff4d6d'; ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 10 + Math.sin(t * 5) * 4; }
      else { ctx.strokeStyle = '#59618a'; ctx.shadowBlur = 0; }
      ctx.lineWidth = o.w || 12; seg([o.a, o.b]); ctx.shadowBlur = 0;
      if (o.type === 'wall') { ctx.strokeStyle = '#7d86b3'; ctx.lineWidth = 2; seg([o.a, o.b]); }
    }

    // oyuncu çizgileri
    ctx.shadowColor = '#5ee6ff'; ctx.lineWidth = P.LINE_W;
    lines.forEach((s, k) => {
      ctx.strokeStyle = k === sel ? '#b8f4ff' : '#5ee6ff'; ctx.shadowBlur = k === sel ? 14 : 8; seg(s);
    });
    ctx.shadowBlur = 0;

    // çizilmekte olan çizgi
    if (drag && drag.mode === 'draw') {
      const s = drag.seg, L = segLen(s), ok = L >= P.MIN_STROKE && validSeg(s);
      ctx.strokeStyle = ok ? '#5ee6ff' : '#ff8fa3'; ctx.lineWidth = P.LINE_W; ctx.setLineDash(ok ? [] : [8, 6]); seg(s); ctx.setLineDash([]);
      ctx.fillStyle = '#5ee6ff'; ctx.beginPath(); ctx.arc(s[0][0], s[0][1], 5, 0, 7); ctx.fill();
      if (L > 10) label(`${angleOf(s)}°`, (s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2 - 18);
    }

    // seçili çizgi: döndürme çemberi + uç tutamakları
    if (sel >= 0 && state === 'edit') {
      const s = lines[sel], c = center(s), h = segLen(s) / 2;
      ctx.strokeStyle = 'rgba(184,244,255,.18)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.arc(c[0], c[1], h, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#b8f4ff'; ctx.beginPath(); ctx.arc(c[0], c[1], 3, 0, 7); ctx.fill();
      for (const q of s) {
        ctx.fillStyle = '#0e1120'; ctx.strokeStyle = '#b8f4ff'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(q[0], q[1], 9, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b8f4ff'; ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, 7); ctx.fill();
      }
      if (drag && drag.mode === 'rot') label(`${angleOf(s)}°`, c[0], c[1] - 20);
    }

    // yol önizlemesi (yalnızca düzenleme sırasında)
    if (state === 'edit') {
      computePreview();
      const N = prevDots.length, cut = prevEnd ? 0 : Math.min(8, N); // kesilen yol sonda solar
      for (let i = 0; i < N; i++) {
        const fade = i >= N - cut ? (N - i) / (cut + 1) : 1;
        ctx.fillStyle = `rgba(232,235,247,${0.55 * fade})`;
        ctx.beginPath(); ctx.arc(prevDots[i][0], prevDots[i][1], 2.2, 0, 7); ctx.fill();
      }
      const e = prevDots[N - 1];
      if (e && prevEnd === 'hazard') {
        ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(e[0] - 6, e[1] - 6); ctx.lineTo(e[0] + 6, e[1] + 6); ctx.moveTo(e[0] + 6, e[1] - 6); ctx.lineTo(e[0] - 6, e[1] + 6); ctx.stroke();
      }
    }

    // top
    const bx = sim ? sim.x : level.ball[0], by = sim ? sim.y : level.ball[1];
    for (let i = 0; i < trail.length; i++) {
      const a = i / trail.length;
      ctx.fillStyle = `rgba(232,235,247,${a * 0.25})`;
      ctx.beginPath(); ctx.arc(trail[i][0], trail[i][1], P.R * (0.4 + a * 0.6), 0, 7); ctx.fill();
    }
    ctx.fillStyle = flash > 0 ? `rgb(255,${Math.round(235 - flash * 160)},${Math.round(247 - flash * 140)})` : '#f4f6ff';
    ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(bx, by, P.R, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }

  // Test kancası (başsız tarayıcı testi için)
  window.Game = {
    load, drop, setLines: l => { lines = l.map(s => s.map(p => [...p])); sel = -1; updateUI(); },
    get lines() { return lines; }, get sel() { return sel; },
    get preview() { return { dots: prevDots.length, end: prevEnd, last: prevDots[prevDots.length - 1] }; },
    get state() { return state; }, get level() { return level; },
  };

  showMenu();
  requestAnimationFrame(frame);
})();
