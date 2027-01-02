<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeftRight,
  Banknote,
  Check,
  CircleCheck,
  CreditCard,
  Landmark,
  Minus,
  Percent,
  Plus,
  Printer,
  QrCode,
  ReceiptText,
  Split,
  Trash2,
  X,
} from '@lucide/vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import ConfirmDialog from '../../../components/admin/ConfirmDialog.vue'
import AddItemModal from './AddItemModal.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useAuth } from '../../../composables/useAuth'
import { useNow } from '../../../composables/useNow'
import { useSettings } from '../../../composables/useSettings'
import { useToast } from '../../../composables/useToast'
import { formatDuration, formatMoney, formatTime, round2 } from '../../../utils/format'

const props = defineProps({ session: { type: Object, required: true } })

const router = useRouter()
const store = useBillingStore()
const { hasAnyPermission } = useAuth()
const { taxRatePercent, defaultTipPercent } = useSettings()
const toast = useToast()
const now = useNow()

const canEditOrders = computed(() => hasAnyPermission('update_orders', 'create_orders'))
const canCancelOrders = computed(() => hasAnyPermission('cancel_orders', 'update_orders'))

const s = computed(() => props.session)
const totals = computed(() => store.totalsFor(s.value))
const paid = computed(() => store.paidFor(s.value))
const balance = computed(() => store.balanceFor(s.value))
const isSettledReady = computed(() => balance.value <= 0.005 && s.value.lines.length > 0)
const locked = computed(() => s.value.payments.length > 0)
const badge = computed(() => store.tableNumber(s.value))
const elapsed = computed(() => formatDuration(store.minutesSince(s.value.seatedAt, now.value)))

