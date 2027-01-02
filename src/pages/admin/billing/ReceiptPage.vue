<script setup>
import { computed, onMounted, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, CircleCheck, Plus, Printer } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import BillingSubNav from './BillingSubNav.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useSettings } from '../../../composables/useSettings'
import { formatDateTime, formatMoney } from '../../../utils/format'

const route = useRoute()
const router = useRouter()
const store = useBillingStore()
const { restaurantName, branchCode, taxRatePercent } = useSettings()

onMounted(() => {
  store.refresh()
})

const receipt = computed(() => store.getReceipt(route.params.id))
watchEffect(() => {
  if (store.loaded.value && !store.loading.value && !receipt.value) {
    router.replace('/admin/billing/receipts')
  }
})

const printReceipt = () => window.print()
</script>

<template>
  <AdminLayout section="Operations" title="Receipt">
    <BillingSubNav />

    <template v-if="receipt">
      <div class="mx-auto max-w-md">
        <div class="mb-5 flex items-center justify-between print:hidden">
          <router-link to="/admin/billing" class="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4D3E] hover:underline">
            <ArrowLeft :size="14" /> Back to Checkout
          </router-link>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-[#1D4D3E] px-3 py-1 text-xs font-bold text-[#F2C94C]">
            <CircleCheck :size="13" /> Payment Complete
          </span>
        </div>

        <article class="rounded-[26px] border border-[#DFD7C1] bg-white p-6 font-mono text-xs text-[#1D3B30] shadow-sm print:rounded-none print:border-0 print:shadow-none">
          <header class="text-center">
            <h1 class="font-display text-xl font-extrabold tracking-tight text-[#1D4D3E]">{{ restaurantName }}</h1>
            <p class="mt-0.5 text-[#5A6B62]">Branch {{ branchCode }} · Official Payment Receipt</p>
          </header>

          <hr class="my-4 border-dashed border-[#DFD7C1]" />

          <dl class="space-y-1.5">
            <div class="flex justify-between"><dt class="text-[#5A6B62]">Receipt</dt><dd class="font-bold text-[#1D4D3E]">#{{ receipt.id }}</dd></div>
            <div v-if="receipt.sessionId" class="flex justify-between"><dt class="text-[#5A6B62]">Session</dt><dd>#{{ receipt.sessionId }}</dd></div>
            <div class="flex justify-between"><dt class="text-[#5A6B62]">Table</dt><dd>{{ receipt.table }} · {{ receipt.guests }} guest(s)</dd></div>
            <div class="flex justify-between"><dt class="text-[#5A6B62]">Server</dt><dd>{{ receipt.server }}</dd></div>
            <div class="flex justify-between"><dt class="text-[#5A6B62]">Date</dt><dd>{{ formatDateTime(receipt.paidAt) }}</dd></div>
          </dl>

          <hr class="my-4 border-dashed border-[#DFD7C1]" />

          <ul class="space-y-2">
            <li v-for="(l, i) in receipt.lines" :key="l.name + i" class="flex justify-between gap-3">
              <span>{{ l.qty }}× {{ l.name }}</span>
              <span class="shrink-0 font-bold tabular-nums">{{ formatMoney(l.price * l.qty) }}</span>
            </li>
          </ul>

          <hr class="my-4 border-dashed border-[#DFD7C1]" />

          <div class="space-y-1.5">
            <div class="flex justify-between"><span>Subtotal</span><span class="tabular-nums">{{ formatMoney(receipt.subtotal) }}</span></div>
            <div v-if="receipt.discount" class="flex justify-between text-rose-600"><span>Discount ({{ receipt.discountPercent }}%)</span><span class="tabular-nums">-{{ formatMoney(receipt.discount) }}</span></div>
            <div class="flex justify-between"><span>Sales Tax ({{ receipt.taxRate ?? taxRatePercent }}%)</span><span class="tabular-nums">{{ formatMoney(receipt.tax) }}</span></div>
            <div v-if="receipt.service > 0" class="flex justify-between"><span>Service Fee</span><span class="tabular-nums">{{ formatMoney(receipt.service) }}</span></div>
            <div class="flex justify-between"><span>Tip</span><span class="tabular-nums">{{ formatMoney(receipt.tip) }}</span></div>
            <div class="flex justify-between border-t border-dashed border-[#DFD7C1] pt-2 text-base font-extrabold text-[#1D4D3E]"><span>TOTAL PAID</span><span class="tabular-nums">{{ formatMoney(receipt.grandTotal) }}</span></div>
          </div>

          <hr class="my-4 border-dashed border-[#DFD7C1]" />

          <div class="space-y-1">
            <p class="font-semibold text-[#5A6B62]">Paid by {{ receipt.methodLabel }}</p>
            <div v-for="(p, i) in receipt.payments" :key="i" class="flex justify-between">
              <span>Payment {{ i + 1 }}</span><span class="tabular-nums">{{ formatMoney(p.amount + p.tip) }}</span>
            </div>
          </div>

          <p class="mt-5 text-center font-sans text-xs font-semibold text-[#5A6B62]">Thank you for dining with us!</p>
        </article>

        <div class="mt-4 flex gap-3 print:hidden">
          <button type="button" class="btn-3d-secondary flex-1 !py-2.5" @click="printReceipt">
            <Printer :size="15" /> Print Receipt
          </button>
          <router-link to="/admin/billing" class="btn-3d-primary flex-1 !py-2.5">
            <Plus :size="15" /> Next Check
          </router-link>
        </div>
      </div>
    </template>
  </AdminLayout>
</template>
