<script setup>
import { computed, ref } from 'vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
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

const orders = ref([
  {
    id: 1088, table: 12, guests: 4, server: 'Marcus', elapsed: '22:18',
    station: 'Hot Line / Grill', status: 'delayed',
    allergy: 'Wild Mushroom Risotto: Gluten-Free & Zero Onion',
    items: [
      { quantity: 2, name: 'Ribeye Steak 12oz', detail: '1x Med-Rare, 1x Med • Truffle Butter', station: 'Grill' },
      { quantity: 1, name: 'Pan-Seared Salmon', detail: 'Asparagus, Lemon Beurre Blanc', station: 'Sauté' },
      { quantity: 1, name: 'Wild Mushroom Risotto', detail: 'GF stock only, zero shallot/onion', station: 'Sauté', allergy: true },
    ],
  },
  {
    id: 1091, table: 6, guests: 2, server: 'Elena', elapsed: '14:02',
    station: 'Sauté & Pasta', status: 'on-track',
    items: [
      { quantity: 1, name: 'Roasted Chicken Supreme', detail: 'Thyme jus, potato mousseline', station: 'Roast', done: true },
      { quantity: 1, name: 'Gnocchi Sorrentina', detail: 'San Marzano DOP, mozzarella, basil', station: 'Pasta' },
      { quantity: 2, name: 'Caesar Salad', detail: 'Dressing on side', station: 'Cold', done: true },
    ],
  },
  {
    id: 1095, table: 3, guests: 3, server: 'Carlos', elapsed: '03:15',
    station: 'Hot Line / Grill', status: 'new',
    items: [
      { quantity: 3, name: 'Wagyu Burger w/ Fries', detail: 'Brioche, aged gruyere, Medium', station: 'Grill' },
      { quantity: 1, name: 'Artisanal Cheese Board', detail: 'Honeycomb, almonds, sourdough', station: 'Cold' },
    ],
  },
  {
    id: 1085, table: 14, guests: 2, server: 'Marcus', elapsed: '01:12',
    station: 'Hot Line / Grill', status: 'ready',
    items: [
      { quantity: 2, name: 'Grilled Branzino Fillet', detail: 'Fennel purée, tapenade', station: 'Grill', done: true },
      { quantity: 1, name: 'Charred Broccolini', detail: 'Garlic chili crunch, lemon', station: 'Sauté', done: true },
    ],
  },
  {
    id: 1092, table: 21, guests: 4, server: 'Maya', elapsed: '11:45',
    station: 'Sauté & Pasta', status: 'on-track',
    items: [
      { quantity: 2, name: 'Hamachi Crudo', detail: 'Citrus ponzu, melon', station: 'Cold', done: true },
      { quantity: 2, name: 'Duck Breast Confit', detail: 'Parsnip velouté, spiced cherry', station: 'Grill' },
      { quantity: 2, name: 'Tagliatelle Al Ragù', detail: 'Slow-braised veal, reggiano', station: 'Pasta' },
    ],
  },
  {
    id: 1094, table: 8, guests: 2, server: 'Elena', elapsed: '06:40',
    station: 'Dessert & Bar', status: 'on-track',
    items: [
      { quantity: 1, name: 'Dark Chocolate Fondant', detail: 'Vanilla gelato, salted caramel', station: 'Pastry' },
      { quantity: 2, name: 'Espresso Double Ristretto', detail: 'Oat milk side jug', station: 'Bar', done: true },
    ],
  },
])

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

function startPreparing(order) {
  order.status = 'preparing'
}

function toggleItem(item) {
  item.done = !item.done
}

function markReady(order) {
  order.status = 'ready'
  order.items.forEach((item) => { item.done = true })
}

function bumpOrder(order) {
  lastBumped.value = { ...order, items: order.items.map((item) => ({ ...item })) }
  orders.value = orders.value.filter((ticket) => ticket.id !== order.id)
  completedToday.value += 1
}

function recallLastBumped() {
  if (!lastBumped.value || orders.value.some((order) => order.id === lastBumped.value.id)) return
  orders.value.unshift({ ...lastBumped.value, status: 'ready' })
  completedToday.value = Math.max(0, completedToday.value - 1)
  lastBumped.value = null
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

      <div v-if="visibleOrders.length === 0" class="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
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
