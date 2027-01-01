<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import { fetchOrders } from '../../services/order.js'
import {
  computeElapsedMinutes,
  extractOrdersList,
  formatElapsedClock,
  resolveOrderStation,
  resolveOrderTableLabel,
} from '../../utils/kitchenOrders.js'
import {
  Check,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  CircleAlert,
  Clock3,
  CookingPot,
  RefreshCw,
  UtensilsCrossed,
} from '@lucide/vue'

const stationDefinitions = [
  { name: 'Hot Line / Grill', badgeClass: 'bg-emerald-50 text-emerald-700', barClass: 'bg-emerald-600' },
  { name: 'Sauté & Pasta', badgeClass: 'bg-sky-50 text-sky-700', barClass: 'bg-sky-500' },
  { name: 'Garde Manger', badgeClass: 'bg-violet-50 text-violet-700', barClass: 'bg-violet-500' },
  { name: 'Dessert & Bar', badgeClass: 'bg-amber-50 text-amber-700', barClass: 'bg-amber-500' },
]

const orders = ref([])
const loading = ref(true)
const error = ref('')
let pollTimer = null

const mapTicket = (order) => {
  const itemCount = (order.items || []).reduce((count, entry) => count + (entry.quantity ?? entry.qty ?? 1), 0)
  const elapsed = computeElapsedMinutes(order.created_at)
  return {
    id: order.order_number || order.id,
    numericId: order.id,
    table: resolveOrderTableLabel(order),
    station: resolveOrderStation(order, 'detailed'),
    items: itemCount,
    elapsed: formatElapsedClock(elapsed),
    elapsedMinutes: elapsed,
    apiStatus: String(order.status || 'pending').toLowerCase(),
    status: elapsed >= 15 ? 'Delayed' : 'On track',
  }
}

async function loadDashboardOrders({ silent = false } = {}) {
  if (!silent) loading.value = true
  error.value = ''
  try {
    const response = await fetchOrders({ per_page: 100 })
    orders.value = extractOrdersList(response)
  } catch (err) {
    error.value = err.message || 'Unable to load kitchen orders.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboardOrders()
  pollTimer = window.setInterval(() => loadDashboardOrders({ silent: true }), 15000)
})

onUnmounted(() => {
  if (pollTimer) window.clearInterval(pollTimer)
})

const activeOrders = computed(() =>
  orders.value.filter((order) => ['pending', 'preparing'].includes(String(order.status).toLowerCase()))
)

const readyOrders = computed(() =>
  orders.value.filter((order) => String(order.status).toLowerCase() === 'ready')
)

const completedOrders = computed(() =>
  orders.value.filter((order) => String(order.status).toLowerCase() === 'completed')
)

const activeTickets = computed(() => activeOrders.value.map(mapTicket))

const delayedTickets = computed(() => activeTickets.value.filter((ticket) => ticket.status === 'Delayed'))

const averagePrep = computed(() => {
  if (!activeTickets.value.length) return '0.0'
  const total = activeTickets.value.reduce((sum, ticket) => sum + ticket.elapsedMinutes, 0)
  return (total / activeTickets.value.length).toFixed(1)
})

const stations = computed(() => stationDefinitions.map((station) => {
  const stationTickets = activeTickets.value.filter((ticket) => ticket.station === station.name)
  const readyCount = readyOrders.value.filter((order) => resolveOrderStation(order, 'detailed') === station.name).length
  return {
    ...station,
    active: stationTickets.length,
    ready: readyCount,
    total: stationTickets.length + readyCount,
  }
}))

const totalStationTickets = computed(() => stations.value.reduce((total, station) => total + station.total, 0))
</script>

