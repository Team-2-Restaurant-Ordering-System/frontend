<script setup>
import { computed, onMounted, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, CircleCheck, Plus, Printer } from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { formatDateTime, formatMoney } from '../../../utils/format'

const route = useRoute()
const router = useRouter()
const store = useBillingStore()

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
    <template v-if="receipt">
      <div class="mx-auto max-w-md">
        <div class="mb-5 flex items-center justify-between print:hidden">
          <router-link to="/admin/billing" class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-800">
            <ArrowLeft :size="14" /> Back to Billing &amp; Checkout
          </router-link>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <CircleCheck :size="13" /> Payment complete
          </span>
        </div>

        <article class="rounded-2xl border border-slate-200/90 bg-white p-6 font-mono text-xs text-slate-800 shadow-sm print:rounded-none print:border-0 print:shadow-none">
          <header class="text-center">
            <h1 class="font-sans text-lg font-bold tracking-tight text-slate-900">RestaurantOS</h1>
            <p class="text-slate-500">Official Payment Receipt</p>
          </header>

          <hr class="my-4 border-dashed border-slate-300" />

          <dl class="space-y-1">
            <div class="flex justify-between"><dt class="text-slate-500">Receipt</dt><dd class="font-bold">#{{ receipt.id }}</dd></div>
            <div v-if="receipt.sessionId" class="flex justify-between"><dt class="text-slate-500">Session</dt><dd>#{{ receipt.sessionId }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">Table</dt><dd>{{ receipt.table }} · {{ receipt.guests }} guest(s)</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">Server</dt><dd>{{ receipt.server }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">Date</dt><dd>{{ formatDateTime(receipt.paidAt) }}</dd></div>
          </dl>

          <hr class="my-4 border-dashed border-slate-300" />

          <ul class="space-y-1.5">
            <li v-for="(l, i) in receipt.lines" :key="l.name + i" class="flex justify-between gap-3">
              <span>{{ l.qty }}× {{ l.name }}</span>
              <span class="shrink-0">{{ formatMoney(l.price * l.qty) }}</span>
            </li>
          </ul>

          <hr class="my-4 border-dashed border-slate-300" />

          <div class="space-y-1">
            <div class="flex justify-between"><span>Subtotal</span><span>{{ formatMoney(receipt.subtotal) }}</span></div>
            <div v-if="receipt.discount" class="flex justify-between"><span>Comp ({{ receipt.discountPercent }}%)</span><span>-{{ formatMoney(receipt.discount) }}</span></div>
            <div class="flex justify-between"><span>Sales Tax (8%)</span><span>{{ formatMoney(receipt.tax) }}</span></div>
            <div class="flex justify-between"><span>Service Fee (10%)</span><span>{{ formatMoney(receipt.service) }}</span></div>
            <div class="flex justify-between"><span>Tip</span><span>{{ formatMoney(receipt.tip) }}</span></div>
            <div class="flex justify-between pt-1 text-base font-bold"><span>TOTAL PAID</span><span>{{ formatMoney(receipt.grandTotal) }}</span></div>
          </div>

          <hr class="my-4 border-dashed border-slate-300" />

          <div class="space-y-1">
            <p class="text-slate-500">Paid by {{ receipt.methodLabel }}</p>
            <div v-for="(p, i) in receipt.payments" :key="i" class="flex justify-between">
              <span>Payment {{ i + 1 }}</span><span>{{ formatMoney(p.amount + p.tip) }}</span>
            </div>
          </div>

          <p class="mt-5 text-center text-slate-500">Thank you for dining with us!</p>
        </article>

        <div class="mt-4 flex gap-3 print:hidden">
          <button type="button" class="btn-3d-secondary inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700" @click="printReceipt">
            <Printer :size="15" /> Print
          </button>
          <router-link to="/admin/billing" class="btn-3d-primary inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white">
            <Plus :size="15" /> Next check
          </router-link>
        </div>
      </div>
    </template>
  </AdminLayout>
</template>
