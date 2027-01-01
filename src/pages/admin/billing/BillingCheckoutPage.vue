<script setup>
import { computed, onMounted, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { Banknote, CircleCheck, Printer, ReceiptText, RefreshCw } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import BillingSubNav from './BillingSubNav.vue'
import SessionListPanel from './SessionListPanel.vue'
import CheckoutPanel from './CheckoutPanel.vue'
import SettlementAuditLog from './SettlementAuditLog.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useAuth } from '../../../composables/useAuth'
import { useToast } from '../../../composables/useToast'
import { fetchRestaurantTables } from '../../../services/restaurantTable.js'
import { formatMoney, round2 } from '../../../utils/format'

const router = useRouter()
const store = useBillingStore()
const { user, hasAnyPermission } = useAuth()
const toast = useToast()

const canManageSessions = computed(() => hasAnyPermission('manage_tables', 'create_orders'))

const selectedId = ref('')
const availableTables = ref([])
const openSessions = computed(() => store.state.sessions.filter((s) => s.phase !== 'closed'))
const selected = computed(() => store.getSession(selectedId.value))
const cashierName = computed(() => user.value?.name || 'Cashier')

const totalCollectedToday = computed(() =>
  round2(store.state.receipts.reduce((sum, r) => sum + Number(r.grandTotal || 0), 0)),
)
const openBalanceTotal = computed(() =>
  round2(openSessions.value.reduce((sum, s) => sum + store.balanceFor(s), 0)),
)

watchEffect(() => {
  if (!openSessions.value.some((s) => s.id === selectedId.value)) {
    selectedId.value = openSessions.value.find((s) => s.phase === 'awaiting')?.id ?? openSessions.value[0]?.id ?? ''
  }
})

const latestReceipt = computed(() =>
  [...store.state.receipts].sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))[0],
)
const reprint = () =>
  latestReceipt.value ? router.push(`/admin/billing/receipts/${latestReceipt.value.id}`) : toast.show('No receipts to reprint yet')

const showNew = ref(false)
const form = ref({ tableId: '', guests: 2 })
const formError = ref('')

async function openNew() {
  formError.value = ''
  try {
    const res = await fetchRestaurantTables()
    const list = Array.isArray(res?.data) ? res.data : []
    availableTables.value = list.filter((t) => t.status === 'available')
  } catch (err) {
    availableTables.value = []
    formError.value = err.message || 'Unable to load available restaurant tables.'
  }
  form.value = { tableId: availableTables.value[0]?.id || '', guests: 2 }
  showNew.value = true
}

async function createSession() {
  if (!form.value.tableId) {
    formError.value = 'Select an available table to open a session.'
    return
  }
  const newId = await store.createSession({ tableId: form.value.tableId, guests: form.value.guests })
  if (newId) {
    selectedId.value = newId
    showNew.value = false
  } else if (store.error.value) {
    formError.value = store.error.value
  }
}

onMounted(() => {
  store.refresh()
})

const input = 'w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] focus:border-[#1D4D3E] focus:outline-none'
</script>

<template>
  <AdminLayout section="Operations" title="Billing & Checkout">
    <section class="mb-3.5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Cashier Register</p>
        <h1 class="mt-1 text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Billing &amp; Checkout</h1>
        <p class="mt-0.5 text-xs text-[#5A6B62]">Select an open table check to add items, split bills, collect payment, or print receipts. · Operator: {{ cashierName }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-3d-secondary" :disabled="store.loading.value" @click="store.refresh()">
          <RefreshCw :size="14" :class="store.loading.value ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn-3d-secondary" @click="reprint">
          <Printer :size="14" /> Reprint Latest
        </button>
      </div>
    </section>

    <BillingSubNav />

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
      {{ store.error.value }}
    </p>

    <!-- Compact Shift Snapshot Cards -->
    <section class="mb-4 grid gap-3.5 sm:grid-cols-3" aria-label="Cashier shift overview">
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/40 text-[#1D4D3E]"><ReceiptText :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Open Balance</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(openBalanceTotal) }}</p>
        </div>
      </div>

      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]"><Banknote :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Collected Today</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(totalCollectedToday) }}</p>
        </div>
      </div>

      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]"><CircleCheck :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Settled Receipts</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ store.state.receipts.length }} check{{ store.state.receipts.length === 1 ? '' : 's' }}</p>
        </div>
      </div>
    </section>

    <div class="grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
      <SessionListPanel v-model:selected-id="selectedId" :can-create="canManageSessions" @new="openNew" />

      <div class="min-w-0 space-y-5">
        <CheckoutPanel v-if="selected" :key="selected.id" :session="selected" />
        <div v-else class="rounded-2xl border border-dashed border-[#DFD7C1] bg-[#FAF7EE] py-24 text-center">
          <p class="text-sm font-bold text-[#1D4D3E]">{{ store.loading.value ? 'Loading open table sessions…' : 'No open sessions right now' }}</p>
          <p v-if="!store.loading.value" class="mt-1 text-xs text-[#5A6B62]">Use the + New button on the left to open a new dining check.</p>
        </div>
      </div>
    </div>

    <div class="mt-6"><SettlementAuditLog /></div>

    <ModalDialog v-if="showNew" title="Start dining session" @close="showNew = false">
      <form class="space-y-4" @submit.prevent="createSession">
        <div>
          <label for="new-table" class="mb-1 block text-xs font-bold text-[#1D4D3E]">Available Table *</label>
          <select id="new-table" v-model="form.tableId" :class="input">
            <option value="" disabled>Select an available table</option>
            <option v-for="t in availableTables" :key="t.id" :value="t.id">
              {{ t.table_number }} · {{ t.zone || 'Main' }} ({{ t.capacity }} seats)
            </option>
          </select>
        </div>
        <div>
          <label for="new-guests" class="mb-1 block text-xs font-bold text-[#1D4D3E]">Guests</label>
          <input id="new-guests" v-model="form.guests" type="number" min="1" :class="input" />
        </div>
        <p v-if="formError" class="text-xs font-semibold text-rose-600">{{ formError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-3d-secondary" @click="showNew = false">Cancel</button>
          <button type="submit" class="btn-3d-primary">Create session</button>
        </div>
      </form>
    </ModalDialog>
  </AdminLayout>
</template>
