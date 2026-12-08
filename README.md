# Saffri

**Create invoices in your currency. Let clients pay in crypto at a live rate.**

Saffri helps freelancers and small businesses invoice internationally without leaving clients to guess the crypto conversion. Create an invoice in one of 90+ fiat currencies, share a payment link, and let your client choose from supported cryptocurrencies. When you get paid, record the payment and see what it was worth in your invoice currency.

> Crypto invoices, live CoinMarketCap pricing, and a clear record of what you earned.

## Screenshots

| Create an invoice | Share a payment link |
|:---:|:---:|
| ![Saffri invoice creation screen](docs/screenshots/create-invoice.png) | ![Saffri payment link screen](docs/screenshots/payment-link.png) |

<p align="center">
  <img src="docs/screenshots/client-payment.png" alt="Saffri client payment screen with crypto amounts and QR code" width="800">
</p>

## What you can do

- **Invoice in 90+ fiat currencies.** Choose the currency your client expects, with the currency list supplied by CoinMarketCap.
- **Quote crypto at a live rate.** Give clients the exact amount of USDT, USDC, BTC, ETH, SOL, or BNB to send.
- **Share a payment page.** Send a signed invoice link with a QR code, payment address, and network guidance. The quoted amount is locked for 15 minutes.
- **Review payment-window risk.** Compare historical price movement over a selected payment window to help decide which supported coin to accept.
- **Check stablecoin pegs.** See a peg check for USDT and USDC on the payment page.
- **Record what arrived.** Save the amount and receipt time, then compare its value at receipt with its value now. Export records as CSV.
- **Detect invoice edits.** Payment links are signed on the server. If invoice details are changed, the page flags the link as altered.
- **See the data behind the quote.** Inspect CoinMarketCap request details and response status in the app.

## How it works

1. Add your business and client details, invoice items, due date, and fiat currency.
2. Add the wallet address for the crypto you are willing to receive.
3. Create and share the signed payment link with your client.
4. The client chooses a supported coin and follows the amount, address, and network instructions.
5. Record the payment in your dashboard when it arrives.

Saffri does **not** process, custody, or move funds. Clients send crypto directly to the wallet address shown on the invoice.

## Run locally

**Requirements:** Node.js 18 or newer and npm.

```bash
npm ci
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Add your CoinMarketCap API key and a long random invoice secret to `.env` to use live API data:

```dotenv
CMC_API_KEY=your_coinmarketcap_api_key
INVOICE_SECRET=your_long_random_secret
CMC_MOCK=0
```

For local development without an API key, set `CMC_MOCK=1` to use the included offline mock data. Mock responses are labelled in the app.

Generate a signing secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Keep `.env` private and never commit API keys or signing secrets. Changing `INVOICE_SECRET` invalidates payment links that were signed with the previous secret.

## Deploy to Vercel

This repository is configured as a Vite app at its **repository root**.

1. Import the repository into Vercel. Use the **Vite** framework preset (or let Vercel detect it).
2. Set the project **Root Directory** to `.` or leave it at the repository root.
3. Add these environment variables in **Project Settings → Environment Variables**:
   - `CMC_API_KEY` — your CoinMarketCap API key.
   - `INVOICE_SECRET` — a long, random signing secret.
4. Deploy. The build command is `npm run build`, and the output directory is `dist`.

The `api/` handlers are deployed as Vercel serverless functions. The Vite development server also runs these handlers locally.

## CoinMarketCap API

| Endpoint | Used for |
|---|---|
| `/v1/fiat/map` | Fiat currency options |
| `/v2/cryptocurrency/quotes/latest` | Live quotes and stablecoin peg checks |
| `/v2/cryptocurrency/quotes/historical` | Historical prices for the payment-window risk view |
| `/v2/tools/price-conversion` | Valuation at the recorded receipt time and at the current rate |

API responses include request evidence and CoinMarketCap status details, which are visible in the app. Requests are cached to reduce repeat calls; the cache duration varies by endpoint.

## Built with

- React 18
- Vite 5
- React Router
- CoinMarketCap API
- Vercel serverless functions

## Project structure

```text
api/       CoinMarketCap-backed serverless handlers and shared utilities
src/
  pages/   Invoice creation, client payment, dashboard, and how-it-works views
  components/
  lib/     API client, formatting, risk calculations, and local storage
public/    Static assets
docs/
  screenshots/
```

## Important notes

- Saffri provides quotes and record-keeping; it does not send, receive, or hold funds.
- Always verify the asset, network, amount, and wallet address before sending crypto. Sending funds on the wrong network may result in loss.
- Market prices and historical comparisons are informational, not financial or tax advice.
- Invoice data is stored in the signed payment link and in the creator's browser. Keep your own records and export the dashboard CSV as needed.

## License

[MIT](LICENSE)
