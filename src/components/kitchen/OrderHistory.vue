<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CheckCircle2, ChevronDown, Clock3, Search, XCircle } from '@lucide/vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import { fetchOrders } from '../../services/order.js'

const history = ref([])
const loading = ref(true)
const error = ref('')

const searchQuery = ref('')
const statusFilter = ref('All statuses')
const dateFilter = ref('Today')
const selectedOrder = ref(null)
const statusOptions = ['All statuses', 'Completed', 'Cancelled']
const dateOptions = ['Today', 'All dates']

const stationFor = (order) => {
  const names = (order.items || []).map((entry) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    return String(menuItem.name || '').toLowerCase()
  })
  if (names.some((name) => /espresso|coffee|tea|dessert|chocolate|fondant|drink/.test(name))) return 'Dessert & Bar'
  if (names.some((name) => /salad|greens|burrata|crudo|starter/.test(name))) return 'Garde Manger'
  if (names.some((name) => /pasta|risotto|gnocchi|tagliatelle|ragu/.test(name))) return 'Sauté & Pasta'
  return 'Hot Line / Grill'
}

const mapHistoryOrder = (order) => {
  const createdAt = order.created_at ? new Date(order.created_at) : new Date()
  const statusHistory = order.statusHistories || order.status_histories || []
  const completionHistory = [...statusHistory].reverse().find((entry) =>
    ['completed', 'cancelled'].includes(String(entry.status || '').toLower())
  )
  const completedAt = completionHistory?.created_at
    || completionHistory?.updated_at
    || order.updated_at
    || createdAt.toISOString()
  const completedDate = new Date(completedAt)
  const elapsedMinutes = Number.isNaN(completedDate.getTime())
    ? 0
    : Math.max(0, Math.floor((completedDate.getTime() - createdAt.getTime()) / 60000))
  const table = order.session?.table
  const tableName = table?.code || table?.name || table?.number || order.table || 'Unassigned'
  const items = (order.items || []).map((entry) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    const quantity = entry.quantity ?? entry.qty ?? 1
    return `${menuItem.name || 'Menu item'} ×${quantity}`
  })
  const status = String(order.status).toLowerCase() === 'cancelled' ? 'Cancelled' : 'Completed'

  return {
    id: order.order_number || order.id,
    numericId: order.id,
    table: tableName,
    server: order.user?.name || 'Unassigned',
    station: stationFor(order),
    items,
    prepMinutes: elapsedMinutes,
    status,
    completedAt,
  }
}

onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    const response = await fetchOrders()
    const payload = response.data
    const orderList = Array.isArray(payload) ? payload : payload?.data || []
    history.value = orderList
      .filter((order) => ['completed', 'cancelled'].includes(String(order.status).toLowerCase()))
      .map(mapHistoryOrder)
  } catch (err) {
    error.value = err.message || 'Unable to load order history.'
  } finally {
    loading.value = false
  }
})

const filteredHistory = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return history.value.filter((order) => {
    const matchesStatus = statusFilter.value === 'All statuses' || order.status === statusFilter.value
    const matchesDate = dateFilter.value === 'All dates'
      || new Date(order.completedAt).toDateString() === new Date().toDateString()
    const matchesSearch = !query || [
      String(order.id), String(order.table), order.server, order.station, ...order.items,
    ].some((value) => value.toLowerCase().includes(query))
    return matchesStatus && matchesDate && matchesSearch
  })
})

const completedCount = computed(() => history.value.filter((order) => order.status === 'Completed').length)
const averagePrepTime = computed(() => {
  const completed = history.value.filter((order) => order.status === 'Completed')
  if (!completed.length) return '—'
  return `${(completed.reduce((sum, order) => sum + order.prepMinutes, 0) / completed.length).toFixed(1)} min`
})

