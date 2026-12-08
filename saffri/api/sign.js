// POST /api/sign   body: invoice draft
// Validates the invoice, computes the total on the server and returns a signed
// token that becomes the shareable payment link (/pay/<token>).

import { normaliseInvoice, encode, usingDevSecret } from './_lib/token.js';
import { send, readJson, fail, onlyMethod } from './_lib/http.js';

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  try {
    const body = await readJson(req);
    const { invoice, errors } = normaliseInvoice(body || {});
    if (errors.length) return send(res, 400, { error: errors[0], errors });
    send(res, 200, { token: encode(invoice), invoice, devSecret: usingDevSecret() });
  } catch (err) {
    fail(res, err);
  }
}
