// Carom — chapter temaları (oyun alanı). Menü ve çubuklar her chapter'da aynı (style.css, Soft Pastel).
// Her tema = palet + arka plan çizicisi. Engel/hedef/top çizimi ortak "chunky" stilde, paletle renklenir.
// Yeni chapter teması: THEMES'e bir girdi ekle, levels.js CHAPTERS'ta adını ver.
(function (root) {
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const THEMES = {
    // Chapter 1 — Sunny Skies: şeftaliden leylağa gökyüzü, bulutlar
    pastel: {
      sky: ['#ffe3d3', '#e6dcff'],
      shadow: 'rgba(61,53,87,.14)',
      wall: '#ffffff', wallEdge: '#d9cdea',
      hazard: '#ff5d73', hazardGlow: 0,
      zoneFill: 'rgba(139,111,214,.08)', zoneStripe: 'rgba(139,111,214,.16)',
      goalFill: '#ffffff', goalRing: '#ffb627', goalGlow: 0,
      line: '#2ec4b6', lineSel: '#20a396', lineGlow: 0, lineBad: '#ff8fa3',
      dot: 'rgba(139,111,214,.6)', handle: '#ffffff', handleEdge: '#2ec4b6', ring: 'rgba(46,196,182,.35)',
      ghost: 'rgba(232,97,58,.5)', label: 'rgba(61,53,87,.88)', labelText: '#ffffff', trail: 'rgba(255,138,91,', x: '#ff5d73',
      bg(c, W, H) {
        const r = rng(11);
        c.fillStyle = 'rgba(255,255,255,.55)';
        for (const [x, y, s] of [[40, 430, 1], [270, 580, 1.3], [300, 130, .8], [120, 250, .6]]) {
          c.beginPath(); c.arc(x, y, 22 * s, 0, 7); c.arc(x + 26 * s, y - 8 * s, 28 * s, 0, 7); c.arc(x + 54 * s, y, 20 * s, 0, 7); c.fill();
        }
        c.fillStyle = 'rgba(255,255,255,.35)';
        for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(r() * W, r() * H, 1.5 + r() * 2, 0, 7); c.fill(); }
      },
    },
    // Chapter 2 — Starlit Night: mor gece, yıldızlar, ay, tepe siluetleri
    night: {
      sky: ['#2b2457', '#141a3c'],
      shadow: 'rgba(0,0,0,.32)',
      wall: '#c6bcf3', wallEdge: '#8b7fd0',
      hazard: '#ff6b81', hazardGlow: 14,
      zoneFill: 'rgba(255,255,255,.05)', zoneStripe: 'rgba(255,255,255,.09)',
      goalFill: '#3a3170', goalRing: '#ffd166', goalGlow: 18,
      line: '#5ef0d8', lineSel: '#b5fff1', lineGlow: 12, lineBad: '#ff8fa3',
      dot: 'rgba(255,255,255,.62)', handle: '#2b2457', handleEdge: '#5ef0d8', ring: 'rgba(94,240,216,.3)',
      ghost: 'rgba(255,170,120,.6)', label: 'rgba(255,255,255,.92)', labelText: '#2b2457', trail: 'rgba(255,170,120,', x: '#ff6b81',
      bg(c, W, H) {
        const r = rng(5);
        for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.25 + r() * .5})`; c.beginPath(); c.arc(r() * W, r() * H * .8, .6 + r() * 1.3, 0, 7); c.fill(); }
        // ay
        const mx = 320, my = 95;
        const mg = c.createRadialGradient(mx, my, 10, mx, my, 90); mg.addColorStop(0, 'rgba(255,240,200,.25)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
        c.fillStyle = mg; c.beginPath(); c.arc(mx, my, 90, 0, 7); c.fill();
        const m = document.createElement('canvas'); m.width = m.height = 64; const mc = m.getContext('2d');   // hilal: daireden daire kes
        mc.fillStyle = '#fff1cc'; mc.beginPath(); mc.arc(32, 32, 28, 0, 7); mc.fill();
        mc.globalCompositeOperation = 'destination-out'; mc.beginPath(); mc.arc(45, 24, 24, 0, 7); mc.fill();
        c.drawImage(m, mx - 32, my - 32);
        // tepeler
        c.fillStyle = 'rgba(80,66,150,.35)';
        c.beginPath(); c.moveTo(0, H); c.quadraticCurveTo(90, 560, 210, 640); c.quadraticCurveTo(310, 580, W, 610); c.lineTo(W, H); c.fill();
        c.fillStyle = 'rgba(40,32,90,.55)';
        c.beginPath(); c.moveTo(0, 650); c.quadraticCurveTo(150, 600, 260, 670); c.quadraticCurveTo(340, 640, W, 660); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      },
      // her karede: birkaç parlayan yıldız
      fx(c, t) {
        const r = rng(9);
        for (let i = 0; i < 14; i++) {
          const x = r() * 400, y = r() * 500, ph = r() * 6, a = .5 + .5 * Math.sin(t * 2 + ph);
          c.fillStyle = `rgba(255,255,240,${a * .9})`;
          c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 1, y - 1); c.lineTo(x + 4, y); c.lineTo(x + 1, y + 1); c.lineTo(x, y + 4);
          c.lineTo(x - 1, y + 1); c.lineTo(x - 4, y); c.lineTo(x - 1, y - 1); c.fill();
        }
      },
    },
  };

  // ---- Ortak çizim (chunky stil) ----
  const seg = (c, a, b) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  const Draw = {
    field(c, T, W, H) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      T.bg(c, W, H);
    },
    zone(c, T, z) {
      c.save();
      c.fillStyle = T.zoneFill; c.beginPath(); c.roundRect(z[0], z[1], z[2], z[3], 12); c.fill(); c.clip();
      c.strokeStyle = T.zoneStripe; c.lineWidth = 7;
      for (let d = -z[3]; d < z[2]; d += 22) seg(c, [z[0] + d, z[1] + z[3]], [z[0] + d + z[3], z[1]]);
      c.restore();
    },
    goal(c, T, g, t) {
      const pulse = 1 + Math.sin(t * 3) * 0.04;
      c.fillStyle = T.shadow; c.beginPath(); c.ellipse(g.x, g.y + g.r + 4, g.r * .9, 5, 0, 0, 7); c.fill();
      if (T.goalGlow) { c.shadowColor = T.goalRing; c.shadowBlur = T.goalGlow; }
      c.fillStyle = T.goalFill; c.beginPath(); c.arc(g.x, g.y, g.r * pulse, 0, 7); c.fill();
      c.strokeStyle = T.goalRing; c.lineWidth = 6; c.stroke(); c.shadowBlur = 0;
      const s = Math.min(14, g.r * .45);
      c.save(); c.translate(g.x, g.y); c.rotate(Math.sin(t * 1.5) * .15);
      c.fillStyle = T.goalRing; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * .43 : s; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.fill(); c.restore();
    },
    wall(c, T, o) {
      const w = o.w || 12;
      c.lineCap = 'round';
      c.strokeStyle = T.shadow; c.lineWidth = w; seg(c, [o.a[0], o.a[1] + 5], [o.b[0], o.b[1] + 5]);
      c.strokeStyle = T.wallEdge; c.lineWidth = w; seg(c, o.a, o.b);
      c.strokeStyle = T.wall; c.lineWidth = Math.max(2, w - 4); seg(c, o.a, o.b);
    },
    hazard(c, T, o, t) {
      const dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, px = -uy, py = ux;
      const w = o.w || 12, sp = w / 2 + 4, n = Math.max(1, Math.round(l / 14));
      c.lineCap = 'round';
      c.strokeStyle = T.shadow; c.lineWidth = w; seg(c, [o.a[0], o.a[1] + 5], [o.b[0], o.b[1] + 5]);
      if (T.hazardGlow) { c.shadowColor = T.hazard; c.shadowBlur = T.hazardGlow + Math.sin(t * 5) * 4; }
      c.strokeStyle = T.hazard; c.lineWidth = w; seg(c, o.a, o.b);
      c.fillStyle = T.hazard; c.beginPath();
      for (let i = 0; i <= n; i++) {
        const cx = o.a[0] + dx * i / n, cy = o.a[1] + dy * i / n;
        for (const s of [1, -1]) { c.moveTo(cx + ux * 5, cy + uy * 5); c.lineTo(cx + px * sp * s, cy + py * sp * s); c.lineTo(cx - ux * 5, cy - uy * 5); }
      }
      c.fill(); c.shadowBlur = 0;
      if (w <= 20) c.strokeStyle = 'rgba(255,255,255,.4)', c.lineWidth = 2, seg(c, [o.a[0] + px * -2, o.a[1] + py * -2], [o.b[0] + px * -2, o.b[1] + py * -2]);
    },
    line(c, T, s, selected, width) {
      c.lineCap = 'round';
      c.strokeStyle = T.shadow; c.lineWidth = width; seg(c, [s[0][0], s[0][1] + 4], [s[1][0], s[1][1] + 4]);
      if (T.lineGlow) { c.shadowColor = T.line; c.shadowBlur = selected ? T.lineGlow + 6 : T.lineGlow; }
      c.strokeStyle = selected ? T.lineSel : T.line; c.lineWidth = width; seg(c, s[0], s[1]); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; seg(c, [s[0][0], s[0][1] - 1.5], [s[1][0], s[1][1] - 1.5]);
    },
    ball(c, T, x, y, R, flash) {
      c.fillStyle = T.shadow; c.beginPath(); c.arc(x, y + 5, R, 0, 7); c.fill();
      const g = c.createRadialGradient(x - 4, y - 4, 1, x, y, R + 1);
      if (flash > 0) { g.addColorStop(0, '#ffd6dc'); g.addColorStop(1, '#ff4d6d'); }
      else { g.addColorStop(0, '#ffd2b0'); g.addColorStop(.5, '#ff8a5b'); g.addColorStop(1, '#e8613a'); }
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x - 3.5, y - 4.5, 3.2, 2, -.6, 0, 7); c.fill();
    },
  };

  const themeOf = id => {
    const ch = [...(root.CHAPTERS || [])].reverse().find(c => id >= c.from);
    return THEMES[(ch && ch.theme) || 'pastel'] || THEMES.pastel;
  };
  root.Themes = { THEMES, Draw, themeOf };
})(typeof window !== 'undefined' ? window : globalThis);
