// Turns 30 days of CMC daily prices into plain-language risk for a payment window.
// Done in the browser so the window slider updates instantly with no extra API calls.

import { api } from './api.js';

const cache = new Map();
export function loadRisk(currency) {
  if (!cache.has(currency)) {
    const p = api.risk(currency).catch((e) => {
      cache.delete(currency);
      throw e;
    });
    cache.set(currency, p);
  }
  return cache.get(currency);
}

// Typical (1σ) move over `days`: about two times in three the price stays inside it.
export function typicalSwing(sigmaDaily, days) {
  if (sigmaDaily == null) return null;
  return (Math.exp(sigmaDaily * Math.sqrt(Math.max(1, days))) - 1) * 100;
}

// Largest move over any `days`-long stretch in the last 30 days.
export function worstMove(series, days) {
  const p = series.map((x) => x.p);
  const d = Math.max(1, Math.min(days, p.length - 1));
  let worst = 0;
  for (let i = 0; i + d < p.length; i++) worst = Math.max(worst, Math.abs(p[i + d] / p[i] - 1));
  return worst * 100;
}

export function level(swing) {
  if (swing == null) return 'unknown';
  if (swing < 1) return 'low';
  if (swing < 5) return 'medium';
  return 'high';
}

export const LEVEL_LABEL = { low: 'Steady', medium: 'Moves', high: 'Volatile', unknown: '—' };

export function analyse(coins, days, onlyIds) {
  const rows = coins
    .filter((c) => !onlyIds || onlyIds.includes(c.id))
    .map((c) => {
      const swing = typicalSwing(c.sigmaDaily, days);
      return { ...c, swing, worst: worstMove(c.series, days), level: level(swing) };
    })
    .sort((a, b) => (a.swing ?? 99) - (b.swing ?? 99));
  return rows;
}

export function daysUntil(dateISO, from = new Date()) {
  if (!dateISO) return 14;
  const d = Math.ceil((new Date(`${dateISO}T23:59:59`) - from) / 86400000);
  return Math.max(1, Math.min(30, d || 1));
}
