<script setup>
import { computed, onMounted } from 'vue'
import { Banknote, CircleCheck, Coins, Printer } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import BillingSubNav from './BillingSubNav.vue'
import { METHOD_LABELS, useBillingStore } from '../../../composables/useBillingStore.js'
import { formatMoney, round2 } from '../../../utils/format.js'

const store = useBillingStore()
onMounted(() => store.refresh())

const summary = computed(() => {
  const rows = Object.entries(METHOD_LABELS).map(([key, label]) => {
    const pays = store.state.receipts.flatMap((r) => r.payments).filter((p) => p.method === key)
    const amount = round2(pays.reduce((n, p) => n + p.amount, 0))
    const tips = round2(pays.reduce((n, p) => n + p.tip, 0))
    return { key, label, count: pays.length, amount, tips, total: round2(amount + tips) }
  })
  const sum = (k) => round2(rows.reduce((n, r) => n + r[k], 0))
  const total = sum('total')
  return {
    rows: rows.map((r) => ({ ...r, share: total > 0 ? Math.round((r.total / total) * 100) : 0 })),
    count: rows.reduce((n, r) => n + r.count, 0),
    amount: sum('amount'),
    tips: sum('tips'),
    total,
  }
})

const printReport = () => window.print()
</script>

<template>
  <AdminLayout section="Operations" title="Settlement History">
    <section class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Shift Closeout</p>
        <h1 class="mt-1 text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Settlement Summary</h1>
        <p class="mt-1 text-xs text-[#5A6B62]">End-of-shift revenue totals broken down by payment instrument.</p>
      </div>
      <button type="button" class="btn-3d-secondary self-start sm:self-auto print:hidden" @click="printReport">
        <Printer :size="14" /> Print Report
      </button>
    </section>

    <BillingSubNav />

    <p v-if="store.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
      {{ store.error.value }}
    </p>

    <section class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]"><CircleCheck :size="20" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Settled Checks</p>
          <p class="mt-0.5 font-display text-2xl font-extrabold text-[#1D4D3E] tabular-nums">{{ store.state.receipts.length }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]"><Coins :size="20" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Tips Collected</p>
          <p class="mt-0.5 font-display text-2xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(summary.tips) }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-[#1D4D3E] p-5 text-[#FAF7EE] shadow-sm">
        <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F2C94C] text-[#1D4D3E]"><Banknote :size="20" /></div>
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#F2C94C]">Total Settled</p>
          <p class="mt-0.5 font-display text-2xl font-extrabold text-white tabular-nums">{{ formatMoney(summary.total) }}</p>
        </div>
      </div>
    </section>

    <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-2xs">
      <div class="border-b border-[#EDE7D4] bg-[#FAF7EE] px-5 py-4">
        <h2 class="text-sm font-bold text-[#1D4D3E]">Breakdown by Payment Method</h2>
        <p class="text-xs text-[#5A6B62]">Compare drawer totals across Card, Cash, QR/Mobile, and Bank Transfers.</p>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[620px] text-left text-xs">
          <thead>
            <tr class="text-[11px] font-bold uppercase tracking-wider">
              <th class="px-5 py-3.5">Payment Method</th>
              <th class="px-4 py-3.5">Share</th>
              <th class="px-4 py-3.5 text-right">Payments</th>
              <th class="px-4 py-3.5 text-right">Base Amount</th>
              <th class="px-4 py-3.5 text-right">Tips</th>
              <th class="px-5 py-3.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#EDE7D4]">
            <tr v-for="r in summary.rows" :key="r.key" class="transition hover:bg-[#FAF7EE]/80">
              <td class="px-5 py-3.5 font-bold text-[#1D4D3E]">{{ r.label }}</td>
              <td class="px-4 py-3.5">
                <div class="flex items-center gap-2">
                  <div class="h-2 w-20 overflow-hidden rounded-full bg-[#EFEAD8]">
                    <div class="h-full rounded-full bg-[#1D4D3E]" :style="{ width: `${r.share}%` }"></div>
                  </div>
                  <span class="text-[11px] font-semibold text-[#5A6B62] tabular-nums">{{ r.share }}%</span>
                </div>
              </td>
              <td class="px-4 py-3.5 text-right font-semibold text-[#5A6B62] tabular-nums">{{ r.count }}</td>
              <td class="px-4 py-3.5 text-right text-[#4E5D55] tabular-nums">{{ formatMoney(r.amount) }}</td>
              <td class="px-4 py-3.5 text-right text-[#4E5D55] tabular-nums">{{ formatMoney(r.tips) }}</td>
              <td class="px-5 py-3.5 text-right font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(r.total) }}</td>
            </tr>
          </tbody>
          <tfoot class="border-t-2 border-[#DFD7C1] bg-[#FAF7EE] font-extrabold text-[#1D4D3E]">
            <tr>
              <td class="px-5 py-4">All Payment Methods</td>
              <td class="px-4 py-4">100%</td>
              <td class="px-4 py-4 text-right tabular-nums">{{ summary.count }}</td>
              <td class="px-4 py-4 text-right tabular-nums">{{ formatMoney(summary.amount) }}</td>
              <td class="px-4 py-4 text-right tabular-nums">{{ formatMoney(summary.tips) }}</td>
              <td class="px-5 py-4 text-right tabular-nums">{{ formatMoney(summary.total) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  </AdminLayout>
</template>
