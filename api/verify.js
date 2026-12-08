// POST /api/verify   body: { token }
// Confirms a payment link was issued by this Saffri deployment and not edited.

import { decode } from './_lib/token.js';
import { send, readJson, fail, onlyMethod } from './_lib/http.js';

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  try {
    const { token } = await readJson(req);
    const result = decode(token);
    send(res, result.invoice ? 200 : 400, result);
  } catch (err) {
    fail(res, err);
  }
}
