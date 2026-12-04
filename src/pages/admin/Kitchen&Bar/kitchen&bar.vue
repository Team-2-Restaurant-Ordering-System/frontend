<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Armchair, Bell, ChefHat, Check, ChevronDown, Clock3, CookingPot,
  ChartNoAxesCombined, ExternalLink, FileText, LayoutDashboard, Menu,
  ReceiptText, Search, ShieldCheck, UtensilsCrossed, Users, WalletCards, X,
} from '@lucide/vue'

const sidebarOpen = ref(false)
const search = ref('')
const activeStation = ref('All stations')
const orders = ref([
  { id: 'ORD-1094', table: 'T-02 Main', station: 'Kitchen', items: 'Pan-Seared Halibut ×2, Ribeye Steak ×1', elapsed: 18, status: 'Ready' },
  { id: 'ORD-1093', table: 'P-01 Patio', station: 'Kitchen', items: 'Truffle Tagliatelle ×2, Burrata Salad', elapsed: 12, status: 'In progress' },
  { id: 'ORD-1092', table: 'T-04 Main', station: 'Kitchen', items: 'Wagyu Burger ×1, Sweet Potato Fries', elapsed: 8, status: 'Pending' },
  { id: 'ORD-1091', table: 'BAR-03 Lounge', station: 'Bar', items: 'Smoked Old Fashioned ×2, Sparkling Water', elapsed: 6, status: 'In progress' },
  { id: 'ORD-1090', table: 'T-08 Main', station: 'Bar', items: 'House Lemonade ×3, Espresso ×1', elapsed: 4, status: 'Pending' },
])

const operationLinks = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { label: 'Restaurant Tables', icon: CookingPot, to: '/admin/tables' },
  { label: 'Dining Sessions', icon: Armchair, to: '/admin/sessions' },
  { label: 'Orders', icon: ReceiptText, to: '/admin/orders' },
  { label: 'Kitchen & Bar', icon: UtensilsCrossed, to: '/admin/kitchen-bar', active: true },
  { label: 'Billing & Cashier', icon: WalletCards, to: '/admin/billing' },
]
const managementLinks = [
  { label: 'Menu Management', icon: ChefHat, to: '/admin/menu-management' },
  { label: 'Staff Management', icon: Users },
  { label: 'Roles & Permissions', icon: ShieldCheck },
  { label: 'Reports', icon: ChartNoAxesCombined },
  { label: 'Audit Logs', icon: FileText },
]

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase()
  return orders.value.filter((order) => {
    const matchesStation = activeStation.value === 'All stations' || order.station === activeStation.value
    const matchesSearch = !query || [order.id, order.table, order.items, order.status].some((value) => value.toLowerCase().includes(query))
    return matchesStation && matchesSearch
  })
})
const counts = computed(() => ({
  pending: orders.value.filter((order) => order.status === 'Pending').length,
  preparing: orders.value.filter((order) => order.status === 'In progress').length,
  ready: orders.value.filter((order) => order.status === 'Ready').length,
}))
const statusClass = (status) => ({
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'In progress': 'bg-blue-50 text-blue-700 ring-blue-200',
  Ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}[status])
