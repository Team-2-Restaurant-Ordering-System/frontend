import { reactive, ref } from 'vue'
import { round2 } from '../utils/format'
import { getCurrentSettings } from './useSettings.js'
import { createDiningSession, closeDiningSession, fetchDiningSessions } from '../services/diningSession.js'
import { addOrderItem, createOrder, fetchOrders, removeOrderItem, cancelOrder, updateOrderStatus } from '../services/order.js'
import { createPayment, fetchPayments, updatePaymentStatus } from '../services/payment.js'

export const METHOD_LABELS = {
  card: 'Card / Tap',
  cash: 'Cash',
  qr: 'QR / Mobile',
  bank_transfer: 'Bank Transfer',
}

const state = reactive({
  sessions: [],
  receipts: [],
})

const loading = ref(false)
const loaded = ref(false)
const error = ref('')
const busy = ref(false)

function toBillingMethod(method) {
  const m = String(method || 'cash').toLowerCase()
  return METHOD_LABELS[m] ? m : 'cash'
}

function buildLineItemsFromOrders(orders = []) {
  const lines = []
  for (const order of orders) {
    if (String(order.status || '').toLowerCase() === 'cancelled') continue
    for (const item of order.items || []) {
      const price = Number(item.unit_price ?? item.menu_item?.price ?? 0)
      const qty = Number(item.quantity || 1)
      lines.push({
        orderId: order.id,
        itemId: item.id,
        menuItemId: item.menu_item_id,
        name: item.menu_item?.name || 'Menu Item',
        price,
        qty,
        note: item.note || '',
        paid: false,
      })
    }
  }
  return lines
}

function mapOrderSummaries(orders = [], allPayments = []) {
  return orders.map((o) => {
    const orderPayments = Array.isArray(o.payments) && o.payments.length
      ? o.payments
      : allPayments.filter((p) => Number(p.order_id) === Number(o.id))
    const paidAmount = round2(
      orderPayments
        .filter((p) => String(p.status || '').toLowerCase() === 'paid')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    )
    const pendingPayment = orderPayments.find(
      (p) => String(p.status || '').toLowerCase() === 'pending',
    ) || null
    const totalAmount = round2(Number(o.total_amount || 0))
    return {
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      totalAmount,
      paidAmount,
      remainingAmount: Math.max(0, round2(totalAmount - paidAmount)),
      pendingPayment,
    }
  })
}

function mapApiSession(row) {
  const rawOrders = Array.isArray(row.orders) ? row.orders : []
  const lines = buildLineItemsFromOrders(rawOrders)
  const rawPayments = Array.isArray(row.payments) && row.payments.length
    ? row.payments
    : rawOrders.flatMap((o) => o.payments || [])

  const orderSummaries = mapOrderSummaries(rawOrders, rawPayments)

  const paidPayments = rawPayments
    .filter((p) => String(p.status || '').toLowerCase() === 'paid')
    .map((p) => ({
      id: p.id,
      orderId: p.order_id,
      method: toBillingMethod(p.payment_method),
      amount: round2(Number(p.amount || 0)),
      tip: 0,
      kind: 'full',
      at: p.paid_at || p.created_at || new Date().toISOString(),
    }))

  const serverName =
    rawOrders[0]?.user?.name ||
    rawPayments[0]?.user?.name ||
    'Floor Staff'

  const statusLower = String(row.status || 'active').toLowerCase()
  const phase =
    statusLower === 'closed' || statusLower === 'cancelled'
      ? 'closed'
      : rawOrders.length > 0 || statusLower === 'bill_requested'
        ? 'awaiting'
        : 'dining'

  return {
    id: row.session_code || `SESS-${row.id}`,
    rawSessionId: row.id,
    tableId: row.table_id,
    table: row.table?.table_number || row.table?.name || `Table ${row.table_id}`,
    server: serverName,
    guests: Number(row.guest_count || 1),
    seatedAt: row.started_at || row.created_at || new Date().toISOString(),
    requestedAt: rawOrders[0]?.created_at || row.started_at || row.created_at || '',
    phase,
    discountPercent: 0,
    lines,
    orders: orderSummaries,
    payments: paidPayments,
    receiptId: paidPayments.length ? `REC-${row.id}` : '',
  }
}

