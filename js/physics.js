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

  // Seviye engelleri + oyuncu çizgileri → tek çarpışma listesi
  function buildSegments(level, lines) {
    const segs = [];
    for (const o of level.obstacles || []) {
      segs.push({ ax: o.a[0], ay: o.a[1], bx: o.b[0], by: o.b[1], hw: (o.w || 12) / 2, kind: o.type });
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
      hits: 0,
    };
  }

  function step(sim) {
    if (sim.state !== 'run') return sim.state;
    const h = P.DT / P.SUB, R = P.R, L = sim.level;
    for (let k = 0; k < P.SUB; k++) {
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
          const d = Math.sqrt(d2);
          let nx, ny;
          if (d > 1e-6) { nx = dx / d; ny = dy / d; }
          else { const lx = s.bx - s.ax, ly = s.by - s.ay, l = Math.hypot(lx, ly) || 1; nx = -ly / l; ny = lx / l; }
          sim.x += nx * (rr - d); sim.y += ny * (rr - d);
          const vn = sim.vx * nx + sim.vy * ny;
          if (vn < 0) {
            const tx = sim.vx - vn * nx, ty = sim.vy - vn * ny;
            const e = -vn < P.REST_VN ? 0 : (P.E[s.kind] ?? 0.6);
            if (-vn >= P.REST_VN) sim.hits++;
            const f = Math.max(0, 1 - P.FRICTION * h);
            sim.vx = tx * f - e * vn * nx;
            sim.vy = ty * f - e * vn * ny;
          }
          any = true;
        }
        if (!any) break;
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
    return { state: sim.state, why: sim.why, t: sim.t, path, hits: sim.hits };
  }

  const api = { P, create, step, run, inkOf, closest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Physics = api;
})(typeof window !== 'undefined' ? window : globalThis);
