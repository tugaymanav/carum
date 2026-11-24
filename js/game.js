// Inkfall — oyun döngüsü, çizim, arayüz.
(function () {
  const Ph = window.Physics, P = Ph.P, LEVELS = window.LEVELS;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');

  // ---- Kayıt ----
  const SAVE_KEY = 'inkfall.v1';
  let save = {};
  try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  const starsOf = id => (save[id] || 0);
  const unlocked = id => id === 1 || starsOf(id - 1) > 0;

  // ---- Durum ----
  let level = null, lines = [], stroke = null, sim = null, state = 'edit', trail = [], acc = 0, last = 0, flash = 0;
  let scale = 1, ox = 0, oy = 0, dpr = 1;

  const inkUsed = () => Ph.inkOf(lines) + (stroke ? Ph.inkOf([stroke]) : 0);
  const inkLeft = () => Math.max(0, level.ink - inkUsed());
  const starsFor = used => used <= level.ink * 0.35 ? 3 : used <= level.ink * 0.65 ? 2 : 1;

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
      const b = document.createElement('button'), s = starsOf(lv.id), open = unlocked(lv.id);
      b.className = 'lv' + (open ? '' : ' locked') + (s ? ' done' : '');
      b.innerHTML = `<b>${lv.id}</b><small>${open ? '★'.repeat(s) + '<span style="opacity:.25">' + '★'.repeat(3 - s) + '</span>' : '🔒'}</small>`;
      if (open) b.onclick = () => load(lv.id);
      g.appendChild(b);
    }
  }

  // ---- Seviye ----
  function load(id) {
    level = LEVELS.find(l => l.id === id); lines = []; stroke = null; toEdit();
    $('menu').classList.add('hidden'); $('win').classList.add('hidden'); $('play').classList.remove('hidden');
    $('lvNum').textContent = level.id; $('lvName').textContent = level.name;
    $('hint').textContent = level.hint || '';
    resize(); updateInk();
  }
  function toEdit() {
    state = 'edit'; sim = null; trail = [];
    $('bGo').textContent = 'Drop'; $('bGo').classList.remove('reset');
  }
  function drop() {
    if (state !== 'edit' || !level) return;
    sim = Ph.create(level, lines); state = 'run'; trail = []; acc = 0;
    $('bGo').textContent = 'Reset'; $('bGo').classList.add('reset');
    $('hint').textContent = '';
  }
  function updateInk() { $('inkBar').style.width = (100 * inkLeft() / level.ink) + '%'; }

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

  // ---- Çizim ----
  const nearSpawn = (x, y) => Math.hypot(x - level.ball[0], y - level.ball[1]) < P.R + 8;
  const clampW = p => [Math.max(0, Math.min(P.W, p[0])), Math.max(0, Math.min(P.H, p[1]))];

  cv.addEventListener('pointerdown', e => {
    if (!level) return;
    if (state !== 'edit') { if (state === 'run') { toEdit(); } return; }
    if (inkLeft() < 1) { toast('Out of ink'); return; }
    const p = clampW(toWorld(e));
    if (nearSpawn(p[0], p[1])) return;
    cv.setPointerCapture(e.pointerId);
    stroke = [p]; $('hint').textContent = '';
  });
  cv.addEventListener('pointermove', e => {
    if (!stroke) return;
    let p = clampW(toWorld(e));
    const q = stroke[stroke.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < 5) return;
    if (nearSpawn(p[0], p[1])) { endStroke(); return; }
    const left = inkLeft();
    if (d > left) { // son parçayı kalan mürekkebe göre kırp
      const t = left / d; p = [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t];
      stroke.push(p); endStroke(); toast('Out of ink'); return;
    }
    stroke.push(p); updateInk();
  });
  const endStroke = () => {
    if (!stroke) return;
    const s = simplify(stroke, 1.5); stroke = null;
    if (s.length >= 2 && Ph.inkOf([s]) >= P.MIN_STROKE) lines.push(s);
    else toast('Too short — draw a longer line');
    updateInk();
  };
  cv.addEventListener('pointerup', endStroke);
  cv.addEventListener('pointercancel', endStroke);

  // Ramer–Douglas–Peucker
  function simplify(pts, eps) {
    if (pts.length < 3) return pts;
    let idx = 0, md = 0;
    const a = pts[0], b = pts[pts.length - 1];
    for (let i = 1; i < pts.length - 1; i++) {
      const c = Ph.closest(pts[i][0], pts[i][1], { ax: a[0], ay: a[1], bx: b[0], by: b[1] });
      const d = Math.hypot(pts[i][0] - c[0], pts[i][1] - c[1]);
      if (d > md) { md = d; idx = i; }
    }
    if (md <= eps) return [a, b];
    return simplify(pts.slice(0, idx + 1), eps).slice(0, -1).concat(simplify(pts.slice(idx), eps));
  }

  // ---- Düğmeler ----
  $('bGo').onclick = () => state === 'edit' ? drop() : toEdit();
  $('bUndo').onclick = () => { if (state !== 'run') { toEdit(); lines.pop(); updateInk(); } };
  $('bClear').onclick = () => { if (state !== 'run') { toEdit(); lines = []; updateInk(); } };
  $('bBack').onclick = showMenu;
  $('bRetry').onclick = () => { $('win').classList.add('hidden'); toEdit(); };
  $('bNext').onclick = () => load(level.id + 1);
  window.addEventListener('keydown', e => {
    if ($('play').classList.contains('hidden')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('bGo').onclick(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') $('bUndo').onclick();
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

  // ---- Çizim (render) ----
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

    // engeller
    ctx.lineCap = 'round';
    for (const o of level.obstacles) {
      const w = o.w || 12;
      if (o.type === 'hazard') {
        ctx.strokeStyle = '#ff4d6d'; ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 10 + Math.sin(t * 5) * 4;
      } else { ctx.strokeStyle = '#59618a'; ctx.shadowBlur = 0; }
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(o.a[0], o.a[1]); ctx.lineTo(o.b[0], o.b[1]); ctx.stroke();
      ctx.shadowBlur = 0;
      if (o.type === 'wall') { ctx.strokeStyle = '#7d86b3'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(o.a[0], o.a[1]); ctx.lineTo(o.b[0], o.b[1]); ctx.stroke(); }
    }

    // oyuncu çizgileri
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#5ee6ff'; ctx.shadowColor = '#5ee6ff'; ctx.shadowBlur = 8; ctx.lineWidth = P.LINE_W;
    for (const pts of stroke ? lines.concat([stroke]) : lines) {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // top
    const bx = sim ? sim.x : level.ball[0], by = sim ? sim.y : level.ball[1];
    for (let i = 0; i < trail.length; i++) {
      const a = i / trail.length;
      ctx.fillStyle = `rgba(232,235,247,${a * 0.25})`;
      ctx.beginPath(); ctx.arc(trail[i][0], trail[i][1], P.R * (0.4 + a * 0.6), 0, 7); ctx.fill();
    }
    if (state === 'edit') { // başlangıç işareti
      ctx.strokeStyle = 'rgba(232,235,247,.25)'; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(bx, by + P.R + 4); ctx.lineTo(bx, by + 60); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = flash > 0 ? `rgb(255,${Math.round(235 - flash * 160)},${Math.round(247 - flash * 140)})` : '#f4f6ff';
    ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(bx, by, P.R, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }

  // Test kancası (başsız tarayıcı testi için)
  window.Game = {
    load, drop, setLines: l => { lines = l.map(s => s.map(p => [...p])); updateInk(); },
    get state() { return state; }, get level() { return level; },
  };

  showMenu();
  requestAnimationFrame(frame);
})();
