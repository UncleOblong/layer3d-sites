# Layer3D order sites

Static sites, each with a Netlify Function that opens Square checkout.

- `pumpjacks/`: deploy as the layer3d-pumpjacks Netlify site, base directory `pumpjacks`
- `hooks/`: deploy as the layer3d-hooks Netlify site, base directory `hooks`
- `jigs/`: pipe marking jigs (cope tool at `/cope/`, three-cope jig at `/three-cope/`), one Netlify site, base directory `jigs`

Netlify environment variables (both sites):
- `SQUARE_ACCESS_TOKEN`: production access token from developer.squareup.com (required)
- `SQUARE_LOCATION_ID`: optional, defaults to the Layer3D Estevan location
- `SQUARE_PST_TAX_ID`: optional, defaults to the Saskatchewan PST tax in the Square catalog
- `SQUARE_ENV=sandbox`: optional, for testing with a sandbox token

Orders also post to Netlify Forms (`pumpjack-order`, `hook-order`, `jig-order` with the 3MF attached). Prices live in each page's script and again in `netlify/functions/checkout/checkout.mjs`; change both together.
If the function isn't set up, the page still sends the order and tells the customer a payment link will follow.

This repo is public because Netlify's free plan won't build private repos from commits it doesn't recognise. Keep secrets (like the Square token) in Netlify environment variables, never in the repo.

## jigs/

The jig pages and the checkout function share one geometry core per product in `jigs/lib/` (`copegen.js`, `multicope.js`), plus `price.js` and `shipping.js`.
The function rebuilds each ordered part with manifold-3d (npm, `jigs/package.json`) and prices it itself; it refuses if the page showed a different total.
Don't edit these pages or cores here by hand: they're generated from Layer3D's internal generators (sync script kept with them) so the internal and customer versions always match.
Shipping is Canada Post flat-rate boxes: $25 XS, $30 S, $35 M, $40 L.
