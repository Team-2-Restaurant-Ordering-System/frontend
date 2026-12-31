<script setup>
import { computed, onMounted, ref } from 'vue'
import { Search } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { formatDateTime, formatMoney } from '../../../utils/format'

const store = useBillingStore()
onMounted(() => store.refresh())
const search = ref('')

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return [...store.state.receipts]
    .filter((r) => !q || [r.id, r.table, r.server, r.methodLabel].some((v) => v.toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))
})
</script>

<template>
  <AdminLayout section="Operations" title="Receipt History">
    <section class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Receipt History</h1>
      <p class="mt-1 text-xs text-slate-500">Open any receipt to view or reprint it.</p>
    </section>

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{{ store.error.value }}</p>

    <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-slate-500">{{ rows.length }} receipt(s)</p>
        <div class="relative w-full sm:w-64">
          <Search :size="15" class="absolute left-3 top-2.5 text-slate-400" />
          <input v-model="search" type="search" placeholder="Search receipt, table, server..." class="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pl-9 pr-3 text-xs focus:border-emerald-700 focus:bg-white focus:outline-none" />
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-left text-xs">
          <thead class="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="py-3 pl-5 pr-3">Receipt</th>
              <th class="px-3 py-3">Date</th>
              <th class="px-3 py-3">Table</th>
              <th class="px-3 py-3">Server</th>
              <th class="px-3 py-3">Payment</th>
              <th class="px-3 py-3 text-right">Total paid</th>
              <th class="py-3 pl-3 pr-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="r in rows" :key="r.id" class="hover:bg-slate-50/70">
              <td class="whitespace-nowrap py-3.5 pl-5 pr-3 font-semibold text-emerald-800">#{{ r.id }}</td>
              <td class="whitespace-nowrap px-3 text-slate-700">{{ formatDateTime(r.paidAt) }}</td>
              <td class="whitespace-nowrap px-3 text-slate-700">{{ r.table }}</td>
              <td class="whitespace-nowrap px-3 text-slate-500">{{ r.server }}</td>
              <td class="whitespace-nowrap px-3 text-slate-700">{{ r.methodLabel }}</td>
              <td class="whitespace-nowrap px-3 text-right font-bold text-slate-900">{{ formatMoney(r.grandTotal) }}</td>
              <td class="whitespace-nowrap py-3 pl-3 pr-5 text-right">
                <router-link :to="`/admin/billing/receipts/${r.id}`" class="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">View</router-link>
              </td>
            </tr>
            <tr v-if="rows.length === 0"><td colspan="7" class="py-12 text-center text-slate-400">No receipts found.</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </AdminLayout>
</template>
