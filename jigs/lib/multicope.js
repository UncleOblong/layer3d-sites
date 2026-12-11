/* Layer3D three-cope pipe marking jig: geometry (manifold-3d), text (opentype + Inter) and 3MF export.
   One hinged sleeve that wraps the pipe being marked: a 90° cope on the bottom end, an outlet hole in the
   middle (where a branch lands on this pipe) and an angled cope (45° by default) on the top end.
   Browser: globals opentype, PLATE_FONTS, LAYER3D_LOGO; pass the initialised manifold module to generate(). */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const opentype = root.opentype || (isNode && require('./opentype.min.js'));
  const FONTS_B64 = root.PLATE_FONTS || (isNode && (require('./fonts.js'), root.PLATE_FONTS));
  const LOGO = root.LAYER3D_LOGO || (isNode && (require('./logo.js'), root.LAYER3D_LOGO));
  const IN = 25.4;
  const MAX_H = 12 * IN;

  // name, OD (in), default wall (in), short label
  const SIZES = [
    ['Pipe, Sch 40', [['1/2" Sch 40', 0.840, 0.109, '1/2'], ['3/4" Sch 40', 1.050, 0.113, '3/4'], ['1" Sch 40', 1.315, 0.133, '1'], ['1-1/4" Sch 40', 1.660, 0.140, '1-1/4'], ['1-1/2" Sch 40', 1.900, 0.145, '1-1/2'], ['2" Sch 40', 2.375, 0.154, '2'], ['2-1/2" Sch 40', 2.875, 0.203, '2-1/2'], ['3" Sch 40', 3.500, 0.216, '3'], ['3-1/2" Sch 40', 4.000, 0.226, '3-1/2'], ['4" Sch 40', 4.500, 0.237, '4'], ['5" Sch 40', 5.563, 0.258, '5'], ['6" Sch 40', 6.625, 0.280, '6'], ['8" Sch 40', 8.625, 0.322, '8'], ['10" Sch 40', 10.750, 0.365, '10']]],
    ['Pipe, Sch 80', [['1/2" Sch 80', 0.840, 0.147, '1/2'], ['3/4" Sch 80', 1.050, 0.154, '3/4'], ['1" Sch 80', 1.315, 0.179, '1'], ['1-1/4" Sch 80', 1.660, 0.191, '1-1/4'], ['1-1/2" Sch 80', 1.900, 0.200, '1-1/2'], ['2" Sch 80', 2.375, 0.218, '2'], ['2-1/2" Sch 80', 2.875, 0.276, '2-1/2'], ['3" Sch 80', 3.500, 0.300, '3'], ['3-1/2" Sch 80', 4.000, 0.318, '3-1/2'], ['4" Sch 80', 4.500, 0.337, '4'], ['5" Sch 80', 5.563, 0.375, '5'], ['6" Sch 80', 6.625, 0.432, '6'], ['8" Sch 80', 8.625, 0.500, '8'], ['10" Sch 80', 10.750, 0.594, '10']]],
    ['Oilfield tubing', [
      ['Tubing 2-3/8" (4.7#)', 2.375, 0.190, '2-3/8'], ['Tubing 2-7/8" (6.5#)', 2.875, 0.217, '2-7/8'],
      ['Tubing 3-1/2" (9.3#)', 3.500, 0.254, '3-1/2'], ['Tubing 4-1/2" (12.75#)', 4.500, 0.271, '4-1/2']]],
    ['Casing', [
      ['Casing 4-1/2" (11.6#)', 4.500, 0.250, '4-1/2'], ['Casing 5-1/2" (17#)', 5.500, 0.304, '5-1/2'],
      ['Casing 7" (26#)', 7.000, 0.362, '7'], ['Casing 8-5/8" (32#)', 8.625, 0.352, '8-5/8'],
      ['Casing 9-5/8" (40#)', 9.625, 0.395, '9-5/8']]]
  ];
  const PRINTERS = { H2D: { x: 350, y: 320, z: 325 }, P1S: { x: 256, y: 256, z: 256 } };
  const DEF = {
    pOD: 2.875 * IN, pWall: 0.217 * IN, qOD: 2.875 * IN, bOD: 2.875 * IN, bWall: 0.217 * IN, // qOD = header the copes land on, bOD/bWall = branch for the outlet
    copeA: 90, copeB: 45, outlet: 90, copeRef: 'id', holeRef: 'id',
    gapLow: 25.4, gapHigh: 25.4, minKnuckles: 6, flat: 1.0,
    clear: 0.95, wall: 3.3, split: 0.5, pinD: 2.0, kGap: 0.4,
    label: true, logo: true, marks: true, line1: '2-7/8" x 0.217"', line2: 'Outlet 90°', brand: 'LAYER3D', depth: 0.6
  };

  // ---------- text ----------
  let FONT = null;
  function font() {
    if (FONT) return FONT;
    const b64 = FONTS_B64.Bold; let buf;
    if (isNode) { const b = Buffer.from(b64, 'base64'); buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
    else { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); buf = u.buffer; }
    return (FONT = opentype.parse(buf));
  }
  // lays text out with fractions typeset small: "3-1/2" or "1/2" become a whole number and a small raised numerator over a slash
  function textPolys(str, size) {
    const f = font(), capH = ((f.tables.os2 && f.tables.os2.sCapHeight) || f.unitsPerEm * 0.727) / f.unitsPerEm;
    const out = []; let x = 0;
    const run = (t, sz, dy) => { if (!t) return; out.push(...pathPolys(f.getPath(t, x, -dy, sz, { kerning: true }).commands)); x += f.getAdvanceWidth(t, sz, { kerning: true }); };
    const re = /(\d+)(?:-|\s)(\d+)\/(\d+)|(\d+)\/(\d+)/g; let last = 0, m;
    while ((m = re.exec(str))) {
      run(str.slice(last, m.index), size, 0);
      let whole, num, den;
      if (m[1] !== undefined) { whole = m[1]; num = m[2]; den = m[3]; } else { whole = ''; num = m[4]; den = m[5]; }
      if (whole) { run(whole, size, 0); x += size * 0.04; }
      const fs = size * 0.56;
      run(num, fs, capH * (size - fs));
      x -= size * 0.06; run('/', size * 0.82, 0); x -= size * 0.06;
      run(den, fs, 0);
      last = re.lastIndex;
    }
    run(str.slice(last), size, 0);
    return out;
  }
  function pathPolys(cmds) {
    const out = []; let cur = [], x = 0, y = 0;
    const push = (px, py) => cur.push([px, -py]);
    for (const c of cmds) {
      if (c.type === 'M') { if (cur.length > 2) out.push(cur); cur = []; x = c.x; y = c.y; push(x, y); }
      else if (c.type === 'L') { x = c.x; y = c.y; push(x, y); }
      else if (c.type === 'Q') { for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t; push(u * u * x + 2 * u * t * c.x1 + t * t * c.x, u * u * y + 2 * u * t * c.y1 + t * t * c.y); } x = c.x; y = c.y; }
      else if (c.type === 'C') { for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; push(u * u * u * x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, u * u * u * y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y); } x = c.x; y = c.y; }
      else if (c.type === 'Z') { if (cur.length > 2) out.push(cur); cur = []; }
    }
    if (cur.length > 2) out.push(cur);
    return out;
  }
  function bbox(polys) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of polys) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  }
  // SVG path (M L H V C S Q Z, absolute and relative) to polygons, y flipped so up is +y
  function svgPolys(d) {
    const tok = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
    const out = []; let cur = [], i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, lc = null;
    const num = () => +tok[i++];
    const close = () => { if (cur.length > 2) out.push(cur); cur = []; };
    const pt = (px, py) => cur.push([px, -py]);
    while (i < tok.length) {
      if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === 'Z') { close(); x = sx; y = sy; lc = null; continue; }
      if (C === 'M') { close(); x = ox + num(); y = oy + num(); sx = x; sy = y; pt(x, y); cmd = rel ? 'l' : 'L'; lc = null; }
      else if (C === 'L') { x = ox + num(); y = oy + num(); pt(x, y); lc = null; }
      else if (C === 'H') { x = ox + num(); pt(x, y); lc = null; }
      else if (C === 'V') { y = oy + num(); pt(x, y); lc = null; }
      else if (C === 'C' || C === 'S') {
        let x1, y1;
        if (C === 'C') { x1 = ox + num(); y1 = oy + num(); } else { x1 = lc ? 2 * x - lc[0] : x; y1 = lc ? 2 * y - lc[1] : y; }
        const x2 = ox + num(), y2 = oy + num(), ex = ox + num(), ey = oy + num();
        for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; pt(u*u*u*x + 3*u*u*t*x1 + 3*u*t*t*x2 + t*t*t*ex, u*u*u*y + 3*u*u*t*y1 + 3*u*t*t*y2 + t*t*t*ey); }
        lc = [x2, y2]; x = ex; y = ey;
      } else if (C === 'Q') {
        const x1 = ox + num(), y1 = oy + num(), ex = ox + num(), ey = oy + num();
        for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; pt(u*u*x + 2*u*t*x1 + t*t*ex, u*u*y + 2*u*t*y1 + t*t*ey); }
        x = ex; y = ey; lc = null;
      } else { i++; }
    }
    close();
    return out;
  }
  // scale and centre polys into a w x h box centred at cx, cy (cap height drives the size)
  function fitText(str, cx, cy, w, h) {
    if (!str || !str.trim()) return null;
    let p = textPolys(str, 100); const b = bbox(p); if (!isFinite(b.w) || b.w <= 0) return null;
    const s = Math.min(w / b.w, h / b.h);
    return { polys: p.map(r => r.map(([x, y]) => [cx + (x - b.x0 - b.w / 2) * s, cy + (y - b.y0 - b.h / 2) * s])), w: b.w * s, h: b.h * s };
  }

  // text lines stacked and centred, at size 100; returns polys + bbox
  function blockPolys(lines) {
    const out = []; let y = 0; const rows = lines.filter(s => s && s.trim());
    if (!rows.length) return null;
    const step = 135;
    rows.forEach((s, i) => { const p = textPolys(s.trim(), 100); const b = bbox(p); if (!isFinite(b.w)) return; out.push(...p.map(r => r.map(([x, yy]) => [x - b.x0 - b.w / 2, yy - (i * step)]))); });
    return out.length ? out : null;
  }
  // scale polys into a box: along = size along the reading direction, across = size across it.
  // vertical = reads bottom to top on the sleeve (u right, z up as seen from outside).
  function fitInto(polys, cu, cz, along, across, vertical, maxScale) {
    const b = bbox(polys); if (!isFinite(b.w) || b.w <= 0) return null;
    const s = Math.min(along / b.w, across / b.h, maxScale || Infinity);
    const mx = b.x0 + b.w / 2, my = b.y0 + b.h / 2;
    const P = polys.map(r => r.map(([x, y]) => { const X = (x - mx) * s, Y = (y - my) * s; return vertical ? [cu - Y, cz + X] : [cu + X, cz + Y]; }));
    return { polys: P, along: b.w * s, across: b.h * s };
  }

  // ---------- curves ----------
  // Cope on the end of the wrapped pipe (the branch) landing on a header of radius R at angle a.
  // Header axis lies in the x-z plane, through the hinge (-x) and the split (+x); long side on the split side.
  function copeZ(th, rho, R, a) {
    const x = rho * Math.cos(th), y = rho * Math.sin(th);
    return (x * Math.cos(a) - Math.sqrt(Math.max(0, R * R - y * y))) / Math.sin(a);
  }
  // Outlet: a branch of radius rq lands on the wrapped pipe (outside radius Rp) at angle t, its axis
  // through the pipe axis, centred on the split (+x), leaning toward the top end. Returns the hole's
  // z range at polar angle th, relative to where the branch axis meets the pipe axis.
  function holeW(th, Rp, rq, t) {
    const s = Math.sin(th), c = Math.cos(th), d = rq * rq - Rp * Rp * s * s;
    if (d < 0 || c < 0) return null;
    const q = Math.sqrt(d), m = Rp * c * Math.cos(t);
    return [(m - q) / Math.sin(t), (m + q) / Math.sin(t)];
  }

  function generate(M, opts) {
    const p = Object.assign({}, DEF, opts || {});
    const { Manifold, CrossSection } = M;
    const warn = [];
    const Rp = p.pOD / 2, rb = Rp + p.clear, ro = rb + p.wall;
    const rho = p.copeRef === 'od' ? Rp : Rp - p.pWall;
    const Rq = p.qOD / 2, rq = p.holeRef === 'od' ? p.bOD / 2 : p.bOD / 2 - p.bWall;
    const rad = d => Math.max(1, Math.min(90, d)) * Math.PI / 180;
    const aA = rad(p.copeA), aB = rad(p.copeB), tO = rad(p.outlet);
    if (rho <= 0) throw new Error('The wall is thicker than the pipe radius.');
    if (rq <= 0) throw new Error('The branch wall is thicker than its radius.');
    if (rho > Rq + 1e-6) throw new Error('This pipe\'s ' + (p.copeRef === 'od' ? 'OD' : 'ID') + ' is bigger than the header\'s OD, so its copes can\'t sit on it. Pick a header at least as big as the pipe.');
    if (rq > Rp + 1e-6) throw new Error('The branch ' + (p.holeRef === 'od' ? 'OD' : 'ID') + ' is bigger than this pipe\'s OD, so the outlet hole can\'t be traced on it. Pick a branch no bigger than the pipe, or switch the outlet to ID.');
    const N = Math.max(192, Math.min(720, Math.round(2 * Math.PI * ro / 1.0 / 8) * 8));
    const S = 1440, TH = i => -Math.PI + 2 * Math.PI * i / S;
    // bottom cope (pointing down) and top cope (pointing up)
    const cA = th => copeZ(th, rho, Rq, aA), cB = th => copeZ(th, rho, Rq, aB);
    let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
    for (let i = 0; i < S; i++) { const a = cA(TH(i)), b = cB(TH(i)); minA = Math.min(minA, a); maxA = Math.max(maxA, a); minB = Math.min(minB, b); maxB = Math.max(maxB, b); }
    const spanA = maxA - minA, spanB = maxB - minB;
    // flat spot on the bed: the lowest part of the 90° cope is cut off by p.flat and the jig drops to z = 0
    const flat = Math.max(0, Math.min(p.flat || 0, spanA * 0.8));
    const zb = th => Math.max(spanA - (cA(th) - minA), flat) - flat;
    // outlet hole sits as low as the gap to the bottom cope allows, then the top cope as low as its gap allows
    const phm = Math.asin(Math.min(1, rq / Rp));
    // Gaps are minimums. The outlet is centred on the split side's length (bottom edge to top edge at the split),
    // so with zc the hole centre and T0 the top cope's base: T0 = 2 (zc + wMid) - zb(0) - dB(0).
    const HS = 720, holeTh = i => phm * Math.sin(-Math.PI / 2 + Math.PI * i / HS);
    const dB = th => cB(th) - minB, w0 = holeW(0, Rp, rq, tO), wMid = (w0[0] + w0[1]) / 2, zb0 = zb(0), d0 = dB(0);
    let zLow = -Infinity, topNeed = -Infinity, Kmin = -Infinity;
    for (let i = 0; i <= HS; i++) { const th = holeTh(i), w = holeW(th, Rp, rq, tO); if (w) { zLow = Math.max(zLow, zb(th) + p.gapLow - w[0]); topNeed = Math.max(topNeed, w[1] + p.gapHigh - dB(th)); } }
    // room for at least minKnuckles hinge knuckles (about 6.6 mm each) on the back, 3 mm in from each edge
    const KN = 6.6, minK = Math.max(3, Math.round(p.minKnuckles || 6));
    Kmin = zb(Math.PI) + 6 + minK * KN - dB(Math.PI);
    for (let i = 0; i < S; i++) { const th = TH(i); Kmin = Math.max(Kmin, zb(th) + 10 - dB(th)); }
    const zc = Math.max(zLow, topNeed - 2 * wMid + zb0 + d0, (Kmin + zb0 + d0) / 2 - wMid);
    const T0 = 2 * (zc + wMid) - zb0 - d0;
    const zt = th => T0 + cB(th) - minB;
    const H = T0 + spanB;
    let holeLo = Infinity, holeHi = -Infinity;
    for (let i = 0; i <= HS; i++) { const w = holeW(holeTh(i), Rp, rq, tO); if (w) { holeLo = Math.min(holeLo, zc + w[0]); holeHi = Math.max(holeHi, zc + w[1]); } }

    const keep = [];
    const K = m => (keep.push(m), m);
    // map (u = arc length at ro, z, w = radial offset from r0) onto the cylinder
    const wrap = (m, r0) => K(m.warp(v => { const ph = v[0] / ro, r = r0 + v[2], z = v[1]; v[0] = r * Math.cos(ph); v[1] = r * Math.sin(ph); v[2] = z; }));

    // sleeve: annulus stretched between the two cope curves
    const ann = K(K(CrossSection.circle(ro, N)).subtract(K(CrossSection.circle(rb - 1, N)))); // inner edge trimmed by the bore cut below
    let sleeve = K(K(Manifold.extrude(ann, 1)).warp(v => { const th = Math.atan2(v[1], v[0]), lo = zb(th), hi = zt(th); v[2] = lo + v[2] * (hi - lo); }));
    // outlet hole, cut radially so its edge matches the outline on the pipe
    const hp = [];
    for (let i = 0; i <= HS; i++) { const th = holeTh(i), w = holeW(th, Rp, rq, tO); if (w) hp.push([th * ro, zc + w[1]]); }
    for (let i = HS; i >= 0; i--) { const th = holeTh(i), w = holeW(th, Rp, rq, tO); if (w) hp.push([th * ro, zc + w[0]]); }
    const clean = []; for (const q of hp) { const l = clean[clean.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-4) clean.push(q); }
    if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 1e-4) clean.pop();
    clean.reverse(); // counter-clockwise
    const hole2d = K(new CrossSection([clean]));
    const cutter = wrap(K(K(Manifold.extrude(hole2d, ro - rb + 3)).refineToLength(1.5)), rb - 2);
    sleeve = K(sleeve.subtract(cutter));

    // hinge boss on the back (-x), web flared into the sleeve along the outer common tangents
    const rk = p.pinD / 2 + 1.6, xh = -(ro + rk + 0.5);
    const hz0 = zb(Math.PI) + 3, hz1 = zt(Math.PI) - 3;
    const D = -xh, phiW = Math.acos(Math.min(1, (ro - rk) / D)) + 0.04, arc = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI - phiW + 2 * phiW * i / 24; arc.push([(ro - 0.05) * Math.cos(a), (ro - 0.05) * Math.sin(a)]); }
    const web2d = K(CrossSection.hull([K(K(CrossSection.circle(rk, 40)).translate([xh, 0])), K(new CrossSection([arc]))]));
    const boss = K(K(Manifold.extrude(web2d, hz1 - hz0)).translate([0, 0, hz0]));
    let solid = K(Manifold.union([sleeve, boss]));
    // bore last, so the hinge web can never leave a flat inside the sleeve
    solid = K(solid.subtract(K(K(Manifold.cylinder(H + 20, rb, rb, N)).translate([0, 0, -10]))));

    // engraving: two columns on the sides, between the outlet hole and the hinge web
    let engraved = [], labelInfo = '';
    if (p.label) {
      const d = p.depth, mg = 2.5 / ro;
      const lo = phm + mg + 1.5 / ro, hi = Math.PI - phiW - mg - 2 / ro;
      if (hi - lo > 4 / ro) {
        const pc = (lo + hi) / 2, W = Math.min((hi - lo) * ro, 40);
        const colRange = sgn => { let a = -Infinity, b = Infinity; for (let i = 0; i <= 40; i++) { const th = sgn * (pc - W / 2 / ro + W / ro * i / 40); a = Math.max(a, zb(th)); b = Math.min(b, zt(th)); } return [a + 3, b - 3]; };
        const items = [];
        for (const sgn of [1, -1]) {
          const cu = sgn * pc * ro; let [z0, z1] = colRange(sgn);
          if (z1 - z0 < 12) continue;
          if (p.marks) {
            const hm = Math.max(3.5, Math.min(6.5, W * 0.3, (z1 - z0) * 0.12));
            const mA = fitInto(textPolys(fmtDeg(p.copeA), 100), cu, 0, W * 0.9, hm, false);
            const mB = fitInto(textPolys(fmtDeg(p.copeB), 100), cu, 0, W * 0.9, hm, false);
            if (mA && mB) {
              items.push(mA.polys.map(r => r.map(([u, z]) => [u, z + z0 + mA.across / 2])));
              items.push(mB.polys.map(r => r.map(([u, z]) => [u, z + z1 - mB.across / 2])));
              z0 += mA.across + 4; z1 -= mB.across + 4;
            }
          }
          const len = z1 - z0, zm = (z0 + z1) / 2;
          if (len < 10) continue;
          if (sgn > 0) {
            const raw = blockPolys([p.line1, p.line2]);
            if (raw) { const t = fitInto(raw, cu, zm, Math.min(len, 110), Math.min(W * 0.85, 15), true); if (t) { items.push(t.polys); labelInfo += `Label ${t.along.toFixed(0)} × ${t.across.toFixed(0)} mm`; } }
          } else {
            let t = null, isLogo = false;
            if (p.logo && LOGO) { t = fitInto(svgPolys(LOGO), cu, zm, Math.min(len, 90), Math.min(W * 0.85, 16), true); isLogo = true; }
            else if ((p.brand || '').trim()) t = fitInto(textPolys(p.brand.trim(), 100), cu, zm, Math.min(len, 90), Math.min(W * 0.7, 9), true);
            if (t) { items.push({ evenOdd: isLogo, polys: t.polys }); labelInfo += (labelInfo ? ' · ' : '') + `${isLogo ? 'Logo' : 'Brand'} ${t.along.toFixed(0)} × ${t.across.toFixed(0)} mm`; }
          }
        }
        for (const it of items) {
          const ps = Array.isArray(it) ? it : it.polys;
          const cs = K(it.evenOdd ? CrossSection.evenOdd(ps) : new CrossSection(ps));
          if (cs.isEmpty()) continue;
          const tm = wrap(K(K(Manifold.extrude(cs, d + 0.6)).refineToLength(0.8)), ro - d);
          engraved.push(K(tm.asOriginal()));
        }
        if (engraved.length) solid = K(solid.subtract(K(Manifold.union(engraved))));
      } else warn.push('No room for the label beside the outlet hole, so it was left off.');
    }
    const engIDs = new Set(engraved.map(m => m.originalID()));

    // split into halves and build the hinge knuckles
    const big = 4 * ro + 60;
    const halfBox = sgn => K(K(Manifold.cube([big, big / 2, H + 10])).translate([-big / 2, sgn > 0 ? p.split / 2 : -big / 2 - p.split / 2, -5]));
    let A = K(solid.intersect(halfBox(1))), B = K(solid.intersect(halfBox(-1)));
    const L = hz1 - hz0; const n = Math.max(minK, Math.round(L / KN));
    const seg = L / n, g = p.kGap;
    for (let i = 0; i < n; i++) {
      const s0 = hz0 + i * seg, s1 = s0 + seg;
      const k0 = i > 0 ? s0 + g / 2 : s0, k1 = i < n - 1 ? s1 - g / 2 : s1;
      const cl0 = i > 0 ? s0 - g / 2 : s0 - 1, cl1 = i < n - 1 ? s1 + g / 2 : s1 + 1;
      const knuckle = K(K(Manifold.cylinder(k1 - k0, rk, rk, 40)).translate([xh, 0, k0]));
      const clear = K(K(Manifold.cylinder(cl1 - cl0, rk + 0.5, rk + 0.5, 40)).translate([xh, 0, cl0]));
      if (i % 2 === 0) { B = K(B.subtract(clear)); A = K(A.add(knuckle)); }
      else { A = K(A.subtract(clear)); B = K(B.add(knuckle)); }
    }
    const pin = K(K(Manifold.cylinder(H + 10, p.pinD / 2, p.pinD / 2, 24)).translate([xh, 0, -5]));
    A = K(A.subtract(pin)); B = K(B.subtract(pin));

    const parts = [['Half A (label side)', A], ['Half B (logo side)', B]].map(([name, m]) => {
      const mesh = m.getMesh(); const np = mesh.numProp;
      const v = new Float32Array(mesh.vertProperties.length / np * 3);
      for (let i = 0, j = 0; i < mesh.vertProperties.length; i += np, j += 3) { v[j] = mesh.vertProperties[i]; v[j + 1] = mesh.vertProperties[i + 1]; v[j + 2] = mesh.vertProperties[i + 2]; }
      const nt = mesh.triVerts.length / 3, eng = new Uint8Array(nt);
      if (mesh.runIndex && mesh.runOriginalID) for (let r = 0; r < mesh.runOriginalID.length; r++) if (engIDs.has(mesh.runOriginalID[r])) for (let t = mesh.runIndex[r] / 3; t < mesh.runIndex[r + 1] / 3; t++) eng[t] = 1;
      return { name, mesh: { v, t: Uint32Array.from(mesh.triVerts), eng }, volume: m.volume(), area: m.surfaceArea(), genus: m.genus() };
    });
    for (const m of keep) { try { m.delete(); } catch (e) {} }

    const vol = parts.reduce((s, q) => s + q.volume, 0), area = parts.reduce((s, q) => s + q.area, 0);
    const shell = Math.min(vol, area * 0.9);
    const grams = (shell + 0.15 * (vol - shell)) * 1.24 / 1000;
    const dims = { x: ro - (xh - rk), y: 2 * ro, z: H };
    const fit = {};
    for (const [k, P] of Object.entries(PRINTERS)) {
      const lo2 = Math.min(dims.x, dims.y), hi2 = Math.max(dims.x, dims.y);
      fit[k] = dims.z <= P.z && hi2 <= Math.max(P.x, P.y) && lo2 <= Math.min(P.x, P.y);
    }
    const tooTall = H > MAX_H + 1e-6;
    return { parts, dims, H, flat, tooTall, maxH: MAX_H, spanA, spanB, zc, hole: { lo: holeLo, hi: holeHi, len: holeHi - holeLo, arc: 2 * phm * Rp },
      rb, ro, rho, Rp, rq, xh, rk, hinge: { z0: hz0, z1: hz1, n }, grams, vol, fit, warnings: warn, params: p, labelInfo };
  }
  function fmtDeg(a) { const r = Math.round(a * 2) / 2; return (r % 1 ? r.toFixed(1) : String(r)) + '°'; }

  // ---------- 3MF ----------
  const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return isNode ? new Uint8Array(Buffer.from(s, 'utf8')) : new TextEncoder().encode(s); }
  function zipStore(files) {
    const chunks = [], central = []; let off = 0;
    for (const f of files) {
      const name = utf8(f.name), data = f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      chunks.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const csize = central.reduce((a, c) => a + c.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    const all = chunks.concat(central, [new Uint8Array(e.buffer)]);
    const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0)); let q = 0; for (const c of all) { out.set(c, q); q += c.length; }
    return out;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function to3MF(res, title) {
    let objs = '';
    res.parts.forEach((part, i) => {
      const V = part.mesh.v, T = part.mesh.t; const vs = [], ts = [];
      for (let k = 0; k < V.length; k += 3) vs.push(`<vertex x="${V[k].toFixed(4)}" y="${V[k + 1].toFixed(4)}" z="${V[k + 2].toFixed(4)}"/>`);
      for (let k = 0; k < T.length; k += 3) ts.push(`<triangle v1="${T[k]}" v2="${T[k + 1]}" v3="${T[k + 2]}"/>`);
      objs += `<object id="${i + 2}" name="${esc(part.name)}" type="model" pid="1" pindex="0"><mesh><vertices>${vs.join('')}</vertices><triangles>${ts.join('')}</triangles></mesh></object>`;
    });
    const aid = res.parts.length + 2;
    objs += `<object id="${aid}" name="${esc(title)}" type="model"><components>${res.parts.map((q, i) => `<component objectid="${i + 2}"/>`).join('')}</components></object>`;
    const model = `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">${esc(title)}</metadata><metadata name="Application">Layer3D three-cope jig generator</metadata><resources><basematerials id="1"><base name="PLA" displaycolor="#FF7A00FF"/></basematerials>${objs}</resources><build><item objectid="${aid}"/></build></model>`;
    const ct = `<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`;
    const rels = `<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
    return zipStore([{ name: '[Content_Types].xml', data: utf8(ct) }, { name: '_rels/.rels', data: utf8(rels) }, { name: '3D/3dmodel.model', data: utf8(model) }]);
  }

    // inches to a fraction label to the nearest 1/16: 3.5 -> 3-1/2, 0.84 -> 13/16
  function frac(inches) {
    const n = Math.round(inches * 16); const w = Math.floor(n / 16); let r = n % 16, den = 16;
    while (r && r % 2 === 0) { r /= 2; den /= 2; }
    return r ? (w ? `${w}-${r}/${den}` : `${r}/${den}`) : String(w);
  }
    // header list: OD is all that matters there, so NPS appears once without a schedule
  const HEADER_SIZES = SIZES.filter(([g]) => g !== 'NPS pipe, Sch 80').map(([g, list]) => g === 'NPS pipe, Sch 40' ? ['NPS pipe', list.map(([n, od, w, t]) => [n.replace(' Sch 40', ''), od, w, t])] : [g, list]);
  // inches to a fraction label to the nearest 1/16: 3.5 -> 3-1/2, 0.84 -> 13/16
  function frac(inches) {
    const n = Math.round(inches * 16); const w = Math.floor(n / 16); let r = n % 16, den = 16;
    while (r && r % 2 === 0) { r /= 2; den /= 2; }
    return r ? (w ? `${w}-${r}/${den}` : `${r}/${den}`) : String(w);
  }
  const api = { generate, to3MF, copeZ, holeW, frac, fmtDeg, SIZES, PRINTERS, DEF, IN, MAX_H };
  if (isNode) module.exports = api; else root.MultiCopeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
