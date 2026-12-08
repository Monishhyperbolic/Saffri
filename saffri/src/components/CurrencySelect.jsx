import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { POPULAR, FALLBACK_FIAT } from '../lib/currencies.js';

let cached = null;
function loadFiat() {
  if (!cached) {
    cached = api
      .fiat()
      .then((r) => (r.currencies?.length ? r.currencies : FALLBACK_FIAT))
      .catch(() => FALLBACK_FIAT);
  }
  return cached;
}

export default function CurrencySelect({ value, onChange, id }) {
  const [list, setList] = useState(FALLBACK_FIAT);
  useEffect(() => {
    loadFiat().then(setList);
  }, []);
  const popular = POPULAR.map((c) => list.find((f) => f.code === c)).filter(Boolean);
  const hasValue = list.some((f) => f.code === value);
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {!hasValue && <option value={value}>{value}</option>}
      <optgroup label="Popular">
        {popular.map((f) => (
          <option key={`p-${f.code}`} value={f.code}>{f.code} — {f.name}</option>
        ))}
      </optgroup>
      <optgroup label={`All ${list.length} currencies`}>
        {list.map((f) => (
          <option key={f.code} value={f.code}>{f.code} — {f.name}</option>
        ))}
      </optgroup>
    </select>
  );
}
