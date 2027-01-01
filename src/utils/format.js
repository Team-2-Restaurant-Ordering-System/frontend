export const TAX_RATE = 0.08; // Sales tax
export const SERVICE_RATE = 0.1; // Service fee

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatMoney = (n) => money.format(Number(n) || 0);

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

export function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) return remMins ? `${hours}h ${remMins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours ? `${days}d ${remHours}h` : `${days}d`;
}

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/** discountPercent: 0-100. Tax and service fee are charged on the discounted subtotal. */
export function calcTotals(lines, discountPercent = 0) {
  const subtotal = round2(lines.reduce((s, l) => s + l.price * l.qty, 0));
  const pct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const discount = round2(subtotal * (pct / 100));
  const base = round2(subtotal - discount);
  const tax = round2(base * TAX_RATE);
  const service = round2(base * SERVICE_RATE);
  const fees = round2(tax + service);
  const total = round2(base + fees);
  return { subtotal, discount, tax, service, fees, total };
}
