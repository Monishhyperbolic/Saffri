import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

// Five-petal mark: five = Mercury, planet of trade (see BRAND.md).
export function Mark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden="true" className="mark">
      <g className="mark-petals">
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} rx="6.5" ry="15" transform={`rotate(${r}) translate(0 -12)`} />
        ))}
      </g>
      <circle r="6.5" className="mark-core" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <Mark />
      <span className="logo-word">Saffri</span>
    </span>
  );
}

export function CopyButton({ text, label = 'Copy', className = '' }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1600);
  }
  return (
    <button type="button" className={`btn btn-ghost btn-sm ${className}`} onClick={copy}>
      {done ? 'Copied ✓' : label}
    </button>
  );
}

export function QR({ value, size = 168 }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!value) return;
    QRCode.toDataURL(value, { margin: 1, width: size * 2, errorCorrectionLevel: value.length > 300 ? 'L' : 'M', color: { dark: '#2A1B12', light: '#FFFBF4' } })
      .then(setSrc)
      .catch(() => setSrc(''));
  }, [value, size]);
  return src ? <img className="qr" src={src} width={size} height={size} alt="Wallet address QR code" /> : <div className="qr qr-empty" style={{ width: size, height: size }} />;
}

// Countdown ring for the 15-minute rate lock.
export function LockRing({ total, left }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / total));
  const mm = Math.floor(left / 60);
  const ss = String(Math.max(0, left % 60)).padStart(2, '0');
  return (
    <div className={`lockring ${left <= 60 ? 'is-low' : ''}`} role="timer" aria-label={`Rate locked for ${mm} minutes ${ss} seconds`}>
      <svg width="68" height="68" viewBox="0 0 68 68">
        <circle cx="34" cy="34" r={r} className="lockring-track" />
        <circle cx="34" cy="34" r={r} className="lockring-bar" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 34 34)" />
      </svg>
      <span className="lockring-time">{left > 0 ? `${mm}:${ss}` : '0:00'}</span>
    </div>
  );
}

export function Seal({ ok, children }) {
  return (
    <div className={`seal ${ok ? 'seal-ok' : 'seal-bad'}`}>
      <span>{children}</span>
    </div>
  );
}

export function Spinner() {
  return <span className="spinner" aria-label="Loading" />;
}