// ---- bill division ----
const mode = ref('single') // 'single' | 'even' | 'item'
const selected = ref([])
const remainingShares = computed(() => Math.max(1, s.value.guests - s.value.payments.filter((p) => p.kind === 'share').length))
const modeLabel = computed(() => ({ single: 'Full Bill', even: 'Even Split', item: 'Select Items' })[mode.value])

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
const tipChoices = computed(() => {
  const presetSet = new Set([0, 15, defaultTipPercent.value, 20].filter((v) => Number.isFinite(v) && v >= 0 && v <= 50))
  return [...Array.from(presetSet).sort((a, b) => a - b), 'custom']
})
const tipChoice = ref(0) // 0 | preset% | 'custom'
const customTip = ref('')
const tip = computed(() =>
  tipChoice.value === 'custom'
    ? round2(Math.max(0, Number(customTip.value) || 0))
    : round2((baseAmount.value * tipChoice.value) / 100),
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

watch(
  () => s.value.id,
  () => {
    mode.value = 'single'
    selected.value = []
    tipChoice.value = 0
    customTip.value = ''
    method.value = 'card'
    tendered.value = ''
  },
)

function fillExactCash() {
  tendered.value = chargeTotal.value.toFixed(2)
}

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
  toast.show(`Charged ${formatMoney(p.amount + p.tip)} · ${instruments.find((i) => i.key === p.method)?.label || p.method}`)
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

const input = 'w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] focus:border-[#1D4D3E] focus:outline-none'
</script>

<template>
  <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-sm">
    <!-- Clean Table Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE7D4] bg-[#FAF7EE] px-5 py-4">
      <div class="flex items-center gap-3.5">
        <div class="grid size-12 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] font-display text-base font-extrabold text-[#F2C94C]">
          {{ badge }}
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-xl font-extrabold text-[#1D4D3E]">{{ s.table }}</h2>
            <span class="rounded-full border border-[#DFD7C1] bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5A6B62]">
              #{{ s.id }}
            </span>
          </div>
          <p class="mt-0.5 text-xs text-[#5A6B62]">
            {{ s.server }} · Seated {{ formatTime(s.seatedAt) }} ({{ elapsed }}) · {{ s.guests }} Guest{{ s.guests === 1 ? '' : 's' }}
          </p>
        </div>
      </div>

      <!-- Readable Action Buttons -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-if="canEditOrders"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4D3E] transition hover:bg-[#EFEAD8]"
          @click="openMove"
        >
          <ArrowLeftRight :size="13" /> Move
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4D3E] transition hover:bg-[#EFEAD8]"
          @click="openDiscount"
        >
          <Percent :size="13" /> Discount
        </button>
        <button
          v-if="canCancelOrders && !locked"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          @click="openVoid"
        >
          <Trash2 :size="13" /> Void
        </button>
      </div>
    </div>

    <div class="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_295px] 2xl:grid-cols-[minmax(0,1fr)_320px]">
      <!-- LEFT: Ordered Items, Bill Splitting & Discount -->
      <div class="min-w-0 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-extrabold text-[#1D4D3E]">Ordered Items ({{ s.lines.length }})</h3>
            <p class="text-[11px] text-[#5A6B62]">Adjust qty or add dishes before payment.</p>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-2">
            <button
              v-if="s.phase === 'dining'"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] px-3 py-1.5 text-xs font-bold text-[#1D4D3E] transition hover:bg-[#F2C94C]/35"
              @click="store.requestBill(s.id)"
            >
              <ReceiptText :size="13" /> Request Bill
            </button>
            <button
              v-if="s.phase !== 'closed' && canEditOrders"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4D3E] px-3 py-1.5 text-xs font-bold text-[#FAF7EE] transition hover:bg-[#14372C]"
              @click="openAdd"
            >
              <Plus :size="13" /> Add Item
            </button>
          </div>
        </div>

        <!-- Clean Line Items Table (Zero horizontal overflow, zero price collision) -->
        <div class="overflow-hidden rounded-2xl border border-[#DFD7C1] bg-white">
          <table class="w-full text-left">
            <thead>
              <tr class="border-b border-[#EDE7D4] bg-[#FAF7EE] text-[10px] font-bold uppercase tracking-wider text-[#1D4D3E]">
                <th v-if="mode === 'item'" class="w-9 px-2.5 py-3 text-center">Pick</th>
                <th class="w-24 px-3 py-3">Qty</th>
                <th class="px-3 py-3">Item &amp; Unit Price</th>
                <th class="w-20 px-3 py-3 text-right">Total</th>
                <th v-if="!locked" class="w-9 px-1.5 py-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#EDE7D4]">
              <tr
                v-for="(l, i) in s.lines"
                :key="l.name + i"
                class="transition hover:bg-[#FAF7EE]/80"
                :class="l.paid ? 'opacity-50' : ''"
              >
                <td v-if="mode === 'item'" class="px-2.5 py-3 text-center">
                  <input
                    type="checkbox"
                    class="size-4 accent-[#1D4D3E]"
                    :disabled="l.paid"
                    :checked="selected.includes(i)"
                    :aria-label="`Select ${l.name}`"
                    @change="toggleLine(i)"
                  />
                </td>

                <td class="px-3 py-3">
                  <div class="inline-flex items-center gap-0.5 rounded-lg border border-[#DFD7C1] bg-[#FAF7EE] p-0.5">
                    <button
                      v-if="!locked && canEditOrders"
                      type="button"
                      class="grid size-6 place-items-center rounded-md text-[#1D4D3E] hover:bg-white"
                      :aria-label="`Decrease ${l.name}`"
                      @click="store.changeQty(s.id, i, -1)"
                    >
                      <Minus :size="11" />
                    </button>
                    <span class="min-w-[20px] text-center text-xs font-extrabold text-[#1D4D3E] tabular-nums">{{ l.qty }}</span>
                    <button
                      v-if="!locked && canEditOrders"
                      type="button"
                      class="grid size-6 place-items-center rounded-md text-[#1D4D3E] hover:bg-white"
                      :aria-label="`Increase ${l.name}`"
                      @click="store.changeQty(s.id, i, 1)"
                    >
                      <Plus :size="11" />
                    </button>
                  </div>
                </td>

                <td class="min-w-0 px-3 py-3">
                  <p class="text-sm font-bold leading-snug text-[#1D4D3E]">{{ l.name }}</p>
                  <p class="mt-0.5 text-[11px] font-medium text-[#5A6B62] tabular-nums">
                    {{ formatMoney(l.price) }} each
                    <span v-if="l.note"> · {{ l.note }}</span>
                  </p>
                  <span v-if="l.paid" class="mt-1 inline-block rounded-full bg-[#F2C94C]/45 px-2 py-0.5 text-[10px] font-bold text-[#1D4D3E]">
                    Paid
                  </span>
                </td>

                <td class="whitespace-nowrap px-3 py-3 text-right text-sm font-extrabold text-[#1D4D3E] tabular-nums">
                  {{ formatMoney(l.price * l.qty) }}
                </td>

                <td v-if="!locked && canEditOrders" class="px-1.5 py-3 text-center">
                  <button
                    type="button"
                    class="grid size-7 place-items-center rounded-lg text-[#8A948D] transition hover:bg-rose-50 hover:text-rose-600"
                    :aria-label="`Remove ${l.name}`"
                    @click="store.removeLine(s.id, i)"
                  >
                    <X :size="14" />
                  </button>
                </td>
              </tr>

              <tr v-if="s.lines.length === 0">
                <td colspan="5" class="py-12 text-center text-xs text-[#6B7A72]">
                  No items ordered yet. Click <strong class="text-[#1D4D3E]">+ Add Item</strong> above to begin.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Easy Split Bill Mode -->
        <div class="rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] p-4">
          <div class="mb-2.5 flex items-center justify-between text-xs">
            <span class="inline-flex items-center gap-1.5 font-bold text-[#1D4D3E]">
              <Split :size="14" /> Split Payment Mode
            </span>
            <span class="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5A6B62]">{{ modeLabel }}</span>
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              class="whitespace-nowrap rounded-xl border px-2 py-2 text-[11px] font-bold transition"
              :class="mode === 'single' ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#FAF7EE]' : 'border-[#DFD7C1] bg-white text-[#1D4D3E] hover:bg-[#EFEAD8]'"
              @click="mode = 'single'"
            >
              Full Bill
            </button>
            <button
              type="button"
              class="whitespace-nowrap rounded-xl border px-2 py-2 text-[11px] font-bold transition"
              :class="mode === 'even' ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#FAF7EE]' : 'border-[#DFD7C1] bg-white text-[#1D4D3E] hover:bg-[#EFEAD8]'"
              @click="mode = 'even'"
            >
              Split ({{ remainingShares }})
            </button>
            <button
              type="button"
              class="whitespace-nowrap rounded-xl border px-2 py-2 text-[11px] font-bold transition"
              :class="mode === 'item' ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#FAF7EE]' : 'border-[#DFD7C1] bg-white text-[#1D4D3E] hover:bg-[#EFEAD8]'"
              @click="mode = 'item'"
            >
              By Item
            </button>
          </div>
          <p v-if="mode === 'item' && !selected.length && balance > 0" class="mt-2.5 text-[11px] font-medium text-[#5A6B62]">
            Check the boxes next to the dishes this guest is paying for.
          </p>
          <p v-else-if="mode === 'even' && balance > 0" class="mt-2.5 text-[11px] font-medium text-[#5A6B62]">
            Equal share per guest: <strong class="text-[#1D4D3E]">{{ formatMoney(store.evenAmount(s)) }}</strong> before tip.
          </p>
        </div>

        <!-- Discount Row -->
        <div class="flex items-center justify-between gap-3 rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-3 text-xs">
          <div>
            <p class="font-bold text-[#1D4D3E]">
              Discount: {{ s.discountPercent ? `${s.discountPercent}% applied` : 'None' }}
            </p>
            <p class="text-[11px] text-[#5A6B62]">Optional promotional or manager comp discount.</p>
          </div>
          <button
            type="button"
            class="btn-3d-secondary shrink-0"
            @click="openDiscount"
          >
            {{ s.discountPercent ? 'Edit Discount' : 'Add Discount' }}
          </button>
        </div>
      </div>

      <!-- RIGHT: Checkout Payment Terminal -->
      <div class="flex flex-col rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] p-5">
        <div class="mb-3 flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider text-[#1D4D3E]">Payment Summary</span>
          <span class="rounded-full bg-[#F2C94C]/55 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4D3E]">
            Table {{ badge }}
          </span>
        </div>

        <!-- Subtotal / Balance Card -->
        <div class="rounded-xl border border-[#DFD7C1] bg-white p-3.5">
          <dl class="space-y-1.5 text-xs text-[#5A6B62]">
            <div class="flex justify-between"><dt>Subtotal</dt><dd class="font-semibold text-[#1D4D3E] tabular-nums">{{ formatMoney(totals.subtotal) }}</dd></div>
            <div v-if="totals.discount" class="flex justify-between"><dt>Discount ({{ s.discountPercent }}%)</dt><dd class="font-semibold text-rose-600 tabular-nums">-{{ formatMoney(totals.discount) }}</dd></div>
            <div class="flex justify-between"><dt>Est. Tax ({{ taxRatePercent }}%)</dt><dd class="font-semibold text-[#1D4D3E] tabular-nums">{{ formatMoney(totals.tax) }}</dd></div>
            <div v-if="paid > 0" class="flex justify-between"><dt>Paid So Far</dt><dd class="font-semibold text-[#1D4D3E] tabular-nums">-{{ formatMoney(paid) }}</dd></div>
          </dl>

          <div class="mt-3 flex items-baseline justify-between border-t border-[#EDE7D4] pt-2.5">
            <span class="text-xs font-bold text-[#1D4D3E]">{{ paid > 0 ? 'Remaining Balance' : 'Balance Due' }}</span>
            <span class="font-display text-2xl font-extrabold text-[#1D4D3E] tabular-nums">
              {{ formatMoney(paid > 0 ? balance : totals.total) }}
            </span>
          </div>
        </div>

        <!-- Tip Selector (Including 0% No Tip!) -->
        <div class="mt-4">
          <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">
            <span>Tip</span>
            <span class="normal-case tracking-normal text-[#1D4D3E]">
              {{ tipChoice === 0 ? 'No tip' : tipChoice === 'custom' ? 'Custom' : `${tipChoice}%` }} ({{ formatMoney(tip) }})
            </span>
          </div>
          <div class="mt-2 grid grid-cols-5 gap-1.5">
            <button
              v-for="t in tipChoices"
              :key="t"
              type="button"
              class="rounded-lg border py-2 text-[11px] font-bold transition"
              :class="
                tipChoice === t
                  ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#F2C94C]'
                  : 'border-[#DFD7C1] bg-white text-[#1D4D3E] hover:bg-[#EFEAD8]'
              "
              @click="tipChoice = t"
            >
              {{ t === 0 ? '0%' : t === 'custom' ? 'Other' : `${t}%` }}
            </button>
          </div>
          <input
            v-if="tipChoice === 'custom'"
            v-model="customTip"
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            placeholder="Custom tip amount ($)"
            aria-label="Custom tip"
            :class="[input, 'mt-2']"
          />
        </div>

        <!-- Payment Method Grid -->
        <div class="mt-4">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Payment Method</p>
          <div class="mt-2 grid grid-cols-2 gap-2">
            <button
              v-for="i in instruments"
              :key="i.key"
              type="button"
              class="flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition"
              :class="
                method === i.key
                  ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#FAF7EE] shadow-2xs'
                  : 'border-[#DFD7C1] bg-white text-[#1D4D3E] hover:bg-[#EFEAD8]'
              "
              @click="method = i.key"
            >
              <span class="flex items-center gap-2">
                <component :is="i.icon" :size="15" :class="method === i.key ? 'text-[#F2C94C]' : ''" />
                <span>{{ i.label }}</span>
              </span>
              <Check v-if="method === i.key" :size="13" class="text-[#F2C94C]" />
            </button>
          </div>
        </div>

        <!-- Cash Received Calculator -->
        <div class="flex-1 py-3">
          <div v-if="method === 'cash' && baseAmount > 0" class="rounded-xl border border-[#DFD7C1] bg-white p-3">
            <div class="mb-1.5 flex items-center justify-between">
              <label for="tendered" class="text-[11px] font-bold text-[#1D4D3E]">Cash Received</label>
              <button type="button" class="text-[11px] font-bold text-[#1D4D3E] underline" @click="fillExactCash">
                Exact {{ formatMoney(chargeTotal) }}
              </button>
            </div>
            <input
              id="tendered"
              v-model="tendered"
              type="number"
              min="0"
              step="0.01"
              inputmode="decimal"
              :placeholder="chargeTotal.toFixed(2)"
              :class="input"
            />
            <p v-if="change !== null" class="mt-1.5 text-xs font-bold" :class="change >= 0 ? 'text-[#1D4D3E]' : 'text-rose-600'">
              {{ change >= 0 ? 'Change Due' : 'Still Owed' }}: {{ formatMoney(Math.abs(change)) }}
            </p>
          </div>
        </div>

        <!-- Clear Step-by-Step Primary Action -->
        <div class="space-y-2 pt-1">
          <button
            v-if="isSettledReady"
            type="button"
            class="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2C94C] px-4 py-3.5 text-sm font-extrabold text-[#1D4D3E] shadow-sm transition hover:bg-[#eab92e] disabled:opacity-50"
            :disabled="store.busy.value"
            @click="settle"
          >
            <CircleCheck :size="18" />
            <span>Close Table &amp; View Receipt</span>
          </button>

          <button
            v-else
            type="button"
            class="btn-3d-primary flex w-full items-center justify-between !px-4 !py-3.5"
            :disabled="!canCharge"
            @click="charge"
          >
            <span class="flex items-center gap-2 text-sm font-bold">
              <CircleCheck :size="18" class="text-[#F2C94C]" />
              <span>{{ baseAmount <= 0 ? 'Select items to charge' : 'Collect Payment' }}</span>
            </span>
            <span v-if="baseAmount > 0" class="rounded-lg bg-[#F2C94C] px-2.5 py-0.5 text-sm font-extrabold text-[#1D4D3E] tabular-nums">
              {{ formatMoney(chargeTotal) }}
            </span>
          </button>

          <button
            type="button"
            class="btn-3d-secondary flex w-full items-center justify-center gap-2 !py-2.5"
            @click="printCheck"
          >
            <Printer :size="14" /> Print Guest Check
          </button>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <AddItemModal v-if="modal === 'add'" :session-id="s.id" @close="close" />

    <ModalDialog v-if="modal === 'discount'" title="Apply discount" @close="close">
      <form class="space-y-4" @submit.prevent="saveDiscount">
        <div>
          <label for="disc" class="mb-1 block text-xs font-bold text-[#1D4D3E]">Discount (%)</label>
          <input id="disc" v-model="discountInput" type="number" min="0" max="100" :class="input" autofocus />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-3d-secondary" @click="close">Cancel</button>
          <button type="submit" class="btn-3d-primary">Apply Discount</button>
        </div>
      </form>
    </ModalDialog>

    <ModalDialog v-if="modal === 'move'" title="Move to another table" @close="close">
      <form class="space-y-4" @submit.prevent="saveMove">
        <div>
          <label for="tbl" class="mb-1 block text-xs font-bold text-[#1D4D3E]">Target table name</label>
          <input id="tbl" v-model="tableInput" maxlength="24" :class="input" autofocus />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-3d-secondary" @click="close">Cancel</button>
          <button type="submit" class="btn-3d-primary">Move Table</button>
        </div>
      </form>
    </ModalDialog>

    <ConfirmDialog
      v-if="modal === 'void'"
      title="Void dining check"
      :message="`Void ${s.table} (#${s.id}) and remove it from the active floor? This cannot be undone.`"
      confirm-label="Void Check"
      @cancel="close"
      @confirm="doVoid"
    />
  </section>
</template>
