<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import {
  Armchair, ArrowLeft, Bell, Check, ChefHat, ChevronDown, Clock3,
  CookingPot, ChartNoAxesCombined, ExternalLink, FileText, LayoutDashboard,
  MapPin, Menu, ReceiptText, ShieldCheck, UtensilsCrossed, Users, UserRound,
  WalletCards, X,
} from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const sidebarOpen = ref(false)
const orderId = computed(() => String(route.params.orderId || 'ORD-1094'))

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

// Demo order data, matching the records used by the order management screen.
const sampleOrders = {
  'ORD-1094': { customer: 'Olivia Martin', table: 'T-02 Main', status: 'Ready', createdAt: '12:42 PM', items: 4, total: 142 },
  'ORD-1093': { customer: 'Noah Williams', table: 'P-01 Patio', status: 'In progress', createdAt: '12:39 PM', items: 3, total: 84.5 },
  'ORD-1092': { customer: 'Emma Johnson', table: 'T-04 Main', status: 'Pending', createdAt: '12:35 PM', items: 2, total: 68 },
  'ORD-1091': { customer: 'Liam Brown', table: 'BAR-03 Lounge', status: 'Completed', createdAt: '12:21 PM', items: 5, total: 119 },
  'ORD-1090': { customer: 'Ava Davis', table: 'T-08 Main', status: 'Completed', createdAt: '12:08 PM', items: 6, total: 212 },
  'ORD-1089': { customer: 'Ethan Wilson', table: 'P-04 Patio', status: 'Cancelled', createdAt: '11:54 AM', items: 2, total: 54 },
}

const order = computed(() => sampleOrders[orderId.value] || {
  customer: 'New customer', table: 'Table not assigned', status: 'Pending', createdAt: 'Just now', items: 0, total: 0,
})
const storedOrders = (() => {
  try { return JSON.parse(localStorage.getItem('admin-order-statuses') || '{}') } catch { return {} }
})()
const selectedStatus = ref(storedOrders[orderId.value]?.status || order.value.status)
const note = ref('')
const saved = ref(false)

const statuses = [
  { name: 'Pending', description: 'Order received and waiting to be prepared.', tone: 'amber', marker: '1' },
  { name: 'In progress', description: 'The kitchen is preparing this order.', tone: 'blue', marker: '2' },
  { name: 'Ready', description: 'The order is ready to serve or collect.', tone: 'emerald', marker: '3' },
  { name: 'Completed', description: 'The order has been served and closed.', tone: 'slate', marker: '4' },
  { name: 'Cancelled', description: 'The order will not be fulfilled.', tone: 'rose', marker: '×' },
]

const statusTone = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'In progress': 'bg-blue-50 text-blue-700 ring-blue-200',
  Ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
}

function saveStatus() {
  // Keep the change available across this demo's page navigation.
  try {
    const savedOrders = JSON.parse(localStorage.getItem('admin-order-statuses') || '{}')
    savedOrders[orderId.value] = { status: selectedStatus.value, note: note.value.trim(), updatedAt: new Date().toISOString() }
    localStorage.setItem('admin-order-statuses', JSON.stringify(savedOrders))
  } catch {
    // The page can still complete the update if browser storage is unavailable.
  }
  saved.value = true
  window.setTimeout(() => router.push(`/admin/orders/${orderId.value}`), 700)
}
</script>

<template>
  <AdminLayout>
    <div class="mx-auto max-w-5xl">
      <header class="mb-8">
        <RouterLink :to="`/admin/orders/${orderId}`" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
          <ArrowLeft :size="16" /> Back to order details
        </RouterLink>
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Order management</p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Update order status</h1>
        <p class="mt-2 text-sm text-slate-500">Change the progress for <span class="font-semibold text-slate-700">#{{ orderId }}</span>.</p>
      </header>

      <div class="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div class="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="font-bold text-slate-900">Select a status</h2>
              <p class="mt-1 text-sm text-slate-500">Choose the latest progress for this order.</p>
            </div>
            <span class="w-fit rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset" :class="statusTone[selectedStatus]">Current: {{ order.status }}</span>
          </div>

          <div class="mt-5 space-y-3">
            <label v-for="status in statuses" :key="status.name" class="flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition" :class="selectedStatus === status.name ? 'border-emerald-700 bg-emerald-50/50 ring-2 ring-emerald-100' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'">
              <input v-model="selectedStatus" class="mt-1 size-4 accent-emerald-800" type="radio" name="order-status" :value="status.name" />
              <span class="grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold" :class="statusTone[status.name]">{{ status.marker }}</span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-slate-900">{{ status.name }}</span>
                <span class="mt-1 block text-sm text-slate-500">{{ status.description }}</span>
              </span>
              <Check v-if="selectedStatus === status.name" :size="18" class="mt-1 shrink-0 text-emerald-800" />
            </label>
          </div>

          <label class="mt-6 block text-sm font-semibold text-slate-700">
            Update note <span class="font-normal text-slate-400">(optional)</span>
            <textarea v-model="note" rows="3" placeholder="Add a short note for the team" class="mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"></textarea>
          </label>

          <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <RouterLink :to="`/admin/orders/${orderId}`" class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</RouterLink>
            <button type="button" :disabled="saved" class="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-default disabled:opacity-80" @click="saveStatus">
              <Check :size="16" /> {{ saved ? 'Status saved' : 'Save status' }}
            </button>
          </div>
        </section>

        <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">Order summary</h2>
          <div class="mt-5 space-y-4 border-b border-slate-100 pb-5 text-sm">
            <div class="flex items-start gap-3"><UserRound :size="17" class="mt-0.5 text-slate-400" /><div><p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Customer</p><p class="mt-1 font-semibold text-slate-800">{{ order.customer }}</p></div></div>
            <div class="flex items-start gap-3"><MapPin :size="17" class="mt-0.5 text-slate-400" /><div><p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Table</p><p class="mt-1 font-semibold text-slate-800">{{ order.table }}</p></div></div>
            <div class="flex items-start gap-3"><Clock3 :size="17" class="mt-0.5 text-slate-400" /><div><p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Placed</p><p class="mt-1 font-semibold text-slate-800">Today, {{ order.createdAt }}</p></div></div>
          </div>
          <div class="flex justify-between pt-5 text-sm text-slate-600"><span>{{ order.items }} items</span><span class="font-bold text-slate-900">${{ order.total.toFixed(2) }}</span></div>
          <p class="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">Status changes are saved in this browser for the current demo session.</p>
        </aside>
      </div>
    </div>
  </AdminLayout>
</template>
