<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'
import { getServicePeriodLabel } from '../utils/servicePeriod'
import Notifications from '../pages/admin/Dashbord/Notifications.vue'
import Profile from '../pages/admin/Dashbord/Profile.vue'
import BrandLogo from '../components/BrandLogo.vue'
import {
  Armchair,
  Bell,
  ChartNoAxesCombined,
  ChefHat,
  ChevronDown,
  CircleUser,
  CookingPot,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  WalletCards,
  X
} from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const { user, roleName, hasAnyPermission, logout } = useAuth()
const serviceLabel = computed(() => `${getServicePeriodLabel()} Active`)
const sidebarOpen = ref(false)
const menuOpen = ref(route.path.startsWith('/admin/menu-management'))
const billingOpen = ref(route.path.startsWith('/admin/billing'))

const operationLinks = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin', exact: true, permissions: ['view_dashboard'] },
  { label: 'Restaurant Tables', icon: CookingPot, to: '/admin/tables', permissions: ['manage_tables', 'create_orders'] },
  { label: 'Dining Sessions', icon: Armchair, to: '/admin/sessions', permissions: ['manage_tables', 'create_orders'] },
  { label: 'Orders', icon: ReceiptText, to: '/admin/orders', permissions: ['view_orders'] },
  { label: 'Kitchen & Bar', icon: UtensilsCrossed, to: '/admin/kitchen-bar', permissions: ['manage_kitchen', 'view_orders'] },
  {
    label: 'Billing & Cashier',
    icon: WalletCards,
    key: 'billing',
    permissions: ['manage_payments'],
    children: [
      { label: 'Billing & Checkout', to: '/admin/billing', exact: true },
      { label: 'Payment History', to: '/admin/billing/payments' },
      { label: 'Receipt History', to: '/admin/billing/receipts' },
      { label: 'Settlement History', to: '/admin/billing/settlements' }
    ]
  }
]

const managementLinks = [
  {
    label: 'Menu Management',
    icon: ChefHat,
    key: 'menu',
    permissions: ['manage_menu', 'manage_categories'],
    children: [
      { label: 'Categories', to: '/admin/menu-management/categories' },
      { label: 'Menu Items', to: '/admin/menu-management/items' }
    ]
  },
  { label: 'Staff Management', icon: Users, to: '/admin/staff', exact: true, permissions: ['manage_users'] },
  { label: 'Roles & Permissions', icon: ShieldCheck, to: '/admin/staff?tab=roles', permissions: ['manage_roles', 'manage_permissions'] },
  { label: 'Reports', icon: ChartNoAxesCombined, to: '/admin/staff?tab=reports', permissions: ['view_reports'] },
  { label: 'Audit Logs', icon: FileText, to: '/admin/staff?tab=audit', permissions: ['view_audit_logs'] }
]

const accountLinks = [
  { label: 'Notifications', icon: Bell, to: '/admin/staff?tab=notifications', permissions: ['manage_users'] },
  { label: 'My Profile', icon: CircleUser, to: '/admin/profile' },
  { label: 'Settings', icon: Settings, to: '/admin/settings', permissions: ['view_dashboard'] },
  { label: 'Logout', icon: LogOut, danger: true }
]

const visibleOperationLinks = computed(() =>
  operationLinks.filter((item) => !item.permissions?.length || hasAnyPermission(...item.permissions))
)

const visibleManagementLinks = computed(() =>
  managementLinks.filter((item) => !item.permissions?.length || hasAnyPermission(...item.permissions))
)

const visibleAccountLinks = computed(() =>
  accountLinks.filter((item) => !item.permissions?.length || hasAnyPermission(...item.permissions))
)

async function handleLogout() {
  sidebarOpen.value = false
  await logout()
  router.push('/login')
}

function isActive(item) {
  if (!item.to) return false
  const [targetPath, targetQuery] = item.to.split('?')
  if (targetQuery) {
    const params = new URLSearchParams(targetQuery)
    if (route.path !== targetPath) return false
    for (const [k, v] of params.entries()) {
      if (route.query[k] !== v) return false
    }
    return true
  }
  if (item.to === '/admin/staff') {
    return route.path === '/admin/staff' && (!route.query.tab || route.query.tab === 'staff')
  }
  if (item.exact) return route.path === targetPath
  return route.path === targetPath || route.path.startsWith(targetPath + '/')
}
</script>

