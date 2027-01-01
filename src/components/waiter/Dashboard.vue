<script setup>
import { computed, onMounted } from 'vue'
import { Armchair, CircleAlert, ReceiptText, RefreshCw, TrendingUp, Users } from '@lucide/vue'
import WaiterLayout from './WaiterLayout.vue'
import { useTablesAndSessions } from '../../composables/useTablesAndSessions'
import { useAuth } from '../../composables/useAuth'
import { formatDuration, formatMoney } from '../../utils/format'
import { getServicePeriodLabel } from '../../utils/servicePeriod'

const { tables, activeSessions, tableStats, sessionStats, loading, error, refresh } = useTablesAndSessions()
const { user, fetchUser } = useAuth()

const attentionTables = computed(() =>
  tables.value.filter((table) => ['Cleaning', 'Out of Service', 'Reserved'].includes(table.status)),
)

const recentSessions = computed(() =>
  [...activeSessions.value].sort((a, b) => b.elapsedMinutes - a.elapsedMinutes).slice(0, 4),
)

const activeFloorOrders = computed(() =>
  activeSessions.value
    .flatMap((session) =>
      (session.orders || []).map((order) => ({
        id: String(order.id || '').replace(/^#+/, ''),
        tableCode: session.tableCode,
        guestName: session.guestName,
        guests: session.guests,
        itemsSummary:
          (order.items || []).map((item) => `${item.name} x${item.qty}`).join(', ') || 'No items',
        placedAt: order.time || session.startedAt,
        elapsed: formatDuration(session.elapsedMinutes),
        status: order.status || 'Pending',
        total: (order.items || []).reduce((sum, item) => sum + item.price * item.qty, 0),
      })),
    )
    .slice(0, 6),
)

const waiterName = computed(() => user.value?.name || 'Waiter')
const serviceLabel = computed(() => getServicePeriodLabel())

function orderStatusClass(status) {
  if (status === 'Served') return 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
  if (status === 'In Kitchen') return 'bg-sky-50 text-sky-700 border-sky-200/70'
  return 'bg-amber-50 text-amber-700 border-amber-200/70'
}

onMounted(() => {
  fetchUser()
  refresh()
})
</script>

<template>
  <WaiterLayout section="Operations" title="Dashboard">
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">{{ serviceLabel }}</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
          Waiter Dashboard
        </h1>
        <p class="mt-0.5 text-sm text-[#5A6B62]">Welcome, {{ waiterName }}. Here is your live floor overview.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn-3d-secondary"
          :disabled="loading"
          @click="refresh()"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <router-link to="/waiter/orders" class="btn-3d-secondary">
          <ReceiptText :size="15" /> View Orders
        </router-link>
        <router-link to="/waiter/floor" class="btn-3d-primary">
          <Armchair :size="15" /> Open Floor &amp; Tables
        </router-link>
      </div>
    </div>

    <div v-if="error" role="alert" class="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
      <span>{{ error }}</span>
      <button type="button" class="font-semibold underline" @click="refresh()">Retry</button>
    </div>

    <!-- 4 Compact KPI Cards matching Admin Dashboard -->
    <section class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Waiter summary">
      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Tables Occupied</p>
          <span class="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-700"><Armchair :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ tableStats.occupied }}</p>
        <p class="mt-1 text-xs text-slate-500">of {{ tableStats.total }} total tables</p>
      </article>

      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Available</p>
          <span class="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Armchair :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-emerald-800 sm:text-3xl">{{ tableStats.available }}</p>
        <p class="mt-1 text-xs text-slate-500">ready for seating</p>
      </article>

      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Guests</p>
          <span class="grid size-8 place-items-center rounded-lg bg-sky-50 text-sky-700"><Users :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ sessionStats.seatedGuests }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ sessionStats.activeCount }} active sessions</p>
      </article>

      <article class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Tab Total</p>
          <span class="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700"><TrendingUp :size="16" /></span>
        </div>
        <p class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ formatMoney(sessionStats.activeRevenue) }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ formatDuration(sessionStats.avgDuration) }} average turn</p>
      </article>
    </section>

    <!-- Active Sessions & Floor Attention -->
    <div class="mb-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(290px,0.75fr)]">
      <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h2 class="text-base font-bold text-slate-900">Active Sessions</h2>
            <p class="text-xs text-slate-500">Tables currently in service</p>
          </div>
          <router-link to="/waiter/floor" class="text-xs font-semibold text-emerald-800 hover:underline">View all</router-link>
        </div>

        <div v-if="recentSessions.length" class="divide-y divide-slate-100">
          <router-link
            v-for="session in recentSessions"
            :key="session.id"
            to="/waiter/floor"
            class="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50/80"
          >
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-900">{{ session.tableCode }} • {{ session.guestName }}</p>
              <p class="mt-0.5 truncate text-xs text-slate-500">{{ session.guests }} guests • {{ session.server }} • {{ session.status }}</p>
            </div>
            <div class="shrink-0 text-right">
              <span class="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                {{ formatDuration(session.elapsedMinutes) }}
              </span>
              <p class="mt-0.5 text-[11px] text-slate-400">{{ session.startedAt }}</p>
            </div>
          </router-link>
        </div>
        <p v-else class="px-4 py-8 text-center text-sm text-slate-500">No active dining sessions.</p>
      </section>

      <aside class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div class="border-b border-slate-100 px-4 py-3">
          <h2 class="text-base font-bold text-slate-900">Floor Attention</h2>
          <p class="text-xs text-slate-500">Reserved or maintenance tables</p>
        </div>
        <div v-if="attentionTables.length" class="divide-y divide-slate-100">
          <router-link
            v-for="table in attentionTables"
            :key="table.id"
            to="/waiter/floor"
            class="flex items-start gap-2.5 px-4 py-3 transition hover:bg-slate-50/80"
          >
            <CircleAlert :size="15" class="mt-0.5 shrink-0 text-amber-600" />
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-900">{{ table.code }} • {{ table.status }}</p>
              <p class="mt-0.5 truncate text-xs text-slate-500">{{ table.notes || table.name }}</p>
            </div>
          </router-link>
        </div>
        <p v-else class="px-4 py-8 text-center text-xs text-slate-500">No floor attention needed.</p>
      </aside>
    </div>

    <!-- Active Floor Orders (fills bottom dashboard cleanly like Admin) -->
    <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h2 class="text-base font-bold text-slate-900">Active Table Orders</h2>
          <p class="text-xs text-slate-500">Live orders across your occupied floor tables</p>
        </div>
        <router-link to="/waiter/orders" class="text-xs font-semibold text-emerald-800 hover:underline">Manage Orders &rarr;</router-link>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[680px] text-left text-xs">
          <thead>
            <tr class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-2.5">Order ID</th>
              <th class="px-4 py-2.5">Table</th>
              <th class="px-4 py-2.5">Party</th>
              <th class="px-4 py-2.5">Ordered Items</th>
              <th class="px-4 py-2.5">Elapsed</th>
              <th class="px-4 py-2.5">Status</th>
              <th class="px-4 py-2.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="order in activeFloorOrders" :key="order.id" class="transition hover:bg-slate-50/80">
              <td class="whitespace-nowrap px-4 py-3 font-bold text-emerald-800">#{{ order.id }}</td>
              <td class="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">{{ order.tableCode }}</td>
              <td class="whitespace-nowrap px-4 py-3 text-slate-600">{{ order.guests }} guest{{ order.guests === 1 ? '' : 's' }}</td>
              <td class="max-w-[280px] truncate px-4 py-3 text-slate-700" :title="order.itemsSummary">{{ order.itemsSummary }}</td>
              <td class="whitespace-nowrap px-4 py-3 font-medium text-slate-600">{{ order.elapsed }}</td>
              <td class="whitespace-nowrap px-4 py-3">
                <span class="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold" :class="orderStatusClass(order.status)">
                  {{ order.status }}
                </span>
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">{{ formatMoney(order.total) }}</td>
            </tr>
            <tr v-if="!activeFloorOrders.length">
              <td colspan="7" class="px-4 py-8 text-center text-xs text-slate-500">
                No table orders queued yet.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </WaiterLayout>
</template>