function buildReceiptsFromApi(sessions, payments) {
  const receiptMap = new Map()

  for (const s of sessions) {
    if (!s.payments.length) continue
    const t = totalsForLines(s.lines, s.discountPercent)
    const paidSum = round2(s.payments.reduce((acc, p) => acc + p.amount, 0))
    const methods = [...new Set(s.payments.map((p) => p.method))]
    const latestPaidAt = s.payments
      .map((p) => p.at)
      .sort()
      .slice(-1)[0] || s.seatedAt

    const id = s.rawSessionId ? `REC-${s.rawSessionId}` : `REC-ORD-${s.standaloneOrderId || s.id}`
    receiptMap.set(id, {
      id,
      sessionId: s.id,
      table: s.table,
      server: s.server,
      guests: s.guests,
      lines: s.lines.map((l) => ({ ...l })),
      discountPercent: 0,
      taxRate: t.taxRate,
      subtotal: t.subtotal || paidSum,
      discount: 0,
      tax: t.tax,
      service: 0,
      fees: t.fees,
      total: paidSum || t.total,
      tip: 0,
      grandTotal: paidSum || t.total,
      payments: s.payments.map((p) => ({
        method: p.method,
        amount: p.amount,
        tip: p.tip || 0,
      })),
      methodLabel: methods.map((m) => METHOD_LABELS[m] || m).join(' + ') || 'Cash',
      paidAt: latestPaidAt,
    })
  }

  for (const p of payments) {
    if (String(p.status || '').toLowerCase() !== 'paid') continue
    const receiptId = p.dining_session_id
      ? `REC-${p.dining_session_id}`
      : p.order_id
        ? `REC-ORD-${p.order_id}`
        : `REC-PAY-${p.id}`
    if (receiptMap.has(receiptId)) continue

    const order = p.order || {}
    const lines = (order.items || []).map((item) => ({
      name: item.menu_item?.name || 'Menu Item',
      price: Number(item.unit_price ?? item.menu_item?.price ?? 0),
      qty: Number(item.quantity || 1),
      note: item.note || '',
    }))
    const amount = round2(Number(p.amount || 0))
    const method = toBillingMethod(p.payment_method)
    const tableName =
      p.dining_session?.table?.table_number ||
      order.session?.table?.table_number ||
      (order.order_type ? order.order_type.toUpperCase() : 'Takeaway')

    receiptMap.set(receiptId, {
      id: receiptId,
      sessionId: p.dining_session_id
        ? `SESS-${p.dining_session_id}`
        : order.order_number || `ORD-${p.order_id}`,
      table: tableName,
      server: p.user?.name || 'Cashier',
      guests: p.dining_session?.guest_count || 1,
      lines,
      discountPercent: 0,
      subtotal: amount,
      discount: 0,
      tax: 0,
      service: 0,
      fees: 0,
      total: amount,
      tip: 0,
      grandTotal: amount,
      payments: [{ method, amount, tip: 0 }],
      methodLabel: METHOD_LABELS[method] || method,
      paidAt: p.paid_at || p.created_at || new Date().toISOString(),
    })
  }

  return Array.from(receiptMap.values()).sort(
    (a, b) => new Date(b.paidAt) - new Date(a.paidAt),
  )
}

function totalsForLines(lines = [], discountPercent = 0) {
  const subtotal = round2(lines.reduce((sum, l) => sum + Number(l.price || 0) * Number(l.qty || 0), 0))
  const pct = Math.min(100, Math.max(0, Number(discountPercent) || 0))
  const discount = round2(subtotal * (pct / 100))
  const base = round2(Math.max(0, subtotal - discount))
  const taxRate = Math.min(30, Math.max(0, Number(getCurrentSettings()?.taxRate ?? 0)))
  const tax = round2(base * (taxRate / 100))
  return { subtotal, discount, taxRate, tax, service: 0, fees: tax, total: base }
}

