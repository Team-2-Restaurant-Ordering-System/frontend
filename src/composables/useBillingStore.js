import { reactive, watch } from 'vue';
import { loadJSON, saveJSON, uid } from '../utils/storage';
import { calcTotals, round2 } from '../utils/format';

const KEY = 'ros.billing.v2';

export const METHOD_LABELS = {
  card: 'Card / Tap',
  cash: 'Cash',
  qr: 'QR / Mobile',
  gift: 'Gift Card',
};

const ago = (min) => new Date(Date.now() - min * 60000).toISOString();
const L = (name, price, qty, note = '') => ({ name, price, qty, note, paid: false });

function session(o) {
  return { discountPercent: 0, payments: [], receiptId: '', requestedAt: '', ...o };
}

function seedReceipt(n, minutesAgo, table, server, guests, lines, tipPct, method, label) {
  const t = calcTotals(lines, 0);
  const tip = round2((t.total * tipPct) / 100);
  return {
    id: `REC-${n}`, sessionId: '', table, server, guests, lines, discountPercent: 0,
    ...t, tip, grandTotal: round2(t.total + tip),
    payments: [{ method, amount: t.total, tip }], methodLabel: label, paidAt: ago(minutesAgo),
  };
}

function seedState() {
  const split = [L('Ribeye Steak', 66, 1, 'Medium Rare • Bone marrow butter'), L('Pan-Seared Halibut', 38, 1, 'Lemon beurre blanc')];
  const splitPaid = round2(calcTotals(split, 0).total * 0.75);

  return {
    nextSession: 413,
    nextReceipt: 8493,
    sessions: [
      session({
        id: 'SESS-405', table: 'Table 04', server: 'Elena M.', guests: 4, seatedAt: ago(52), requestedAt: ago(6), phase: 'awaiting',
        lines: [
          L('Black Angus Tenderloin', 38, 2, '1x Medium Rare • 1x Medium • Truffle Butter'),
          L('Burrata Pugliese Salad', 18.5, 1, 'Heirloom Tomato • Basil Caviar'),
          L('San Pellegrino Sparkling 750ml', 7, 2, 'Fresh Lime Slice'),
          L('Classic Tiramisu Al Mascarpone', 11, 2, 'House Espresso • Cocoa Dust'),
        ],
      }),
      session({
        id: 'SESS-401', table: 'Table 08', server: 'Marcus V.', guests: 2, seatedAt: ago(41), requestedAt: ago(8), phase: 'awaiting',
        lines: [L('Wagyu Burger', 32, 1, 'Aged cheddar'), L('Handmade Truffle Tagliatelle', 26, 1, 'Parmigiano reggiano'), L('Craft Cola', 5, 2)],
      }),
      session({
        id: 'SESS-399', table: 'Table 11', server: 'Chloe D.', guests: 3, seatedAt: ago(70), requestedAt: ago(17), phase: 'awaiting',
        lines: split,
        payments: [{ id: 'pay_seed1', method: 'card', amount: splitPaid, tip: 0, kind: 'share', at: ago(12) }],
      }),
      session({
        id: 'SESS-412', table: 'Bar 02', server: 'Julian K.', guests: 1, seatedAt: ago(28), requestedAt: ago(3), phase: 'awaiting',
        lines: [L('Smoked Old Fashioned', 15, 1), L('Charcuterie Board', 24, 1, 'Cured meats • Pickles')],
      }),
      session({
        id: 'SESS-410', table: 'Table 02', server: 'Priya S.', guests: 2, seatedAt: ago(14), phase: 'dining',
        lines: [L('Heirloom Burrata & Peach Salad', 18.5, 1), L('Pan-Seared Halibut', 38, 2)],
      }),
      session({
        id: 'SESS-411', table: 'Patio 01', server: 'Elena M.', guests: 3, seatedAt: ago(6), phase: 'dining',
        lines: [L('Wagyu Burger', 32, 2), L('Sweet Potato Fries', 8.5, 1)],
      }),
    ],
    receipts: [
      seedReceipt(8492, 5, 'Table 01', 'David L.', 2, [L('Pan-Seared Halibut', 38, 1), L('Truffle Tagliatelle', 26, 1), L('Sparkling Water', 6.5, 2)], 20, 'card', 'Visa ****4129'),
      seedReceipt(8491, 14, 'Table 06', 'Elena M.', 2, [L('Burrata Salad', 18.5, 1), L('Wagyu Burger', 32, 1)], 12, 'cash', 'Cash'),
      seedReceipt(8490, 27, 'Table 12', 'Marcus V.', 6, [L('Chef Tasting Course', 98, 2), L('Wine Pairing', 55, 2)], 20, 'qr', 'Apple Pay'),
      seedReceipt(8489, 41, 'Bar Seat 04', 'Julian K.', 1, [L('Smoked Old Fashioned', 15, 2)], 20, 'card', 'Amex ****1004'),
    ],
  };
}

const state = reactive(loadJSON(KEY, null) ?? seedState());
watch(state, (v) => saveJSON(KEY, v), { deep: true });

