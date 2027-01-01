<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import WaiterLayout from './WaiterLayout.vue'
import WaiterOrderDetailsDrawer from './WaiterOrderDetailsDrawer.vue'
import { Eye, RefreshCw, Search } from '@lucide/vue'
import { fetchOrders } from '../../services/order.js'
import { extractOrdersList, resolveOrderTableLabel } from '../../utils/kitchenOrders.js'

const route = useRoute()
const search = ref('')
const filter = ref('All')
const orders = ref([])
const loading = ref(true)
const apiError = ref('')
const selectedOrderId = ref(route.query.orderId || null)
let pollTimer = null

const statusDisplay = {
  pending: 'Pending',
  preparing: 'In Kitchen',
  in_kitchen: 'In Kitchen',
  in_progress: 'In Progress',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function mapOrder(row) {
  const apiStatus = String(row.status || 'pending').toLowerCase()
  const list = Array.isArray(row.items) ? row.items : []
  const itemsCount = list.length
    ? list.reduce((sum, item) => sum + Number(item.quantity || 1), 0)
    : Number(row.items_count || 0)
  const itemsPreview = list.length
    ? list.map((entry) => `${entry.menu_item?.name || 'Dish'} ×${entry.quantity || 1}`).join(', ')
    : ''
  const createdDate = row.created_at ? new Date(row.created_at) : null
  const timeLabel = createdDate && !Number.isNaN(createdDate.getTime())
    ? createdDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Just now'

  return {
    rawId: row.id,
    id: row.order_number ? `#${row.order_number}` : `#ORD-${row.id}`,
    table: resolveOrderTableLabel(row),
    party: row.session?.guest_name || (row.session?.guest_count ? `${row.session.guest_count} guests` : (row.user?.name || 'Guest')),
    source: row.user?.name ? row.user.name : 'Customer QR',
    note: row.note || '',
    items: itemsCount,
    itemsPreview,
    status: statusDisplay[apiStatus] || 'Pending',
    time: timeLabel,
    total: Number(row.total_amount || 0),
  }
}

async function loadOrders({ silent = false } = {}) {
  if (!silent) loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrders({ per_page: 100 })
    orders.value = extractOrdersList(res).map(mapOrder)
  } catch (error) {
    apiError.value = error.message || 'Unable to load orders.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadOrders()
  pollTimer = window.setInterval(() => loadOrders({ silent: true }), 15000)
})

onBeforeUnmount(() => {
  if (pollTimer) window.clearInterval(pollTimer)
})

const visible = computed(() => orders.value.filter((order) => {
  const matchesFilter = filter.value === 'All' || order.status === filter.value
  const query = search.value.trim().toLowerCase()
  const matchesSearch = !query || [order.id, order.table, order.party, order.itemsPreview, order.status].some((value) => String(value || '').toLowerCase().includes(query))
  return matchesFilter && matchesSearch
}))

const statusClass = (status) => ({
  Ready: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'In Progress': 'bg-sky-50 text-sky-700 border border-sky-200',
  'In Kitchen': 'bg-amber-50 text-amber-700 border border-amber-200',
  Pending: 'bg-slate-100 text-slate-600 border border-slate-200',
  Completed: 'bg-slate-100 text-slate-500 border border-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 border border-rose-200',
}[status] || 'bg-slate-100 text-slate-600 border border-slate-200')
</script>

<template>
  <WaiterLayout section="Operations" title="Orders">
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Waiter Operations</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Orders</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Click any order to view customer details, ordered items, notes, and status.</p>
      </div>
      <button
        type="button"
        class="btn-3d-secondary inline-flex items-center gap-1.5 self-start rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
        :disabled="loading"
        @click="loadOrders()"
      >
        <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
      </button>
    </div>

    <div v-if="apiError" role="alert" class="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
      <span>{{ apiError }}</span>
      <button type="button" class="font-semibold underline" @click="loadOrders()">Retry</button>
    </div>

    <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex gap-2 overflow-x-auto">
          <button
            v-for="item in ['All', 'Pending', 'In Kitchen', 'Ready', 'Completed']"
            :key="item"
            type="button"
            class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
            :class="filter === item ? 'bg-emerald-800 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
            @click="filter = item"
          >
            {{ item }}
          </button>
        </div>
        <label class="relative">
          <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="search"
            type="search"
            placeholder="Search order, table, guest, item..."
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-700 focus:bg-white sm:w-64"
          />
        </label>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[760px] text-left text-xs">
          <thead class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-5 py-3.5">Order</th>
              <th class="px-4 py-3.5">Table / Guest</th>
              <th class="px-4 py-3.5">Items</th>
              <th class="px-4 py-3.5">Time</th>
              <th class="px-4 py-3.5">Status</th>
              <th class="px-4 py-3.5 text-right">Total</th>
              <th class="px-5 py-3.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="order in visible"
              :key="order.rawId"
              class="cursor-pointer transition hover:bg-emerald-50/40"
              @click="selectedOrderId = order.rawId"
            >
              <td class="px-5 py-3.5">
                <p class="text-sm font-bold text-emerald-800">{{ order.id }}</p>
                <p class="mt-0.5 text-[11px] text-slate-400">{{ order.source }}</p>
              </td>
              <td class="px-4 py-3.5">
                <p class="text-sm font-semibold text-slate-900">{{ order.table }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ order.party }}</p>
              </td>
              <td class="max-w-[260px] px-4 py-3.5">
                <p class="text-xs font-semibold text-slate-700">{{ order.items }} item(s)</p>
                <p v-if="order.itemsPreview" class="mt-0.5 truncate text-[11px] text-slate-500" :title="order.itemsPreview">
                  {{ order.itemsPreview }}
                </p>
                <p v-if="order.note" class="mt-0.5 truncate text-[11px] font-medium text-amber-700">Note: {{ order.note }}</p>
              </td>
              <td class="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">{{ order.time }}</td>
              <td class="whitespace-nowrap px-4 py-3.5">
                <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold" :class="statusClass(order.status)">{{ order.status }}</span>
              </td>
              <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm font-bold text-slate-900">${{ order.total.toFixed(2) }}</td>
              <td class="whitespace-nowrap px-5 py-3.5 text-right">
                <button
                  type="button"
                  class="btn-3d-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  @click.stop="selectedOrderId = order.rawId"
                >
                  <Eye :size="13" /> View
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="loading && !orders.length" class="py-12 text-center text-sm text-slate-500">Loading orders…</p>
      <p v-else-if="!visible.length" class="py-12 text-center text-sm text-slate-500">No orders match this view.</p>
    </section>

    <WaiterOrderDetailsDrawer
      :order-id="selectedOrderId"
      @close="selectedOrderId = null"
      @updated="loadOrders({ silent: true })"
    />
  </WaiterLayout>
</template>
