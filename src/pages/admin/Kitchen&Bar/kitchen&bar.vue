<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Check,
  ChefHat,
  Clock3,
  Eye,
  Flame,
  RefreshCw,
  Search,
  TimerReset,
  UtensilsCrossed,
} from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useToast } from '../../../composables/useToast'
import { fetchOrders, updateOrderStatus } from '../../../services/order.js'
import { formatDuration } from '../../../utils/format.js'
import {
  computeElapsedMinutes,
  extractOrdersList,
  resolveOrderStation,
  resolveOrderTableLabel,
} from '../../../utils/kitchenOrders.js'

const toast = useToast()
const search = ref('')
const activeStation = ref('All stations')
const activeStatusFilter = ref('All') // 'All' | 'Pending' | 'In Kitchen' | 'Ready'
const orders = ref([])
const loading = ref(true)
const error = ref('')
const updatingIds = reactive({})
let pollTimer = null

const statusMeta = (raw) => {
  const s = String(raw || 'pending').toLowerCase()
  if (s === 'preparing' || s === 'in_kitchen' || s === 'in_progress') {
    return {
      key: 'preparing',
      label: 'In Kitchen',
      pill: 'border-sky-200 bg-sky-50 text-sky-800',
      bar: 'bg-sky-500',
      actionLabel: 'Mark Ready',
      nextApi: 'ready',
    }
  }
  if (s === 'ready') {
    return {
      key: 'ready',
      label: 'Ready',
      pill: 'border-[#1D4D3E]/25 bg-[#F2C94C]/45 text-[#1D4D3E]',
      bar: 'bg-[#1D4D3E]',
      actionLabel: 'Complete Order',
      nextApi: 'completed',
    }
  }
  return {
    key: 'pending',
    label: 'Pending',
    pill: 'border-amber-200 bg-amber-50 text-amber-800',
    bar: 'bg-amber-500',
    actionLabel: 'Start Preparing',
    nextApi: 'preparing',
  }
}

const mapOrder = (order) => {
  const orderItems = Array.isArray(order.items) ? order.items : []
  const parsedItems = orderItems.map((entry, idx) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    return {
      key: `${entry.id || idx}-${menuItem.name || 'item'}`,
      name: menuItem.name || 'Menu dish',
      qty: Number(entry.quantity ?? entry.qty ?? 1),
      note: entry.note || '',
    }
  })

  const shortTable = resolveOrderTableLabel(order)
  const zone = order.session?.table?.zone || ''
  const meta = statusMeta(order.status)

  return {
    id: order.order_number || `ORD-${order.id}`,
    numericId: order.id,
    shortTable,
    zone,
    station: resolveOrderStation(order, 'compact'),
    note: order.note || '',
    parsedItems,
    searchItemsText: parsedItems.map((i) => `${i.qty}x ${i.name} ${i.note}`).join(' '),
    elapsed: computeElapsedMinutes(order.created_at),
    status: meta.label,
    statusKey: meta.key,
    pillClass: meta.pill,
    barClass: meta.bar,
    actionLabel: meta.actionLabel,
    nextApi: meta.nextApi,
  }
}

async function loadKitchenBar({ silent = false } = {}) {
  if (!silent) loading.value = true
  error.value = ''
  try {
    const response = await fetchOrders({ per_page: 100 })
    const orderList = extractOrdersList(response)
    orders.value = orderList
      .filter((order) => !['completed', 'cancelled'].includes(String(order.status || '').toLowerCase()))
      .map(mapOrder)
  } catch (err) {
    error.value = err.message || 'Unable to load kitchen orders.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadKitchenBar()
  pollTimer = window.setInterval(() => loadKitchenBar({ silent: true }), 15000)
})

onUnmounted(() => {
  if (pollTimer) window.clearInterval(pollTimer)
})

