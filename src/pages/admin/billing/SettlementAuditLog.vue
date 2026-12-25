
<script setup>
import { computed, onMounted, ref } from 'vue'
import { ReceiptText, RefreshCw } from '@lucide/vue'
import { fetchPayments } from '../../../services/payment.js'
import { METHOD_LABELS } from '../../../composables/useBillingStore.js'
import { formatMoney, formatTime, round2 } from '../../../utils/format.js'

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

    payments.value = extractPayments(response)
      .filter((payment) => payment.status === 'paid')
      .sort((a, b) => {
        return new Date(b.paid_at || 0) - new Date(a.paid_at || 0)
      })
  } catch (err) {
    console.error('Failed to load settlement audit log:', err)

    error.value =
      err?.response?.data?.message ||
      err?.message ||
      'Unable to load settlement history.'

    payments.value = []
  } finally {
    loading.value = false
  }
}

function getSubtotal(payment) {
  const items = payment.order?.items

  if (!Array.isArray(items) || items.length === 0) {
    return Number(payment.amount) || 0
  }

  return round2(
    items.reduce((sum, item) => {
      return sum + (Number(item.subtotal) || 0)
    }, 0)
  )
}

function getMethodLabel(method) {
  return METHOD_LABELS[method] || method || 'Unknown'
}

const rows = computed(() => {
  return payments.value.slice(0, 5).map((payment) => {
    const session = payment.dining_session
    const table = session?.table

    return {
      id: payment.id,
      paidAt: payment.paid_at,
      table:
        table?.table_number ||
        table?.name ||
        'N/A',
      server: payment.user?.name || 'N/A',
      methodLabel: getMethodLabel(payment.payment_method),
      subtotal: getSubtotal(payment),
      tip: 0,
      grandTotal: Number(payment.amount) || 0,
    }
  })
})

onMounted(loadPayments)
</script>

<template>
  <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
    <div class="mb-4 flex items-start justify-between gap-3">
      <div class="flex items-start gap-3">
        <ReceiptText :size="22" class="mt-0.5 text-slate-700" />

        <div>
          <h2 class="text-base font-bold text-slate-900">
            Recent Settlement Audit Log
          </h2>

          <p class="text-xs text-slate-500">
            Last 5 paid payments from backend
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
        <span v-if="loading">Syncing...</span>
        <span v-else>Live sync active</span>

        <button
          type="button"
          class="grid size-7 place-items-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Refresh"
          :disabled="loading"
          @click="loadPayments">
          <RefreshCw :size="13" :class="{ 'animate-spin': loading }" />
        </button>
      </div>
    </div>
    <div
      v-if="error"
      class="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700" >
      {{ error }}
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[760px] text-left text-xs">
        <thead class="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <tr class="border-b border-slate-100">
            <th class="py-2.5 pr-3">Time</th>
            <th class="px-3 py-2.5">Receipt</th>
            <th class="px-3 py-2.5">Table</th>
            <th class="px-3 py-2.5">Server</th>
            <th class="px-3 py-2.5">Payment</th>
            <th class="px-3 py-2.5 text-right">Subtotal</th>
            <th class="px-3 py-2.5 text-right">Tip</th>
            <th class="px-3 py-2.5 text-right">Total</th>
            <th class="py-2.5 pl-3 text-center">Action</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100">
          <tr
            v-for="r in rows"
            :key="r.id"
            class="hover:bg-slate-50/70">
            <td class="whitespace-nowrap py-3.5 pr-3 text-slate-800">
              {{ r.paidAt ? formatTime(r.paidAt) : 'N/A' }}
            </td>

            <td class="whitespace-nowrap px-3 text-slate-700">
              #{{ r.id }}
            </td>

            <td class="whitespace-nowrap px-3 text-slate-700">
              {{ r.table }}
            </td>

            <td class="whitespace-nowrap px-3 text-slate-500">
              {{ r.server }}
            </td>

            <td class="whitespace-nowrap px-3 text-slate-700">
              {{ r.methodLabel }}
            </td>

            <td class="whitespace-nowrap px-3 text-right text-slate-600">
              {{ formatMoney(r.subtotal) }}
            </td>

            <td class="whitespace-nowrap px-3 text-right text-slate-600">
              {{ formatMoney(r.tip) }}
            </td>

            <td class="whitespace-nowrap px-3 text-right font-bold text-slate-900">
              {{ formatMoney(r.grandTotal) }}
            </td>

            <td class="py-3.5 pl-3 text-center">
              <router-link
                :to="`/admin/billing/receipts/${r.id}`"
                class="inline-grid size-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                :aria-label="`Open receipt ${r.id}`">
                <ReceiptText :size="15" />
              </router-link>
            </td>
          </tr>

          <tr v-if="!loading && rows.length === 0">
            <td
              colspan="9"
              class="py-10 text-center text-slate-400">
              No settlements yet.
            </td>
          </tr>

          <tr v-if="loading && rows.length === 0">
            <td
              colspan="9"
              class="py-10 text-center text-slate-400">
              Loading settlement history...
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
