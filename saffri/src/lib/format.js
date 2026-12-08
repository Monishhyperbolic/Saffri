// Locale-aware formatting so every visitor sees numbers, dates and currencies
// the way their own country writes them.

export function money(amount, currency, opts = {}) {
  if (amount == null || Number.isNaN(Number(amount))) return '—';
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, ...opts }).format(amount);
  } catch {
    return `${Number(amount).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`;
  }
}

export function signedMoney(amount, currency) {
  if (amount == null) return '—';
  const s = money(Math.abs(amount), currency);
  if (Math.abs(amount) < 0.005) return s;
  return `${amount > 0 ? '+' : '−'}${s}`;
}

// Round crypto UP at the coin's precision so the payer never underpays.
export function coinAmount(fiatTotal, price, decimals) {
  if (!price) return null;
  const f = 10 ** decimals;
  return Math.ceil((fiatTotal / price) * f) / f;
}

export function crypto(n, decimals = 8) {
  if (n == null) return '—';
  return Number(n).toLocaleString(undefined, { minimumFractionDigits: Math.min(decimals, 2), maximumFractionDigits: decimals });
}

export function pct(n) {
  if (n == null) return '—';
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`;
}

export function dateLong(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function dateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function timeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'local time';
  }
}

export function todayISO(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function shortAddress(a = '') {
  return a.length > 18 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a;
}

// Best guess at the visitor's currency from their locale (falls back to USD).
const REGION_CURRENCY = {
  US: 'USD', IN: 'INR', GB: 'GBP', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', IE: 'EUR', PT: 'EUR',
  JP: 'JPY', AE: 'AED', SG: 'SGD', BR: 'BRL', NG: 'NGN', PH: 'PHP', ID: 'IDR', MY: 'MYR', CA: 'CAD', AU: 'AUD',
  TR: 'TRY', MX: 'MXN', ZA: 'ZAR', KE: 'KES', PK: 'PKR', VN: 'VND', KR: 'KRW', TH: 'THB', AR: 'ARS', CH: 'CHF',
  SA: 'SAR', BD: 'BDT', EG: 'EGP', PL: 'PLN', SE: 'SEK', NZ: 'NZD', HK: 'HKD', CN: 'CNY', UA: 'UAH', GH: 'GHS',
};
export function guessCurrency() {
  try {
    const loc = navigator.language || 'en-US';
    const region = new Intl.Locale(loc).maximize().region;
    return REGION_CURRENCY[region] || 'USD';
  } catch {
    return 'USD';
  }
}
