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
      ghost: 'rgba(255,170,120,.6)', history: ['#ffa36c', '#ff7eb6', '#b69cff', '#ffd166', '#e0b48a'], label: 'rgba(255,255,255,.92)', labelText: '#2b2457', trail: 'rgba(255,170,120,', x: '#ff6b81',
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
    // Chapter 3 — Clockwork Garden: nane yeşilinden kayısıya gökyüzü, tepeler, çiçekler, soluk dişli silüetleri (hareketli parçalar)
    garden: {
      sky: ['#d9f4e4', '#fde6c8'],
      shadow: 'rgba(40,70,60,.15)',
      wall: '#ffffff', wallEdge: '#bfd8c8',
      hazard: '#ff5d73', hazardGlow: 0,
      zoneFill: 'rgba(60,120,100,.07)', zoneStripe: 'rgba(60,120,100,.15)',
      goalFill: '#ffffff', goalRing: '#ff9f1c', goalGlow: 0,
      line: '#4361ee', lineSel: '#2f4bd1', lineGlow: 0, lineBad: '#ff8fa3',
      dot: 'rgba(67,97,238,.55)', handle: '#ffffff', handleEdge: '#4361ee', ring: 'rgba(67,97,238,.3)',
      ghost: 'rgba(232,97,58,.5)', label: 'rgba(40,60,55,.88)', labelText: '#ffffff', trail: 'rgba(255,138,91,', x: '#ff5d73',
      spring: '#2bb673', springDark: '#1d8a56', portal: ['#9b5de5', '#00a6fb'],
      bg(c, W, H) {
        const r = rng(21);
        // dişliler (soluk)
        const gear = (x, y, R, n) => {
          c.beginPath();
          for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? R : R * 0.8; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
          c.closePath(); c.moveTo(x + R * .35, y); c.arc(x, y, R * .35, 0, 7, true); c.fill('evenodd');
        };
        c.fillStyle = 'rgba(60,120,100,.07)';
        gear(330, 120, 60, 10); gear(250, 70, 34, 8); gear(60, 300, 44, 9);
        // tepeler
        c.fillStyle = 'rgba(120,190,140,.35)';
        c.beginPath(); c.moveTo(0, H); c.quadraticCurveTo(110, 570, 230, 640); c.quadraticCurveTo(320, 600, W, 620); c.lineTo(W, H); c.fill();
        c.fillStyle = 'rgba(90,165,115,.4)';
        c.beginPath(); c.moveTo(0, 660); c.quadraticCurveTo(140, 615, 250, 672); c.quadraticCurveTo(340, 650, W, 668); c.lineTo(W, H); c.lineTo(0, H); c.fill();
        // çiçekler
        for (let i = 0; i < 14; i++) {
          const x = r() * W, y = 650 + r() * 40, col = ['#ffb4c6', '#fff1a8', '#ffffff'][i % 3];
          c.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * 1.2566; c.beginPath(); c.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.4, 0, 7); c.fill(); }
          c.fillStyle = '#ffb627'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill();
        }
      },
    },
    // Chapter 4 — Sunset Canyon: şeftaliden leylağa gün batımı, alçalan güneş, katmanlı kanyon kayaları (mesa), uzak kuşlar
    canyon: {
      sky: ['#ffd8b0', '#d7c4f2'],
      shadow: 'rgba(90,50,60,.16)',
      wall: '#fffaf3', wallEdge: '#e0bfa6',
      hazard: '#ff4d6d', hazardGlow: 0,
      zoneFill: 'rgba(120,60,70,.06)', zoneStripe: 'rgba(120,60,70,.13)',
      goalFill: '#ffffff', goalRing: '#ff9f1c', goalGlow: 0,
      line: '#118ab2', lineSel: '#0b6d8e', lineGlow: 0, lineBad: '#ff8fa3',
      dot: 'rgba(17,138,178,.55)', handle: '#ffffff', handleEdge: '#118ab2', ring: 'rgba(17,138,178,.3)',
      ghost: 'rgba(232,97,58,.5)', label: 'rgba(70,40,60,.88)', labelText: '#ffffff', trail: 'rgba(255,138,91,', x: '#ff4d6d',
      spring: '#2bb673', springDark: '#1d8a56', portal: ['#9b5de5', '#ff5fa2'],
      history: ['#e85d04', '#d00070', '#5a189a', '#2b9348', '#6c4f3d'],
      bg(c, W, H) {
        // güneş
        const sun = c.createRadialGradient(290, 250, 10, 290, 250, 120);
        sun.addColorStop(0, 'rgba(255,240,200,.95)'); sun.addColorStop(.35, 'rgba(255,200,140,.55)'); sun.addColorStop(1, 'rgba(255,200,140,0)');
        c.fillStyle = sun; c.fillRect(150, 110, 280, 280);
        c.fillStyle = 'rgba(255,236,190,.9)'; c.beginPath(); c.arc(290, 250, 34, 0, 7); c.fill();
        // uzak kuşlar
        c.strokeStyle = 'rgba(90,50,70,.25)'; c.lineWidth = 2; c.lineCap = 'round';
        for (const [x, y, k] of [[80, 120, 1], [104, 108, .8], [150, 160, .7]]) {
          c.beginPath(); c.moveTo(x - 7 * k, y); c.quadraticCurveTo(x - 3 * k, y - 5 * k, x, y); c.quadraticCurveTo(x + 3 * k, y - 5 * k, x + 7 * k, y); c.stroke();
        }
        // mesa katmanları (uzaktan yakına koyulaşır)
        const mesa = (col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(W, H); c.fill(); };
        mesa('rgba(200,120,140,.22)', [[0, 470], [60, 470], [75, 440], [150, 440], [165, 480], [250, 480], [262, 430], [330, 430], [345, 470], [400, 470]]);
        mesa('rgba(190,100,90,.28)', [[0, 560], [40, 560], [55, 530], [120, 530], [135, 575], [230, 575], [245, 545], [300, 545], [318, 580], [400, 580]]);
        mesa('rgba(170,85,70,.34)', [[0, 640], [90, 640], [104, 615], [190, 615], [205, 650], [310, 650], [322, 628], [400, 628]]);
        // kum zemin
        c.fillStyle = 'rgba(240,190,140,.45)'; c.beginPath(); c.moveTo(0, 675); c.quadraticCurveTo(200, 662, W, 676); c.lineTo(W, H); c.lineTo(0, H); c.fill();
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
    // Yay: kalın yeşil ped + altında zikzak yay
    spring(c, T, o) {
      const dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, px = -uy, py = ux;
      const w = o.w || 12, col = T.spring || '#2bb673', dark = T.springDark || '#1d8a56', n = Math.max(3, Math.round(l / 16));
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = dark; c.lineWidth = 2.5; c.beginPath();      // zikzak (pedin altında, dünya aşağısı yönünde)
      const side = py >= 0 ? 1 : -1;
      for (let i = 0; i <= n; i++) {
        const k = i / n, d = (w / 2 + 3 + (i % 2 ? 7 : 0)) * side;
        c.lineTo(o.a[0] + dx * k + px * d, o.a[1] + dy * k + py * d);
      }
      c.stroke();
      c.strokeStyle = T.shadow; c.lineWidth = w; seg(c, [o.a[0], o.a[1] + 5], [o.b[0], o.b[1] + 5]);
      c.strokeStyle = dark; c.lineWidth = w; seg(c, o.a, o.b);
      c.strokeStyle = col; c.lineWidth = Math.max(2, w - 4); seg(c, o.a, o.b);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; seg(c, [o.a[0] - px * 2, o.a[1] - py * 2], [o.b[0] - px * 2, o.b[1] - py * 2]);
      // ok uçları (fırlatır)
      c.fillStyle = 'rgba(255,255,255,.9)';
      for (const k of [.3, .7]) {
        const x = o.a[0] + dx * k, y = o.a[1] + dy * k;
        c.beginPath(); c.moveTo(x - px * 3 * side - ux * 4, y - py * 3 * side - uy * 4); c.lineTo(x - px * 3 * side + ux * 4, y - py * 3 * side + uy * 4); c.lineTo(x - px * 9 * side, y - py * 9 * side); c.fill();
      }
    },
    bumper(c, T, o, t) {
      const col = T.bumper || '#ff9f1c';
      c.fillStyle = T.shadow; c.beginPath(); c.arc(o.c[0], o.c[1] + 5, o.r, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(o.c[0], o.c[1], o.r, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(o.c[0], o.c[1], o.r * .55, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(o.c[0], o.c[1], o.r * .3, 0, 7); c.fill();
    },
    // Portal: iki dönen halka, aynı renk çifti; ağızlar arası soluk kesikli bağ
    portal(c, T, o, t, idx) {
      const P2 = T.portal || ['#9b5de5', '#00a6fb'], r = o.r || 20;
      c.save(); c.globalAlpha = .25; c.strokeStyle = P2[0]; c.lineWidth = 2; c.setLineDash([3, 9]);
      c.beginPath(); c.moveTo(o.a[0], o.a[1]); c.lineTo(o.b[0], o.b[1]); c.stroke(); c.restore();
      [[o.a, P2[0], 1], [o.b, P2[1], -1]].forEach(([m, col, dir]) => {
        const g = c.createRadialGradient(m[0], m[1], 2, m[0], m[1], r);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.6, col + '55'); g.addColorStop(1, col + '22');
        c.fillStyle = g; c.beginPath(); c.arc(m[0], m[1], r, 0, 7); c.fill();
        c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round';
        for (let k = 0; k < 3; k++) { const a0 = t * 2.4 * dir + k * 2.094; c.beginPath(); c.arc(m[0], m[1], r - 2, a0, a0 + 1.3); c.stroke(); }
      });
      if (idx > 0) { c.fillStyle = '#fff'; c.font = '700 11px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const m of [o.a, o.b]) c.fillText(String(idx + 1), m[0], m[1] + .5); }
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
