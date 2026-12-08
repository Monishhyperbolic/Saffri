import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import InvoicePaper from '../components/InvoicePaper.jsx';
import { EvidenceChip } from '../components/Evidence.jsx';
import { CopyButton, LockRing, QR, Seal, Spinner } from '../components/ui.jsx';
import { api, peekToken } from '../lib/api.js';
import { COIN } from '../lib/coins.js';
import { money, crypto, coinAmount, pct, dateTime, timeZone, shortAddress } from '../lib/format.js';
import { Count, Tilt, Sparkline } from '../components/motion.jsx';
import { loadRisk, analyse } from '../lib/risk.js';

function paymentUri(symbol, address, amount) {
  if (symbol === 'BTC') return `bitcoin:${address}?amount=${amount}`;
  return address;
}

export default function Pay() {
  const { token } = useParams();
  const invoice = useMemo(() => peekToken(token || ''), [token]);
  const [verified, setVerified] = useState(null); // null = checking
  const [rates, setRates] = useState(null);
  const [rateErr, setRateErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [coinId, setCoinId] = useState(invoice?.coins?.[0]?.id);
  const [now, setNow] = useState(Date.now());
  const [tx, setTx] = useState('');
  const [risk, setRisk] = useState(null);

  useEffect(() => {
    if (!invoice?.currency) return;
    loadRisk(invoice.currency).then(setRisk).catch(() => setRisk(null));
  }, [invoice?.currency]);

  useEffect(() => {
    if (!token) return;
    api.verify(token).then((r) => setVerified(r)).catch((e) => setVerified({ valid: false, reason: e.message }));
  }, [token]);

  const loadRates = useCallback(() => {
    if (!invoice) return;
    setLoading(true);
    setRateErr('');
    api
      .rates(invoice.currency)
      .then((r) => setRates({ ...r, receivedAt: Date.now() }))
      .catch((e) => setRateErr(e.message))
      .finally(() => setLoading(false));
  }, [invoice]);

  useEffect(loadRates, [loadRates]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!invoice) {
    return (
      <section className="center-card">
        <h1>This link doesn't open an invoice.</h1>
        <p className="lede">It may have been cut off when it was copied. Ask the sender for the full link.</p>
        <Link className="btn btn-primary" to="/">Make your own invoice</Link>
      </section>
    );
  }

  const tampered = verified && !verified.valid;
  const riskRows = risk ? analyse(risk.coins, 7, invoice.coins.map((c) => c.id)) : [];
  const steadiestId = riskRows.length > 1 ? riskRows[0].id : null;
  const riskOf = (id) => riskRows.find((r) => r.id === id);
  const lockTotal = rates?.lockSeconds || 900;
  const left = rates ? Math.max(0, Math.round(lockTotal - (now - rates.receivedAt) / 1000)) : lockTotal;
  const expired = rates && left <= 0;

  const choice = invoice.coins.find((c) => c.id === coinId) || invoice.coins[0];
  const meta = COIN[choice?.id] || {};
  const rate = rates?.coins?.find((c) => c.id === choice?.id);
  const amount = rate ? coinAmount(invoice.total, rate.price, rate.decimals) : null;
  const overdue = invoice.due && new Date(`${invoice.due}T23:59:59`) < new Date();
  const lockedUntil = rates ? new Date(rates.receivedAt + lockTotal * 1000) : null;

  const note = `Paid invoice ${invoice.number}: ${amount != null ? crypto(amount, rate?.decimals) : ''} ${meta.symbol} on ${choice?.network} to ${choice?.address}${tx ? `\nTransaction: ${tx}` : ''}`;

  return (
    <div className="pay">
      {tampered && (
        <div className="alert alert-bad alert-big">
          <b>Do not pay this link.</b> {verified.reason || 'It was changed after it was issued.'} Contact {invoice.from?.name || 'the sender'} directly.
        </div>
      )}

      <section className="pay-grid">
        <div className="pay-paper">
          <Tilt>
            <InvoicePaper
              invoice={invoice}
              stamp={verified == null ? null : <Seal ok={verified.valid}>{verified.valid ? 'Verified' : 'Altered'}</Seal>}
            />
          </Tilt>
        </div>

        <div className={`pay-panel ${tampered ? 'is-disabled' : ''}`}>
          <div className="pay-panel-head">
            <div>
              <p className="eyebrow">Amount due</p>
              <p className="pay-fiat">{money(invoice.total, invoice.currency)}</p>
              {overdue && <span className="pill pill-warn">Past due date</span>}
            </div>
            {rates && !expired && !tampered && <LockRing total={lockTotal} left={left} />}
          </div>

          <p className="eyebrow mt">Choose how to pay</p>
          <div className="coin-tabs" role="tablist">
            {invoice.coins.map((c) => {
              const r = rates?.coins?.find((x) => x.id === c.id);
              return (
                <button key={c.id} role="tab" aria-selected={c.id === choice?.id} className={`coin-tab ${c.id === choice?.id ? 'is-active' : ''}`} onClick={() => setCoinId(c.id)} type="button">
                  <span className="coin-badge">{COIN[c.id]?.symbol}</span>
                  <span className="coin-tab-net">{c.network}</span>
                  {r?.stable && r.onPeg === false && <span className="pill pill-bad">Off peg</span>}
                  {c.id === steadiestId && <span className="pill pill-ok">Steadiest</span>}
                </button>
              );
            })}
          </div>

          {rateErr && (
            <div className="alert alert-bad">
              Couldn't get live rates: {rateErr} <button type="button" className="btn btn-ghost btn-sm" onClick={loadRates}>Retry</button>
            </div>
          )}

          {!rates && !rateErr && <div className="pay-loading"><Spinner /> Pricing at the live CoinMarketCap rate…</div>}

          {tampered && (
            <div className="alert alert-bad">
              Payment details are hidden because this link was edited after it was issued. The amount or wallet may not be the sender's.
            </div>
          )}

          {!tampered && rates && rate && (
            <>
              <div className={`send-box ${expired ? 'is-expired' : ''}`} key={choice.id}>
                <p className="eyebrow">Send exactly</p>
                <p className="send-amount">
                  <Count className="mono" value={amount} format={(n) => crypto(n, rate.decimals)} /> <span className="send-sym">{rate.symbol}</span>
                  <CopyButton text={String(amount)} label="Copy amount" />
                </p>
                <p className="send-net">on <b>{choice.network}</b></p>

                <div className="send-addr">
                  <QR value={paymentUri(rate.symbol, choice.address, amount)} size={150} />
                  <div className="send-addr-text">
                    <p className="eyebrow">To this address</p>
                    <code className="addr">{choice.address}</code>
                    <CopyButton text={choice.address} label="Copy address" />
                    <p className="hint warn-line">Send only {rate.symbol} on {choice.network}. Other networks can lose the funds.</p>
                  </div>
                </div>

                {expired && (
                  <div className="expired-veil">
                    <p>Rate lock expired.</p>
                    <button type="button" className="btn btn-primary" onClick={loadRates} disabled={loading}>{loading ? <Spinner /> : 'Get a fresh rate'}</button>
                  </div>
                )}
              </div>

              <dl className="rate-facts">
                <div>
                  <dt>Rate</dt>
                  <dd>1 {rate.symbol} = {money(rate.price, invoice.currency, { maximumFractionDigits: rate.price < 10 ? 4 : 2 })}</dd>
                </div>
                <div>
                  <dt>Locked until</dt>
                  <dd>{lockedUntil ? lockedUntil.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—'} <span className="muted small">({timeZone()})</span></dd>
                </div>
                <div>
                  <dt>24h move</dt>
                  <dd className={rate.change24h > 0 ? 'up' : rate.change24h < 0 ? 'down' : ''}>{pct(rate.change24h)}</dd>
                </div>
                {riskOf(rate.id) && (
                  <div>
                    <dt>30-day price ({invoice.currency})</dt>
                    <dd className="trend"><Sparkline series={riskOf(rate.id).series} width={110} height={28} key={rate.id} /> <span className="muted small">±{riskOf(rate.id).swing.toFixed(riskOf(rate.id).swing < 1 ? 2 : 1)}% a week</span></dd>
                  </div>
                )}
                {rate.stable && (
                  <div>
                    <dt>Peg check</dt>
                    <dd className={rate.onPeg ? 'up' : 'down'}>
                      {rate.pegUsd != null ? `$${rate.pegUsd.toFixed(4)}` : '—'} {rate.onPeg ? '· on peg' : '· off peg — consider another coin'}
                    </dd>
                  </div>
                )}
              </dl>

              {!rate.stable && Math.abs(rate.change24h || 0) >= 2 && (
                <p className="hint">{rate.symbol} moved {pct(rate.change24h)} in 24 hours. If you want the amount to land exactly, a stablecoin avoids price swings.</p>
              )}

              <EvidenceChip evidence={[...rates.evidence, ...(risk?.evidence || [])]} />

              <details className="after-pay">
                <summary>I've sent it — tell {invoice.from?.name || 'the sender'}</summary>
                <label>Transaction hash (optional)
                  <input className="mono" value={tx} onChange={(e) => setTx(e.target.value)} placeholder="0x… or tx id" />
                </label>
                <div className="share-row">
                  {invoice.from?.email && (
                    <a className="btn btn-primary btn-sm" href={`mailto:${invoice.from.email}?subject=${encodeURIComponent(`Payment sent — ${invoice.number}`)}&body=${encodeURIComponent(note)}`}>Email {invoice.from.name || 'sender'}</a>
                  )}
                  <CopyButton text={note} label="Copy payment note" />
                </div>
                <p className="muted small">Priced at {dateTime(rates.servedAt)}. Saffri never holds funds — the payment goes straight to {shortAddress(choice.address)}.</p>
              </details>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
