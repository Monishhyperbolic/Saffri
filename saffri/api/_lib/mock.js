// Offline mock of the CMC endpoints Saffri uses, in CMC's real response shape.
// Only active when CMC_MOCK=1. Never used in production.

const USD_PRICE = { 1: 91250.42, 1027: 3120.18, 825: 0.99981, 3408: 1.00002, 5426: 182.37, 1839: 905.6 };
const CHANGE_24H = { 1: 1.84, 1027: -0.92, 825: 0.01, 3408: 0.0, 5426: 3.41, 1839: -1.27 };
const META = {
  1: ['Bitcoin', 'BTC'], 1027: ['Ethereum', 'ETH'], 825: ['Tether USDt', 'USDT'],
  3408: ['USDC', 'USDC'], 5426: ['Solana', 'SOL'], 1839: ['BNB', 'BNB'],
};
// Units of currency per 1 USD.
const FX = { USD: 1, INR: 84.9, EUR: 0.93, GBP: 0.79, JPY: 151.2, AED: 3.6725, SGD: 1.34, BRL: 5.62, NGN: 1540, PHP: 57.8, IDR: 15850, MYR: 4.45, CAD: 1.39, AUD: 1.53, TRY: 34.6, MXN: 19.9, ZAR: 18.1, KES: 129.3, PKR: 278.5, VND: 25300 };
const FIATS = [
  [2781, 'United States Dollar', '$', 'USD'], [2796, 'Indian Rupee', '₹', 'INR'], [2790, 'Euro', '€', 'EUR'],
  [2791, 'Pound Sterling', '£', 'GBP'], [2797, 'Japanese Yen', '¥', 'JPY'], [2813, 'United Arab Emirates Dirham', 'د.إ', 'AED'],
  [2808, 'Singapore Dollar', 'S$', 'SGD'], [2783, 'Brazilian Real', 'R$', 'BRL'], [2819, 'Nigerian Naira', '₦', 'NGN'],
  [2809, 'Philippine Peso', '₱', 'PHP'], [2794, 'Indonesian Rupiah', 'Rp', 'IDR'], [2800, 'Malaysian Ringgit', 'RM', 'MYR'],
  [2784, 'Canadian Dollar', 'C$', 'CAD'], [2782, 'Australian Dollar', 'A$', 'AUD'], [2810, 'Turkish Lira', '₺', 'TRY'],
  [2799, 'Mexican Peso', '$', 'MXN'], [2812, 'South African Rand', 'R', 'ZAR'], [3544, 'Kenyan Shilling', 'Sh', 'KES'],
  [2804, 'Pakistani Rupee', '₨', 'PKR'], [2823, 'Vietnamese Dong', '₫', 'VND'],
];

const status = (credits = 1) => ({
  timestamp: new Date().toISOString(), error_code: 0, error_message: null,
  elapsed: 12, credit_count: credits, notice: 'MOCK DATA (CMC_MOCK=1)',
});

export function mockResponse(path, params) {
  const cur = (params.convert || 'USD').toUpperCase();
  const fx = FX[cur] ?? 1;
  if (path === '/v2/cryptocurrency/quotes/latest') {
    const data = {};
    for (const id of String(params.id).split(',').map(Number)) {
      const [name, symbol] = META[id] || ['Unknown', '???'];
      data[id] = {
        id, name, symbol, slug: name.toLowerCase(), cmc_rank: id,
        quote: { [cur]: { price: USD_PRICE[id] * fx, percent_change_24h: CHANGE_24H[id], last_updated: new Date().toISOString() } },
      };
    }
    return { status: status(1), data };
  }
  if (path === '/v2/tools/price-conversion') {
    const id = Number(params.id);
    const t = params.time ? new Date(params.time).getTime() : Date.now();
    const drift = 1 + Math.sin(t / 8.64e7) * (META[id]?.[1]?.startsWith('USD') ? 0.0005 : 0.04);
    const [name, symbol] = META[id] || ['Unknown', '???'];
    return {
      status: status(1),
      data: {
        id, symbol, name, amount: Number(params.amount), last_updated: new Date(t).toISOString(),
        quote: { [cur]: { price: Number(params.amount) * USD_PRICE[id] * drift * fx, last_updated: new Date(t).toISOString() } },
      },
    };
  }
  if (path === '/v2/cryptocurrency/quotes/historical') {
    // Deterministic random walk per coin; volatility roughly like the real assets.
    const VOL = { 1: 0.024, 1027: 0.032, 825: 0.0006, 3408: 0.0004, 5426: 0.045, 1839: 0.022 };
    const start = new Date(params.time_start).getTime();
    const end = new Date(params.time_end).getTime();
    const n = Math.max(2, Math.round((end - start) / 86400000));
    const data = {};
    for (const id of String(params.id).split(',').map(Number)) {
      let seed = id * 9301 + 49297;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) - 0.5;
      const isStable = id === 825 || id === 3408;
      // INR/EUR etc. move vs USD too, so stables wobble a little in non-USD currencies.
      const fxVol = cur === 'USD' ? 0 : 0.0025;
      let p = USD_PRICE[id] * fx;
      const quotes = [];
      for (let i = 0; i <= n; i++) {
        const ts = new Date(start + i * 86400000).toISOString();
        if (isStable && cur === 'USD') p = 1 + rnd() * 0.004;
        else p = p * (1 + rnd() * 2 * (VOL[id] + fxVol));
        quotes.push({ timestamp: ts, quote: { [cur]: { price: p, volume_24h: 1e9, market_cap: 1e11, timestamp: ts } } });
      }
      const [name, symbol] = META[id] || ['Unknown', '???'];
      data[id] = { id, name, symbol, is_active: 1, is_fiat: 0, quotes };
    }
    return { status: status(2), data };
  }
  if (path === '/v1/fiat/map') {
    return { status: status(1), data: FIATS.map(([id, name, sign, symbol]) => ({ id, name, sign, symbol })) };
  }
  return { status: { ...status(0), error_code: 400, error_message: `Mock has no route for ${path}` }, data: null };
}
