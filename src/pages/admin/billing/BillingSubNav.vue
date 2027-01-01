<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Banknote, Calculator, FileText, ReceiptText } from '@lucide/vue'
import { useBillingStore } from '../../../composables/useBillingStore'

const route = useRoute()
const store = useBillingStore()

const openCount = computed(() =>
  store.state.sessions.filter((s) => s.phase !== 'closed').length,
)
const receiptsCount = computed(() => store.state.receipts.length)

const tabs = computed(() => [
  {
    key: 'checkout',
    label: 'Billing & Checkout',
    to: '/admin/billing',
    icon: ReceiptText,
    badge: openCount.value || null,
  },
  {
    key: 'payments',
    label: 'Payment History',
    to: '/admin/billing/payments',
    icon: Banknote,
    badge: null,
  },
  {
    key: 'receipts',
    label: 'Receipt History',
    to: '/admin/billing/receipts',
    icon: FileText,
    badge: receiptsCount.value || null,
  },
  {
    key: 'settlements',
    label: 'Settlement Summary',
    to: '/admin/billing/settlements',
    icon: Calculator,
    badge: null,
  },
])

function isTabActive(tab) {
  if (tab.key === 'checkout') {
    return route.path === '/admin/billing' || route.path === '/cashier'
  }
  if (tab.key === 'receipts') {
    return route.path.startsWith('/admin/billing/receipts')
  }
  return route.path === tab.to
}
</script>

<template>
  <nav
    aria-label="Billing & Cashier sections"
    class="mb-6 flex w-full gap-2 overflow-x-auto rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] p-1.5 shadow-2xs scrollbar-none print:hidden"
  >
    <router-link
      v-for="tab in tabs"
      :key="tab.key"
      :to="tab.to"
      class="inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition"
      :class="
        isTabActive(tab)
          ? 'bg-[#1D4D3E] text-[#FAF7EE] shadow-xs'
          : 'text-[#5A6B62] hover:bg-[#EFEAD8] hover:text-[#1D4D3E]'
      "
    >
      <component :is="tab.icon" :size="14" :class="isTabActive(tab) ? 'text-[#F2C94C]' : ''" />
      <span class="whitespace-nowrap">{{ tab.label }}</span>
      <span
        v-if="tab.badge"
        class="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums"
        :class="
          isTabActive(tab)
            ? 'bg-[#F2C94C] text-[#1D4D3E]'
            : 'bg-[#EFEAD8] text-[#1D4D3E]'
        "
      >
        {{ tab.badge }}
      </span>
    </router-link>
  </nav>
</template>