<template>
  <div class="min-h-screen bg-[#EFEAD8] font-sans text-[#1D3B30] antialiased">
    <!-- Top Header Bar -->
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-[#DFD7C1] bg-[#FAF7EE]/95 px-4 backdrop-blur-md lg:px-6">
      <div class="flex items-center gap-3">
        <button
          class="inline-flex size-9 items-center justify-center rounded-lg border border-[#DFD7C1] bg-white/80 text-[#1D4D3E] hover:bg-[#EFEAD8] lg:hidden"
          type="button"
          :aria-label="sidebarOpen ? 'Close navigation' : 'Open navigation'"
          @click="sidebarOpen = !sidebarOpen"
        >
          <X v-if="sidebarOpen" :size="18" />
          <Menu v-else :size="18" />
        </button>

        <router-link to="/admin" class="flex items-center">
          <BrandLogo compact subtitle="Admin Operations" />
        </router-link>

        <span class="ml-2 hidden rounded-full bg-[#F2C94C]/35 px-2.5 py-0.5 text-xs font-bold text-[#1D4D3E] lg:inline-block">
          v2.4 Live
        </span>
      </div>

      <div class="flex items-center gap-3 lg:gap-5">
        <!-- Live Service Status Pill -->
        <div class="hidden items-center gap-2 rounded-full border border-[#E5C965] bg-[#FDF5D7] px-3 py-1 text-xs font-semibold text-[#1D4D3E] md:flex">
          <span class="relative flex size-2">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D9A726] opacity-75"></span>
            <span class="relative inline-flex size-2 rounded-full bg-[#1D4D3E]"></span>
          </span>
          {{ serviceLabel }}
        </div>

        <!-- Back to Customer View Link -->
        <router-link
          to="/home"
          class="btn-3d-secondary !px-2.5 !py-1.5"
        >
          <span>Customer View</span>
          <ExternalLink :size="13" />
        </router-link>

        <Notifications />

        <div class="h-6 w-px bg-[#DFD7C1]"></div>

        <Profile />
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
      class="fixed bottom-0 left-0 top-16 z-40 w-[236px] border-r border-[#DFD7C1] bg-[#FAF7EE] transition-transform duration-200 ease-in-out lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="scrollbar-none flex h-full flex-col justify-between overflow-y-auto px-3 py-3.5">
        <nav class="space-y-4" aria-label="Admin Navigation">
          <!-- Operations Group -->
          <div v-if="visibleOperationLinks.length">
            <p class="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Operations
            </p>
            <div class="space-y-1">
              <template v-for="item in visibleOperationLinks" :key="item.label">
                <div v-if="item.children">
                  <button
                    type="button"
                    class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    @click="billingOpen = !billingOpen"
                  >
                    <component :is="item.icon" :size="20" class="shrink-0" />
                    <span class="flex-1 truncate text-left">{{ item.label }}</span>
                    <ChevronDown :size="14" class="shrink-0 text-slate-400 transition" :class="billingOpen ? 'rotate-180' : ''" />
                  </button>
                  <div v-if="billingOpen" class="mt-1 space-y-1 pl-9">
                    <router-link
                      v-for="child in item.children"
                      :key="child.label"
                      :to="child.to"
                      class="block truncate rounded-lg px-2.5 py-1.5 text-[13px] transition"
                      :class="
                        isActive(child)
                          ? 'bg-emerald-800 font-semibold text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      "
                      @click="sidebarOpen = false"
                    >
                      {{ child.label }}
                    </router-link>
                  </div>
                </div>

                <router-link
                  v-else-if="item.to"
                  :to="item.to"
                  class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  :class="
                    isActive(item)
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  "
                  @click="sidebarOpen = false"
                >
                  <component
                    :is="item.icon"
                    :size="20"
                    class="shrink-0"
                    :class="isActive(item) ? 'text-[#F2C94C]' : ''"
                  />
                  <span class="truncate">{{ item.label }}</span>
                </router-link>

                <button
                  v-else
                  type="button"
                  class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <component
                    :is="item.icon"
                    :size="20"
                    class="shrink-0"
                    :class="isActive(item) ? 'text-[#F2C94C]' : ''"
                  />
                  <span class="truncate">{{ item.label }}</span>
                </button>
              </template>
            </div>
          </div>

          <!-- Management Group -->
          <div v-if="visibleManagementLinks.length">
            <p class="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Management
            </p>
            <div class="space-y-1">
              <template v-for="item in visibleManagementLinks" :key="item.label">
                <div v-if="item.children">
                  <button
                    type="button"
                    class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    @click="menuOpen = !menuOpen"
                  >
                    <component :is="item.icon" :size="20" class="shrink-0" />
                    <span class="flex-1 truncate text-left">{{ item.label }}</span>
                    <ChevronDown :size="14" class="shrink-0 text-slate-400 transition" :class="menuOpen ? 'rotate-180' : ''" />
                  </button>
                  <div v-if="menuOpen" class="mt-1 space-y-1 pl-9">
                    <router-link
                      v-for="child in item.children"
                      :key="child.label"
                      :to="child.to"
                      class="block truncate rounded-lg px-2.5 py-1.5 text-[13px] transition"
                      :class="
                        isActive(child)
                          ? 'bg-emerald-800 font-semibold text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      "
                      @click="sidebarOpen = false"
                    >
                      {{ child.label }}
                    </router-link>
                  </div>
                </div>

                <router-link
                  v-else-if="item.to"
                  :to="item.to"
                  class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  :class="
                    isActive(item)
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  "
                  @click="sidebarOpen = false"
                >
                  <component
                    :is="item.icon"
                    :size="20"
                    class="shrink-0"
                    :class="isActive(item) ? 'text-[#F2C94C]' : ''"
                  />
                  <span class="flex-1 truncate text-left">{{ item.label }}</span>
                </router-link>

                <button
                  v-else
                  type="button"
                  class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <component
                    :is="item.icon"
                    :size="20"
                    class="shrink-0"
                    :class="isActive(item) ? 'text-[#F2C94C]' : ''"
                  />
                  <span class="flex-1 truncate text-left">{{ item.label }}</span>
                </button>
              </template>
            </div>
          </div>

          <!-- Account Group -->
          <div v-if="visibleAccountLinks.length">
            <p class="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Account
            </p>
            <div class="space-y-1">
              <template v-for="item in visibleAccountLinks" :key="item.label">
                <router-link
                  v-if="item.to"
                  :to="item.to"
                  class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  :class="
                    isActive(item)
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  "
                  @click="sidebarOpen = false"
                >
                  <component
                    :is="item.icon"
                    :size="20"
                    class="shrink-0"
                    :class="isActive(item) ? 'text-[#F2C94C]' : ''"
                  />
                  <span class="flex-1 truncate text-left">{{ item.label }}</span>
                </router-link>

                <button
                  v-else
                  type="button"
                  class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
                  :class="item.danger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
                  @click="item.label === 'Logout' ? handleLogout() : null"
                >
                  <component
                    :is="item.icon"
                    :size="20"
                    class="shrink-0"
                    :class="isActive(item) ? 'text-[#F2C94C]' : ''"
                  />
                  <span class="flex-1 truncate text-left">{{ item.label }}</span>
                </button>
              </template>
            </div>
          </div>
        </nav>

        <!-- Sidebar Footer Account & POS Sync Indicator -->
        <div class="mt-4 space-y-2">
          <div v-if="user" class="rounded-xl border border-[#DFD7C1] bg-white/80 px-3 py-2.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <p class="truncate font-bold text-[#1D4D3E]">{{ user.name }}</p>
              <span class="shrink-0 rounded-md bg-[#EFEAD8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1D4D3E]">#{{ user.id }}</span>
            </div>
            <p class="mt-0.5 truncate text-[11px] capitalize text-[#5A6B62]">Role: <strong class="text-[#1D4D3E]">{{ roleName || user.role?.name || 'user' }}</strong></p>
          </div>

          <div class="rounded-xl border border-[#DFD7C1] bg-[#EFEAD8]/70 p-3 text-xs">
            <div class="flex items-center justify-between text-[#4E5D55]">
              <span>POS Sync</span>
              <span class="inline-flex items-center gap-1 font-semibold text-[#1D4D3E]">
                <span class="size-1.5 rounded-full bg-[#1D4D3E]"></span> Connected
              </span>
            </div>
            <p class="mt-0.5 text-[11px] text-[#6B7A72]">{{ serviceLabel }}</p>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Content Body -->
    <main class="min-h-screen pt-16 lg:pl-[236px]">
      <div class="w-full max-w-[1680px] px-3 py-2.5 sm:px-4 sm:py-3">
        <slot />
      </div>
    </main>
  </div>
</template>
