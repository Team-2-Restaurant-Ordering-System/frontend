<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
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
  <AdminLayout>
      <div>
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
  </AdminLayout>
</template>
