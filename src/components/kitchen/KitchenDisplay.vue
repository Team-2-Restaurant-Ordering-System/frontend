<script setup>
import { computed, onMounted, ref } from 'vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import { fetchOrders, updateOrderStatus } from '../../services/order.js'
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
const completedToday = ref(124)
const orders = ref([])
const loading = ref(true)
const error = ref('')

const stationFor = (order) => {
  const names = (order.items || []).map((entry) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    return String(menuItem.name || '').toLowerCase()
  })
  if (names.some((name) => /espresso|coffee|tea|juice|drink|cocktail|dessert|chocolate|fondant/.test(name))) {
    return 'Dessert & Bar'
  }
  if (names.some((name) => /salad|crudo|burrata|carpaccio|starter/.test(name))) return 'Garde Manger'
  if (names.some((name) => /pasta|gnocchi|tagliatelle|risotto|ragu/.test(name))) return 'Sauté & Pasta'
  return 'Hot Line / Grill'
}

const mapOrder = (order) => {
  const elapsedMinutes = order.created_at
    ? Math.max(0, Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000))
    : 0
  const table = order.session?.table
  const tableName = table?.code || table?.name || table?.number || order.table || 'Unassigned'
  const guests = order.session?.guest_count ?? order.guests ?? 0
  const apiStatus = String(order.status || 'pending').toLowerCase()
  let status = apiStatus === 'pending'
    ? 'new'
    : apiStatus === 'preparing'
      ? 'preparing'
      : apiStatus === 'ready'
        ? 'ready'
        : 'on-track'
  if (elapsedMinutes >= 15 && ['new', 'preparing', 'on-track'].includes(status)) status = 'delayed'

  return {
    numericId: order.id,
    id: order.order_number || order.id,
    table: tableName,
    guests,
    server: order.user?.name || 'Unassigned',
    elapsed: `${String(Math.floor(elapsedMinutes / 60)).padStart(2, '0')}:${String(elapsedMinutes % 60).padStart(2, '0')}`,
    station: stationFor(order),
    status,
    allergy: order.note ? `Order note: ${order.note}` : '',
    items: (order.items || []).map((entry) => {
      const menuItem = entry.menuItem || entry.menu_item || entry
      return {
        quantity: entry.quantity ?? entry.qty ?? 1,
        name: menuItem.name || 'Menu item',
        detail: menuItem.description || '',
        station: stationFor({ items: [entry] }).replace(' / Grill', ''),
        done: apiStatus === 'ready',
      }
    }),
  }
}

onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    const response = await fetchOrders()
    const payload = response.data
    const orderList = Array.isArray(payload) ? payload : payload?.data || []
    orders.value = orderList
      .filter((order) => !['completed', 'cancelled'].includes(String(order.status).toLowerCase()))
      .map(mapOrder)
    completedToday.value = (Array.isArray(payload) ? payload : payload?.data || [])
      .filter((order) => String(order.status).toLowerCase() === 'completed').length
  } catch (err) {
    error.value = err.message || 'Unable to load kitchen orders.'
  } finally {
    loading.value = false
  }
})

const visibleOrders = computed(() =>
  activeStation.value === 'All Stations'
    ? orders.value
    : orders.value.filter((order) => order.station === activeStation.value),
)

const inProgressCount = computed(() =>
  orders.value.filter((order) => ['preparing', 'on-track', 'delayed'].includes(order.status)).length,
)

const delayedCount = computed(() => orders.value.filter((order) => order.status === 'delayed').length)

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
  try {
    await updateOrderStatus(order.numericId ?? order.id, 'preparing')
    order.status = 'preparing'
  } catch (err) {
    error.value = err.message || 'Unable to start preparing the order.'
  }
}

function toggleItem(item) {
  item.done = !item.done
}

async function markReady(order) {
  try {
    await updateOrderStatus(order.numericId ?? order.id, 'ready')
    order.status = 'ready'
    order.items.forEach((item) => { item.done = true })
  } catch (err) {
    error.value = err.message || 'Unable to mark the order ready.'
  }
}

async function bumpOrder(order) {
  try {
    await updateOrderStatus(order.numericId ?? order.id, 'completed')
    lastBumped.value = { ...order, items: order.items.map((item) => ({ ...item })) }
    orders.value = orders.value.filter((ticket) => ticket.id !== order.id)
    completedToday.value += 1
  } catch (err) {
    error.value = err.message || 'Unable to complete the order.'
  }
}

async function recallLastBumped() {
  if (!lastBumped.value || orders.value.some((order) => order.id === lastBumped.value.id)) return
  try {
    await updateOrderStatus(lastBumped.value.numericId ?? lastBumped.value.id, 'ready')
    orders.value.unshift({ ...lastBumped.value, status: 'ready' })
    completedToday.value = Math.max(0, completedToday.value - 1)
    lastBumped.value = null
  } catch (err) {
    error.value = err.message || 'Unable to recall the order.'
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
              <p class="mt-0.5 text-[11px] leading-snug text-slate-500">{{ item.detail }}</p>
            </div>
            <span class="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              {{ item.station }}
            </span>
          </li>
        </ul>

        <footer class="border-t border-slate-100 bg-slate-50/60 p-3">
          <button
            v-if="order.status === 'new'"
            type="button"
            class="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 active:translate-y-px"
            @click="startPreparing(order)"
          >
            <ChefHat :size="15" /> Start Preparing
          </button>
          <button
            v-else-if="order.status === 'ready'"
            type="button"
            class="btn-3d-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            @click="bumpOrder(order)"
          >
            <CheckCircle2 :size="15" /> Complete / Bump Order
          </button>
          <button
            v-else
            type="button"
            class="btn-3d-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            @click="markReady(order)"
          >
            <Check :size="15" /> Mark as Ready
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
          <strong class="text-sm font-bold text-slate-900">14.2 min</strong>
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
          <span class="text-slate-500">99.2% on-time</span>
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
