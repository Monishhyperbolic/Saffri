import { useEffect, useMemo, useState } from 'react';
import { Count } from '../components/motion.jsx';
import { Link } from 'react-router-dom';
import { EvidenceChip } from '../components/Evidence.jsx';
import { CopyButton, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { symbolOf, COIN } from '../lib/coins.js';
import { loadInvoices, updateInvoice, removeInvoice, toCSV } from '../lib/store.js';
import { money, signedMoney, crypto, dateLong, dateTime, timeZone } from '../lib/format.js';

function localNow() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function Dashboard() {
  const [list, setList] = useState(loadInvoices);

  const byCurrency = useMemo(() => {
    const g = {};
    for (const x of list) {
      const c = x.invoice.currency;
      g[c] ||= { currency: c, invoiced: 0, open: 0, paid: 0, received: 0, diff: 0, count: 0 };
      g[c].count += 1;
      g[c].invoiced += x.invoice.total;
      if (x.settlement) {
        g[c].paid += 1;
        g[c].received += x.settlement.valueAtReceipt;
        g[c].diff += x.settlement.difference || 0;
      } else g[c].open += x.invoice.total;
    }
    return Object.values(g).sort((a, b) => b.count - a.count);
  }, [list]);

  function exportCsv() {
    const blob = new Blob([toCSV(list)], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `saffri-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (!list.length) {
    return (
      <section className="center-card">
        <p className="eyebrow eyebrow-sun">Dashboard</p>
        <h1>No invoices yet.</h1>
        <p className="lede">Invoices you create are kept in this browser. Make one and it shows up here, ready to track.</p>
        <Link to="/" className="btn btn-primary">Create an invoice</Link>
      </section>
    );
  }

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <p className="eyebrow eyebrow-sun">Dashboard</p>
          <h1>What you <em>really</em> earned</h1>
          <p className="lede">Each payment is valued in your invoice currency at the minute it arrived, using CoinMarketCap's historical prices.</p>
        </div>
        <div className="dash-actions">
          <button type="button" className="btn btn-ghost" onClick={exportCsv}>Export CSV</button>
          <Link to="/" className="btn btn-primary">New invoice</Link>
        </div>
      </header>

      <section className="totals">
        {byCurrency.map((g) => (
          <div className="total-card" key={g.currency}>
            <p className="eyebrow">{g.currency} · {g.count} invoice{g.count === 1 ? '' : 's'}</p>
            <div className="total-grid">
              <div><span>Invoiced</span><b><Count fromZero duration={900} value={g.invoiced} format={(n) => money(n, g.currency)} /></b></div>
              <div><span>Awaiting</span><b><Count fromZero duration={900} value={g.open} format={(n) => money(n, g.currency)} /></b></div>
              <div><span>Received (value on arrival)</span><b><Count fromZero duration={900} value={g.received} format={(n) => money(n, g.currency)} /></b></div>
              <div><span>Gained / lost to rate moves</span><b className={g.diff > 0 ? 'up' : g.diff < 0 ? 'down' : ''}><Count fromZero duration={900} value={g.diff} format={(n) => signedMoney(n, g.currency)} /></b></div>
            </div>
            <Bars list={list.filter((x) => x.invoice.currency === g.currency && x.settlement)} currency={g.currency} />
          </div>
        ))}
      </section>

      <section className="inv-list">
        {list.map((x, n) => (
          <InvoiceRow
            index={n}
            key={x.token}
            item={x}
            onChange={(patch) => setList(updateInvoice(x.token, patch))}
            onDelete={() => {
              if (window.confirm(`Remove ${x.invoice.number} from this browser? The payment link keeps working.`)) setList(removeInvoice(x.token));
            }}
          />
        ))}
      </section>
      <p className="muted small center">Stored only in this browser. Not tax or financial advice.</p>
    </div>
  );
}

function Bars({ list, currency }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(t);
  }, []);
  if (!list.length) return <p className="muted small">Record a payment to see invoiced vs. received.</p>;
  const rows = list.slice(0, 8);
  const max = Math.max(...rows.flatMap((x) => [x.invoice.total, x.settlement.valueAtReceipt]));
  return (
    <div className="bars" role="img" aria-label="Invoiced versus received value per invoice">
      {rows.map((x) => (
        <div className="bar-row" key={x.token} title={`${x.invoice.number}: invoiced ${money(x.invoice.total, currency)}, received ${money(x.settlement.valueAtReceipt, currency)}`}>
          <span className="bar-label">{x.invoice.number}</span>
          <div className="bar-track">
            <span className="bar bar-inv" style={{ width: grown ? `${(x.invoice.total / max) * 100}%` : 0 }} />
            <span className="bar bar-rec" style={{ width: grown ? `${(x.settlement.valueAtReceipt / max) * 100}%` : 0 }} />
          </div>
        </div>
      ))}
      <div className="bar-legend"><span className="sw sw-inv" /> Invoiced <span className="sw sw-rec" /> Received</div>
    </div>
  );
}

function InvoiceRow({ item, onChange, onDelete, index = 0 }) {
  const { invoice: i, settlement: s, token } = item;
  const [open, setOpen] = useState(false);
  const [coinId, setCoinId] = useState(i.coins[0]?.id);
  const [amount, setAmount] = useState('');
  const [when, setWhen] = useState(localNow());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const url = `${window.location.origin}/pay/${token}`;

  async function record(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await api.settle({ coinId, amount: Number(amount), time: new Date(when).toISOString(), currency: i.currency, invoiceTotal: i.total });
      onChange({ status: 'paid', settlement: res });
      setOpen(false);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`inv ${s ? 'is-paid' : ''}`} style={{ '--i': index }}>
      <div className="inv-main">
        <div>
          <p className="inv-num">{i.number} <span className={`pill ${s ? 'pill-ok' : 'pill-open'}`}>{s ? 'Paid' : 'Awaiting'}</span></p>
          <p className="muted small">{i.to?.name || 'Client'} · issued {dateLong(i.issued)} · due {dateLong(i.due)}</p>
        </div>
        <p className="inv-amt">{money(i.total, i.currency)}</p>
      </div>

      {s && (
        <div className="settle">
          <p>
            Received <b className="mono">{crypto(s.amount, COIN[s.coinId]?.decimals ?? 8)} {s.symbol}</b> on {dateTime(s.time)} →
            worth <b>{money(s.valueAtReceipt, i.currency)}</b> then
            {s.difference != null && (
              <span className={s.difference >= 0 ? 'up' : 'down'}> ({signedMoney(s.difference, i.currency)} vs invoice)</span>
            )}
            {s.valueNow != null && <> · <span className="muted">now {money(s.valueNow, i.currency)}</span></>}
          </p>
          <EvidenceChip evidence={s.evidence} />
        </div>
      )}

      <div className="inv-actions">
        <a className="btn btn-ghost btn-sm" href={`/pay/${token}`} target="_blank" rel="noreferrer">Client view ↗</a>
        <CopyButton text={url} label="Copy link" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen((o) => !o)}>{s ? 'Edit payment' : 'Record payment'}</button>
        <button type="button" className="btn btn-ghost btn-sm btn-danger" onClick={onDelete}>Remove</button>
      </div>

      {open && (
        <form className="record" onSubmit={record}>
          <label>Coin
            <select value={coinId} onChange={(e) => setCoinId(Number(e.target.value))}>
              {i.coins.map((c) => <option key={c.id} value={c.id}>{symbolOf(c.id)} — {c.network}</option>)}
            </select>
          </label>
          <label>Amount received
            <input type="number" min="0" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 598.12" />
          </label>
          <label>Arrived at <span className="muted small">({timeZone()})</span>
            <input type="datetime-local" required value={when} max={localNow()} onChange={(e) => setWhen(e.target.value)} />
          </label>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : 'Value it'}</button>
          {err && <p className="alert alert-bad">{err}</p>}
        </form>
      )}
    </article>
  );
}
