<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeftRight, Banknote, CircleCheck, CreditCard, Landmark, Minus, Percent, Plus,
  Printer, QrCode, ShieldCheck, Split, Trash2, X,
} from '@lucide/vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import ConfirmDialog from '../../../components/admin/ConfirmDialog.vue'
import AddItemModal from './AddItemModal.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useAuth } from '../../../composables/useAuth'
import { useNow } from '../../../composables/useNow'
import { useToast } from '../../../composables/useToast'
import { formatMoney, formatTime, round2 } from '../../../utils/format'

const props = defineProps({ session: { type: Object, required: true } })

const router = useRouter()
const store = useBillingStore()
const { hasAnyPermission } = useAuth()
const toast = useToast()
const now = useNow()

const canEditOrders = computed(() => hasAnyPermission('update_orders', 'create_orders'))
const canCancelOrders = computed(() => hasAnyPermission('cancel_orders', 'update_orders'))

const s = computed(() => props.session)
const totals = computed(() => store.totalsFor(s.value))
const paid = computed(() => store.paidFor(s.value))
const balance = computed(() => store.balanceFor(s.value))
const locked = computed(() => s.value.payments.length > 0)
const badge = computed(() => store.tableNumber(s.value))
const elapsed = computed(() => store.minutesSince(s.value.seatedAt, now.value))

// ---- bill division ----
const mode = ref('single') // 'single' | 'even' | 'item'
const selected = ref([])
const remainingShares = computed(() => Math.max(1, s.value.guests - s.value.payments.filter((p) => p.kind === 'share').length))
const modeLabel = computed(() => ({ single: 'Full Ticket', even: 'Even Split', item: 'By Item' })[mode.value])

const baseAmount = computed(() => {
  if (balance.value <= 0) return 0
  if (mode.value === 'even') return store.evenAmount(s.value)
  if (mode.value === 'item') return store.itemsAmount(s.value, selected.value)
  return balance.value
})

function toggleLine(i) {
  selected.value = selected.value.includes(i) ? selected.value.filter((x) => x !== i) : [...selected.value, i]
}

// ---- tip ----
const tipChoice = ref(18) // 15 | 18 | 20 | 'custom'
const customTip = ref('')
const tip = computed(() =>
  tipChoice.value === 'custom' ? round2(Math.max(0, Number(customTip.value) || 0)) : round2((baseAmount.value * tipChoice.value) / 100),
)

// ---- instrument ----
const instruments = [
  { key: 'card', label: 'Card / Tap', icon: CreditCard },
  { key: 'cash', label: 'Cash', icon: Banknote },
  { key: 'qr', label: 'QR / Mobile', icon: QrCode },
  { key: 'bank_transfer', label: 'Bank Transfer', icon: Landmark },
]
const method = ref('card')
const tendered = ref('')

const chargeTotal = computed(() => round2(baseAmount.value + tip.value))
const change = computed(() => (tendered.value === '' ? null : round2(Number(tendered.value) - chargeTotal.value)))
const canCharge = computed(
  () =>
    !store.busy.value &&
    baseAmount.value > 0 &&
    (method.value !== 'cash' || tendered.value === '' || Number(tendered.value) >= chargeTotal.value),
)

// Reset transient UI when another session is selected.
watch(
  () => s.value.id,
  () => {
    mode.value = 'single'
    selected.value = []
    tipChoice.value = 18
    customTip.value = ''
    method.value = 'card'
    tendered.value = ''
  },
)

async function charge() {
  if (!canCharge.value) return
  const kind = mode.value === 'single' ? 'full' : mode.value === 'even' ? 'share' : 'items'
  const p = await store.charge(s.value.id, {
    method: method.value,
    amount: baseAmount.value,
    tip: tip.value,
    kind,
    lineIdx: mode.value === 'item' ? selected.value : [],
  })
  if (!p) return
  toast.show(`Charged ${formatMoney(p.amount + p.tip)} • ${instruments.find((i) => i.key === p.method)?.label || p.method}`)
  selected.value = []
  tendered.value = ''
  if (store.balanceFor(s.value) <= 0) mode.value = 'single'
}

async function settle() {
  const id = await store.settle(s.value.id)
  if (id) router.push(`/admin/billing/receipts/${id}`)
}

// ---- modals ----
const modal = ref(null) // 'add' | 'discount' | 'move' | 'void'
const discountInput = ref(0)
const tableInput = ref('')

