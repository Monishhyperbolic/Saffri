import { money, dateLong } from '../lib/format.js';
import { symbolOf } from '../lib/coins.js';

// The invoice rendered as a warm paper slip, shared by the editor preview and the pay page.
export default function InvoicePaper({ invoice, stamp, compact = false }) {
  const i = invoice;
  const cur = i.currency || 'USD';
  const subtotal = i.subtotal ?? i.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
  const discount = Number(i.discount) || 0;
  const tax = i.tax ?? Math.max(0, (subtotal - discount) * ((Number(i.taxRate) || 0) / 100));
  const total = i.total ?? Math.max(0, subtotal - discount + tax);

  return (
    <article className={`paper ${compact ? 'paper-compact' : ''}`}>
      <header className="paper-head">
        <div>
          <p className="eyebrow">Invoice</p>
          <h2 className="paper-num">{i.number || 'SAF-DRAFT'}</h2>
        </div>
        <dl className="paper-dates">
          <div><dt>Issued</dt><dd>{dateLong(i.issued)}</dd></div>
          <div><dt>Due</dt><dd>{dateLong(i.due)}</dd></div>
        </dl>
      </header>

      <section className="paper-parties">
        <div>
          <p className="eyebrow">From</p>
          <p className="party-name">{i.from?.name || 'Your name'}</p>
          {i.from?.email && <p className="muted small">{i.from.email}</p>}
          {i.from?.country && <p className="muted small">{i.from.country}</p>}
        </div>
        <div>
          <p className="eyebrow">Billed to</p>
          <p className="party-name">{i.to?.name || 'Client'}</p>
          {i.to?.email && <p className="muted small">{i.to.email}</p>}
          {i.to?.country && <p className="muted small">{i.to.country}</p>}
        </div>
      </section>

      <table className="paper-items">
        <thead>
          <tr><th>Item</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr>
        </thead>
        <tbody>
          {i.items.filter((it) => it.desc || Number(it.price)).map((it, k) => (
            <tr key={k}>
              <td>{it.desc || '—'}</td>
              <td className="num">{it.qty}</td>
              <td className="num">{money(Number(it.price) || 0, cur)}</td>
              <td className="num">{money((Number(it.qty) || 0) * (Number(it.price) || 0), cur)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="paper-bottom">
      <div className="paper-stamp">{stamp}</div>
      <div className="paper-totals">
        <div><span>Subtotal</span><span>{money(subtotal, cur)}</span></div>
        {discount > 0 && <div><span>Discount</span><span>−{money(discount, cur)}</span></div>}
        {Number(i.taxRate) > 0 && <div><span>{i.taxLabel || 'Tax'} ({i.taxRate}%)</span><span>{money(tax, cur)}</span></div>}
        <div className="paper-total"><span>Total due</span><span>{money(total, cur)}</span></div>
      </div>
      </div>

      {i.note && <p className="paper-note">{i.note}</p>}

      <footer className="paper-foot">
        Payable in {i.coins?.length ? i.coins.map((c) => symbolOf(c.id)).join(' · ') : 'crypto'} at the live CoinMarketCap rate.
      </footer>
    </article>
  );
}
