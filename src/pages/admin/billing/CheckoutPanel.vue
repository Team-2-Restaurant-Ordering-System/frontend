<script setup>
import { computed, ref, watch } from 'vue'
import { Banknote, CircleCheck, CreditCard, QrCode, Building2, Printer,} from '@lucide/vue'
import { useToast } from '../../../composables/useToast'
import { useNow } from '../../../composables/useNow'
import { formatMoney, formatTime, round2 } from '../../../utils/format'
import { createPayment, updatePaymentStatus,} from '../../../services/payment'
import { fetchDiningSession, closeDiningSession,} from '../../../services/restaurantService'

const props = defineProps({ session: { type: Object, required: true },})
const emit = defineEmits(['refresh'])
const toast = useToast()
const now = useNow()
const sessionData = ref(props.session)
const selectedOrderId = ref(null)
const method = ref('card')
const processing = ref(false)
const loading = ref(false)

const instruments = [
  { key: 'card', label: 'Card / Tap', icon: CreditCard },
  { key: 'cash', label: 'Cash', icon: Banknote },
  { key: 'qr', label: 'QR Code', icon: QrCode },
  { key: 'bank_transfer', label: 'Bank Transfer', icon: Building2 },
]


watch(
  () => props.session?.id,
  async (sessionId) => {
    selectedOrderId.value = null

    if (!sessionId) {
      sessionData.value = props.session
      return
    }

    sessionData.value = props.session
    await refreshSession()
  },
  { immediate: true },
)


const s = computed(() => sessionData.value)
const orders = computed(() =>  Array.isArray(s.value?.orders) ? s.value.orders : [],)
const tableLabel = computed(() => s.value?.table?.table_number || `Table ${s.value?.table_id ?? ''}`,)
const badge = computed(() => s.value?.table?.table_number || String(s.value?.table_id ?? '--'),)
const guestCount = computed(() => Number(s.value?.guest_count || 0))

const elapsed = computed(() => {
  const start = new Date(s.value?.started_at).getTime()
  if (!Number.isFinite(start)) return 0
  return Math.max(0, Math.floor((now.value - start) / 60000))
})

function paymentsOf(order) {
  return Array.isArray(order?.payments) ? order.payments : []
}

function paidAmount(order) {
  return round2(
    paymentsOf(order)
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0),
  )
}

function pendingPayment(order) {
   return paymentsOf(order).some(p => p.status === 'pending')
}

function orderTotal(order) {
  return Number(order?.total_amount || 0)
}

function orderBalance(order) {
  return Math.max(0, round2(orderTotal(order) - paidAmount(order)))
}

function orderStatus(order) {
  if (orderBalance(order) <= 0.005) return 'Paid'
  if (pendingPayment(order)) return 'Payment Pending'
  return 'Unpaid'
}

const selectedOrder = computed(() =>
  orders.value.find(o => String(o.id) === String(selectedOrderId.value)) || null,
)

const totalAmount = computed(() =>
  round2(orders.value.reduce((sum, order) => sum + orderTotal(order), 0)),
)

const totalPaid = computed(() =>
  round2(orders.value.reduce((sum, order) => sum + paidAmount(order), 0)),
)

const totalBalance = computed(() =>
  round2(orders.value.reduce((sum, order) => sum + orderBalance(order), 0)),
)

const hasPendingPayments = computed(() =>
  orders.value.some(pendingPayment),
)

const allOrdersPaid = computed(() =>
  orders.value.length > 0 &&
  orders.value.every(order => orderBalance(order) <= 0.005) &&
  !hasPendingPayments.value,
)

const selectedBalance = computed(() =>
  selectedOrder.value ? orderBalance(selectedOrder.value) : 0,
)

const locked = computed(() =>
  orders.value.some(order => paymentsOf(order).length > 0),
)

function selectOrder(order) {
  selectedOrderId.value = order.id
}


