<script setup>
import { computed, onMounted, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { Banknote, CircleCheck, History, Printer, ReceiptText, RefreshCw } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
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

const input = 'w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none'
</script>

<template>
  <AdminLayout section="Operations" title="Billing & Checkout">
    <section class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-start gap-2.5">
        <ReceiptText :size="22" class="mt-1 text-slate-800" />
        <div>
          <h1 class="text-lg font-bold leading-tight text-slate-900">Billing &amp; Checkout</h1>
          <p class="text-xs text-slate-500">Operator: {{ cashierName }}</p>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700" :disabled="store.loading.value" @click="store.refresh()">
          <RefreshCw :size="14" :class="store.loading.value ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700" @click="reprint"><Printer :size="14" /> Reprint</button>
        <button type="button" class="btn-3d-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700" @click="router.push('/admin/billing/payments')">
          <History :size="14" /> History ({{ store.state.receipts.length }})
        </button>
      </div>
    </section>

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
      {{ store.error.value }}
    </p>

    <div class="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <SessionListPanel v-model:selected-id="selectedId" :can-create="canManageSessions" @new="openNew" />

      <div class="min-w-0 space-y-5">
        <CheckoutPanel v-if="selected" :key="selected.id" :session="selected" />
        <div v-else class="rounded-2xl border border-dashed border-slate-300 bg-white py-24 text-center">
          <p class="text-sm font-semibold text-slate-800">{{ store.loading.value ? 'Loading open sessions…' : 'No open sessions' }}</p>
          <p v-if="!store.loading.value" class="mt-1 text-xs text-slate-500">Use the + button to start a new session.</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <div class="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div class="grid size-10 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><CircleCheck :size="18" /></div>
            <div class="text-xs"><p class="font-semibold text-slate-800">Settled Receipts</p><p class="text-slate-500">{{ store.state.receipts.length }} recorded</p></div>
          </div>
          <div class="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div class="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800"><ReceiptText :size="18" /></div>
            <div class="text-xs"><p class="font-semibold text-slate-800">Open Checks Balance</p><p class="text-slate-500">{{ formatMoney(openBalanceTotal) }}</p></div>
          </div>
          <div class="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div class="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-700"><Banknote :size="18" /></div>
            <div class="text-xs"><p class="font-semibold text-slate-800">Collected Total</p><p class="text-slate-500">{{ formatMoney(totalCollectedToday) }}</p></div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-6"><SettlementAuditLog /></div>

    <ModalDialog v-if="showNew" title="Start dining session" @close="showNew = false">
      <form class="space-y-4" @submit.prevent="createSession">
        <div>
          <label for="new-table" class="mb-1 block text-xs font-semibold text-slate-700">Available Table *</label>
          <select id="new-table" v-model="form.tableId" :class="input">
            <option value="" disabled>Select an available table</option>
            <option v-for="t in availableTables" :key="t.id" :value="t.id">
              {{ t.table_number }} · {{ t.zone || 'Main' }} ({{ t.capacity }} seats)
            </option>
          </select>
        </div>
        <div>
          <label for="new-guests" class="mb-1 block text-xs font-semibold text-slate-700">Guests</label>
          <input id="new-guests" v-model="form.guests" type="number" min="1" :class="input" />
        </div>
        <p v-if="formError" class="text-xs font-semibold text-rose-600">{{ formError }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-3d-secondary rounded-lg px-4 py-2 text-xs font-semibold text-slate-700" @click="showNew = false">Cancel</button>
          <button type="submit" class="btn-3d-primary rounded-lg px-4 py-2 text-xs font-semibold text-white">Create session</button>
        </div>
      </form>
    </ModalDialog>
  </AdminLayout>
</template>
