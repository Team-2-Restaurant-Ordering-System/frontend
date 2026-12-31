<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Check, CircleAlert, Plus, Printer, RefreshCw, Search, X } from '@lucide/vue'
import WaiterLayout from './WaiterLayout.vue'
import WaiterOrderDetailsDrawer from './WaiterOrderDetailsDrawer.vue'
import { useMenuStore } from '../../composables/useMenuStore'
import { createOrder } from '../../services/order'
import {
  SERVERS,
  ZONES,
  useTablesAndSessions,
} from '../../composables/useTablesAndSessions'

const props = defineProps({
  allowedMenuItemIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['add-menu-item', 'view-order', 'split-bill'])

const { tables, activeSessions, tableStats, sessionStats, getSessionForTable, startSession, settleSession, updateSessionStatus, refresh } = useTablesAndSessions()
const menuStore = useMenuStore()
const activeZone = ref('All Tables')
const searchQuery = ref('')
const selectedTableId = ref(null)
const viewingOrderId = ref(null)
const sessionDialogOpen = ref(false)
const menuDialogOpen = ref(false)
const sessionTableId = ref('')
const guestName = ref('')
const guestCount = ref(2)
const sessionError = ref('')

watch(
  tables,
  (list) => {
    if (!list.length) {
      selectedTableId.value = null
      return
    }
    if (!list.some((t) => t.id === selectedTableId.value)) {
      selectedTableId.value = (list.find((t) => t.status === 'Occupied') || list[0]).id
    }
  },
  { immediate: true },
)

onMounted(() => {
  refresh()
  menuStore.refresh()
})

const zoneTabs = [
  { label: 'All Tables', zone: '' },
  { label: 'Main Dining', zone: ZONES[0] },
  { label: 'Garden Patio', zone: ZONES[1] },
  { label: 'Bar', zone: ZONES[2] },
]

const selectedTable = computed(() => tables.value.find((table) => table.id === selectedTableId.value) || null)
const firstAvailableTable = computed(() => tables.value.find((table) => table.status === 'Available') || null)
const selectedSession = computed(() => selectedTable.value ? getSessionForTable(selectedTable.value.id) : null)
const billRequestedCount = computed(() => activeSessions.value.filter((session) => session.status === 'Bill Requested').length)
const attentionCount = computed(() => tables.value.filter((table) => ['Cleaning', 'Out of Service'].includes(table.status)).length)
const averageTurnTime = computed(() => `${sessionStats.value.avgDuration}m`)

const filteredTables = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return tables.value.filter((table) => {
    const matchesZone = activeZone.value === 'All Tables' || table.zone === zoneTabs.find((tab) => tab.label === activeZone.value)?.zone
    const session = getSessionForTable(table.id)
    const matchesQuery = !query || [table.code, table.name, table.zone, session?.guestName, session?.server]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query))
    return matchesZone && matchesQuery
  })
})

const authorizedMenuItems = computed(() => menuStore.state.items.filter((item) =>
  item.available && (props.allowedMenuItemIds.length === 0 || props.allowedMenuItemIds.includes(item.id)),
))

const orderItems = computed(() => {
  if (!selectedSession.value) return []
  return selectedSession.value.orders.flatMap((order) => order.items)
})

const orderTotal = computed(() => orderItems.value.reduce((sum, item) => sum + item.qty * item.price, 0))

function openSessionDialog(tableId) {
  sessionTableId.value = tableId
  guestName.value = ''
  guestCount.value = 2
  sessionError.value = ''
  sessionDialogOpen.value = true
}

async function createSession() {
  const session = await startSession({
    tableId: sessionTableId.value,
    guestName: guestName.value,
    guests: guestCount.value,
    server: SERVERS[0] || '',
  })
  if (!session) {
    sessionError.value = 'Unable to start a dining session for this table.'
    return
  }
  selectedTableId.value = session.tableId
  sessionDialogOpen.value = false
}

async function settleSelectedSession() {
  if (!selectedSession.value) return
  await settleSession(selectedSession.value.id)
}

function acknowledgePickup() {
  if (selectedSession.value) updateSessionStatus(selectedSession.value.id, 'Served')
}

function openSessionOrder(session) {
  const targetOrder = session?.orders?.[0]?.rawId
  if (targetOrder) {
    viewingOrderId.value = targetOrder
  }
  emit('view-order', session)
}

