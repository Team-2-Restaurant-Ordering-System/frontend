<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  Armchair,
  Bell,
  ChefHat,
  ChevronRight,
  CircleAlert,
  CircleUserRound,
  Clock3,
  CookingPot,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Settings,
  UtensilsCrossed,
} from '@lucide/vue'
import { useTablesAndSessions } from '../../composables/useTablesAndSessions'

const router = useRouter()
const { tables, activeSessions, tableStats, sessionStats } = useTablesAndSessions()

const attentionTables = computed(() =>
  tables.value.filter((table) => ['Cleaning', 'Out of Service'].includes(table.status)),
)

const recentSessions = computed(() =>
  [...activeSessions.value].sort((a, b) => b.elapsedMinutes - a.elapsedMinutes).slice(0, 5),
)

function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

function logout() {
  router.push('/')
}
</script>

<template>
  <div class="waiter-shell min-h-screen bg-[#f5f7f8] text-slate-800">
    <aside class="fixed inset-y-0 left-0 z-30 hidden w-52 flex-col border-r border-slate-200 bg-white lg:flex">
      <div class="flex h-[60px] items-center gap-2 border-b border-slate-100 px-5">
        <div class="grid size-8 place-items-center rounded-lg bg-emerald-900 text-white">
          <UtensilsCrossed :size="16" />
        </div>
        <div>
          <p class="text-[13px] font-bold leading-tight text-slate-900">CulinaryOS</p>
          <p class="text-[10px] font-medium text-slate-400">WAITER PORTAL</p>
        </div>
        <span class="ml-auto rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">v2.4</span>
      </div>

      <nav class="flex-1 px-3 py-5" aria-label="Waiter navigation">
        <p class="px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Main</p>
        <div class="space-y-1">
          <router-link to="/waiter" class="flex items-center gap-2.5 rounded-md bg-emerald-950 px-2.5 py-2 text-[12px] font-semibold text-white">
            <LayoutDashboard :size="15" /> Dashboard
          </router-link>
          <router-link to="/waiter/floor" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <Armchair :size="15" /> Floor &amp; Tables
          </router-link>
          <router-link to="/admin/orders" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <ReceiptText :size="15" /> Orders
          </router-link>
          <router-link to="/admin/kitchen-bar" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <ChefHat :size="15" /> Kitchen Status
          </router-link>
          <router-link to="/admin/menu-management/categories" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
            <CookingPot :size="15" /> Menu
          </router-link>
        </div>

        <div class="my-5 border-t border-slate-100"></div>
        <p class="px-2 pb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Account</p>
        <router-link to="/admin/staff?tab=profile" class="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
          <CircleUserRound :size="15" /> My Profile
        </router-link>
        <router-link to="/admin/settings" class="mt-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50">
          <Settings :size="15" /> Settings
        </router-link>
        <button type="button" class="mt-1 flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-rose-600 hover:bg-rose-50" @click="logout">
          <LogOut :size="15" /> Logout
        </button>
      </nav>
    </aside>

    <div class="lg:pl-52">
      <header class="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div class="flex min-w-0 items-center gap-2 text-[11px]">
          <span class="hidden text-slate-400 sm:inline">Operations</span>
          <ChevronRight :size="13" class="hidden text-slate-400 sm:block" />
          <span class="font-semibold text-slate-800">Dashboard</span>
          <span class="ml-3 hidden items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-900 md:inline-flex">
            <span class="size-1.5 rounded-full bg-emerald-700"></span> Lunch Service Active
          </span>
        </div>
        <div class="flex items-center gap-3 sm:gap-5">
          <span class="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:flex">
            <Clock3 :size="13" /> {{ new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
          </span>
          <button type="button" aria-label="Notifications" class="relative grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-50">
            <Bell :size="16" /><span class="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-amber-500"></span>
          </button>
          <div class="hidden h-6 w-px bg-slate-200 sm:block"></div>
          <div class="flex items-center gap-2">
            <div class="grid size-8 place-items-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700">AC</div>
            <div class="hidden sm:block">
              <p class="text-[11px] font-semibold leading-tight text-slate-800">Ava Chen</p>
              <p class="text-[9px] leading-tight text-slate-500">Waiter</p>
            </div>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-[1500px] p-4 sm:p-5 lg:p-6">
        <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Shift 2 · Lunch Service</p>
            <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">Waiter Dashboard</h1>
            <p class="mt-1 text-xs text-slate-500">Good afternoon, Ava. Here is your floor overview.</p>
          </div>
          <router-link to="/waiter/floor" class="inline-flex h-9 items-center justify-center rounded-lg bg-emerald-950 px-4 text-[11px] font-semibold text-white hover:bg-emerald-900">
            Open Floor &amp; Tables
          </router-link>
        </div>

        <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Waiter summary">
          <article class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Tables occupied</p>
            <p class="mt-2 text-2xl font-bold text-slate-900">{{ tableStats.occupied }}</p>
            <p class="mt-1 text-[10px] text-slate-500">of {{ tableStats.total }} tables</p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Available</p>
            <p class="mt-2 text-2xl font-bold text-emerald-800">{{ tableStats.available }}</p>
            <p class="mt-1 text-[10px] text-slate-500">ready for seating</p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Active guests</p>
            <p class="mt-2 text-2xl font-bold text-slate-900">{{ sessionStats.seatedGuests }}</p>
            <p class="mt-1 text-[10px] text-slate-500">{{ sessionStats.activeCount }} active sessions</p>
          </article>
          <article class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Active revenue</p>
            <p class="mt-2 text-2xl font-bold text-slate-900">{{ formatCurrency(sessionStats.activeRevenue) }}</p>
            <p class="mt-1 text-[10px] text-slate-500">{{ sessionStats.avgDuration }}m average turn</p>
          </article>
        </section>

        <div class="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.7fr)]">
          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h2 class="text-sm font-bold text-slate-900">Active sessions</h2>
                <p class="mt-0.5 text-[10px] text-slate-500">Tables currently in service</p>
              </div>
              <router-link to="/waiter/floor" class="text-[10px] font-semibold text-emerald-700 hover:text-emerald-900">View all</router-link>
            </div>
            <div v-if="recentSessions.length" class="divide-y divide-slate-100">
              <router-link
                v-for="session in recentSessions"
                :key="session.id"
                to="/waiter/floor"
                class="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <div class="min-w-0">
                  <p class="text-[12px] font-bold text-slate-800">{{ session.tableCode }} · {{ session.guestName }}</p>
                  <p class="mt-0.5 truncate text-[10px] text-slate-500">{{ session.guests }} guests · {{ session.server }} · {{ session.status }}</p>
                </div>
                <div class="shrink-0 text-right">
                  <p class="text-[12px] font-bold text-slate-800">{{ session.elapsedMinutes }}m</p>
                  <p class="mt-0.5 text-[9px] text-slate-500">{{ session.startedAt }}</p>
                </div>
              </router-link>
            </div>
            <p v-else class="px-4 py-10 text-center text-xs text-slate-500">No active dining sessions.</p>
          </section>

          <aside class="rounded-xl border border-slate-200 bg-white">
            <div class="border-b border-slate-100 px-4 py-3">
              <h2 class="text-sm font-bold text-slate-900">Floor attention</h2>
            </div>
            <div v-if="attentionTables.length" class="divide-y divide-slate-100">
              <router-link v-for="table in attentionTables" :key="table.id" to="/waiter/floor" class="flex items-start gap-2.5 px-4 py-3 hover:bg-slate-50">
                <CircleAlert :size="15" class="mt-0.5 shrink-0 text-amber-600" />
                <div class="min-w-0">
                  <p class="text-[11px] font-bold text-slate-800">{{ table.code }} · {{ table.status }}</p>
                  <p class="mt-0.5 truncate text-[10px] text-slate-500">{{ table.notes }}</p>
                </div>
              </router-link>
            </div>
            <p v-else class="px-4 py-8 text-center text-xs text-slate-500">No floor attention needed.</p>
          </aside>
        </div>
      </main>
    </div>
  </div>
</template>