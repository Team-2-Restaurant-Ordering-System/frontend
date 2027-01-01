import { formatDuration, formatMoney, round2 } from '../../../utils/format.js'
import { computeElapsedMinutes, resolveOrderStation, resolveOrderTableLabel } from '../../../utils/kitchenOrders.js'

export const ORDER_WORKFLOW_STEPS = [
  {
    api: 'pending',
    label: 'Pending',
    shortLabel: 'Pending',
    description: 'Order received and waiting in the kitchen queue.',
    step: 1,
  },
  {
    api: 'preparing',
    label: 'In Kitchen',
    shortLabel: 'In Kitchen',
    description: 'Chefs and bar staff are actively preparing this order.',
    step: 2,
  },
  {
    api: 'ready',
    label: 'Ready to Serve',
    shortLabel: 'Ready',
    description: 'Plated at the pass and ready to deliver to the table.',
    step: 3,
  },
  {
    api: 'completed',
    label: 'Completed',
    shortLabel: 'Completed',
    description: 'Delivered to guests and fulfilled.',
    step: 4,
  },
]

export const ORDER_STATUS_OPTIONS = [
  ...ORDER_WORKFLOW_STEPS,
  {
    api: 'cancelled',
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    description: 'Ticket will not be prepared or served.',
    step: 0,
  },
]

export const CANCEL_REASON_PRESETS = [
  'Guest changed order',
  'Item out of stock',
  'Wait time too long',
  'Duplicate ticket',
  'Entered by mistake',
]

export const STATUS_BADGE_CLASSES = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  preparing: 'border-sky-200 bg-sky-50 text-sky-800',
  ready: 'border-[#1D4D3E]/25 bg-[#F2C94C]/35 text-[#1D4D3E]',
  completed: 'border-[#1D4D3E] bg-[#1D4D3E] text-[#FAF7EE]',
  cancelled: 'border-rose-200 bg-rose-50 text-rose-700',
}

export const NEXT_ACTION_MAP = {
  pending: { nextApi: 'preparing', label: 'Start Preparing' },
  preparing: { nextApi: 'ready', label: 'Mark Ready to Serve' },
  ready: { nextApi: 'completed', label: 'Mark Completed' },
}

export function normalizeOrderStatus(rawStatus) {
  const s = String(rawStatus || 'pending').toLowerCase()
  if (s === 'in_kitchen' || s === 'in_progress') return 'preparing'
  if (STATUS_BADGE_CLASSES[s]) return s
  return 'pending'
}

export function statusOptionFor(rawStatus) {
  const key = normalizeOrderStatus(rawStatus)
  return ORDER_STATUS_OPTIONS.find((opt) => opt.api === key) || ORDER_STATUS_OPTIONS[0]
}

export function formatOrderType(orderType) {
  const t = String(orderType || 'dine_in').toLowerCase()
  if (t === 'takeaway') return 'Takeaway'
  if (t === 'delivery') return 'Delivery'
  return 'Dine-in'
}

export function buildOrderViewModel(row, fallbackId = '') {
  if (!row) {
    return {
      id: fallbackId,
      orderNumber: fallbackId || '—',
      customer: '—',
      table: '—',
      zone: '',
      sessionCode: '',
      orderType: 'Dine-in',
      station: 'Kitchen',
      statusKey: 'pending',
      statusLabel: 'Pending',
      createdAt: '—',
      createdTime: '—',
      elapsed: '—',
      notes: '',
      items: [],
      itemCount: 0,
      subtotal: 0,
      total: 0,
      payments: [],
      paymentStatus: 'Unpaid',
      histories: [],
    }
  }

  const created = row.created_at ? new Date(row.created_at) : null
  const validCreated = created && !Number.isNaN(created.getTime())
  const statusKey = normalizeOrderStatus(row.status)
  const meta = statusOptionFor(statusKey)

  const items = Array.isArray(row.items)
    ? row.items.map((entry, idx) => {
        const menuItem = entry.menu_item || entry.menuItem || {}
        const unitPrice = round2(Number(entry.unit_price ?? menuItem.price ?? 0))
        const quantity = Number(entry.quantity || 1)
        return {
          key: `${entry.id || idx}-${menuItem.name || 'dish'}`,
          name: menuItem.name || entry.name || 'Menu Dish',
          detail: entry.note || menuItem.description || '',
          category: menuItem.category?.name || '',
          unitPrice,
          quantity,
          lineTotal: round2(unitPrice * quantity),
        }
      })
    : []

  const subtotal = round2(items.reduce((sum, item) => sum + item.lineTotal, 0))
  const totalAmount = round2(Number(row.total_amount || 0))
  const total = totalAmount > 0 ? totalAmount : subtotal
  const itemCount = items.length
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : Number(row.items_count || 0)

  const payments = Array.isArray(row.payments) ? row.payments : []
  const paidSum = round2(
    payments
      .filter((p) => String(p.status || '').toLowerCase() === 'paid')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0),
  )

  let paymentStatus = 'Pending at Checkout'
  if (statusKey === 'cancelled') paymentStatus = 'Voided'
  else if (paidSum >= total && total > 0) paymentStatus = 'Paid in Full'
  else if (paidSum > 0) paymentStatus = `Partial (${formatMoney(paidSum)})`

  const rawHistories = row.status_histories || row.statusHistories || []
  const histories = rawHistories.map((h) => {
    const dt = h.created_at ? new Date(h.created_at) : null
    const timeStr =
      dt && !Number.isNaN(dt.getTime())
        ? dt.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '—'
    const nextOpt = statusOptionFor(h.new_status || h.status)
    return {
      id: h.id,
      statusLabel: nextOpt.label,
      statusKey: nextOpt.api,
      note: h.note || '',
      actor: h.user?.name || 'System',
      at: timeStr,
    }
  })

  return {
    id: String(row.id || fallbackId),
    orderNumber: row.order_number || `ORD-${row.id || fallbackId}`,
    customer: row.session?.guest_name || row.user?.name || 'Walk-in Guest',
    table: resolveOrderTableLabel(row),
    zone: row.session?.table?.zone || '',
    sessionCode: row.session?.session_code || '',
    orderType: formatOrderType(row.order_type),
    station: resolveOrderStation(row, 'detailed'),
    statusKey,
    statusLabel: meta.label,
    createdAt: validCreated
      ? created.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      : 'Just now',
    createdTime: validCreated
      ? created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Just now',
    elapsed: validCreated ? formatDuration(computeElapsedMinutes(row.created_at)) : 'Now',
    notes: row.note || '',
    items,
    itemCount,
    subtotal,
    total,
    payments,
    paymentStatus,
    histories,
  }
}
