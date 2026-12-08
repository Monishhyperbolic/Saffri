// POST /api/settle   body: { coinId, amount, time, currency, invoiceTotal }
// What a received crypto payment was actually worth in the invoice currency at
// the moment it arrived — and what it is worth now.
//
// CMC endpoint: /v2/tools/price-conversion (historical with `time`, and latest)

import { cmc, COIN_BY_ID, first } from './_lib/cmc.js';
import { send, readJson, fail, onlyMethod } from './_lib/http.js';

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  try {
    const body = await readJson(req);
    const coinId = Number(body.coinId);
    const amount = Number(body.amount);
    const currency = String(body.currency || '').toUpperCase();
    const time = new Date(body.time);
    const invoiceTotal = Number(body.invoiceTotal) || 0;

    if (!COIN_BY_ID[coinId]) return send(res, 400, { error: 'Unsupported coin' });
    if (!(amount > 0)) return send(res, 400, { error: 'Amount received must be above zero' });
    if (!/^[A-Z]{3,4}$/.test(currency)) return send(res, 400, { error: 'Invalid currency' });
    if (Number.isNaN(time.getTime())) return send(res, 400, { error: 'Invalid date/time' });
    if (time.getTime() > Date.now() + 5 * 60_000) return send(res, 400, { error: 'Payment time is in the future' });

    const atReceipt = await cmc(
      '/v2/tools/price-conversion',
      { id: coinId, amount, time: time.toISOString(), convert: currency },
      { ttl: 24 * 3600_000 }
    );
    const now = await cmc('/v2/tools/price-conversion', { id: coinId, amount, convert: currency }, { ttl: 30_000 });

    const valueAtReceipt = first(atReceipt.data)?.quote?.[currency]?.price;
    const valueNow = first(now.data)?.quote?.[currency]?.price;
    if (valueAtReceipt == null) return send(res, 502, { error: 'CoinMarketCap returned no historical price for that time', evidence: [atReceipt.evidence] });

    send(res, 200, {
      coinId,
      symbol: COIN_BY_ID[coinId].symbol,
      amount,
      currency,
      time: time.toISOString(),
      priceTime: first(atReceipt.data)?.quote?.[currency]?.last_updated || null,
      valueAtReceipt,
      valueNow,
      invoiceTotal,
      difference: invoiceTotal ? valueAtReceipt - invoiceTotal : null,
      sinceReceipt: valueNow != null ? valueNow - valueAtReceipt : null,
      evidence: [atReceipt.evidence, now.evidence],
    });
  } catch (err) {
    fail(res, err);
  }
}
