
<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, CircleCheck, Plus, Printer } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { fetchPayment } from '../../../services/payment'
import { formatDateTime, formatMoney } from '../../../utils/format'

const route = useRoute()

const payment = ref(null)
const loading = ref(false)
const error = ref('')

function extractPayment(response) {
  const payload = response?.data ?? response
  return payload?.data?.data ?? payload?.data ?? payload
}

function getMethodLabel(method) {
  const labels = {
    card: 'Card / Tap',
    cash: 'Cash',
    qr: 'QR / Mobile',
    bank_transfer: 'Bank Transfer',
  }

  return labels[method] ?? method ?? 'N/A'
}

const order = computed(() => payment.value?.order ?? {})
const session = computed(() => payment.value?.dining_session ?? {})
const table = computed(() => session.value?.table ?? {})
const items = computed(() => order.value?.items ?? [])

const subtotal = computed(() =>
  items.value.reduce(
    (sum, item) => sum + Number(item.subtotal ?? 0),
    0
  )
)

const totalPaid = computed(() =>
  Number(payment.value?.amount ?? 0)
)

const printReceipt = () => window.print()

async function loadPayment(id) {
  loading.value = true
  error.value = ''
  payment.value = null

  try {
    const response = await fetchPayment(id)
    const result = extractPayment(response)

    if (!result || !result.id) {
      throw new Error('Payment record not found.')
    }

    payment.value = result
  } catch (err) {
    console.error('Failed to load receipt:', err)

    error.value =
      err?.response?.data?.message ??
      err?.message ??
      'Unable to load receipt.'
  } finally {
    loading.value = false
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (id) loadPayment(id)
  },
  { immediate: true }
)
</script>

<template>
  <AdminLayout section="Operations" title="Receipt">

    <div v-if="loading" class="py-16 text-center text-sm text-slate-500">
      Loading receipt...
    </div>

    <div v-else-if="error" class="mx-auto max-w-md py-12 text-center">
      <p class="text-sm font-semibold text-red-600">{{ error }}</p>

      <router-link
        to="/admin/billing/receipts"
        class="mt-4 inline-block text-xs font-semibold text-emerald-800 hover:underline"
      >
        Back to Receipt History
      </router-link>
    </div>

    <template v-else-if="payment">
      <div class="mx-auto max-w-md">

        <div class="mb-5 flex items-center justify-between print:hidden">
          <router-link
            to="/admin/billing"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-800">
            <ArrowLeft :size="14" />
            Back to Billing &amp; Checkout
          </router-link>

          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <CircleCheck :size="13" />
            {{ payment.status === 'paid' ? 'Payment complete' : payment.status }}
          </span>
        </div>

        <article
          class="rounded-2xl border border-slate-200/90 bg-white p-6 font-mono text-xs text-slate-800 shadow-sm print:rounded-none print:border-0 print:shadow-none">
          <header class="text-center">
            <h1 class="font-sans text-lg font-bold tracking-tight text-slate-900">
              CulinaryOS
            </h1>
            <p class="text-slate-500">Restaurant Ordering System</p>
          </header>

          <hr class="my-4 border-dashed border-slate-300" />

          <dl class="space-y-1">

            <div class="flex justify-between">
              <dt class="text-slate-500">Receipt / Payment</dt>
              <dd class="font-bold">#{{ payment.id }}</dd>
            </div>

            <div class="flex justify-between">
              <dt class="text-slate-500">Order</dt>
              <dd class="font-bold">
                {{ order.order_number ?? `#${payment.order_id}` }}
              </dd>
            </div>

            <div v-if="payment.dining_session_id" class="flex justify-between">
              <dt class="text-slate-500">Session</dt>
              <dd>#{{ payment.dining_session_id }}</dd>
            </div>

            <div class="flex justify-between">
              <dt class="text-slate-500">Session Code</dt>
              <dd>{{ session.session_code ?? 'N/A' }}</dd>
            </div>

            <div class="flex justify-between">
              <dt class="text-slate-500">Table</dt>
              <dd>
                {{ table.table_number ?? 'N/A' }}
                <template v-if="session.guest_count">
                  · {{ session.guest_count }} guest(s)
                </template>
              </dd>
            </div>

            <div class="flex justify-between">
              <dt class="text-slate-500">Cashier</dt>
              <dd>{{ payment.user?.name ?? 'N/A' }}</dd>
            </div>

            <div class="flex justify-between">
              <dt class="text-slate-500">Date</dt>
              <dd>
                {{ formatDateTime(payment.paid_at ?? payment.created_at) }}
              </dd>
            </div>

          </dl>

          <hr class="my-4 border-dashed border-slate-300" />
          <p class="mb-2 font-bold text-slate-900">ORDER ITEMS</p>
          <ul v-if="items.length" class="space-y-2">
            <li
              v-for="item in items"
              :key="item.id"
              class="flex justify-between gap-3">
              <div>
                <p>{{ item.quantity }}× {{ item.menu_item?.name ?? 'Menu item' }}</p>
                <p class="text-[10px] text-slate-500">
                  {{ formatMoney(item.unit_price) }} each
                </p>
              </div>

              <span class="shrink-0">
                {{ formatMoney(item.subtotal) }}
              </span>
            </li>
          </ul>

          <p v-else class="py-3 text-center text-slate-400">
            No order item details available.
          </p>

          <hr class="my-4 border-dashed border-slate-300" />

          <!-- Payment totals -->
          <div class="space-y-2">

            <div class="flex justify-between">
              <span>Items subtotal</span>
              <span>{{ formatMoney(subtotal) }}</span>
            </div>

            <div class="flex justify-between pt-2 text-base font-bold">
              <span>TOTAL PAID</span>
              <span>{{ formatMoney(totalPaid) }}</span>
            </div>

          </div>

          <hr class="my-4 border-dashed border-slate-300" />

          <!-- Payment method -->
          <div class="space-y-1">
            <p class="text-slate-500">
              Paid by {{ getMethodLabel(payment.payment_method) }}
            </p>

            <div class="flex justify-between">
              <span>Payment #{{ payment.id }}</span>
              <span>{{ formatMoney(totalPaid) }}</span>
            </div>

            <div v-if="payment.transaction_ref" class="flex justify-between">
              <span>Transaction Ref</span>
              <span>{{ payment.transaction_ref }}</span>
            </div>
          </div>

          <p v-if="payment.notes" class="mt-4 text-slate-500">
            Note: {{ payment.notes }}
          </p>

          <p class="mt-5 text-center text-slate-500">
            Thank you for dining with us!
          </p>

        </article>

        <!-- Actions -->
        <div class="mt-4 flex gap-3 print:hidden">

          <button
            type="button"
            class="btn-3d-secondary inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700"
            @click="printReceipt">
            <Printer :size="15" />
            Print
          </button>

          <router-link
            to="/admin/billing"
            class="btn-3d-primary inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white">
            <Plus :size="15" />
            Next check
          </router-link>
        </div>
      </div>
    </template>
  </AdminLayout>
</template>
