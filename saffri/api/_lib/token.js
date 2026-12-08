// Invoices live inside the payment link itself — no database needed.
// The link carries the invoice as base64url JSON plus an HMAC-SHA256 signature,
// so anyone can read it but nobody can change the amount or wallet without
// the payment page flagging it as tampered.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { COIN_BY_ID } from './cmc.js';

const DEV_SECRET = 'saffri-dev-secret-change-me';
const secret = () => process.env.INVOICE_SECRET || DEV_SECRET;
export const usingDevSecret = () => !process.env.INVOICE_SECRET;

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const sign = (payload) => createHmac('sha256', secret()).update(payload).digest('base64url');

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

// Validates and normalises an invoice; the total is always computed here.
export function normaliseInvoice(input) {
  const errors = [];
  const currency = str(input.currency, 5).toUpperCase();
  if (!/^[A-Z]{3,4}$/.test(currency)) errors.push('Pick a valid invoice currency.');

  const items = (Array.isArray(input.items) ? input.items : [])
    .slice(0, 25)
    .map((it) => ({ desc: str(it.desc, 160), qty: Math.max(0, num(it.qty)), price: Math.max(0, num(it.price)) }))
    .filter((it) => it.desc && it.qty > 0);
  if (!items.length) errors.push('Add at least one line item.');

  const coins = (Array.isArray(input.coins) ? input.coins : [])
    .slice(0, 10)
    .map((c) => ({ id: Number(c.id), network: str(c.network, 40), address: str(c.address, 140) }))
    .filter((c) => COIN_BY_ID[c.id] && c.address.length >= 20);
  if (!coins.length) errors.push('Add at least one coin with a wallet address (20+ characters).');

  const subtotal = round2(items.reduce((s, it) => s + it.qty * it.price, 0));
  const taxRate = Math.min(100, Math.max(0, num(input.taxRate)));
  const discount = Math.max(0, num(input.discount));
  const tax = round2((subtotal - discount) * (taxRate / 100));
  const total = round2(Math.max(0, subtotal - discount + tax));
  if (total <= 0) errors.push('Invoice total must be above zero.');

  const invoice = {
    v: 1,
    number: str(input.number, 32) || `SAF-${Date.now().toString(36).toUpperCase()}`,
    issued: str(input.issued, 10),
    due: str(input.due, 10),
    from: { name: str(input.from?.name, 80), email: str(input.from?.email, 120), country: str(input.from?.country, 60) },
    to: { name: str(input.to?.name, 80), email: str(input.to?.email, 120), country: str(input.to?.country, 60) },
    items,
    currency,
    subtotal,
    discount,
    taxLabel: str(input.taxLabel, 24) || 'Tax',
    taxRate,
    tax,
    total,
    coins,
    note: str(input.note, 400),
    createdAt: new Date().toISOString(),
  };
  if (!invoice.from.name) errors.push('Add your name or business name.');
  return { invoice, errors };
}

export function encode(invoice) {
  const payload = b64u(JSON.stringify(invoice));
  return `${payload}.${sign(payload)}`;
}

export function decode(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return { valid: false, invoice: null, reason: 'Malformed link' };
  let invoice = null;
  try {
    invoice = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return { valid: false, invoice: null, reason: 'Unreadable link' };
  }
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  const valid = expected.length === given.length && timingSafeEqual(expected, given);
  return { valid, invoice, reason: valid ? null : 'Signature does not match — this invoice was changed after it was issued.' };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
