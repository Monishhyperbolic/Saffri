// Browser-side calls to Saffri's own /api routes (which call CoinMarketCap).
// Every CMC evidence record is kept in a small log so the UI can show judges
// and users exactly which endpoint answered, when, and for how many credits.

const listeners = new Set();
let log = [];
try {
  log = JSON.parse(sessionStorage.getItem('saffri.evidence') || '[]');
} catch {
  log = [];
}

function record(evidence = []) {
  if (!evidence?.length) return;
  log = [...evidence.map((e) => ({ ...e, seen_at: new Date().toISOString() })), ...log].slice(0, 40);
  try {
    sessionStorage.setItem('saffri.evidence', JSON.stringify(log));
  } catch {
    /* storage unavailable — keep in memory */
  }
  listeners.forEach((fn) => fn(log));
}

export const evidenceLog = {
  get: () => log,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

async function call(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  let body = {};
  try {
    body = await res.json();
  } catch {
    body = { error: `Server returned ${res.status}` };
  }
  record(body.evidence);
  if (!res.ok) {
    const err = new Error(body.error || `Request failed (${res.status})`);
    err.body = body;
    throw err;
  }
  return body;
}

export const api = {
  rates: (currency) => call(`/api/rates?currency=${encodeURIComponent(currency)}`),
  fiat: () => call('/api/fiat'),
  risk: (currency) => call(`/api/risk?currency=${encodeURIComponent(currency)}`),
  sign: (invoice) => call('/api/sign', { method: 'POST', body: JSON.stringify(invoice) }),
  verify: (token) => call('/api/verify', { method: 'POST', body: JSON.stringify({ token }) }),
  settle: (payload) => call('/api/settle', { method: 'POST', body: JSON.stringify(payload) }),
};

// Read an invoice straight from a link without the server (for instant display).
export function peekToken(token) {
  try {
    const payload = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(payload + '==='.slice((payload.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
