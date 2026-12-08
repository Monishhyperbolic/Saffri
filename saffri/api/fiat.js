// GET /api/fiat
// Every fiat currency CoinMarketCap can price in — feeds the currency picker
// so a freelancer anywhere can invoice in their own money.
//
// CMC endpoint: /v1/fiat/map (cached 24h)

import { cmc } from './_lib/cmc.js';
import { send, fail, onlyMethod } from './_lib/http.js';

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'GET')) return;
  try {
    const { data, evidence } = await cmc('/v1/fiat/map', { limit: 500, sort: 'name' }, { ttl: 24 * 3600_000 });
    const currencies = (data || [])
      .filter((f) => /^[A-Z]{3}$/.test(f.symbol))
      .map((f) => ({ id: f.id, code: f.symbol, name: f.name, sign: f.sign }))
      .sort((a, b) => a.name.localeCompare(b.name));
    send(res, 200, { currencies, evidence: [evidence] }, { 'Cache-Control': 's-maxage=86400, stale-while-revalidate=3600' });
  } catch (err) {
    fail(res, err);
  }
}
