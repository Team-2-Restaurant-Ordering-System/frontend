<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import {
  Armchair, ArrowLeft, Bell, ChefHat, ChevronDown, CookingPot,
  ChartNoAxesCombined, ExternalLink, FileText, LayoutDashboard, Menu,
  ReceiptText, Search, ShieldCheck, UtensilsCrossed, Users, WalletCards, X, XCircle,
} from '@lucide/vue'

const sidebarOpen = ref(false)
const search = ref('')

const operationLinks = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { label: 'Restaurant Tables', icon: CookingPot, to: '/admin/tables' },
  { label: 'Dining Sessions', icon: Armchair, to: '/admin/sessions' },
  { label: 'Orders', icon: ReceiptText, to: '/admin/orders' },
  { label: 'Kitchen & Bar', icon: UtensilsCrossed, to: '/admin/kitchen-bar' },
  { label: 'Billing & Cashier', icon: WalletCards, to: '/admin/billing' },
]
const managementLinks = [
  { label: 'Menu Management', icon: ChefHat, to: '/admin/menu-management' },
  { label: 'Staff Management', icon: Users },
  { label: 'Roles & Permissions', icon: ShieldCheck },
  { label: 'Reports', icon: ChartNoAxesCombined },
  { label: 'Audit Logs', icon: FileText },
]

const cancellations = [
  { id: 'ORD-1089', customer: 'Ethan Wilson', table: 'P-04 Patio', amount: 54, reason: 'Guest changed their order', cancelledAt: 'Today, 11:54 AM', cancelledBy: 'Marcus Vance' },
  { id: 'ORD-1078', customer: 'Sophia Garcia', table: 'T-06 Main', amount: 96.5, reason: 'Duplicate order', cancelledAt: 'Today, 10:32 AM', cancelledBy: 'Ava Chen' },
  { id: 'ORD-1051', customer: 'James Miller', table: 'BAR-02 Lounge', amount: 38, reason: 'Item unavailable', cancelledAt: 'Yesterday, 8:17 PM', cancelledBy: 'Marcus Vance' },
]

const visibleCancellations = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return cancellations

  return cancellations.filter((entry) =>
    [entry.id, entry.customer, entry.table, entry.reason, entry.cancelledBy]
      .some((value) => value.toLowerCase().includes(query)),
  )
})

const money = (amount) => `$${amount.toFixed(2)}`
</script>

<template>
  <AdminLayout>
    <div class="mx-auto max-w-6xl">
      <header class="mb-8">
        <RouterLink to="/admin/orders" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
          <ArrowLeft :size="16" /> Back to orders
        </RouterLink>
        <div class="flex items-start gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700"><XCircle :size="21" /></span>
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.18em] text-rose-700">Order records</p>
            <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Cancellation history</h1>
            <p class="mt-2 text-sm text-slate-500">Review cancelled orders, reasons, and staff records.</p>
          </div>
        </div>
      </header>

      <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-bold text-slate-900">Cancelled orders</h2>
            <p class="mt-1 text-sm text-slate-500">{{ visibleCancellations.length }} records</p>
          </div>
          <label class="relative block w-full sm:max-w-sm">
            <Search :size="17" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="search" type="search" placeholder="Search order, customer, or reason" class="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th class="px-5 py-3 font-semibold">Order</th>
                <th class="px-4 py-3 font-semibold">Customer / table</th>
                <th class="px-4 py-3 font-semibold">Reason</th>
                <th class="px-4 py-3 font-semibold">Cancelled at</th>
                <th class="px-4 py-3 font-semibold">Cancelled by</th>
                <th class="px-5 py-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="entry in visibleCancellations" :key="entry.id" class="hover:bg-slate-50/70">
                <td class="whitespace-nowrap px-5 py-4 font-bold text-rose-800">#{{ entry.id }}</td>
                <td class="px-4 py-4">
                  <p class="font-semibold text-slate-800">{{ entry.customer }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">{{ entry.table }}</p>
                </td>
                <td class="px-4 py-4 text-slate-600">{{ entry.reason }}</td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-600">{{ entry.cancelledAt }}</td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-600">{{ entry.cancelledBy }}</td>
                <td class="whitespace-nowrap px-5 py-4 text-right font-semibold text-slate-800">{{ money(entry.amount) }}</td>
              </tr>
              <tr v-if="visibleCancellations.length === 0">
                <td colspan="6" class="px-5 py-14 text-center text-sm text-slate-500">No cancellation records match your search.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </AdminLayout>
</template>
