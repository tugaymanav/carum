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
      hits: 0, lineTouch: false,   // lineTouch: top bir oyuncu çizgisine değdi mi (önizleme kesimi için)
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
          if (s.kind === 'line') sim.lineTouch = true;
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
    for (const o of level.obstacles || []) if (segDist(a, b, o.a, o.b) < (o.w || 12) / 2 + P.LINE_W / 2 + 2) return false;
    return true;
  }

  function segDist(a, b, c, d) {
    const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
    if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
    const pd = (p, s0, s1) => { const q = closest(p[0], p[1], { ax: s0[0], ay: s0[1], bx: s1[0], by: s1[1] }); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    return Math.min(pd(a, c, d), pd(b, c, d), pd(c, a, b), pd(d, a, b));
  }

  const api = { P, create, step, run, inkOf, closest, segHitsRect, validLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Physics = api;
})(typeof window !== 'undefined' ? window : globalThis);