const counts = computed(() => ({
  all: orders.value.length,
  pending: orders.value.filter((order) => order.status === 'Pending').length,
  preparing: orders.value.filter((order) => order.status === 'In Kitchen').length,
  ready: orders.value.filter((order) => order.status === 'Ready').length,
}))

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase()
  return orders.value.filter((order) => {
    const matchesStation = activeStation.value === 'All stations' || order.station === activeStation.value
    const matchesStatus = activeStatusFilter.value === 'All' || order.status === activeStatusFilter.value
    const matchesSearch =
      !query ||
      [order.id, order.shortTable, order.zone, order.searchItemsText, order.status]
        .some((value) => String(value || '').toLowerCase().includes(query))
    return matchesStation && matchesStatus && matchesSearch
  })
})

function toggleStatusFilter(label) {
  activeStatusFilter.value = activeStatusFilter.value === label ? 'All' : label
}

async function advanceOrder(order) {
  const key = order.numericId ?? order.id
  if (updatingIds[key]) return

  const snapshot = { ...order }
  const nextApiStatus = order.nextApi
  const prevIndex = orders.value.findIndex((o) => o.id === order.id)

  error.value = ''
  updatingIds[key] = true

  if (nextApiStatus === 'completed') {
    orders.value = orders.value.filter((o) => o.id !== order.id)
  } else {
    const nextMeta = statusMeta(nextApiStatus)
    order.status = nextMeta.label
    order.statusKey = nextMeta.key
    order.pillClass = nextMeta.pill
    order.barClass = nextMeta.bar
    order.actionLabel = nextMeta.actionLabel
    order.nextApi = nextMeta.nextApi
  }

  try {
    await updateOrderStatus(key, nextApiStatus)
    toast.show(`Ticket #${order.id} updated`)
  } catch (err) {
    if (nextApiStatus === 'completed') {
      orders.value.splice(prevIndex >= 0 ? prevIndex : 0, 0, snapshot)
    } else {
      Object.assign(order, snapshot)
    }
    error.value = err.message || 'Unable to update order status.'
  } finally {
    delete updatingIds[key]
  }
}
</script>

