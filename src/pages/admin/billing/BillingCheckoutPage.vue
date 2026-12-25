<script setup>
import { computed, ref, watchEffect, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Coins, History, LockOpen, Nfc, Printer, ReceiptText } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import SessionListPanel from './SessionListPanel.vue'
import CheckoutPanel from './CheckoutPanel.vue'
import SettlementAuditLog from './SettlementAuditLog.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useToast } from '../../../composables/useToast'
import { fetchDiningSessions,fetchDiningSession, fetchRestaurantTables, createDiningSession } from '../../../services/restaurantService.js'
import { fetchAllOrders } from '../../../services/order.js'
import { fetchPayments } from '../../../services/payment'



const router = useRouter()
const store = useBillingStore()
const toast = useToast()

const selectedId = ref('')

const backendSessions = ref([])
const backendTables = ref([])
const tablesLoading = ref(false)
const availableTables = computed(() =>
  backendTables.value.filter(
    table =>
      table.status === 'available' &&
      !table.active_session
  )
)
const apiLoading = ref(false)
const apiError = ref('')

async function loadRestaurantTables() {
  tablesLoading.value = true

  try {
    const response = await fetchRestaurantTables()

    console.log(
      '========== RESTAURANT TABLES API RESPONSE ==========',
      JSON.stringify(response.data, null, 2)
    )

    const result = response.data?.data

    backendTables.value = Array.isArray(result)
      ? result
      : Array.isArray(response.data)
        ? response.data
        : []

    console.log('Backend Tables:', backendTables.value)

  } catch (error) {
    console.error(
      'Load Restaurant Tables Error:',
      error.response?.data || error
    )
  } finally {
    tablesLoading.value = false
  }
}

const openSessions = computed(() =>
  backendSessions.value.filter((session) => session.status === 'active'))

const selected = computed(() =>
  backendSessions.value.find(
    (session) => String(session.id) === String(selectedId.value)
  ) || null
)

async function testSessionFive() {
  try {
    const response = await fetchDiningSession(5)

    console.log(
      '========== FULL SESSION 5 RESPONSE ==========',
      JSON.stringify(response.data, null, 2)
    )
  } catch (error) {
    console.error('Session 5 Error:', error.response?.data || error)
  }
}

async function testOrdersAPI() {
  try {
    const response = await fetchAllOrders()

    console.log(
      '========== ORDERS API ==========',
      response
    )

    const payload = response.data?.data

    const orders = Array.isArray(payload)
      ? payload
      : payload?.data || []

    console.table(
      orders.map(order => ({
        id: order.id,
        order_number: order.order_number,
        session_id: order.session_id,
        status: order.status,
        total_amount: order.total_amount,
        items_count: order.items?.length ?? 0,
      }))
    )
  } catch (error) {
    console.error('Orders API Error:', error)
  }
}

async function loadDiningSessions() {
  apiLoading.value = true
  apiError.value = ''

  try {
    const response = await fetchDiningSessions()

    const result = response.data?.data

    backendSessions.value = Array.isArray(result)
      ? result
      : Array.isArray(response.data)
        ? response.data
        : []

    console.log('Backend Sessions:', backendSessions.value)

  } catch (error) {
    apiError.value = error.message || 'Failed to load dining sessions'
    console.error('Load Sessions Error:', error)
  } finally {
    apiLoading.value = false
  }
}

onMounted(() => {
  loadLatestBackendPayment()
  loadDiningSessions()
  loadRestaurantTables()
  testOrdersAPI()
  testSessionFive()
})

watchEffect(() => {
  const sessions = openSessions.value

  if (!sessions.some(
    (session) => String(session.id) === String(selectedId.value)
  )) {
    selectedId.value = sessions.length
      ? String(sessions[0].id)
      : ''
  }
})

// ---- header actions ----
const latestReceipt = computed(() =>
  [...store.state.receipts].sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))[0],
)

const latestBackendPayment = ref(null)
const loadingLatestPayment = ref(false)

async function loadLatestBackendPayment() {
  loadingLatestPayment.value = true

  try {
    const response = await fetchPayments({ per_page: 100 })

    const payload = response?.data ?? response
    const result =
      payload?.data?.data ??
      payload?.data ??
      payload

    const paidPayments = Array.isArray(result)
      ? result.filter((p) => p.status === 'paid')
      : []

    latestBackendPayment.value = paidPayments.sort(
      (a, b) =>
        new Date(b.paid_at ?? b.created_at) -
        new Date(a.paid_at ?? a.created_at)
    )[0] ?? null
  } catch (err) {
    console.error('Failed to load latest payment:', err)
    latestBackendPayment.value = null
  } finally {
    loadingLatestPayment.value = false
  }
}
const reprint = () => {
  const paymentId = latestBackendPayment.value?.id

  console.log('Reprint Payment ID:', paymentId)

  if (!paymentId) {
    return toast.show('No paid payment available to reprint.')
  }

  router.push({
    name: 'Receipt',
    params: {
      id: String(paymentId),
    },
  })
}
// ---- new session ----
const showNew = ref(false)
const formError = ref('')
const creatingSession = ref(false)

