<script setup>
import { computed, ref } from 'vue'
import AdminLayout from '../../layouts/AdminLayout.vue'
import SessionDetailsDrawer from '../../components/ui/SessionDetailsDrawer.vue'
import QrCodeMatrix from '../../components/QrCodeMatrix.vue'
import {
  buildTableScanUrl,
  defaultBaseOrigin,
  downloadTableQrPng,
} from '../../utils/qrCode.js'
import {
  Armchair,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X
} from '@lucide/vue'
import {
  SERVERS,
  TABLE_SHAPES,
  TABLE_STATUSES,
  ZONES,
  calculateSessionSubtotal,
  useTablesAndSessions
} from '../../composables/useTablesAndSessions'

const {
  tables,
  tableStats,
  getSessionForTable,
  addTable,
  updateTable,
  deleteTable,
  updateTableStatus,
  startSession
} = useTablesAndSessions()

const search = ref('')
const zoneFilter = ref('All Zones')
const statusFilter = ref('All')
const viewMode = ref('grid')
const toastMessage = ref('')

// Add/Edit Table Modal state
const tableModalOpen = ref(false)
const editingTableId = ref(null)
const formError = ref('')
const tableForm = ref({
  code: '',
  name: '',
  zone: ZONES[0],
  capacity: 4,
  shape: TABLE_SHAPES[0],
  status: 'Available',
  notes: ''
})

// Delete Modal state
const deleteTarget = ref(null)

// Start Session Modal state
const seatTargetTable = ref(null)
const seatForm = ref({
  guestName: '',
  guests: 2,
  server: SERVERS[0],
  notes: ''
})

// Session Drawer state
const activeDrawerSessionId = ref(null)
const qrPreviewTable = ref(null)
const qrOrigin = ref(defaultBaseOrigin())
const qrModalScanUrl = computed(() =>
  qrPreviewTable.value ? buildTableScanUrl(qrPreviewTable.value.qrCode, qrOrigin.value) : ''
)

function openQrPreview(table) {
  qrPreviewTable.value = table
}

async function copyQrModalLink() {
  if (!qrModalScanUrl.value) return
  try {
    await navigator.clipboard.writeText(qrModalScanUrl.value)
    showToast(`Copied QR link for ${qrPreviewTable.value.code}`)
  } catch {
    showToast(qrModalScanUrl.value)
  }
}

async function downloadModalQr() {
  if (!qrPreviewTable.value) return
  await downloadTableQrPng(
    {
      table_number: qrPreviewTable.value.code,
      name: qrPreviewTable.value.name,
      zone: qrPreviewTable.value.zone,
      qr_token: qrPreviewTable.value.qrCode,
    },
    qrModalScanUrl.value
  )
  showToast(`Downloaded PNG QR for ${qrPreviewTable.value.code}`)
}
const activeDrawerSession = computed(() => {
  if (!activeDrawerSessionId.value) return null
  return (
    tables.value
      .map((t) => getSessionForTable(t.id))
      .find((s) => s && s.id === activeDrawerSessionId.value) || null
  )
})

