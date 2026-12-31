<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import { fetchOrders, updateOrderStatus } from '../../services/order.js'
import {
  computeElapsedMinutes,
  extractOrdersList,
  formatElapsedClock,
  resolveOrderCompletionAt,
  resolveOrderStation,
  resolveOrderTableLabel,
} from '../../utils/kitchenOrders.js'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChefHat,
  Clock3,
  Expand,
  RefreshCw,
  Volume2,
  VolumeX,
} from '@lucide/vue'

const stations = ['All Stations', 'Hot Line / Grill', 'Sauté & Pasta', 'Garde Manger', 'Dessert & Bar']
const activeStation = ref('All Stations')
const soundEnabled = ref(true)
const lastBumped = ref(null)
const completedOrdersData = ref([])
const orders = ref([])
const loading = ref(true)
const refreshing = ref(false)
const error = ref('')
const updatingIds = reactive({})
let pollTimer = null

const mapOrder = (order) => {
  const elapsedMinutes = computeElapsedMinutes(order.created_at)
  const apiStatus = String(order.status || 'pending').toLowerCase()
  const isDelayed = elapsedMinutes >= 15 && ['pending', 'preparing'].includes(apiStatus)
  const displayStatus = isDelayed
    ? 'delayed'
    : apiStatus === 'pending'
      ? 'new'
      : apiStatus === 'preparing'
        ? 'preparing'
        : apiStatus === 'ready'
          ? 'ready'
          : 'on-track'

  return {
    numericId: order.id,
    id: order.order_number || order.id,
    table: resolveOrderTableLabel(order),
    guests: order.session?.guest_count ?? order.guests ?? 0,
    server: order.user?.name || (order.session ? 'QR Guest' : 'Unassigned'),
    elapsedMinutes,
    elapsed: formatElapsedClock(elapsedMinutes),
    station: resolveOrderStation(order, 'detailed'),
    apiStatus,
    isDelayed,
    status: displayStatus,
    allergy: order.note ? `Order note: ${order.note}` : '',
    items: (order.items || []).map((entry) => {
      const menuItem = entry.menuItem || entry.menu_item || entry
      const itemNote = String(entry.note || '').trim()
      return {
        quantity: entry.quantity ?? entry.qty ?? 1,
        name: menuItem.name || 'Menu item',
        detail: itemNote || menuItem.description || '',
        hasNote: Boolean(itemNote),
        station: resolveOrderStation({ items: [entry] }, 'detailed').replace(' / Grill', ''),
        done: apiStatus === 'ready' || entry.status === 'ready',
      }
    }),
  }
}

