<script setup>
import { computed, onMounted } from 'vue'
import { Armchair, CircleAlert, ReceiptText, RefreshCw, TrendingUp, Users } from '@lucide/vue'
import WaiterLayout from './WaiterLayout.vue'
import { useTablesAndSessions } from '../../composables/useTablesAndSessions'
import { useAuth } from '../../composables/useAuth'
import { getServicePeriodLabel } from '../../utils/servicePeriod'

const { tables, activeSessions, tableStats, sessionStats, loading, error, refresh } = useTablesAndSessions()
const { user, fetchUser } = useAuth()

const attentionTables = computed(() =>
  tables.value.filter((table) => ['Cleaning', 'Out of Service', 'Reserved'].includes(table.status)),
)

const recentSessions = computed(() =>
  [...activeSessions.value].sort((a, b) => b.elapsedMinutes - a.elapsedMinutes).slice(0, 5),
)

const waiterName = computed(() => user.value?.name || 'Waiter')
const serviceLabel = computed(() => getServicePeriodLabel())

function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

onMounted(() => {
  fetchUser()
  refresh()
})
</script>

<template>
  <WaiterLayout section="Operations" title="Dashboard">
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">{{ serviceLabel }}</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">Waiter Dashboard</h1>
        <p class="mt-1 text-sm text-slate-500">Welcome, {{ waiterName }}. Here is your live floor overview.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
          :disabled="loading"
          @click="refresh()"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <router-link to="/waiter/orders" class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700">
          <ReceiptText :size="15" /> View Orders
        </router-link>
        <router-link to="/waiter/floor" class="btn-3d-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white">
          <Armchair :size="15" /> Open Floor &amp; Tables
        </router-link>
      </div>
    </div>

    <div v-if="error" role="alert" class="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
      <span>{{ error }}</span>
      <button type="button" class="font-semibold underline" @click="refresh()">Retry</button>
    </div>

    <section class="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Waiter summary">
      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Tables Occupied</p>
          <span class="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-700"><Armchair :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">{{ tableStats.occupied }}</p>
        <p class="mt-1 text-xs text-slate-500">of {{ tableStats.total }} total tables</p>
      </article>

      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Available</p>
          <span class="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Armchair :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-emerald-800">{{ tableStats.available }}</p>
        <p class="mt-1 text-xs text-slate-500">ready for seating</p>
      </article>

      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Guests</p>
          <span class="grid size-8 place-items-center rounded-lg bg-sky-50 text-sky-700"><Users :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">{{ sessionStats.seatedGuests }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ sessionStats.activeCount }} active sessions</p>
      </article>

      <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Tab Total</p>
          <span class="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700"><TrendingUp :size="16" /></span>
        </div>
        <p class="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">{{ formatCurrency(sessionStats.activeRevenue) }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ sessionStats.avgDuration }}m average turn</p>
      </article>
    </section>

    <div class="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(290px,0.75fr)]">
      <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">Active Sessions</h2>
            <p class="mt-0.5 text-xs text-slate-500">Tables currently in service</p>
          </div>
          <router-link to="/waiter/floor" class="text-xs font-semibold text-emerald-800 hover:underline">View all</router-link>
        </div>

        <div v-if="recentSessions.length" class="divide-y divide-slate-100">
          <router-link
            v-for="session in recentSessions"
            :key="session.id"
            to="/waiter/floor"
            class="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/80"
          >
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-900">{{ session.tableCode }} • {{ session.guestName }}</p>
              <p class="mt-0.5 truncate text-xs text-slate-500">{{ session.guests }} guests • {{ session.server }} • {{ session.status }}</p>
            </div>
            <div class="shrink-0 text-right">
              <span class="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">{{ session.elapsedMinutes }}m</span>
              <p class="mt-1 text-[11px] text-slate-400">{{ session.startedAt }}</p>
            </div>
          </router-link>
        </div>
        <p v-else class="px-5 py-12 text-center text-sm text-slate-500">No active dining sessions.</p>
      </section>

      <aside class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="border-b border-slate-100 px-5 py-4">
          <h2 class="text-base font-bold text-slate-900">Floor Attention</h2>
          <p class="mt-0.5 text-xs text-slate-500">Reserved or maintenance tables</p>
        </div>
        <div v-if="attentionTables.length" class="divide-y divide-slate-100">
          <router-link v-for="table in attentionTables" :key="table.id" to="/waiter/floor" class="flex items-start gap-3 px-5 py-3.5 transition hover:bg-slate-50/80">
            <CircleAlert :size="16" class="mt-0.5 shrink-0 text-amber-600" />
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-900">{{ table.code }} • {{ table.status }}</p>
              <p class="mt-0.5 truncate text-xs text-slate-500">{{ table.notes || table.name }}</p>
            </div>
          </router-link>
        </div>
        <p v-else class="px-5 py-10 text-center text-xs text-slate-500">No floor attention needed.</p>
      </aside>
    </div>
  </WaiterLayout>
</template>