const filteredTables = computed(() => {
  const q = search.value.trim().toLowerCase()
  return tables.value.filter((t) => {
    const matchesZone = zoneFilter.value === 'All Zones' || t.zone === zoneFilter.value
    const matchesStatus = statusFilter.value === 'All' || t.status === statusFilter.value
    const matchesQuery =
      !q ||
      [t.code, t.name, t.zone, t.shape, t.notes].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    return matchesZone && matchesStatus && matchesQuery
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

function statusBadgeClass(status) {
  return {
    Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Occupied: 'bg-rose-50 text-rose-700 border-rose-200',
    Reserved: 'bg-amber-50 text-amber-700 border-amber-200',
    Cleaning: 'bg-sky-50 text-sky-700 border-sky-200',
    'Out of Service': 'bg-slate-100 text-slate-600 border-slate-200'
  }[status] || 'bg-slate-100 text-slate-600 border-slate-200'
}

function statusAccentBar(status) {
  return {
    Available: 'bg-emerald-500',
    Occupied: 'bg-rose-500',
    Reserved: 'bg-amber-500',
    Cleaning: 'bg-sky-500',
    'Out of Service': 'bg-slate-400'
  }[status] || 'bg-slate-300'
}

function openAddModal() {
  editingTableId.value = null
  formError.value = ''
  tableForm.value = {
    code: '',
    name: '',
    zone: ZONES[0],
    capacity: 4,
    shape: TABLE_SHAPES[0],
    status: 'Available',
    notes: ''
  }
  tableModalOpen.value = true
}

function openEditModal(table) {
  editingTableId.value = table.id
  formError.value = ''
  tableForm.value = {
    code: table.code,
    name: table.name,
    zone: table.zone,
    capacity: table.capacity,
    shape: table.shape,
    status: table.status,
    notes: table.notes || ''
  }
  tableModalOpen.value = true
}

async function saveTable() {
  const code = tableForm.value.code.trim().toUpperCase()
  if (!code) {
    formError.value = 'Table code is required (e.g. T-09).'
    return
  }
  if (!tableForm.value.capacity || tableForm.value.capacity < 1) {
    formError.value = 'Capacity must be at least 1 seat.'
    return
  }
  const duplicate = tables.value.find(
    (t) => t.code.toUpperCase() === code && t.id !== editingTableId.value
  )
  if (duplicate) {
    formError.value = `Table code "${code}" already exists.`
    return
  }

  if (editingTableId.value) {
    const updated = await updateTable(editingTableId.value, tableForm.value)
    if (!updated) {
      formError.value = 'Unable to update table. Check constraints or active session.'
      return
    }
    showToast(`Updated table ${code}`)
  } else {
    const created = await addTable(tableForm.value)
    if (!created) {
      formError.value = 'Unable to create table.'
      return
    }
    showToast(`Added table ${code}`)
  }
  tableModalOpen.value = false
}

function confirmDelete(table) {
  deleteTarget.value = table
}

async function executeDelete() {
  if (!deleteTarget.value) return
  const code = deleteTarget.value.code
  await deleteTable(deleteTarget.value.id)
  deleteTarget.value = null
  showToast(`Deleted table ${code}`)
}

function openSeatModal(table) {
  seatTargetTable.value = table
  seatForm.value = {
    guestName: '',
    guests: Math.min(table.capacity, 2),
    server: SERVERS[0] || '',
    notes: ''
  }
}

async function submitSeatGuests() {
  if (!seatTargetTable.value) return
  const session = await startSession({
    tableId: seatTargetTable.value.id,
    ...seatForm.value
  })
  const code = seatTargetTable.value.code
  seatTargetTable.value = null
  if (session) {
    showToast(`Started session ${session.id} at ${code}`)
  }
}

async function handleStatusChange(table, newStatus) {
  await updateTableStatus(table.id, newStatus)
  showToast(`${table.code} marked as ${newStatus}`)
}

function sessionTotal(session) {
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
          <span class="font-semibold text-emerald-700">{{ tableStats.totalSeats }} Total Seats</span>
        </div>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
          Restaurant Tables
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <router-link
          to="/qr-codes"
          class="btn-3d-secondary"
        >
          <QrCode :size="14" class="text-emerald-700" />
          Print QR Codes
        </router-link>
        <router-link
          to="/admin/sessions"
          class="btn-3d-secondary"
        >
          <Armchair :size="14" class="text-emerald-700" />
          Dining Sessions
        </router-link>
        <button
          type="button"
          class="btn-3d-primary"
          @click="openAddModal"
        >
          <Plus :size="15" />
          Add Table
        </button>
      </div>
    </section>

    <!-- KPI Summary Cards -->
    <section class="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <p class="text-xs font-medium text-slate-500">Total Tables</p>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-2xl font-bold text-slate-900">{{ tableStats.total }}</span>
          <span class="text-[11px] font-medium text-slate-400">{{ tableStats.totalSeats }} seats</span>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <p class="text-xs font-medium text-slate-500">Available</p>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-2xl font-bold text-emerald-700">{{ tableStats.available }}</span>
          <span class="size-2 rounded-full bg-emerald-500"></span>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <p class="text-xs font-medium text-slate-500">Occupied</p>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-2xl font-bold text-rose-600">{{ tableStats.occupied }}</span>
          <span class="size-2 rounded-full bg-rose-500"></span>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <p class="text-xs font-medium text-slate-500">Reserved</p>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-2xl font-bold text-amber-600">{{ tableStats.reserved }}</span>
          <span class="size-2 rounded-full bg-amber-500"></span>
        </div>
      </div>

      <div class="col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:col-span-1">
        <p class="text-xs font-medium text-slate-500">Cleaning</p>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-2xl font-bold text-sky-600">{{ tableStats.cleaning }}</span>
          <span class="size-2 rounded-full bg-sky-500"></span>
        </div>
      </div>
    </section>

    <!-- Filter & View Controls -->
    <section class="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-1 flex-wrap items-center gap-3">
          <!-- Search -->
          <div class="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              v-model="search"
              type="text"
              placeholder="Search code, name, or notes..."
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <!-- Zone Filter -->
          <select
            v-model="zoneFilter"
            class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option>All Zones</option>
            <option v-for="z in ZONES" :key="z" :value="z">{{ z }}</option>
          </select>

          <!-- Status Filter -->
          <select
            v-model="statusFilter"
            class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option v-for="st in TABLE_STATUSES" :key="st" :value="st">{{ st }}</option>
          </select>
        </div>

        <!-- View Mode Toggle -->
        <div class="flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-slate-50 p-1 lg:self-auto">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition"
            :class="
              viewMode === 'grid'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            "
            @click="viewMode = 'grid'"
          >
            <LayoutGrid :size="14" />
            Floor Grid
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition"
            :class="
              viewMode === 'list'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            "
            @click="viewMode = 'list'"
          >
            <List :size="14" />
            List
          </button>
        </div>
      </div>
    </section>

    <!-- Empty State -->
    <div
      v-if="filteredTables.length === 0"
      class="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center"
    >
      <Armchair :size="28" class="mx-auto mb-2 text-slate-300" />
      <p class="text-sm font-semibold text-slate-700">No tables match your filters</p>
      <p class="mt-1 text-xs text-slate-400">Try clearing your search or add a new table.</p>
    </div>

    <!-- Floor Grid View -->
    <section
      v-else-if="viewMode === 'grid'"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <article
        v-for="table in filteredTables"
        :key="table.id"
        class="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition hover:border-slate-300 hover:shadow-sm"
      >
        <!-- Top Status Bar -->
        <div class="h-1.5 w-full" :class="statusAccentBar(table.status)"></div>

        <div class="flex-1 p-5">
          <!-- Card Header -->
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-lg font-bold tracking-tight text-slate-900">{{ table.code }}</span>
                <span class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {{ table.shape }}
                </span>
              </div>
              <p class="text-sm font-medium text-slate-700">{{ table.name }}</p>
            </div>

            <span
              class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              :class="statusBadgeClass(table.status)"
            >
              {{ table.status }}
            </span>
          </div>

          <!-- Metadata Row -->
          <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <span class="inline-flex items-center gap-1">
              <MapPin :size="13" class="text-slate-400" />
              {{ table.zone }}
            </span>
            <span class="inline-flex items-center gap-1">
              <Users :size="13" class="text-slate-400" />
              {{ table.capacity }} seats
            </span>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
              title="Generate scannable QR code"
              @click="openQrPreview(table)"
            >
              <QrCode :size="12" />
              {{ table.qrCode }}
            </button>
          </div>

          <!-- Active Session Callout (if Occupied) -->
          <div
            v-if="getSessionForTable(table.id)"
            class="mt-4 rounded-lg border border-rose-100 bg-rose-50/50 p-3 text-xs"
          >
            <div class="flex items-center justify-between font-semibold text-slate-800">
              <span>{{ getSessionForTable(table.id).guestName }} ({{ getSessionForTable(table.id).guests }} guests)</span>
              <span class="text-rose-700">${{ sessionTotal(getSessionForTable(table.id)) }}</span>
            </div>
            <div class="mt-1 flex items-center justify-between text-[11px] text-slate-500">
              <span>Server: {{ getSessionForTable(table.id).server }}</span>
              <span class="inline-flex items-center gap-1">
                <Clock3 :size="11" />
                {{ getSessionForTable(table.id).elapsedMinutes }}m
              </span>
            </div>
          </div>

          <!-- Notes (if not occupied or has notes) -->
          <p
            v-else-if="table.notes"
            class="mt-4 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500"
          >
            {{ table.notes }}
          </p>
        </div>

        <!-- Card Footer Actions -->
        <div class="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
          <!-- Primary Action -->
          <div class="flex items-center gap-2">
            <button
              v-if="getSessionForTable(table.id)"
              type="button"
              class="btn-3d-primary !px-3 !py-1.5"
              @click="activeDrawerSessionId = getSessionForTable(table.id).id"
            >
              <Sparkles :size="13" />
              View Session
            </button>

            <button
              v-else-if="table.status === 'Available' || table.status === 'Reserved'"
              type="button"
              class="btn-3d-primary !px-3 !py-1.5"
              @click="openSeatModal(table)"
            >
              <UserPlus :size="13" />
              Seat Guests
            </button>

            <select
              v-else
              :value="table.status"
              class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
              @change="handleStatusChange(table, $event.target.value)"
            >
              <option v-for="st in TABLE_STATUSES" :key="st" :value="st">{{ st }}</option>
            </select>
          </div>

          <!-- Quick Status + Edit/Delete -->
          <div class="flex items-center gap-1">
            <select
              v-if="table.status === 'Available' || table.status === 'Reserved'"
              :value="table.status"
              aria-label="Change table status"
              class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-600 focus:border-emerald-600 focus:outline-none"
              @change="handleStatusChange(table, $event.target.value)"
            >
              <option v-for="st in TABLE_STATUSES" :key="st" :value="st">{{ st }}</option>
            </select>

            <button
              type="button"
              class="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-white hover:text-slate-900 hover:shadow-2xs"
              title="Edit Table"
              @click="openEditModal(table)"
            >
              <Edit3 :size="14" />
            </button>
            <button
              type="button"
              class="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
              title="Delete Table"
              @click="confirmDelete(table)"
            >
              <Trash2 :size="14" />
            </button>
          </div>
        </div>
      </article>
    </section>

    <!-- List View -->
    <section
      v-else
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-5 py-3.5">Table</th>
              <th class="px-4 py-3.5">Zone</th>
              <th class="px-4 py-3.5">Capacity & Shape</th>
              <th class="px-4 py-3.5">Status</th>
              <th class="px-4 py-3.5">Active Session</th>
              <th class="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            <tr
              v-for="table in filteredTables"
              :key="table.id"
              class="transition hover:bg-slate-50/70"
            >
              <td class="px-5 py-3.5">
                <div class="font-bold text-slate-900">{{ table.code }}</div>
                <div class="text-slate-500">{{ table.name }}</div>
              </td>
              <td class="px-4 py-3.5 text-slate-600">{{ table.zone }}</td>
              <td class="px-4 py-3.5 text-slate-600">
                {{ table.capacity }} seats · {{ table.shape }}
              </td>
              <td class="px-4 py-3.5">
                <select
                  :value="table.status"
                  class="rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none"
                  :class="statusBadgeClass(table.status)"
                  @change="handleStatusChange(table, $event.target.value)"
                >
                  <option v-for="st in TABLE_STATUSES" :key="st" :value="st">{{ st }}</option>
                </select>
              </td>
              <td class="px-4 py-3.5">
                <template v-if="getSessionForTable(table.id)">
                  <button
                    type="button"
                    class="font-semibold text-emerald-700 hover:underline"
                    @click="activeDrawerSessionId = getSessionForTable(table.id).id"
                  >
                    {{ getSessionForTable(table.id).id }} · ${{ sessionTotal(getSessionForTable(table.id)) }}
                  </button>
                  <div class="text-[11px] text-slate-400">
                    {{ getSessionForTable(table.id).guests }} guests · {{ getSessionForTable(table.id).elapsedMinutes }}m
                  </div>
                </template>
                <span v-else class="text-slate-400">—</span>
              </td>
              <td class="px-5 py-3.5">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    v-if="!getSessionForTable(table.id) && (table.status === 'Available' || table.status === 'Reserved')"
                    type="button"
                    class="rounded-md bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900"
                    @click="openSeatModal(table)"
                  >
                    Seat
                  </button>
                  <button
                    type="button"
                    class="grid size-7 place-items-center rounded-md text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                    title="View QR Code"
                    @click="openQrPreview(table)"
                  >
                    <QrCode :size="14" />
                  </button>
                  <button
                    type="button"
                    class="grid size-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title="Edit"
                    @click="openEditModal(table)"
                  >
                    <Edit3 :size="14" />
                  </button>
                  <button
                    type="button"
                    class="grid size-7 place-items-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete"
                    @click="confirmDelete(table)"
                  >
                    <Trash2 :size="14" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Add / Edit Table Modal -->
    <div
      v-if="tableModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      @click.self="tableModalOpen = false"
    >
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 class="text-base font-bold text-slate-900">
            {{ editingTableId ? 'Edit Table' : 'Add New Table' }}
          </h2>
          <button
            type="button"
            class="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="tableModalOpen = false"
          >
            <X :size="18" />
          </button>
        </div>

        <form class="space-y-4 p-6" @submit.prevent="saveTable">
          <div
            v-if="formError"
            class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {{ formError }}
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Table Code *</label>
              <input
                v-model="tableForm.code"
                type="text"
                placeholder="e.g. T-09"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Capacity (Seats) *</label>
              <input
                v-model.number="tableForm.capacity"
                type="number"
                min="1"
                max="24"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Display Name</label>
            <input
              v-model="tableForm.name"
              type="text"
              placeholder="e.g. Corner Window Booth"
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Dining Zone</label>
              <select
                v-model="tableForm.zone"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option v-for="z in ZONES" :key="z" :value="z">{{ z }}</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Table Shape</label>
              <select
                v-model="tableForm.shape"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option v-for="s in TABLE_SHAPES" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Status</label>
            <select
              v-model="tableForm.status"
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option v-for="st in TABLE_STATUSES" :key="st" :value="st">{{ st }}</option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Floor Notes</label>
            <textarea
              v-model="tableForm.notes"
              rows="2"
              placeholder="Accessibility, near kitchen, outdoor heater..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            ></textarea>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              @click="tableModalOpen = false"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              {{ editingTableId ? 'Save Changes' : 'Create Table' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div
      v-if="deleteTarget"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      @click.self="deleteTarget = null"
    >
      <div class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h3 class="text-base font-bold text-slate-900">Delete Table {{ deleteTarget.code }}?</h3>
        <p class="mt-2 text-xs leading-relaxed text-slate-600">
          Are you sure you want to remove <strong>{{ deleteTarget.name }}</strong> ({{ deleteTarget.zone }})?
          <span v-if="deleteTarget.status === 'Occupied'" class="mt-1 block font-semibold text-rose-600">
            Warning: This table is currently marked Occupied.
          </span>
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            type="button"
            class="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            @click="deleteTarget = null"
          >
            Cancel
          </button>
          <button
            type="button"
            class="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            @click="executeDelete"
          >
            Delete Table
          </button>
        </div>
      </div>
    </div>

    <!-- Start Dining Session (Seat Guests) Modal -->
    <div
      v-if="seatTargetTable"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      @click.self="seatTargetTable = null"
    >
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">
              Seat Guests at {{ seatTargetTable.code }}
            </h2>
            <p class="text-xs text-slate-500">
              {{ seatTargetTable.name }} · {{ seatTargetTable.zone }} (Max {{ seatTargetTable.capacity }} seats)
            </p>
          </div>
          <button
            type="button"
            class="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
            @click="seatTargetTable = null"
          >
            <X :size="18" />
          </button>
        </div>

        <form class="space-y-4 p-6" @submit.prevent="submitSeatGuests">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Guest / Party Name</label>
              <input
                v-model="seatForm.guestName"
                type="text"
                placeholder="Walk-in Party"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Party Size</label>
              <input
                v-model.number="seatForm.guests"
                type="number"
                min="1"
                :max="seatTargetTable.capacity + 2"
                class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Assigned Server</label>
            <select
              v-model="seatForm.server"
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option v-for="srv in SERVERS" :key="srv" :value="srv">{{ srv }}</option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Session Notes / Allergies</label>
            <textarea
              v-model="seatForm.notes"
              rows="2"
              placeholder="Any dietary restrictions or special requests..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            ></textarea>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              @click="seatTargetTable = null"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              <UserPlus :size="14" />
              Start Dining Session
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Table QR Code Generator Modal -->
    <div
      v-if="qrPreviewTable"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      @click.self="qrPreviewTable = null"
    >
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div class="flex items-start justify-between gap-3">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {{ qrPreviewTable.zone }} · {{ qrPreviewTable.capacity }} Seats
            </span>
            <h2 class="mt-0.5 text-lg font-bold text-slate-900">
              Table {{ qrPreviewTable.code }} QR Pass
            </h2>
            <p class="text-xs text-slate-500">{{ qrPreviewTable.name }}</p>
          </div>
          <button
            type="button"
            class="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
            @click="qrPreviewTable = null"
          >
            <X :size="18" />
          </button>
        </div>

        <div class="mt-5 flex flex-col items-center rounded-2xl border border-slate-200/70 bg-[#EAF3EC] p-5 text-center">
          <QrCodeMatrix
            :value="qrModalScanUrl"
            :size="200"
            :label="`QR Code for Table ${qrPreviewTable.code}`"
          />
          <p class="mt-3 font-mono text-xs font-bold text-slate-900">{{ qrPreviewTable.qrCode }}</p>
          <p class="mt-1 max-w-full truncate font-mono text-[10px] text-slate-500">{{ qrModalScanUrl }}</p>
        </div>

        <label class="mt-4 block text-[11px] font-semibold text-slate-600">
          Scan Host URL (use LAN IP for phone scanning)
          <input
            v-model="qrOrigin"
            type="url"
            class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
          />
        </label>

        <div class="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            class="btn-3d-secondary"
            @click="copyQrModalLink"
          >
            <Copy :size="13" /> Copy Link
          </button>
          <button
            type="button"
            class="btn-3d-secondary"
            @click="downloadModalQr"
          >
            <Download :size="13" /> Download PNG
          </button>
          <router-link
            :to="`/qr/${encodeURIComponent(qrPreviewTable.qrCode)}`"
            class="btn-3d-primary"
          >
            <ExternalLink :size="13" /> Open Menu
          </router-link>
        </div>
      </div>
    </div>

    <!-- Dining Session Details Drawer -->
    <SessionDetailsDrawer
      :session="activeDrawerSession"
      :is-history="false"
      @close="activeDrawerSessionId = null"
      @updated="showToast($event)"
      @settled="(s) => { activeDrawerSessionId = null; showToast(`Settled ${s.id} ($${s.total.toFixed(2)})`) }"
      @cancelled="(s) => { activeDrawerSessionId = null; showToast(`Cancelled ${s.id}`) }"
    />
  </AdminLayout>
</template>
