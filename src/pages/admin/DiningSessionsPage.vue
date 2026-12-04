<script setup>
import { computed, ref } from 'vue'
import AdminLayout from '../../layouts/AdminLayout.vue'
import SessionDetailsDrawer from '../../components/ui/SessionDetailsDrawer.vue'
import {
  Armchair,
  BadgeDollarSign,
  CheckCircle2,
  Clock3,
  CookingPot,
  History,
  MapPin,
  Plus,
  ReceiptText,
  Search,
  UserCheck,
  Users,
  X
} from '@lucide/vue'
import {
  SERVERS,
  ZONES,
  calculateSessionSubtotal,
  useTablesAndSessions
} from '../../composables/useTablesAndSessions'

const {
  tables,
  activeSessions,
  sessionHistory,
  sessionStats,
  startSession
} = useTablesAndSessions()

const activeTab = ref('active') // 'active' | 'history'
const search = ref('')
const zoneFilter = ref('All Zones')
const stageFilter = ref('All')
const historyStatusFilter = ref('All')
const historyDateFilter = ref('All Dates')
const toastMessage = ref('')

// Drawer state
const selectedSessionId = ref(null)
const selectedIsHistory = ref(false)

const selectedSession = computed(() => {
  if (!selectedSessionId.value) return null
  const list = selectedIsHistory.value ? sessionHistory.value : activeSessions.value
  return list.find((s) => s.id === selectedSessionId.value) || null
})

// New Session Modal state
const newSessionModalOpen = ref(false)
const newSessionError = ref('')
const newSessionForm = ref({
  tableId: '',
  guestName: '',
  guests: 2,
  server: SERVERS[0],
  notes: ''
})

const seatableTables = computed(() =>
  tables.value.filter((t) => t.status === 'Available' || t.status === 'Reserved')
)

const filteredActiveSessions = computed(() => {
  const q = search.value.trim().toLowerCase()
  return activeSessions.value.filter((s) => {
    const matchesZone = zoneFilter.value === 'All Zones' || s.zone === zoneFilter.value
    const matchesStage = stageFilter.value === 'All' || s.status === stageFilter.value
    const matchesQuery =
      !q ||
      [s.id, s.tableCode, s.guestName, s.server, s.zone, s.notes].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    return matchesZone && matchesStage && matchesQuery
  })
})

const filteredHistory = computed(() => {
  const q = search.value.trim().toLowerCase()
  return sessionHistory.value.filter((s) => {
    const matchesZone = zoneFilter.value === 'All Zones' || s.zone === zoneFilter.value
    const matchesStatus =
      historyStatusFilter.value === 'All' || s.status === historyStatusFilter.value
    const matchesDate =
      historyDateFilter.value === 'All Dates' || s.date === historyDateFilter.value
    const matchesQuery =
      !q ||
      [s.id, s.tableCode, s.guestName, s.server, s.zone, s.paymentMethod].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    return matchesZone && matchesStatus && matchesDate && matchesQuery
  })
})

function showToast(msg) {
  toastMessage.value = msg
  setTimeout(() => {
    if (toastMessage.value === msg) {
      toastMessage.value = ''
    }
  }, 2600)
}

function sessionBadgeClass(status) {
  return {
    Ordering: 'bg-amber-50 text-amber-700 border-amber-200',
    Dining: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Bill Requested': 'bg-rose-50 text-rose-700 border-rose-200',
    Settled: 'bg-slate-100 text-slate-700 border-slate-200',
    Cancelled: 'bg-rose-50 text-rose-600 border-rose-200'
  }[status] || 'bg-slate-100 text-slate-700 border-slate-200'
}

function openSessionDrawer(session, isHistory) {
  selectedIsHistory.value = isHistory
  selectedSessionId.value = session.id
}

function openNewSessionModal() {
  newSessionError.value = ''
  newSessionForm.value = {
    tableId: seatableTables.value[0]?.id || '',
    guestName: '',
    guests: 2,
    server: SERVERS[0],
    notes: ''
  }
  newSessionModalOpen.value = true
}

function submitNewSession() {
  if (!newSessionForm.value.tableId) {
    newSessionError.value = 'Please select an available or reserved table.'
    return
  }
  const created = startSession(newSessionForm.value)
  newSessionModalOpen.value = false
  if (created) {
    activeTab.value = 'active'
    showToast(`Started session ${created.id} at ${created.tableCode}`)
  }
}

function activeSessionTotal(session) {
  return (calculateSessionSubtotal(session) * 1.08).toFixed(2)
}
</script>