<template>
  <KitchenRoleLayout active-page="dashboard" page-title="Kitchen Dashboard">
    <section class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Kitchen Operations</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Kitchen Dashboard</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Monitor tickets, station activity, and today’s service at a glance.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
          :disabled="loading"
          @click="loadDashboardOrders()"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <RouterLink to="/kitchen" class="btn-3d-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white">
          <ChefHat :size="15" /> Open Kitchen Display
        </RouterLink>
      </div>
    </section>

    <p v-if="error" role="alert" class="mb-6 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600">
      {{ error }}
    </p>
    <p v-if="loading" role="status" aria-live="polite" class="mb-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
      <span aria-hidden="true" class="size-3.5 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
      Loading kitchen orders…
    </p>

    <section class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Kitchen service summary">
      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Tickets</p>
          <span class="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><CookingPot :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ activeOrders.length }}</p>
        <p class="mt-1 text-xs text-slate-500">Across {{ stations.length }} kitchen stations</p>
      </article>

      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Average Prep</p>
          <span class="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700"><Clock3 :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ averagePrep }} <span class="text-base font-semibold text-slate-500">min</span></p>
        <p class="mt-1 inline-flex items-center gap-1 text-xs font-medium" :class="Number(averagePrep) <= 15 ? 'text-emerald-700' : 'text-rose-600'">
          <Check :size="13" /> {{ Number(averagePrep) <= 15 ? 'Within 15-minute target' : 'Above 15-minute target' }}
        </p>
      </article>

      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Delayed Tickets</p>
          <span class="grid size-8 place-items-center rounded-lg bg-rose-50 text-rose-600"><CircleAlert :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-rose-600 sm:text-3xl">{{ delayedTickets.length }}</p>
        <p v-if="delayedTickets.length" class="mt-1 text-xs font-medium text-rose-600">Ticket #{{ delayedTickets[0].id }} needs attention</p>
        <p v-else class="mt-1 text-xs font-medium text-emerald-700">No delayed tickets</p>
      </article>

      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Completed Today</p>
          <span class="grid size-8 place-items-center rounded-lg bg-sky-50 text-sky-700"><CheckCircle2 :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ completedOrders.length }}</p>
        <p class="mt-1 text-xs text-slate-500">Completed orders loaded</p>
      </article>
    </section>

    <section class="mb-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div class="mb-3 flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold text-slate-900">Station Overview</h2>
          <p class="mt-0.5 text-xs text-slate-500">Ticket load by kitchen station</p>
        </div>
        <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <span class="size-2 rounded-full bg-emerald-500"></span> All stations online
        </span>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article v-for="station in stations" :key="station.name" class="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div class="flex items-center justify-between">
            <span class="grid size-8 place-items-center rounded-lg" :class="station.badgeClass"><UtensilsCrossed :size="15" /></span>
            <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <span class="size-1.5 rounded-full bg-emerald-500"></span> Active
            </span>
          </div>
          <h3 class="mt-3 text-sm font-bold text-slate-900">{{ station.name }}</h3>
          <p class="mt-1 text-xs text-slate-500">
            <strong class="text-sm font-bold text-slate-900">{{ station.active }}</strong> active • {{ station.ready }} ready
          </p>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" :aria-valuenow="station.total" :aria-valuemin="0" :aria-valuemax="5" :aria-label="`${station.name} ticket load`">
            <span class="block h-full rounded-full" :class="station.barClass" :style="{ width: `${Math.min((station.total / 5) * 100, 100)}%` }"></span>
          </div>
          <p class="mt-2 text-[11px] text-slate-500">{{ station.total }} tickets in queue</p>
        </article>
      </div>
    </section>

    <div class="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,1fr)]">
      <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">Active Tickets</h2>
            <p class="mt-0.5 text-xs text-slate-500">Orders currently in the kitchen</p>
          </div>
          <RouterLink to="/kitchen" class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline">
            View KDS <ChevronRight :size="14" />
          </RouterLink>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[540px] text-left text-xs">
            <thead class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-3">Ticket</th>
                <th class="px-4 py-3">Station</th>
                <th class="px-4 py-3">Items</th>
                <th class="px-4 py-3">Elapsed</th>
                <th class="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="ticket in activeTickets" :key="ticket.id" class="transition hover:bg-slate-50/80">
                <td class="px-5 py-3">
                  <strong class="block text-sm font-bold text-slate-900">#{{ ticket.id }}</strong>
                  <span class="text-xs text-slate-500">Table {{ ticket.table }}</span>
                </td>
                <td class="px-4 py-3 text-slate-700">{{ ticket.station }}</td>
                <td class="px-4 py-3 text-slate-600">{{ ticket.items }} items</td>
                <td class="px-4 py-3 font-semibold" :class="ticket.status === 'Delayed' ? 'text-rose-600' : 'text-slate-700'">{{ ticket.elapsed }}</td>
                <td class="px-5 py-3">
                  <span
                    class="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    :class="ticket.status === 'Delayed' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'"
                  >
                    {{ ticket.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Needs Attention</h2>
            <p class="mt-0.5 text-xs text-slate-500">Items requiring kitchen follow-up</p>
          </div>
          <span class="grid size-6 place-items-center rounded-full bg-rose-50 text-xs font-bold text-rose-600">{{ delayedTickets.length }}</span>
        </div>

        <article v-if="delayedTickets.length" class="flex gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
          <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-rose-100 text-rose-600"><CircleAlert :size="16" /></span>
          <div>
            <p class="text-xs font-bold text-rose-900">Ticket #{{ delayedTickets[0].id }} is delayed</p>
            <p class="mt-0.5 text-xs text-slate-600">Table {{ delayedTickets[0].table }} • {{ delayedTickets[0].station }} • {{ delayedTickets[0].elapsedMinutes }} minutes</p>
          </div>
        </article>
        <p v-else-if="!loading && !error" class="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
          No tickets currently need attention.
        </p>

        <div class="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4 text-emerald-700">
          <span class="size-2 rounded-full bg-emerald-500"></span>
          <div class="flex-1">
            <p class="text-xs font-bold text-slate-800">Pass station synced</p>
            <p class="text-[11px] text-slate-500">All 8 terminals connected</p>
          </div>
          <CheckCircle2 :size="18" />
        </div>

        <RouterLink to="/kitchen" class="btn-3d-secondary mt-4 flex items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold text-emerald-800">
          Review in Kitchen Display <ChevronRight :size="14" />
        </RouterLink>
      </section>
    </div>

    <footer class="mt-5 flex flex-col justify-between gap-2 text-xs text-slate-500 sm:flex-row">
      <span>Kitchen service is active</span>
      <span>Showing {{ totalStationTickets }} queued tickets across {{ stations.length }} stations</span>
    </footer>
  </KitchenRoleLayout>
</template>
