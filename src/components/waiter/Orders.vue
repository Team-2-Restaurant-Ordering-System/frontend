<script setup>
import { computed, onMounted, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Search } from '@lucide/vue'
import { useTablesAndSessions } from '../../composables/useTablesAndSessions'

const search = ref('')
const filter = ref('All')
const { orders, activeSessions, refresh, loading, error } = useTablesAndSessions()
onMounted(() => refresh().catch(() => {}))

const visible = computed(() => orders.value.filter((order) => {
  const matchesFilter = filter.value === 'All' || order.status === filter.value
  const query = search.value.toLowerCase()
  const session = activeSessions.value.find((item) => String(item.id) === String(order.sessionId))
  const matchesSearch = !query || [order.id, order.table, order.party, order.status, session?.guestName].some((value) => String(value || '').toLowerCase().includes(query))
  return matchesFilter && matchesSearch
}))

const statusClass = (status) => ({
  Ready: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'In Progress': 'bg-sky-50 text-sky-700 border border-sky-200',
  'In Kitchen': 'bg-amber-50 text-amber-700 border border-amber-200',
  Pending: 'bg-slate-100 text-slate-600 border border-slate-200',
}[status])
</script>

<template>
  <WaiterLayout section="Operations" title="Orders">
    <div class="mb-6">
      <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">Waiter Operations</p>
      <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">Orders</h1>
      <p class="mt-1 text-sm text-slate-500">Track active table orders and kitchen progress.</p>
    </div>

    <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex gap-2 overflow-x-auto">
          <button
            v-for="item in ['All', 'Pending', 'In Kitchen', 'In Progress', 'Ready']"
            :key="item"
            type="button"
            class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
            :class="filter === item ? 'bg-emerald-800 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
            @click="filter = item"
          >
            {{ item }}
          </button>
        </div>
        <label class="relative">
          <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="search"
            type="search"
            placeholder="Search orders..."
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-700 focus:bg-white sm:w-60"
          />
        </label>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[700px] text-left text-xs">
          <thead class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-5 py-3.5">Order</th>
              <th class="px-4 py-3.5">Table / Party</th>
              <th class="px-4 py-3.5">Items</th>
              <th class="px-4 py-3.5">Time</th>
              <th class="px-4 py-3.5">Status</th>
              <th class="px-5 py-3.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="order in visible" :key="order.id" class="transition hover:bg-slate-50/80">
              <td class="px-5 py-3.5 text-sm font-bold text-emerald-800">{{ order.id }}</td>
              <td class="px-4 py-3.5">
                <p class="text-sm font-semibold text-slate-900">{{ activeSessions.find((session) => String(session.id) === String(order.sessionId))?.tableCode || order.table || '—' }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ activeSessions.find((session) => String(session.id) === String(order.sessionId))?.guestName || order.party || '—' }}</p>
              </td>
              <td class="px-4 py-3.5 text-xs font-medium text-slate-600">{{ order.items.reduce((sum, item) => sum + item.qty, 0) }} items</td>
              <td class="px-4 py-3.5 text-xs text-slate-600">{{ order.time }}</td>
              <td class="px-4 py-3.5">
                <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold" :class="statusClass(order.status)">{{ order.status }}</span>
              </td>
              <td class="px-5 py-3.5 text-right text-sm font-bold text-slate-900">${{ Number(order.total || 0).toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="loading" class="py-6 text-center text-sm text-slate-500">Loading orders…</p>
      <p v-else-if="error" class="py-6 text-center text-sm text-rose-600">{{ error }}</p>
      <p v-else-if="!visible.length" class="py-12 text-center text-sm text-slate-500">No orders match this view.</p>
    </section>
  </WaiterLayout>
</template>
