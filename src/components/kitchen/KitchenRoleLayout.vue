<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import KitchenBrand from './KitchenBrand.vue'
import {
  Bell, ChefHat, ChevronDown, ChevronRight, CircleAlert, Clock3,
  LayoutDashboard, LogOut, RefreshCw, Settings, UserRound,
} from '@lucide/vue'

defineProps({
  activePage: { type: String, required: true },
  pageTitle: { type: String, required: true },
})

const now = ref(new Date())
const timeLabel = computed(() => now.value.toLocaleTimeString([], {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
}))
let clockInterval

onMounted(() => {
  clockInterval = window.setInterval(() => { now.value = new Date() }, 30_000)
})
onUnmounted(() => window.clearInterval(clockInterval))
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <aside class="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-slate-200 bg-white px-3 pt-5 lg:flex">
      <KitchenBrand to="/kitchen/dashboard" />

      <p class="px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Kitchen Operations</p>
      <nav class="grid gap-1" aria-label="Kitchen operations">
        <RouterLink to="/kitchen/dashboard" class="role-link" :class="{ 'role-link-active': activePage === 'dashboard' }"><LayoutDashboard :size="15" />Kitchen Dashboard</RouterLink>
        <RouterLink to="/kitchen" class="role-link" :class="{ 'role-link-active': activePage === 'display' }"><ChefHat :size="15" />Kitchen Display (KDS)</RouterLink>
        <RouterLink to="/kitchen/lists" class="role-link" :class="{ 'role-link-active': activePage === 'lists' }"><CircleAlert :size="15" />86 List <span class="ml-auto rounded bg-rose-100 px-1.5 py-0.5 text-[9px] text-rose-700">86</span></RouterLink>
        <RouterLink to="/kitchen/order-history" class="role-link" :class="{ 'role-link-active': activePage === 'history' }"><RefreshCw :size="15" />Order History</RouterLink>
      </nav>

      <p class="mt-6 px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Account</p>
      <nav class="grid gap-1" aria-label="Kitchen account">
        <RouterLink to="/kitchen/profile" class="role-link" :class="{ 'role-link-active': activePage === 'profile' }"><UserRound :size="15" />My Profile</RouterLink>
        <RouterLink to="/kitchen/settings" class="role-link" :class="{ 'role-link-active': activePage === 'settings' }"><Settings :size="15" />Settings</RouterLink>
        <RouterLink to="/" class="role-link role-link-logout" style="color: #c94d3c"><LogOut :size="15" />Logout</RouterLink>
      </nav>

      <div class="mt-auto flex items-center gap-2 border-t border-slate-100 px-2 py-3 text-[9px] text-slate-500">
        <span class="size-2 rounded-full bg-emerald-500"></span>Pass Terminals (8/8)<RefreshCw :size="12" class="ml-auto" />
      </div>
    </aside>

    <main class="min-h-screen lg:pl-56">
      <header class="sticky top-0 z-20 flex h-[62px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div class="flex items-center gap-2 text-[11px]"><span class="text-slate-400">Kitchen Operations</span><ChevronRight :size="13" class="text-slate-400" /><strong class="font-semibold text-slate-800">{{ pageTitle }}</strong></div>
        <div class="flex items-center gap-3 sm:gap-5">
          <span class="hidden items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-900 sm:inline-flex"><span class="size-1.5 rounded-full bg-emerald-700"></span>Lunch Service Active</span>
          <span class="hidden items-center gap-1.5 text-[10px] text-slate-500 sm:flex"><Clock3 :size="13" />{{ timeLabel }}</span>
          <button type="button" class="relative grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-50" aria-label="Notifications"><Bell :size="16" /><span class="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-amber-500"></span></button>
          <div class="flex items-center gap-2">
            <span class="grid size-8 place-items-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700">MC</span>
            <span class="hidden sm:block"><strong class="block text-[10px] font-semibold">Chef Marcus V.</strong><small class="text-[9px] text-slate-500">Kitchen Manager</small></span>
            <ChevronDown :size="13" class="hidden text-slate-400 sm:block" />
          </div>
        </div>
      </header>

      <nav class="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 lg:hidden" aria-label="Kitchen navigation">
        <RouterLink to="/kitchen/dashboard" class="mobile-link" :class="{ 'mobile-link-active': activePage === 'dashboard' }"><LayoutDashboard :size="14" />Dashboard</RouterLink>
        <RouterLink to="/kitchen" class="mobile-link" :class="{ 'mobile-link-active': activePage === 'display' }"><ChefHat :size="14" />KDS</RouterLink>
        <RouterLink to="/kitchen/lists" class="mobile-link" :class="{ 'mobile-link-active': activePage === 'lists' }"><CircleAlert :size="14" />86 List</RouterLink>
        <RouterLink to="/kitchen/order-history" class="mobile-link" :class="{ 'mobile-link-active': activePage === 'history' }"><RefreshCw :size="14" />History</RouterLink>
        <RouterLink to="/kitchen/profile" class="mobile-link" :class="{ 'mobile-link-active': activePage === 'profile' }"><UserRound :size="14" />Profile</RouterLink>
        <RouterLink to="/kitchen/settings" class="mobile-link" :class="{ 'mobile-link-active': activePage === 'settings' }"><Settings :size="14" />Settings</RouterLink>
      </nav>

      <div class="mx-auto max-w-[1500px] p-4 sm:p-6">
        <slot />
      </div>
    </main>
  </div>
</template>

<style scoped>
.role-link{display:flex;min-height:36px;align-items:center;gap:10px;border-radius:7px;padding:0 10px;color:#536057;font-size:11px;font-weight:550;text-decoration:none;white-space:nowrap}
.role-link:not(.role-link-active):hover{background:transparent}
.role-link-active{background:#06291b;color:#fff}
.role-link.role-link-logout{color:#c94d3c}
.mobile-link{display:inline-flex;flex:0 0 auto;align-items:center;gap:6px;border-radius:6px;padding:7px 9px;color:#5c685f;font-size:11px;text-decoration:none}
.mobile-link:not(.mobile-link-active):hover{background:transparent}
.mobile-link-active{background:#06291b;color:#fff}
</style>