function advanceOrder(order) {
  if (order.status === 'Pending') order.status = 'In progress'
  else if (order.status === 'In progress') order.status = 'Ready'
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div class="flex items-center gap-3">
        <button type="button" class="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden" :aria-label="sidebarOpen ? 'Close navigation' : 'Open navigation'" @click="sidebarOpen = !sidebarOpen"><X v-if="sidebarOpen" :size="18" /><Menu v-else :size="18" /></button>
        <RouterLink to="/admin" class="flex items-center gap-2.5"><span class="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white shadow-sm"><UtensilsCrossed :size="18" /></span><span class="leading-tight"><span class="block text-base font-bold tracking-tight text-slate-900">RestaurantOS</span><span class="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Admin Operations</span></span></RouterLink>
        <span class="ml-2 hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 lg:inline-block">v2.4 Live</span>
      </div>
      <div class="flex items-center gap-2 sm:gap-3 lg:gap-5">
        <div class="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-medium text-emerald-800 md:flex"><span class="relative flex size-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex size-2 rounded-full bg-emerald-600"></span></span>Lunch Service Active</div>
        <RouterLink to="/" class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 sm:px-3 sm:text-sm">Customer View <ExternalLink :size="13" /></RouterLink>
        <button type="button" aria-label="Notifications" class="relative grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Bell :size="18" /><span class="absolute right-2 top-2 size-2 rounded-full bg-rose-500"></span></button>
        <div class="hidden h-6 w-px bg-slate-200 sm:block"></div>
        <div class="flex items-center gap-2 sm:gap-2.5"><div class="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-xs font-bold text-white shadow-sm">MV</div><div class="hidden text-left sm:block"><p class="text-xs font-bold text-slate-800">Marcus Vance</p><p class="text-[11px] text-slate-500">Head Floor Manager</p></div><ChevronDown :size="14" class="hidden text-slate-400 sm:block" /></div>
      </div>
    </header>

    <div v-if="sidebarOpen" class="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" @click="sidebarOpen = false"></div>
    <aside class="fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0" :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'">
      <div class="flex h-full flex-col justify-between overflow-y-auto p-4">
        <nav class="space-y-6" aria-label="Admin Navigation">
          <div><p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Operations</p><div class="space-y-1"><component :is="item.to ? RouterLink : 'button'" v-for="item in operationLinks" :key="item.label" :to="item.to" type="button" class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition" :class="item.active ? 'bg-emerald-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'" @click="sidebarOpen = false"><component :is="item.icon" :size="18" /><span>{{ item.label }}</span></component></div></div>
          <div><p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Management</p><div class="space-y-1"><component :is="item.to ? RouterLink : 'button'" v-for="item in managementLinks" :key="item.label" :to="item.to" type="button" class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900" @click="sidebarOpen = false"><component :is="item.icon" :size="18" /><span class="flex-1 text-left">{{ item.label }}</span><ChevronDown v-if="item.label === 'Menu Management'" :size="14" class="text-slate-400" /></component></div></div>
        </nav>
        <div class="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"><div class="flex items-center justify-between text-slate-500"><span>POS Sync</span><span class="inline-flex items-center gap-1 font-semibold text-emerald-700"><span class="size-1.5 rounded-full bg-emerald-500"></span>Connected</span></div><p class="mt-1 text-[11px] text-slate-400">8/8 Terminals Online</p></div>
      </div>
    </aside>

    <main class="min-h-screen px-4 pb-10 pt-24 sm:px-6 lg:pl-[17rem] lg:pr-10">
      <div class="mx-auto max-w-7xl">
        <header class="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Restaurant operations</p><h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Kitchen &amp; Bar</h1><p class="mt-2 text-sm text-slate-500">Track incoming tickets and move each order through preparation.</p></div>
          <label class="relative block w-full sm:max-w-xs"><Search :size="17" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input v-model="search" type="search" placeholder="Search order or table" class="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" /></label>
        </header>

        <section class="mb-6 grid gap-4 sm:grid-cols-3" aria-label="Kitchen order summary">
          <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p class="text-sm font-medium text-slate-500">Pending</p><p class="mt-2 text-3xl font-bold text-amber-600">{{ counts.pending }}</p><p class="mt-1 text-xs text-slate-400">Waiting to be accepted</p></article>
          <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p class="text-sm font-medium text-slate-500">In preparation</p><p class="mt-2 text-3xl font-bold text-blue-600">{{ counts.preparing }}</p><p class="mt-1 text-xs text-slate-400">Being prepared now</p></article>
          <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p class="text-sm font-medium text-slate-500">Ready to serve</p><p class="mt-2 text-3xl font-bold text-emerald-700">{{ counts.ready }}</p><p class="mt-1 text-xs text-slate-400">Waiting for pickup</p></article>
        </section>

        <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 class="font-bold text-slate-900">Order tickets</h2><p class="mt-1 text-sm text-slate-500">{{ visibleOrders.length }} tickets shown</p></div><div class="flex gap-2"><button v-for="station in ['All stations', 'Kitchen', 'Bar']" :key="station" type="button" class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition" :class="activeStation === station ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" @click="activeStation = station">{{ station }}</button></div></div>
          <div class="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            <article v-for="order in visibleOrders" :key="order.id" class="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-200 hover:shadow-sm">
              <div class="flex items-start justify-between gap-3"><div><p class="font-bold text-emerald-900">#{{ order.id }}</p><p class="mt-1 text-xs text-slate-500">{{ order.table }} <span class="mx-1 text-slate-300">·</span>{{ order.station }}</p></div><span class="rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset" :class="statusClass(order.status)">{{ order.status }}</span></div>
              <div class="my-4 border-y border-slate-100 py-4"><p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Items</p><p class="mt-1 text-sm leading-6 text-slate-700">{{ order.items }}</p></div>
              <div class="flex items-center justify-between gap-3"><span class="inline-flex items-center gap-1.5 text-xs font-medium" :class="order.elapsed >= 15 ? 'text-rose-600' : 'text-slate-500'"><Clock3 :size="14" />{{ order.elapsed }} min</span><button v-if="order.status !== 'Ready'" type="button" class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900" @click="advanceOrder(order)">{{ order.status === 'Pending' ? 'Start preparing' : 'Mark ready' }} <Check :size="14" /></button><span v-else class="text-xs font-semibold text-emerald-700">Ready for pickup</span></div>
            </article>
            <div v-if="visibleOrders.length === 0" class="col-span-full rounded-lg border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">No order tickets match this search.</div>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