async function sendMenuItem(item) {
  if (!selectedSession.value) return
  try {
    await createOrder({
      session_id: selectedSession.value.rawId,
      order_type: 'dine_in',
      items: [{ menu_item_id: item.id, quantity: 1 }],
    })
    await refresh()
  } catch (err) {
    sessionError.value = err.message || 'Unable to add menu item to session.'
  }
  emit('add-menu-item', {
    sessionId: selectedSession.value.id,
    table: selectedTable.value,
    item,
  })
  menuDialogOpen.value = false
}

function statusClass(status) {
  return {
    Available: 'bg-slate-100 text-slate-600',
    Occupied: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    Reserved: 'bg-sky-50 text-sky-700 border border-sky-200',
    Cleaning: 'bg-amber-50 text-amber-800 border border-amber-200',
    'Out of Service': 'bg-rose-50 text-rose-700 border border-rose-200',
  }[status] || 'bg-slate-100 text-slate-600'
}

function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

function formatElapsed(minutes) {
  if (!minutes) return ''
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`
}
</script>

<template>
  <WaiterLayout section="Operations" title="Floor & Tables">
    <div class="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-wrap gap-2" role="tablist" aria-label="Filter tables by floor">
        <button
          v-for="tab in zoneTabs"
          :key="tab.label"
          type="button"
          role="tab"
          :aria-selected="activeZone === tab.label"
          class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
          :class="activeZone === tab.label ? 'bg-emerald-800 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          @click="activeZone = tab.label"
        >
          {{ tab.label }}
        </button>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label class="relative">
          <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search tables or guests..."
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-700 focus:bg-white sm:w-52"
          />
        </label>
        <button
          type="button"
          :disabled="!firstAvailableTable"
          class="btn-3d-primary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          @click="firstAvailableTable && openSessionDialog(firstAvailableTable.id)"
        >
          <Plus :size="14" /> New Session
        </button>
      </div>
    </div>

    <section class="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6" aria-label="Floor summary">
      <article class="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Available</p>
        <p class="mt-1 text-lg font-bold text-slate-900">{{ tableStats.available }} <span class="text-xs font-normal text-slate-500">Tables</span></p>
      </article>
      <article class="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Occupied</p>
        <p class="mt-1 text-lg font-bold text-emerald-800">{{ tableStats.occupied }} <span class="text-xs font-normal text-slate-500">Tables</span></p>
      </article>
      <article class="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Bill Requested</p>
        <p class="mt-1 text-lg font-bold text-amber-600">{{ billRequestedCount }} <span class="text-xs font-normal text-slate-500">Tables</span></p>
      </article>
      <article class="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-rose-700">Pass Attention</p>
        <p class="mt-1 text-lg font-bold text-rose-700">{{ attentionCount }} <span class="text-xs font-normal text-slate-500">Alert</span></p>
      </article>
      <article class="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Reserved</p>
        <p class="mt-1 text-lg font-bold text-slate-900">{{ tableStats.reserved }} <span class="text-xs font-normal text-slate-500">Tables</span></p>
      </article>
      <article class="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Avg Turn Time</p>
        <p class="mt-1 text-lg font-bold text-slate-900">{{ averageTurnTime }}</p>
      </article>
    </section>

    <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.9fr)]">
      <section aria-label="Tables" class="grid auto-rows-min gap-4 sm:grid-cols-2">
        <article
          v-for="table in filteredTables"
          :key="table.id"
          class="min-w-0 cursor-pointer rounded-2xl border bg-white p-4 shadow-sm transition"
          :class="selectedTableId === table.id ? 'border-2 border-emerald-800 ring-2 ring-emerald-800/10' : 'border-slate-200/80 hover:border-slate-300'"
          @click="selectedTableId = table.id"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex min-w-0 items-center gap-2">
              <h2 class="truncate text-base font-bold tracking-tight text-slate-900">{{ table.code }}</h2>
              <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="statusClass(table.status)">{{ table.status }}</span>
            </div>
            <span v-if="getSessionForTable(table.id)" class="shrink-0 text-xs font-medium text-slate-500">{{ formatElapsed(getSessionForTable(table.id).elapsedMinutes) }}</span>
            <span v-else-if="table.status === 'Available'" class="shrink-0 text-xs font-semibold text-emerald-700">Ready</span>
            <span v-else class="shrink-0 text-xs text-slate-500">{{ table.capacity }} seats</span>
          </div>

          <p v-if="getSessionForTable(table.id)" class="mt-2.5 truncate text-xs font-medium text-slate-700">
            {{ getSessionForTable(table.id).guests }} Guests • {{ getSessionForTable(table.id).guestName }}
          </p>
          <p v-else class="mt-2.5 truncate text-xs text-slate-600">{{ table.name }} • {{ table.capacity }} seats</p>

          <div class="mt-2 flex min-h-5 items-center justify-between gap-2 text-xs">
            <span class="truncate text-slate-500">{{ table.zone }}</span>
            <span v-if="getSessionForTable(table.id)" class="shrink-0 font-bold text-slate-900">
              {{ formatCurrency(getSessionForTable(table.id).orders.flatMap((order) => order.items).reduce((sum, item) => sum + item.qty * item.price, 0)) }}
            </span>
          </div>

          <p v-if="table.status === 'Cleaning' || table.status === 'Out of Service'" class="mt-2 truncate text-xs font-medium text-amber-700">{{ table.notes }}</p>

          <div class="mt-3.5 flex gap-2">
            <template v-if="getSessionForTable(table.id)">
              <button
                type="button"
                class="btn-3d-secondary min-w-0 flex-1 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700"
                @click.stop="selectedTableId = table.id; openSessionOrder(getSessionForTable(table.id))"
              >
                View Order
              </button>
              <button
                type="button"
                class="btn-3d-secondary rounded-xl px-3 py-2 text-xs font-semibold text-slate-700"
                @click.stop="selectedTableId = table.id; menuDialogOpen = true"
              >
                Add Item
              </button>
            </template>
            <button
              v-else-if="table.status === 'Available' || table.status === 'Reserved'"
              type="button"
              class="btn-3d-primary flex-1 rounded-xl px-3 py-2 text-xs font-semibold text-white"
              @click.stop="openSessionDialog(table.id)"
            >
              <Plus :size="13" class="mr-1 inline" /> {{ table.status === 'Reserved' ? 'Seat Early' : 'Seat Table' }}
            </button>
            <span v-else class="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-center text-xs font-medium text-slate-500">{{ table.status }}</span>
            <button
              v-if="table.status === 'Reserved'"
              type="button"
              class="btn-3d-secondary rounded-xl px-3 py-2 text-xs font-semibold text-slate-700"
              @click.stop="selectedTableId = table.id"
            >
              Details
            </button>
          </div>
        </article>

        <div v-if="filteredTables.length === 0" class="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500 sm:col-span-2">
          No tables match this floor or search.
        </div>
      </section>

      <aside class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm" aria-label="Selected table details">
        <template v-if="selectedTable">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-base font-bold text-slate-900">Table {{ selectedTable.code }}</h2>
                <span v-if="selectedSession" class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">{{ selectedSession.status }}</span>
              </div>
              <p class="mt-1 text-xs text-slate-500">{{ selectedTable.zone }} • {{ selectedTable.capacity }} seats</p>
            </div>
            <button type="button" class="grid size-7 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Clear selected table" @click="selectedTableId = ''">
              <X :size="15" />
            </button>
          </div>

          <template v-if="selectedSession">
            <div class="mt-4 rounded-xl bg-slate-100/80 p-3">
              <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Guest Note</p>
              <p class="mt-1 text-xs leading-relaxed text-slate-700">{{ selectedSession.notes || 'No guest notes for this table.' }}</p>
            </div>
            <div class="mt-4 flex items-center justify-between border-b border-slate-100 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <span>Active Items</span><span>Qty • Total</span>
            </div>
            <div v-if="orderItems.length" class="divide-y divide-slate-100">
              <div v-for="(item, index) in orderItems" :key="`${item.name}-${index}`" class="flex items-center justify-between gap-2 py-2.5 text-xs">
                <span class="min-w-0 truncate font-medium text-slate-800">{{ item.name }}</span>
                <span class="shrink-0 text-slate-600">{{ item.qty }}× {{ formatCurrency(item.qty * item.price) }}</span>
              </div>
              <div class="flex justify-between pt-3 text-sm font-bold text-slate-900">
                <span>Order Total</span>
                <span>{{ formatCurrency(orderTotal) }}</span>
              </div>
            </div>
            <p v-else class="py-5 text-center text-xs text-slate-500">No items have been ordered yet.</p>

            <div class="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                :disabled="!selectedSession.orders?.length"
                class="btn-3d-secondary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
                @click="openSessionOrder(selectedSession)"
              >
                <Printer :size="13" /> View Order
              </button>
              <button type="button" class="btn-3d-secondary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700" @click="menuDialogOpen = true">
                <Plus :size="13" /> Add Item
              </button>
            </div>
            <div v-if="selectedSession.status === 'Bill Requested'" class="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
              <button type="button" class="btn-3d-primary rounded-xl px-3 py-2 text-xs font-semibold text-white" @click="settleSelectedSession">Settle Bill</button>
              <button type="button" class="btn-3d-secondary rounded-xl px-3 py-2 text-xs font-semibold text-slate-700" @click="emit('split-bill', selectedSession)">Split</button>
            </div>
            <button v-else-if="selectedSession.status === 'In Kitchen'" type="button" class="btn-3d-danger mt-2.5 w-full rounded-xl px-3 py-2 text-xs font-semibold text-white" @click="acknowledgePickup">
              <Check :size="13" class="mr-1 inline" /> Acknowledge Pickup
            </button>
          </template>

          <template v-else>
            <div class="mt-4 rounded-xl bg-slate-100/80 p-3">
              <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Table Details</p>
              <p class="mt-1 text-xs text-slate-700">{{ selectedTable.notes || 'No notes for this table.' }}</p>
            </div>
            <button
              v-if="selectedTable.status === 'Available' || selectedTable.status === 'Reserved'"
              type="button"
              class="btn-3d-primary mt-4 w-full rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
              @click="openSessionDialog(selectedTable.id)"
            >
              <Plus :size="14" class="mr-1 inline" /> {{ selectedTable.status === 'Reserved' ? 'Seat Early' : 'Seat Table' }}
            </button>
            <p v-else class="mt-4 flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <CircleAlert :size="14" /> Table is {{ selectedTable.status.toLowerCase() }}.
            </p>
          </template>
        </template>
        <p v-else class="py-12 text-center text-sm text-slate-500">Select a table to see its details.</p>
      </aside>
    </div>

    <!-- Start Session Modal -->
    <div v-if="sessionDialogOpen" class="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" @click.self="sessionDialogOpen = false">
      <section class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="new-session-title">
        <div class="flex items-center justify-between">
          <div>
            <h2 id="new-session-title" class="text-base font-bold text-slate-900">Start a table session</h2>
            <p class="mt-0.5 text-xs text-slate-500">{{ tables.find((table) => table.id === sessionTableId)?.code }}</p>
          </div>
          <button type="button" aria-label="Close dialog" class="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" @click="sessionDialogOpen = false">
            <X :size="16" />
          </button>
        </div>
        <form class="mt-5 space-y-4" @submit.prevent="createSession">
          <label class="block text-xs font-semibold text-slate-700">Guest or party name
            <input v-model="guestName" type="text" placeholder="Walk-in Party" class="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="block text-xs font-semibold text-slate-700">Number of guests
            <input v-model.number="guestCount" type="number" min="1" :max="tables.find((table) => table.id === sessionTableId)?.capacity || 20" class="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <p v-if="sessionError" role="alert" class="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ sessionError }}</p>
          <div class="flex justify-end gap-2 pt-1">
            <button type="button" class="btn-3d-secondary rounded-xl px-4 py-2 text-xs font-semibold text-slate-700" @click="sessionDialogOpen = false">Cancel</button>
            <button type="submit" class="btn-3d-primary rounded-xl px-4 py-2 text-xs font-semibold text-white">Start session</button>
          </div>
        </form>
      </section>
    </div>

    <!-- Add Item Modal -->
    <div v-if="menuDialogOpen" class="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" @click.self="menuDialogOpen = false">
      <section class="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="menu-items-title">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 id="menu-items-title" class="text-base font-bold text-slate-900">Add an item</h2>
            <p class="mt-1 text-xs text-slate-500">Select an available dish to add to this table.</p>
          </div>
          <button type="button" aria-label="Close menu items" class="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" @click="menuDialogOpen = false">
            <X :size="16" />
          </button>
        </div>
        <div v-if="authorizedMenuItems.length" class="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto">
          <button v-for="item in authorizedMenuItems" :key="item.id" type="button" class="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-slate-50" @click="sendMenuItem(item)">
            <span class="min-w-0">
              <span class="block truncate text-sm font-semibold text-slate-800">{{ item.name }}</span>
              <span class="mt-0.5 block truncate text-xs text-slate-500">{{ item.description || 'Available to order' }}</span>
            </span>
            <span class="shrink-0 text-sm font-bold text-emerald-800">{{ formatCurrency(item.price) }}</span>
          </button>
        </div>
        <div v-else class="mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center">
          <p class="text-sm font-semibold text-slate-700">No permitted menu items</p>
          <p class="mt-1 text-xs text-slate-500">Ask a manager to assign menu items to your account.</p>
        </div>
      </section>
    </div>

    <WaiterOrderDetailsDrawer
      :order-id="viewingOrderId"
      @close="viewingOrderId = null"
      @updated="refresh()"
    />
  </WaiterLayout>
</template>
