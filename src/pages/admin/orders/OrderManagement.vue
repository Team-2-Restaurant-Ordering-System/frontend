<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  ClipboardList,
  Clock3,
  Eye,
  Flame,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  TimerReset,
  XCircle,
} from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useAuth } from '../../../composables/useAuth'
import { fetchOrders } from '../../../services/order.js'
import { formatDuration, formatMoney } from '../../../utils/format.js'
import { computeElapsedMinutes, extractOrdersList, resolveOrderTableLabel } from '../../../utils/kitchenOrders.js'
import { STATUS_BADGE_CLASSES, normalizeOrderStatus } from './orderStatusConfig.js'

const { roleName } = useAuth()
const search = ref('')
const activeFilter = ref('All orders')
const orders = ref([])
const loading = ref(true)
const apiError = ref('')
const currentPage = ref(1)
const pageSize = 15
let pollTimer = null

const filters = ['All orders', 'Pending', 'In Kitchen', 'Ready', 'Completed', 'Cancelled']

const statusDisplay = {
  pending: 'Pending',
  preparing: 'In Kitchen',
  in_kitchen: 'In Kitchen',
  in_progress: 'In Kitchen',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function mapOrder(row) {
  const normalizedKey = normalizeOrderStatus(row.status)
  const itemsCount = Array.isArray(row.items)
    ? row.items.reduce((sum, item) => sum + Number(item.quantity || 1), 0)
    : Number(row.items_count || 0)
  const created = row.created_at ? new Date(row.created_at) : null
  const createdAt =
    created && !Number.isNaN(created.getTime())
      ? created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Just now'

  return {
    rawId: row.id,
    id: row.order_number || `ORD-${row.id}`,
    table: resolveOrderTableLabel(row),
    customer: row.session?.guest_name || row.user?.name || 'Walk-in Guest',
    items: itemsCount,
    total: Number(row.total_amount || 0),
    statusKey: normalizedKey,
    status: statusDisplay[String(row.status || 'pending').toLowerCase()] || 'Pending',
    createdAt,
    elapsed: computeElapsedMinutes(row.created_at),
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

const counts = computed(() => ({
  total: orders.value.length,
  pending: orders.value.filter((o) => o.status === 'Pending').length,
  preparing: orders.value.filter((o) => o.status === 'In Kitchen').length,
  ready: orders.value.filter((o) => o.status === 'Ready').length,
}))

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase()
  return orders.value.filter((order) => {
    const matchesFilter = activeFilter.value === 'All orders' || order.status === activeFilter.value
    const matchesSearch =
      !query ||
      [order.id, order.table, order.customer, order.status]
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

function selectFilter(label) {
  activeFilter.value = activeFilter.value === label && label !== 'All orders' ? 'All orders' : label
  currentPage.value = 1
}
</script>

<template>
  <AdminLayout section="Operations" title="Orders">
    <div class="space-y-4">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <RouterLink
            :to="homePath"
            class="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#5A6B62] transition hover:text-[#1D4D3E]"
          >
            <ArrowLeft :size="14" /> Back to {{ roleName === 'cashier' ? 'Billing & Checkout' : 'Dashboard' }}
          </RouterLink>
          <p class="text-[11px] font-bold uppercase tracking-[0.15em] text-[#1D4D3E]">Restaurant Operations</p>
          <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
            Order Management
          </h1>
          <p class="mt-0.5 text-xs text-[#5A6B62]">
            Click a summary card to filter orders, open full dish details, or update kitchen progress.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn-3d-secondary"
            :disabled="loading"
            @click="loadOrders()"
          >
            <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
          </button>
          <RouterLink :to="homePath" class="btn-3d-secondary">
            <LayoutDashboard :size="14" /> {{ roleName === 'cashier' ? 'Checkout' : 'Dashboard' }}
          </RouterLink>
          <RouterLink to="/admin/orders/cancellations" class="btn-3d-secondary">
            <XCircle :size="14" /> Cancellations
          </RouterLink>
          <RouterLink to="/admin/orders/create" class="btn-3d-primary">
            <Plus :size="14" class="text-[#F2C94C]" /> Create Order
          </RouterLink>
        </div>
      </header>

      <div
        v-if="apiError"
        role="alert"
        class="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
      >
        <span>{{ apiError }}</span>
        <button type="button" class="font-bold underline" @click="loadOrders()">Retry</button>
      </div>

      <!-- Clickable Summary Filter Cards -->
      <section class="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filter orders by summary">
        <button
          type="button"
          class="flex items-center gap-3 rounded-2xl border p-4 text-left transition"
          :class="
            activeFilter === 'All orders'
              ? 'border-[#1D4D3E] bg-[#FAF7EE] ring-2 ring-[#1D4D3E]/15 shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40'
          "
          @click="selectFilter('All orders')"
        >
          <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]">
            <ClipboardList :size="19" />
          </div>
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Total Orders</p>
            <p class="mt-0.5 font-display text-2xl font-extrabold text-[#1D4D3E] tabular-nums">{{ counts.total }}</p>
          </div>
        </button>

        <button
          type="button"
          class="flex items-center gap-3 rounded-2xl border p-4 text-left transition"
          :class="
            activeFilter === 'Pending'
              ? 'border-[#1D4D3E] bg-[#FAF7EE] ring-2 ring-[#1D4D3E]/15 shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40'
          "
          @click="selectFilter('Pending')"
        >
          <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800">
            <TimerReset :size="19" />
          </div>
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Pending</p>
            <p class="mt-0.5 font-display text-2xl font-extrabold text-amber-700 tabular-nums">{{ counts.pending }}</p>
          </div>
        </button>

        <button
          type="button"
          class="flex items-center gap-3 rounded-2xl border p-4 text-left transition"
          :class="
            activeFilter === 'In Kitchen'
              ? 'border-[#1D4D3E] bg-[#FAF7EE] ring-2 ring-[#1D4D3E]/15 shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40'
          "
          @click="selectFilter('In Kitchen')"
        >
          <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-800">
            <Flame :size="19" />
          </div>
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">In Kitchen</p>
            <p class="mt-0.5 font-display text-2xl font-extrabold text-sky-700 tabular-nums">{{ counts.preparing }}</p>
          </div>
        </button>

        <button
          type="button"
          class="flex items-center gap-3 rounded-2xl border p-4 text-left transition"
          :class="
            activeFilter === 'Ready'
              ? 'border-[#1D4D3E] bg-[#FAF7EE] ring-2 ring-[#1D4D3E]/15 shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40'
          "
          @click="selectFilter('Ready')"
        >
          <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]">
            <ChefHat :size="19" />
          </div>
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Ready to Serve</p>
            <p class="mt-0.5 font-display text-2xl font-extrabold text-[#1D4D3E] tabular-nums">{{ counts.ready }}</p>
          </div>
        </button>
      </section>

      <!-- Orders Table Card -->
      <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-[#EDE7D4] bg-[#FAF7EE] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-base font-extrabold text-[#1D4D3E]">Orders</h2>
            <span class="rounded-full border border-[#DFD7C1] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1D4D3E]">
              {{ visibleOrders.length }} shown
            </span>
          </div>

          <label class="relative block w-full lg:max-w-xs">
            <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
            <input
              v-model="search"
              type="search"
              placeholder="Search order #, table, or guest..."
              class="w-full rounded-xl border border-[#DFD7C1] bg-white py-2 pl-9 pr-3 text-xs font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:border-[#1D4D3E] focus:outline-none"
            />
          </label>
        </div>

        <div class="flex gap-1.5 overflow-x-auto border-b border-[#EDE7D4] bg-white px-5 py-2.5">
          <button
            v-for="filter in filters"
            :key="filter"
            type="button"
            class="shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition"
            :class="
              activeFilter === filter
                ? 'bg-[#1D4D3E] text-[#FAF7EE]'
                : 'border border-[#DFD7C1] bg-[#FAF7EE] text-[#5A6B62] hover:text-[#1D4D3E]'
            "
            @click="activeFilter = filter; currentPage = 1"
          >
            {{ filter }}
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr class="text-[10px] font-bold uppercase tracking-wider text-[#1D4D3E]">
                <th class="px-5 py-3">Table &amp; Order</th>
                <th class="px-4 py-3">Customer / Staff</th>
                <th class="px-4 py-3">Items</th>
                <th class="px-4 py-3">Placed / Age</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Total</th>
                <th class="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#EDE7D4]">
              <tr v-for="order in paginatedOrders" :key="order.rawId" class="transition hover:bg-[#FAF7EE]/85">
                <td class="px-5 py-3.5">
                  <div class="flex items-center gap-3">
                    <span class="grid h-9 min-w-[44px] shrink-0 place-items-center rounded-xl bg-[#1D4D3E] px-2 font-display text-[11px] font-extrabold text-[#F2C94C]">
                      {{ order.table }}
                    </span>
                    <RouterLink
                      :to="`/admin/orders/${order.rawId}`"
                      class="font-mono text-xs font-extrabold text-[#1D4D3E] hover:underline"
                    >
                      #{{ order.id }}
                    </RouterLink>
                  </div>
                </td>
                <td class="px-4 py-3.5 font-bold text-[#1D4D3E]">{{ order.customer }}</td>
                <td class="whitespace-nowrap px-4 py-3.5 font-semibold text-[#5A6B62]">
                  {{ order.items }} item{{ order.items === 1 ? '' : 's' }}
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 text-[#5A6B62]">
                  <span class="inline-flex items-center gap-1.5 font-medium">
                    <Clock3 :size="13" /> {{ order.createdAt }} · {{ formatDuration(order.elapsed) }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5">
                  <span
                    class="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold"
                    :class="STATUS_BADGE_CLASSES[order.statusKey] || STATUS_BADGE_CLASSES.pending"
                  >
                    {{ order.status }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 text-right font-display text-sm font-extrabold text-[#1D4D3E] tabular-nums">
                  {{ formatMoney(order.total) }}
                </td>
                <td class="whitespace-nowrap px-5 py-3.5 text-right">
                  <div class="inline-flex items-center justify-end gap-1.5">
                    <RouterLink :to="`/admin/orders/${order.rawId}`" class="btn-3d-secondary !px-2.5 !py-1.5 text-[11px]">
                      <Eye :size="12" /> Details
                    </RouterLink>
                    <RouterLink :to="`/admin/orders/${order.rawId}/status`" class="btn-3d-primary !px-2.5 !py-1.5 text-[11px]">
                      <SlidersHorizontal :size="12" class="text-[#F2C94C]" /> Status
                    </RouterLink>
                  </div>
                </td>
              </tr>

              <tr v-if="!loading && visibleOrders.length === 0">
                <td colspan="7" class="px-5 py-14 text-center">
                  <ClipboardList :size="28" class="mx-auto text-[#8A948D]" />
                  <p class="mt-3 text-sm font-bold text-[#1D4D3E]">No orders found</p>
                  <p class="mt-1 text-xs text-[#5A6B62]">Try another search term or status filter above.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <footer class="flex items-center justify-between border-t border-[#EDE7D4] bg-[#FAF7EE]/60 px-5 py-3 text-xs font-medium text-[#5A6B62]">
          <span>Showing {{ paginatedOrders.length }} of {{ visibleOrders.length }} orders</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="btn-3d-secondary !px-2 !py-1"
              :disabled="currentPage <= 1"
              @click="currentPage -= 1"
            >
              <ArrowLeft :size="13" />
            </button>
            <span class="font-bold text-[#1D4D3E]">Page {{ Math.min(currentPage, totalPages) }} / {{ totalPages }}</span>
            <button
              type="button"
              class="btn-3d-secondary !px-2 !py-1"
              :disabled="currentPage >= totalPages"
              @click="currentPage += 1"
            >
              <ArrowRight :size="13" />
            </button>
          </div>
        </footer>
      </section>
    </div>
  </AdminLayout>
</template>