<template>
  <AdminLayout>
    <!-- Toast Notification -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="toastMessage"
        class="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
      >
        <CheckCircle2 :size="15" class="text-emerald-400" />
        {{ toastMessage }}
      </div>
    </Transition>

    <!-- Page Header -->
    <section class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <span>Floor Operations</span>
          <span>·</span>
          <span class="font-semibold text-emerald-700">{{ sessionStats.seatedGuests }} Guests Seated</span>
        </div>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Dining Sessions
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <router-link
          to="/admin/tables"
          class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <CookingPot :size="14" class="text-emerald-700" />
          Manage Tables
        </router-link>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-900"
          @click="openNewSessionModal"
        >
          <Plus :size="15" />
          Start Session
        </button>
      </div>
    </section>

    <!-- KPI Summary Cards -->
    <section class="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div class="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Active Sessions</span>
          <Armchair :size="15" class="text-emerald-700" />
        </div>
        <p class="mt-1.5 text-2xl font-bold text-slate-900">{{ sessionStats.activeCount }}</p>
        <p class="mt-0.5 text-[11px] text-slate-400">{{ sessionStats.seatedGuests }} guests currently dining</p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div class="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Avg. Session Time</span>
          <Clock3 :size="15" class="text-amber-600" />
        </div>
        <p class="mt-1.5 text-2xl font-bold text-slate-900">{{ sessionStats.avgDuration }}m</p>
        <p class="mt-0.5 text-[11px] text-slate-400">Across active tables</p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div class="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Open Tab Total</span>
          <ReceiptText :size="15" class="text-rose-600" />
        </div>
        <p class="mt-1.5 text-2xl font-bold text-slate-900">${{ sessionStats.activeRevenue.toFixed(2) }}</p>
        <p class="mt-0.5 text-[11px] text-slate-400">Includes 8% estimated tax</p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div class="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Settled Today</span>
          <BadgeDollarSign :size="15" class="text-emerald-700" />
        </div>
        <p class="mt-1.5 text-2xl font-bold text-emerald-800">${{ sessionStats.todaySettledRevenue.toFixed(2) }}</p>
        <p class="mt-0.5 text-[11px] text-slate-400">Closed & archived checks</p>
      </div>
    </section>

    <!-- Tabs & Filters -->
    <section class="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <!-- Tabs -->
        <div class="flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition"
            :class="
              activeTab === 'active'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            "
            @click="activeTab = 'active'"
          >
            <Armchair :size="14" />
            Active Sessions
            <span class="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
              {{ activeSessions.length }}
            </span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition"
            :class="
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            "
            @click="activeTab = 'history'"
          >
            <History :size="14" />
            Session History
            <span class="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
              {{ sessionHistory.length }}
            </span>
          </button>
        </div>

        <!-- Search & Filters -->
        <div class="flex flex-1 flex-wrap items-center justify-end gap-2.5">
          <div class="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              v-model="search"
              type="text"
              placeholder="Search session, table, guest, server..."
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            v-model="zoneFilter"
            class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option>All Zones</option>
            <option v-for="z in ZONES" :key="z" :value="z">{{ z }}</option>
          </select>

          <select
            v-if="activeTab === 'active'"
            v-model="stageFilter"
            class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="All">All Stages</option>
            <option value="Ordering">Ordering</option>
            <option value="Dining">Dining</option>
            <option value="Bill Requested">Bill Requested</option>
          </select>

          <template v-else>
            <select
              v-model="historyDateFilter"
              class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option>All Dates</option>
              <option>Today</option>
              <option>Yesterday</option>
            </select>
            <select
              v-model="historyStatusFilter"
              class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="All">All Outcomes</option>
              <option value="Settled">Settled</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </template>
        </div>
      </div>
    </section>

    <!-- Active Sessions Tab Content -->
    <template v-if="activeTab === 'active'">
      <div
        v-if="filteredActiveSessions.length === 0"
        class="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center"
      >
        <Armchair :size="28" class="mx-auto mb-2 text-slate-300" />
        <p class="text-sm font-semibold text-slate-700">No active dining sessions</p>
        <p class="mt-1 text-xs text-slate-400">Seat guests at an available table to start a session.</p>
      </div>

      <section v-else class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article
          v-for="session in filteredActiveSessions"
          :key="session.id"
          class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300 hover:shadow-sm"
        >
          <div>
            <!-- Top Row -->
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-base font-bold text-slate-900">{{ session.id }}</span>
                  <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                    {{ session.tableCode }}
                  </span>
                </div>
                <p class="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin :size="12" class="text-slate-400" />
                  {{ session.zone }}
                </p>
              </div>

              <span
                class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                :class="sessionBadgeClass(session.status)"
              >
                {{ session.status }}
              </span>
            </div>

            <!-- Metadata Grid -->
            <div class="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
              <div>
                <p class="text-[11px] text-slate-400">Party</p>
                <p class="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                  <Users :size="12" class="text-slate-400" />
                  {{ session.guests }} guests
                </p>
                <p class="truncate text-[11px] text-slate-500">{{ session.guestName }}</p>
              </div>
              <div>
                <p class="text-[11px] text-slate-400">Server</p>
                <p class="mt-0.5 flex items-center gap-1 truncate font-semibold text-slate-800">
                  <UserCheck :size="12" class="text-slate-400" />
                  {{ session.server.split(' ')[0] }}
                </p>
                <p class="text-[11px] text-slate-500">{{ session.orders.length }} order(s)</p>
              </div>
              <div class="text-right">
                <p class="text-[11px] text-slate-400">Elapsed</p>
                <p class="mt-0.5 font-semibold text-slate-800">{{ session.elapsedMinutes }}m</p>
                <p class="text-[11px] text-slate-500">Since {{ session.startedAt }}</p>
              </div>
            </div>

            <p
              v-if="session.notes"
              class="mt-3 truncate rounded-md border border-amber-200/60 bg-amber-50/60 px-2.5 py-1.5 text-[11px] text-amber-900"
            >
              Note: {{ session.notes }}
            </p>
          </div>

          <!-- Footer -->
          <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
            <div>
              <span class="text-[11px] text-slate-400">Current Tab</span>
              <p class="text-base font-bold text-slate-900">${{ activeSessionTotal(session) }}</p>
            </div>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-900"
              @click="openSessionDrawer(session, false)"
            >
              <ReceiptText :size="14" />
              Session Details
            </button>
          </div>
        </article>
      </section>
    </template>

    <!-- Session History Tab Content -->
    <section
      v-else
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-5 py-3.5">Session</th>
              <th class="px-4 py-3.5">Table & Zone</th>
              <th class="px-4 py-3.5">Party & Server</th>
              <th class="px-4 py-3.5">Time & Duration</th>
              <th class="px-4 py-3.5">Payment</th>
              <th class="px-4 py-3.5">Status</th>
              <th class="px-4 py-3.5 text-right">Total</th>
              <th class="px-5 py-3.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            <tr
              v-for="item in filteredHistory"
              :key="item.id"
              class="transition hover:bg-slate-50/70"
            >
              <td class="px-5 py-3.5 font-bold text-slate-900">{{ item.id }}</td>
              <td class="px-4 py-3.5">
                <div class="font-semibold text-slate-800">{{ item.tableCode }}</div>
                <div class="text-[11px] text-slate-500">{{ item.zone }}</div>
              </td>
              <td class="px-4 py-3.5">
                <div class="font-medium text-slate-800">{{ item.guestName }} ({{ item.guests }})</div>
                <div class="text-[11px] text-slate-500">{{ item.server }}</div>
              </td>
              <td class="px-4 py-3.5">
                <div class="text-slate-700">{{ item.date }} · {{ item.startedAt }} – {{ item.endedAt }}</div>
                <div class="text-[11px] text-slate-400">{{ item.durationMinutes }} min</div>
              </td>
              <td class="px-4 py-3.5 text-slate-600">{{ item.paymentMethod }}</td>
              <td class="px-4 py-3.5">
                <span
                  class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="sessionBadgeClass(item.status)"
                >
                  {{ item.status }}
                </span>
              </td>
              <td class="px-4 py-3.5 text-right font-bold text-slate-900">
                ${{ item.total.toFixed(2) }}
              </td>
              <td class="px-5 py-3.5 text-right">
                <button
                  type="button"
                  class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                  @click="openSessionDrawer(item, true)"
                >
                  View Receipt
                </button>
              </td>
            </tr>

            <tr v-if="filteredHistory.length === 0">
              <td colspan="8" class="py-12 text-center text-slate-400">
                No historical sessions match your filters.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Start New Session Modal -->
    <div
      v-if="newSessionModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      @click.self="newSessionModalOpen = false"
    >
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 class="text-base font-bold text-slate-900">Start New Dining Session</h2>
          <button
            type="button"
            class="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
            @click="newSessionModalOpen = false"
          >
            <X :size="18" />
          </button>
        </div>

        <form class="space-y-4 p-6" @submit.prevent="submitNewSession">
          <div
            v-if="newSessionError"
            class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {{ newSessionError }}
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Select Table *</label>
            <select
              v-model="newSessionForm.tableId"
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option value="" disabled>Choose a table...</option>
              <option v-for="t in seatableTables" :key="t.id" :value="t.id">
                {{ t.code }} — {{ t.name }} ({{ t.zone }}, {{ t.capacity }} seats · {{ t.status }})
              </option>
            </select>
            <p v-if="seatableTables.length === 0" class="mt-1 text-xs text-amber-600">
              No available or reserved tables right now.
            </p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Guest / Party Name</label>
              <input
                v-model="newSessionForm.guestName"
                type="text"
                placeholder="Walk-in Party"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Party Size</label>
              <input
                v-model.number="newSessionForm.guests"
                type="number"
                min="1"
                max="20"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Assigned Server</label>
            <select
              v-model="newSessionForm.server"
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option v-for="srv in SERVERS" :key="srv" :value="srv">{{ srv }}</option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Session Notes</label>
            <textarea
              v-model="newSessionForm.notes"
              rows="2"
              placeholder="Allergies, celebration, high chair..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            ></textarea>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              @click="newSessionModalOpen = false"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="seatableTables.length === 0"
              class="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 hover:bg-emerald-900"
            >
              Start Session
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Dining Session Details Drawer -->
    <SessionDetailsDrawer
      :session="selectedSession"
      :is-history="selectedIsHistory"
      @close="selectedSessionId = null"
      @updated="showToast($event)"
      @settled="(s) => { selectedSessionId = null; showToast(`Settled ${s.id} ($${s.total.toFixed(2)})`) }"
      @cancelled="(s) => { selectedSessionId = null; showToast(`Cancelled ${s.id}`) }"
    />
  </AdminLayout>
</template>
