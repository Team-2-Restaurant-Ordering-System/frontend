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
  <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
    <div class="mb-4 flex items-start justify-between gap-3">
      <div class="flex items-start gap-3">
        <ReceiptText :size="22" class="mt-0.5 text-slate-700" />
        <div>
          <h2 class="text-base font-bold text-slate-900">Recent Settlement Audit Log</h2>
          <p class="text-xs text-slate-500">Latest settled payments for {{ operatorName }}</p>
        </div>
      </div>
      <div class="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
        Live sync active
        <button type="button" class="grid size-7 place-items-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200" aria-label="Refresh" @click="store.refresh()">
          <RefreshCw :size="13" :class="store.loading.value ? 'animate-spin' : ''" />
        </button>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[760px] text-left text-xs">
        <thead class="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <tr class="border-b border-slate-100">
            <th class="py-2.5 pr-3">Time</th>
            <th class="px-3 py-2.5">Receipt</th>
            <th class="px-3 py-2.5">Table</th>
            <th class="px-3 py-2.5">Staff</th>
            <th class="px-3 py-2.5">Payment</th>
            <th class="px-3 py-2.5 text-right">Subtotal</th>
            <th class="px-3 py-2.5 text-right">Tip</th>
            <th class="px-3 py-2.5 text-right">Total</th>
            <th class="py-2.5 pl-3 text-center">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="r in rows" :key="r.id" class="hover:bg-slate-50/70">
            <td class="whitespace-nowrap py-3.5 pr-3 text-slate-800">{{ formatTime(r.paidAt) }}</td>
            <td class="whitespace-nowrap px-3 text-slate-700">#{{ r.id }}</td>
            <td class="whitespace-nowrap px-3 text-slate-700">{{ r.table }}</td>
            <td class="whitespace-nowrap px-3 text-slate-500">{{ r.server }}</td>
            <td class="whitespace-nowrap px-3 text-slate-700">{{ r.methodLabel }}</td>
            <td class="whitespace-nowrap px-3 text-right text-slate-600">{{ formatMoney(r.subtotal) }}</td>
            <td class="whitespace-nowrap px-3 text-right text-slate-600">{{ formatMoney(r.tip) }}</td>
            <td class="whitespace-nowrap px-3 text-right font-bold text-slate-900">{{ formatMoney(r.grandTotal) }}</td>
            <td class="py-3.5 pl-3 text-center">
              <router-link :to="`/admin/billing/receipts/${r.id}`" class="inline-grid size-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" :aria-label="`Open receipt ${r.id}`">
                <ReceiptText :size="14" />
              </router-link>
            </td>
          </tr>
          <tr v-if="rows.length === 0">
            <td colspan="9" class="py-10 text-center text-slate-400">No settled payments yet.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
