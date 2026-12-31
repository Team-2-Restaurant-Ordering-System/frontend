import { computed, reactive, ref } from 'vue'
import {
  createRestaurantTable,
  deleteRestaurantTable,
  fetchRestaurantTables,
  updateRestaurantTable,
} from '../services/restaurantTable.js'
import {
  closeDiningSession,
  createDiningSession,
  fetchDiningSessions,
  updateDiningSession,
} from '../services/diningSession.js'
import { fetchStaff } from '../services/staffService.js'
import { computeElapsedMinutes } from '../utils/kitchenOrders.js'
import { useAuth } from './useAuth.js'

export const ZONES = [
  'Main Dining Room',
  'Patio & Veranda',
  'Bar & High-Tops',
  'Private Dining',
]

export const TABLE_STATUSES = [
  'Available',
  'Occupied',
  'Reserved',
  'Cleaning',
  'Out of Service',
]

export const TABLE_SHAPES = [
  'Square',
  'Round',
  'Booth',
  'High-Top',
  'Banquet',
]

export const SERVERS = reactive([])

const tables = ref([])
const activeSessions = ref([])
const sessionHistory = ref([])
const loading = ref(false)
const loaded = ref(false)
const error = ref('')

const BACKEND_TO_UI_STATUS = {
  available: 'Available',
  occupied: 'Occupied',
  reserved: 'Reserved',
  cleaning: 'Cleaning',
  maintenance: 'Out of Service',
}

const UI_TO_BACKEND_STATUS = {
  Available: 'available',
  Occupied: 'occupied',
  Reserved: 'reserved',
  Cleaning: 'available',
  'Out of Service': 'maintenance',
}

function mapBackendOrderStatus(status) {
  const s = String(status || '').toLowerCase()
  if (s === 'ready' || s === 'completed') return 'Served'
  if (s === 'preparing' || s === 'in_kitchen' || s === 'in_progress') return 'In Kitchen'
  return 'Pending'
}

