<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Armchair,
  ChefHat,
  ChevronRight,
  CircleUserRound,
  Clock3,
  CookingPot,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  UtensilsCrossed,
  X,
} from '@lucide/vue'
import Notifications from '../../pages/admin/Dashbord/Notifications.vue'
import { useAuth } from '../../composables/useAuth'
import { getServicePeriodLabel } from '../../utils/servicePeriod'

defineProps({
  section: { type: String, default: 'Operations' },
  title: { type: String, default: 'Waiter Portal' },
})

const route = useRoute()
const router = useRouter()
const { user, roleName, logout } = useAuth()
const serviceLabel = computed(() => `${getServicePeriodLabel()} • Active`)
const mobileOpen = ref(false)

const navItems = [
  { label: 'Dashboard', to: '/waiter', icon: LayoutDashboard, exact: true },
  { label: 'Floor & Tables', to: '/waiter/floor', icon: Armchair },
  { label: 'Orders', to: '/waiter/orders', icon: ReceiptText },
  { label: 'Kitchen Status', to: '/waiter/kitchen-status', icon: ChefHat },
  { label: 'Menu', to: '/waiter/menu', icon: CookingPot },
]

const accountItems = [
  { label: 'My Profile', to: '/waiter/profile', icon: CircleUserRound },
  { label: 'Settings', to: '/waiter/settings', icon: Settings },
]

const userInitials = computed(() => {
  const name = user.value?.name || 'Waiter'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
})

const displayRole = computed(() => {
  const r = roleName.value || 'waiter'
  return r.charAt(0).toUpperCase() + r.slice(1)
})

function isActive(item) {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to)
}