function openDiscount() {
  if (locked.value) return toast.show('Discounts are locked after a payment is taken')
  discountInput.value = s.value.discountPercent
  modal.value = 'discount'
}
function openMove() {
  tableInput.value = s.value.table
  modal.value = 'move'
}
function openVoid() {
  if (locked.value) return toast.show('Cannot void a check that has payments')
  modal.value = 'void'
}
function openAdd() {
  modal.value = 'add'
}
const close = () => (modal.value = null)
const printCheck = () => window.print()

function saveDiscount() {
  const v = Math.min(100, Math.max(0, Number(discountInput.value) || 0))
  store.setMeta(s.value.id, { discountPercent: v })
  close()
}
function saveMove() {
  if (tableInput.value.trim()) store.setMeta(s.value.id, { table: tableInput.value.trim() })
  close()
}
function doVoid() {
  store.voidSession(s.value.id)
  close()
}

const input = 'w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none'
</script>

<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <!-- Header -->
    <div class="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
      <div class="flex items-center gap-3">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-800 text-base font-bold text-white">{{ badge }}</div>
        <div>
          <div class="flex flex-wrap items-baseline gap-x-2">
            <h2 class="text-xl font-bold text-slate-900">{{ s.table }}</h2>
            <span class="text-[11px] font-semibold text-slate-500">Session #{{ s.id }}</span>
          </div>
          <p class="text-xs text-slate-500">{{ s.server }} • Seated {{ formatTime(s.seatedAt) }} ({{ elapsed }}m) • {{ s.guests }} Guests</p>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-1">
        <button v-if="canEditOrders" type="button" class="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-200/60" title="Move to another table" aria-label="Move table" @click="openMove"><ArrowLeftRight :size="16" /></button>
        <button type="button" class="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-200/60" title="Discount / comp" aria-label="Discount" @click="openDiscount"><Percent :size="16" /></button>
        <button v-if="canCancelOrders && !locked" type="button" class="grid size-8 place-items-center rounded-lg text-rose-600 hover:bg-rose-50" title="Void session" aria-label="Void session" @click="openVoid"><Trash2 :size="16" /></button>
      </div>
    </div>

    <div class="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <!-- LEFT: line items, division, comp -->
      <div class="min-w-0">
        <div class="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Ordered Line Items ({{ s.lines.length }})</span>
          <span class="flex items-center gap-3 font-semibold normal-case tracking-normal">
            <button v-if="s.phase === 'dining'" type="button" class="text-emerald-800 hover:underline" @click="store.requestBill(s.id)">Request bill</button>
            <button v-if="s.phase !== 'closed' && canEditOrders" type="button" class="inline-flex items-center gap-1 text-emerald-800 hover:underline" @click="openAdd"><Plus :size="12" /> Add item</button>
            <span class="text-slate-500">Kitchen Pass</span>
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left">
            <thead class="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th v-if="mode === 'item'" class="w-8 py-2 pl-2"></th>
                <th class="w-20 py-2 pl-2">Qty</th>
                <th class="py-2">Item Description</th>
                <th class="py-2 text-right">Unit</th>
                <th class="py-2 pr-2 text-right">Total</th>
                <th v-if="!locked" class="w-8"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(l, i) in s.lines" :key="l.name + i" class="border-b border-slate-100 align-top" :class="l.paid ? 'opacity-50' : ''">
                <td v-if="mode === 'item'" class="py-3 pl-2">
                  <input type="checkbox" class="size-4 accent-emerald-800" :disabled="l.paid" :checked="selected.includes(i)" :aria-label="`Select ${l.name}`" @change="toggleLine(i)" />
                </td>
                <td class="py-3 pl-2 text-xs font-bold text-slate-800">
                  <div class="flex items-center gap-1">
                    <button v-if="!locked && canEditOrders" type="button" class="grid size-5 place-items-center rounded text-slate-400 hover:bg-slate-100" :aria-label="`Decrease ${l.name}`" @click="store.changeQty(s.id, i, -1)"><Minus :size="11" /></button>
                    <span class="min-w-5 text-center">{{ l.qty }}×</span>
                    <button v-if="!locked && canEditOrders" type="button" class="grid size-5 place-items-center rounded text-slate-400 hover:bg-slate-100" :aria-label="`Increase ${l.name}`" @click="store.changeQty(s.id, i, 1)"><Plus :size="11" /></button>
                  </div>
                </td>
                <td class="py-3 pr-3">
                  <p class="text-sm font-semibold leading-snug text-slate-900">{{ l.name }}</p>
                  <p v-if="l.note" class="text-[11px] leading-snug text-slate-400">{{ l.note }}</p>
                  <span v-if="l.paid" class="mt-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">Paid</span>
                </td>
                <td class="whitespace-nowrap py-3 text-right text-xs text-slate-600">{{ formatMoney(l.price) }}</td>
                <td class="whitespace-nowrap py-3 pr-2 text-right text-sm font-bold text-slate-900">{{ formatMoney(l.price * l.qty) }}</td>
                <td v-if="!locked && canEditOrders" class="py-3">
                  <button type="button" class="text-slate-300 hover:text-rose-600" :aria-label="`Remove ${l.name}`" @click="store.removeLine(s.id, i)"><X :size="14" /></button>
                </td>
              </tr>
              <tr v-if="s.lines.length === 0">
                <td colspan="6" class="py-10 text-center text-xs text-slate-400">No items yet. Use “Add item” to start the check.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Bill division -->
        <div class="mt-5 rounded-xl bg-slate-100/80 p-3">
          <div class="mb-2 flex items-center justify-between text-xs">
            <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700"><Split :size="14" /> Bill Division Mode</span>
            <span class="text-slate-500">Current: {{ modeLabel }}</span>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <button type="button" class="rounded-lg px-2 py-2.5 text-xs font-semibold transition" :class="mode === 'single' ? 'bg-emerald-800 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'" @click="mode = 'single'">Single Payer</button>
            <button type="button" class="rounded-lg px-2 py-2.5 text-xs font-semibold transition" :class="mode === 'even' ? 'bg-emerald-800 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'" @click="mode = 'even'">Split Evenly ({{ remainingShares }})</button>
            <button type="button" class="rounded-lg px-2 py-2.5 text-xs font-semibold transition" :class="mode === 'item' ? 'bg-emerald-800 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'" @click="mode = 'item'">Split by Item</button>
          </div>
          <p v-if="mode === 'item' && !selected.length && balance > 0" class="mt-2 text-[11px] text-slate-500">Tick the items this guest is paying for.</p>
          <p v-if="mode === 'even' && balance > 0" class="mt-2 text-[11px] text-slate-500">Each guest pays {{ formatMoney(store.evenAmount(s)) }} before tip.</p>
        </div>

        <div class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-slate-100/80 px-3 py-3 text-xs text-slate-600">
          <span class="inline-flex items-center gap-2">
            <ShieldCheck :size="15" class="shrink-0 text-slate-500" />
            <span>
              Dining tax exemption checked •
              {{ s.discountPercent ? `Comp applied: ${s.discountPercent}% off` : 'No active comp code' }}
            </span>
          </span>
          <button type="button" class="shrink-0 text-center text-xs font-bold leading-tight text-slate-800 hover:underline" @click="openDiscount">Add<br />Comp</button>
        </div>
      </div>

      <!-- RIGHT: invoice + payment -->
      <div class="flex flex-col rounded-xl bg-slate-50 p-4">
        <div class="mb-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Invoice Summary</span>
          <span class="font-semibold normal-case tracking-normal">T-{{ badge }}-{{ s.id.replace(/\D/g, '') }}</span>
        </div>

        <dl class="space-y-1.5 text-xs text-slate-600">
          <div class="flex justify-between"><dt>Items Subtotal:</dt><dd class="font-semibold text-slate-900">{{ formatMoney(totals.subtotal) }}</dd></div>
          <div v-if="totals.discount" class="flex justify-between"><dt>Comp ({{ s.discountPercent }}%):</dt><dd class="font-semibold text-rose-600">-{{ formatMoney(totals.discount) }}</dd></div>
          <div class="flex justify-between"><dt>Tax &amp; Service Fee:</dt><dd class="font-semibold text-slate-900">{{ formatMoney(totals.fees) }}</dd></div>
          <div v-if="paid > 0" class="flex justify-between"><dt>Paid so far:</dt><dd class="font-semibold text-emerald-700">-{{ formatMoney(paid) }}</dd></div>
        </dl>

        <div class="mt-3 flex items-end justify-between border-t border-slate-200 pt-3">
          <span class="text-xs font-semibold text-slate-800">{{ paid > 0 ? 'Balance Due:' : 'Total Due:' }}</span>
          <span class="text-3xl font-bold tracking-tight text-slate-900">{{ formatMoney(paid > 0 ? balance : totals.total) }}</span>
        </div>

        <div class="mt-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Add Tip</span>
          <span class="font-semibold normal-case tracking-normal text-slate-600">{{ tipChoice === 'custom' ? 'Custom' : tipChoice + '%' }} ({{ formatMoney(tip) }})</span>
        </div>
        <div class="mt-2 grid grid-cols-4 gap-1.5">
          <button
            v-for="t in [15, 18, 20, 'custom']"
            :key="t"
            type="button"
            class="rounded-lg px-1 py-2 text-xs font-semibold transition"
            :class="tipChoice === t ? 'bg-emerald-800 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'"
            @click="tipChoice = t"
          >
            {{ t === 'custom' ? 'Custom' : t + '%' }}
          </button>
        </div>
        <input v-if="tipChoice === 'custom'" v-model="customTip" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Tip amount ($)" aria-label="Custom tip" :class="[input, 'mt-2']" />

        <p class="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Payment Instrument</p>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button
            v-for="i in instruments"
            :key="i.key"
            type="button"
            class="flex items-center gap-2 rounded-lg px-3 py-3 text-left text-xs font-semibold leading-tight transition"
            :class="method === i.key ? 'bg-emerald-800 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'"
            @click="method = i.key"
          >
            <component :is="i.icon" :size="16" class="shrink-0" />
            {{ i.label }}
          </button>
        </div>

        <div class="flex-1 py-3">
          <div v-if="method === 'cash' && baseAmount > 0">
            <label for="tendered" class="mb-1 block text-[11px] font-semibold text-slate-600">Cash received (optional)</label>
            <input id="tendered" v-model="tendered" type="number" min="0" step="0.01" inputmode="decimal" :placeholder="chargeTotal.toFixed(2)" :class="input" />
            <p v-if="change !== null" class="mt-1.5 text-xs font-bold" :class="change >= 0 ? 'text-emerald-700' : 'text-rose-600'">
              {{ change >= 0 ? 'Change due' : 'Still owed' }}: {{ formatMoney(Math.abs(change)) }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="btn-3d-primary flex w-full items-center justify-between rounded-xl px-4 py-4 text-white disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="!canCharge"
          @click="charge"
        >
          <span class="flex items-center gap-3">
            <CircleCheck :size="20" />
            <span class="text-left text-sm font-semibold leading-tight">{{ balance <= 0 ? 'Paid in full' : 'Charge Total' }}</span>
          </span>
          <span v-if="balance > 0" class="text-xl font-bold">{{ formatMoney(chargeTotal) }}</span>
        </button>

        <div class="mt-2 grid grid-cols-2 gap-2">
          <button type="button" class="btn-3d-secondary flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-semibold text-slate-700" @click="printCheck">
            <Printer :size="15" /> Print Check
          </button>
          <button
            type="button"
            class="btn-3d-danger flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="store.busy.value || balance > 0.005 || s.lines.length === 0"
            :title="balance > 0.005 ? 'Collect the full balance first' : 'Settle and close this session'"
            @click="settle"
          >
            <CircleCheck :size="15" /> Settle &amp; Close
          </button>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <AddItemModal v-if="modal === 'add'" :session-id="s.id" @close="close" />

    <ModalDialog v-if="modal === 'discount'" title="Discount / comp" @close="close">
      <form class="space-y-4" @submit.prevent="saveDiscount">
        <div>
          <label for="disc" class="mb-1 block text-xs font-semibold text-slate-700">Discount (%)</label>
          <input id="disc" v-model="discountInput" type="number" min="0" max="100" :class="input" autofocus />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-3d-secondary rounded-lg px-4 py-2 text-xs font-semibold text-slate-700" @click="close">Cancel</button>
          <button type="submit" class="btn-3d-primary rounded-lg px-4 py-2 text-xs font-semibold text-white">Apply</button>
        </div>
      </form>
    </ModalDialog>

    <ModalDialog v-if="modal === 'move'" title="Move to another table" @close="close">
      <form class="space-y-4" @submit.prevent="saveMove">
        <div>
          <label for="tbl" class="mb-1 block text-xs font-semibold text-slate-700">Table name</label>
          <input id="tbl" v-model="tableInput" maxlength="24" :class="input" autofocus />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-3d-secondary rounded-lg px-4 py-2 text-xs font-semibold text-slate-700" @click="close">Cancel</button>
          <button type="submit" class="btn-3d-primary rounded-lg px-4 py-2 text-xs font-semibold text-white">Move</button>
        </div>
      </form>
    </ModalDialog>

    <ConfirmDialog
      v-if="modal === 'void'"
      title="Void session"
      :message="`Void ${s.table} (#${s.id}) and remove it from the floor? This cannot be undone.`"
      confirm-label="Void session"
      @cancel="close"
      @confirm="doVoid"
    />
  </section>
</template>
