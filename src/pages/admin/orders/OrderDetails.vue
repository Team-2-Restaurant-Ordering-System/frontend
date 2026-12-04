<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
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
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div class="flex items-center gap-3">
        <button type="button" class="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden" :aria-label="sidebarOpen ? 'Close navigation' : 'Open navigation'" @click="sidebarOpen = !sidebarOpen"><X v-if="sidebarOpen" :size="18" /><Menu v-else :size="18" /></button>
        <RouterLink to="/admin" class="flex items-center gap-2.5"><span class="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white shadow-sm"><UtensilsCrossed :size="18" /></span><span class="leading-tight"><span class="block text-base font-bold tracking-tight text-slate-900">RestaurantOS</span><span class="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Admin Operations</span></span></RouterLink>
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
          <div><p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Operations</p><div class="space-y-1"><component :is="item.to ? RouterLink : 'button'" v-for="item in operationLinks" :key="item.label" :to="item.to" type="button" class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition" :class="item.active ? 'bg-emerald-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'" @click="sidebarOpen = false"><component :is="item.icon" :size="18" /><span>{{ item.label }}</span></component></div></div>
          <div><p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Management</p><div class="space-y-1"><component :is="item.to ? RouterLink : 'button'" v-for="item in managementLinks" :key="item.label" :to="item.to" type="button" class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900" @click="sidebarOpen = false"><component :is="item.icon" :size="18" /><span class="flex-1 text-left">{{ item.label }}</span><ChevronDown v-if="item.label === 'Menu Management'" :size="14" class="text-slate-400" /></component></div></div>
        </nav>
        <div class="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"><div class="flex items-center justify-between text-slate-500"><span>POS Sync</span><span class="inline-flex items-center gap-1 font-semibold text-emerald-700"><span class="size-1.5 rounded-full bg-emerald-500"></span>Connected</span></div><p class="mt-1 text-[11px] text-slate-400">8/8 Terminals Online</p></div>
      </div>
    </aside>

    <main class="min-h-screen px-4 pb-8 pt-24 text-slate-800 sm:px-6 lg:pl-[17rem] lg:pr-10">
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
  </main>
  </div>
</template>
