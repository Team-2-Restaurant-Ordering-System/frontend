<script setup>
import { computed, onMounted, ref } from 'vue'
import { Search, RefreshCw } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { METHOD_LABELS } from '../../../composables/useBillingStore'
import { fetchPayments } from '../../../services/payment'
import { formatDateTime, formatMoney } from '../../../utils/format'

const search = ref('')
const methodFilter = ref('all')
const payments = ref([])
const loading = ref(false)
const error = ref('')

function extractPayments(response) {
  const root = response?.data ?? response

  if (Array.isArray(root)) return root
  if (Array.isArray(root?.data)) {
    return root.data
  }
    return []
}

function unwrapPaymentResponse(response) {
  return response?.data?.data ?? response?.data ?? response
}

async function loadPayments() {
  loading.value = true
  error.value = ''

  try {
    const response = await fetchPayments({ per_page: 100 })
    payments.value = extractPayments(response)
    .filter((payment) => payment.status === 'paid')
  } catch (err) {
    console.error('Failed to load payment history:', err)
    error.value = err?.message || 'Unable to load payment history.'
    payments.value = []
  } finally {
    loading.value = false
  }
}

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()

  return payments.value
    .map((payment) => {
      const order = payment.order ?? {}
      const session =
        payment.dining_session ??
        order.dining_session ??
        {}

      const table =
        session.table?.table_number ??
        session.table?.name ??
        payment.table?.table_number ??
        payment.table_number ??
        '—'

      const method = payment.payment_method ?? ''

      return {
        ...payment,
        key: payment.id,
        paymentId: payment.id,
        orderId: payment.order_id ?? order.id ?? '—',
        sessionId: payment.dining_session_id ?? session.id ?? '—',
        table,
        server:
          payment.user?.name ??
          payment.cashier?.name ??
          '—',
        method,
        paidAt: payment.paid_at ?? payment.created_at,
        amount: Number(payment.amount) || 0,
        tip: Number(payment.tip ?? 0) || 0,
      }
    })
    .filter(
      (payment) =>
        methodFilter.value === 'all' ||
        payment.method === methodFilter.value
    )
    .filter((payment) => {
      if (!q) return true

      return [
        payment.paymentId,
        payment.orderId,
        payment.sessionId,
        payment.table,
        payment.server,
      ].some((value) =>
        String(value).toLowerCase().includes(q)
      )
    })
    .sort(
      (a, b) =>
        new Date(b.paidAt || 0) - new Date(a.paidAt || 0)
    )
    })

    onMounted(loadPayments)
</script>

<template>
  <AdminLayout section="Operations" title="Payment History">
    <section class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Payment History
      </h1>
      <p class="mt-1 text-xs text-slate-500">
        Paid transactions retrieved from the backend.
      </p>
    </section>

    <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-xs text-slate-500">
            {{ rows.length }} payment(s)
          </p>
          <p v-if="loading" class="mt-1 text-xs text-emerald-700">
            Loading payments...
          </p>
          <p v-else class="mt-1 text-xs text-slate-500">
            Backend payment records
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row">
          <div class="relative w-full sm:w-60">
            <Search
              :size="15"
              class="absolute left-3 top-2.5 text-slate-400"
            />
            <input
              v-model="search"
              type="search"
              placeholder="Search payment, order, table..."
              class="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pl-9 pr-3 text-xs focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            v-model="methodFilter"
            aria-label="Filter by method"
            class="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs focus:border-emerald-700 focus:outline-none"
          >
            <option value="all">All methods</option>
            <option
              v-for="(label, key) in METHOD_LABELS"
              :key="key"
              :value="key"
            >
              {{ label }}
            </option>
          </select>

          <button
            type="button"
            :disabled="loading"
            class="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            @click="loadPayments"
          >
            <RefreshCw :size="13" />
            Refresh
          </button>
        </div>
      </div>

      <p
        v-if="error"
        class="border-b border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700"
      >
        {{ error }}
      </p>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-left text-xs">
          <thead class="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="py-3 pl-5 pr-3">Date</th>
              <th class="px-3 py-3">Payment</th>
              <th class="px-3 py-3">Order</th>
              <th class="px-3 py-3">Table</th>
              <th class="px-3 py-3">Method</th>
              <th class="px-3 py-3 text-right">Amount</th>
              <th class="py-3 pl-3 pr-5 text-right">Tip</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="p in rows"
              :key="p.key"
              class="hover:bg-slate-50/70"
            >
              <td class="whitespace-nowrap py-3.5 pl-5 pr-3 text-slate-700">
                {{ p.paidAt ? formatDateTime(p.paidAt) : '—' }}
              </td>

              <td class="px-3 font-semibold text-emerald-800">
                #{{ p.paymentId }}
              </td>

              <td class="px-3 text-slate-700">
                #{{ p.orderId }}
              </td>

              <td class="whitespace-nowrap px-3 text-slate-700">
                {{ p.table }}
              </td>

              <td class="whitespace-nowrap px-3 text-slate-700">
                {{ METHOD_LABELS[p.method] || p.method || '—' }}
              </td>

              <td class="whitespace-nowrap px-3 text-right font-bold text-slate-900">
                {{ formatMoney(p.amount) }}
              </td>

              <td class="whitespace-nowrap py-3 pl-3 pr-5 text-right text-slate-600">
                {{ formatMoney(p.tip) }}
              </td>
            </tr>

            <tr v-if="!loading && rows.length === 0">
              <td colspan="7" class="py-12 text-center text-slate-400">
                {{ error ? 'Could not load payments.' : 'No paid payments found.' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </AdminLayout>
</template>
