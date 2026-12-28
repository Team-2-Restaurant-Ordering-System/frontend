// Admin dashboard and staff APIs (see API_DOCUMENTATION.md)
import { api } from './api'

export async function getStaff() {
  const staff = []
  let page = 1
  let lastPage = 1
  do {
    const res = await api.get(`/admin/staff?page=${page}`)
    staff.push(...res.data)
    lastPage = res.last_page
    page += 1
  } while (page <= lastPage)
  return staff
}

export const createStaff = (data) => api.post('/admin/staff', data)
export const updateStaff = (id, data) => api.put(`/admin/staff/${id}`, data)
export const setStaffStatus = (id, status) => api.patch(`/admin/staff/${id}/status`, { status })
export const deleteStaff = (id) => api.delete(`/admin/staff/${id}`)
export const getRoles = async () => (await api.get('/admin/roles')).roles

const ORDER_STATUS = { pending: 'Pending', preparing: 'In Kitchen', ready: 'Ready', completed: 'Settled', cancelled: 'Cancelled' }
const ZONE_COLORS = ['#166534', '#ea580c', '#ca8a04']

function toOrder(order) {
  const minutes = order.created_at ? Math.max(0, Math.floor((Date.now() - new Date(order.created_at)) / 60000)) : 0
  const items = (order.items ?? [])
    .map((item) => `${(item.menu_item ?? item.menuItem)?.name ?? 'Item'} x${item.quantity}`)
    .join(', ')
  return {
    id: `#${order.order_number ?? order.id}`,
    table: order.session?.table?.table_number ?? '-',
    party: order.session?.guest_count ? `${order.session.guest_count} guests` : '-',
    items: items || '-',
    elapsed: `${minutes}m`,
    minutes,
    status: ORDER_STATUS[order.status] ?? order.status,
    total: `$${Number(order.total_amount ?? 0).toFixed(2)}`,
  }
}

export async function getDashboard() {
  const res = await api.get('/admin/dashboard')
  const k = res.kpis
  return {
    stats: {
      totalOrders: k.today_orders,
      activeTables: k.occupied_tables,
      totalTables: k.total_tables,
      occupancy: k.total_tables ? Math.round((k.occupied_tables / k.total_tables) * 100) : 0,
      covers: k.seated_guests,
      availableTables: k.available_tables,
      reservedTables: k.reserved_tables,
      revenue: `$${Number(k.today_revenue).toFixed(2)}`,
    },
    pipeline: {
      active: k.pending_orders + k.in_kitchen_orders + k.ready_orders,
      pending: k.pending_orders,
      inKitchen: k.in_kitchen_orders,
      ready: k.ready_orders,
      activeStaff: k.active_staff,
    },
    alert: null,
    zones: (res.dining_zones ?? []).map((zone, i) => ({
      name: zone.name,
      details: `${zone.occupied_tables} / ${zone.total_tables} tables`,
      occupancy: zone.occupancy,
      color: ZONE_COLORS[i % ZONE_COLORS.length],
    })),
    orders: (res.recent_orders ?? []).map(toOrder),
  }
}
