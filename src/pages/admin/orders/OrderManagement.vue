<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useAuth } from '../../../composables/useAuth'
import { fetchOrders } from '../../../services/order.js'
import { extractOrdersList, resolveOrderTableLabel } from '../../../utils/kitchenOrders.js'
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from '@lucide/vue'

const { roleName } = useAuth()
const search = ref('')
const activeFilter = ref('All orders')
const orders = ref([])
const loading = ref(true)
const apiError = ref('')
const currentPage = ref(1)
const pageSize = 15
let pollTimer = null

const filters = ['All orders', 'Pending', 'In progress', 'Ready', 'Completed', 'Cancelled']

const statusDisplay = {
  pending: 'Pending',
  preparing: 'In progress',
  in_kitchen: 'In progress',
  in_progress: 'In progress',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function mapOrder(row) {
  const apiStatus = String(row.status || 'pending').toLowerCase()
  const itemsCount = Array.isArray(row.items)
    ? row.items.reduce((sum, item) => sum + Number(item.quantity || 1), 0)
    : Number(row.items_count || 0)
  const created = row.created_at ? new Date(row.created_at) : null
  const createdAt = created && !Number.isNaN(created.getTime())
    ? created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Just now'

  return {
    rawId: row.id,
    id: row.order_number || `ORD-${row.id}`,
    table: resolveOrderTableLabel(row),
    customer: row.session?.guest_name || row.user?.name || 'Guest',
    items: itemsCount,
    total: Number(row.total_amount || 0),
    status: statusDisplay[apiStatus] || 'Pending',
    createdAt,
  }
}

async function loadOrders({ silent = false } = {}) {
  if (!silent) loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrders({ per_page: 100 })
    orders.value = extractOrdersList(res).map(mapOrder)
  } catch (err) {
    apiError.value = err.message || 'Unable to load orders.'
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

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase()
  return orders.value.filter((order) => {
    const matchesFilter = activeFilter.value === 'All orders' || order.status === activeFilter.value
    const matchesSearch = !query || [order.id, order.table, order.customer, order.status]
      .some((value) => String(value || '').toLowerCase().includes(query))
    return matchesFilter && matchesSearch
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(visibleOrders.value.length / pageSize)))
const paginatedOrders = computed(() => {
  const safePage = Math.min(currentPage.value, totalPages.value)
  const start = (safePage - 1) * pageSize
  return visibleOrders.value.slice(start, start + pageSize)
})

const homePath = computed(() => (roleName.value === 'cashier' ? '/cashier' : '/admin'))

const statusClasses = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'In progress': 'bg-sky-50 text-sky-700 ring-sky-200',
  Ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const money = (amount) => `$${Number(amount || 0).toFixed(2)}`
</script>

<template>
  <AdminLayout section="Operations" title="Orders">
    <div>
      <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <RouterLink :to="homePath" class="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-800">
            <ArrowLeft :size="14" /> Back to {{ roleName === 'cashier' ? 'Billing & Checkout' : 'dashboard' }}
          </RouterLink>
          <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Restaurant Operations</p>
          <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Order Management</h1>
          <p class="mt-1 text-sm text-slate-500">Review active, ready, and completed restaurant orders.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
            :disabled="loading"
            @click="loadOrders()"
          >
            <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
          </button>
          <RouterLink :to="homePath" class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700">
            <LayoutDashboard :size="15" /> {{ roleName === 'cashier' ? 'Checkout' : 'Dashboard' }}
          </RouterLink>
          <RouterLink to="/admin/orders/cancellations" class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700">
            <XCircle :size="15" /> Cancellations
          </RouterLink>
          <RouterLink to="/admin/orders/create" class="btn-3d-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white">
            <Plus :size="15" /> Create Order
          </RouterLink>
        </div>
      </header>

      <div v-if="apiError" role="alert" class="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
        <span>{{ apiError }}</span>
        <button type="button" class="font-semibold underline" @click="loadOrders()">Retry</button>
      </div>

      <section class="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Order summary">
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Orders</p>
          <p class="mt-2 text-3xl font-bold text-slate-900">{{ orders.length }}</p>
        </article>
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending</p>
          <p class="mt-2 text-3xl font-bold text-amber-600">{{ orders.filter((order) => order.status === 'Pending').length }}</p>
        </article>
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">In Progress</p>
          <p class="mt-2 text-3xl font-bold text-sky-600">{{ orders.filter((order) => order.status === 'In progress').length }}</p>
        </article>
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Ready to Serve</p>
          <p class="mt-2 text-3xl font-bold text-emerald-700">{{ orders.filter((order) => order.status === 'Ready').length }}</p>
        </article>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Orders</h2>
            <p class="mt-0.5 text-xs text-slate-500">{{ visibleOrders.length }} orders shown</p>
          </div>
          <label class="relative block w-full lg:max-w-xs">
            <Search :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              v-model="search"
              type="search"
              placeholder="Search order, table, or customer..."
              class="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </label>
        </div>

        <div class="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-3">
          <button
            v-for="filter in filters"
            :key="filter"
            type="button"
            class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
            :class="activeFilter === filter ? 'bg-emerald-800 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
            @click="activeFilter = filter; currentPage = 1"
          >
            {{ filter }}
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-xs">
            <thead class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-3.5">Order</th>
                <th class="px-4 py-3.5">Customer / Table</th>
                <th class="px-4 py-3.5">Items</th>
                <th class="px-4 py-3.5">Time</th>
                <th class="px-4 py-3.5">Status</th>
                <th class="px-4 py-3.5 text-right">Total</th>
                <th class="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="order in paginatedOrders" :key="order.rawId" class="transition hover:bg-slate-50/80">
                <td class="whitespace-nowrap px-5 py-3.5 text-sm font-bold text-emerald-800">#{{ order.id }}</td>
                <td class="px-4 py-3.5">
                  <p class="text-sm font-semibold text-slate-900">{{ order.customer }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">{{ order.table }}</p>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 text-slate-600">{{ order.items }} item(s)</td>
                <td class="whitespace-nowrap px-4 py-3.5 text-slate-600">
                  <span class="inline-flex items-center gap-1.5"><Clock3 :size="14" />{{ order.createdAt }}</span>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5">
                  <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset" :class="statusClasses[order.status]">{{ order.status }}</span>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm font-bold text-slate-900">{{ money(order.total) }}</td>
                <td class="whitespace-nowrap px-5 py-3.5 text-right">
                  <RouterLink :to="`/admin/orders/${order.rawId}`" class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline">
                    View <ArrowRight :size="13" />
                  </RouterLink>
                </td>
              </tr>
              <tr v-if="!loading && visibleOrders.length === 0">
                <td colspan="7" class="px-5 py-14 text-center">
                  <ClipboardList :size="28" class="mx-auto text-slate-300" />
                  <p class="mt-3 text-sm font-semibold text-slate-700">No orders found</p>
                  <p class="mt-1 text-xs text-slate-500">Try another search or status filter.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
          <span>Showing {{ paginatedOrders.length }} of {{ visibleOrders.length }} orders</span>
          <div class="flex items-center gap-2">
            <button type="button" class="rounded border border-slate-200 px-2 py-1 disabled:opacity-40" :disabled="currentPage <= 1" @click="currentPage -= 1">
              <ArrowLeft :size="13" />
            </button>
            <span>Page {{ Math.min(currentPage, totalPages) }} / {{ totalPages }}</span>
            <button type="button" class="rounded border border-slate-200 px-2 py-1 disabled:opacity-40" :disabled="currentPage >= totalPages" @click="currentPage += 1">
              <ArrowRight :size="13" />
            </button>
          </div>
        </footer>
      </section>
    </div>
  </AdminLayout>
</template>
