<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import {
  Armchair, ArrowLeft, ArrowRight, Bell, ChefHat, ChevronDown, Clock3,
  CookingPot, ChartNoAxesCombined, ExternalLink, FileText, LayoutDashboard,
  MapPin, Menu, ReceiptText, ShieldCheck, UtensilsCrossed, Users, UserRound,
  WalletCards, X,
} from '@lucide/vue'

const route = useRoute()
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

// Demo record for the order detail layout; replace with the saved order data when an API is connected.
const order = {
  customer: 'Olivia Martin',
  table: 'T-02 Main',
  status: 'Ready',
  createdAt: 'Today, 12:42 PM',
  notes: 'No shellfish. Sauce on the side, please.',
  items: [
    { name: 'Pan-Seared Halibut', detail: 'Lemon butter, seasonal greens', quantity: 2, price: 34 },
    { name: 'Ribeye Steak', detail: 'Medium rare, roasted garlic', quantity: 1, price: 48 },
    { name: 'Burrata Salad', detail: 'Heirloom tomato, basil', quantity: 1, price: 18 },
  ],
}

const subtotal = computed(() => order.items.reduce((sum, item) => sum + item.price * item.quantity, 0))
const tax = computed(() => subtotal.value * 0.08)
const total = computed(() => subtotal.value + tax.value)
const currency = (amount) => `$${amount.toFixed(2)}`
</script>

<template>
  <AdminLayout>
    <div class="mx-auto max-w-6xl">
      <header class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <RouterLink to="/admin/orders" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
            <ArrowLeft :size="16" /> Back to orders
          </RouterLink>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Order details</p>
          <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">#{{ orderId }}</h1>
          <p class="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-500"><Clock3 :size="15" /> Placed {{ order.createdAt }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <RouterLink to="/admin" class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <LayoutDashboard :size="16" /> Dashboard
          </RouterLink>
          <span class="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">{{ order.status }}</span>
          <RouterLink :to="`/admin/orders/${orderId}/status`" class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900">Update status <ArrowRight :size="15" /></RouterLink>
        </div>
      </header>

      <div class="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div class="space-y-6">
          <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div class="flex items-center gap-2">
              <UserRound :size="18" class="text-emerald-800" />
              <h2 class="font-bold text-slate-900">Customer and service</h2>
            </div>
            <div class="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Customer</p>
                <p class="mt-1 font-semibold text-slate-800">{{ order.customer }}</p>
              </div>
              <div>
                <p class="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-400"><MapPin :size="13" /> Table</p>
                <p class="mt-1 font-semibold text-slate-800">{{ order.table }}</p>
              </div>
            </div>
          </section>

          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div class="border-b border-slate-100 p-5 sm:px-6">
              <h2 class="font-bold text-slate-900">Items ordered</h2>
              <p class="mt-1 text-sm text-slate-500">{{ order.items.reduce((sum, item) => sum + item.quantity, 0) }} items</p>
            </div>
            <div class="divide-y divide-slate-100 px-5 sm:px-6">
              <div v-for="item in order.items" :key="item.name" class="flex items-start justify-between gap-4 py-4">
                <div>
                  <p class="font-semibold text-slate-800">{{ item.name }} <span class="font-normal text-slate-500">× {{ item.quantity }}</span></p>
                  <p class="mt-1 text-sm text-slate-500">{{ item.detail }}</p>
                </div>
                <span class="shrink-0 font-semibold text-slate-800">{{ currency(item.price * item.quantity) }}</span>
              </div>
            </div>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="font-bold text-slate-900">Kitchen notes</h2>
            <p class="mt-2 text-sm leading-6 text-slate-600">{{ order.notes || 'No special instructions.' }}</p>
          </section>
        </div>

        <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">Payment summary</h2>
          <div class="mt-5 space-y-3 border-b border-slate-100 pb-5 text-sm">
            <div class="flex justify-between text-slate-600"><span>Subtotal</span><span>{{ currency(subtotal) }}</span></div>
            <div class="flex justify-between text-slate-600"><span>Tax (8%)</span><span>{{ currency(tax) }}</span></div>
          </div>
          <div class="flex justify-between py-5 text-base font-bold text-slate-900"><span>Total</span><span>{{ currency(total) }}</span></div>
          <p class="rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-500">Payment status is managed at checkout.</p>
          <RouterLink to="/admin/orders" class="mt-5 block rounded-lg border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Return to order list</RouterLink>
        </aside>
      </div>
    </div>
  </AdminLayout>
</template>
