<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Bell,
  ChefHat,
  ChevronDown,
  ClipboardList,
  Clock3,
  CookingPot,
  ChartNoAxesCombined,
  FileText,
  ExternalLink,
  LayoutDashboard,
  Menu,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  UtensilsCrossed,
  Users,
  WalletCards,
  X,
  XCircle,
} from '@lucide/vue'

const sidebarOpen = ref(false)
const search = ref('')
const activeFilter = ref('All orders')

const operationLinks = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { label: 'Restaurant Tables', icon: CookingPot, to: '/admin/tables' },
  { label: 'Dining Sessions', icon: Armchair, to: '/admin/sessions' },
  { label: 'Orders', icon: ReceiptText, to: '/admin/orders', active: true },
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

const filters = ['All orders', 'Pending', 'In progress', 'Ready', 'Completed', 'Cancelled']

const orders = ref([
  { id: 'ORD-1094', table: 'T-02 Main', customer: 'Olivia Martin', items: 4, total: 142, status: 'Ready', createdAt: '12:42 PM' },
  { id: 'ORD-1093', table: 'P-01 Patio', customer: 'Noah Williams', items: 3, total: 84.5, status: 'In progress', createdAt: '12:39 PM' },
  { id: 'ORD-1092', table: 'T-04 Main', customer: 'Emma Johnson', items: 2, total: 68, status: 'Pending', createdAt: '12:35 PM' },
  { id: 'ORD-1091', table: 'BAR-03 Lounge', customer: 'Liam Brown', items: 5, total: 119, status: 'Completed', createdAt: '12:21 PM' },
  { id: 'ORD-1090', table: 'T-08 Main', customer: 'Ava Davis', items: 6, total: 212, status: 'Completed', createdAt: '12:08 PM' },
  { id: 'ORD-1089', table: 'P-04 Patio', customer: 'Ethan Wilson', items: 2, total: 54, status: 'Cancelled', createdAt: '11:54 AM' },
])

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase()

  return orders.value.filter((order) => {
    const matchesFilter = activeFilter.value === 'All orders' || order.status === activeFilter.value
    const matchesSearch = !query || [order.id, order.table, order.customer, order.status]
      .some((value) => value.toLowerCase().includes(query))

    return matchesFilter && matchesSearch
  })
})

const statusClasses = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'In progress': 'bg-blue-50 text-blue-700 ring-blue-200',
  Ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const money = (amount) => `$${amount.toFixed(2)}`
</script>

<template>
  <AdminLayout>
    <div>
      <header class="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <RouterLink to="/admin" class="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
            <ArrowLeft :size="16" /> Back to dashboard
          </RouterLink>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Admin operations</p>
          <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Order management</h1>
          <p class="mt-2 text-sm text-slate-500">Review and manage restaurant orders.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink to="/admin" class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
            <LayoutDashboard :size="16" /> Dashboard
          </RouterLink>
          <RouterLink to="/admin/orders/cancellations" class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
            <XCircle :size="16" /> Cancellation history
          </RouterLink>
          <RouterLink to="/admin/orders/create" class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-900">
            <Plus :size="16" /> Create order
          </RouterLink>
        </div>
      </header>

      <section class="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Order summary">
        <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-sm font-medium text-slate-500">Total orders</p>
          <p class="mt-2 text-3xl font-bold text-slate-900">{{ orders.length }}</p>
        </article>
        <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-sm font-medium text-slate-500">Pending</p>
          <p class="mt-2 text-3xl font-bold text-amber-600">{{ orders.filter((order) => order.status === 'Pending').length }}</p>
        </article>
        <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-sm font-medium text-slate-500">In progress</p>
          <p class="mt-2 text-3xl font-bold text-blue-600">{{ orders.filter((order) => order.status === 'In progress').length }}</p>
        </article>
        <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-sm font-medium text-slate-500">Ready to serve</p>
          <p class="mt-2 text-3xl font-bold text-emerald-700">{{ orders.filter((order) => order.status === 'Ready').length }}</p>
        </article>
      </section>

      <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 class="text-lg font-bold text-slate-900">Orders</h2>
            <p class="mt-1 text-sm text-slate-500">{{ visibleOrders.length }} orders shown</p>
          </div>
          <label class="relative block w-full lg:max-w-sm">
            <Search :size="17" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="search" type="search" placeholder="Search order, table, or customer" class="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
        </div>

        <div class="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-3">
          <button v-for="filter in filters" :key="filter" type="button" class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition" :class="activeFilter === filter ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" @click="activeFilter = filter">
            {{ filter }}
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th class="px-5 py-3 font-semibold">Order</th>
                <th class="px-4 py-3 font-semibold">Customer / table</th>
                <th class="px-4 py-3 font-semibold">Items</th>
                <th class="px-4 py-3 font-semibold">Time</th>
                <th class="px-4 py-3 font-semibold">Status</th>
                <th class="px-4 py-3 text-right font-semibold">Total</th>
                <th class="px-5 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="order in visibleOrders" :key="order.id" class="hover:bg-slate-50/70">
                <td class="whitespace-nowrap px-5 py-4 font-bold text-emerald-900">#{{ order.id }}</td>
                <td class="px-4 py-4">
                  <p class="font-semibold text-slate-800">{{ order.customer }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">{{ order.table }}</p>
                </td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-600">{{ order.items }} items</td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-600"><span class="inline-flex items-center gap-1.5"><Clock3 :size="14" />{{ order.createdAt }}</span></td>
                <td class="whitespace-nowrap px-4 py-4"><span class="rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset" :class="statusClasses[order.status]">{{ order.status }}</span></td>
                <td class="whitespace-nowrap px-4 py-4 text-right font-bold text-slate-900">{{ money(order.total) }}</td>
                <td class="whitespace-nowrap px-5 py-4 text-right">
                  <RouterLink :to="`/admin/orders/${order.id}`" class="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:text-emerald-950">View <ArrowRight :size="14" /></RouterLink>
                </td>
              </tr>
              <tr v-if="visibleOrders.length === 0">
                <td colspan="7" class="px-5 py-14 text-center">
                  <ClipboardList :size="28" class="mx-auto text-slate-300" />
                  <p class="mt-3 font-semibold text-slate-700">No orders found</p>
                  <p class="mt-1 text-sm text-slate-500">Try another search or status filter.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
          <span>Showing {{ visibleOrders.length }} of {{ orders.length }} orders</span>
          <span class="inline-flex items-center gap-1"><ArrowLeft :size="13" /> Page 1 <ArrowRight :size="13" /></span>
        </footer>
      </section>
    </div>
  </AdminLayout>
</template>
