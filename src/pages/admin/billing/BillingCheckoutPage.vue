<script setup>
import { computed, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { Coins, History, LockOpen, Nfc, Printer, ReceiptText } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import SessionListPanel from './SessionListPanel.vue'
import CheckoutPanel from './CheckoutPanel.vue'
import SettlementAuditLog from './SettlementAuditLog.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useToast } from '../../../composables/useToast'

const router = useRouter()
const store = useBillingStore()
const toast = useToast()

const selectedId = ref('')
const openSessions = computed(() => store.state.sessions.filter((s) => s.phase !== 'closed'))
const selected = computed(() => store.getSession(selectedId.value))

// Keep a valid selection (first awaiting session by default).
watchEffect(() => {
  if (!openSessions.value.some((s) => s.id === selectedId.value)) {
    selectedId.value = openSessions.value.find((s) => s.phase === 'awaiting')?.id ?? openSessions.value[0]?.id ?? ''
  }
})

// ---- header actions ----
const latestReceipt = computed(() =>
  [...store.state.receipts].sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))[0],
)
const reprint = () =>
  latestReceipt.value ? router.push(`/admin/billing/receipts/${latestReceipt.value.id}`) : toast.show('No receipts to reprint yet')

// ---- new session ----
const showNew = ref(false)
const form = ref({ table: '', server: 'Sarah T.', guests: 2 })
const formError = ref('')

function openNew() {
  form.value = { table: '', server: 'Sarah T.', guests: 2 }
  formError.value = ''
  showNew.value = true
}
function createSession() {
  if (!form.value.table.trim()) return (formError.value = 'Table name is required.')
  selectedId.value = store.createSession({ ...form.value })
  showNew.value = false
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
      <SessionListPanel v-model:selected-id="selectedId" @new="openNew" />

      <div class="min-w-0 space-y-5">
        <CheckoutPanel v-if="selected" :key="selected.id" :session="selected" />
        <div v-else class="rounded-2xl border border-dashed border-slate-300 bg-white py-24 text-center">
          <p class="text-sm font-semibold text-slate-800">No open sessions</p>
          <p class="mt-1 text-xs text-slate-500">Use the + button to start a new session.</p>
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
        <div>
          <label for="ns-table" class="mb-1 block text-xs font-semibold text-slate-700">Table *</label>
          <input id="ns-table" v-model="form.table" placeholder="e.g. Table 07" maxlength="24" autofocus :class="input" />
          <p v-if="formError" class="mt-1 text-xs text-rose-600">{{ formError }}</p>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="ns-server" class="mb-1 block text-xs font-semibold text-slate-700">Server</label>
            <input id="ns-server" v-model="form.server" maxlength="30" :class="input" />
          </div>
          <div>
            <label for="ns-guests" class="mb-1 block text-xs font-semibold text-slate-700">Guests</label>
            <input id="ns-guests" v-model.number="form.guests" type="number" min="1" max="30" :class="input" />
          </div>
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-3d-secondary rounded-lg px-4 py-2 text-xs font-semibold text-slate-700" @click="showNew = false">Cancel</button>
          <button type="submit" class="btn-3d-primary rounded-lg px-4 py-2 text-xs font-semibold text-white">Start session</button>
        </div>
      </form>
    </ModalDialog>
  </AdminLayout>
</template>
