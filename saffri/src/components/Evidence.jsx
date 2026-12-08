import { useEffect, useState } from 'react';
import { evidenceLog } from '../lib/api.js';

function line(e) {
  const t = e.status?.timestamp ? new Date(e.status.timestamp).toLocaleTimeString() : '';
  const credits = e.status?.credit_count != null ? `${e.status.credit_count} credit${e.status.credit_count === 1 ? '' : 's'}` : '';
  return [t, credits, e.cached ? 'cached' : '', e.mock ? 'MOCK' : ''].filter(Boolean).join(' · ');
}

// Inline receipt: which CMC endpoint answered this part of the page.
export function EvidenceChip({ evidence }) {
  const [open, setOpen] = useState(false);
  if (!evidence?.length) return null;
  return (
    <div className="evidence">
      <button type="button" className="evidence-chip" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="dot" /> Live from CoinMarketCap
        <span className="evidence-meta">{evidence.map((e) => e.endpoint.replace('GET ', '')).join(' + ')}</span>
        <span className="evidence-toggle">{open ? 'Hide' : 'Show call'}</span>
      </button>
      {open && (
        <div className="evidence-body">
          {evidence.map((e, i) => (
            <div key={i} className="evidence-item">
              <div className="evidence-head">
                <code>{e.endpoint}</code>
                <span>{line(e)}</span>
              </div>
              <pre>{JSON.stringify({ params: e.params, status: e.status }, null, 2)}</pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Floating log of every real API call made in this session.
export function EvidenceDrawer() {
  const [items, setItems] = useState(evidenceLog.get());
  const [open, setOpen] = useState(false);
  useEffect(() => evidenceLog.subscribe(setItems), []);
  return (
    <>
      <button type="button" className="drawer-tab" onClick={() => setOpen(true)} aria-label="Open API call log">
        <span className="dot" /> API calls <b>{items.length}</b>
      </button>
      {open && (
        <div className="drawer-scrim" onClick={() => setOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="CoinMarketCap API call log">
            <header>
              <h3>CoinMarketCap calls this session</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Close</button>
            </header>
            <p className="muted small">Every number on Saffri comes from one of these calls. The status block is CoinMarketCap's own response header.</p>
            {!items.length && <p className="muted">No calls yet — open a payment link or record a payment.</p>}
            {items.map((e, i) => (
              <div key={i} className="evidence-item">
                <div className="evidence-head">
                  <code>{e.endpoint}</code>
                  <span>{line(e)}</span>
                </div>
                <pre>{JSON.stringify({ params: e.params, http_status: e.http_status, status: e.status }, null, 2)}</pre>
              </div>
            ))}
          </aside>
        </div>
      )}
    </>
  );
}
