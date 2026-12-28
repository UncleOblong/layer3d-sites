/* Layer3D jigs: customer price from Kody's quote-calculator formula. Shared by the customer pages and the checkout function.
   Browser: window.L3DPrice. Node: require('./price.js'). Returns cents. Change RATES here only; both pages and the server read it. */
(function (root) {
  'use strict';
  const RATES = {
    filPerKg: 25, waste: 0.08,          // filament $/kg, waste/purge
    printerPerHr: 5, gramsPerHr: 25,    // printer rate and the speed the internal tools use for time
    kWhPrice: 0.155, kW: 0.15,          // electricity
    procMin: 10, procPerHr: 40,         // processing minutes per piece and rate
    overhead: 0.05, margin: 0.0,        // margin: ask Kody (default 0 like the calculator)
    round: 0.25, pst: 0.06              // round each piece to $0.25; PST only for Saskatchewan buyers, like the hook page
  };
  // price of one piece, in cents, rounded up to the step
  function pieceCents(grams, r) {
    r = Object.assign({}, RATES, r || {});
    const hours = 6 / 60 + grams / r.gramsPerHr;
    const direct = grams * (1 + r.waste) / 1000 * r.filPerKg + hours * r.printerPerHr + hours * r.kWhPrice * r.kW + r.procMin / 60 * r.procPerHr;
    const pre = direct * (1 + r.overhead) * (1 + r.margin);
    return Math.round(Math.ceil(pre / r.round - 1e-9) * r.round * 100);
  }
  // Kody's cope tool prices (2026-12-28, the Square store column): pipe OD in inches, grams of the plain 90° tool, cents.
  const COPE = [[1.315, 25, 1500], [1.660, 31, 1600], [1.900, 35, 1750], [2.375, 45, 1950], [2.875, 55, 2150],
    [3.500, 70, 2450], [4.000, 82, 2800], [4.500, 95, 3150], [5.563, 126, 3750], [6.625, 160, 4600]];
  // cope tool: Kody's price for the pipe size (in between: straight line). An angled or taller tool more than 5% over the plain
  // tool's weight adds the formula's cost for the extra; pipe outside his sizes moves from the nearest end by the formula.
  function copeCents(grams, od) {
    const step = RATES.round * 100, up = c => Math.ceil(c / step - 1e-6) * step;
    const lo = COPE[0], hi = COPE[COPE.length - 1], end = od < lo[0] - 0.001 ? lo : od > hi[0] + 0.001 ? hi : null;
    if (end) return up(Math.max(end === hi ? hi[2] : 0, end[2] + pieceCents(grams) - pieceCents(end[1]))); // bigger pipe never costs less than 6"
    let i = 1; while (i < COPE.length - 1 && od > COPE[i][0]) i++;
    const a = COPE[i - 1], b = COPE[i], t = Math.min(1, Math.max(0, (od - a[0]) / (b[0] - a[0])));
    const ref = (a[1] + t * (b[1] - a[1])) * 1.05, base = a[2] + t * (b[2] - a[2]);
    return up(base + Math.max(0, pieceCents(grams) - pieceCents(ref)));
  }
  // three-cope jig: priced by its model weight on the same scale as Kody's cope prices (2026-12-27); past either end, the formula's cost
  function threeCents(grams) {
    const step = RATES.round * 100, up = c => Math.ceil(c / step - 1e-6) * step;
    const lo = COPE[0], hi = COPE[COPE.length - 1], end = grams < lo[1] ? lo : grams > hi[1] ? hi : null;
    if (end) return up(end[2] + pieceCents(grams) - pieceCents(end[1]));
    let i = 1; while (i < COPE.length - 1 && grams > COPE[i][1]) i++;
    const a = COPE[i - 1], b = COPE[i];
    return up(a[2] + (grams - a[1]) / (b[1] - a[1]) * (b[2] - a[2]));
  }
  // PST in cents on the goods, half cents to the even cent like Square
  const pstCents = goods => { const x = Math.round(goods * RATES.pst * 100), f = Math.floor(x / 100), r = x % 100; return r > 50 || (r === 50 && f % 2) ? f + 1 : f; };
  // order total in cents: pieces + shipping (null = quote later). PST when sk, on the pieces only: separately listed shipping isn't taxable (Sask. IN 2023-04)
  function orderCents({ grams, copeOD, qty, shipCents, sk }) {
    const n = Math.max(1, Math.round(qty || 1)), each = copeOD ? copeCents(grams, copeOD) : threeCents(grams); // copeOD (in) for the cope tool only
    const goods = each * n, ship = shipCents || 0, pst = sk ? pstCents(goods) : 0;
    return { each, goods, ship: shipCents, pst, total: goods + ship + pst };
  }
  const api = { RATES, pieceCents, copeCents, threeCents, orderCents };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.L3DPrice = api;
})(typeof window !== 'undefined' ? window : globalThis);
