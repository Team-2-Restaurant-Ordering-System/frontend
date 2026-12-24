import { computed, ref } from 'vue'
import { api } from '../services/api'

export const ZONES = ['Main Dining Room', 'Patio & Veranda', 'Bar & High-Tops', 'Private Dining']
export const TABLE_STATUSES = ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Out of Service']
export const TABLE_SHAPES = ['Square', 'Round', 'Booth', 'High-Top', 'Banquet']

const tables = ref([])
const activeSessions = ref([])
const sessionHistory = ref([])
const orders = ref([])
const loading = ref(false)
const error = ref('')
let loadPromise
const payloadData = (response) => response?.data?.data ?? response?.data ?? response ?? []
const listData = (response) => {
  const value = payloadData(response)
  return Array.isArray(value) ? value : value?.data ?? value?.items ?? []
}
const title = (value = '') => String(value).replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
const statusIn = (value = '') => ({ available: 'Available', occupied: 'Occupied', reserved: 'Reserved', maintenance: 'Out of Service', cleaning: 'Cleaning' }[String(value).toLowerCase()] || title(value))
const statusOut = (value = '') => ({ Available: 'available', Occupied: 'occupied', Reserved: 'reserved', Cleaning: 'cleaning', 'Out of Service': 'maintenance' }[value] || String(value).toLowerCase())
const orderStatusIn = (value = '') => ({ pending: 'Pending', preparing: 'In Progress', ready: 'Ready', completed: 'Served', cancelled: 'Cancelled' }[String(value).toLowerCase()] || title(value))
const relativeDate = (value) => {
  if (!value) return 'Today'
  const day = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  today.setHours(0, 0, 0, 0)
  yesterday.setHours(0, 0, 0, 0)
  yesterday.setDate(yesterday.getDate() - 1)
  day.setHours(0, 0, 0, 0)
  if (day.getTime() === today.getTime()) return 'Today'
  if (day.getTime() === yesterday.getTime()) return 'Yesterday'
  return day.toLocaleDateString()
}

