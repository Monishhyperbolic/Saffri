// Tiny helpers so the same handlers run on Vercel and in the local Vite dev server.

export function send(res, code, body, headers = {}) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

export function query(req) {
  if (req.query && Object.keys(req.query).length) return req.query;
  const url = new URL(req.url, 'http://localhost');
  return Object.fromEntries(url.searchParams);
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export function fail(res, err) {
  const code = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  send(res, code, { error: err.message || 'Unexpected error', evidence: err.evidence ? [err.evidence] : [] });
}

export function onlyMethod(req, res, method) {
  if (req.method !== method) {
    send(res, 405, { error: `Use ${method}` }, { Allow: method });
    return false;
  }
  return true;
}