function formatTime(value) {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
</script>

<template>
  <KitchenRoleLayout active-page="history" page-title="Order History">
    <section class="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Kitchen Operations</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">Order History</h1>
        <p class="mt-1 text-xs text-slate-500">Review recently completed and cancelled kitchen tickets.</p>
      </div>
      <RouterLink to="/kitchen" class="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-950 px-3.5 py-2.5 text-xs font-semibold text-white no-underline hover:bg-emerald-900 sm:self-auto">
        <Clock3 :size="14" />Back to Kitchen Display
      </RouterLink>
    </section>

    <p v-if="error" role="alert" class="mb-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600">
      {{ error }}
    </p>
    <p v-if="loading" role="status" aria-live="polite" class="mb-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
      <span aria-hidden="true" class="size-3.5 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
      Loading order history…
    </p>

    <section class="mb-5 grid gap-3 sm:grid-cols-3" aria-label="Order history summary">
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Completed tickets</p><p class="mt-2 text-2xl font-bold text-emerald-700">{{ completedCount }}</p></article>
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Average prep time</p><p class="mt-2 text-2xl font-bold text-slate-800">{{ averagePrepTime }}</p></article>
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Cancelled tickets</p><p class="mt-2 text-2xl font-bold text-slate-800">{{ history.filter((order) => order.status === 'Cancelled').length }}</p></article>
    </section>

    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div><h2 class="text-sm font-bold text-slate-900">Kitchen tickets</h2><p class="mt-1 text-[11px] text-slate-500">{{ filteredHistory.length }} tickets shown</p></div>
        <div class="grid gap-2 sm:flex sm:items-center">
          <label class="relative">
            <Search :size="14" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="searchQuery" type="search" placeholder="Search ticket, table or server" class="h-9 w-full rounded-md border border-slate-200 pl-8 pr-3 text-[10px] outline-none focus:border-emerald-700 sm:w-52" />
          </label>
          <label class="relative">
            <select v-model="dateFilter" class="h-9 w-full appearance-none rounded-md border border-slate-200 bg-white py-0 pl-3 pr-8 text-[10px] text-slate-600 outline-none focus:border-emerald-700">
              <option v-for="option in dateOptions" :key="option">{{ option }}</option>
            </select><ChevronDown :size="13" class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>
          <label class="relative">
            <select v-model="statusFilter" class="h-9 w-full appearance-none rounded-md border border-slate-200 bg-white py-0 pl-3 pr-8 text-[10px] text-slate-600 outline-none focus:border-emerald-700">
              <option v-for="option in statusOptions" :key="option">{{ option }}</option>
            </select><ChevronDown :size="13" class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[720px] border-collapse text-left">
          <thead class="bg-slate-50 text-[9px] uppercase tracking-wide text-slate-400">
            <tr><th class="px-5 py-3 font-semibold">Ticket</th><th class="px-4 py-3 font-semibold">Items</th><th class="px-4 py-3 font-semibold">Station</th><th class="px-4 py-3 font-semibold">Prep time</th><th class="px-4 py-3 font-semibold">Completed</th><th class="px-4 py-3 font-semibold">Status</th><th class="px-4 py-3"></th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-[10px] text-slate-600">
            <tr v-for="order in filteredHistory" :key="order.id" class="hover:bg-slate-50/70">
              <td class="px-5 py-3"><strong class="block text-xs text-slate-800">#{{ order.id }}</strong><small class="mt-1 block text-slate-400">Table {{ order.table }} · {{ order.server }}</small></td>
              <td class="max-w-52 truncate px-4 py-3">{{ order.items.join(', ') }}</td>
              <td class="px-4 py-3">{{ order.station }}</td>
              <td class="px-4 py-3">{{ order.prepMinutes }} min</td>
              <td class="px-4 py-3">{{ formatTime(order.completedAt) }}</td>
              <td class="px-4 py-3"><span class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold" :class="order.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'"><CheckCircle2 v-if="order.status === 'Completed'" :size="11" /><XCircle v-else :size="11" />{{ order.status }}</span></td>
              <td class="px-4 py-3"><button type="button" class="font-semibold text-emerald-800 hover:underline" :aria-expanded="selectedOrder?.id === order.id" @click="selectedOrder = selectedOrder?.id === order.id ? null : order">Details</button></td>
            </tr>
            <tr v-if="!loading && !error && filteredHistory.length === 0"><td colspan="7" class="px-5 py-12 text-center text-xs text-slate-500">No tickets match these filters.</td></tr>
          </tbody>
        </table>
      </div>
      <div v-if="selectedOrder" class="border-t border-slate-100 bg-slate-50 px-5 py-4">
        <div class="flex items-start justify-between gap-3">
          <div><h3 class="text-xs font-bold text-slate-800">Ticket #{{ selectedOrder.id }} details</h3><p class="mt-1 text-[10px] text-slate-500">Table {{ selectedOrder.table }} · Server {{ selectedOrder.server }} · {{ selectedOrder.station }}</p></div>
          <button type="button" class="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700" aria-label="Close ticket details" @click="selectedOrder = null"><XCircle :size="16" /></button>
        </div>
        <ul class="mt-3 flex flex-wrap gap-2">
          <li v-for="item in selectedOrder.items" :key="item" class="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] text-slate-600">{{ item }}</li>
        </ul>
      </div>
    </section>
  </KitchenRoleLayout>
</template>