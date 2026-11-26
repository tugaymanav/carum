// Inkfall fizik çekirdeği — tarayıcıda ve Node'da (çözücü) aynı kod çalışır.
// Dünya: 400 x 700 sanal birim, y aşağı doğru artar.
(function (root) {
  const P = {
    W: 400, H: 700,
    R: 10,            // top yarıçapı
    G: 1000,          // yerçekimi (birim/s²)
    DT: 1 / 120,      // sabit adım
    SUB: 4,           // alt adım (tünellemeyi önler: maks hız ~1200 → adım başına ~2.5 birim < R)
    LINE_W: 4,        // çizilen çizginin kalınlığı
    E: { line: 0.72, wall: 0.55 },   // sekme katsayısı
    FRICTION: 0.9,    // temas halindeyken teğetsel sönüm (1/s)
    REST_VN: 40,      // bundan yavaş çarpmada sekme yok (titremeyi önler)
    MAX_T: 20,        // saniye
    MIN_STROKE: 40,   // bundan kısa çizgi geçersiz (nokta-saptırıcı istismarını önler)
  };

  function closest(px, py, s) {
    const dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - s.ax) * dx + (py - s.ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return [s.ax + dx * t, s.ay + dy * t];
  }

  // ---- Hareketli parçalar ve yardımcılar (27 Kas) ----
  // Engel `move: { by:[dx,dy], T, ph? }` ile ileri-geri kayar: ofset = by·(1−cos 2π(t/T+ph))/2 → ph=0 iken t=0'da a–b konumunda.
  // `spin: { rps, c? }` ile c (varsayılan orta nokta) etrafında döner (rps: saniyede tur; artı = ekranda saat yönü).
  // Konum yalnızca topun düşüşünden beri geçen zamana bağlı → simülasyon belirlenimci; önizleme ve çözücü geçerli kalır.
  const TAU = Math.PI * 2;
  const isDyn = o => !!(o.move || o.spin);
  // t anında engelin uçları ve uç hızları: [ax, ay, bx, by, vax, vay, vbx, vby]
  function poseAt(o, t) {
    let ax = o.a[0], ay = o.a[1], bx = o.b[0], by = o.b[1], va = [0, 0], vb = [0, 0];
    if (o.spin) {
      const c = o.spin.c || [(ax + bx) / 2, (ay + by) / 2], w = o.spin.rps * TAU, ang = w * t, cs = Math.cos(ang), sn = Math.sin(ang);
      const rot = (x, y) => { const dx = x - c[0], dy = y - c[1]; return [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs]; };
      [ax, ay] = rot(ax, ay); [bx, by] = rot(bx, by);
      va = [-(ay - c[1]) * w, (ax - c[0]) * w]; vb = [-(by - c[1]) * w, (bx - c[0]) * w];
    }
    if (o.move) {
      const m = o.move, ph = TAU * (t / m.T + (m.ph || 0)), k = (1 - Math.cos(ph)) / 2, dk = Math.sin(ph) * Math.PI / m.T;
      ax += m.by[0] * k; ay += m.by[1] * k; bx += m.by[0] * k; by += m.by[1] * k;
      va = [va[0] + m.by[0] * dk, va[1] + m.by[1] * dk]; vb = [vb[0] + m.by[0] * dk, vb[1] + m.by[1] * dk];
    }
    return [ax, ay, bx, by, va[0], va[1], vb[0], vb[1]];
  }
  // Yardımcılar: yay (spring, çizgi) ve bumper (yuvarlak) topu en az `kick` hızla geri fırlatır, enerji kaybettirmez.
  // Portal: { type:'portal', a:[x,y], b:[x,y], r?, oneWay? } — bir ağza giren top diğerinden aynı hızla çıkar.
  const KICK = { spring: 950, bumper: 850 };   // dikey fırlatmada 950 → ~450, 850 → ~360 birim yükselir

  // Seviye engelleri + oyuncu çizgileri → tek çarpışma listesi. Yuvarlak engel: a = b = merkez, hw = yarıçap.
  function buildSegments(level, lines) {
    const segs = [];
    for (const o of level.obstacles || []) {
      if (o.type === 'portal') continue;
      if (o.type === 'bumper') { segs.push({ ax: o.c[0], ay: o.c[1], bx: o.c[0], by: o.c[1], hw: o.r, kind: 'bumper', kick: o.kick || KICK.bumper }); continue; }
      const s = { ax: o.a[0], ay: o.a[1], bx: o.b[0], by: o.b[1], hw: (o.w || 12) / 2, kind: o.type, kick: o.kick || KICK[o.type] || 0 };
      if (isDyn(o)) s.o = o;
      segs.push(s);
    }
    for (const pts of lines) {
      for (let i = 1; i < pts.length; i++) {
        segs.push({ ax: pts[i - 1][0], ay: pts[i - 1][1], bx: pts[i][0], by: pts[i][1], hw: P.LINE_W / 2, kind: 'line' });
      }
    }
    return segs;
  }

  function create(level, lines) {
    return {
      x: level.ball[0], y: level.ball[1], vx: 0, vy: 0,
      t: 0, still: 0, state: 'run', segs: buildSegments(level, lines), level,
      portals: (level.obstacles || []).filter(o => o.type === 'portal'), portalLock: -1, warps: 0,
      hits: 0, lineTouch: false,   // lineTouch: top bir oyuncu çizgisine değdi mi (önizleme kesimi için)
    };
  }

  function step(sim) {
    if (sim.state !== 'run') return sim.state;
    const h = P.DT / P.SUB, R = P.R, L = sim.level;
    for (let k = 0; k < P.SUB; k++) {
      const tt = sim.t + (k + 1) * h;
      for (const s of sim.segs) if (s.o) {
        const q = poseAt(s.o, tt); s.ax = q[0]; s.ay = q[1]; s.bx = q[2]; s.by = q[3]; s.va = [q[4], q[5]]; s.vb = [q[6], q[7]];
      }
      sim.vy += P.G * h;
      sim.x += sim.vx * h;
      sim.y += sim.vy * h;
      for (let it = 0; it < 3; it++) {
        let any = false;
        for (const s of sim.segs) {
          const [cx, cy] = closest(sim.x, sim.y, s);
          const dx = sim.x - cx, dy = sim.y - cy, rr = R + s.hw, d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr) continue;
          if (s.kind === 'hazard') { sim.state = 'lose'; sim.why = 'hazard'; return sim.state; }
          if (s.kind === 'line') sim.lineTouch = true;
          const d = Math.sqrt(d2);
          let nx, ny;
          if (d > 1e-6) { nx = dx / d; ny = dy / d; }
          else { const lx = s.bx - s.ax, ly = s.by - s.ay, l = Math.hypot(lx, ly) || 1; nx = -ly / l; ny = lx / l; }
          sim.x += nx * (rr - d); sim.y += ny * (rr - d);
          // temas noktasının hızı (hareketli engel): uç hızlarının doğrusal karışımı; sekme göreli hızla hesaplanır
          let svx = 0, svy = 0;
          if (s.va) {
            const lx = s.bx - s.ax, ly = s.by - s.ay, l2 = lx * lx + ly * ly;
            let u = l2 ? ((cx - s.ax) * lx + (cy - s.ay) * ly) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
            svx = s.va[0] + (s.vb[0] - s.va[0]) * u; svy = s.va[1] + (s.vb[1] - s.va[1]) * u;
          }
          const rx = sim.vx - svx, ry = sim.vy - svy, vn = rx * nx + ry * ny;
          if (vn < 0) {
            const tx = rx - vn * nx, ty = ry - vn * ny, f = Math.max(0, 1 - P.FRICTION * h);
            let out;   // ayrılma hızı (normal yönde)
            if (s.kind === 'bumper') {
              // bumper topu merkezinden dışarı iter (yansıtmaz): yön = normal, hız = max(gelen hız, kick). Tahmini kolay, hassasiyet yarı.
              out = Math.max(Math.hypot(rx, ry), s.kick); sim.hits++;
              sim.vx = svx + out * nx; sim.vy = svy + out * ny;
              any = true; continue;
            }
            if (s.kick) out = Math.max(-vn, s.kick);
            else out = -vn < P.REST_VN ? 0 : -vn * (P.E[s.kind] ?? 0.6);
            if (-vn >= P.REST_VN || s.kick) sim.hits++;
            sim.vx = svx + tx * f + out * nx;
            sim.vy = svy + ty * f + out * ny;
          }
          any = true;
        }
        if (!any) break;
      }
      // portallar: ağza giren top öbür ağızdan aynı hızla çıkar; çıktığı ağızdan uzaklaşana kadar tekrar ışınlanmaz
      for (let i = 0; i < sim.portals.length; i++) {
        const o = sim.portals[i], pr = o.r || 20;
        const da = Math.hypot(sim.x - o.a[0], sim.y - o.a[1]), db = Math.hypot(sim.x - o.b[0], sim.y - o.b[1]);
        if (sim.portalLock === i) { if (da > pr + R && db > pr + R) sim.portalLock = -1; continue; }
        if (da < pr) { sim.x = o.b[0]; sim.y = o.b[1]; sim.portalLock = i; sim.warps++; }
        else if (db < pr && !o.oneWay) { sim.x = o.a[0]; sim.y = o.a[1]; sim.portalLock = i; sim.warps++; }
      }
    }
    sim.t += P.DT;
    const g = L.goal;
    if (Math.hypot(sim.x - g.x, sim.y - g.y) < g.r - R * 0.4) { sim.state = 'win'; return sim.state; }
    if (sim.x < -3 * R || sim.x > P.W + 3 * R || sim.y > P.H + 3 * R) { sim.state = 'lose'; sim.why = 'out'; return sim.state; }
    if (Math.hypot(sim.vx, sim.vy) < 6) sim.still += P.DT; else sim.still = 0;
    if (sim.still > 1.2 || sim.t > P.MAX_T) { sim.state = 'lose'; sim.why = 'stuck'; }
    return sim.state;
  }

  function inkOf(lines) {
    let s = 0;
    for (const pts of lines) for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return s;
  }

  // Tam simülasyon (çözücü için)
  function run(level, lines, keepPath) {
    const sim = create(level, lines), path = [];
    while (step(sim) === 'run') if (keepPath) path.push([sim.x, sim.y]);
    return { state: sim.state, why: sim.why, t: sim.t, path, hits: sim.hits, warps: sim.warps };
  }

  // Doğru parçası dikdörtgene ([x,y,w,h]) değiyor mu? (çizim yasağı bölgeleri için; çizgi kalınlığı dahil)
  function segHitsRect(a, b, r) {
    const m = P.LINE_W / 2, x0 = r[0] - m, y0 = r[1] - m, x1 = r[0] + r[2] + m, y1 = r[1] + r[3] + m;
    const inR = p => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
    if (inR(a) || inR(b)) return true;
    // Liang–Barsky kırpma
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return true;
  }

  // Oyuncu çizgisi bu seviyede geçerli mi? (alan içi, topa değmiyor, yasak bölgede değil, en az uzunluk)
  function validLine(level, a, b) {
    const inside = p => p[0] >= 0 && p[0] <= P.W && p[1] >= 0 && p[1] <= P.H;
    if (!inside(a) || !inside(b)) return false;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < P.MIN_STROKE) return false;
    const c = closest(level.ball[0], level.ball[1], { ax: a[0], ay: a[1], bx: b[0], by: b[1] });
    if (Math.hypot(c[0] - level.ball[0], c[1] - level.ball[1]) < P.R + 8) return false;
    for (const r of level.noDraw || []) if (segHitsRect(a, b, r)) return false;
    // duvar/engel içinden geçemez (kalınlıklar + 2 birim pay)
    // hareketli engeller hariç (çakışma yalnızca bir an sürer); bumper ve portal ağzı çizginin altında kalamaz
    const near = (m, r) => { const q = closest(m[0], m[1], { ax: a[0], ay: a[1], bx: b[0], by: b[1] }); return Math.hypot(q[0] - m[0], q[1] - m[1]) < r; };
    for (const o of level.obstacles || []) {
      if (isDyn(o)) continue;
      if (o.type === 'bumper') { if (near(o.c, o.r + P.LINE_W / 2 + 2)) return false; continue; }
      if (o.type === 'portal') { if (near(o.a, (o.r || 20) + 4) || near(o.b, (o.r || 20) + 4)) return false; continue; }
      if (segDist(a, b, o.a, o.b) < (o.w || 12) / 2 + P.LINE_W / 2 + 2) return false;
    }
    return true;
  }

  function segDist(a, b, c, d) {
    const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
    if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
    const pd = (p, s0, s1) => { const q = closest(p[0], p[1], { ax: s0[0], ay: s0[1], bx: s1[0], by: s1[1] }); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    return Math.min(pd(a, c, d), pd(b, c, d), pd(c, a, b), pd(d, a, b));
  }

  const api = { P, create, step, run, inkOf, closest, segHitsRect, validLine, poseAt, isDyn, KICK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Physics = api;
})(typeof window !== 'undefined' ? window : globalThis);