function formatClock(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function formatDateBadge(iso) {
  if (!iso) return 'Today'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Today'
  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  if (sameDay) return 'Today'
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function mapTableRow(row) {
  const apiStatus = String(row.status || 'available').toLowerCase()
  return {
    id: row.id,
    code: row.table_number || `T-${row.id}`,
    name: row.name || `Table ${row.table_number || row.id}`,
    zone: row.zone || ZONES[0],
    capacity: Number(row.capacity || 2),
    shape: row.shape || TABLE_SHAPES[0],
    status: BACKEND_TO_UI_STATUS[apiStatus] || 'Available',
    qrCode: row.qr_token || '',
    notes: row.notes || '',
  }
}

function mapSessionRow(row) {
  const mappedOrders = Array.isArray(row.orders)
    ? row.orders.map((order) => ({
        rawId: order.id,
        id: order.order_number ? `#${order.order_number}` : `#ORD-${order.id}`,
        time: formatClock(order.created_at),
        status: mapBackendOrderStatus(order.status),
        items: Array.isArray(order.items)
          ? order.items.map((item) => ({
              name: item.menu_item?.name || 'Dish',
              qty: Number(item.quantity || 1),
              price: Number(item.unit_price ?? item.menu_item?.price ?? 0),
            }))
          : [],
      }))
    : []

  const backendStatus = String(row.status || 'active').toLowerCase()
  let uiStatus = 'Dining'
  if (backendStatus === 'ordering' || (backendStatus === 'active' && mappedOrders.length === 0)) {
    uiStatus = 'Ordering'
  } else if (backendStatus === 'bill_requested') {
    uiStatus = 'Bill Requested'
  } else if (backendStatus === 'closed') {
    uiStatus = 'Settled'
  } else if (backendStatus === 'cancelled') {
    uiStatus = 'Cancelled'
  }

  const paidPayments = (Array.isArray(row.payments) ? row.payments : []).filter(
    (p) => String(p.status || '').toLowerCase() === 'paid',
  )
  const subtotal = calculateSessionSubtotal({ orders: mappedOrders })
  const paidSum = paidPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const methodLabel = paidPayments[0]?.payment_method
    ? paidPayments[0].payment_method.toUpperCase()
    : 'N/A'
  const serverName =
    row.orders?.[0]?.user?.name ||
    row.payments?.[0]?.user?.name ||
    SERVERS[0] ||
    'Floor Staff'

  const startIso = row.started_at || row.created_at
  const endIso = row.ended_at || row.updated_at

  return {
    rawId: row.id,
    id: row.session_code ? `#${row.session_code}` : `#SES-${row.id}`,
    tableId: row.table_id,
    tableCode: row.table?.table_number || `T-${row.table_id}`,
    zone: row.table?.zone || ZONES[0],
    guestName: row.guest_name || 'Walk-in Party',
    guests: Number(row.guest_count || 1),
    server: serverName,
    date: formatDateBadge(startIso),
    startedAt: formatClock(startIso),
    endedAt: formatClock(endIso),
    elapsedMinutes: computeElapsedMinutes(startIso),
    durationMinutes: computeElapsedMinutes(startIso, endIso),
    status: uiStatus,
    paymentMethod: methodLabel,
    subtotal,
    tax: 0,
    tip: 0,
    total: paidSum > 0 ? paidSum : subtotal,
    notes: row.notes || '',
    orders: mappedOrders,
  }
}

export function calculateSessionSubtotal(session) {
  if (!session?.orders) return 0
  return session.orders.reduce((sum, order) => {
    const orderTotal = (order.items || []).reduce((acc, item) => acc + item.price * item.qty, 0)
    return sum + orderTotal
  }, 0)
}

export async function loadTablesAndSessions(force = false) {
  if (!localStorage.getItem('token')) return
  if (loading.value || (loaded.value && !force)) return

  loading.value = true
  error.value = ''
  const { user, hasPermission } = useAuth()

  try {
    const requests = [
      fetchRestaurantTables(),
      fetchDiningSessions({ status: 'all' }),
    ]
    if (hasPermission('manage_users')) {
      requests.push(fetchStaff())
    }

    const [tableRes, sessionRes, staffRes] = await Promise.all(requests)

    if (staffRes) {
      const staffList = Array.isArray(staffRes?.data)
        ? staffRes.data
        : Array.isArray(staffRes)
          ? staffRes
          : []
      const names = staffList.map((member) => member.name).filter(Boolean)
      if (names.length) {
        SERVERS.splice(0, SERVERS.length, ...names)
      }
    }
    if (SERVERS.length === 0 && user.value?.name) {
      SERVERS.splice(0, SERVERS.length, user.value.name)
    }

    const rawTables = Array.isArray(tableRes?.data) ? tableRes.data : Array.isArray(tableRes) ? tableRes : []
    tables.value = rawTables.map(mapTableRow)

    const rawSessions = Array.isArray(sessionRes?.data)
      ? sessionRes.data
      : Array.isArray(sessionRes)
        ? sessionRes
        : []

    const active = []
    const history = []
    for (const row of rawSessions) {
      const mapped = mapSessionRow(row)
      const rawStatus = String(row.status || 'active').toLowerCase()
      if (rawStatus === 'closed' || rawStatus === 'cancelled') {
        history.push(mapped)
      } else {
        active.push(mapped)
      }
    }
    activeSessions.value = active
    sessionHistory.value = history
    loaded.value = true
  } catch (err) {
    error.value = err.message || 'Unable to load tables and dining sessions.'
  } finally {
    loading.value = false
  }
}

export function useTablesAndSessions() {
  if (!loaded.value && !loading.value && localStorage.getItem('token')) {
    loadTablesAndSessions()
  }

  const tableStats = computed(() => {
    const total = tables.value.length
    const available = tables.value.filter((t) => t.status === 'Available').length
    const occupied = tables.value.filter((t) => t.status === 'Occupied').length
    const reserved = tables.value.filter((t) => t.status === 'Reserved').length
    const cleaning = tables.value.filter((t) => t.status === 'Cleaning').length
    const totalSeats = tables.value.reduce((acc, t) => acc + Number(t.capacity || 0), 0)
    return { total, available, occupied, reserved, cleaning, totalSeats }
  })

  const sessionStats = computed(() => {
    const activeCount = activeSessions.value.length
    const seatedGuests = activeSessions.value.reduce((acc, s) => acc + Number(s.guests || 0), 0)
    const avgDuration = activeCount
      ? Math.round(activeSessions.value.reduce((acc, s) => acc + s.elapsedMinutes, 0) / activeCount)
      : 0
    const activeRevenue = activeSessions.value.reduce(
      (acc, s) => acc + calculateSessionSubtotal(s),
      0,
    )
    const todaySettledRevenue = sessionHistory.value
      .filter((s) => s.date === 'Today' && s.status === 'Settled')
      .reduce((acc, s) => acc + s.total, 0)

    return { activeCount, seatedGuests, avgDuration, activeRevenue, todaySettledRevenue }
  })

  function getSessionForTable(tableId) {
    return activeSessions.value.find((s) => s.tableId === tableId) || null
  }

  async function addTable(payload) {
    error.value = ''
    try {
      const code = payload.code.trim().toUpperCase()
      const res = await createRestaurantTable({
        table_number: code,
        name: payload.name?.trim() || `Table ${code}`,
        zone: payload.zone,
        capacity: Number(payload.capacity),
        shape: payload.shape,
        status: UI_TO_BACKEND_STATUS[payload.status] || 'available',
        notes: payload.notes?.trim() || null,
      })
      const created = mapTableRow(res.data)
      tables.value.unshift(created)
      return created
    } catch (err) {
      error.value = err.message || 'Unable to create restaurant table.'
      return null
    }
  }

  async function updateTable(id, payload) {
    error.value = ''
    const existing = tables.value.find((t) => t.id === id)
    if (!existing) return null
    try {
      const res = await updateRestaurantTable(id, {
        table_number: payload.code?.trim().toUpperCase() || existing.code,
        name: payload.name?.trim() || existing.name,
        zone: payload.zone ?? existing.zone,
        capacity: Number(payload.capacity ?? existing.capacity),
        shape: payload.shape ?? existing.shape,
        status: UI_TO_BACKEND_STATUS[payload.status] || 'available',
        notes: payload.notes?.trim() ?? null,
      })
      const updated = mapTableRow(res.data)
      Object.assign(existing, updated)
      return updated
    } catch (err) {
      error.value = err.message || 'Unable to update restaurant table.'
      return null
    }
  }

  async function deleteTable(id) {
    error.value = ''
    try {
      await deleteRestaurantTable(id)
      tables.value = tables.value.filter((t) => t.id !== id)
    } catch (err) {
      error.value = err.message || 'Unable to delete restaurant table.'
    }
  }

  async function updateTableStatus(id, status) {
    const existing = tables.value.find((t) => t.id === id)
    if (!existing) return
    const prev = existing.status
    existing.status = status
    try {
      await updateRestaurantTable(id, { status: UI_TO_BACKEND_STATUS[status] || 'available' })
      await loadTablesAndSessions(true)
    } catch (err) {
      existing.status = prev
      error.value = err.message || 'Unable to update table status.'
    }
  }

  async function startSession({ tableId, guestName, guests, notes }) {
    error.value = ''
    try {
      const res = await createDiningSession({
        table_id: Number(tableId),
        guest_name: guestName?.trim() || 'Walk-in Party',
        guest_count: Number(guests) || 2,
        notes: notes?.trim() || null,
      })
      await loadTablesAndSessions(true)
      return activeSessions.value.find((s) => s.rawId === res?.data?.id) || mapSessionRow(res.data)
    } catch (err) {
      error.value = err.message || 'Unable to start dining session.'
      return null
    }
  }

  function updateSessionStatus(sessionId, status) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    if (session) {
      session.status = status
    }
  }

  async function updateSessionDetails(sessionId, { guestName, guests, server, notes }) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    if (!session) return
    try {
      await updateDiningSession(session.rawId, {
        guest_name: guestName?.trim() || 'Walk-in Party',
        guest_count: Number(guests || session.guests),
        notes: notes?.trim() || null,
      })
      if (guestName !== undefined) session.guestName = guestName.trim() || 'Walk-in Party'
      if (guests !== undefined) session.guests = Number(guests)
      if (server !== undefined) session.server = server
      if (notes !== undefined) session.notes = notes.trim()
    } catch (err) {
      error.value = err.message || 'Unable to update dining session.'
    }
  }

  function transferSessionTable(sessionId, newTableId) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    const targetTable = tables.value.find((t) => t.id === newTableId)
    if (!session || !targetTable) return
    const oldTable = tables.value.find((t) => t.id === session.tableId)
    if (oldTable) oldTable.status = 'Available'
    targetTable.status = 'Occupied'
    session.tableId = targetTable.id
    session.tableCode = targetTable.code
    session.zone = targetTable.zone
  }

  async function settleSession(sessionId) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    if (!session) return null
    try {
      await closeDiningSession(session.rawId)
      await loadTablesAndSessions(true)
      return sessionHistory.value.find((s) => s.rawId === session.rawId) || session
    } catch (err) {
      error.value = err.message || 'Unable to settle dining session.'
      return null
    }
  }

  async function cancelSession(sessionId) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    if (!session) return null
    try {
      await closeDiningSession(session.rawId)
      await loadTablesAndSessions(true)
      return sessionHistory.value.find((s) => s.rawId === session.rawId) || session
    } catch (err) {
      error.value = err.message || 'Unable to cancel dining session.'
      return null
    }
  }

  return {
    tables,
    activeSessions,
    sessionHistory,
    tableStats,
    sessionStats,
    loading,
    error,
    refresh: () => loadTablesAndSessions(true),
    getSessionForTable,
    addTable,
    updateTable,
    deleteTable,
    updateTableStatus,
    startSession,
    updateSessionStatus,
    updateSessionDetails,
    transferSessionTable,
    settleSession,
    cancelSession,
  }
}