<template>
  <AdminLayout section="Operations" title="Kitchen & Bar">
    <div class="space-y-4">
      <!-- Page Header -->
      <header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-[0.15em] text-[#1D4D3E]">Kitchen Queue</p>
          <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
            Kitchen &amp; Bar
          </h1>
          <p class="mt-0.5 text-xs text-[#5A6B62]">
            Tap a summary card to filter tickets, inspect dishes, or move orders to the next stage in one click.
          </p>
        </div>

        <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          <label class="relative block flex-1 sm:w-64 sm:flex-initial">
            <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
            <input
              v-model="search"
              type="search"
              placeholder="Search table, dish, or #..."
              class="w-full rounded-xl border border-[#DFD7C1] bg-white py-2.5 pl-9 pr-3 text-xs font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:border-[#1D4D3E] focus:outline-none"
            />
          </label>
          <button
            type="button"
            class="btn-3d-secondary !py-2.5"
            :disabled="loading"
            @click="loadKitchenBar()"
          >
            <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
          </button>
        </div>
      </header>

      <p v-if="error" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
        {{ error }}
      </p>

      <!-- Clickable 3 KPI Filter Cards -->
      <section class="grid gap-3.5 sm:grid-cols-3" aria-label="Filter tickets by status">
        <button
          type="button"
          class="flex items-center gap-3.5 rounded-2xl border p-4 text-left transition"
          :class="
            activeStatusFilter === 'Pending'
              ? 'border-[#1D4D3E] bg-[#FAF7EE] ring-2 ring-[#1D4D3E]/15 shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40'
          "
          @click="toggleStatusFilter('Pending')"
        >
          <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800">
            <TimerReset :size="20" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Pending</p>
            <p class="mt-0.5 font-display text-2xl font-extrabold text-amber-700 tabular-nums">{{ counts.pending }}</p>
            <p class="text-[11px] text-[#5A6B62]">Waiting to start</p>
          </div>
          <span v-if="activeStatusFilter === 'Pending'" class="rounded-full bg-[#1D4D3E] px-2 py-0.5 text-[10px] font-bold text-[#F2C94C]">
            Active
          </span>
        </button>

        <button
          type="button"
          class="flex items-center gap-3.5 rounded-2xl border p-4 text-left transition"
          :class="
            activeStatusFilter === 'In Kitchen'
              ? 'border-[#1D4D3E] bg-[#FAF7EE] ring-2 ring-[#1D4D3E]/15 shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40'
          "
          @click="toggleStatusFilter('In Kitchen')"
        >
          <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-800">
            <Flame :size="20" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">In Preparation</p>
            <p class="mt-0.5 font-display text-2xl font-extrabold text-sky-700 tabular-nums">{{ counts.preparing }}</p>
            <p class="text-[11px] text-[#5A6B62]">Cooking on the line</p>
          </div>
          <span v-if="activeStatusFilter === 'In Kitchen'" class="rounded-full bg-[#1D4D3E] px-2 py-0.5 text-[10px] font-bold text-[#F2C94C]">
            Active
          </span>
        </button>

        <button
          type="button"
          class="flex items-center gap-3.5 rounded-2xl border p-4 text-left transition"
          :class="
            activeStatusFilter === 'Ready'
              ? 'border-[#1D4D3E] bg-[#FAF7EE] ring-2 ring-[#1D4D3E]/15 shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40'
          "
          @click="toggleStatusFilter('Ready')"
        >
          <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]">
            <ChefHat :size="20" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Ready to Serve</p>
            <p class="mt-0.5 font-display text-2xl font-extrabold text-[#1D4D3E] tabular-nums">{{ counts.ready }}</p>
            <p class="text-[11px] text-[#5A6B62]">Ready for table pickup</p>
          </div>
          <span v-if="activeStatusFilter === 'Ready'" class="rounded-full bg-[#1D4D3E] px-2 py-0.5 text-[10px] font-bold text-[#F2C94C]">
            Active
          </span>
        </button>
      </section>

      <!-- Tickets Board -->
      <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-[#EDE7D4] bg-[#FAF7EE] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-wrap items-center gap-2.5">
            <h2 class="text-base font-extrabold text-[#1D4D3E]">Order Tickets</h2>
            <span class="rounded-full border border-[#DFD7C1] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1D4D3E]">
              {{ visibleOrders.length }} shown
            </span>
            <button
              v-if="activeStatusFilter !== 'All'"
              type="button"
              class="rounded-full bg-[#EFEAD8] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4D3E] hover:bg-[#F2C94C]/45"
              @click="activeStatusFilter = 'All'"
            >
              Clear "{{ activeStatusFilter }}" filter ×
            </button>
          </div>

          <div class="flex flex-wrap gap-1.5 rounded-xl border border-[#DFD7C1] bg-white p-1">
            <button
              v-for="station in ['All stations', 'Kitchen', 'Bar']"
              :key="station"
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-bold transition"
              :class="activeStation === station ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
              @click="activeStation = station"
            >
              {{ station }}
            </button>
          </div>
        </div>

        <p v-if="loading && !orders.length" class="px-5 py-12 text-center text-xs font-semibold text-[#5A6B62]">
          Loading kitchen and bar tickets…
        </p>

        <div v-else class="grid gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="order in visibleOrders"
            :key="order.id"
            class="flex flex-col overflow-hidden rounded-2xl border border-[#DFD7C1] bg-white shadow-2xs transition hover:border-[#1D4D3E]/45 hover:shadow-sm"
          >
            <!-- Colored Top Priority Strip -->
            <div class="h-1.5 w-full" :class="order.barClass"></div>

            <!-- Card Header: Prominent Table Badge + Ticket # -->
            <div class="flex items-start justify-between gap-3 border-b border-[#EDE7D4] bg-[#FAF7EE]/65 px-4 py-3.5">
              <div class="flex min-w-0 items-center gap-3">
                <div class="grid h-10 min-w-[44px] shrink-0 place-items-center rounded-xl bg-[#1D4D3E] px-2 font-display text-xs font-extrabold text-[#F2C94C]">
                  {{ order.shortTable }}
                </div>
                <div class="min-w-0">
                  <p class="truncate text-sm font-extrabold text-[#1D4D3E]">#{{ order.id }}</p>
                  <p class="truncate text-[11px] font-medium text-[#5A6B62]">
                    {{ order.zone || 'Main Hall' }} · {{ order.station }}
                  </p>
                </div>
              </div>
              <span class="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold" :class="order.pillClass">
                {{ order.status }}
              </span>
            </div>

            <!-- Scannable Per-Dish Breakdown -->
            <div class="flex-1 space-y-2.5 px-4 py-3.5">
              <ul v-if="order.parsedItems.length" class="space-y-2">
                <li
                  v-for="item in order.parsedItems"
                  :key="item.key"
                  class="flex items-start gap-2.5 text-xs"
                >
                  <span class="inline-grid min-w-[26px] shrink-0 place-items-center rounded-lg border border-[#DFD7C1] bg-[#FAF7EE] px-1.5 py-0.5 font-extrabold text-[#1D4D3E] tabular-nums">
                    {{ item.qty }}×
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="font-bold leading-snug text-[#1D4D3E]">{{ item.name }}</p>
                    <p v-if="item.note" class="mt-0.5 text-[11px] font-medium text-amber-800">Note: {{ item.note }}</p>
                  </div>
                </li>
              </ul>

              <div v-else class="flex items-center gap-2 rounded-xl border border-dashed border-[#DFD7C1] bg-[#FAF7EE]/60 px-3 py-3 text-xs text-[#6B7A72]">
                <UtensilsCrossed :size="14" class="shrink-0" />
                <span>No dishes recorded yet</span>
              </div>

              <div v-if="order.note" class="rounded-xl border border-[#F2C94C] bg-[#FDF5D7] px-3 py-2 text-[11px] font-semibold text-[#1D4D3E]">
                Kitchen note: {{ order.note }}
              </div>
            </div>

            <!-- Clear Footer Actions -->
            <div class="flex items-center justify-between gap-2 border-t border-[#EDE7D4] bg-[#FAF7EE]/55 px-4 py-3">
              <span
                class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold tabular-nums"
                :class="order.elapsed >= 15 ? 'bg-rose-50 text-rose-700' : 'bg-[#EFEAD8] text-[#1D4D3E]'"
              >
                <Clock3 :size="13" /> {{ formatDuration(order.elapsed) }}
              </span>

              <div class="flex items-center gap-2">
                <RouterLink
                  :to="`/admin/orders/${order.numericId}`"
                  class="btn-3d-secondary !px-2.5 !py-1.5 text-[11px]"
                >
                  <Eye :size="13" /> View
                </RouterLink>

                <button
                  type="button"
                  :disabled="Boolean(updatingIds[order.numericId ?? order.id])"
                  class="btn-3d-primary !px-3 !py-1.5 text-[11px]"
                  @click="advanceOrder(order)"
                >
                  <span>{{ updatingIds[order.numericId ?? order.id] ? 'Saving…' : order.actionLabel }}</span>
                  <Check :size="13" class="text-[#F2C94C]" />
                </button>
              </div>
            </div>
          </article>

          <div
            v-if="!loading && !error && visibleOrders.length === 0"
            class="col-span-full rounded-2xl border border-dashed border-[#DFD7C1] bg-[#FAF7EE] py-12 text-center"
          >
            <p class="text-sm font-bold text-[#1D4D3E]">No matching order tickets</p>
            <p class="mt-1 text-xs text-[#5A6B62]">Try clearing your station or status filter above.</p>
          </div>
        </div>
      </section>
    </div>
  </AdminLayout>
</template>
