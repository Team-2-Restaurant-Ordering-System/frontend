<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import {
  Check,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  CircleAlert,
  Clock3,
  CookingPot,
  UtensilsCrossed,
} from '@lucide/vue'

const stations = [
  { name: 'Hot Line / Grill', active: 3, ready: 1, total: 4, badgeClass: 'bg-emerald-50 text-emerald-700', barClass: 'bg-emerald-600' },
  { name: 'Sauté & Pasta', active: 2, ready: 0, total: 2, badgeClass: 'bg-sky-50 text-sky-700', barClass: 'bg-sky-500' },
  { name: 'Garde Manger', active: 1, ready: 0, total: 1, badgeClass: 'bg-violet-50 text-violet-700', barClass: 'bg-violet-500' },
  { name: 'Dessert & Bar', active: 1, ready: 0, total: 1, badgeClass: 'bg-amber-50 text-amber-700', barClass: 'bg-amber-500' },
]

const activeTickets = [
  { id: 1088, table: 12, station: 'Hot Line / Grill', items: 3, elapsed: '22:18', status: 'Delayed' },
  { id: 1091, table: 6, station: 'Sauté & Pasta', items: 3, elapsed: '14:02', status: 'On track' },
  { id: 1092, table: 21, station: 'Sauté & Pasta', items: 3, elapsed: '11:45', status: 'On track' },
  { id: 1094, table: 8, station: 'Dessert & Bar', items: 2, elapsed: '06:40', status: 'On track' },
]

const totalStationTickets = computed(() => stations.reduce((total, station) => total + station.total, 0))
</script>

<template>
  <KitchenRoleLayout active-page="dashboard" page-title="Kitchen Dashboard">
    <section class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">Kitchen Operations</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Kitchen Dashboard</h1>
        <p class="mt-1 text-sm text-slate-500">Monitor tickets, station activity, and today’s service at a glance.</p>
      </div>
      <RouterLink to="/kitchen" class="btn-3d-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white">
        <ChefHat :size="15" /> Open Kitchen Display
      </RouterLink>
    </section>

    <section class="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Kitchen service summary">
      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Tickets</p>
          <span class="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><CookingPot :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">8</p>
        <p class="mt-1 text-xs text-slate-500">Across {{ stations.length }} kitchen stations</p>
      </article>

      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Average Prep</p>
          <span class="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700"><Clock3 :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">14.2 <span class="text-base font-semibold text-slate-500">min</span></p>
        <p class="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><Check :size="13" /> Within 15-minute target</p>
      </article>

      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Delayed Tickets</p>
          <span class="grid size-8 place-items-center rounded-lg bg-rose-50 text-rose-600"><CircleAlert :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-rose-600">1</p>
        <p class="mt-1 text-xs font-medium text-rose-600">Ticket #1088 needs attention</p>
      </article>

      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Completed Today</p>
          <span class="grid size-8 place-items-center rounded-lg bg-sky-50 text-sky-700"><CheckCircle2 :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">124</p>
        <p class="mt-1 text-xs text-slate-500">99.2% completed on time</p>
      </article>
    </section>

    <section class="mb-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div class="mb-4 flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold text-slate-900">Station Overview</h2>
          <p class="mt-0.5 text-xs text-slate-500">Ticket load by kitchen station</p>
        </div>
        <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <span class="size-2 rounded-full bg-emerald-500"></span> All stations online
        </span>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article v-for="station in stations" :key="station.name" class="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div class="flex items-center justify-between">
            <span class="grid size-8 place-items-center rounded-lg" :class="station.badgeClass"><UtensilsCrossed :size="15" /></span>
            <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <span class="size-1.5 rounded-full bg-emerald-500"></span> Active
            </span>
          </div>
          <h3 class="mt-3 text-sm font-bold text-slate-900">{{ station.name }}</h3>
          <p class="mt-1 text-xs text-slate-500">
            <strong class="text-sm font-bold text-slate-900">{{ station.active }}</strong> active • {{ station.ready }} ready
          </p>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" :aria-valuenow="station.total" :aria-valuemin="0" :aria-valuemax="5" :aria-label="`${station.name} ticket load`">
            <span class="block h-full rounded-full" :class="station.barClass" :style="{ width: `${Math.min((station.total / 5) * 100, 100)}%` }"></span>
          </div>
          <p class="mt-2 text-[11px] text-slate-500">{{ station.total }} tickets in queue</p>
        </article>
      </div>
    </section>

    <div class="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,1fr)]">
      <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">Active Tickets</h2>
            <p class="mt-0.5 text-xs text-slate-500">Orders currently in the kitchen</p>
          </div>
          <RouterLink to="/kitchen" class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline">
            View KDS <ChevronRight :size="14" />
          </RouterLink>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[540px] text-left text-xs">
            <thead class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-3">Ticket</th>
                <th class="px-4 py-3">Station</th>
                <th class="px-4 py-3">Items</th>
                <th class="px-4 py-3">Elapsed</th>
                <th class="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="ticket in activeTickets" :key="ticket.id" class="transition hover:bg-slate-50/80">
                <td class="px-5 py-3">
                  <strong class="block text-sm font-bold text-slate-900">#{{ ticket.id }}</strong>
                  <span class="text-xs text-slate-500">Table {{ ticket.table }}</span>
                </td>
                <td class="px-4 py-3 text-slate-700">{{ ticket.station }}</td>
                <td class="px-4 py-3 text-slate-600">{{ ticket.items }} items</td>
                <td class="px-4 py-3 font-semibold" :class="ticket.status === 'Delayed' ? 'text-rose-600' : 'text-slate-700'">{{ ticket.elapsed }}</td>
                <td class="px-5 py-3">
                  <span
                    class="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    :class="ticket.status === 'Delayed' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'"
                  >
                    {{ ticket.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Needs Attention</h2>
            <p class="mt-0.5 text-xs text-slate-500">Items requiring kitchen follow-up</p>
          </div>
          <span class="grid size-6 place-items-center rounded-full bg-rose-50 text-xs font-bold text-rose-600">1</span>
        </div>

        <article class="flex gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
          <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-rose-100 text-rose-600"><CircleAlert :size="16" /></span>
          <div>
            <p class="text-xs font-bold text-rose-900">Ticket #1088 is delayed</p>
            <p class="mt-0.5 text-xs text-slate-600">Table 12 • Hot Line / Grill • 22 minutes</p>
            <p class="mt-1 text-[11px] font-medium text-rose-700">Allergy note: gluten-free, no onion</p>
          </div>
        </article>

        <div class="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4 text-emerald-700">
          <span class="size-2 rounded-full bg-emerald-500"></span>
          <div class="flex-1">
            <p class="text-xs font-bold text-slate-800">Pass station synced</p>
            <p class="text-[11px] text-slate-500">All 8 terminals connected</p>
          </div>
          <CheckCircle2 :size="18" />
        </div>

        <RouterLink to="/kitchen" class="btn-3d-secondary mt-4 flex items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold text-emerald-800">
          Review in Kitchen Display <ChevronRight :size="14" />
        </RouterLink>
      </section>
    </div>

    <footer class="mt-5 flex flex-col justify-between gap-2 text-xs text-slate-500 sm:flex-row">
      <span>Kitchen service is active</span>
      <span>Showing {{ totalStationTickets }} queued tickets across {{ stations.length }} stations</span>
    </footer>
  </KitchenRoleLayout>
</template>