const form = ref({
  table_id: '',
  guest_name: '',
  guest_count: 2,
  notes: '',
})

// Find selected table and get its capacity
const selectedTable = computed(() =>
  availableTables.value.find(
    table => String(table.id) === String(form.value.table_id)
  ) || null
)

// Open New Session modal
function openNew() {
  formError.value = ''

  form.value = {
    table_id: '',
    guest_name: '',
    guest_count: 2,
    notes: '',
  }

  showNew.value = true

  if (!backendTables.value.length) {
    loadRestaurantTables()
  }
}


// Create session through Backend API
async function createSession() {
  formError.value = ''

  // 1. Validate selected table
  if (!form.value.table_id) {
    formError.value = 'Please select a table.'
    return
  }

  const table = selectedTable.value

  if (!table) {
    formError.value =
      'Selected table is not available. Please refresh tables.'
    return
  }

  // 2. Validate guest count
  const guestCount = Number(form.value.guest_count)

  if (!Number.isInteger(guestCount) || guestCount < 1) {
    formError.value = 'Guest count must be at least 1.'
    return
  }

  if (guestCount > table.capacity) {
    formError.value =
      `This table can accommodate a maximum of ${table.capacity} guests.`
    return
  }

  // 3. Prepare API payload
  const payload = {
    table_id: Number(form.value.table_id),
    guest_name: form.value.guest_name.trim() || null,
    guest_count: guestCount,
    notes: form.value.notes.trim() || null,
  }

  creatingSession.value = true

  try {
    console.log('Create Dining Session Payload:', payload)

    // 4. Create session
    const response = await createDiningSession(payload)

    console.log('POST Response:', response.data)

    // 5. Try to get session from POST response
    const responseData = response.data?.data

    let newSession = Array.isArray(responseData)
      ? responseData.find(
          session =>
            Number(session.table_id) === Number(payload.table_id) &&
            session.status === 'active'
        )
      : responseData

    // 6. Refresh Backend data
    await Promise.all([
      loadDiningSessions(),
      loadRestaurantTables(),
    ])

    console.log('Refreshed Backend Sessions:', backendSessions.value)

    // 7. Fallback: find session from refreshed sessions
    if (!newSession?.id) {
      newSession = backendSessions.value.find(
        session =>
          Number(session.table_id) === Number(payload.table_id) &&
          session.status === 'active'
      )
    }

    // 8. Verify session
    if (!newSession?.id) {
      throw new Error(
        'Session was created, but could not be found after refreshing.'
      )
    }

    // 9. Select newly created session
    selectedId.value = String(newSession.id)

    // 10. Close modal and reset form
    showNew.value = false

    form.value = {
      table_id: '',
      guest_name: '',
      guest_count: 2,
      notes: '',
    }

    toast.show('Dining session created successfully.')

  } catch (error) {
    console.error(
      'Create Dining Session Error:',
      error.response?.data || error
    )

    const validationErrors = error.response?.data?.errors

    formError.value =
      Object.values(validationErrors || {})[0]?.[0] ||
      error.response?.data?.message ||
      error.message ||
      'Failed to create dining session.'

  } finally {
    creatingSession.value = false
  }
}
const input = 'w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none'
const outlineBtn = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold shadow-sm hover:bg-slate-50'
</script>

