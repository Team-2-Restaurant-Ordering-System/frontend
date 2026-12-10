<script setup>
import { computed, ref } from 'vue'
import {
  Armchair,
  Bell,
  Check,
  ChefHat,
  ChevronRight,
  CircleAlert,
  CircleUserRound,
  Clock3,
  CookingPot,
  LayoutDashboard,
  LogOut,
  Plus,
  Printer,
  Search,
  Settings,
  UtensilsCrossed,
  X,
} from '@lucide/vue'
import { useMenuStore } from '../../composables/useMenuStore'
import {
  SERVERS,
  ZONES,
  useTablesAndSessions,
} from '../../composables/useTablesAndSessions'

const props = defineProps({
  allowedMenuItemIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['add-menu-item', 'view-order', 'split-bill'])

const { tables, activeSessions, tableStats, sessionStats, getSessionForTable, startSession, settleSession, updateSessionStatus } = useTablesAndSessions()
const menuStore = useMenuStore()
const activeZone = ref('All Tables')
const searchQuery = ref('')
const selectedTableId = ref('tbl-2')
const sessionDialogOpen = ref(false)
const menuDialogOpen = ref(false)
const sessionTableId = ref('')
const guestName = ref('')
const guestCount = ref(2)
const sessionError = ref('')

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
  item.available && props.allowedMenuItemIds.includes(item.id)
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

function createSession() {
  const session = startSession({
    tableId: sessionTableId.value,
    guestName: guestName.value,
    guests: guestCount.value,
    server: SERVERS[0],
  })
  if (!session) {
    sessionError.value = 'This table is no longer available.'
    return
  }
  selectedTableId.value = session.tableId
  sessionDialogOpen.value = false
}

function settleSelectedSession() {
  if (!selectedSession.value) return
  settleSession(selectedSession.value.id)
}

function acknowledgePickup() {
  if (selectedSession.value) updateSessionStatus(selectedSession.value.id, 'Served')
}

function sendMenuItem(item) {
  if (!selectedSession.value || !props.allowedMenuItemIds.includes(item.id)) return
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
    Occupied: 'bg-emerald-100 text-emerald-800',
    Reserved: 'bg-slate-100 text-slate-600',
    Cleaning: 'bg-amber-100 text-amber-800',
    'Out of Service': 'bg-rose-100 text-rose-700',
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
  <div class="waiter-shell min-h-screen bg-[#f5f7f8] text-slate-800">
    <aside class="waiter-sidebar fixed inset-y-0 left-0 z-30 hidden w-52 flex-col border-r border-slate-200 bg-white lg:flex">
      <div class="flex h-[60px] items-center gap-2 border-b border-slate-100 px-5">
        <div class="grid size-8 place-items-center rounded-lg bg-emerald-900 text-white">
          <UtensilsCrossed :size="16" />
        </div>
        <div>
          <p class="text-[13px] font-bold leading-tight text-slate-900">CulinaryOS</p>
          <p class="text-[10px] font-medium text-slate-400">WAITER PORTAL</p>
        </div>
        <span class="ml-auto rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">v2.4</span>
      </div>

      <nav class="flex-1 px-3 py-5" aria-label="Waiter navigation">
        <p class="px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Main</p>
        <div class="space-y-1">
          <router-link to="/waiter" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <LayoutDashboard :size="15" /> Dashboard
          </router-link>
          <router-link to="/waiter/floor" class="flex items-center gap-2.5 rounded-md bg-emerald-950 px-2.5 py-2 text-[12px] font-semibold text-white">
            <Armchair :size="15" /> Floor &amp; Tables
          </router-link>
          <router-link to="/admin/orders" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <CookingPot :size="15" /> Orders
          </router-link>
          <router-link to="/admin/kitchen-bar" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <ChefHat :size="15" /> Kitchen Status
          </router-link>
          <router-link to="/admin/menu-management/categories" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <UtensilsCrossed :size="15" /> Menu
          </router-link>
        </div>

        <div class="my-5 border-t border-slate-100"></div>
        <p class="px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Account</p>
        <a href="#" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
          <CircleUserRound :size="15" /> My Profile
        </a>
        <a href="#" class="mt-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
          <Settings :size="15" /> Settings
        </a>
        <a href="#" class="mt-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-rose-600 hover:bg-rose-50">
          <LogOut :size="15" /> Logout
        </a>
      </nav>
    </aside>

    <div class="lg:pl-52">
      <header class="waiter-topbar sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div class="flex min-w-0 items-center gap-2 text-[11px]">
          <span class="hidden text-slate-400 sm:inline">Operations</span>
          <ChevronRight :size="13" class="hidden text-slate-400 sm:block" />
          <span class="font-semibold text-slate-800">Overview</span>
          <span class="ml-3 hidden items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-900 md:inline-flex">
            <span class="size-1.5 rounded-full bg-emerald-700"></span> Lunch Service Active
          </span>
        </div>
        <div class="flex items-center gap-3 sm:gap-5">
          <span class="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:flex"><Clock3 :size="13" /> {{ new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</span>
          <button type="button" aria-label="Notifications" class="relative grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-50">
            <Bell :size="16" /><span class="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-amber-500"></span>
          </button>
          <div class="hidden h-6 w-px bg-slate-200 sm:block"></div>
          <div class="flex items-center gap-2">
            <div class="grid size-8 place-items-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700">AC</div>
            <div class="hidden sm:block">
              <p class="text-[11px] font-semibold leading-tight text-slate-800">Ava Chen</p>
              <p class="text-[9px] leading-tight text-slate-500">Waiter</p>
            </div>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-[1500px] p-4 sm:p-5 lg:p-6">
        <div class="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter tables by floor">
            <button
              v-for="tab in zoneTabs"
              :key="tab.label"
              type="button"
              role="tab"
              :aria-selected="activeZone === tab.label"
              class="rounded-md px-3 py-1.5 text-[10px] font-medium transition"
              :class="activeZone === tab.label ? 'bg-emerald-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              @click="activeZone = tab.label"
            >{{ tab.label }}</button>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label class="relative">
              <Search :size="14" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input v-model="searchQuery" type="search" placeholder="Search tables or guests..." class="h-8 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 text-[10px] outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100 sm:w-44" />
            </label>
            <button type="button" :disabled="!firstAvailableTable" class="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-emerald-950 px-3 text-[10px] font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50" @click="firstAvailableTable && openSessionDialog(firstAvailableTable.id)">
              <Plus :size="13" /> New Session
            </button>
          </div>
        </div>

        <section class="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" aria-label="Floor summary">
          <article class="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p class="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Available</p>
            <p class="mt-0.5 text-[15px] font-bold text-slate-900">{{ tableStats.available }} <span class="text-[10px] font-normal text-slate-500">Tables</span></p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p class="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Occupied</p>
            <p class="mt-0.5 text-[15px] font-bold text-emerald-800">{{ tableStats.occupied }} <span class="text-[10px] font-normal text-slate-500">Tables</span></p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p class="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Bill Requested</p>
            <p class="mt-0.5 text-[15px] font-bold text-amber-600">{{ billRequestedCount }} <span class="text-[10px] font-normal text-slate-500">Tables</span></p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p class="text-[9px] font-semibold uppercase tracking-wide text-rose-700">Pass Attention</p>
            <p class="mt-0.5 text-[15px] font-bold text-rose-700">{{ attentionCount }} <span class="text-[10px] font-normal text-slate-500">Alert</span></p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p class="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Reserved</p>
            <p class="mt-0.5 text-[15px] font-bold text-slate-900">{{ tableStats.reserved }} <span class="text-[10px] font-normal text-slate-500">Tables</span></p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <p class="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Avg Turn Time</p>
            <p class="mt-0.5 text-[15px] font-bold text-slate-900">{{ averageTurnTime }}</p>
          </article>
        </section>

        <div class="grid items-start gap-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(275px,0.9fr)]">
          <section aria-label="Tables" class="grid auto-rows-min gap-3 sm:grid-cols-2">
            <article
              v-for="table in filteredTables"
              :key="table.id"
              class="min-w-0 rounded-xl border bg-white p-3 transition"
              :class="selectedTableId === table.id ? 'border-emerald-800 ring-1 ring-emerald-800/10' : 'border-slate-200 hover:border-slate-300'"
              @click="selectedTableId = table.id"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="flex min-w-0 items-center gap-2">
                  <h2 class="truncate text-[15px] font-bold tracking-tight text-slate-800">{{ table.code }}</h2>
                  <span class="rounded px-1.5 py-0.5 text-[9px] font-semibold" :class="statusClass(table.status)">{{ table.status }}</span>
                </div>
                <span v-if="getSessionForTable(table.id)" class="shrink-0 text-[9px] text-slate-500">{{ formatElapsed(getSessionForTable(table.id).elapsedMinutes) }}</span>
                <span v-else-if="table.status === 'Available'" class="shrink-0 text-[9px] text-emerald-800">Ready</span>
                <span v-else class="shrink-0 text-[9px] text-slate-500">{{ table.capacity }} seats</span>
              </div>
              <p v-if="getSessionForTable(table.id)" class="mt-2 truncate text-[10px] text-slate-700">
                {{ getSessionForTable(table.id).guests }} Guests • {{ getSessionForTable(table.id).guestName }}
              </p>
              <p v-else class="mt-2 truncate text-[10px] text-slate-600">{{ table.name }} · {{ table.capacity }} seats</p>
              <div class="mt-1.5 flex min-h-4 items-center justify-between gap-2 text-[9px]">
                <span class="truncate text-slate-500">{{ table.zone }}</span>
                <span v-if="getSessionForTable(table.id)" class="shrink-0 font-semibold text-slate-800">{{ formatCurrency(getSessionForTable(table.id).orders.flatMap((order) => order.items).reduce((sum, item) => sum + item.qty * item.price, 0)) }}</span>
              </div>
              <p v-if="table.status === 'Cleaning' || table.status === 'Out of Service'" class="mt-2 truncate text-[9px] text-amber-700">{{ table.notes }}</p>
              <div class="mt-2.5 flex gap-1.5">
                <template v-if="getSessionForTable(table.id)">
                  <button type="button" class="min-w-0 flex-1 rounded bg-slate-100 px-2 py-1.5 text-[9px] font-semibold text-slate-700 hover:bg-slate-200" @click.stop="selectedTableId = table.id; emit('view-order', getSessionForTable(table.id))">View Order</button>
                  <button type="button" class="rounded bg-slate-100 px-2 py-1.5 text-[9px] font-semibold text-slate-700 hover:bg-slate-200" @click.stop="selectedTableId = table.id; menuDialogOpen = true">Add Item</button>
                </template>
                <button v-else-if="table.status === 'Available' || table.status === 'Reserved'" type="button" class="flex-1 rounded bg-emerald-950 px-2 py-1.5 text-[9px] font-semibold text-white hover:bg-emerald-900" @click.stop="openSessionDialog(table.id)">
                  <Plus :size="11" class="mr-1 inline" /> {{ table.status === 'Reserved' ? 'Seat Early' : 'Seat Table' }}
                </button>
                <span v-else class="flex-1 rounded bg-slate-100 px-2 py-1.5 text-center text-[9px] font-medium text-slate-500">{{ table.status }}</span>
                <button v-if="table.status === 'Reserved'" type="button" class="rounded bg-slate-100 px-2 py-1.5 text-[9px] font-semibold text-slate-700 hover:bg-slate-200" @click.stop="selectedTableId = table.id">Details</button>
              </div>
            </article>
            <div v-if="filteredTables.length === 0" class="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-xs text-slate-500 sm:col-span-2">
              No tables match this floor or search.
            </div>
          </section>

          <aside class="rounded-xl border border-slate-200 bg-white p-3.5" aria-label="Selected table details">
            <template v-if="selectedTable">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="text-[14px] font-bold text-slate-800">Table {{ selectedTable.code }}</h2>
                    <span v-if="selectedSession" class="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-800">{{ selectedSession.status }}</span>
                  </div>
                  <p class="mt-1 text-[9px] text-slate-500">{{ selectedTable.zone }} · {{ selectedTable.capacity }} seats</p>
                </div>
                <button type="button" class="grid size-6 shrink-0 place-items-center rounded text-slate-500 hover:bg-slate-100" aria-label="Clear selected table" @click="selectedTableId = ''"><X :size="14" /></button>
              </div>

              <template v-if="selectedSession">
                <div class="mt-3 rounded-md bg-slate-100 p-2.5">
                  <p class="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Guest note</p>
                  <p class="mt-1 text-[10px] leading-relaxed text-slate-700">{{ selectedSession.notes || 'No guest notes for this table.' }}</p>
                </div>
                <div class="mt-3 flex items-center justify-between border-b border-slate-100 pb-2 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                  <span>Active items</span><span>Qty · Total</span>
                </div>
                <div v-if="orderItems.length" class="divide-y divide-slate-100">
                  <div v-for="(item, index) in orderItems" :key="`${item.name}-${index}`" class="flex items-center justify-between gap-2 py-2 text-[10px]">
                    <span class="min-w-0 truncate text-slate-700">{{ item.name }}</span>
                    <span class="shrink-0 text-slate-500">{{ item.qty }}x&nbsp; {{ formatCurrency(item.qty * item.price) }}</span>
                  </div>
                  <div class="flex justify-between pt-2 text-[10px] font-bold text-slate-800"><span>Order total</span><span>{{ formatCurrency(orderTotal) }}</span></div>
                </div>
                <p v-else class="py-4 text-center text-[10px] text-slate-500">No items have been ordered yet.</p>

                <div class="mt-3 flex flex-wrap gap-1.5">
                  <button type="button" class="inline-flex flex-1 items-center justify-center gap-1 rounded bg-slate-100 px-2 py-1.5 text-[9px] font-semibold text-slate-700 hover:bg-slate-200" @click="emit('view-order', selectedSession)"><Printer :size="11" /> View Order</button>
                  <button type="button" class="inline-flex flex-1 items-center justify-center gap-1 rounded bg-slate-100 px-2 py-1.5 text-[9px] font-semibold text-slate-700 hover:bg-slate-200" @click="menuDialogOpen = true"><Plus :size="11" /> Add Item</button>
                </div>
                <div v-if="selectedSession.status === 'Bill Requested'" class="mt-2 grid grid-cols-[1fr_auto] gap-1.5">
                  <button type="button" class="rounded bg-amber-950 px-2 py-1.5 text-[9px] font-semibold text-white hover:bg-amber-900" @click="settleSelectedSession">Settle Bill</button>
                  <button type="button" class="rounded bg-slate-100 px-2 py-1.5 text-[9px] font-semibold text-slate-700 hover:bg-slate-200" @click="emit('split-bill', selectedSession)">Split</button>
                </div>
                <button v-else-if="selectedSession.status === 'In Kitchen'" type="button" class="mt-2 w-full rounded bg-rose-700 px-2 py-1.5 text-[9px] font-semibold text-white hover:bg-rose-800" @click="acknowledgePickup"><Check :size="11" class="mr-1 inline" /> Acknowledge Pickup</button>
              </template>
              <template v-else>
                <div class="mt-3 rounded-md bg-slate-100 p-2.5">
                  <p class="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Table details</p>
                  <p class="mt-1 text-[10px] text-slate-700">{{ selectedTable.notes || 'No notes for this table.' }}</p>
                </div>
                <button v-if="selectedTable.status === 'Available' || selectedTable.status === 'Reserved'" type="button" class="mt-3 w-full rounded bg-emerald-950 px-2 py-2 text-[10px] font-semibold text-white hover:bg-emerald-900" @click="openSessionDialog(selectedTable.id)">
                  <Plus :size="12" class="mr-1 inline" /> {{ selectedTable.status === 'Reserved' ? 'Seat Early' : 'Seat Table' }}
                </button>
                <p v-else class="mt-3 flex items-center gap-1.5 text-[10px] text-amber-700"><CircleAlert :size="13" /> Table is {{ selectedTable.status.toLowerCase() }}.</p>
              </template>
            </template>
            <p v-else class="py-12 text-center text-xs text-slate-500">Select a table to see its details.</p>
          </aside>
        </div>
      </main>
    </div>

    <div v-if="sessionDialogOpen" class="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" @click.self="sessionDialogOpen = false">
      <section class="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="new-session-title">
        <div class="flex items-center justify-between">
          <div>
            <h2 id="new-session-title" class="text-base font-bold text-slate-900">Start a table session</h2>
            <p class="mt-1 text-xs text-slate-500">{{ tables.find((table) => table.id === sessionTableId)?.code }}</p>
          </div>
          <button type="button" aria-label="Close dialog" class="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" @click="sessionDialogOpen = false"><X :size="16" /></button>
        </div>
        <form class="mt-5 space-y-4" @submit.prevent="createSession">
          <label class="block text-xs font-semibold text-slate-700">Guest or party name
            <input v-model="guestName" type="text" placeholder="Walk-in Party" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="block text-xs font-semibold text-slate-700">Number of guests
            <input v-model.number="guestCount" type="number" min="1" :max="tables.find((table) => table.id === sessionTableId)?.capacity || 20" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <p v-if="sessionError" role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ sessionError }}</p>
          <div class="flex justify-end gap-2 pt-1">
            <button type="button" class="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100" @click="sessionDialogOpen = false">Cancel</button>
            <button type="submit" class="rounded-lg bg-emerald-950 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900">Start session</button>
          </div>
        </form>
      </section>
    </div>

    <div v-if="menuDialogOpen" class="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" @click.self="menuDialogOpen = false">
      <section class="w-full max-w-md rounded-xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="menu-items-title">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 id="menu-items-title" class="text-base font-bold text-slate-900">Add an item</h2>
            <p class="mt-1 text-xs text-slate-500">Only items assigned to your waiter permissions are shown.</p>
          </div>
          <button type="button" aria-label="Close menu items" class="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" @click="menuDialogOpen = false"><X :size="16" /></button>
        </div>
        <div v-if="authorizedMenuItems.length" class="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto">
          <button v-for="item in authorizedMenuItems" :key="item.id" type="button" class="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-slate-50" @click="sendMenuItem(item)">
            <span class="min-w-0">
              <span class="block truncate text-sm font-semibold text-slate-800">{{ item.name }}</span>
              <span class="mt-0.5 block truncate text-xs text-slate-500">{{ item.description || 'Available to order' }}</span>
            </span>
            <span class="shrink-0 text-sm font-bold text-slate-800">{{ formatCurrency(item.price) }}</span>
          </button>
        </div>
        <div v-else class="mt-4 rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
          <p class="text-sm font-semibold text-slate-700">No permitted menu items</p>
          <p class="mt-1 text-xs text-slate-500">Ask a manager to assign menu items to your account.</p>
        </div>
      </section>
    </div>
  </div>
</template>