function mapTable(row) {
  const session = row.active_session || row.activeSession
  return { id: row.id, code: row.table_number ?? row.code ?? '', name: row.name || `Table ${row.table_number ?? row.code ?? ''}`, zone: row.zone || ZONES[0], capacity: Number(row.capacity || 2), shape: row.shape || 'Square', status: statusIn(row.status), qrCode: row.qr_token || row.qrCode || '', notes: row.notes || '', active_session: session }
}
function mapSession(row, tableList = tables.value) {
  const table = row.table || tableList.find((item) => String(item.id) === String(row.table_id ?? row.tableId))
  const id = row.id ?? row.session_code
  const start = row.started_at || row.created_at
  const end = row.closed_at || row.ended_at || null
  const durationEnd = end ? new Date(end).getTime() : Date.now()
  const sessionOrders = (row.orders || []).map(mapOrder)
  return { id, tableId: row.table_id ?? row.tableId ?? table?.id, tableCode: table?.code || row.table_code || '', zone: table?.zone || row.zone || '', guestName: row.guest_name || row.guestName || 'Walk-in Party', guests: Number(row.guest_count ?? row.guests ?? 1), server: row.server?.name || row.waiter?.name || row.user?.name || row.server_name || 'Unassigned', startedAt: start ? new Date(start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '', endedAt: end ? new Date(end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '', date: relativeDate(end), elapsedMinutes: start ? Math.max(1, Math.floor((durationEnd - new Date(start).getTime()) / 60000)) : 0, status: String(row.status).toLowerCase() === 'active' ? 'Dining' : title(row.status || 'Ordering'), notes: row.notes || '', orders: sessionOrders, raw: row }
}
function mapOrder(row) {
  const items = (row.items || []).map((item) => ({ name: item.menu_item?.name || item.menuItem?.name || item.name || 'Item', qty: Number(item.quantity ?? item.qty ?? 1), price: Number(item.unit_price ?? item.price ?? item.menu_item?.price ?? 0) }))
  const itemTypes = (row.items || []).map((item) => item.menu_item?.item_type || item.menuItem?.item_type || item.item_type).filter(Boolean)
  const station = row.station?.name || row.station_name || (itemTypes.length && itemTypes.every((type) => type === 'drink') ? 'Bar' : 'Kitchen')
  return { id: row.order_number || row.id, status: orderStatusIn(row.status), station, time: row.created_at ? new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '', items, raw: row }
}
export function calculateSessionSubtotal(session) {
  return (session?.orders || []).reduce((sum, order) => sum + (order.items || []).reduce((acc, item) => acc + item.price * item.qty, 0), 0)
}

async function load() {
  if (loadPromise) return loadPromise
  loading.value = true
  error.value = ''
  loadPromise = (async () => {
    try {
      const [tableResponse, sessionResponse, orderResponse] = await Promise.all([
        api.get('/restaurant-tables'), api.get('/dining-sessions'), api.get('/orders')
      ])
      tables.value = listData(tableResponse).map(mapTable)
      const rawSessions = listData(sessionResponse).map((row) => mapSession(row, tables.value))
      activeSessions.value = rawSessions.filter((session) => !['Closed', 'Cancelled'].includes(session.status))
      sessionHistory.value = rawSessions.filter((session) => ['Closed', 'Cancelled'].includes(session.status)).map((s) => ({ ...s, durationMinutes: s.elapsedMinutes, paymentMethod: '', subtotal: calculateSessionSubtotal(s), tax: 0, tip: 0, total: calculateSessionSubtotal(s) }))
      orders.value = listData(orderResponse).map((row) => ({ ...mapOrder(row), table: row.session?.table?.table_number || row.session?.table?.name || '', party: row.session?.guest_name || '', total: Number(row.total_amount || 0), sessionId: row.session_id }))
      activeSessions.value.forEach((session) => { if (!session.orders.length) session.orders = orders.value.filter((order) => String(order.sessionId) === String(session.id)) })
      const activeTableIds = new Set(activeSessions.value.map((session) => String(session.tableId)))
      tables.value.forEach((table) => { if (table.active_session || activeTableIds.has(String(table.id))) table.status = 'Occupied' })
    } catch (err) { error.value = err.message || 'Unable to load restaurant data.'; throw err }
    finally { loading.value = false; loadPromise = undefined }
  })()
  return loadPromise
}

export function useTablesAndSessions() {
  const tableStats = computed(() => ({ total: tables.value.length, available: tables.value.filter((t) => t.status === 'Available').length, occupied: tables.value.filter((t) => t.status === 'Occupied').length, reserved: tables.value.filter((t) => t.status === 'Reserved').length, cleaning: tables.value.filter((t) => t.status === 'Cleaning').length, totalSeats: tables.value.reduce((sum, t) => sum + t.capacity, 0) }))
  const sessionStats = computed(() => ({ activeCount: activeSessions.value.length, seatedGuests: activeSessions.value.reduce((sum, s) => sum + s.guests, 0), avgDuration: activeSessions.value.length ? Math.round(activeSessions.value.reduce((sum, s) => sum + s.elapsedMinutes, 0) / activeSessions.value.length) : 0, activeRevenue: activeSessions.value.reduce((sum, s) => sum + calculateSessionSubtotal(s) * 1.08, 0), todaySettledRevenue: sessionHistory.value.filter((s) => s.date === 'Today' && s.status === 'Closed').reduce((sum, s) => sum + s.total, 0) }))
  const getSessionForTable = (tableId) => activeSessions.value.find((s) => String(s.tableId) === String(tableId)) || null
  const refresh = load
  async function addTable(form) { const row = payloadData(await api.post('/restaurant-tables', { table_number: form.code.trim().toUpperCase(), name: form.name, zone: form.zone, capacity: Number(form.capacity), shape: form.shape, status: statusOut(form.status), notes: form.notes })); const table = mapTable(row); tables.value.push(table); return table }
  async function updateTable(id, form) { await api.put(`/restaurant-tables/${id}`, { table_number: form.code.trim().toUpperCase(), name: form.name, zone: form.zone, capacity: Number(form.capacity), shape: form.shape, status: statusOut(form.status), notes: form.notes }); await refresh(); return tables.value.find((t) => String(t.id) === String(id)) }
  async function deleteTable(id) { await api.delete(`/restaurant-tables/${id}`); tables.value = tables.value.filter((t) => String(t.id) !== String(id)) }
  async function updateTableStatus(id, status) { const row = tables.value.find((t) => String(t.id) === String(id)); if (!row) return; await api.patch(`/restaurant-tables/${id}`, { status: statusOut(status) }); row.status = status }
  async function startSession({ tableId, guestName, guests, notes }) { const response = await api.post('/dining-sessions', { table_id: Number(tableId), guest_name: guestName?.trim() || 'Walk-in Party', guest_count: Number(guests), notes: notes || '' }); const raw = payloadData(response); const full = raw.table ? raw : await api.get(`/dining-sessions/${raw.id}`).then(payloadData).catch(() => raw); const session = mapSession(full); activeSessions.value.unshift(session); const table = tables.value.find((t) => String(t.id) === String(tableId)); if (table) table.status = 'Occupied'; return session }
  async function updateSessionDetails(id, { guestName, guests, notes }) { await api.patch(`/dining-sessions/${id}`, { guest_name: guestName, guest_count: guests, notes }); const session = activeSessions.value.find((s) => String(s.id) === String(id)); if (session) Object.assign(session, { guestName: guestName?.trim() || 'Walk-in Party', guests: Number(guests), notes: notes || '' }) }
  async function closeSession(id) { await api.post(`/dining-sessions/${id}/close`, {}); const index = activeSessions.value.findIndex((s) => String(s.id) === String(id)); if (index < 0) return null; const [session] = activeSessions.value.splice(index, 1); session.status = 'Closed'; sessionHistory.value.unshift({ ...session, date: 'Today', subtotal: calculateSessionSubtotal(session), tax: 0, tip: 0, total: calculateSessionSubtotal(session), paymentMethod: '', endedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }); const table = tables.value.find((t) => String(t.id) === String(session.tableId)); if (table) table.status = 'Available'; return session }
  async function advanceOrder(order, nextStatus) { const status = nextStatus || ({ Pending: 'preparing', 'In Progress': 'ready', 'In Kitchen': 'ready', Ready: 'completed' }[order.status]); if (!status) return order; const result = payloadData(await api.patch(`/orders/${order.raw?.id ?? order.id}/status`, { status })); const mappedStatus = orderStatusIn(result.status || status); order.status = mappedStatus; orders.value.forEach((item) => { if (String(item.raw?.id ?? item.id) === String(order.raw?.id ?? order.id)) item.status = mappedStatus }); activeSessions.value.forEach((session) => session.orders.forEach((item) => { if (String(item.raw?.id ?? item.id) === String(order.raw?.id ?? order.id)) item.status = mappedStatus })); return order }
  return { tables, activeSessions, sessionHistory, orders, loading, error, refresh, tableStats, sessionStats, getSessionForTable, addTable, updateTable, deleteTable, updateTableStatus, startSession, updateSessionDetails, closeSession, advanceOrder }
}

