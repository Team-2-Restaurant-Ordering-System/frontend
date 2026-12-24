<script setup>
import { computed, onMounted, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Check, Clock3, Search } from '@lucide/vue'
import { useTablesAndSessions } from '../../composables/useTablesAndSessions'

const station = ref('All stations')
const search = ref('')
const { orders, activeSessions, advanceOrder, refresh, loading, error } = useTablesAndSessions()
onMounted(() => refresh().catch(() => {}))
const tickets = computed(() => orders.value.filter((order) => !['Served', 'Cancelled'].includes(order.status)).map((order) => {
  const session = activeSessions.value.find((item) => String(item.id) === String(order.sessionId))
  return { ...order, table: session?.tableCode || order.table || 'â€”', station: order.station || 'Kitchen', elapsed: order.raw?.created_at ? Math.max(1, Math.floor((Date.now() - new Date(order.raw.created_at).getTime()) / 60000)) : 0, itemsText: order.items.map((item) => `${item.name} Ã—${item.qty}`).join(', ') }
}))
const visible = computed(() => tickets.value.filter((ticket) =>
  (station.value === 'All stations' || ticket.station === station.value) &&
  (!search.value || `${ticket.id} ${ticket.table} ${ticket.itemsText}`.toLowerCase().includes(search.value.toLowerCase()))
))

async function advance(ticket) {
  try { await advanceOrder(ticket) } catch (err) { error.value = err.message }
}
</script>

<template>
  <WaiterLayout section="Operations" title="Kitchen Status">
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">Waiter Operations</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">Kitchen &amp; Bar Status</h1>
        <p class="mt-1 text-sm text-slate-500">Monitor preparation tickets and pick up ready dishes.</p>
      </div>
      <label class="relative">
        <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          v-model="search"
          type="search"
          placeholder="Search tickets..."
          class="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-700 sm:w-60"
        />
      </label>
    </div>

    <div class="mb-5 flex gap-2">
      <button
        v-for="item in ['All stations', 'Kitchen', 'Bar']"
        :key="item"
        type="button"
        class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
        :class="station === item ? 'bg-emerald-800 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'"
        @click="station = item"
      >
        {{ item }}
      </button>
    </div>

    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="ticket in visible" :key="ticket.id" class="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-base font-bold text-emerald-800">{{ ticket.id }}</p>
            <p class="mt-0.5 text-xs font-medium text-slate-500">{{ ticket.table }} â€¢ {{ ticket.station }}</p>
          </div>
          <span
            class="rounded-full px-2.5 py-1 text-[11px] font-semibold"
            :class="ticket.status === 'Ready' ? 'bg-emerald-50 text-emerald-700' : ticket.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700'"
          >
            {{ ticket.status }}
          </span>
        </div>

        <p class="my-4 flex-1 border-y border-slate-100 py-4 text-sm leading-relaxed text-slate-700">{{ ticket.itemsText }}</p>

        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-1.5 text-xs font-medium" :class="ticket.elapsed >= 15 ? 'text-rose-600' : 'text-slate-500'">
            <Clock3 :size="14" /> {{ ticket.elapsed }} min
          </span>
          <button
            v-if="ticket.status !== 'Ready'"
            type="button"
            class="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
            @click="advance(ticket)"
          >
            {{ ticket.status === 'Pending' ? 'Start' : 'Mark Ready' }} <Check :size="13" />
          </button>
          <span v-else class="text-xs font-bold text-emerald-700">Ready for pickup</span>
        </div>
      </article>
    </section>
    <p v-if="loading" class="py-6 text-center text-sm text-slate-500">Loading kitchen orders...</p>
    <p v-else-if="error" class="py-6 text-center text-sm text-rose-600">{{ error }}</p>
    <p v-else-if="!visible.length" class="py-6 text-center text-sm text-slate-500">No active kitchen orders.</p>
  </WaiterLayout>
</template>