export async function loadBillingStore(force = false) {
  if (!localStorage.getItem('token')) return
  if (loading.value || (loaded.value && !force)) return
  loading.value = true
  error.value = ''

  try {
    const [sessionRes, orderRes, paymentRes] = await Promise.allSettled([
      fetchDiningSessions({ status: 'all' }),
      fetchOrders({ per_page: 100 }),
      fetchPayments({ per_page: 100 }),
    ])

    const errors = []
    if (sessionRes.status === 'rejected') {
      errors.push(sessionRes.reason?.message || 'Unable to load dining sessions.')
    }
    if (orderRes.status === 'rejected') {
      errors.push(orderRes.reason?.message || 'Unable to load orders.')
    }
    if (paymentRes.status === 'rejected') {
      errors.push(paymentRes.reason?.message || 'Unable to load payments.')
    }
    if (errors.length) {
      error.value = errors[0]
    }

    const rawSessions =
      sessionRes.status === 'fulfilled'
        ? Array.isArray(sessionRes.value?.data)
          ? sessionRes.value.data
          : []
        : []

    const rawOrders =
      orderRes.status === 'fulfilled'
        ? Array.isArray(orderRes.value?.data?.data)
          ? orderRes.value.data.data
          : Array.isArray(orderRes.value?.data)
            ? orderRes.value.data
            : []
        : []

    const rawPayments =
      paymentRes.status === 'fulfilled'
        ? Array.isArray(paymentRes.value?.data?.data)
          ? paymentRes.value.data.data
          : Array.isArray(paymentRes.value?.data)
            ? paymentRes.value.data
            : []
        : []

    const mappedSessions = rawSessions.map(mapApiSession)

    // Include unpaid takeaway / standalone orders that have no dining session
    const standaloneOrders = rawOrders.filter(
      (o) => !o.session_id && !['cancelled', 'completed'].includes(String(o.status || '').toLowerCase()),
    )
    for (const order of standaloneOrders) {
      const orderSummaries = mapOrderSummaries([order], rawPayments)
      const summary = orderSummaries[0]
      if (summary.totalAmount > 0 && summary.remainingAmount <= 0.005) {
        continue
      }

      const lines = buildLineItemsFromOrders([order])
      const paidPayments = (order.payments || [])
        .filter((p) => String(p.status || '').toLowerCase() === 'paid')
        .map((p) => ({
          id: p.id,
          orderId: p.order_id,
          method: toBillingMethod(p.payment_method),
          amount: round2(Number(p.amount || 0)),
          tip: 0,
          kind: 'full',
          at: p.paid_at || p.created_at || new Date().toISOString(),
        }))

      mappedSessions.push({
        id: order.order_number || `ORD-${order.id}`,
        rawSessionId: null,
        standaloneOrderId: order.id,
        tableId: null,
        table: String(order.order_type || 'takeaway').toUpperCase(),
        server: order.user?.name || 'Counter',
        guests: 1,
        seatedAt: order.created_at || new Date().toISOString(),
        requestedAt: order.created_at || '',
        phase: 'awaiting',
        discountPercent: 0,
        lines,
        orders: orderSummaries,
        payments: paidPayments,
        receiptId: '',
      })
    }

    state.sessions = mappedSessions
    state.receipts = buildReceiptsFromApi(mappedSessions, rawPayments)
    loaded.value = true
  } catch (err) {
    error.value = err.message || 'Unable to load billing data.'
  } finally {
    loading.value = false
  }
}

