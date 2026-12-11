/* Layer3D pipe cope marking tool: geometry (manifold-3d), text (opentype + Inter) and 3MF export.
   Browser: globals opentype, PLATE_FONTS; pass the initialised manifold module to generate().
   Node: require('./copegen.js') and pass the module the same way. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const opentype = root.opentype || (isNode && require('./opentype.min.js'));
  const FONTS_B64 = root.PLATE_FONTS || (isNode && (require('./fonts.js'), root.PLATE_FONTS));
  const LOGO = root.LAYER3D_LOGO || (isNode && (require('./logo.js'), root.LAYER3D_LOGO));
  const IN = 25.4;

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
    bOD: 3.5 * IN, bWall: 0.254 * IN, hOD: 3.5 * IN, angle: 90, ref: 'id',
    clear: 0.95, wall: 3.3, baseH: 32, minSleeve: 25, corner: 6,
    notchW: 4.5, notchH: 3.2, split: 0.5, pinD: 2.0, kGap: 0.4,
    magnets: true, magD: 6, magT: 2, magFit: 0.2,
    label: true, logo: true, labB: '3-1/2"', noteB: '9.3#', labH: '3-1/2"', noteH: '9.3#', labA: '90°', brand: 'LAYER3D', depth: 0.6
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

  // block label: sizes on top ("3½" - 3½""), the schedule or weight small under each size, the angle below
  function composeLabel(p, wmax, hmax, cy) {
    const lb = (p.labB || '').trim(), lh = (p.labH || '').trim(), nb = (p.noteB || '').trim(), nh = (p.noteH || '').trim(), la = (p.labA || '').trim();
    const parts = []; const place = (polys, dx, dy) => parts.push(...polys.map(r => r.map(([x, y]) => [x + dx, y + dy])));
    // centre of the number itself, leaving out a trailing inch mark, measured from the left edge of the whole size
    const numMid = (t, b) => { const core = t.replace(/["\u2033]+\s*$/, ''); if (core === t || !core) return b.w / 2; const bc = w(textPolys(core, 100)); return (bc.x0 - b.x0) + bc.w / 2; };
    const w = t => { const b = bbox(t); return isFinite(b.w) ? b : { x0: 0, x1: 0, w: 0, y0: 0, y1: 0, h: 0 }; };
    let y = 0, top = 72;
    if (lb || lh) {
      const B = textPolys(lb, 100), H = textPolys(lh, 100), S = textPolys('-', 100);
      const bB = w(B), bH = w(H), bS = w(S);
      const nwB = nb ? w(textPolys(nb, 44)).w : 0, nwH = nh ? w(textPolys(nh, 44)).w : 0;
      // widen the gap around the dash so the two notes never run into each other
      const need = (nwB + nwH) / 2 + 24, have = (bB.w - numMid(lb, bB)) + 44 + bS.w + numMid(lh, bH);
      const gap = 22 + (lh && need > have ? (need - have) / 2 : 0);
      const total = bB.w + (lh ? gap + bS.w + gap + bH.w : 0);
      let x = -total / 2;
      place(B, x - bB.x0, 0); const cB = x + numMid(lb, bB); x += bB.w;
      let cH = null;
      if (lh) { x += gap; place(S, x - bS.x0, 0); x += bS.w + gap; place(H, x - bH.x0, 0); cH = x + numMid(lh, bH); }
      if (nb || nh) {
        y = -64;
        for (const [t, c] of [[nb, cB], [nh, cH]]) { if (!t || c === null) continue; const N = textPolys(t, 44), bN = w(N); place(N, c - bN.x0 - bN.w / 2, y); }
        y -= 22;
      } else y = -22;
    } else top = 58;
    if (la) { const A = textPolys(la, 80), bA = w(A); y -= 58; place(A, -bA.x0 - bA.w / 2, y); }
    if (!parts.length) return [];
    const b = bbox(parts), sc = Math.min(wmax / b.w, hmax / b.h);
    return parts.map(r => r.map(([x, yy]) => [(x - (b.x0 + b.w / 2)) * sc, cy + (yy - (b.y0 + b.h / 2)) * sc]));
  }

  // ---------- cope curve ----------
  // Branch axis = z. Header axis lies in the x-z plane at `angle` to the branch (90 = tee) and runs
  // through the hinge (-x) and the split (+x). rho = branch radius the curve is taken at (ID by default),
  // R = header outside radius. Returns the header's near-surface height at polar angle th.
  function copeZ(th, rho, R, a) {
    const x = rho * Math.cos(th), y = rho * Math.sin(th);
    return (x * Math.cos(a) - Math.sqrt(Math.max(0, R * R - y * y))) / Math.sin(a);
  }

  function generate(M, opts) {
    const p = Object.assign({}, DEF, opts || {});
    const { Manifold, CrossSection } = M;
    const warn = [];
    const rb = p.bOD / 2 + p.clear, ro = rb + p.wall, sq = ro + 0.5;
    const rho = p.ref === 'od' ? p.bOD / 2 : p.bOD / 2 - p.bWall;
    const R = p.hOD / 2, a = Math.max(1, Math.min(90, p.angle)) * Math.PI / 180;
    if (rho <= 0) throw new Error('The wall is thicker than the pipe radius.');
    if (rho > R + 1e-6) throw new Error('The branch ' + (p.ref === 'od' ? 'OD' : 'ID') + ' is bigger than the header OD, so it can\'t sit on the header. Pick a bigger header or a smaller branch.');
    const N = Math.max(160, Math.min(720, Math.round(2 * Math.PI * ro / 1.2 / 8) * 8));
    // curve samples
    let zmin = Infinity, zmax = -Infinity;
    for (let i = 0; i < 2048; i++) { const z = copeZ(i / 2048 * 2 * Math.PI, rho, R, a); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    const span = zmax - zmin, z0top = p.baseH + p.minSleeve;
    const top = th => z0top + copeZ(th, rho, R, a) - zmin;
    const H = z0top + span;

    const keep = [];
    const K = m => (keep.push(m), m);
    // sleeve: annulus whose top follows the cope; inner edge sits inside the bore so the bore cut trims it
    const ann = K(K(CrossSection.circle(ro, N)).subtract(K(CrossSection.circle(Math.max(1, rb - 1.5), N))));
    let sleeve = K(K(Manifold.extrude(ann, 1)).warp(v => { const t = top(Math.atan2(v[1], v[0])); v[2] = v[2] * t; }));
    // leveling block: square with three square-ish corners, the hinge-side (-x, +y) corner rounded like the original
    const c = sq - p.corner;
    const corners = [[c, c], [c, -c], [-c, -c]].map(([x, y]) => K(K(CrossSection.circle(p.corner, 48)).translate([x, y])));
    const base2d = K(CrossSection.hull([...corners, K(CrossSection.circle(ro, N))]));
    const base = K(Manifold.extrude(base2d, p.baseH));
    // hinge
    const rk = p.pinD / 2 + 1.6, xh = -(ro + rk + 0.5);
    const hz0 = 5, hz1 = Math.max(hz0 + 20, top(Math.PI) - 10);
    // knuckle web flares into the ring along the outer common tangents of the knuckle and the sleeve
    const D = -xh, phi = Math.acos(Math.min(1, (ro - rk) / D)) + 0.04, arc = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI - phi + 2 * phi * i / 24; arc.push([(ro - 0.05) * Math.cos(a), (ro - 0.05) * Math.sin(a)]); }
    const web2d = K(CrossSection.hull([K(K(CrossSection.circle(rk, 40)).translate([xh, 0])), K(new CrossSection([arc]))]));
    const boss = K(K(Manifold.extrude(web2d, hz1 - hz0)).translate([0, 0, hz0]));
    let solid = K(Manifold.union([sleeve, base, boss]));
    // bore
    solid = K(solid.subtract(K(K(Manifold.cylinder(H + 4, rb, rb, N)).translate([0, 0, -2]))));
    // 45 degree notches across the bottom
    const nlen = sq * 0.9;
    for (let k = 0; k < 8; k++) {
      const n = K(K(K(Manifold.cube([nlen, p.notchW, p.notchH + 1])).translate([rb - 2, -p.notchW / 2, -1])).rotate([0, 0, k * 45]));
      solid = K(solid.subtract(n));
    }
    // magnet pockets in the bore at the three square corners
    if (p.magnets && p.magD > 0 && p.magT > 0) {
      const mr = (p.magD + p.magFit) / 2, md = p.magT + p.magFit;
      if (mr * 2 > p.baseH - p.notchH - 2) warn.push('Magnet pockets are taller than the leveling block allows.');
      for (const ang of [45, -45, -135]) {
        const cyl = K(K(K(K(Manifold.cylinder(md + 1, mr, mr, 40)).rotate([0, 90, 0])).translate([rb - 1, 0, p.baseH / 2])).rotate([0, 0, ang]));
        solid = K(solid.subtract(cyl));
      }
    }
    // engraving: size label on the front face of the block, brand on the sleeve above it
    let labelInfo = '';
    if (p.label) {
      const d = p.depth, zlo = p.notchH + 2, zhi = p.baseH - 2.5, wmax = 2 * c - 6;
      const polys = composeLabel(p, wmax, zhi - zlo, (zlo + zhi) / 2);
      if (polys.length) {
        const txt = K(K(K(Manifold.extrude(K(new CrossSection(polys)), d + 1)).rotate([90, 0, 0])).translate([0, -sq + d, 0]));
        solid = K(solid.subtract(txt));
      }
      const brand = (p.brand || '').trim();
      const useLogo = p.logo && LOGO;
      if (useLogo || brand) {
        const avail = top(-Math.PI / 2) - p.baseH - 7; // room on the sleeve at the front
        const th = Math.min(useLogo ? 16 : 9, avail);
        if (th >= 4) {
          let t = null, wmaxArc = Math.PI * ro * (useLogo ? 0.55 : 0.45);
          if (useLogo) {
            const raw = svgPolys(LOGO), b = bbox(raw), sc = Math.min(wmaxArc / b.w, th / b.h);
            t = { polys: raw.map(r => r.map(([x, y]) => [(x - b.x0 - b.w / 2) * sc, (y - b.y0 - b.h / 2) * sc])), w: b.w * sc, h: b.h * sc, logo: true };
          } else t = fitText(brand, 0, 0, wmaxArc, th);
          if (t) {
            // shrink until the whole mark stays under the top edge
            const v0 = p.baseH + 3.5;
            for (let tries = 0; tries < 8; tries++) {
              const half = t.w / 2 / ro; let lowTop = Infinity;
              for (let i = 0; i <= 40; i++) lowTop = Math.min(lowTop, top(-Math.PI / 2 - half + 2 * half * i / 40));
              if (lowTop - v0 - 3 >= t.h) break;
              const f = Math.max(0.5, (lowTop - v0 - 3) / t.h) * 0.98;
              t = { polys: t.polys.map(r => r.map(([x, y]) => [x * f, y * f])), w: t.w * f, h: t.h * f, logo: t.logo };
            }
            if (t.h >= 4) {
              const shifted = t.polys.map(r => r.map(([x, y]) => [x, y + v0 + t.h / 2]));
              const cs = K(t.logo ? CrossSection.evenOdd(shifted) : new CrossSection(shifted));
              let tm = K(K(Manifold.extrude(cs, d + 0.6)).refineToLength(0.8));
              tm = K(tm.warp(v => { const phi = -Math.PI / 2 + v[0] / ro, r = ro - d + v[2]; const z = v[1]; v[0] = r * Math.cos(phi); v[1] = r * Math.sin(phi); v[2] = z; }));
              solid = K(solid.subtract(tm));
              labelInfo = (t.logo ? 'Logo ' : 'Brand ') + t.w.toFixed(0) + ' x ' + t.h.toFixed(0) + ' mm';
            }
          }
        }
      }
    }
    // split into halves and build the hinge knuckles
    const big = 4 * sq + 40;
    const halfBox = sgn => K(K(Manifold.cube([big, big / 2, H + 10])).translate([-big / 2, sgn > 0 ? p.split / 2 : -big / 2 - p.split / 2, -5]));
    let A = K(solid.intersect(halfBox(1))), B = K(solid.intersect(halfBox(-1)));
    const L = hz1 - hz0; let n = Math.max(3, Math.round(L / 6.6));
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

    const parts = [['Half A (hinge side up)', A], ['Half B (label side)', B]].map(([name, m]) => {
      const mesh = m.getMesh(); const np = mesh.numProp;
      const v = new Float32Array(mesh.vertProperties.length / np * 3);
      for (let i = 0, j = 0; i < mesh.vertProperties.length; i += np, j += 3) { v[j] = mesh.vertProperties[i]; v[j + 1] = mesh.vertProperties[i + 1]; v[j + 2] = mesh.vertProperties[i + 2]; }
      return { name, mesh: { v, t: Uint32Array.from(mesh.triVerts) }, volume: m.volume(), area: m.surfaceArea(), genus: m.genus() };
    });
    for (const m of keep) { try { m.delete(); } catch (e) {} }

    const vol = parts.reduce((s, q) => s + q.volume, 0), area = parts.reduce((s, q) => s + q.area, 0);
    const shell = Math.min(vol, area * 0.9);
    const grams = (shell + 0.15 * (vol - shell)) * 1.24 / 1000;
    const dims = { x: sq - (xh - rk), y: 2 * sq, z: H };
    const fit = {};
    for (const [k, P] of Object.entries(PRINTERS)) {
      const lo = Math.min(dims.x, dims.y), hi = Math.max(dims.x, dims.y);
      fit[k] = dims.z <= P.z && hi <= Math.max(P.x, P.y) && lo <= Math.min(P.x, P.y);
    }
    if (!fit.H2D) warn.push(`This one is ${dims.z.toFixed(0)} mm tall and ${dims.y.toFixed(0)} mm wide, which won't fit the H2D (350 × 320 × 325 mm). Raise the angle or shrink the sleeve or block.`);
    return { parts, dims, H, span, rb, ro, rho, R, sq, xh, rk, hinge: { z0: hz0, z1: hz1, n }, grams, vol, fit, warnings: warn, params: p, labelInfo };
  }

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
    const model = `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">${esc(title)}</metadata><metadata name="Application">Layer3D pipe cope tool generator</metadata><resources><basematerials id="1"><base name="PLA" displaycolor="#FF7A00FF"/></basematerials>${objs}</resources><build><item objectid="${aid}"/></build></model>`;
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
  const HEADER_SIZES = SIZES; // header gets the same list so its schedule shows on the label
  const api = { HEADER_SIZES, generate, to3MF, copeZ, frac, svgPolys, SIZES, PRINTERS, DEF, IN };
  if (isNode) module.exports = api; else root.CopeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
