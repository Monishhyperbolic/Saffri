import { useEffect, useMemo, useRef, useState } from 'react';

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Animated number: eases from the previous value to the new one.
export function Count({ value, format = (n) => n.toFixed(0), duration = 650, className, fromZero = false }) {
  const [shown, setShown] = useState(fromZero ? 0 : value ?? 0);
  const from = useRef(fromZero ? 0 : value ?? 0);
  useEffect(() => {
    if (value == null || Number.isNaN(value)) return;
    if (reducedMotion()) {
      setShown(value);
      from.current = value;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / duration);
      const e = 1 - (1 - k) ** 3;
      setShown(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value, duration]);
  return <span className={className}>{value == null ? '—' : format(shown)}</span>;
}

// Adds a brief green/red flash when a live number changes.
export function useFlash(value) {
  const prev = useRef(value);
  const [cls, setCls] = useState('');
  useEffect(() => {
    if (prev.current != null && value != null && value !== prev.current) {
      setCls(value > prev.current ? 'flash-up' : 'flash-down');
      const t = setTimeout(() => setCls(''), 900);
      prev.current = value;
      return () => clearTimeout(t);
    }
    prev.current = value;
  }, [value]);
  return cls;
}

// Gentle 3D tilt that follows the pointer (mouse only).
export function Tilt({ children, max = 5, className = '' }) {
  const ref = useRef(null);
  function move(e) {
    if (e.pointerType !== 'mouse' || reducedMotion()) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--ry', `${x * max}deg`);
    ref.current.style.setProperty('--rx', `${-y * max}deg`);
    ref.current.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    ref.current.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  }
  function leave() {
    ref.current.style.setProperty('--ry', '0deg');
    ref.current.style.setProperty('--rx', '0deg');
  }
  return (
    <div ref={ref} className={`tilt ${className}`} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </div>
  );
}

// Saffron petals drifting down — plays once when a link is created.
export function PetalBurst({ count = 26 }) {
  const petals = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.9,
        dur: 2.2 + Math.random() * 1.6,
        rot: Math.random() * 360,
        drift: (Math.random() - 0.5) * 160,
        size: 10 + Math.random() * 12,
        hue: i % 3,
      })),
    [count]
  );
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 4200);
    return () => clearTimeout(t);
  }, []);
  if (done || reducedMotion()) return null;
  return (
    <div className="petals" aria-hidden="true">
      {petals.map((p, i) => (
        <span
          key={i}
          className={`petal petal-${p.hue}`}
          style={{
            left: `${p.left}%`, width: p.size, height: p.size * 2.1,
            animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
            '--rot': `${p.rot}deg`, '--drift': `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

// Tiny price line; draws itself in.
export function Sparkline({ series, width = 120, height = 34, className = '' }) {
  if (!series?.length) return <svg width={width} height={height} />;
  const ps = series.map((x) => x.p);
  const min = Math.min(...ps);
  const max = Math.max(...ps);
  const span = max - min || max * 0.001 || 1;
  const pts = ps.map((p, i) => [(i / (ps.length - 1)) * (width - 4) + 2, height - 3 - ((p - min) / span) * (height - 6)]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  const up = ps.at(-1) >= ps[0];
  const area = `${d}L${pts.at(-1)[0].toFixed(1)},${height}L${pts[0][0].toFixed(1)},${height}Z`;
  return (
    <svg className={`spark ${up ? 'spark-up' : 'spark-down'} ${className}`} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path className="spark-area" d={area} />
      <path className="spark-line" d={d} pathLength="1" />
      <circle className="spark-dot" cx={pts.at(-1)[0]} cy={pts.at(-1)[1]} r="2.6" />
    </svg>
  );
}
