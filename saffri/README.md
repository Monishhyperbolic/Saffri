# Saffri — invoice in any currency, get paid in crypto

**Build with CMC: API Hackathon · Track: Markets and Trading Tools**

Freelancers and small exporters paid in crypto hit two quiet problems:

1. **The client guesses the conversion.** "$1,500 in USDT" becomes a back-and-forth, and someone is always a bit short.
2. **Nobody knows what the payment was really worth.** Crypto lands days later at a different rate, so the freelancer can't tell what they actually earned in their own money.

Saffri fixes both with CoinMarketCap data:

- **Invoice in any of 90+ fiat currencies** (from CMC's `/v1/fiat/map`).
- **Payment-window risk: which coin protects you?** 30 days of CMC daily prices, in the invoice currency, show how much each coin typically moves (and the worst move) over the days until the invoice is due. Drag the slider from 1 to 30 days; the ranking, value range and "could move ₹X on this invoice" update instantly. Stablecoins also show their worst depeg in 30 days. One click to accept a coin from the ranking.
- **A signed payment link.** The client sees exactly how much USDT, USDC, BTC, ETH, SOL or BNB covers the total at the live CMC rate, rounded up, **locked for 15 minutes**, with a QR code and network warning.
- **Stablecoin peg check** before the client pays (warns if USDT/USDC is more than 0.5% off $1).
- **What you really earned.** Record what arrived and when; Saffri values it at that minute's price with CMC historical conversion and shows the gain or loss from rate moves, per currency, with CSV export.
- **Tamper-proof links.** The invoice lives inside the link, HMAC-signed on the server. Edit the amount or wallet and the page shows **Altered — do not pay** and hides the payment details.
- **No database, no accounts, never holds funds.** Payments go straight to the freelancer's wallet.

## CoinMarketCap API endpoints used

| Endpoint | Used for | File |
|---|---|---|
| `GET /v2/cryptocurrency/quotes/latest` | Live price of 6 coins in the invoice currency (one batched call), plus USD peg check for stablecoins | `api/rates.js` |
| `GET /v2/cryptocurrency/quotes/historical` | 30 days of daily prices for all 6 coins in the invoice currency (one batched call, cached 1h) + USD history for stablecoins → typical move, worst move and worst depeg over the payment window | `api/risk.js` |
| `GET /v2/tools/price-conversion` | With `time`: value of the coins received at the minute they arrived. Without: value now | `api/settle.js` |
| `GET /v1/fiat/map` | Every fiat currency CMC can price in, for the currency picker | `api/fiat.js` |

### Visible evidence of real API calls
Every API response includes an `evidence` array with the endpoint, parameters, HTTP status and CMC's own `status` block (`timestamp`, `error_code`, `credit_count`, `elapsed`). The UI shows it in two places:
- a **"Live from CoinMarketCap · Show call"** chip under every number that came from the API, and
- the **API calls** drawer (bottom-right on every page) listing every call in the session.

> Add a screenshot of the drawer and one raw response here before submitting.

## Run locally

```bash
npm install
cp .env.example .env      # add your CMC_API_KEY and an INVOICE_SECRET
npm run dev               # http://localhost:5173 — the /api routes run inside Vite
```

No key yet? Set `CMC_MOCK=1` in `.env` to use realistic offline data (labelled MOCK in the call log). Turn it off before recording the demo.

## Deploy to Vercel

1. Push this folder to a **public** GitHub repo (the `.gitignore` already keeps `.env` out — never commit your key).
2. In Vercel: **Add New → Project → Import** the repo. Framework preset: **Vite** (auto-detected).
3. **Settings → Environment Variables**, add:
   - `CMC_API_KEY` — your CoinMarketCap key
   - `INVOICE_SECRET` — a long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. Deploy. The `api/*.js` files become serverless functions; `vercel.json` sends every other path to the React app.

Changing `INVOICE_SECRET` later invalidates links already shared.

## Project structure

```
api/
  rates.js        live rates + peg check        → /v2/cryptocurrency/quotes/latest
  risk.js         30-day history for risk panel  → /v2/cryptocurrency/quotes/historical
  settle.js       value at receipt and now       → /v2/tools/price-conversion
  fiat.js         currency list                  → /v1/fiat/map
  sign.js         validate + sign an invoice link
  verify.js       check a link wasn't edited
  _lib/cmc.js     CMC client: key header, cache, evidence, errors
  _lib/token.js   invoice validation + HMAC signing
  _lib/mock.js    offline mock (CMC_MOCK=1 only)
src/
  pages/          Create, Pay, Dashboard, How
  components/     RiskPanel, Ticker, InvoicePaper, Evidence, CurrencySelect, motion (count-up, tilt, sparkline, petals), ui
  lib/            api client, risk math, formatting, local storage
```

## Credit use
One batched `quotes/latest` call per currency per 20 seconds (cached), plus one extra call for the USD peg when the invoice isn't in USD. `fiat/map` is cached for 24 hours. The risk panel's history call (~186 data points ≈ 2 credits) is cached for an hour per currency. The live price ticker reuses the cached rates call. Recording a payment costs two `price-conversion` calls.

## What the API made possible / where it got in the way
*(Required in the submission — edit with your own experience.)*

- **Made possible:** `price-conversion` with a `time` parameter turns "what was this payment worth?" into one call, in any of CMC's fiat currencies. Batched `quotes/latest` keeps the pay page to one call.
- **Got in the way:** <!-- e.g. only one `convert` per call on lower tiers, so the USD peg check needs a second request; intraday history depth depends on plan; v2 returns objects keyed by id but arrays when queried by symbol. -->

## Notes
- Saffri never holds or moves funds. It quotes amounts and records what the freelancer says arrived.
- Market values are for record-keeping. Not financial or tax advice.
- Invoices are stored in the payment link and in the creator's browser (`localStorage`). Export CSV to keep a copy.

## License
MIT
