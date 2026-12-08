import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { guessCurrency, money, pct } from '../lib/format.js';
import { useFlash } from './motion.jsx';

// Live strip of CMC prices in the visitor's own currency. Refreshes every 30s.
export default function Ticker() {
  const [currency] = useState(guessCurrency);
  const [rates, setRates] = useState(null);

  useEffect(() => {
    let live = true;
    const pull = () => api.rates(currency).then((r) => live && setRates(r)).catch(() => {});
    pull();
    const t = setInterval(pull, 30_000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [currency]);

  if (!rates?.coins?.length) return <div className="ticker ticker-empty" />;
  const items = rates.coins;
  return (
    <div className="ticker" aria-label={`Live prices in ${currency} from CoinMarketCap`}>
      <div className="ticker-track">
        {[0, 1].map((dup) => (
          <div className="ticker-set" key={dup} aria-hidden={dup === 1}>
            {items.map((c) => <Tick key={c.id} c={c} currency={currency} />)}
            <span className="ticker-src">live · CoinMarketCap · {currency}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Tick({ c, currency }) {
  const flash = useFlash(c.price);
  return (
    <span className={`tick ${flash}`}>
      <b>{c.symbol}</b>
      <span>{money(c.price, currency, { maximumFractionDigits: c.price < 10 ? 4 : 2 })}</span>
      <span className={c.change24h >= 0 ? 'up' : 'down'}>{pct(c.change24h)}</span>
    </span>
  );
}