<template>
  <AdminLayout section="Operations" title="Billing & Checkout">
    <!-- Terminal header -->
    <section class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-start gap-2.5">
        <ReceiptText :size="22" class="mt-1 text-slate-800" />
        <div>
          <h1 class="text-lg font-bold leading-tight text-slate-900">Terminal 01 • Front Register</h1>
          <p class="text-xs text-slate-500">Cashier Sarah T. • Shift #9102</p>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700" @click="reprint"><Printer :size="14" /> Reprint</button>
        <button type="button" class="btn-3d-danger-soft inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold" @click="toast.show('Cash drawer opened')"><LockOpen :size="14" /> Open Drawer</button>
        <button type="button" class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700" @click="router.push('/admin/billing/payments')">
          <History :size="14" /> History ({{ store.state.receipts.length }})
        </button>
      </div>
    </section>

    <div class="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <SessionListPanel v-model:selected-id="selectedId" :sessions="backendSessions" :loading="apiLoading" :error="apiError" @refresh="loadDiningSessions" @new="openNew"/>

      <div class="min-w-0 space-y-5">
        <CheckoutPanel v-if="selected":key="selected.id":session="selected" @refresh="loadDiningSessions"/>
       <div v-else class="rounded-2xl border border-dashed border-slate-300 bg-white py-24 text-center">
          <p class="text-sm font-semibold text-slate-800">{{ apiLoading ? 'Loading sessions...' : 'No open sessions' }}</p>
          <p class="mt-1 text-xs text-slate-500">{{ apiError || 'There are currently no open dining sessions.' }}</p>
          <button type="button"class="mt-4 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white"@click="loadDiningSessions">Refresh Sessions</button>
        </div>

        <!-- Hardware status -->
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div class="grid size-10 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><Nfc :size="18" /></div>
            <div class="text-xs"><p class="font-semibold text-slate-800">Lane 1 Tap Reader</p><p class="text-slate-500">Ready • 99.9% uptime</p></div>
          </div>
          <div class="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div class="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800"><Printer :size="18" /></div>
            <div class="text-xs"><p class="font-semibold text-slate-800">Epson TM-T88VI</p><p class="text-slate-500">Paper Roll: 82% Full</p></div>
          </div>
          <div class="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div class="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-700"><Coins :size="18" /></div>
            <div class="text-xs"><p class="font-semibold text-slate-800">Cash Drawer Float</p><p class="text-slate-500">$350.00 Verified</p></div>
          </div>
        </div>
      </div>
    </div>

      <div class="mt-6"><SettlementAuditLog /></div>
      <ModalDialog v-if="showNew" title="New dining session" @close="showNew = false">
          <form class="space-y-4" novalidate @submit.prevent="createSession">
            <!-- Table Dropdown -->
            <div>
              <label for="ns-table"class="mb-1 block text-xs font-semibold text-slate-700">Table *</label>
              <select id="ns-table" v-model="form.table_id" :class="input" :disabled="tablesLoading || creatingSession" required>
                <option value="" disabled>{{ tablesLoading ? 'Loading tables...' : 'Select a table' }}</option>
                <option v-for="table in availableTables" :key="table.id" :value="String(table.id)">{{ table.table_number }} - {{ table.name || table.zone }} (Capacity: {{ table.capacity }})</option>
              </select>
              <p v-if="!tablesLoading && availableTables.length === 0"class="mt-1 text-xs text-amber-600">No available tables at the moment.</p>
            </div>
             <!-- Guest Name -->
            <div>
              <label for="ns-guest-name"class="mb-1 block text-xs font-semibold text-slate-700"> Guest name </label>
              <input id="ns-guest-name" v-model="form.guest_name" placeholder="e.g. Walk-in Party" maxlength="120":class="input":disabled="creatingSession" />
            </div>
            <!-- Guest Count -->
            <div>
              <label for="ns-guests" class="mb-1 block text-xs font-semibold text-slate-700"> Guests *</label>
              <input id="ns-guests"v-model.number="form.guest_count"type="number" min="1":max="selectedTable?.capacity || 30":class="input":disabled="creatingSession" required />
              <p v-if="selectedTable"class="mt-1 text-xs text-slate-500">Maximum capacity: {{ selectedTable.capacity }} guests </p>
            </div>
              <!-- Notes -->
            <div>
              <label for="ns-notes" class="mb-1 block text-xs font-semibold text-slate-700"> Notes</label>
              <textarea id="ns-notes" v-model="form.notes" placeholder="Optional notes..."rows="2" :class="input" :disabled="creatingSession" />
            </div>
            <!-- Error Message -->
            <p v-if="formError" class="text-xs text-rose-600">{{ formError }} </p>
            <!-- Actions -->
          <div class="flex justify-end gap-2">
          <button
            type="button"
            class="btn-3d-secondary rounded-lg px-4 py-2 text-xs font-semibold text-slate-700"
            :disabled="creatingSession"
            @click="showNew = false"> Cancel
          </button>
          <button
            type="submit"
            class="btn-3d-primary rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="
            creatingSession ||
            tablesLoading ||
            availableTables.length === 0"> {{ creatingSession ? 'Starting...' : 'Start session' }}
          </button>
        </div>
      </form>
    </ModalDialog>
  </AdminLayout>
</template>
