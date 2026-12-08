import { useEffect, useMemo, useState } from 'react';
import { loadRisk, analyse, LEVEL_LABEL } from '../lib/risk.js';
import { money } from '../lib/format.js';
import { Count, Sparkline } from './motion.jsx';
import { EvidenceChip } from './Evidence.jsx';

const fmtPct = (n) => `±${n < 1 ? n.toFixed(2) : n.toFixed(1)}%`;

// "Which coin protects this payment best?" — built from 30 days of CMC history.
export default function RiskPanel({ currency, total, initialDays = 14, accepted = [], onAccept }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [days, setDays] = useState(initialDays);

  useEffect(() => setDays(initialDays), [initialDays]);
  useEffect(() => {
    let live = true;
    setData(null);
    setErr('');
    loadRisk(currency).then((d) => live && setData(d)).catch((e) => live && setErr(e.message));
    return () => {
      live = false;
    };
  }, [currency]);

  const rows = useMemo(() => (data ? analyse(data.coins, days) : []), [data, days]);
  const maxSwing = Math.max(1, ...rows.map((r) => r.swing || 0));
  const acceptedRows = rows.filter((r) => accepted.includes(r.id));
  const safest = rows[0];
  const riskiestAccepted = acceptedRows.at(-1);

  return (
    <section className="risk">
      <header className="risk-head">
        <div>
          <p className="eyebrow">Which coin protects this payment?</p>
          <h3>Payment-window risk</h3>
        </div>
        <span className="risk-days"><Count value={days} /> day{days === 1 ? '' : 's'}</span>
      </header>

      <label className="risk-slider">
        <span className="sr-only">Days until you're paid</span>
        <input type="range" min="1" max="30" value={days} onChange={(e) => setDays(Number(e.target.value))} />
        <span className="risk-scale"><span>1 day</span><span>until paid</span><span>30 days</span></span>
      </label>

      {err && <p className="alert alert-bad small">Couldn't load price history: {err}</p>}
      {!data && !err && <div className="skeleton-stack">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton skeleton-row" />)}</div>}

      {data && safest && (
        <p className="risk-verdict">
          Over <b>{days} day{days === 1 ? '' : 's'}</b>, <b>{safest.symbol}</b> is the steadiest ({fmtPct(safest.swing)}).
          {riskiestAccepted && riskiestAccepted.id !== safest.id && riskiestAccepted.swing > 2 && total > 0 && (
            <> {riskiestAccepted.symbol} could typically move <b>{money((total * riskiestAccepted.swing) / 100, currency, { maximumFractionDigits: 0 })}</b> on this invoice.</>
          )}
        </p>
      )}

      <ul className="risk-rows">
        {rows.map((r, i) => {
          const on = accepted.includes(r.id);
          return (
            <li key={r.id} className={`risk-row lvl-${r.level} ${on ? 'is-on' : ''} ${i === 0 ? 'is-best' : ''}`} style={{ '--i': i }}>
              {i === 0 && <span className="risk-best">★ Steadiest</span>}
              <div className="risk-top">
                <span className="coin-badge">{r.symbol}</span>
                <Sparkline series={r.series} key={`${r.id}-${currency}`} width={96} height={28} />
                <div className="risk-nums">
                  <b><Count value={r.swing} format={fmtPct} /></b>
                  <span className={`lvl-tag lvl-tag-${r.level}`}>{LEVEL_LABEL[r.level]}</span>
                </div>
                {onAccept && (
                  <button type="button" className={`btn btn-sm ${on ? 'btn-on' : 'btn-ghost'}`} onClick={() => onAccept(r.id, !on)} aria-pressed={on}>
                    {on ? 'Accepted ✓' : '+ Accept'}
                  </button>
                )}
              </div>
              <div className="risk-bar"><span style={{ width: `${Math.max(3, (r.swing / maxSwing) * 100)}%` }} /></div>
              <div className="risk-foot">
                {total > 0 && (
                  <span className="risk-range">
                    {money(total * (1 - r.swing / 100), currency, { maximumFractionDigits: 0 })} – {money(total * (1 + r.swing / 100), currency, { maximumFractionDigits: 0 })}
                  </span>
                )}
                <span className="risk-sub">
                  worst {days}-day move {r.worst.toFixed(r.worst < 1 ? 2 : 1)}%
                  {r.stable && r.pegWorst != null && <> · max off $1: {(r.pegWorst * 100).toFixed(2)}%</>}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {data && (
        <p className="muted small">
          Typical move = the range the price stayed inside about two days in three, from the last {data.days} days of daily CoinMarketCap prices in {currency}.
        </p>
      )}
      {data && <EvidenceChip evidence={data.evidence} />}
    </section>
  );
}
