// Freelancer-side storage. Invoices you create are kept in this browser only —
// Saffri has no accounts and no database. Export to CSV any time.

const KEY = 'saffri.invoices.v1';

export function loadInvoices() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* private mode / storage full */
  }
  return list;
}

export function addInvoice(token, invoice) {
  const list = loadInvoices().filter((x) => x.token !== token);
  return save([{ token, invoice, status: 'open', settlement: null, savedAt: new Date().toISOString() }, ...list]);
}

export function updateInvoice(token, patch) {
  return save(loadInvoices().map((x) => (x.token === token ? { ...x, ...patch } : x)));
}

export function removeInvoice(token) {
  return save(loadInvoices().filter((x) => x.token !== token));
}

export function toCSV(list) {
  const head = ['number', 'client', 'currency', 'invoice_total', 'status', 'coin', 'amount_received', 'received_at', 'value_at_receipt', 'difference', 'value_now'];
  const rows = list.map(({ invoice: i, status, settlement: s }) => [
    i.number, i.to?.name || '', i.currency, i.total, status,
    s?.symbol || '', s?.amount ?? '', s?.time || '', s?.valueAtReceipt?.toFixed(2) ?? '',
    s?.difference?.toFixed(2) ?? '', s?.valueNow?.toFixed(2) ?? '',
  ]);
  return [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}