async function refreshSession() {
  const sessionId = sessionData.value?.id

  if (!sessionId) return

  loading.value = true

  try {
    const response = await fetchDiningSession(sessionId)

    console.log(
      '========== DINING SESSION DETAIL RESPONSE ==========',
      JSON.stringify(response.data, null, 2)
    )

    sessionData.value =
      response?.data?.data ?? response?.data ?? response

      console.table(
      (sessionData.value?.orders || []).map(order => ({
        id: order.id,
        order_number: order.order_number,
        session_id: order.session_id,
        status: order.status,
        total_amount: order.total_amount,
        items_count: order.items?.length ?? 0,
      }))
    )
    console.log('Current Session:', sessionData.value)
    console.log('Current Session Orders:', sessionData.value?.orders)

  } catch (error) {
    console.error(
      'Refresh Session Error:',
      error.response?.data || error
    )

    toast.show(error?.message || 'Unable to refresh session')
  } finally {
    loading.value = false
  }
}


async function charge() {
  const order = selectedOrder.value

  if (!order || processing.value) return

  const amount = orderBalance(order)

  if (amount <= 0.005) {
    toast.show('This order is already paid')
    return
  }

  if (pendingPayment(order)) {
    toast.show('This order already has a pending payment')
    return
  }

  processing.value = true

  try {
    // Step 1: Create payment (backend initially sets status = pending)
    const response = await createPayment({
      order_id: order.id,
      amount,
      payment_method: method.value,
      notes: `Payment for ${order.order_number}`,
    })

    const payment = response?.data?.data ?? response?.data ?? response
    const paymentId = payment?.id

    if (!paymentId) {
      throw new Error('Payment was created but its ID was not returned')
    }

    // Step 2: Mark payment as paid
    await updatePaymentStatus(paymentId, 'paid')

    toast.show(`Payment successful: ${formatMoney(amount)}`)

    await refreshSession()

    selectedOrderId.value = order.id
  } catch (error) {
    toast.show(
      error?.message ||
      'Payment could not be completed. Check payment history before retrying.',
    )

    // Refresh because a pending payment may already have been created.
    await refreshSession()
  } finally {
    processing.value = false
  }
}

async function settle() {
  if (!allOrdersPaid.value || processing.value) return

  processing.value = true

  try {
    await closeDiningSession(s.value.id)
    toast.show('Dining session closed successfully')
    emit('refresh')
  } catch (error) {
    toast.show(error?.message || 'Unable to close dining session')
  } finally {
    processing.value = false
  }
}

function printCheck() {
  toast.show('Printing is not connected to the backend yet')
}

const input =
  'w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm'
</script>



