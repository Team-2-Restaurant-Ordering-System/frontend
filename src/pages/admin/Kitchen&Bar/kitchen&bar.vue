<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { Check, Clock3, Search } from '@lucide/vue'
import { fetchOrders, updateOrderStatus } from '../../../services/order.js'

const search = ref('')
const activeStation = ref('All stations')
const orders = ref([])
const loading = ref(true)
const error = ref('')

const statusLabel = (status) => ({
  pending: 'Pending',
  preparing: 'In progress',
  ready: 'Ready',
  completed: 'Ready',
  cancelled: 'Cancelled',
}[status] || 'Pending')

const mapOrder = (order) => {
  const orderItems = order.items || []
  const itemNames = orderItems.map((entry) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    const name = menuItem.name || 'Menu item'
    const quantity = entry.quantity ?? entry.qty ?? 1
    return `${name} ×${quantity}`
  })
  const drinkItem = orderItems.find((entry) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    return (menuItem.item_type || menuItem.itemType) === 'drink'
  })
  const table = order.session?.table
  const tableName = table
    ? `${table.code || table.name || 'Table'}${table.zone ? ` ${table.zone}` : table.location ? ` ${table.location}` : ''}`
    : order.table || (order.order_type === 'takeaway' ? 'Takeaway' : 'Unassigned')
  const elapsed = order.created_at
    ? Math.max(0, Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000))
    : 0

  return {
    id: order.order_number || order.id,
    numericId: order.id,
    table: tableName,
    station: drinkItem ? 'Bar' : 'Kitchen',
    items: itemNames.join(', ') || 'No items',
    elapsed,
    status: statusLabel(order.status),
  }
}

onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    const response = await fetchOrders()
    const payload = response.data
    const orderList = Array.isArray(payload) ? payload : payload?.data || []
    orders.value = orderList.map(mapOrder)
  } catch (err) {
    error.value = err.message || 'Unable to load kitchen orders.'
  } finally {
    loading.value = false
  }
})

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase()
  return orders.value.filter((order) => {
    const matchesStation = activeStation.value === 'All stations' || order.station === activeStation.value
    const matchesSearch = !query || [order.id, order.table, order.items, order.status].some((value) => value.toLowerCase().includes(query))
    return matchesStation && matchesSearch
  })
})

const counts = computed(() => ({
  pending: orders.value.filter((order) => order.status === 'Pending').length,
  preparing: orders.value.filter((order) => order.status === 'In progress').length,
  ready: orders.value.filter((order) => order.status === 'Ready').length,
}))

const statusClass = (status) => ({
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'In progress': 'bg-sky-50 text-sky-700 ring-sky-200',
  Ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}[status])

async function advanceOrder(order) {
  const previousStatus = order.status
  const status = previousStatus === 'Pending' ? 'preparing' : 'ready'
  order.status = status === 'preparing' ? 'In progress' : 'Ready'
  try {
    await updateOrderStatus(order.numericId ?? order.id, status)
  } catch (err) {
    order.status = previousStatus
    error.value = err.message || 'Unable to update order status.'
  }
}
</script>

<template>
  <AdminLayout section="Operations" title="Kitchen & Bar">
    <div>
      <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Restaurant Operations</p>
          <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Kitchen &amp; Bar</h1>
          <p class="mt-1 text-sm text-slate-500">Track incoming tickets and move each order through preparation.</p>
        </div>
        <label class="relative block w-full sm:max-w-xs">
          <Search :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="search"
            type="search"
            placeholder="Search order or table..."
            class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
      </header>

      <p v-if="error" role="alert" class="mb-6 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600">
        {{ error }}
      </p>
      <p v-if="loading" role="status" aria-live="polite" class="mb-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <span aria-hidden="true" class="size-3.5 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
        Loading kitchen orders…
      </p>

      <section class="mb-6 grid gap-4 sm:grid-cols-3" aria-label="Kitchen order summary">
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending</p>
          <p class="mt-2 text-3xl font-bold text-amber-600">{{ counts.pending }}</p>
          <p class="mt-1 text-xs text-slate-400">Waiting to be accepted</p>
        </article>
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">In Preparation</p>
          <p class="mt-2 text-3xl font-bold text-sky-600">{{ counts.preparing }}</p>
          <p class="mt-1 text-xs text-slate-400">Being prepared now</p>
        </article>
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Ready to Serve</p>
          <p class="mt-2 text-3xl font-bold text-emerald-700">{{ counts.ready }}</p>
          <p class="mt-1 text-xs text-slate-400">Waiting for pickup</p>
        </article>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Order Tickets</h2>
            <p class="mt-0.5 text-xs text-slate-500">{{ visibleOrders.length }} tickets shown</p>
          </div>
          <div class="flex gap-2">
            <button
              v-for="station in ['All stations', 'Kitchen', 'Bar']"
              :key="station"
              type="button"
              class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
              :class="activeStation === station ? 'bg-emerald-800 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              @click="activeStation = station"
            >
              {{ station }}
            </button>
          </div>
        </div>

        <div class="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
          <article v-for="order in visibleOrders" :key="order.id" class="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-200">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-base font-bold text-emerald-800">#{{ order.id }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ order.table }} <span class="mx-1 text-slate-300">•</span> {{ order.station }}</p>
              </div>
              <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset" :class="statusClass(order.status)">{{ order.status }}</span>
            </div>

            <div class="my-4 flex-1 border-y border-slate-100 py-4">
              <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Items</p>
              <p class="mt-1 text-sm leading-relaxed text-slate-700">{{ order.items }}</p>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="inline-flex items-center gap-1.5 text-xs font-medium" :class="order.elapsed >= 15 ? 'text-rose-600' : 'text-slate-500'">
                <Clock3 :size="14" /> {{ order.elapsed }} min
              </span>
              <button
                v-if="order.status !== 'Ready'"
                type="button"
                class="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                @click="advanceOrder(order)"
              >
                {{ order.status === 'Pending' ? 'Start Preparing' : 'Mark Ready' }} <Check :size="13" />
              </button>
              <span v-else class="text-xs font-bold text-emerald-700">Ready for pickup</span>
            </div>
          </article>
          <div v-if="!loading && !error && visibleOrders.length === 0" class="col-span-full rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
            No order tickets match this search.
          </div>
        </div>
      </section>
    </div>
  </AdminLayout>
</template>
