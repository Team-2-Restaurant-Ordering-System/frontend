<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  Armchair,
  ChefHat,
  ChevronRight,
  CircleUserRound,
  Clock3,
  CookingPot,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Settings,
  UtensilsCrossed,
  Menu,
  X,
} from '@lucide/vue'
import Notifications from '../../pages/admin/Dashbord/Notifications.vue'

const route = useRoute()
const mobileOpen = ref(false)

const navItems = [
  { label: 'Dashboard', to: '/waiter', icon: LayoutDashboard, exact: true },
  { label: 'Floor & Tables', to: '/waiter/floor', icon: Armchair },
  { label: 'Orders', to: '/waiter/orders', icon: ReceiptText },
  { label: 'Kitchen Status', to: '/waiter/kitchen-status', icon: ChefHat },
  { label: 'Menu', to: '/waiter/menu', icon: CookingPot },
]

function isActive(item) {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to)
}
</script>

<template>
  <div class="min-h-screen bg-[#f5f7f8] text-slate-800">
    <aside class="fixed inset-y-0 left-0 z-40 hidden w-52 flex-col border-r border-slate-200 bg-white lg:flex">
      <div class="flex h-[60px] items-center gap-2 border-b border-slate-100 px-5">
        <div class="grid size-8 place-items-center rounded-lg bg-emerald-900 text-white">
          <UtensilsCrossed :size="16" />
        </div>
        <div>
          <p class="text-[13px] font-bold leading-tight text-slate-900">CulinaryOS</p>
          <p class="text-[10px] font-medium text-slate-400">WAITER PORTAL</p>
        </div>
      </div>

      <nav class="flex-1 px-3 py-5" aria-label="Waiter navigation">
        <p class="px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Main</p>
        <div class="space-y-1">
          <router-link
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px]"
            :class="isActive(item) ? 'bg-emerald-950 font-semibold text-white' : 'font-medium text-slate-600 hover:bg-slate-50'"
          >
            <component :is="item.icon" :size="15" />
            {{ item.label }}
          </router-link>
        </div>

        <div class="my-5 border-t border-slate-100"></div>
        <p class="px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Account</p>
        <router-link to="/waiter/profile" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
          <CircleUserRound :size="15" /> My Profile
        </router-link>
        <router-link to="/waiter/settings" class="mt-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
          <Settings :size="15" /> Settings
        </router-link>
        <router-link to="/waiter/logout" class="mt-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-rose-600 hover:bg-rose-50">
          <LogOut :size="15" /> Logout
        </router-link>
      </nav>
    </aside>

    <div v-if="mobileOpen" class="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" @click="mobileOpen = false"></div>
    <aside v-if="mobileOpen" class="fixed inset-y-0 left-0 z-50 w-52 border-r border-slate-200 bg-white p-3 lg:hidden">
      <div class="mb-4 flex items-center justify-between px-2">
        <p class="text-sm font-bold">Waiter Portal</p>
        <button type="button" aria-label="Close navigation" class="grid size-8 place-items-center rounded-md hover:bg-slate-100" @click="mobileOpen = false">
          <X :size="16" />
        </button>
      </div>
      <router-link v-for="item in navItems" :key="item.to" :to="item.to" class="mb-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px]" :class="isActive(item) ? 'bg-emerald-950 text-white' : 'text-slate-600'" @click="mobileOpen = false">
        <component :is="item.icon" :size="15" /> {{ item.label }}
      </router-link>
    </aside>

    <div class="lg:pl-52">
      <header class="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div class="flex items-center gap-2 text-[11px]">
          <button type="button" aria-label="Open navigation" class="grid size-8 place-items-center rounded-md hover:bg-slate-100 lg:hidden" @click="mobileOpen = true">
            <Menu :size="17" />
          </button>
          <span class="hidden text-slate-400 sm:inline">Operations</span>
          <ChevronRight :size="13" class="hidden text-slate-400 sm:block" />
          <span class="font-semibold text-slate-800">Waiter Portal</span>
        </div>
        <div class="flex items-center gap-3 sm:gap-5">
          <span class="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:flex">
            <Clock3 :size="13" /> {{ new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
          </span>
          <Notifications />
          <div class="flex items-center gap-2">
            <div class="grid size-8 place-items-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700">AC</div>
            <div class="hidden sm:block">
              <p class="text-[11px] font-semibold leading-tight">Ava Chen</p>
              <p class="text-[9px] text-slate-500">Waiter</p>
            </div>
          </div>
        </div>
      </header>
      <main class="mx-auto max-w-[1500px] p-4 sm:p-5 lg:p-6">
        <slot />
      </main>
    </div>
  </div>
</template>
