<script setup>
import { computed, onMounted, ref } from 'vue'
import { Banknote, Coins, ReceiptText, Search, Wallet } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import BillingSubNav from './BillingSubNav.vue'
import { METHOD_LABELS, useBillingStore } from '../../../composables/useBillingStore'
import { formatDateTime, formatMoney, round2 } from '../../../utils/format'

const store = useBillingStore()
onMounted(() => store.refresh())
const search = ref('')
const methodFilter = ref('all')

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return store.state.receipts
    .flatMap((r) =>
      r.payments.map((p, i) => ({
        ...p,
        key: `${r.id}-${i}`,
        receiptId: r.id,
        table: r.table,
        server: r.server,
        paidAt: r.paidAt,
      })),
    )
    .filter((p) => methodFilter.value === 'all' || p.method === methodFilter.value)
    .filter((p) => !q || [p.receiptId, p.table, p.server].some((v) => String(v || '').toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))
})

const totalBase = computed(() => round2(rows.value.reduce((sum, p) => sum + Number(p.amount || 0), 0)))
const totalTips = computed(() => round2(rows.value.reduce((sum, p) => sum + Number(p.tip || 0), 0)))
</script>

<template>
  <AdminLayout section="Operations" title="Payment History">
    <section class="mb-5">
      <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Cashier Ledger</p>
      <h1 class="mt-1 text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Payment History</h1>
      <p class="mt-1 text-xs text-[#5A6B62]">Track every payment collected at the register, including split-check installments.</p>
    </section>

    <BillingSubNav />

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
      {{ store.error.value }}
    </p>

    <!-- KPI Summary Row -->
    <section class="mb-6 grid gap-4 sm:grid-cols-3" aria-label="Payment totals">
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]"><Wallet :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Transactions Shown</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ rows.length }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]"><Banknote :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Base Collected</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(totalBase) }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]"><Coins :size="19" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Tips Recorded</p>
          <p class="mt-0.5 font-display text-xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(totalTips) }}</p>
        </div>
      </div>
    </section>

    <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-2xs">
      <div class="flex flex-col gap-3 border-b border-[#EDE7D4] bg-[#FAF7EE] p-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs font-bold text-[#1D4D3E]">{{ rows.length }} recorded payment{{ rows.length === 1 ? '' : 's' }}</p>
        <div class="flex flex-col gap-2 sm:flex-row">
          <div class="relative w-full sm:w-64">
            <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
            <input
              v-model="search"
              type="search"
              placeholder="Search receipt, table, staff..."
              class="w-full rounded-xl border border-[#DFD7C1] bg-white py-2 pl-9 pr-3 text-xs font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:border-[#1D4D3E] focus:outline-none"
            />
          </div>
          <select
            v-model="methodFilter"
            aria-label="Filter by payment method"
            class="rounded-xl border border-[#DFD7C1] bg-white px-3 py-2 text-xs font-semibold text-[#1D4D3E] focus:border-[#1D4D3E] focus:outline-none"
          >
            <option value="all">All Payment Methods</option>
            <option v-for="(label, key) in METHOD_LABELS" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[740px] text-left text-xs">
          <thead>
            <tr class="text-[11px] font-bold uppercase tracking-wider">
              <th class="px-5 py-3.5">Date &amp; Time</th>
              <th class="px-4 py-3.5">Receipt</th>
              <th class="px-4 py-3.5">Table</th>
              <th class="px-4 py-3.5">Staff</th>
              <th class="px-4 py-3.5">Method</th>
              <th class="px-4 py-3.5 text-right">Amount</th>
              <th class="px-4 py-3.5 text-right">Tip</th>
              <th class="px-5 py-3.5 text-right">Receipt Link</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#EDE7D4]">
            <tr v-for="p in rows" :key="p.key" class="transition hover:bg-[#FAF7EE]/80">
              <td class="whitespace-nowrap px-5 py-3.5 text-[#4E5D55]">{{ formatDateTime(p.paidAt) }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-[#1D4D3E]">#{{ p.receiptId }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 font-semibold text-[#1D4D3E]">{{ p.table }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 text-[#5A6B62]">{{ p.server }}</td>
              <td class="whitespace-nowrap px-4 py-3.5">
                <span class="rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4D3E]">
                  {{ METHOD_LABELS[p.method] || p.method }}
                </span>
              </td>
              <td class="whitespace-nowrap px-4 py-3.5 text-right font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(p.amount) }}</td>
              <td class="whitespace-nowrap px-4 py-3.5 text-right font-medium text-[#5A6B62] tabular-nums">{{ formatMoney(p.tip) }}</td>
              <td class="whitespace-nowrap px-5 py-3.5 text-right">
                <router-link
                  :to="`/admin/billing/receipts/${p.receiptId}`"
                  class="inline-flex items-center gap-1 rounded-lg border border-[#DFD7C1] bg-[#FAF7EE] px-2.5 py-1 text-[11px] font-bold text-[#1D4D3E] transition hover:bg-[#1D4D3E] hover:text-[#FAF7EE]"
                >
                  <ReceiptText :size="12" /> View
                </router-link>
              </td>
            </tr>
            <tr v-if="rows.length === 0">
              <td colspan="8" class="py-12 text-center text-xs text-[#6B7A72]">No matching payments found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </AdminLayout>
</template>
