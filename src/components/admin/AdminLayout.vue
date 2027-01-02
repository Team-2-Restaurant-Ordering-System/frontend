<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../../composables/useAuth'
import Notifications from '../../pages/admin/Dashbord/Notifications.vue'
import BrandLogo from '../BrandLogo.vue'
import { getServicePeriodLabel } from '../../utils/servicePeriod'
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
const profileMenuOpen = ref(false)
const menuOpen = ref(route.path.startsWith('/admin/menu-management'))
const billingOpen = ref(route.path.startsWith('/admin/billing') || route.path === '/cashier')

function closeProfileMenu() {
  profileMenuOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', closeProfileMenu)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closeProfileMenu)
})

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

const serviceLabel = computed(() => `${getServicePeriodLabel()} Active`)

const userInitials = computed(() => {
  const name = user.value?.name || 'Account'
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
  <div class="min-h-screen bg-[#EFEAD8] font-sans text-[#1D3B30] antialiased">
    <!-- Top Header Bar -->
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-[#DFD7C1] bg-[#FAF7EE]/95 px-4 backdrop-blur-md lg:px-6 print:hidden">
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

        <!-- User Profile Dropdown -->
        <div class="relative" @click.stop>
          <button
            type="button"
            class="flex items-center gap-2.5 rounded-xl px-2 py-1 text-left transition hover:bg-[#EFEAD8]"
            :aria-expanded="profileMenuOpen"
            aria-label="Open account menu"
            @click="profileMenuOpen = !profileMenuOpen"
            @keydown.esc="closeProfileMenu"
          >
            <div class="grid size-8 place-items-center rounded-full bg-[#1D4D3E] text-xs font-bold text-[#F2C94C] shadow-sm">
              {{ userInitials }}
            </div>
            <div class="hidden text-left sm:block">
              <p class="text-xs font-bold text-[#1D4D3E]">{{ user?.name || 'Account' }}</p>
              <p class="text-[11px] capitalize text-[#5A6B62]">{{ roleName || 'Staff' }}</p>
            </div>
            <ChevronDown
              :size="14"
              class="hidden text-[#5A6B62] transition-transform sm:block"
              :class="profileMenuOpen ? 'rotate-180' : ''"
            />
          </button>

          <div
            v-if="profileMenuOpen"
            class="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-[#DFD7C1] bg-white p-2 shadow-xl"
            role="menu"
          >
            <div class="border-b border-[#EDE7D4] px-3 py-2.5">
              <p class="truncate text-xs font-extrabold text-[#1D4D3E]">{{ user?.name || 'Account' }}</p>
              <p v-if="user?.email" class="truncate text-[11px] text-[#5A6B62]">{{ user.email }}</p>
              <span class="mt-1.5 inline-block rounded-full bg-[#F2C94C]/40 px-2 py-0.5 text-[10px] font-bold capitalize text-[#1D4D3E]">
                {{ roleName || 'Staff' }}
              </span>
            </div>
            <div class="space-y-0.5 pt-1.5">
              <router-link
                to="/admin/profile"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#1D4D3E] transition hover:bg-[#FAF7EE]"
                role="menuitem"
                @click="closeProfileMenu"
              >
                <CircleUser :size="15" />
                <span>My Profile</span>
              </router-link>
              <button
                type="button"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                role="menuitem"
                @click="closeProfileMenu(); handleLogout()"
              >
                <LogOut :size="15" />
                <span>Logout</span>
              </button>
            </div>
          </div>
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
      class="fixed bottom-0 left-0 top-16 z-40 w-[236px] border-r border-[#DFD7C1] bg-[#FAF7EE] transition-transform duration-200 ease-in-out lg:translate-x-0 print:hidden"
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
    <main class="min-h-screen pt-16 lg:pl-[236px] print:p-0">
      <div class="w-full max-w-[1680px] px-3 py-2.5 sm:px-4 sm:py-3 print:p-0">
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
