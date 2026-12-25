
<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { METHOD_LABELS } from '../../../composables/useBillingStore.js'
import { fetchPayments } from '../../../services/payment.js'
import { formatMoney, round2 } from '../../../utils/format.js'

const payments = ref([])
const loading = ref(false)
const error = ref('')

function extractPayments(response) {
  const payload = response?.data ?? response
  const rows = payload?.data?.data ?? payload?.data ?? payload
  return Array.isArray(rows) ? rows : []
}

async function loadPayments() {
  loading.value = true
  error.value = ''
  try {
    const response = await fetchPayments({ per_page: 100 })
    payments.value = extractPayments(response).filter(
      (payment) => payment.status === 'paid'
    )
  } catch (err) {
    console.error('Failed to load settlement history:', err)

    error.value =
      err?.response?.data?.message ||
      err?.message ||
      'Unable to load settlement history.'

    payments.value = []
  } finally {
    loading.value = false
  }
}
const summary = computed(() => {
  const rows = Object.entries(METHOD_LABELS).map(([key, label]) => {
    const pays = payments.value.filter(
      (payment) => payment.payment_method === key
    )

    const amount = round2(
      pays.reduce((sum, payment) => {
        return sum + (Number(payment.amount) || 0)
      }, 0)
    )
    const tips = 0

    return { key, label, count: pays.length,amount,tips,total: round2(amount + tips),
    }
  })

  const sum = (key) =>
    round2(rows.reduce((total, row) => total + row[key], 0))

  return {
    rows,
    count: rows.reduce((total, row) => total + row.count, 0),
    amount: sum('amount'),
    tips: sum('tips'),
    total: sum('total'),
  }
})

const settledChecks = computed(() => {
  return new Set(
    payments.value.map((payment) => payment.order_id)
  ).size
})

onMounted(loadPayments)
</script>

<template>
  <AdminLayout section="Operations" title="Settlement History">
    <section class="mb-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Settlement History
          </h1>

          <p class="mt-1 text-xs text-slate-500">
            Totals by payment instrument from backend paid payments.
          </p>
        </div>

        <button
          type="button"
          @click="loadPayments"
          :disabled="loading"
          class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
          {{ loading ? 'Refreshing...' : 'Refresh' }}
        </button>
      </div>
    </section>

    <!-- Loading -->
    <div
      v-if="loading && payments.length === 0"
      class="mb-6 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
    >
      Loading settlement history...
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      class="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <template v-else>
      <!-- Summary cards -->
      <section class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Settled checks
          </p>

          <p class="mt-2 text-3xl font-bold text-slate-900">
            {{ settledChecks }}
          </p>
        </div>

        <div class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Tips collected
          </p>

          <p class="mt-2 text-3xl font-bold text-slate-900">
            {{ formatMoney(summary.tips) }}
          </p>
        </div>

        <div class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total collected
          </p>

          <p class="mt-2 text-3xl font-bold text-emerald-800">
            {{ formatMoney(summary.total) }}
          </p>
        </div>
      </section>

      <!-- Settlement table -->
      <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[560px] text-left text-xs">
            <thead class="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th class="py-3 pl-5 pr-3">Instrument</th>
                <th class="px-3 py-3 text-right">Payments</th>
                <th class="px-3 py-3 text-right">Amount</th>
                <th class="px-3 py-3 text-right">Tips</th>
                <th class="py-3 pl-3 pr-5 text-right">Total</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="row in summary.rows"
                :key="row.key"
              >
                <td class="py-3.5 pl-5 pr-3 font-semibold text-slate-800">
                  {{ row.label }}
                </td>

                <td class="px-3 text-right text-slate-600">
                  {{ row.count }}
                </td>

                <td class="px-3 text-right text-slate-600">
                  {{ formatMoney(row.amount) }}
                </td>

                <td class="px-3 text-right text-slate-600">
                  {{ formatMoney(row.tips) }}
                </td>

                <td class="py-3 pl-3 pr-5 text-right font-bold text-slate-900">
                  {{ formatMoney(row.total) }}
                </td>
              </tr>

              <tr v-if="summary.count === 0">
                <td
                  colspan="5"
                  class="px-5 py-10 text-center text-slate-500"
                >
                  No paid payments found.
                </td>
              </tr>
            </tbody>

            <tfoot class="border-t border-slate-200 bg-slate-50/70 font-bold text-slate-900">
              <tr>
                <td class="py-3.5 pl-5 pr-3">
                  All instruments
                </td>

                <td class="px-3 text-right">
                  {{ summary.count }}
                </td>

                <td class="px-3 text-right">
                  {{ formatMoney(summary.amount) }}
                </td>

                <td class="px-3 text-right">
                  {{ formatMoney(summary.tips) }}
                </td>

                <td class="py-3 pl-3 pr-5 text-right">
                  {{ formatMoney(summary.total) }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <p class="mt-3 text-xs text-slate-400">
        Settlement totals are calculated from paid payment records.
        Tips are shown as $0.00 because the current API does not provide tip amounts.
      </p>
    </template>
  </AdminLayout>
</template>
