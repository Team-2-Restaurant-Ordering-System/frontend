<script setup>
import { computed, onMounted } from 'vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { METHOD_LABELS, useBillingStore } from '../../../composables/useBillingStore.js'
import { formatMoney, round2 } from '../../../utils/format.js'

const store = useBillingStore()
onMounted(() => store.refresh())

// Totals per payment instrument for the shift.
const summary = computed(() => {
  const rows = Object.entries(METHOD_LABELS).map(([key, label]) => {
    const pays = store.state.receipts.flatMap((r) => r.payments).filter((p) => p.method === key)
    const amount = round2(pays.reduce((n, p) => n + p.amount, 0))
    const tips = round2(pays.reduce((n, p) => n + p.tip, 0))
    return { key, label, count: pays.length, amount, tips, total: round2(amount + tips) }
  })
  const sum = (k) => round2(rows.reduce((n, r) => n + r[k], 0))
  return { rows, count: rows.reduce((n, r) => n + r.count, 0), amount: sum('amount'), tips: sum('tips'), total: sum('total') }
})
</script>

<template>
  <AdminLayout section="Operations" title="Settlement History">
    <section class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Settlement History</h1>
      <p class="mt-1 text-xs text-slate-500">Totals by payment instrument.</p>
    </section>

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{{ store.error.value }}</p>

    <section class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Settled checks</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ store.state.receipts.length }}</p>
      </div>
      <div class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Tips collected</p>
        <p class="mt-2 text-3xl font-bold text-slate-900">{{ formatMoney(summary.tips) }}</p>
      </div>
      <div class="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Total collected</p>
        <p class="mt-2 text-3xl font-bold text-emerald-800">{{ formatMoney(summary.total) }}</p>
      </div>
    </section>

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
            <tr v-for="r in summary.rows" :key="r.key">
              <td class="py-3.5 pl-5 pr-3 font-semibold text-slate-800">{{ r.label }}</td>
              <td class="px-3 text-right text-slate-600">{{ r.count }}</td>
              <td class="px-3 text-right text-slate-600">{{ formatMoney(r.amount) }}</td>
              <td class="px-3 text-right text-slate-600">{{ formatMoney(r.tips) }}</td>
              <td class="py-3 pl-3 pr-5 text-right font-bold text-slate-900">{{ formatMoney(r.total) }}</td>
            </tr>
          </tbody>
          <tfoot class="border-t border-slate-200 bg-slate-50/70 font-bold text-slate-900">
            <tr>
              <td class="py-3.5 pl-5 pr-3">All instruments</td>
              <td class="px-3 text-right">{{ summary.count }}</td>
              <td class="px-3 text-right">{{ formatMoney(summary.amount) }}</td>
              <td class="px-3 text-right">{{ formatMoney(summary.tips) }}</td>
              <td class="py-3 pl-3 pr-5 text-right">{{ formatMoney(summary.total) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  </AdminLayout>
</template>
