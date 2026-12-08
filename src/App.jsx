import { NavLink, Route, Routes, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Ticker from './components/Ticker.jsx';
import Create from './pages/Create.jsx';
import Pay from './pages/Pay.jsx';
import Dashboard from './pages/Dashboard.jsx';
import How from './pages/How.jsx';
import { Logo } from './components/ui.jsx';
import { EvidenceDrawer } from './components/Evidence.jsx';

export default function App() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Saffri home"><Logo /></Link>
        <nav>
          <NavLink to="/" end>Create</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/how">How it works</NavLink>
        </nav>
      </header>

      <Ticker />

      <main className="page" key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<Create />} />
          <Route path="/pay/:token" element={<Pay />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/how" element={<How />} />
          <Route path="*" element={<section className="center-card"><h1>Nothing here.</h1><Link className="btn btn-primary" to="/">Go home</Link></section>} />
        </Routes>
      </main>

      <footer className="footer">
        <span>Prices by the <a href="https://coinmarketcap.com/api/" target="_blank" rel="noreferrer">CoinMarketCap API</a>.</span>
        <span>Saffri never holds funds · Not financial or tax advice.</span>
      </footer>
      <EvidenceDrawer />
    </div>
  );
}
