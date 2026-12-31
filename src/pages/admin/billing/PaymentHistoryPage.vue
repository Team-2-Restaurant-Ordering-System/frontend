<script setup>
import { computed, onMounted, ref } from 'vue'
import { Search } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { METHOD_LABELS, useBillingStore } from '../../../composables/useBillingStore'
import { formatDateTime, formatMoney } from '../../../utils/format'

const store = useBillingStore()
onMounted(() => store.refresh())
const search = ref('')
const methodFilter = ref('all')

// One row per individual payment (split checks produce several rows).
const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return store.state.receipts
    .flatMap((r) => r.payments.map((p, i) => ({ ...p, key: `${r.id}-${i}`, receiptId: r.id, table: r.table, server: r.server, paidAt: r.paidAt })))
    .filter((p) => methodFilter.value === 'all' || p.method === methodFilter.value)
    .filter((p) => !q || [p.receiptId, p.table, p.server].some((v) => v.toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))
})
</script>

<template>
  <AdminLayout section="Operations" title="Payment History">
    <section class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Payment History</h1>
      <p class="mt-1 text-xs text-slate-500">Every payment taken at the register, including split-check payments.</p>
    </section>

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{{ store.error.value }}</p>

    <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-slate-500">{{ rows.length }} payment(s)</p>
        <div class="flex flex-col gap-2 sm:flex-row">
          <div class="relative w-full sm:w-60">
            <Search :size="15" class="absolute left-3 top-2.5 text-slate-400" />
            <input v-model="search" type="search" placeholder="Search receipt, table, server..." class="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pl-9 pr-3 text-xs focus:border-emerald-700 focus:bg-white focus:outline-none" />
          </div>
          <select v-model="methodFilter" aria-label="Filter by method" class="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs focus:border-emerald-700 focus:outline-none">
            <option value="all">All methods</option>
            <option v-for="(label, key) in METHOD_LABELS" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-left text-xs">
          <thead class="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="py-3 pl-5 pr-3">Date</th>
              <th class="px-3 py-3">Receipt</th>
              <th class="px-3 py-3">Table</th>
              <th class="px-3 py-3">Server</th>
              <th class="px-3 py-3">Method</th>
              <th class="px-3 py-3 text-right">Amount</th>
              <th class="py-3 pl-3 pr-5 text-right">Tip</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="p in rows" :key="p.key" class="hover:bg-slate-50/70">
              <td class="whitespace-nowrap py-3.5 pl-5 pr-3 text-slate-700">{{ formatDateTime(p.paidAt) }}</td>
              <td class="px-3"><router-link :to="`/admin/billing/receipts/${p.receiptId}`" class="font-semibold text-emerald-800 hover:underline">#{{ p.receiptId }}</router-link></td>
              <td class="whitespace-nowrap px-3 text-slate-700">{{ p.table }}</td>
              <td class="whitespace-nowrap px-3 text-slate-500">{{ p.server }}</td>
              <td class="whitespace-nowrap px-3 text-slate-700">{{ METHOD_LABELS[p.method] || p.method }}</td>
              <td class="whitespace-nowrap px-3 text-right font-bold text-slate-900">{{ formatMoney(p.amount) }}</td>
              <td class="whitespace-nowrap py-3 pl-3 pr-5 text-right text-slate-600">{{ formatMoney(p.tip) }}</td>
            </tr>
            <tr v-if="rows.length === 0"><td colspan="7" class="py-12 text-center text-slate-400">No payments found.</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </AdminLayout>
</template>
