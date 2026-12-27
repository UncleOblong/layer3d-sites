/* Layer3D jigs: customer price from Kody's quote-calculator formula. Shared by the customer pages and the checkout function.
   Browser: window.L3DPrice. Node: require('./price.js'). Returns cents. Change RATES here only; both pages and the server read it. */
(function (root) {
  'use strict';
  const RATES = {
    filPerKg: 30, waste: 0.08,          // filament $/kg, waste/purge
    printerPerHr: 3, gramsPerHr: 25,    // printer rate and the speed the internal tools use for time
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
  // PST in cents on the goods, half cents to the even cent like Square
  const pstCents = goods => { const x = Math.round(goods * RATES.pst * 100), f = Math.floor(x / 100), r = x % 100; return r > 50 || (r === 50 && f % 2) ? f + 1 : f; };
  // order total in cents: pieces + shipping (null = quote later). PST when sk, on the pieces only: separately listed shipping isn't taxable (Sask. IN 2023-04)
  function orderCents({ grams, qty, shipCents, sk }) {
    const n = Math.max(1, Math.round(qty || 1)), each = pieceCents(grams);
    const goods = each * n, ship = shipCents || 0, pst = sk ? pstCents(goods) : 0;
    return { each, goods, ship: shipCents, pst, total: goods + ship + pst };
  }
  const api = { RATES, pieceCents, orderCents };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.L3DPrice = api;
})(typeof window !== 'undefined' ? window : globalThis);