async function handleLogout() {
  mobileOpen.value = false
  await logout()
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen bg-[#EFEAD8] font-sans text-[#1D3B30] antialiased">
    <!-- Desktop Sidebar -->
    <aside class="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r border-[#DFD7C1] bg-[#FAF7EE] lg:flex">
      <div class="flex h-16 items-center gap-2.5 border-b border-[#E8E1CC] px-4">
        <div class="grid size-9 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C] shadow-sm">
          <UtensilsCrossed :size="18" />
        </div>
        <div class="min-w-0">
          <p class="truncate font-display text-sm font-extrabold leading-tight text-[#1D4D3E]">RestaurantOS</p>
          <p class="text-[10px] font-semibold uppercase tracking-wider text-[#6B7A72]">Waiter Portal</p>
        </div>
        <span class="ml-auto rounded-md bg-[#F2C94C]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#1D4D3E]">v2.4</span>
      </div>

      <nav class="scrollbar-none flex-1 overflow-y-auto px-3 py-4" aria-label="Waiter navigation">
        <p class="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Operations</p>
        <div class="space-y-1">
          <router-link
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition"
            :class="isActive(item)
              ? 'bg-emerald-800 font-semibold text-white shadow-sm'
              : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
          >
            <component
              :is="item.icon"
              :size="20"
              class="shrink-0"
              :class="isActive(item) ? 'text-[#F2C94C]' : ''"
            />
            <span>{{ item.label }}</span>
          </router-link>
        </div>

        <div class="my-4 border-t border-slate-100"></div>
        <p class="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Account</p>
        <div class="space-y-1">
          <router-link
            v-for="item in accountItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition"
            :class="isActive(item)
              ? 'bg-emerald-800 font-semibold text-white shadow-sm'
              : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
          >
            <component
              :is="item.icon"
              :size="20"
              class="shrink-0"
              :class="isActive(item) ? 'text-[#F2C94C]' : ''"
            />
            <span>{{ item.label }}</span>
          </router-link>
          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-rose-600 transition hover:bg-rose-50"
            @click="handleLogout"
          >
            <LogOut :size="20" class="shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      <div class="border-t border-[#E8E1CC] p-3">
        <div class="rounded-xl border border-[#DFD7C1] bg-[#EFEAD8]/70 px-3 py-2">
          <div class="flex items-center justify-between text-xs font-semibold text-[#1D4D3E]">
            <span>POS Sync</span>
            <span class="inline-flex items-center gap-1.5 text-[#1D4D3E]">
              <span class="size-2 rounded-full bg-[#1D4D3E]"></span> Connected
            </span>
          </div>
          <p class="mt-0.5 text-[11px] text-[#6B7A72]">{{ serviceLabel }}</p>
        </div>
      </div>
    </aside>

    <!-- Mobile Drawer -->
    <div v-if="mobileOpen" class="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" @click="mobileOpen = false"></div>
    <aside v-if="mobileOpen" class="fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[#DFD7C1] bg-[#FAF7EE] p-3 lg:hidden">
      <div class="mb-4 flex items-center justify-between border-b border-[#E8E1CC] px-2 pb-3">
        <div class="flex items-center gap-2">
          <div class="grid size-8 place-items-center rounded-lg bg-[#1D4D3E] text-[#F2C94C]">
            <UtensilsCrossed :size="15" />
          </div>
          <p class="font-display text-sm font-extrabold text-[#1D4D3E]">RestaurantOS</p>
        </div>
        <button type="button" aria-label="Close navigation" class="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" @click="mobileOpen = false">
          <X :size="16" />
        </button>
      </div>

      <div class="flex-1 space-y-1 overflow-y-auto">
        <router-link
          v-for="item in [...navItems, ...accountItems]"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm"
          :class="isActive(item) ? 'bg-emerald-800 font-semibold text-white' : 'font-medium text-slate-600 hover:bg-slate-100'"
          @click="mobileOpen = false"
        >
          <component :is="item.icon" :size="20" /> {{ item.label }}
        </router-link>
        <button
          type="button"
          class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
          @click="handleLogout"
        >
          <LogOut :size="20" /> Logout
        </button>
      </div>
    </aside>

    <!-- Main Column -->
    <div class="lg:pl-[232px]">
      <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#DFD7C1] bg-[#FAF7EE]/95 px-4 backdrop-blur-md sm:px-6">
        <div class="flex min-w-0 items-center gap-2 text-xs">
          <button
            type="button"
            aria-label="Open navigation"
            class="grid size-9 place-items-center rounded-lg border border-[#DFD7C1] bg-white/80 text-[#1D4D3E] hover:bg-[#EFEAD8] lg:hidden"
            @click="mobileOpen = true"
          >
            <Menu :size="17" />
          </button>
          <span class="hidden text-[#6B7A72] sm:inline">{{ section }}</span>
          <ChevronRight :size="14" class="hidden text-[#6B7A72] sm:block" />
          <span class="truncate font-semibold text-[#1D4D3E]">{{ title }}</span>
          <span class="ml-2 hidden items-center gap-1.5 rounded-full border border-[#E5C965] bg-[#FDF5D7] px-2.5 py-1 text-[11px] font-semibold text-[#1D4D3E] md:inline-flex">
            <span class="size-1.5 rounded-full bg-[#1D4D3E]"></span> {{ serviceLabel }}
          </span>
        </div>

        <div class="flex items-center gap-3 sm:gap-4">
          <span class="hidden items-center gap-1.5 text-xs font-medium text-[#5A6B62] sm:flex">
            <Clock3 :size="14" /> {{ new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
          </span>
          <Notifications />
          <div class="hidden h-6 w-px bg-[#DFD7C1] sm:block"></div>
          <div class="flex items-center gap-2.5">
            <div class="grid size-8 place-items-center rounded-full bg-[#1D4D3E] text-xs font-bold text-[#F2C94C]">
              {{ userInitials }}
            </div>
            <div class="hidden sm:block">
              <p class="text-xs font-semibold leading-tight text-slate-800">{{ user?.name || 'Waiter' }}</p>
              <p class="text-[11px] leading-tight text-slate-500">{{ displayRole }}</p>
            </div>
          </div>
        </div>
      </header>

      <main class="w-full max-w-[1680px] px-3 py-2.5 sm:px-4 sm:py-3">
        <slot />
      </main>
    </div>
  </div>
</template>