async function loadTickets({ silent = false } = {}) {
  if (!silent) loading.value = true
  else refreshing.value = true
  error.value = ''
  try {
    const response = await fetchOrders({ per_page: 100 })
    const orderList = extractOrdersList(response)
    orders.value = orderList
      .filter((order) => !['completed', 'cancelled'].includes(String(order.status).toLowerCase()))
      .map(mapOrder)
    completedOrdersData.value = orderList
      .filter((order) => String(order.status).toLowerCase() === 'completed')
  } catch (err) {
    error.value = err.message || 'Unable to load kitchen orders.'
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

onMounted(() => {
  loadTickets()
  pollTimer = window.setInterval(() => loadTickets({ silent: true }), 15000)
})

onUnmounted(() => {
  if (pollTimer) window.clearInterval(pollTimer)
})

const visibleOrders = computed(() =>
  activeStation.value === 'All Stations'
    ? orders.value
    : orders.value.filter((order) => order.station === activeStation.value),
)

const inProgressCount = computed(() =>
  orders.value.filter((order) => ['pending', 'preparing'].includes(order.apiStatus)).length,
)

const delayedCount = computed(() => orders.value.filter((order) => order.isDelayed).length)

const completedToday = computed(() => completedOrdersData.value.length)

const avgPrepMinutes = computed(() => {
  if (completedOrdersData.value.length > 0) {
    const mins = completedOrdersData.value.map((o) =>
      computeElapsedMinutes(o.created_at, resolveOrderCompletionAt(o))
    )
    return (mins.reduce((a, b) => a + b, 0) / mins.length).toFixed(1)
  }
  if (!orders.value.length) return '0.0'
  const total = orders.value.reduce((sum, o) => sum + o.elapsedMinutes, 0)
  return (total / orders.value.length).toFixed(1)
})

const onTimeRateLabel = computed(() => {
  const total = orders.value.length + completedOrdersData.value.length
  if (!total) return '100% on-time'
  const late = orders.value.filter((o) => o.isDelayed).length
  const pct = Math.max(0, Math.round(((total - late) / total) * 100))
  return `${pct}% on-time`
})

function statusLabel(status) {
  return {
    delayed: 'DELAYED',
    new: 'NEW TICKET',
    ready: 'READY AT PASS',
    preparing: 'PREPARING',
    'on-track': 'ON TRACK',
  }[status] || 'ON TRACK'
}

function statusTextClass(status) {
  return {
    delayed: 'text-rose-600',
    new: 'text-amber-600',
    ready: 'text-emerald-700',
    preparing: 'text-amber-700',
    'on-track': 'text-emerald-700',
  }[status] || 'text-emerald-700'
}

async function startPreparing(order) {
  const key = order.numericId ?? order.id
  if (updatingIds[key]) return
  const prevApiStatus = order.apiStatus
  const prevStatus = order.status
  error.value = ''
  updatingIds[key] = true
  order.apiStatus = 'preparing'
  order.status = order.isDelayed ? 'delayed' : 'preparing'
  try {
    await updateOrderStatus(key, 'preparing')
  } catch (err) {
    order.apiStatus = prevApiStatus
    order.status = prevStatus
    error.value = err.message || 'Unable to start preparing the order.'
  } finally {
    delete updatingIds[key]
  }
}

function toggleItem(item) {
  item.done = !item.done
}

async function markReady(order) {
  const key = order.numericId ?? order.id
  if (updatingIds[key]) return
  const prevApiStatus = order.apiStatus
  const prevStatus = order.status
  const prevDelayed = order.isDelayed
  const prevDone = order.items.map((item) => item.done)
  error.value = ''
  updatingIds[key] = true
  order.apiStatus = 'ready'
  order.isDelayed = false
  order.status = 'ready'
  order.items.forEach((item) => { item.done = true })
  try {
    await updateOrderStatus(key, 'ready')
  } catch (err) {
    order.apiStatus = prevApiStatus
    order.status = prevStatus
    order.isDelayed = prevDelayed
    order.items.forEach((item, idx) => { item.done = prevDone[idx] })
    error.value = err.message || 'Unable to mark the order ready.'
  } finally {
    delete updatingIds[key]
  }
}

async function bumpOrder(order) {
  const key = order.numericId ?? order.id
  if (updatingIds[key]) return
  const prevIndex = orders.value.findIndex((ticket) => ticket.id === order.id)
  const prevLastBumped = lastBumped.value
  error.value = ''
  updatingIds[key] = true
  lastBumped.value = { ...order, items: order.items.map((item) => ({ ...item })) }
  orders.value = orders.value.filter((ticket) => ticket.id !== order.id)
  try {
    await updateOrderStatus(key, 'completed')
    completedOrdersData.value.unshift({
      ...order,
      status: 'completed',
      created_at: new Date(Date.now() - order.elapsedMinutes * 60000).toISOString(),
    })
  } catch (err) {
    const insertAt = prevIndex >= 0 ? prevIndex : 0
    orders.value.splice(insertAt, 0, order)
    lastBumped.value = prevLastBumped
    error.value = err.message || 'Unable to complete the order.'
  } finally {
    delete updatingIds[key]
  }
}

async function recallLastBumped() {
  if (!lastBumped.value || orders.value.some((order) => order.id === lastBumped.value.id)) return
  const ticket = lastBumped.value
  const key = ticket.numericId ?? ticket.id
  if (updatingIds[key]) return
  error.value = ''
  updatingIds[key] = true
  try {
    await updateOrderStatus(key, 'ready')
    orders.value.unshift({ ...ticket, apiStatus: 'ready', isDelayed: false, status: 'ready' })
    completedOrdersData.value = completedOrdersData.value.filter(
      (entry) => (entry.order_number || entry.id) !== ticket.id
    )
    lastBumped.value = null
  } catch (err) {
    error.value = err.message || 'Unable to recall the order.'
  } finally {
    delete updatingIds[key]
  }
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
    else await document.exitFullscreen()
  } catch (error) {
    console.error('Unable to toggle fullscreen mode:', error)
  }
}
</script>

<template>
  <KitchenRoleLayout active-page="display" page-title="Kitchen Display (KDS)">
    <p v-if="error" role="alert" class="mb-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600">
      {{ error }}
    </p>
    <p v-if="loading" role="status" aria-live="polite" class="mb-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
      <span aria-hidden="true" class="size-3.5 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
      Loading kitchen tickets…
    </p>

    <!-- Station Toolbar -->
    <div class="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div class="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Filter by kitchen station">
        <button
          v-for="station in stations"
          :key="station"
          type="button"
          role="tab"
          :aria-selected="activeStation === station"
          class="shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
          :class="activeStation === station ? 'bg-emerald-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
          @click="activeStation = station"
        >
          {{ station }}
        </button>
      </div>

      <div class="flex shrink-0 items-center justify-end gap-2">
        <button
          type="button"
          class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
          :disabled="loading || refreshing"
          @click="loadTickets({ silent: false })"
        >
          <RefreshCw :size="13" :class="loading || refreshing ? 'animate-spin' : ''" /> Refresh
        </button>
        <button
          type="button"
          class="btn-3d-danger-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="!lastBumped"
          @click="recallLastBumped"
        >
          <RefreshCw :size="13" /> Recall Last Bumped
        </button>
        <button
          type="button"
          class="btn-3d-secondary grid size-9 place-items-center rounded-xl text-slate-600"
          :aria-label="soundEnabled ? 'Mute sound' : 'Enable sound'"
          @click="soundEnabled = !soundEnabled"
        >
          <Volume2 v-if="soundEnabled" :size="16" />
          <VolumeX v-else :size="16" />
        </button>
        <button
          type="button"
          class="btn-3d-secondary grid size-9 place-items-center rounded-xl text-slate-600"
          aria-label="Toggle fullscreen"
          @click="toggleFullscreen"
        >
          <Expand :size="15" />
        </button>
      </div>
    </div>

    <!-- Active Ticket Grid -->
    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Active kitchen orders">
      <article
        v-for="order in visibleOrders"
        :key="order.id"
        class="flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md"
        :class="order.status === 'delayed' ? 'border-rose-200' : 'border-slate-200/80'"
      >
        <header class="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <div class="flex items-baseline gap-2">
              <h2 class="text-xl font-extrabold tracking-tight text-slate-900">#{{ order.id }}</h2>
              <span class="text-xs font-medium text-slate-500">Table {{ order.table }} • {{ order.guests }} Guests</span>
            </div>
            <p class="mt-0.5 text-xs text-slate-500">Server: {{ order.server }}</p>
          </div>
          <div class="text-right" :class="statusTextClass(order.status)">
            <div class="inline-flex items-center gap-1 text-sm font-bold">
              <Clock3 :size="14" /> {{ order.elapsed }}
            </div>
            <p class="mt-0.5 text-[10px] font-extrabold tracking-wider uppercase">{{ statusLabel(order.status) }}</p>
          </div>
        </header>

        <div v-if="order.allergy" class="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2.5 text-xs text-rose-900">
          <AlertCircle :size="15" class="mt-0.5 shrink-0 text-rose-600" />
          <div>
            <p class="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">Allergy Warning</p>
            <p class="mt-0.5 font-medium leading-snug">{{ order.allergy }}</p>
          </div>
        </div>

        <ul class="flex-1 space-y-1.5 p-4">
          <li
            v-for="(item, index) in order.items"
            :key="`${order.id}-${index}`"
            class="flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition"
            :class="item.done ? 'bg-slate-100/80 opacity-75' : ''"
          >
            <button
              type="button"
              class="mt-0.5 grid size-4 shrink-0 place-items-center rounded border transition"
              :class="item.done ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-300 bg-white'"
              :aria-label="`${item.done ? 'Mark incomplete' : 'Mark complete'}: ${item.name}`"
              @click="toggleItem(item)"
            >
              <Check v-if="item.done" :size="11" />
            </button>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-semibold leading-snug" :class="item.allergy ? 'text-rose-700' : 'text-slate-900'">
                <span class="font-extrabold">{{ item.quantity }}×</span> {{ item.name }}
              </p>
              <p v-if="item.detail" class="mt-0.5 text-[11px] leading-snug" :class="item.hasNote ? 'font-semibold text-amber-700' : 'text-slate-500'">
                {{ item.hasNote ? `Note: ${item.detail}` : item.detail }}
              </p>
            </div>
            <span class="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              {{ item.station }}
            </span>
          </li>
        </ul>

        <footer class="border-t border-slate-100 bg-slate-50/60 p-3">
          <button
            v-if="order.apiStatus === 'pending'"
            type="button"
            :disabled="Boolean(updatingIds[order.numericId ?? order.id])"
            class="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 active:translate-y-px disabled:opacity-50"
            @click="startPreparing(order)"
          >
            <ChefHat :size="15" /> {{ updatingIds[order.numericId ?? order.id] ? 'Updating…' : 'Start Preparing' }}
          </button>
          <button
            v-else-if="order.apiStatus === 'ready'"
            type="button"
            :disabled="Boolean(updatingIds[order.numericId ?? order.id])"
            class="btn-3d-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            @click="bumpOrder(order)"
          >
            <CheckCircle2 :size="15" /> {{ updatingIds[order.numericId ?? order.id] ? 'Completing…' : 'Complete / Bump Order' }}
          </button>
          <button
            v-else
            type="button"
            :disabled="Boolean(updatingIds[order.numericId ?? order.id])"
            class="btn-3d-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            @click="markReady(order)"
          >
            <Check :size="15" /> {{ updatingIds[order.numericId ?? order.id] ? 'Updating…' : 'Mark as Ready' }}
          </button>
        </footer>
      </article>

      <div v-if="!loading && !error && visibleOrders.length === 0" class="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
        No active tickets for {{ activeStation }}.
      </div>
    </section>

    <!-- Service Summary Footer -->
    <footer class="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between" aria-label="Kitchen service summary">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
        <div class="flex items-baseline gap-2">
          <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Avg Prep</span>
          <strong class="text-sm font-bold text-slate-900">{{ avgPrepMinutes }} min</strong>
          <span class="text-emerald-700 font-medium">(Target &lt;15m)</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">In Progress</span>
          <strong class="text-sm font-bold text-slate-900">{{ inProgressCount }} tickets</strong>
          <span class="font-semibold text-rose-600">{{ delayedCount }} delayed</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Completed Today</span>
          <strong class="text-sm font-bold text-slate-900">{{ completedToday }}</strong>
          <span class="text-slate-500">{{ onTimeRateLabel }}</span>
        </div>
      </div>

      <p class="flex items-center gap-2 text-xs text-slate-500">
        <span>Pass Station: <strong class="text-emerald-700">Active</strong></span>
        <span class="size-1.5 rounded-full bg-emerald-500"></span>
        <span>Line Synced</span>
      </p>
    </footer>
  </KitchenRoleLayout>
</template>
