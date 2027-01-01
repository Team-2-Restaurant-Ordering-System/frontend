<script setup>
import { computed } from 'vue'
import { ReceiptText, RefreshCw } from '@lucide/vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useAuth } from '../../../composables/useAuth'
import { formatMoney, formatTime } from '../../../utils/format'

const store = useBillingStore()
const { user } = useAuth()
const operatorName = computed(() => user.value?.name || 'Cashier')

const rows = computed(() =>
  [...store.state.receipts].sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt)).slice(0, 5),
)
</script>

<template>
  <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-2xs">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE7D4] bg-[#FAF7EE] px-5 py-4">
      <div class="flex items-center gap-3">
        <div class="grid size-9 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]">
          <ReceiptText :size="17" />
        </div>
        <div>
          <h2 class="text-sm font-extrabold text-[#1D4D3E]">Recent Settled Checks</h2>
          <p class="text-[11px] text-[#5A6B62]">Latest payments processed for {{ operatorName }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2 text-xs font-semibold text-[#5A6B62]">
        <router-link to="/admin/billing/receipts" class="font-bold text-[#1D4D3E] hover:underline">
          View All →
        </router-link>
        <button
          type="button"
          class="grid size-8 place-items-center rounded-xl border border-[#DFD7C1] bg-white text-[#1D4D3E] transition hover:bg-[#EFEAD8]"
          aria-label="Refresh settled checks"
          @click="store.refresh()"
        >
          <RefreshCw :size="13" :class="store.loading.value ? 'animate-spin' : ''" />
        </button>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[760px] text-left text-xs">
        <thead>
          <tr class="text-[11px] font-bold uppercase tracking-wider">
            <th class="px-5 py-3">Time</th>
            <th class="px-4 py-3">Receipt</th>
            <th class="px-4 py-3">Table</th>
            <th class="px-4 py-3">Staff</th>
            <th class="px-4 py-3">Payment</th>
            <th class="px-4 py-3 text-right">Subtotal</th>
            <th class="px-4 py-3 text-right">Tip</th>
            <th class="px-4 py-3 text-right">Total</th>
            <th class="px-5 py-3 text-right">Receipt</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#EDE7D4]">
          <tr v-for="r in rows" :key="r.id" class="transition hover:bg-[#FAF7EE]/80">
            <td class="whitespace-nowrap px-5 py-3.5 text-[#4E5D55]">{{ formatTime(r.paidAt) }}</td>
            <td class="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-[#1D4D3E]">#{{ r.id }}</td>
            <td class="whitespace-nowrap px-4 py-3.5 font-semibold text-[#1D4D3E]">{{ r.table }}</td>
            <td class="whitespace-nowrap px-4 py-3.5 text-[#5A6B62]">{{ r.server }}</td>
            <td class="whitespace-nowrap px-4 py-3.5">
              <span class="rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4D3E]">
                {{ r.methodLabel }}
              </span>
            </td>
            <td class="whitespace-nowrap px-4 py-3.5 text-right text-[#4E5D55] tabular-nums">{{ formatMoney(r.subtotal) }}</td>
            <td class="whitespace-nowrap px-4 py-3.5 text-right text-[#4E5D55] tabular-nums">{{ formatMoney(r.tip) }}</td>
            <td class="whitespace-nowrap px-4 py-3.5 text-right font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(r.grandTotal) }}</td>
            <td class="whitespace-nowrap px-5 py-3.5 text-right">
              <router-link
                :to="`/admin/billing/receipts/${r.id}`"
                class="inline-flex items-center gap-1 rounded-lg border border-[#DFD7C1] bg-[#FAF7EE] px-2.5 py-1 text-[11px] font-bold text-[#1D4D3E] transition hover:bg-[#1D4D3E] hover:text-[#FAF7EE]"
              >
                <ReceiptText :size="12" /> Open
              </router-link>
            </td>
          </tr>
          <tr v-if="rows.length === 0">
            <td colspan="9" class="py-10 text-center text-xs text-[#6B7A72]">No settled checks yet.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
