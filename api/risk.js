// GET /api/risk?currency=INR
// 30 days of daily prices for every supported coin, in the invoice currency,
// plus USD history for stablecoins. The browser turns this into
// "how much could this payment swing before it's paid?" for any window.
//
// CMC endpoint: /v2/cryptocurrency/quotes/historical (batched ids, daily, cached 1h)

import { cmc, COINS } from './_lib/cmc.js';
import { send, query, fail, onlyMethod } from './_lib/http.js';

const DAYS = 30;

// v2 returns { "<id>": { quotes: [...] } } for several ids, and may return
// { id, quotes: [...] } for one id. Accept both.
function seriesFor(data, id, currency) {
  const entry = data?.[id] ?? (Number(data?.id) === id ? data : null);
  const row = Array.isArray(entry) ? entry[0] : entry;
  return (row?.quotes || [])
    .map((q) => ({ t: q.timestamp || q.quote?.[currency]?.timestamp, p: q.quote?.[currency]?.price }))
    .filter((x) => x.t && Number.isFinite(x.p) && x.p > 0)
    .sort((a, b) => new Date(a.t) - new Date(b.t));
}

function dailySigma(series) {
  const r = [];
  for (let i = 1; i < series.length; i++) r.push(Math.log(series[i].p / series[i - 1].p));
  if (r.length < 2) return null;
  const mean = r.reduce((s, x) => s + x, 0) / r.length;
  const v = r.reduce((s, x) => s + (x - mean) ** 2, 0) / (r.length - 1);
  return Math.sqrt(v);
}

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'GET')) return;
  try {
    const currency = String(query(req).currency || 'USD').toUpperCase();
    if (!/^[A-Z]{3,4}$/.test(currency)) return send(res, 400, { error: 'currency must be an ISO code like USD or INR' });

    // Anchor the window to the hour so the cache key (and credits) stay stable.
    const end = new Date();
    end.setUTCMinutes(0, 0, 0);
    const start = new Date(end.getTime() - (DAYS + 1) * 86400_000);
    const common = { time_start: start.toISOString(), time_end: end.toISOString(), interval: 'daily' };

    const ids = COINS.map((c) => c.id).join(',');
    const hist = await cmc('/v2/cryptocurrency/quotes/historical', { id: ids, convert: currency, ...common }, { ttl: 3600_000 });
    const evidence = [hist.evidence];

    let usd = hist;
    if (currency !== 'USD') {
      const stableIds = COINS.filter((c) => c.stable).map((c) => c.id).join(',');
      usd = await cmc('/v2/cryptocurrency/quotes/historical', { id: stableIds, convert: 'USD', ...common }, { ttl: 3600_000 });
      evidence.push(usd.evidence);
    }

    const coins = COINS.map((c) => {
      const series = seriesFor(hist.data, c.id, currency);
      if (series.length < 5) return null;
      const out = {
        id: c.id,
        symbol: c.symbol,
        stable: Boolean(c.stable),
        series,
        sigmaDaily: dailySigma(series),
        change30d: (series.at(-1).p / series[0].p - 1) * 100,
      };
      if (c.stable) {
        const peg = seriesFor(usd.data, c.id, 'USD');
        out.pegWorst = peg.length ? Math.max(...peg.map((x) => Math.abs(x.p - 1))) : null;
        out.pegWorstAt = peg.length ? peg.reduce((a, b) => (Math.abs(b.p - 1) > Math.abs(a.p - 1) ? b : a)).t : null;
      }
      return out;
    }).filter(Boolean);

    send(res, 200, { currency, days: DAYS, coins, evidence }, { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=1800' });
  } catch (err) {
    fail(res, err);
  }
}
