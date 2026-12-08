// GET /api/rates?currency=INR
// Live price of every supported coin in the invoice currency, plus a USD peg
// check for stablecoins. Powers the payment page and its 15-minute rate lock.
//
// CMC endpoint: /v2/cryptocurrency/quotes/latest (one call per currency, batched ids)

import { cmc, COINS, first } from './_lib/cmc.js';
import { send, query, fail, onlyMethod } from './_lib/http.js';

const LOCK_SECONDS = 15 * 60;
const PEG_TOLERANCE = 0.005; // flag a stablecoin more than 0.5% away from $1

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'GET')) return;
  try {
    const currency = String(query(req).currency || 'USD').toUpperCase();
    if (!/^[A-Z]{3,4}$/.test(currency)) return send(res, 400, { error: 'currency must be an ISO code like USD or INR' });

    const ids = COINS.map((c) => c.id).join(',');
    const live = await cmc('/v2/cryptocurrency/quotes/latest', { id: ids, convert: currency }, { ttl: 20_000 });
    const evidence = [live.evidence];

    // Stablecoin peg is always judged in USD.
    let usd = live;
    if (currency !== 'USD') {
      const stableIds = COINS.filter((c) => c.stable).map((c) => c.id).join(',');
      usd = await cmc('/v2/cryptocurrency/quotes/latest', { id: stableIds, convert: 'USD' }, { ttl: 20_000 });
      evidence.push(usd.evidence);
    }

    const coins = COINS.map((c) => {
      const row = first(live.data?.[c.id]);
      const q = row?.quote?.[currency];
      if (!q || !q.price) return null;
      const out = {
        id: c.id,
        symbol: c.symbol,
        name: c.name,
        decimals: c.decimals,
        stable: Boolean(c.stable),
        networks: c.networks,
        price: q.price,
        change24h: q.percent_change_24h ?? null,
        lastUpdated: q.last_updated,
      };
      if (c.stable) {
        const usdPrice = first(usd.data?.[c.id])?.quote?.USD?.price ?? null;
        out.pegUsd = usdPrice;
        out.onPeg = usdPrice == null ? null : Math.abs(usdPrice - 1) <= PEG_TOLERANCE;
      }
      return out;
    }).filter(Boolean);

    const servedAt = new Date();
    send(
      res,
      200,
      {
        currency,
        coins,
        lockSeconds: LOCK_SECONDS,
        servedAt: servedAt.toISOString(),
        lockedUntil: new Date(servedAt.getTime() + LOCK_SECONDS * 1000).toISOString(),
        evidence,
      },
      { 'Cache-Control': 's-maxage=20, stale-while-revalidate=20' }
    );
  } catch (err) {
    fail(res, err);
  }
}