<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <!-- Header -->
    <div class="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
      <div class="flex items-center gap-3">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-800 text-base font-bold text-white">
          {{ badge }}
        </div>

        <div>
          <h2 class="text-xl font-bold text-slate-900">{{ tableLabel }}</h2>
          <p class="text-xs text-slate-500">
            Session #{{ s.id }} • {{ s.session_code }} •
            Seated {{ formatTime(s.started_at) }} ({{ elapsed }}m) •
            {{ guestCount }} Guests
          </p>
        </div>
      </div>

      <span class="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
        {{ s.status }}
      </span>
    </div>

    <div class="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <!-- LEFT: Orders -->
      <div class="min-w-0">
        <div class="mb-3 flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Orders ({{ orders.length }})
          </span>

          <span class="text-xs text-slate-500">
            {{ loading ? 'Refreshing...' : 'Backend data' }}
          </span>
        </div>

        <div v-if="!orders.length" class="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
          No orders found for this session.
        </div>

        <div v-for="order in orders" :key="order.id"
          class="mb-3 rounded-xl border p-3 transition"
          :class="String(selectedOrderId) === String(order.id)
            ? 'border-emerald-700 bg-emerald-50/50'
            : 'border-slate-200 bg-white'">

          <button type="button" class="flex w-full items-center justify-between gap-3 text-left"
            @click="selectOrder(order)">
            <div>
              <p class="text-sm font-bold text-slate-900">
                {{ order.order_number }}
              </p>
              <p class="mt-1 text-xs text-slate-500">
                Order #{{ order.id }} • {{ order.items?.length || 0 }} items
              </p>
            </div>

            <div class="text-right">
              <p class="text-sm font-bold text-slate-900">
                {{ formatMoney(orderTotal(order)) }}
              </p>
              <span class="text-[11px] font-semibold"
                :class="orderBalance(order) <= 0.005
                  ? 'text-emerald-700'
                  : pendingPayment(order)
                    ? 'text-amber-600'
                    : 'text-rose-600'">
                {{ orderStatus(order) }}
              </span>
            </div>
          </button>

          <div class="mt-3 border-t border-slate-100 pt-2">
            <div v-for="item in (order.items || [])"
              :key="item.id"
              class="flex justify-between gap-3 py-1 text-xs">
              <span class="text-slate-700">
                {{ item.quantity }} × {{ item.menu_item?.name || 'Menu item' }}
              </span>
              <span class="font-semibold text-slate-800">{{ formatMoney(item.subtotal ?? (Number(item.unit_price) * Number(item.quantity))) }}</span>
            </div>
          </div>

          <div class="mt-2 flex justify-between border-t border-slate-100 pt-2 text-xs">
            <span class="text-slate-500">Paid: {{ formatMoney(paidAmount(order)) }}</span>
            <span class="font-bold text-slate-900"> Remaining: {{ formatMoney(orderBalance(order)) }} </span>
          </div>

          <div v-if="pendingPayment(order)" class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            A pending payment exists. Do not create another payment until it is resolved.
          </div>
        </div>
      </div>

      <!-- RIGHT: Invoice and Payment -->
      <div class="flex flex-col rounded-xl bg-slate-50 p-4">
        <div class="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500"> Session Invoice Summary</div>

        <dl class="space-y-2 text-xs text-slate-600">
          <div class="flex justify-between">
            <dt>Orders Total:</dt>
            <dd class="font-semibold text-slate-900">{{ formatMoney(totalAmount) }}</dd>
          </div>

          <div class="flex justify-between">
            <dt>Paid:</dt>
            <dd class="font-semibold text-emerald-700">{{ formatMoney(totalPaid) }}</dd>
          </div>
        </dl>

        <div class="mt-3 flex items-end justify-between border-t border-slate-200 pt-3">
          <span class="text-xs font-semibold text-slate-800">Balance Due:</span>
          <span class="text-3xl font-bold tracking-tight text-slate-900"> {{ formatMoney(totalBalance) }}</span>
        </div>

        <div class="mt-5 border-t border-slate-200 pt-4">
          <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Selected Order</p>

          <div v-if="selectedOrder">
            <p class="text-sm font-bold text-slate-900"> {{ selectedOrder.order_number }} </p>
            <p class="mt-1 text-xs text-slate-500"> Amount due: {{ formatMoney(selectedBalance) }}</p>
          </div>

          <p v-else class="text-xs text-slate-400"> Select an order to continue payment.</p>
          </div>

        <p class="mt-5 text-[11px] font-bold uppercase tracking-wider text-slate-500">Payment Instrument </p>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button v-for="instrument in instruments" :key="instrument.key"
            type="button"
            class="flex items-center gap-2 rounded-lg px-3 py-3 text-left text-xs font-semibold transition"
            :class="method === instrument.key
              ? 'bg-emerald-800 text-white'
              : 'bg-white text-slate-700 hover:bg-slate-100'"
            @click="method = instrument.key">
            <component :is="instrument.icon" :size="16" />
            {{ instrument.label }}
          </button>
        </div>

        <div class="flex-1 py-4">
          <p class="text-[11px] text-slate-500"> Payment amount is calculated from the selected order's remaining balance. </p>
        </div>

        <button type="button"
          class="btn-3d-primary flex w-full items-center justify-between rounded-xl px-4 py-4 text-white disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="!selectedOrder || selectedBalance <= 0.005 || pendingPayment(selectedOrder) || processing"
          @click="charge">
          <span class="flex items-center gap-3">
            <CircleCheck :size="20" />
            <span class="text-sm font-semibold"> {{ processing ? 'Processing...' : 'Pay Selected Order' }} </span>
          </span>
          <span class="text-lg font-bold"> {{ formatMoney(selectedBalance) }} </span>
        </button>

        <button type="button"
          class="btn-3d-secondary mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold text-slate-700"
          @click="printCheck">
          <Printer :size="15" /> Print Check
        </button>

        <button type="button"
          class="btn-3d-danger mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="!allOrdersPaid || processing"
          :title="allOrdersPaid ? 'Close dining session' : 'Pay all orders first'"
          @click="settle">
          <CircleCheck :size="15" />
          {{ processing ? 'Processing...' : 'Settle & Close Session' }}
        </button>
      </div>
    </div>
  </section>
</template>
