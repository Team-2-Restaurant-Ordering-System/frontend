<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  Armchair, Bell, BadgeDollarSign, ChartNoAxesCombined, ChefHat, ChevronDown, CircleUser,
  CookingPot, CreditCard, FileText, LayoutDashboard, LogOut, Menu, Receipt, ReceiptText,
  RefreshCw, Settings, ShieldCheck, Users, UtensilsCrossed, WalletCards, X, Clock3,
} from '@lucide/vue'
import { useToast } from '../../composables/useToast'

// Shared admin shell: sidebar + top bar. Pages pass `section` and `title` for the breadcrumb.
defineProps({
  section: { type: String, default: 'Operations' },
  title: { type: String, default: 'Overview' },
})

const route = useRoute()
const toast = useToast()
const sidebarOpen = ref(false)
const menuOpen = ref(route.path.startsWith('/admin/menu-management'))

const clock = ref(new Date())
const timer = setInterval(() => (clock.value = new Date()), 1000)
onBeforeUnmount(() => clearInterval(timer))
const clockText = computed(() => clock.value.toLocaleTimeString('en-US'))

// Items with `to` are real pages; the others are placeholders for teammates' pages.
const groups = [
  {
    title: 'Operations',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, to: '/admin', exact: true },
      { label: 'Restaurant Tables', icon: CookingPot, to: '/admin/tables' },
      { label: 'Dining Sessions', icon: Armchair, to: '/admin/sessions' },
      { label: 'Orders', icon: ReceiptText, to: '/admin/orders' },
      { label: 'Kitchen & Bar', icon: UtensilsCrossed, to: '/admin/kitchen-bar' },
      { label: 'Billing & Checkout', icon: WalletCards, to: '/admin/billing', exact: true },
      { label: 'Payment History', icon: CreditCard, to: '/admin/billing/payments' },
      { label: 'Receipt History', icon: Receipt, to: '/admin/billing/receipts' },
      { label: 'Settlement History', icon: BadgeDollarSign, to: '/admin/billing/settlements' },
    ],
  },
  {
    title: 'Management',
    items: [
      {
        label: 'Menu Management',
        icon: ChefHat,
        children: [
          { label: 'Categories', to: '/admin/menu-management/categories' },
          { label: 'Menu Items', to: '/admin/menu-management/items' },
        ],
      },
      { label: 'Staff Management', icon: Users },
      { label: 'Roles & Permissions', icon: ShieldCheck },
      { label: 'Reports', icon: ChartNoAxesCombined },
      { label: 'Audit Logs', icon: FileText },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Notifications', icon: Bell, badge: 3 },
      { label: 'My Profile', icon: CircleUser },
      { label: 'Settings', icon: Settings },
      { label: 'Logout', icon: LogOut, danger: true },
    ],
  },
]

const isActive = (item) => {
  if (!item.to) return false
  if (item.exact) return route.path === item.to
  return route.path === item.to || route.path.startsWith(item.to + '/')
}

// Receipt pages highlight "Receipt History".
const itemActive = (item) =>
  isActive(item) || (item.to === '/admin/billing/receipts' && route.path.startsWith('/admin/billing/receipts'))

const base = 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition'
const activeCls = 'bg-[#1a3a2b] font-semibold text-white shadow-sm'
const idleCls = 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
</script>