export function useBillingStore() {
  const getSession = (id) => state.sessions.find((s) => s.id === id);
  const getReceipt = (id) => state.receipts.find((r) => r.id === id);
  const totalsFor = (s) => calcTotals(s.lines, s.discountPercent);
  const paidFor = (s) => round2(s.payments.reduce((n, p) => n + p.amount, 0));
  const balanceFor = (s) => Math.max(0, round2(totalsFor(s).total - paidFor(s)));

  return {
    state,
    getSession,
    getReceipt,
    totalsFor,
    paidFor,
    balanceFor,

    minutesSince: (iso, nowMs = Date.now()) => Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 60000)),

   tableNumber: (s) => {
  const table = s?.table

  // Backend Session: table is an object
  if (table && typeof table === 'object') {
    return table.table_number || `Table ${s.table_id ?? table.id ?? ''}`
  }

  // Local Session: table is a string
  if (typeof table === 'string') {
    return table.match(/\d+/)?.[0]?.padStart(2, '0')
      ?? table.slice(0, 2).toUpperCase()
  }

  return `Table ${s?.table_id ?? ''}`
},

    /** One guest's share when splitting evenly across the guests who haven't paid yet. */
    evenAmount(s) {
      const paidShares = s.payments.filter((p) => p.kind === 'share').length;
      const remaining = Math.max(1, s.guests - paidShares);
      const bal = balanceFor(s);
      return remaining === 1 ? bal : round2(bal / remaining);
    },

    /** Amount (with tax & service) for the selected, unpaid line indexes. */
    itemsAmount(s, indexes) {
      const picked = indexes.filter((i) => s.lines[i] && !s.lines[i].paid);
      if (!picked.length) return 0;
      const sum = (arr) => arr.reduce((n, i) => n + s.lines[i].price * s.lines[i].qty, 0);
      const unpaid = s.lines.map((l, i) => i).filter((i) => !s.lines[i].paid);
      const bal = balanceFor(s);
      if (picked.length === unpaid.length) return bal;
      const t = totalsFor(s);
      return Math.min(bal, round2(t.total * (sum(picked) / t.subtotal)));
    },

    createSession({ table, server = 'Cashier', guests = 1 }) {
      const id = `SESS-${state.nextSession++}`;
      state.sessions.push(session({ id, table: table.trim(), server, guests: Number(guests) || 1, seatedAt: new Date().toISOString(), phase: 'dining', lines: [] }));
      return id;
    },

    requestBill(id) {
      const s = getSession(id);
      if (s && s.phase === 'dining') {
        s.phase = 'awaiting';
        s.requestedAt = new Date().toISOString();
      }
    },

    // Only sessions without payments can be voided.
    voidSession(id) {
      const s = getSession(id);
      if (!s || s.payments.length) return false;
      state.sessions = state.sessions.filter((x) => x.id !== id);
      return true;
    },

    setMeta(id, patch) {
      const s = getSession(id);
      if (s) Object.assign(s, patch);
    },

    addLine(id, menuItem) {
      const s = getSession(id);
      if (!s || s.phase === 'closed') return;
      const line = s.lines.find((l) => l.name === menuItem.name && !l.paid);
      if (line) line.qty += 1;
      else s.lines.push(L(menuItem.name, menuItem.price, 1, menuItem.description || ''));
    },

    changeQty(id, index, delta) {
      const s = getSession(id);
      if (!s || s.payments.length || !s.lines[index]) return;
      s.lines[index].qty += delta;
      if (s.lines[index].qty <= 0) s.lines.splice(index, 1);
    },

    removeLine(id, index) {
      const s = getSession(id);
      if (s && !s.payments.length) s.lines.splice(index, 1);
    },

    /** Records a (possibly partial) payment. kind: 'full' | 'share' | 'items'. */
    charge(id, { method, amount, tip = 0, kind = 'full', lineIdx = [] }) {
      const s = getSession(id);
      if (!s || s.phase === 'closed') return null;
      const amt = Math.min(round2(amount), balanceFor(s));
      if (amt <= 0) return null;
      const payment = { id: uid('pay'), method, amount: amt, tip: round2(tip), kind, at: new Date().toISOString() };
      s.payments.push(payment);
      lineIdx.forEach((i) => {
        if (s.lines[i]) s.lines[i].paid = true;
      });
      return payment;
    },

    /** Closes a fully paid session, creates the receipt and returns its id. */
    settle(id) {
      const s = getSession(id);
      if (!s || s.phase === 'closed' || !s.lines.length || balanceFor(s) > 0.005) return null;
      const t = totalsFor(s);
      const tip = round2(s.payments.reduce((n, p) => n + p.tip, 0));
      const methods = [...new Set(s.payments.map((p) => p.method))];
      const receipt = {
        id: `REC-${state.nextReceipt++}`,
        sessionId: s.id, table: s.table, server: s.server, guests: s.guests,
        lines: s.lines.map((l) => ({ ...l })), discountPercent: s.discountPercent,
        ...t, tip, grandTotal: round2(t.total + tip),
        payments: s.payments.map((p) => ({ method: p.method, amount: p.amount, tip: p.tip })),
        methodLabel: methods.map((m) => METHOD_LABELS[m]).join(' + '),
        paidAt: new Date().toISOString(),
      };
      state.receipts.push(receipt);
      s.phase = 'closed';
      s.receiptId = receipt.id;
      return receipt.id;
    },
  };
}
