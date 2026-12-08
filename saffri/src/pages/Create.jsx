import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import InvoicePaper from '../components/InvoicePaper.jsx';
import CurrencySelect from '../components/CurrencySelect.jsx';
import { EvidenceChip } from '../components/Evidence.jsx';
import { CopyButton, QR, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { COINS } from '../lib/coins.js';
import { addInvoice } from '../lib/store.js';
import { money, crypto, coinAmount, todayISO, guessCurrency } from '../lib/format.js';
import RiskPanel from '../components/RiskPanel.jsx';
import { Count, useFlash, Tilt, PetalBurst } from '../components/motion.jsx';
import { daysUntil } from '../lib/risk.js';

const PROFILE_KEY = 'saffri.profile.v1';

function loadProfile() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
  } catch {
    return null;
  }
}

function blankDraft() {
  const p = loadProfile();
  return {
    number: `SAF-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    issued: todayISO(),
    due: todayISO(14),
    from: p?.from || { name: '', email: '', country: '' },
    to: { name: '', email: '', country: '' },
    items: [{ desc: '', qty: 1, price: '' }],
    currency: p?.currency || guessCurrency(),
    discount: '',
    taxLabel: 'Tax',
    taxRate: '',
    note: '',
    wallets: p?.wallets || COINS.map((c, i) => ({ id: c.id, enabled: i === 0, network: c.networks[0], address: '' })),
  };
}

const EXAMPLE = {
  from: { name: 'Studio Monsoon', email: 'hello@studiomonsoon.dev', country: 'India' },
  to: { name: 'Lumen Coffee Co.', email: 'accounts@lumencoffee.com', country: 'Portugal' },
  items: [
    { desc: 'Landing page design & build', qty: 1, price: 1200 },
    { desc: 'Product photography retouching', qty: 12, price: 25 },
  ],
  currency: 'USD',
  note: 'Thank you! Please pay within 14 days. Stablecoins preferred.',
  wallets: COINS.map((c) => ({
    id: c.id,
    enabled: [825, 3408, 1].includes(c.id),
    network: c.networks[0],
    address: { 825: 'TQ5NpYuCh7vRa1kZ8mYw3XnLbE2fUo9DsA', 3408: '0x7aB3c9E1f04D52a8B6eC3f19aE0d7C2b5F81a6D4', 1: 'bc1qsaffri7x3k9w2m0p8u5f6n4d2q7v8r0l3j6h9t' }[c.id] || '',
  })),
};

export default function Create() {
  const [draft, setDraft] = useState(blankDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [rates, setRates] = useState(null);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setParty = (who, key, val) => setDraft((d) => ({ ...d, [who]: { ...d[who], [key]: val } }));
  const setItem = (i, key, val) => setDraft((d) => ({ ...d, items: d.items.map((it, k) => (k === i ? { ...it, [key]: val } : it)) }));
  const setWallet = (id, key, val) => setDraft((d) => ({ ...d, wallets: d.wallets.map((w) => (w.id === id ? { ...w, [key]: val } : w)) }));

  const enabled = draft.wallets.filter((w) => w.enabled);
  const preview = useMemo(() => {
    const subtotal = draft.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
    const discount = Number(draft.discount) || 0;
    const tax = Math.max(0, (subtotal - discount) * ((Number(draft.taxRate) || 0) / 100));
    return { ...draft, subtotal, discount, tax, total: Math.max(0, subtotal - discount + tax), coins: enabled };
  }, [draft, enabled]);

  // Live "your client pays about…" hint, from CoinMarketCap.
  useEffect(() => {
    let live = true;
    const pull = () => api.rates(draft.currency).then((r) => live && setRates(r)).catch(() => live && setRates(null));
    const t = setTimeout(pull, 350);
    const every = setInterval(pull, 30_000);
    return () => {
      live = false;
      clearTimeout(t);
      clearInterval(every);
    };
  }, [draft.currency]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = {
        ...draft,
        coins: enabled.map(({ id, network, address }) => ({ id, network, address: address.trim() })),
      };
      const res = await api.sign(payload);
      addInvoice(res.token, res.invoice);
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ from: draft.from, currency: draft.currency, wallets: draft.wallets }));
      } catch {
        /* ignore */
      }
      setResult({ ...res, url: `${window.location.origin}/pay/${res.token}` });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const progress = [
    Boolean(draft.from.name.trim()) && preview.total > 0,
    enabled.some((w) => w.address.trim().length >= 20),
  ];
  const ready = progress.every(Boolean);

  if (result) return <Issued result={result} onNew={() => { setResult(null); setDraft(blankDraft()); }} />;

  return (
    <>
      <section className="hero">
        <p className="eyebrow eyebrow-sun">Crypto invoices for freelancers, anywhere</p>
        <h1>
          Bill in your currency.<br />
          <em>Get paid in crypto</em> at the fair rate.
        </h1>
        <p className="lede">
          Write the invoice in any of 90+ currencies. Your client sees exactly how much USDT, USDC, BTC, ETH, SOL or BNB covers it,
          priced live by CoinMarketCap and locked for 15 minutes. Then see what each payment was really worth.
        </p>
        <ol className="steps">
          <li className={progress[0] ? 'is-done' : 'is-now'}><b>{progress[0] ? '✓' : 1}</b> Write the invoice</li>
          <li className={progress[1] ? 'is-done' : progress[0] ? 'is-now' : ''}><b>{progress[1] ? '✓' : 2}</b> Add a wallet</li>
          <li className={ready ? 'is-now' : ''}><b>3</b> Share one link</li>
          <li><b>4</b> Track what you really earned</li>
        </ol>
      </section>

      <form className="create" onSubmit={submit}>
        <div className="create-form">
          <div className="card-head">
            <h2>New invoice</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ ...EXAMPLE, number: draft.number, issued: draft.issued, due: draft.due })}>
              Fill example
            </button>
          </div>

          <fieldset>
            <legend>Details</legend>
            <div className="grid-3">
              <label>Invoice no.<input value={draft.number} onChange={(e) => set({ number: e.target.value })} maxLength={32} /></label>
              <label>Issued<input type="date" value={draft.issued} onChange={(e) => set({ issued: e.target.value })} /></label>
              <label>Due<input type="date" value={draft.due} onChange={(e) => set({ due: e.target.value })} /></label>
            </div>
            <label>Invoice currency
              <CurrencySelect value={draft.currency} onChange={(currency) => set({ currency })} />
              <span className="hint">The amount you want to receive, in your money. Every currency CoinMarketCap prices is supported.</span>
            </label>
          </fieldset>

          <fieldset>
            <legend>From → To</legend>
            <div className="grid-2">
              <div className="stack">
                <label>Your name / business<input required value={draft.from.name} onChange={(e) => setParty('from', 'name', e.target.value)} placeholder="Ada Okafor Design" /></label>
                <label>Your email<input type="email" value={draft.from.email} onChange={(e) => setParty('from', 'email', e.target.value)} placeholder="you@studio.com" /></label>
                <label>Country<input value={draft.from.country} onChange={(e) => setParty('from', 'country', e.target.value)} placeholder="Nigeria" /></label>
              </div>
              <div className="stack">
                <label>Client name<input value={draft.to.name} onChange={(e) => setParty('to', 'name', e.target.value)} placeholder="Northwind GmbH" /></label>
                <label>Client email<input type="email" value={draft.to.email} onChange={(e) => setParty('to', 'email', e.target.value)} placeholder="ap@northwind.de" /></label>
                <label>Client country<input value={draft.to.country} onChange={(e) => setParty('to', 'country', e.target.value)} placeholder="Germany" /></label>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Line items</legend>
            <div className="items">
              {draft.items.map((it, i) => (
                <div className="item-row" key={i}>
                  <input aria-label="Description" value={it.desc} onChange={(e) => setItem(i, 'desc', e.target.value)} placeholder="What you did" />
                  <input aria-label="Quantity" type="number" min="0" step="any" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} />
                  <input aria-label="Rate" type="number" min="0" step="any" value={it.price} onChange={(e) => setItem(i, 'price', e.target.value)} placeholder="0.00" />
                  <button type="button" className="icon-btn" aria-label="Remove line" disabled={draft.items.length === 1}
                    onClick={() => set({ items: draft.items.filter((_, k) => k !== i) })}>×</button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ items: [...draft.items, { desc: '', qty: 1, price: '' }] })}>+ Add line</button>
            <div className="grid-3 mt">
              <label>Discount<input type="number" min="0" step="any" value={draft.discount} onChange={(e) => set({ discount: e.target.value })} placeholder="0" /></label>
              <label>Tax label<input value={draft.taxLabel} onChange={(e) => set({ taxLabel: e.target.value })} placeholder="VAT / GST / Tax" maxLength={24} /></label>
              <label>Tax %<input type="number" min="0" max="100" step="any" value={draft.taxRate} onChange={(e) => set({ taxRate: e.target.value })} placeholder="0" /></label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Get paid in</legend>
            <p className="hint">Tick the coins you accept and paste your receiving address for each. Saffri never touches funds — payments go straight to your wallet.</p>
            <div className="wallets">
              {COINS.map((c) => {
                const w = draft.wallets.find((x) => x.id === c.id) || { id: c.id, enabled: false, network: c.networks[0], address: '' };
                const r = rates?.coins?.find((x) => x.id === c.id);
                return (
                  <div className={`wallet ${w.enabled ? 'is-on' : ''}`} key={c.id}>
                    <label className="wallet-toggle">
                      <input type="checkbox" checked={w.enabled} onChange={(e) => setWallet(c.id, 'enabled', e.target.checked)} />
                      <span className="coin-badge">{c.symbol}</span>
                      <span className="wallet-name">{c.name}</span>
                      {r && <span className="wallet-price">{money(r.price, draft.currency, { maximumFractionDigits: r.price < 10 ? 4 : 2 })}</span>}
                    </label>
                    {w.enabled && (
                      <div className="wallet-fields">
                        <select aria-label={`${c.symbol} network`} value={w.network} onChange={(e) => setWallet(c.id, 'network', e.target.value)}>
                          {c.networks.map((n) => <option key={n}>{n}</option>)}
                        </select>
                        <input aria-label={`${c.symbol} address`} className="mono" value={w.address} onChange={(e) => setWallet(c.id, 'address', e.target.value)} placeholder={`Your ${c.symbol} receiving address`} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>

          <RiskPanel
            currency={draft.currency}
            total={preview.total}
            initialDays={daysUntil(draft.due)}
            accepted={enabled.map((w) => w.id)}
            onAccept={(id, on) => setWallet(id, 'enabled', on)}
          />

          <fieldset>
            <legend>Note to client</legend>
            <textarea rows={3} maxLength={400} value={draft.note} onChange={(e) => set({ note: e.target.value })} placeholder="Payment terms, thanks, anything else." />
          </fieldset>

          {error && <p className="alert alert-bad">{error}</p>}
          <button className={`btn btn-primary btn-lg ${ready ? 'is-ready' : ''}`} disabled={busy}>
            {busy ? <Spinner /> : 'Create payment link'}
          </button>
        </div>

        <aside className="create-preview">
          <div className="sticky">
            <Tilt><InvoicePaper invoice={preview} /></Tilt>
            <div className="estimate">
              <p className="eyebrow">Your client would pay right now</p>
              {!rates && <div className="skeleton-stack">{[0, 1, 2].map((i) => <div key={i} className="skeleton skeleton-row skeleton-dark" />)}</div>}
              {rates && enabled.length === 0 && <p className="muted small">Pick at least one coin.</p>}
              {rates && enabled.map((w) => {
                const r = rates.coins.find((x) => x.id === w.id);
                if (!r) return null;
                return <EstimateRow key={w.id} r={r} total={preview.total} />;
              })}
              {rates && <p className="estimate-live"><span className="dot" /> refreshes every 30s</p>}
              {rates && <EvidenceChip evidence={rates.evidence} />}
            </div>
          </div>
        </aside>
      </form>
    </>
  );
}

function Issued({ result, onNew }) {
  const { url, invoice } = result;
  const msg = `Hi${invoice.to.name ? ` ${invoice.to.name}` : ''}, here is invoice ${invoice.number} for ${money(invoice.total, invoice.currency)}. You can pay in crypto at the live rate here: ${url}`;
  return (
    <section className="issued">
      <PetalBurst />
      <div className="issued-card">
        <p className="eyebrow eyebrow-sun">Payment link ready</p>
        <h1>Invoice <em>{invoice.number}</em> is out in the world.</h1>
        <p className="lede">
          {money(invoice.total, invoice.currency)} · signed so nobody can change the amount or your wallet. Share it any way you like.
        </p>
        <div className="linkbox">
          <code>{url}</code>
          <CopyButton text={url} label="Copy link" />
        </div>
        <div className="share-row">
          <a className="btn btn-primary" href={`/pay/${result.token}`} target="_blank" rel="noreferrer">Open client view ↗</a>
          {invoice.to.email && (
            <a className="btn btn-ghost" href={`mailto:${invoice.to.email}?subject=${encodeURIComponent(`Invoice ${invoice.number}`)}&body=${encodeURIComponent(msg)}`}>Email client</a>
          )}
          <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="btn btn-ghost" href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(`Invoice ${invoice.number}`)}`} target="_blank" rel="noreferrer">Telegram</a>
        </div>
        {result.devSecret && (
          <p className="alert alert-warn small">Dev mode: links are signed with the default secret. Set <code>INVOICE_SECRET</code> before sharing real invoices.</p>
        )}
        <div className="issued-foot">
          <QR value={url} size={132} />
          <div>
            <p>Scan to open on a phone.</p>
            <p className="muted small">Saved to your <Link to="/dashboard">dashboard</Link> in this browser. When the money arrives, record it there to see what it was really worth.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onNew}>New invoice</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function EstimateRow({ r, total }) {
  const amount = total > 0 ? coinAmount(total, r.price, r.decimals) : null;
  const flash = useFlash(r.price);
  return (
    <div className={`estimate-row ${flash}`}>
      <span className="coin-badge">{r.symbol}</span>
      <span className="mono">{amount == null ? '—' : <Count value={amount} format={(n) => crypto(n, r.decimals)} />}</span>
    </div>
  );
}
