/* Layer3D jigs: shared order flow for the customer pages (cope tool, three-cope jig). Browser global L3DOrder.
   submit({product, params, qty, ship:'ship'|'pickup', sk, name, email, summary, filename, file, total?})
     1. asks the checkout function for a Square payment link; it rebuilds the part from params and prices it itself
        (a 409 means the order can't go through online: too big, shipping needs a quote, or the price moved);
     2. sends the order to Netlify Forms ("jig-order") with the 3MF attached, re-zipped with deflate so it's ~5x smaller;
     3. goes to Square; if checkout isn't set up (or Square fails) the order still reaches Kody and the customer
        is told a payment link will follow.
   Coming back from Square (?paid=REF) shows the paid thank-you on whichever page loads this file. */
(function () {
  'use strict';
  const FN = '/.netlify/functions/checkout', FORM = 'jig-order', STORE = 'l3dOrder';
  const PREFIX = { cope: 'CT', 'three-cope': 'TC' };
  const money = c => '$' + (c / 100).toFixed(2);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function newRef(product) {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return (PREFIX[product] || 'JG') + '-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' +
      Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  // ---- re-zip a stored (uncompressed) 3MF with deflate; falls back to the original if the browser can't ----
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function deflateRaw(u8) {
    const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function compress3MF(zip) {
    if (typeof CompressionStream === 'undefined') return zip;
    try {
      const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength), files = [];
      let o = 0;
      while (o + 30 <= zip.length && dv.getUint32(o, true) === 0x04034b50) {
        const method = dv.getUint16(o + 8, true), csize = dv.getUint32(o + 18, true), nlen = dv.getUint16(o + 26, true), xlen = dv.getUint16(o + 28, true);
        if (method !== 0) return zip; // already compressed
        const name = zip.subarray(o + 30, o + 30 + nlen), data = zip.subarray(o + 30 + nlen + xlen, o + 30 + nlen + xlen + csize);
        files.push({ name, data, crc: crc32(data), z: await deflateRaw(data) });
        o += 30 + nlen + xlen + csize;
      }
      if (!files.length) return zip;
      const parts = [], central = []; let off = 0;
      for (const f of files) {
        const h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 8, true);
        h.setUint16(12, 0x21, true); h.setUint32(14, f.crc, true); h.setUint32(18, f.z.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, f.name.length, true);
        parts.push(new Uint8Array(h.buffer), f.name, f.z);
        const c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 8, true);
        c.setUint16(14, 0x21, true); c.setUint32(16, f.crc, true); c.setUint32(20, f.z.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, f.name.length, true); c.setUint32(42, off, true);
        central.push(new Uint8Array(c.buffer), f.name);
        off += 30 + f.name.length + f.z.length;
      }
      const csz = central.reduce((a, c) => a + c.length, 0), e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
      const all = parts.concat(central, [new Uint8Array(e.buffer)]), out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
      let q = 0; for (const c of all) { out.set(c, q); q += c.length; }
      return out;
    } catch (err) { return zip; }
  }

  // ---- thank-you card (paid, or "payment link will follow") ----
  function showThanks(rec, paid) {
    let box = document.getElementById('l3dThanks');
    if (!box) {
      box = document.createElement('div'); box.id = 'l3dThanks';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'l3dThanksH');
      box.style.cssText = 'position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;background:rgba(10,10,12,.55)';
      document.body.appendChild(box);
    }
    const first = String(rec.name || '').trim().split(/\s+/)[0] || 'there';
    const steps = paid
      ? `<li>Square has emailed your receipt to <b>${esc(rec.email)}</b>.</li><li>We print your ${esc(rec.what || 'jig')} to the exact settings you picked.</li><li>Then it's ready to pick up in Estevan or we ship it to you, and we'll email you when it's on the way.</li>`
      : `<li>Your order and settings reached us.</li><li>We'll email a Square payment link to <b>${esc(rec.email)}</b>${rec.total ? ' for ' + esc(money(rec.total)) : ''}.</li><li>Once it's paid, we print it and ship it or have it ready to pick up in Estevan.</li>`;
    box.innerHTML = `<div style="background:var(--card,#fff);color:var(--ink,#222);border:1px solid var(--line,#ddd);border-radius:14px;padding:22px;max-width:520px;width:100%;font:15px/1.5 Inter,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <h2 id="l3dThanksH" style="margin:0 0 6px;font-size:24px">Thanks, ${esc(first)}! ${paid ? 'Your order is paid.' : 'Your order is in.'}</h2>
      <p style="margin:0 0 12px">Order number <b style="white-space:nowrap">${esc(rec.ref)}</b>${paid && rec.total ? ` · ${esc(money(rec.total))}` : ''}. Keep it handy if you get in touch.</p>
      <ol style="padding-left:20px;margin:0 0 12px;display:grid;gap:6px">${steps}</ol>
      <p style="margin:0 0 16px;color:var(--muted,#666);font-size:14px">Questions? Email layer3dsask@gmail.com and mention your order number.</p>
      <button type="button" id="l3dThanksX" style="font:600 15px Inter,system-ui,sans-serif;border-radius:10px;padding:11px 18px;min-height:44px;cursor:pointer;border:1px solid var(--accent,#ff7a00);background:var(--accent,#ff7a00);color:var(--accent-ink,#1b1206)">Done</button></div>`;
    const x = document.getElementById('l3dThanksX'); x.onclick = () => box.remove(); x.focus();
  }

  async function postJSON(url, body) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      let d = {}; try { d = await r.json(); } catch (e) {}
      return { status: r.status, d };
    } catch (e) { return { status: 0, d: {} }; }
  }

  async function submit(o) {
    const sk = !!o.sk || o.ship === 'pickup'; // pickup always has PST
    const ref = newRef(o.product), qty = Math.max(1, Math.round(+o.qty || 1));
    const what = o.product === 'cope' ? 'cope marking tool' : o.product === 'three-cope' ? 'three-cope jig' : 'jig';
    // 1. price check and Square link (server recomputes everything from params)
    const { status, d } = await postJSON(FN, { product: o.product, params: o.params, qty, ship: o.ship, sk, ref,
      name: o.name, email: o.email, summary: o.summary, total: o.total, back: location.pathname });
    if (status === 409 || status === 400) {
      if (d.error === 'price' && d.total) throw new Error(`the price on our side is ${money(d.total)}. Refresh the page and try again`);
      throw new Error(d.message || 'this one can’t be ordered online, please contact us');
    }
    const total = d.total || o.total || 0;
    // 2. the order and its 3MF to Kody (Netlify Forms emails it)
    const fd = new FormData();
    fd.append('form-name', FORM); fd.append('bot-field', '');
    fd.append('order_ref', ref); fd.append('product', o.product); fd.append('name', o.name); fd.append('email', o.email);
    fd.append('qty', String(qty)); fd.append('delivery', o.ship === 'pickup' ? 'Pickup in Estevan' : 'Ship (Canada Post flat rate)');
    fd.append('sk', sk ? 'Saskatchewan (PST)' : 'No'); fd.append('total', total ? money(total) : 'not priced');
    fd.append('payment', d.url ? 'Square checkout opened' : 'Not paid online: send a payment link');
    fd.append('summary', o.summary || ''); fd.append('params', JSON.stringify(o.params));
    if (o.file) {
      const z = await compress3MF(o.file instanceof Uint8Array ? o.file : new Uint8Array(o.file));
      fd.append('file', new Blob([z], { type: 'model/3mf' }), (o.filename || 'jig.3mf').replace(/\.3mf$/i, '') + '_' + ref + '.3mf');
    }
    let r;
    try { r = await fetch('/', { method: 'POST', body: fd }); } catch (e) { throw new Error('the order didn’t send (no connection?). Please try again'); }
    if (!r.ok) throw new Error('the order didn’t send (' + r.status + '). Please try again');
    const rec = { ref, name: o.name, email: o.email, total, what };
    // 3. pay, or tell them a link will follow
    if (d.url) {
      try { sessionStorage.setItem(STORE, JSON.stringify(rec)); } catch (e) {}
      location.href = d.url;
      return { ref, url: d.url };
    }
    showThanks(rec, false);
    return { ref, url: null };
  }

  // back from Square checkout
  function back() {
    const qs = new URLSearchParams(location.search), paid = qs.get('paid');
    if (!paid) return;
    let rec = null; try { rec = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) {}
    if (rec && rec.ref === paid) { try { sessionStorage.removeItem(STORE); } catch (e) {} setTimeout(() => showThanks(rec, true), 300); }
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', back); else back();

  window.L3DOrder = { submit, compress3MF, showThanks };
})();
