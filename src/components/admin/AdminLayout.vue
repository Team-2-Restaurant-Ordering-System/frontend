<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../../composables/useAuth'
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
import { useToast } from '../../composables/useToast'

defineProps({
  section: { type: String, default: 'Operations' },
  title: { type: String, default: 'Overview' }
})

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { user, roleName, hasAnyPermission, logout } = useAuth()
const sidebarOpen = ref(false)
const menuOpen = ref(route.path.startsWith('/admin/menu-management'))
const billingOpen = ref(route.path.startsWith('/admin/billing') || route.path === '/cashier')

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
  { label: 'Notifications', icon: Bell, to: '/admin/staff?tab=notifications', permissions: [] },
  { label: 'My Profile', icon: CircleUser, to: '/admin/staff?tab=profile', permissions: [] },
  { label: 'Settings', icon: Settings, to: '/admin/settings', permissions: ['view_dashboard'] }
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

const userInitials = computed(() => {
  const name = user.value?.name || 'Marcus Vance'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
})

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
  if (targetPath === '/admin/billing' && route.path === '/cashier') return true
  if (item.exact) return route.path === targetPath
  if (item.to === '/admin/billing/receipts' && route.path.startsWith('/admin/billing/receipts')) {
    return true
  }
  return route.path === targetPath || route.path.startsWith(targetPath + '/')
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
    <!-- Top Header Bar -->
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6 print:hidden">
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
          to="/home"
          class="btn-3d-secondary !px-2.5 !py-1.5"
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
            {{ userInitials }}
          </div>
          <div class="hidden text-left sm:block">
            <p class="text-xs font-bold text-slate-800">{{ user?.name || 'Marcus Vance' }}</p>
            <p class="text-[11px] capitalize text-slate-500">{{ roleName || 'Head Floor Manager' }}</p>
          </div>
          <ChevronDown :size="14" class="hidden text-slate-400 sm:block" />
        </div>
      </div>
    </header>

    <!-- Mobile Backdrop -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden print:hidden"
      @click="sidebarOpen = false"
    ></div>

    <!-- Sidebar Navigation -->
    <aside
      class="fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out lg:translate-x-0 print:hidden"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex h-full flex-col justify-between overflow-y-auto p-4">
        <nav class="space-y-6" aria-label="Admin Navigation">
          <!-- Operations Group -->
          <div v-if="visibleOperationLinks.length">
            <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Operations
            </p>
            <div class="space-y-1">
              <template v-for="item in visibleOperationLinks" :key="item.label">
                <div v-if="item.children">
                  <button
                    type="button"
                    class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    @click="billingOpen = !billingOpen"
                  >
                    <component :is="item.icon" :size="18" />
                    <span class="flex-1 text-left">{{ item.label }}</span>
                    <ChevronDown :size="14" class="text-slate-400 transition" :class="billingOpen ? 'rotate-180' : ''" />
                  </button>
                  <div v-if="billingOpen" class="mt-1 space-y-1 pl-9">
                    <router-link
                      v-for="child in item.children"
                      :key="child.label"
                      :to="child.to"
                      class="block rounded-lg px-3 py-1.5 text-sm transition"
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
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  :class="
                    isActive(item)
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
          <div v-if="visibleManagementLinks.length">
            <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Management
            </p>
            <div class="space-y-1">
              <template v-for="item in visibleManagementLinks" :key="item.label">
                <div v-if="item.children">
                  <button
                    type="button"
                    class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    @click="menuOpen = !menuOpen"
                  >
                    <component :is="item.icon" :size="18" />
                    <span class="flex-1 text-left">{{ item.label }}</span>
                    <ChevronDown :size="14" class="text-slate-400 transition" :class="menuOpen ? 'rotate-180' : ''" />
                  </button>
                  <div v-if="menuOpen" class="mt-1 space-y-1 pl-9">
                    <router-link
                      v-for="child in item.children"
                      :key="child.label"
                      :to="child.to"
                      class="block rounded-lg px-3 py-1.5 text-sm transition"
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
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  :class="
                    isActive(item)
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

          <!-- Account Group -->
          <div>
            <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Account
            </p>
            <div class="space-y-1">
              <template v-for="item in visibleAccountLinks" :key="item.label">
                <router-link
                  v-if="item.to"
                  :to="item.to"
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                  :class="
                    isActive(item)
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
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
                  :class="item.danger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
                  @click="item.label === 'Logout' ? handleLogout() : null"
                >
                  <component :is="item.icon" :size="18" />
                  <span class="flex-1 text-left">{{ item.label }}</span>
                </button>
              </template>
            </div>
          </div>
        </nav>

        <!-- Sidebar Footer Status & Logout -->
        <div class="mt-4 space-y-2.5 rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs">
          <div>
            <div class="flex items-center justify-between text-slate-500">
              <span>POS Sync</span>
              <span class="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <span class="size-1.5 rounded-full bg-emerald-500"></span> Connected
              </span>
            </div>
            <p class="mt-0.5 text-[11px] text-slate-400">8/8 Terminals Online</p>
          </div>
          <button
            type="button"
            class="btn-3d-danger-soft w-full"
            @click="handleLogout"
          >
            <LogOut :size="14" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Content Body -->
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
