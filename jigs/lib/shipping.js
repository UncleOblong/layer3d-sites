/* Layer3D jigs: Canada Post flat-rate shipping estimate. Shared by the customer pages and the checkout function.
   Browser: window.L3DShip. Node: require('./shipping.js'). Dimensions in mm, prices in cents. */
(function (root) {
  'use strict';
  // Canada Post flat-rate boxes (canadapost.ca, Dec 2026), treated as inside sizes; cents = what Layer3D charges
  const BOXES = [
    { id: 'XS', name: 'Extra small box', mm: [225, 155, 76], cents: 2500 },
    { id: 'S', name: 'Small box', mm: [320, 240, 80], cents: 3000 },
    { id: 'M', name: 'Medium box', mm: [379, 260, 120], cents: 3500 },
    { id: 'L', name: 'Large box', mm: [403, 298, 187], cents: 4000 }
  ];
  const PAD = 5; // mm of packing room on each side
  const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  // how many pieces of size dims fit in a box, best simple grid over the 6 orientations
  function perBox(dims, box) {
    const d = dims.map(v => v + 2 * PAD); let best = 0;
    for (const p of PERMS) best = Math.max(best, Math.floor(box.mm[0] / d[p[0]]) * Math.floor(box.mm[1] / d[p[1]]) * Math.floor(box.mm[2] / d[p[2]]));
    return best;
  }
  // cheapest mix of boxes for qty pieces. Returns {cents, boxes:[{id,name,count}]} or {quote:true} when one piece won't fit the large box.
  function estimate(dims, qty) {
    const n = Math.max(1, Math.round(qty || 1));
    const cap = BOXES.map(b => perBox(dims, b));
    if (!cap.some(c => c > 0)) return { quote: true, cents: null, boxes: [] };
    const cost = [0], pick = [null];
    for (let i = 1; i <= n; i++) {
      cost[i] = Infinity;
      BOXES.forEach((b, k) => { if (!cap[k]) return; const c = b.cents + cost[Math.max(0, i - cap[k])]; if (c < cost[i]) { cost[i] = c; pick[i] = k; } });
    }
    const count = {}; for (let i = n; i > 0; i = Math.max(0, i - cap[pick[i]])) count[pick[i]] = (count[pick[i]] || 0) + 1;
    return { quote: false, cents: cost[n], boxes: Object.entries(count).map(([k, c]) => ({ id: BOXES[k].id, name: BOXES[k].name, count: c })) };
  }
  const api = { BOXES, PAD, perBox, estimate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.L3DShip = api;
})(typeof window !== 'undefined' ? window : globalThis);
