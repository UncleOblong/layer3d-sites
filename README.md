# Layer3D order sites

Two static sites, each with a Netlify Function that opens Square checkout.

- `pumpjacks/`: deploy as the layer3d-pumpjacks Netlify site, base directory `pumpjacks`
- `hooks/`: deploy as the layer3d-hooks Netlify site, base directory `hooks`

Netlify environment variables (both sites):
- `SQUARE_ACCESS_TOKEN`: production access token from developer.squareup.com (required)
- `SQUARE_LOCATION_ID`: optional, defaults to the Layer3D Estevan location
- `SQUARE_PST_TAX_ID`: optional, defaults to the Saskatchewan PST tax in the Square catalog
- `SQUARE_ENV=sandbox`: optional, for testing with a sandbox token

Orders also post to Netlify Forms (`pumpjack-order`, `hook-order`). Prices live in each page's script and again in `netlify/functions/checkout/checkout.mjs`; change both together.
If the function isn't set up, the page still sends the order and tells the customer a payment link will follow.

This repo is public because Netlify's free plan won't build private repos from commits it doesn't recognise. Keep secrets (like the Square token) in Netlify environment variables, never in the repo.

See [STATUS.md](STATUS.md) for what is built, how to update it, known problems and ideas for later.
