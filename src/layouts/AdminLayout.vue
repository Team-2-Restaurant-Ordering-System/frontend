<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  Armchair,
  Bell,
  ChartNoAxesCombined,
  ChefHat,
  ChevronDown,
  CookingPot,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Menu,
  ReceiptText,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  WalletCards,
  X
} from '@lucide/vue'

const route = useRoute()
const sidebarOpen = ref(false)

const operationLinks = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { label: 'Restaurant Tables', icon: CookingPot, to: '/admin/tables' },
  { label: 'Dining Sessions', icon: Armchair, to: '/admin/sessions' },
  { label: 'Orders', icon: ReceiptText, to: '/admin/orders' },
  { label: 'Kitchen & Bar', icon: UtensilsCrossed, to: '/admin/kitchen-bar' },
  { label: 'Billing & Cashier', icon: WalletCards, to: '/admin/billing' }
]

const managementLinks = [
  { label: 'Menu Management', icon: ChefHat, to: '/admin/menu-management' },
  { label: 'Staff Management', icon: Users },
  { label: 'Roles & Permissions', icon: ShieldCheck },
  { label: 'Reports', icon: ChartNoAxesCombined },
  { label: 'Audit Logs', icon: FileText }
]

function isActive(to) {
  if (!to) return false
  return route.path === to
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
    <!-- Top Header Bar -->
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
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

        <router-link to="/admin" class="flex items-center gap-2.5">
          <div class="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white shadow-sm">
            <UtensilsCrossed :size="18" />
          </div>
          <div class="leading-tight">
            <span class="block text-base font-bold tracking-tight text-slate-900">RestaurantOS</span>
            <span class="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Admin Operations</span>
          </div>
        </router-link>

        <span class="ml-2 hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 lg:inline-block">
          v2.4 Live
        </span>
      </div>

      <div class="flex items-center gap-3 lg:gap-5">
        <!-- Live Service Status Pill -->
        <div class="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-medium text-emerald-800 md:flex">
          <span class="relative flex size-2">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex size-2 rounded-full bg-emerald-600"></span>
          </span>
          Lunch Service Active
        </div>

        <!-- Back to Customer View Link -->
        <router-link
          to="/"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <span>Customer View</span>
          <ExternalLink :size="13" />
        </router-link>

        <!-- Notifications -->
        <button
          class="relative grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
          type="button"
          aria-label="Notifications"
        >
          <Bell :size="18" />
          <span class="absolute right-2 top-2 size-2 rounded-full bg-rose-500"></span>
        </button>

        <div class="h-6 w-px bg-slate-200"></div>

        <!-- User Profile Pill -->
        <div class="flex items-center gap-2.5">
          <div class="grid size-8 place-items-center rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-xs font-bold text-white shadow-sm">
            MV
          </div>
          <div class="hidden text-left sm:block">
            <p class="text-xs font-bold text-slate-800">Marcus Vance</p>
            <p class="text-[11px] text-slate-500">Head Floor Manager</p>
          </div>
          <ChevronDown :size="14" class="hidden text-slate-400 sm:block" />
        </div>
      </div>
    </header>

    <!-- Mobile Backdrop -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
      @click="sidebarOpen = false"
    ></div>

    <!-- Sidebar Navigation -->
    <aside
      class="fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex h-full flex-col justify-between overflow-y-auto p-4">
        <nav class="space-y-6" aria-label="Admin Navigation">
          <!-- Operations Group -->
          <div>
            <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Operations
            </p>
            <div class="space-y-1">
              <template v-for="item in operationLinks" :key="item.label">
                <router-link
                  v-if="item.to"
                  :to="item.to"
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition"
                  :class="
                    isActive(item.to)
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  "
                  @click="sidebarOpen = false"
                >
                  <component :is="item.icon" :size="18" />
                  <span>{{ item.label }}</span>
                </router-link>
                <button
                  v-else
                  type="button"
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <component :is="item.icon" :size="18" />
                  <span>{{ item.label }}</span>
                </button>
              </template>
            </div>
          </div>

          <!-- Management Group -->
          <div>
            <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Management
            </p>
            <div class="space-y-1">
              <template v-for="item in managementLinks" :key="item.label">
                <router-link
                  v-if="item.to"
                  :to="item.to"
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition"
                  :class="
                    isActive(item.to)
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  "
                  @click="sidebarOpen = false"
                >
                  <component :is="item.icon" :size="18" />
                  <span class="flex-1 text-left">{{ item.label }}</span>
                </router-link>
                <button
                  v-else
                  type="button"
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <component :is="item.icon" :size="18" />
                  <span class="flex-1 text-left">{{ item.label }}</span>
                </button>
              </template>
            </div>
          </div>
        </nav>

        <!-- Sidebar Footer Status -->
        <div class="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
          <div class="flex items-center justify-between text-slate-500">
            <span>POS Sync</span>
            <span class="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <span class="size-1.5 rounded-full bg-emerald-500"></span> Connected
            </span>
          </div>
          <p class="mt-1 text-[11px] text-slate-400">8/8 Terminals Online</p>
        </div>
      </div>
    </aside>

    <!-- Main Content Body -->
    <main class="min-h-screen pt-16 lg:pl-64">
      <div class="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <slot />
      </div>
    </main>
  </div>
</template>
