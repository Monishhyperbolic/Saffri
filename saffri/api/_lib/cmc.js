// CoinMarketCap Pro API client used by every /api route.
// - Your key stays on the server (env CMC_API_KEY), never in the browser.
// - Every call returns an `evidence` record (endpoint, params, CMC status block)
//   so the UI can show proof of a real API call.
// - Small in-memory cache keeps credit usage low.
// - CMC_MOCK=1 serves realistic fake data in the same shape (offline dev only).

import { mockResponse } from './mock.js';

const BASE = 'https://pro-api.coinmarketcap.com';
const cache = new Map();

// Coins Saffri lets freelancers accept, with common networks.
export const COINS = [
  { id: 825, symbol: 'USDT', name: 'Tether', stable: true, decimals: 2,
    networks: ['Tron (TRC-20)', 'Ethereum (ERC-20)', 'BNB Chain (BEP-20)', 'Solana', 'Polygon'] },
  { id: 3408, symbol: 'USDC', name: 'USD Coin', stable: true, decimals: 2,
    networks: ['Ethereum (ERC-20)', 'Solana', 'Base', 'Polygon', 'Arbitrum'] },
  { id: 1, symbol: 'BTC', name: 'Bitcoin', decimals: 8, networks: ['Bitcoin'] },
  { id: 1027, symbol: 'ETH', name: 'Ethereum', decimals: 6, networks: ['Ethereum', 'Base', 'Arbitrum', 'Optimism'] },
  { id: 5426, symbol: 'SOL', name: 'Solana', decimals: 4, networks: ['Solana'] },
  { id: 1839, symbol: 'BNB', name: 'BNB', decimals: 5, networks: ['BNB Chain (BEP-20)'] },
];
export const COIN_BY_ID = Object.fromEntries(COINS.map((c) => [c.id, c]));

export class CmcError extends Error {
  constructor(message, status = 502, evidence = null) {
    super(message);
    this.status = status;
    this.evidence = evidence;
  }
}

export async function cmc(path, params = {}, { ttl = 30_000 } = {}) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  ).toString();
  const key = `${path}?${qs}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) {
    return { data: hit.json.data, evidence: { ...hit.evidence, cached: true } };
  }

  let json;
  let httpStatus = 200;
  const mock = process.env.CMC_MOCK === '1';
  if (mock) {
    json = mockResponse(path, params);
  } else {
    const apiKey = process.env.CMC_API_KEY;
    if (!apiKey) {
      throw new CmcError('CMC_API_KEY is not set. Add it to .env (local) or Vercel → Settings → Environment Variables.', 500);
    }
    const res = await fetch(`${BASE}${path}?${qs}`, {
      headers: { 'X-CMC_PRO_API_KEY': apiKey, Accept: 'application/json' },
    });
    httpStatus = res.status;
    json = await res.json().catch(() => ({}));
  }

  const evidence = {
    endpoint: `GET ${path}`,
    params,
    http_status: httpStatus,
    status: json.status || null, // CMC's own block: timestamp, error_code, credit_count, elapsed
    fetched_at: new Date().toISOString(),
    mock,
    cached: false,
  };

  if (httpStatus >= 400 || (json.status && json.status.error_code && json.status.error_code !== 0 && json.status.error_code !== '0')) {
    const msg = json.status?.error_message || `CoinMarketCap returned HTTP ${httpStatus}`;
    throw new CmcError(msg, httpStatus >= 400 ? httpStatus : 502, evidence);
  }

  cache.set(key, { at: Date.now(), json, evidence });
  return { data: json.data, evidence };
}

// v2 endpoints return an object keyed by id, or an array when queried by symbol.
export function first(entry) {
  return Array.isArray(entry) ? entry[0] : entry;
}
