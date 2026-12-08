import { Link } from 'react-router-dom';

const ENDPOINTS = [
  ['/v2/cryptocurrency/quotes/latest', 'Live price of USDT, USDC, BTC, ETH, SOL and BNB in the invoice currency (one batched call), plus a USD peg check for stablecoins.', 'Pay page, create-page estimate'],
  ['/v2/cryptocurrency/quotes/historical', '30 days of daily prices for every coin in the invoice currency (one batched call, cached 1h), plus USD history for stablecoins. Turned into the typical and worst move over the payment window, and the worst depeg.', 'Payment-window risk panel, pay page'],
  ['/v2/tools/price-conversion', 'With a `time`: what the coins received were worth the minute they arrived. Without: what they are worth now.', 'Dashboard → Record payment'],
  ['/v1/fiat/map', 'Every fiat currency CoinMarketCap can price in, so anyone can invoice in their own money.', 'Currency picker'],
];

export default function How() {
  return (
    <div className="how">
      <header className="how-head">
        <p className="eyebrow eyebrow-sun">How it works</p>
        <h1>A fair rate, <em>both ways.</em></h1>
        <p className="lede">
          Freelancers paid in crypto face two quiet problems: clients guess the conversion, and nobody knows what a payment was
          really worth when it landed. Saffri fixes both with CoinMarketCap data.
        </p>
      </header>

      <ol className="how-steps">
        <li>
          <h3>Write it in your money</h3>
          <p>Pick any currency CoinMarketCap supports. Add line items, tax and the coins you accept, with your own wallet addresses.</p>
        </li>
        <li>
          <h3>Pick the coin that protects you</h3>
          <p>30 days of CoinMarketCap history show how much each coin typically moves before the invoice is due, in your currency — so you know which coins to accept.</p>
        </li>
        <li>
          <h3>Share one signed link</h3>
          <p>The invoice lives inside the link, signed on the server. If anyone edits the amount or the wallet, the page says <b>Altered — do not pay</b>.</p>
        </li>
        <li>
          <h3>Client pays at a locked rate</h3>
          <p>The pay page converts the total at the live rate, rounds up so you're never short, and holds it for 15 minutes. Stablecoins get a peg check first.</p>
        </li>
        <li>
          <h3>See what you really earned</h3>
          <p>Record what arrived and when. Saffri values it at that minute's price and shows what you gained or lost to rate moves.</p>
        </li>
      </ol>

      <section className="how-card">
        <h2>CoinMarketCap endpoints used</h2>
        <table className="endpoints">
          <thead><tr><th>Endpoint</th><th>What it does here</th><th>Where</th></tr></thead>
          <tbody>
            {ENDPOINTS.map(([e, what, where]) => (
              <tr key={e}><td><code>{e}</code></td><td>{what}</td><td>{where}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">Tap <b>API calls</b> at the bottom-right of any page to see every real request made in your session, with CoinMarketCap's own status block (timestamp, credits used).</p>
      </section>

      <section className="faq">
        <details><summary>Does Saffri hold my money?</summary><p>No. Clients pay straight to the wallet addresses you enter. Saffri only quotes and records.</p></details>
        <details><summary>Where are invoices stored?</summary><p>Inside the payment link itself, and in your own browser for the dashboard. No accounts, no database. Export to CSV any time.</p></details>
        <details><summary>What if the price moves while my client pays?</summary><p>The rate is locked for 15 minutes and the amount is rounded up. For an exact amount, accept stablecoins.</p></details>
        <details><summary>Is this tax advice?</summary><p>No. The dashboard shows market values from CoinMarketCap to help your records. Check local rules with an accountant.</p></details>
      </section>

      <div className="center"><Link to="/" className="btn btn-primary btn-lg">Create an invoice</Link></div>
    </div>
  );
}