export function useBillingStore() {
  if (!loaded.value && !loading.value && localStorage.getItem('token')) {
    loadBillingStore()
  }

  const getSession = (id) => state.sessions.find((s) => s.id === id)
  const getReceipt = (id) => state.receipts.find((r) => r.id === id)
  const totalsFor = (s) => totalsForLines(s?.lines || [], s?.discountPercent || 0)
  const paidFor = (s) => round2((s?.payments || []).reduce((n, p) => n + p.amount, 0))
  const balanceFor = (s) => Math.max(0, round2(totalsFor(s).total - paidFor(s)))

  return {
    state,
    loading,
    loaded,
    error,
    busy,
    refresh: () => loadBillingStore(true),
    getSession,
    getReceipt,
    totalsFor,
    paidFor,
    balanceFor,

    minutesSince: (iso, nowMs = Date.now()) =>
      Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 60000)),

    tableNumber: (s) =>
      String(s?.table || '').match(/\d+/)?.[0]?.padStart(2, '0') ??
      String(s?.table || 'TB').slice(0, 2).toUpperCase(),

    evenAmount(s) {
      const paidShares = s.payments.filter((p) => p.kind === 'share').length
      const remaining = Math.max(1, s.guests - paidShares)
      const bal = balanceFor(s)
      return remaining === 1 ? bal : round2(bal / remaining)
    },

    itemsAmount(s, indexes) {
      const picked = indexes.filter((i) => s.lines[i] && !s.lines[i].paid)
      if (!picked.length) return 0
      const sum = (arr) => arr.reduce((n, i) => n + s.lines[i].price * s.lines[i].qty, 0)
      const unpaid = s.lines.map((l, i) => i).filter((i) => !s.lines[i].paid)
      const bal = balanceFor(s)
      if (picked.length === unpaid.length) return bal
      const t = totalsFor(s)
      if (!t.subtotal) return 0
      return Math.min(bal, round2(t.total * (sum(picked) / t.subtotal)))
    },

    async createSession({ tableId, table, guests = 1 }) {
      error.value = ''
      if (tableId) {
        try {
          const res = await createDiningSession({
            table_id: Number(tableId),
            guest_name: 'Walk-in Party',
            guest_count: Number(guests) || 1,
          })
          await loadBillingStore(true)
          return res?.data?.session_code || `SESS-${res?.data?.id}`
        } catch (err) {
          error.value = err.message || 'Unable to start billing session.'
          return ''
        }
      }
      error.value = table ? `Table "${table}" requires an open table selection from Restaurant Tables.` : 'Select a table.'
      return ''
    },

    requestBill(id) {
      const s = getSession(id)
      if (s && s.phase === 'dining') {
        s.phase = 'awaiting'
        s.requestedAt = new Date().toISOString()
      }
    },

    async voidSession(id) {
      const s = getSession(id)
      if (!s || s.payments.length) return false
      try {
        for (const o of s.orders || []) {
          if (o.status !== 'cancelled' && o.status !== 'completed') {
            await cancelOrder(o.id, { reason: 'Voided at register' })
          }
        }
        if (s.rawSessionId) {
          await closeDiningSession(s.rawSessionId)
        }
        await loadBillingStore(true)
        return true
      } catch (err) {
        error.value = err.message || 'Unable to void session.'
        return false
      }
    },

    setMeta(id, patch) {
      const s = getSession(id)
      if (s) Object.assign(s, patch)
    },

    async addLine(id, menuItem) {
      const s = getSession(id)
      if (!s || s.phase === 'closed' || busy.value) return
      busy.value = true
      error.value = ''
      try {
        const targetOrder = (s.orders || []).find(
          (o) => !['cancelled', 'completed'].includes(String(o.status || '').toLowerCase()),
        )
        if (targetOrder) {
          await addOrderItem(targetOrder.id, { menu_item_id: menuItem.id, quantity: 1 })
        } else {
          await createOrder({
            session_id: s.rawSessionId || null,
            order_type: s.rawSessionId ? 'dine_in' : 'takeaway',
            items: [{ menu_item_id: menuItem.id, quantity: 1 }],
          })
        }
        await loadBillingStore(true)
      } catch (err) {
        error.value = err.message || 'Unable to add item to order.'
      } finally {
        busy.value = false
      }
    },

    async changeQty(id, index, delta) {
      const s = getSession(id)
      if (!s || s.payments.length || !s.lines[index]) return
      const line = s.lines[index]
      if (delta > 0 && line.orderId && line.menuItemId) {
        try {
          await addOrderItem(line.orderId, { menu_item_id: line.menuItemId, quantity: delta })
          await loadBillingStore(true)
        } catch (err) {
          error.value = err.message || 'Unable to update item quantity.'
        }
      } else if (delta < 0 && line.qty + delta <= 0) {
        await this.removeLine(id, index)
      }
    },

    async removeLine(id, index) {
      const s = getSession(id)
      if (!s || s.payments.length || !s.lines[index]) return
      const line = s.lines[index]
      if (!line.orderId || !line.itemId) return
      try {
        await removeOrderItem(line.orderId, line.itemId)
        await loadBillingStore(true)
      } catch (err) {
        error.value = err.message || 'Unable to remove item from order.'
      }
    },

    async charge(id, { method, amount, tip = 0, kind = 'full', lineIdx = [] }) {
      const s = getSession(id)
      if (!s || s.phase === 'closed' || busy.value) return null
      const amt = Math.min(round2(amount), balanceFor(s))
      if (amt <= 0) return null

      const apiMethod = ['cash', 'card', 'qr', 'bank_transfer'].includes(method) ? method : 'cash'
      const unpaidOrders = (s.orders || []).filter(
        (o) => String(o.status || '').toLowerCase() !== 'cancelled' && Number(o.remainingAmount || 0) > 0.005,
      )
      if (!unpaidOrders.length) {
        error.value = 'This session has no remaining unpaid balance on the backend.'
        return null
      }

      busy.value = true
      error.value = ''
      let remainingToAllocate = amt
      let lastPaymentId = null

      try {
        for (const order of unpaidOrders) {
          if (remainingToAllocate <= 0.005) break
          const chunkAmt = round2(Math.min(remainingToAllocate, order.remainingAmount))
          if (chunkAmt <= 0) continue

          if (
            order.pendingPayment &&
            Math.abs(Number(order.pendingPayment.amount) - chunkAmt) < 0.01 &&
            order.pendingPayment.payment_method === apiMethod
          ) {
            await updatePaymentStatus(order.pendingPayment.id, { status: 'paid' })
            lastPaymentId = order.pendingPayment.id
          } else {
            const created = await createPayment({
              order_id: order.id,
              amount: chunkAmt,
              payment_method: apiMethod,
            })
            const paymentId = created?.data?.id
            if (paymentId) {
              await updatePaymentStatus(paymentId, { status: 'paid' })
              lastPaymentId = paymentId
            }
          }

          remainingToAllocate = round2(remainingToAllocate - chunkAmt)
        }

        lineIdx.forEach((i) => {
          if (s.lines[i]) s.lines[i].paid = true
        })
        await loadBillingStore(true)
        return {
          id: lastPaymentId || `pay_${Date.now()}`,
          method: apiMethod,
          amount: amt,
          tip: round2(tip),
          kind,
          at: new Date().toISOString(),
        }
      } catch (err) {
        error.value = err.message || 'Payment submission failed.'
        return null
      } finally {
        busy.value = false
      }
    },

    async settle(id) {
      const s = getSession(id)
      if (!s || s.phase === 'closed' || !s.lines.length || balanceFor(s) > 0.005 || busy.value) {
        return null
      }
      busy.value = true
      error.value = ''
      try {
        if (s.rawSessionId) {
          await closeDiningSession(s.rawSessionId)
        } else if (s.standaloneOrderId) {
          try {
            await updateOrderStatus(s.standaloneOrderId, 'completed')
          } catch {
            // Cashiers without update_orders still settle payment cleanly
          }
        }
        await loadBillingStore(true)
        return s.rawSessionId
          ? `REC-${s.rawSessionId}`
          : s.standaloneOrderId
            ? `REC-ORD-${s.standaloneOrderId}`
            : state.receipts[0]?.id || ''
      } catch (err) {
        error.value = err.message || 'Unable to close dining session.'
        return null
      } finally {
        busy.value = false
      }
    },
  }
}
