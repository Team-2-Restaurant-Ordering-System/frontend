<script setup>
import { computed, onMounted, ref } from 'vue'
import { Banknote, Calculator, FileText, Printer, Search } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import BillingSubNav from './BillingSubNav.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { formatDateTime, formatMoney, round2 } from '../../../utils/format'

const store = useBillingStore()
onMounted(() => store.refresh())
const search = ref('')

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return [...store.state.receipts]
    .filter((r) => !q || [r.id, r.table, r.server, r.methodLabel].some((v) => String(v || '').toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))
})

const grossCollected = computed(() => round2(rows.value.reduce((s, r) => s + Number(r.grandTotal || 0), 0)))
const avgTicket = computed(() => (rows.value.length ? round2(grossCollected.value / rows.value.length) : 0))
</script>

<template>
  <AdminLayout section="Operations" title="Receipt History">
    <section class="mb-5">
      <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Customer Checks</p>
      <h1 class="mt-1 text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Receipt History</h1>
      <p class="mt-1 text-xs text-[#5A6B62]">Browse settled receipts to review ordered items or print a fresh copy for guests.</p>
    </section>

    <BillingSubNav />

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
      {{ store.error.value }}
    </p>

    <!-- Summary Strip -->
    <section class="mb-6 grid gap-4 sm:grid-cols-3" aria-label="Receipt metrics">
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]"><FileText :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Receipts Issued</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ rows.length }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]"><Banknote :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Total Paid</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(grossCollected) }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]"><Calculator :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Average Check</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(avgTicket) }}</p>
        </div>
      </div>
    </section>

    <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-2xs">
      <div class="flex flex-col gap-3 border-b border-[#EDE7D4] bg-[#FAF7EE] p-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs font-bold text-[#1D4D3E]">{{ rows.length }} receipt{{ rows.length === 1 ? '' : 's' }} available</p>
        <div class="relative w-full sm:w-72">
          <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
          <input
            v-model="search"
            type="search"
            placeholder="Search receipt #, table, staff..."
            class="w-full rounded-xl border border-[#DFD7C1] bg-white py-2 pl-9 pr-3 text-xs font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:border-[#1D4D3E] focus:outline-none"
          />
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[740px] text-left text-xs">
          <thead>
            <tr class="text-[11px] font-bold uppercase tracking-wider">
              <th class="px-5 py-3.5">Receipt</th>
              <th class="px-4 py-3.5">Settled Date</th>
              <th class="px-4 py-3.5">Table</th>
              <th class="px-4 py-3.5">Staff</th>
              <th class="px-4 py-3.5">Items</th>
              <th class="px-4 py-3.5">Method</th>
              <th class="px-4 py-3.5 text-right">Total Paid</th>
              <th class="px-5 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#EDE7D4]">
            <tr v-for="r in rows" :key="r.id" class="transition hover:bg-[#FAF7EE]/80">
              <td class="whitespace-nowrap px-5 py-3.5 font-mono font-bold text-[#1D4D3E]">#{{ r.id }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 text-[#4E5D55]">{{ formatDateTime(r.paidAt) }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 font-semibold text-[#1D4D3E]">{{ r.table }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 text-[#5A6B62]">{{ r.server }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 text-[#5A6B62] tabular-nums">{{ (r.lines || []).length }} line{{ (r.lines || []).length === 1 ? '' : 's' }}</td>
              <td class="whitespace-nowrap px-4 py-3.5">
                <span class="rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4D3E]">
                  {{ r.methodLabel }}
                </span>
              </td>
              <td class="whitespace-nowrap px-4 py-3.5 text-right font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(r.grandTotal) }}</td>
              <td class="whitespace-nowrap px-5 py-3.5 text-right">
                <router-link
                  :to="`/admin/billing/receipts/${r.id}`"
                  class="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4D3E] px-3 py-1.5 text-[11px] font-bold text-[#FAF7EE] transition hover:bg-[#14372C]"
                >
                  <Printer :size="12" /> View / Print
                </router-link>
              </td>
            </tr>
            <tr v-if="rows.length === 0">
              <td colspan="8" class="py-12 text-center text-xs text-[#6B7A72]">No receipts found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </AdminLayout>
</template>
