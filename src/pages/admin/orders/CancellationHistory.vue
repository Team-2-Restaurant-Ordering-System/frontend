<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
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
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div class="flex items-center gap-3">
        <button type="button" class="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden" :aria-label="sidebarOpen ? 'Close navigation' : 'Open navigation'" @click="sidebarOpen = !sidebarOpen"><X v-if="sidebarOpen" :size="18" /><Menu v-else :size="18" /></button>
        <RouterLink to="/admin" class="flex items-center gap-2.5">
          <span class="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white shadow-sm"><UtensilsCrossed :size="18" /></span>
          <span class="leading-tight"><span class="block text-base font-bold tracking-tight text-slate-900">RestaurantOS</span><span class="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Admin Operations</span></span>
        </RouterLink>
        <span class="ml-2 hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 lg:inline-block">v2.4 Live</span>
      </div>
      <div class="flex items-center gap-2 sm:gap-3 lg:gap-5">
        <div class="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-medium text-emerald-800 md:flex"><span class="relative flex size-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex size-2 rounded-full bg-emerald-600"></span></span>Lunch Service Active</div>
        <RouterLink to="/" class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:px-3 sm:text-sm"><span>Customer View</span><ExternalLink :size="13" /></RouterLink>
        <button type="button" aria-label="Notifications" class="relative grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Bell :size="18" /><span class="absolute right-2 top-2 size-2 rounded-full bg-rose-500"></span></button>
        <div class="hidden h-6 w-px bg-slate-200 sm:block"></div>
        <div class="flex items-center gap-2 sm:gap-2.5"><div class="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-xs font-bold text-white shadow-sm">MV</div><div class="hidden text-left sm:block"><p class="text-xs font-bold text-slate-800">Marcus Vance</p><p class="text-[11px] text-slate-500">Head Floor Manager</p></div><ChevronDown :size="14" class="hidden text-slate-400 sm:block" /></div>
      </div>
    </header>

    <div v-if="sidebarOpen" class="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" @click="sidebarOpen = false"></div>
    <aside class="fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0" :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'">
      <div class="flex h-full flex-col justify-between overflow-y-auto p-4">
        <nav class="space-y-6" aria-label="Admin Navigation">
          <div><p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Operations</p><div class="space-y-1">
            <component :is="item.to ? RouterLink : 'button'" v-for="item in operationLinks" :key="item.label" :to="item.to" type="button" class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition" :class="item.label === 'Orders' ? 'bg-emerald-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'" @click="sidebarOpen = false"><component :is="item.icon" :size="18" /><span>{{ item.label }}</span></component>
          </div></div>
          <div><p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Management</p><div class="space-y-1">
            <component :is="item.to ? RouterLink : 'button'" v-for="item in managementLinks" :key="item.label" :to="item.to" type="button" class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900" @click="sidebarOpen = false"><component :is="item.icon" :size="18" /><span class="flex-1 text-left">{{ item.label }}</span><ChevronDown v-if="item.label === 'Menu Management'" :size="14" class="text-slate-400" /></component>
          </div></div>
        </nav>
        <div class="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"><div class="flex items-center justify-between text-slate-500"><span>POS Sync</span><span class="inline-flex items-center gap-1 font-semibold text-emerald-700"><span class="size-1.5 rounded-full bg-emerald-500"></span>Connected</span></div><p class="mt-1 text-[11px] text-slate-400">8/8 Terminals Online</p></div>
      </div>
    </aside>

  <main class="min-h-screen px-4 pb-8 pt-24 text-slate-800 sm:px-6 lg:pl-[17rem] lg:pr-10">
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
  </main>
  </div>
</template>