<template>
  <div class="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
    <!-- Mobile backdrop -->
    <div v-if="sidebarOpen" class="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden print:hidden" @click="sidebarOpen = false"></div>

    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out lg:translate-x-0 print:hidden"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex h-16 shrink-0 items-center gap-2 px-6">
        <span class="text-lg font-bold tracking-tight text-[#1a3a2b]">CulinaryOS</span>
        <span class="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">v2.4</span>
      </div>
      <div class="mx-4 border-t border-slate-100"></div>

      <nav class="flex-1 space-y-5 overflow-y-auto p-4" aria-label="Admin navigation">
        <div v-for="g in groups" :key="g.title">
          <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{{ g.title }}</p>
          <div class="space-y-1">
            <template v-for="item in g.items" :key="item.label">
              <!-- Expandable item -->
              <div v-if="item.children">
                <button type="button" :class="[base, idleCls]" @click="menuOpen = !menuOpen">
                  <component :is="item.icon" :size="18" />
                  <span class="flex-1 text-left">{{ item.label }}</span>
                  <ChevronDown :size="14" class="text-slate-400 transition" :class="menuOpen ? 'rotate-180' : ''" />
                </button>
                <div v-if="menuOpen" class="mt-1 space-y-1 pl-9">
                  <router-link
                    v-for="c in item.children"
                    :key="c.label"
                    :to="c.to"
                    class="block rounded-lg px-3 py-1.5 text-sm transition"
                    :class="isActive(c) ? 'bg-[#1a3a2b] font-semibold text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
                    @click="sidebarOpen = false"
                  >
                    {{ c.label }}
                  </router-link>
                </div>
              </div>

              <!-- Link -->
              <router-link
                v-else-if="item.to"
                :to="item.to"
                :class="[base, itemActive(item) ? activeCls : idleCls]"
                @click="sidebarOpen = false"
              >
                <component :is="item.icon" :size="18" />
                <span>{{ item.label }}</span>
              </router-link>

              <!-- Placeholder -->
              <button
                v-else
                type="button"
                :class="[base, item.danger ? 'text-rose-600 hover:bg-rose-50' : idleCls]"
              >
                <component :is="item.icon" :size="18" />
                <span class="flex-1 text-left">{{ item.label }}</span>
                <span v-if="item.badge" class="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">{{ item.badge }}</span>
              </button>
            </template>
          </div>
        </div>
      </nav>

      <div class="flex shrink-0 items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <span class="inline-flex items-center gap-2"><span class="size-2 rounded-full bg-emerald-600"></span> Pass Terminals (8/8)</span>
        <RefreshCw :size="13" class="text-slate-400" />
      </div>
    </aside>

    <!-- Top bar -->
    <header class="fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:left-64 lg:px-8 print:hidden">
      <div class="flex items-center gap-3">
        <button
          class="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
          type="button"
          :aria-label="sidebarOpen ? 'Close navigation' : 'Open navigation'"
          @click="sidebarOpen = !sidebarOpen"
        >
          <X v-if="sidebarOpen" :size="18" />
          <Menu v-else :size="18" />
        </button>
        <div class="flex items-center gap-2 text-xs text-slate-500">
          <span>{{ section }}</span>
          <span>›</span>
          <span class="font-semibold text-slate-900">{{ title }}</span>
        </div>
      </div>

      <div class="flex items-center gap-3 lg:gap-5">
        <div class="hidden items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-900 md:flex">
          <span class="size-1.5 rounded-full bg-emerald-700"></span> Lunch Service • Active
        </div>
        <div class="hidden items-center gap-1.5 text-xs text-slate-600 sm:flex">
          <Clock3 :size="14" /> {{ clockText }}
        </div>
        <button class="relative grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" type="button" aria-label="Notifications">
          <Bell :size="18" />
          <span class="absolute right-2 top-2 size-2 rounded-full bg-amber-500"></span>
        </button>
        <div class="flex items-center gap-2.5">
          <div class="grid size-9 place-items-center rounded-full bg-gradient-to-tr from-emerald-800 to-teal-500 text-xs font-bold text-white">MV</div>
          <div class="hidden text-left leading-tight sm:block">
            <p class="text-xs font-bold text-slate-800">Chef Marcus V.</p>
            <p class="text-[11px] text-slate-500">Head Maitre d'</p>
          </div>
          <ChevronDown :size="14" class="hidden text-slate-400 sm:block" />
        </div>
      </div>
    </header>

    <main class="min-h-screen pt-16 lg:pl-64 print:p-0">
      <div class="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8 print:p-0">
        <slot />
      </div>
    </main>

    <!-- Toast -->
    <div
      v-if="toast.message.value"
      class="fixed bottom-6 right-6 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg print:hidden"
      role="status"
    >
      {{ toast.message.value }}
    </div>
  </div>
</template>
