# Layer3D order sites: status

Last updated 10 December 2026. The sites are parked until real orders and testing show what they need.

## What's built

Two order pages for Layer3D (Estevan, SK). Customers pick their options, see a live price, and pay by card through Square.

| | Desk pumpjack | Headrest hook |
|---|---|---|
| Live site | https://layer3d-pumpjacks.netlify.app | https://layer3d-hooks.netlify.app |
| Repo folder | `pumpjacks/` | `hooks/` |
| Netlify form | `pumpjack-order` | `hook-order` |
| Order number | `PJ-yymmdd-XXXX` | `HK-yymmdd-XXXX` |
| Preview on claude.ai | "Build Your Pumpjack" artifact | "Build Your Hook" artifact |

Each page has:

- A live preview with colour choices, custom text and logo upload, a gallery of past builds, and an order ticket with the running total.
- **Netlify Forms** order capture. The order details, the customer's logo file and (pumpjack only) an auto-generated nameplate SVG go to the Netlify form. The nameplate text is turned into outlines in the browser with `js/opentype.min.js` and `fonts/bc800.woff` (Barlow Condensed 800), so it cuts cleanly.
- **Square checkout** through a Netlify Function (`netlify/functions/checkout/`). It recalculates the price on the server, so a customer can't change it in the browser, and creates a Square payment link. Square takes the card and emails the receipt. After paying, the customer returns to the page and sees an "Order paid" recap with their order number.
- 6% Saskatchewan PST is added when the customer ticks "Saskatchewan address". PST is charged on goods plus shipping. It uses the PST tax in the Square catalog (`OGHSATTL3Y53BLOX2F4XO2HM`) at the Estevan location (`L24AGQBW9RBHA`). The GST tax in Square exists but is turned off.

### Prices (CAD, before PST)

Pumpjack: $125 assembled with motor, $115 assembled without motor, $85 flat pack. $40 one-time logo design. Shipping $30 for 1, $35 for up to 3, $40 for up to 5, quoted above 5. The base is always grey (colour on request).

Hook: $10.60 each, plus $0.50 for text, $1.00 for a logo, $0.50 per extra colour. $50 one-time logo design. Shipping $25 up to 12, $30 up to 20, $35 up to 40, $40 up to 75, quoted above 75.

The logo design charge is skipped when the customer ticks that they've ordered with this logo before.

### Licence note

The pumpjack is the "Oil City Memory" pumping unit by 小厮工作室 on MakerWorld, printed under the designer's commercial licence. The page footer credits the designer. Never put the model file or a 3D viewer of it on the site.

## Where the current files are

- **The GitHub repo `UncleOblong/layer3d-sites`, branch `main`, is the source of truth.** Both Netlify sites build from it.
- The claude.ai artifacts are previews only. They are older than the repo, link to each other on claude.ai, and send orders by email instead of Square. Customers should be given the Netlify links.
- The project's files folder keeps only this note. The old zips and page copies were removed on 10 December 2026.

## How to use it

- **Orders:** each order shows up in Netlify (site → Forms) and, if it was paid, in Square (Orders / Transactions) with the same order number. Netlify emails a notification if that is turned on under the form's notification settings.
- **Customers who don't finish paying** still appear in Netlify Forms, because the form is sent before Square checkout opens. Check that a form entry has a matching Square payment before you print.
- **If checkout isn't working** (for example the Square token is missing or expired), the page still sends the order and tells the customer a payment link will follow. Send one from Square by hand.
- **Shipping above the tiers** (more than 5 pumpjacks or 75 hooks) has no automatic checkout. The order comes in as a form entry and you quote shipping and send a payment link.
- **Health check:** opening `/.netlify/functions/checkout` on either site shows `"configured": true` when the Square token is set. It never shows the token.

## How to update it

1. Change the files in the repo and push (or merge) to `main`. Netlify builds and publishes both sites automatically. There are no more zips to drag in.
2. Commits must be authored as Kody's GitHub account (`UncleOblong`). Netlify's free plan skips builds from authors it doesn't recognise.
3. **The repo must stay public** (that is what lets those builds run) **and must never contain secrets.**
4. The Square token lives only in Netlify, as the environment variable `SQUARE_ACCESS_TOKEN` on each site (Site configuration → Environment variables). Optional variables: `SQUARE_LOCATION_ID`, `SQUARE_PST_TAX_ID`, and `SQUARE_ENV=sandbox` for testing with a sandbox token.
5. **Prices are written in two places on each site:** the page script (`const P=...` in `index.html`) and `netlify/functions/checkout/checkout.mjs` (in cents). Change both together, or the page total and the Square total will differ.
6. `netlify/functions/checkout/_common.mjs` is the same file in both folders. Keep the two copies identical.
7. Netlify only picks up a new or renamed form on a deploy made after form detection is turned on.

## Known problems and things to watch

- Prices are duplicated (page and function), so a one-sided edit gives a wrong total.
- An order whose customer abandons Square checkout looks like a normal form entry.
- The "Order paid" recap relies on the customer coming back in the same browser tab. If they don't, they still get Square's receipt, and nothing is lost.
- PST and "used this logo before" are ticked by the customer and aren't checked.
- Netlify Forms has free-plan limits on submissions and uploaded files. Worth a look if orders pick up: https://docs.netlify.com/manage/forms/usage-and-billing/
- The claude.ai previews are out of date compared with the live sites.

## Ideas for later

- Keep each site's prices in one shared file that both the page and the checkout function read.
- A Square webhook that marks the matching order as paid, so unpaid form entries stand out.
- A custom domain (for example under the Layer3D name) instead of the netlify.app addresses.
- A link to both builders from layer3dsask.square.site.
- Turn on GST in Square if Layer3D registers for it, and add it to both pages.
- Refresh or retire the claude.ai preview artifacts.
