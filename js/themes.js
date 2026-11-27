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

    // ---- Chapter 5–10 temaları (27 Kas) ----
    // Chapter 5 — Frozen Peaks: buz mavisi gökyüzü, karlı dağlar, yağan kar (fx)
    frost: {"shadow":"rgba(60,50,90,.15)","wall":"#ffffff","wallEdge":"#b9cde0","hazard":"#ff4d6d","hazardGlow":0,"zoneFill":"rgba(80,70,120,.06)","zoneStripe":"rgba(80,70,120,.13)","goalFill":"#ffffff","goalRing":"#ff9f1c","goalGlow":0,"lineGlow":0,"lineBad":"#ff8fa3","handle":"#ffffff","ghost":"rgba(232,97,58,.5)","label":"rgba(50,40,70,.88)","labelText":"#ffffff","trail":"rgba(255,138,91,","x":"#ff4d6d","spring":"#2bb673","springDark":"#1d8a56","portal":["#9b5de5","#ff5fa2"],"sky":["#dff3ff","#efe7ff"],"line":"#6a4c93","lineSel":"#523a75","dot":"rgba(106,76,147,.55)","handleEdge":"#6a4c93","ring":"rgba(106,76,147,.3)","history":["#e85d04","#d00070","#2b9348","#c08a00","#3a86ff"],
      bg(c, W, H) {
        const mt = (col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(W, H); c.fill(); };
        mt('rgba(150,170,210,.35)', [[0, 430], [70, 330], [130, 400], [210, 290], [290, 390], [350, 320], [400, 380]]);
        c.fillStyle = 'rgba(255,255,255,.8)';   // zirve karları
        for (const [x, y] of [[70, 330], [210, 290], [350, 320]]) { c.beginPath(); c.moveTo(x - 22, y + 30); c.lineTo(x, y); c.lineTo(x + 22, y + 30); c.lineTo(x + 8, y + 24); c.lineTo(x, y + 32); c.lineTo(x - 9, y + 24); c.fill(); }
        mt('rgba(170,195,230,.45)', [[0, 560], [90, 480], [170, 545], [260, 470], [340, 540], [400, 500]]);
        mt('rgba(255,255,255,.75)', [[0, 650], [120, 625], [250, 655], [400, 630]]);
      },
      fx(c, t) {
        c.fillStyle = 'rgba(255,255,255,.85)';
        for (let i = 0; i < 26; i++) { const x = (i * 97 + Math.sin(t * .7 + i) * 18 + 400) % 400, y = (i * 61 + t * (18 + i % 5 * 6)) % 700; c.beginPath(); c.arc(x, y, 1.4 + (i % 3) * .7, 0, 7); c.fill(); }
      },
    },
    // Chapter 6 — Windy Cliffs: deniz kenarı uçurumları, süzülen bulutlar (fx)
    cliffs: {"shadow":"rgba(60,50,90,.15)","wall":"#ffffff","wallEdge":"#c7b9a0","hazard":"#ff4d6d","hazardGlow":0,"zoneFill":"rgba(80,70,120,.06)","zoneStripe":"rgba(80,70,120,.13)","goalFill":"#ffffff","goalRing":"#ff9f1c","goalGlow":0,"lineGlow":0,"lineBad":"#ff8fa3","handle":"#ffffff","ghost":"rgba(232,97,58,.5)","label":"rgba(50,40,70,.88)","labelText":"#ffffff","trail":"rgba(255,138,91,","x":"#ff4d6d","spring":"#2bb673","springDark":"#1d8a56","portal":["#9b5de5","#ff5fa2"],"sky":["#c9f0ee","#fff1d6"],"line":"#2a6f97","lineSel":"#1d5677","dot":"rgba(42,111,151,.55)","handleEdge":"#2a6f97","ring":"rgba(42,111,151,.3)","history":["#e85d04","#d00070","#7b2cbf","#2b9348","#9c6644"],
      bg(c, W, H) {
        c.fillStyle = 'rgba(80,170,190,.35)'; c.fillRect(0, 600, W, 100);   // deniz
        c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(40 + i * 64, 625 + (i % 2) * 18); c.quadraticCurveTo(52 + i * 64, 620 + (i % 2) * 18, 64 + i * 64, 625 + (i % 2) * 18); c.stroke(); }
        c.fillStyle = 'rgba(190,150,110,.45)'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 380); c.lineTo(60, 375); c.lineTo(85, 430); c.lineTo(95, 520); c.lineTo(80, 610); c.lineTo(100, H); c.fill();
        c.beginPath(); c.moveTo(W, H); c.lineTo(W, 450); c.lineTo(350, 455); c.lineTo(330, 520); c.lineTo(338, 610); c.lineTo(315, H); c.fill();
        c.fillStyle = 'rgba(120,170,90,.45)'; c.fillRect(0, 372, 62, 8); c.fillRect(348, 447, 52, 8);
      },
      fx(c, t) {
        c.fillStyle = 'rgba(255,255,255,.7)';
        for (let i = 0; i < 4; i++) { const x = ((t * (10 + i * 4) + i * 140) % 520) - 60, y = 90 + i * 80; c.beginPath(); c.ellipse(x, y, 34, 11, 0, 0, 7); c.ellipse(x + 20, y - 7, 20, 10, 0, 0, 7); c.fill(); }
      },
    },
    // Chapter 7 — Magnet Works: koyu lacivert çizim kâğıdı (blueprint), ızgara, devre çizgileri
    lab: {
      sky: ['#22305a', '#151d3b'], shadow: 'rgba(0,0,0,.3)', wall: '#c9d6ff', wallEdge: '#7f93d6', hazard: '#ff6b81', hazardGlow: 12,
      zoneFill: 'rgba(255,255,255,.05)', zoneStripe: 'rgba(255,255,255,.09)', goalFill: '#2c3b6e', goalRing: '#ffd166', goalGlow: 16,
      line: '#ffd166', lineSel: '#fff0b8', lineGlow: 10, lineBad: '#ff8fa3', dot: 'rgba(255,255,255,.6)', handle: '#22305a', handleEdge: '#ffd166', ring: 'rgba(255,209,102,.3)',
      ghost: 'rgba(255,170,120,.6)', history: ['#ffa36c', '#ff7eb6', '#b69cff', '#7ee8a6', '#8fd3ff'], label: 'rgba(255,255,255,.92)', labelText: '#22305a', trail: 'rgba(255,170,120,', x: '#ff6b81',
      spring: '#4ade80', springDark: '#22a35a', portal: ['#c084fc', '#ff7eb6'],
      bg(c, W, H) {
        c.strokeStyle = 'rgba(160,190,255,.08)'; c.lineWidth = 1; for (let x = 0; x <= W; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y <= H; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        c.strokeStyle = 'rgba(160,190,255,.16)'; c.lineWidth = 1; for (let x = 0; x <= W; x += 100) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y <= H; y += 100) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        c.strokeStyle = 'rgba(255,209,102,.12)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 600); c.lineTo(120, 600); c.lineTo(160, 560); c.lineTo(300, 560); c.lineTo(340, 620); c.lineTo(W, 620); c.stroke();
        c.fillStyle = 'rgba(255,209,102,.18)'; for (const [x, y] of [[120, 600], [160, 560], [300, 560], [340, 620]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
      },
    },
    // Chapter 8 — Sunken Reef: su altı, ışık huzmeleri, yosun, kabarcıklar (fx)
    reef: {"shadow":"rgba(20,60,80,.18)","wall":"#ffffff","wallEdge":"#a7d0cf","hazard":"#ff4d6d","hazardGlow":0,"zoneFill":"rgba(80,70,120,.06)","zoneStripe":"rgba(80,70,120,.13)","goalFill":"#ffffff","goalRing":"#ff9f1c","goalGlow":0,"lineGlow":0,"lineBad":"#ff8fa3","handle":"#ffffff","ghost":"rgba(232,97,58,.5)","label":"rgba(20,60,80,.88)","labelText":"#ffffff","trail":"rgba(255,138,91,","x":"#ff4d6d","spring":"#2bb673","springDark":"#1d8a56","portal":["#9b5de5","#ff5fa2"],"sky":["#bff0ea","#4fb3bf"],"line":"#ff7b00","lineSel":"#d96500","dot":"rgba(255,123,0,.6)","handleEdge":"#ff7b00","ring":"rgba(255,123,0,.3)","history":["#d00070","#7b2cbf","#ffd60a","#ffffff","#8b4513"],
      bg(c, W, H) {
        c.fillStyle = 'rgba(255,255,255,.12)';
        for (const x of [60, 170, 290]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 50, 0); c.lineTo(x + 140, H * .8); c.lineTo(x + 40, H * .8); c.fill(); }
        c.fillStyle = 'rgba(230,200,140,.55)'; c.beginPath(); c.moveTo(0, 660); c.quadraticCurveTo(200, 640, W, 665); c.lineTo(W, H); c.lineTo(0, H); c.fill();
        c.strokeStyle = 'rgba(40,140,90,.5)'; c.lineWidth = 5; c.lineCap = 'round';
        for (const [x, h] of [[30, 90], [48, 60], [330, 110], [352, 70], [200, 50]]) { c.beginPath(); c.moveTo(x, 670); c.quadraticCurveTo(x - 14, 670 - h / 2, x + 4, 670 - h); c.stroke(); }
        c.fillStyle = 'rgba(255,120,120,.5)'; for (const [x, y] of [[120, 655], [270, 652]]) { c.beginPath(); c.arc(x, y, 9, Math.PI, 0); c.fill(); }
      },
      fx(c, t) {
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5;
        for (let i = 0; i < 12; i++) { const x = (i * 71) % 400 + Math.sin(t * 1.3 + i) * 5, y = 700 - ((t * (20 + i % 4 * 8) + i * 90) % 700); c.beginPath(); c.arc(x, y, 2 + i % 3, 0, 7); c.stroke(); }
      },
    },
    // Chapter 9 — Switch Factory: sıcak gri fabrika, dişliler, borular, uyarı şeridi
    factory: {"shadow":"rgba(60,50,60,.17)","wall":"#ffffff","wallEdge":"#bdb3c2","hazard":"#ff4d6d","hazardGlow":0,"zoneFill":"rgba(80,70,120,.06)","zoneStripe":"rgba(80,70,120,.13)","goalFill":"#ffffff","goalRing":"#ff9f1c","goalGlow":0,"lineGlow":0,"lineBad":"#ff8fa3","handle":"#ffffff","ghost":"rgba(232,97,58,.5)","label":"rgba(50,40,70,.88)","labelText":"#ffffff","trail":"rgba(255,138,91,","x":"#ff4d6d","spring":"#2bb673","springDark":"#1d8a56","portal":["#9b5de5","#ff5fa2"],"sky":["#f3e9df","#d9d4e6"],"line":"#3a86ff","lineSel":"#2667cc","dot":"rgba(58,134,255,.55)","handleEdge":"#3a86ff","ring":"rgba(58,134,255,.3)","history":["#e85d04","#d00070","#7b2cbf","#2b9348","#9c6644"],
      bg(c, W, H) {
        const gear = (x, y, R, n) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? R : R * .8; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.moveTo(x + R * .3, y); c.arc(x, y, R * .3, 0, 7, true); c.fill('evenodd'); };
        c.fillStyle = 'rgba(90,80,110,.08)'; gear(340, 110, 56, 12); gear(60, 260, 40, 9); gear(300, 420, 30, 8);
        c.strokeStyle = 'rgba(90,80,110,.12)'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 520); c.lineTo(140, 520); c.lineTo(140, 600); c.lineTo(W, 600); c.stroke();
        c.save(); c.beginPath(); c.rect(0, 676, W, 24); c.clip(); c.fillStyle = 'rgba(255,190,40,.35)'; c.fillRect(0, 676, W, 24);
        c.fillStyle = 'rgba(60,50,60,.25)'; for (let x = -24; x < W; x += 24) { c.beginPath(); c.moveTo(x, 700); c.lineTo(x + 12, 676); c.lineTo(x + 24, 676); c.lineTo(x + 12, 700); c.fill(); } c.restore();
      },
    },
    // Chapter 10 — Cosmic Drift: derin uzay, bulutsu, gezegen, parıldayan yıldızlar (fx)
    cosmos: {
      sky: ['#1b1036', '#0a0a1f'], shadow: 'rgba(0,0,0,.35)', wall: '#d6c8ff', wallEdge: '#9b87e6', hazard: '#ff6b81', hazardGlow: 14,
      zoneFill: 'rgba(255,255,255,.05)', zoneStripe: 'rgba(255,255,255,.09)', goalFill: '#2a1f55', goalRing: '#ffd166', goalGlow: 18,
      line: '#72efdd', lineSel: '#c4fff6', lineGlow: 12, lineBad: '#ff8fa3', dot: 'rgba(255,255,255,.62)', handle: '#1b1036', handleEdge: '#72efdd', ring: 'rgba(114,239,221,.3)',
      ghost: 'rgba(255,170,120,.6)', history: ['#ffa36c', '#ff7eb6', '#b69cff', '#ffd166', '#8fd3ff'], label: 'rgba(255,255,255,.92)', labelText: '#1b1036', trail: 'rgba(255,170,120,', x: '#ff6b81',
      spring: '#4ade80', springDark: '#22a35a', portal: ['#c084fc', '#ff7eb6'],
      bg(c, W, H) {
        const r = rng(77);
        const neb = (x, y, R, col) => { const g = c.createRadialGradient(x, y, 5, x, y, R); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); };
        neb(90, 200, 160, 'rgba(160,80,220,.28)'); neb(320, 470, 180, 'rgba(60,120,220,.22)');
        for (let i = 0; i < 110; i++) { c.fillStyle = 'rgba(255,255,255,' + (.2 + r() * .6) + ')'; c.beginPath(); c.arc(r() * W, r() * H, .5 + r() * 1.2, 0, 7); c.fill(); }
        c.fillStyle = '#e0a96d'; c.beginPath(); c.arc(330, 120, 30, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,220,170,.6)'; c.lineWidth = 3; c.beginPath(); c.ellipse(330, 120, 50, 12, -.35, 0, 7); c.stroke();
      },
      fx(c, t) {
        for (let i = 0; i < 12; i++) { const x = (i * 131) % 400, y = (i * 197) % 700, a = .5 + .5 * Math.sin(t * 2.2 + i); c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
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
    // ---- Chapter 5+ mekanikleri (27 Kas) ----
    peg(c, T, o) {
      c.fillStyle = T.shadow; c.beginPath(); c.arc(o.c[0], o.c[1] + 4, o.r, 0, 7); c.fill();
      c.fillStyle = T.wallEdge; c.beginPath(); c.arc(o.c[0], o.c[1], o.r, 0, 7); c.fill();
      c.fillStyle = T.wall; c.beginPath(); c.arc(o.c[0], o.c[1], Math.max(2, o.r - 3), 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(o.c[0] - o.r * .3, o.c[1] - o.r * .3, o.r * .25, 0, 7); c.fill();
    },
    glass(c, T, o) {   // yarı saydam, parlak; üstünde çatlak çizgileri (kırılacağını anlatır)
      const w = o.w || 12, dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1], l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(120,200,230,.35)'; c.lineWidth = w + 4; seg(c, o.a, o.b);
      c.strokeStyle = 'rgba(200,240,255,.85)'; c.lineWidth = w; seg(c, o.a, o.b);
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; seg(c, [o.a[0] + px * 2, o.a[1] + py * 2 - 1], [o.b[0] + px * 2, o.b[1] + py * 2 - 1]);
      c.strokeStyle = 'rgba(70,140,170,.7)'; c.lineWidth = 1.3;
      for (let k = 1; k < Math.round(l / 26); k++) {
        const t = k / Math.round(l / 26), x = o.a[0] + dx * t, y = o.a[1] + dy * t, s = (k % 2 ? 1 : -1) * w * .45;
        c.beginPath(); c.moveTo(x - dx / l * 4 + px * s, y - dy / l * 4 + py * s); c.lineTo(x, y); c.lineTo(x + dx / l * 5 - px * s * .6, y + dy / l * 5 - py * s * .6); c.stroke();
      }
    },
    shards(c, T, o, age) {   // kırılan cam: dağılan kırıntılar (age saniye)
      const n = 8, a = Math.max(0, 1 - age * 1.5); if (!a) return;
      c.fillStyle = 'rgba(190,235,255,' + a + ')';
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, x = o.a[0] + (o.b[0] - o.a[0]) * t + Math.sin(i * 7) * 14 * age, y = o.a[1] + (o.b[1] - o.a[1]) * t + age * 120 * (1 + (i % 3) * .3);
        c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 4, y + 2); c.lineTo(x - 3, y + 3); c.fill();
      }
    },
    ice(c, T, o) {
      const w = o.w || 12;
      c.lineCap = 'round';
      c.strokeStyle = T.shadow; c.lineWidth = w; seg(c, [o.a[0], o.a[1] + 5], [o.b[0], o.b[1] + 5]);
      c.strokeStyle = '#7cc6e8'; c.lineWidth = w; seg(c, o.a, o.b);
      c.strokeStyle = '#d8f3ff'; c.lineWidth = w - 5; seg(c, o.a, o.b);
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.setLineDash([10, 14]); seg(c, [o.a[0], o.a[1] - 2], [o.b[0], o.b[1] - 2]); c.setLineDash([]);
    },
    snow(c, T, o) {   // kabarık beyaz kar yığını: sekmez
      const w = o.w || 12, dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1], l = Math.hypot(dx, dy) || 1, px = dy / l, py = -dx / l;
      c.lineCap = 'round';
      c.strokeStyle = T.shadow; c.lineWidth = w + 2; seg(c, [o.a[0], o.a[1] + 5], [o.b[0], o.b[1] + 5]);
      c.strokeStyle = '#dfe9f5'; c.lineWidth = w + 2; seg(c, o.a, o.b);
      c.fillStyle = '#ffffff';
      const n = Math.max(2, Math.round(l / 16));
      for (let i = 0; i <= n; i++) { const t = i / n, x = o.a[0] + dx * t, y = o.a[1] + dy * t, up = (py < 0 ? 1 : -1) * 0; c.beginPath(); c.arc(x + px * 3 * Math.sign(-py || 1), y - 3, w * .55 + (i % 2) * 2, 0, 7); c.fill(); }
    },
    belt(c, T, o, t) {   // koyu bant + akış yönünde kayan oklar
      const w = o.w || 12, dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, px = -uy, py = ux;
      c.lineCap = 'round';
      c.strokeStyle = T.shadow; c.lineWidth = w + 2; seg(c, [o.a[0], o.a[1] + 5], [o.b[0], o.b[1] + 5]);
      c.strokeStyle = '#4a4458'; c.lineWidth = w + 2; seg(c, o.a, o.b);
      c.strokeStyle = '#ffd166'; c.lineWidth = 2.2;
      const dir = Math.sign(o.speed || 1), sp = 18, off = ((t * Math.abs(o.speed || 100) * .25) % sp) * dir;
      for (let d = (off % sp + sp) % sp; d < l - 4; d += sp) {
        const x = o.a[0] + ux * d, y = o.a[1] + uy * d, s = dir * 4;
        c.beginPath(); c.moveTo(x - ux * s + px * 3.5, y - uy * s + py * 3.5); c.lineTo(x, y); c.lineTo(x - ux * s - px * 3.5, y - uy * s - py * 3.5); c.stroke();
      }
    },
    area(c, T, z, t) {   // rüzgâr / su / yerçekimi bölgesi (zone = taralı çizim yasağı, ayrı)
      const [x, y, w, h] = z.rect;
      c.save(); c.beginPath(); c.roundRect(x, y, w, h, 10); c.clip();
      if (z.type === 'water') {
        c.fillStyle = 'rgba(64,160,230,.28)'; c.fillRect(x, y, w, h);
        c.fillStyle = 'rgba(64,160,230,.25)'; c.beginPath(); c.moveTo(x, y + 8);
        for (let k = 0; k <= w; k += 10) c.lineTo(x + k, y + 5 + Math.sin(k / 18 + t * 2) * 3);
        c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)';
        for (let i = 0; i < Math.max(3, w * h / 6000); i++) { const bx = x + ((i * 53) % w), by = y + h - ((t * 30 + i * 37) % h); c.beginPath(); c.arc(bx, by, 2 + (i % 3), 0, 7); c.fill(); }
      } else {
        const wind = z.type === 'wind', f = wind ? z.f : [0, (z.g ?? 0) || 0.0001], m = Math.hypot(f[0], f[1]) || 1, ux = f[0] / m, uy = f[1] / m;
        c.fillStyle = wind ? 'rgba(255,255,255,.22)' : (z.g ?? 0) < 0 ? 'rgba(150,90,230,.18)' : 'rgba(150,90,230,.1)'; c.fillRect(x, y, w, h);
        c.strokeStyle = wind ? 'rgba(90,110,140,.45)' : 'rgba(120,70,200,.5)'; c.lineWidth = 2; c.lineCap = 'round';
        const sp = 34, spd = wind ? Math.min(160, m * .12) : 40, ph = (t * spd) % sp;
        for (let i = -1; i < (w + h) / sp + 2; i++) for (let j = -1; j < (w + h) / sp + 2; j++) {
          const cx = x + i * sp + ((j % 2) * sp / 2) + ux * ph, cy = y + j * sp + uy * ph;
          if (cx < x - 10 || cx > x + w + 10 || cy < y - 10 || cy > y + h + 10) continue;
          c.beginPath(); c.moveTo(cx - ux * 7, cy - uy * 7); c.lineTo(cx + ux * 7, cy + uy * 7);
          c.moveTo(cx + ux * 7 - uy * 4 - ux * 4, cy + uy * 7 + ux * 4 - uy * 4); c.lineTo(cx + ux * 7, cy + uy * 7); c.lineTo(cx + ux * 7 + uy * 4 - ux * 4, cy + uy * 7 - ux * 4 - uy * 4); c.stroke();
        }
      }
      c.restore();
      c.strokeStyle = z.type === 'water' ? 'rgba(40,120,200,.5)' : z.type === 'wind' ? 'rgba(90,110,140,.35)' : 'rgba(120,70,200,.45)';
      c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.roundRect(x, y, w, h, 10); c.stroke(); c.setLineDash([]);
    },
    magnet(c, T, o, t) {   // alan halkası + içe/dışa akan halkalar + çekirdek (mavi çeker, kırmızı iter)
      const pull = (o.k ?? 1800) > 0, col = pull ? '67,97,238' : '255,77,109', r = o.r || 120;
      c.strokeStyle = 'rgba(' + col + ',.25)'; c.lineWidth = 2; c.setLineDash([4, 8]); c.beginPath(); c.arc(o.c[0], o.c[1], r, 0, 7); c.stroke(); c.setLineDash([]);
      for (let k = 0; k < 3; k++) {
        let f = ((t * .6 + k / 3) % 1); if (pull) f = 1 - f;
        c.strokeStyle = 'rgba(' + col + ',' + (.35 * (1 - Math.abs(f - .5) * 2) + .05) + ')'; c.lineWidth = 2;
        c.beginPath(); c.arc(o.c[0], o.c[1], 16 + f * (r - 16), 0, 7); c.stroke();
      }
      c.fillStyle = T.shadow; c.beginPath(); c.arc(o.c[0], o.c[1] + 4, 14, 0, 7); c.fill();
      c.fillStyle = 'rgb(' + col + ')'; c.beginPath(); c.arc(o.c[0], o.c[1], 14, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(o.c[0] - 6, o.c[1]); c.lineTo(o.c[0] + 6, o.c[1]); if (pull) { c.moveTo(o.c[0], o.c[1] - 6); c.lineTo(o.c[0], o.c[1] + 6); } c.stroke();
    },
    button(c, T, o, pressed) {
      const col = ({ A: '#ff9f1c', B: '#2ec4b6', C: '#c77dff' })[o.id] || '#ff9f1c', r = o.r || 14;
      c.fillStyle = T.shadow; c.beginPath(); c.arc(o.c[0], o.c[1] + 4, r, 0, 7); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(o.c[0], o.c[1], r, 0, 7); c.fill();
      c.fillStyle = col; c.globalAlpha = pressed ? .45 : 1; c.beginPath(); c.arc(o.c[0], o.c[1] + (pressed ? 2 : 0), r - 4, 0, 7); c.fill(); c.globalAlpha = 1;
      c.fillStyle = '#fff'; c.font = '700 12px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.id, o.c[0], o.c[1] + (pressed ? 2.5 : .5));
    },
    gate(c, T, o, open) {   // kapalı: düğme renginde çizgili kalın duvar; açık: soluk kesikli çerçeve
      const col = ({ A: '#ff9f1c', B: '#2ec4b6', C: '#c77dff' })[o.id] || '#ff9f1c', w = o.w || 12;
      c.lineCap = 'round';
      if (open) { c.strokeStyle = col; c.globalAlpha = .45; c.lineWidth = 2; c.setLineDash([5, 7]); seg(c, o.a, o.b); c.setLineDash([]); c.globalAlpha = 1; return; }
      c.strokeStyle = T.shadow; c.lineWidth = w; seg(c, [o.a[0], o.a[1] + 5], [o.b[0], o.b[1] + 5]);
      c.strokeStyle = col; c.lineWidth = w; seg(c, o.a, o.b);
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = w - 6; c.setLineDash([6, 8]); seg(c, o.a, o.b); c.setLineDash([]);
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
