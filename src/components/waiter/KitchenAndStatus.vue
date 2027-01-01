<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Check, Clock3, RefreshCw, Search } from '@lucide/vue'
import { fetchOrders, updateOrderStatus } from '../../services/order.js'
import {
  computeElapsedMinutes,
  extractOrdersList,
  resolveOrderStation,
  resolveOrderTableLabel,
} from '../../utils/kitchenOrders.js'

const station = ref('All stations')
const search = ref('')
const tickets = ref([])
const loading = ref(true)
const apiError = ref('')
const updatingIds = reactive({})
let pollTimer = null

const statusDisplay = {
  pending: 'Pending',
  preparing: 'In Progress',
  in_kitchen: 'In Progress',
  in_progress: 'In Progress',
  ready: 'Ready',
}

function mapTicket(order) {
  const apiStatus = String(order.status || 'pending').toLowerCase()
  const itemsText = Array.isArray(order.items) && order.items.length
    ? order.items
        .map((entry) => `${entry.menu_item?.name || 'Dish'} ×${entry.quantity}`)
        .join(', ')
    : 'No items listed'

  return {
    rawId: order.id,
    id: order.order_number ? `#${order.order_number}` : `#ORD-${order.id}`,
    table: resolveOrderTableLabel(order),
    station: resolveOrderStation(order, 'compact'),
    items: itemsText,
    elapsed: computeElapsedMinutes(order.created_at),
    apiStatus,
    status: statusDisplay[apiStatus] || 'Pending',
  }
}

async function loadTickets({ silent = false } = {}) {
  if (!silent) loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrders({ per_page: 100 })
    const raw = extractOrdersList(res).filter(
      (o) => !['completed', 'cancelled'].includes(String(o.status || '').toLowerCase()),
    )
    tickets.value = raw.map(mapTicket)
  } catch (error) {
    apiError.value = error.message || 'Unable to load kitchen tickets.'
  } finally {
    loading.value = false
  }
}

const visible = computed(() => tickets.value.filter((ticket) =>
  (station.value === 'All stations' || ticket.station === station.value) &&
  (!search.value || `${ticket.id} ${ticket.table} ${ticket.items}`.toLowerCase().includes(search.value.toLowerCase()))
))

async function advance(ticket) {
  if (updatingIds[ticket.rawId]) return
  const prevApi = ticket.apiStatus
  const prevStatus = ticket.status
  const nextApi = ticket.apiStatus === 'ready' ? 'completed' : 'ready'

  updatingIds[ticket.rawId] = true
  apiError.value = ''
  ticket.apiStatus = nextApi
  ticket.status = nextApi === 'ready' ? 'Ready' : 'Completed'

  try {
    await updateOrderStatus(ticket.rawId, nextApi)
    if (nextApi === 'completed') {
      tickets.value = tickets.value.filter((t) => t.rawId !== ticket.rawId)
    }
  } catch (error) {
    ticket.apiStatus = prevApi
    ticket.status = prevStatus
    apiError.value = error.message || `Unable to update ${ticket.id}.`
  } finally {
    delete updatingIds[ticket.rawId]
  }
}

onMounted(() => {
  loadTickets()
  pollTimer = window.setInterval(() => loadTickets({ silent: true }), 15000)
})

onBeforeUnmount(() => {
  if (pollTimer) window.clearInterval(pollTimer)
})
</script>

<template>
  <WaiterLayout section="Operations" title="Kitchen Status">
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Waiter Operations</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Kitchen &amp; Bar Status</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Monitor preparation tickets and mark served dishes completed.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
          :disabled="loading"
          @click="loadTickets()"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <label class="relative">
          <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="search"
            type="search"
            placeholder="Search tickets..."
            class="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-700 sm:w-60"
          />
        </label>
      </div>
    </div>

    <div v-if="apiError" role="alert" class="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
      <span>{{ apiError }}</span>
      <button type="button" class="font-semibold underline" @click="loadTickets()">Retry</button>
    </div>

    <div class="mb-5 flex gap-2">
      <button
        v-for="item in ['All stations', 'Kitchen', 'Bar']"
        :key="item"
        type="button"
        class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
        :class="station === item ? 'bg-emerald-800 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'"
        @click="station = item"
      >
        {{ item }}
      </button>
    </div>

    <p v-if="loading && !tickets.length" class="py-12 text-center text-sm text-slate-500">Loading active kitchen &amp; bar tickets…</p>

    <section v-else-if="visible.length" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="ticket in visible" :key="ticket.rawId" class="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-base font-bold text-emerald-800">{{ ticket.id }}</p>
            <p class="mt-0.5 text-xs font-medium text-slate-500">{{ ticket.table }} • {{ ticket.station }}</p>
          </div>
          <span
            class="rounded-full px-2.5 py-1 text-[11px] font-semibold"
            :class="ticket.status === 'Ready' ? 'bg-emerald-50 text-emerald-700' : ticket.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700'"
          >
            {{ ticket.status }}
          </span>
        </div>

        <p class="my-4 flex-1 border-y border-slate-100 py-4 text-sm leading-relaxed text-slate-700">{{ ticket.items }}</p>

        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-1.5 text-xs font-medium" :class="ticket.elapsed >= 15 ? 'text-rose-600' : 'text-slate-500'">
            <Clock3 :size="14" /> {{ ticket.elapsed }} min
          </span>
          <button
            v-if="ticket.status === 'Ready'"
            type="button"
            class="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            :disabled="Boolean(updatingIds[ticket.rawId])"
            @click="advance(ticket)"
          >
            Mark Served <Check :size="13" />
          </button>
          <span v-else class="text-xs font-semibold text-slate-500">{{ ticket.status }}</span>
        </div>
      </article>
    </section>

    <p v-else class="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
      No active kitchen or bar tickets.
    </p>
  </WaiterLayout>
</template>
