<script setup>
import { computed, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Check, Clock3, Search } from '@lucide/vue'

const station = ref('All stations')
const search = ref('')
const tickets = ref([
  { id: '#ORD-1094', table: 'T-02', station: 'Kitchen', items: 'Pan-Seared Halibut ×2, Ribeye Steak ×1', elapsed: 18, status: 'Ready' },
  { id: '#ORD-1093', table: 'P-01', station: 'Kitchen', items: 'Truffle Tagliatelle ×2, Burrata Salad', elapsed: 12, status: 'In Progress' },
  { id: '#ORD-1092', table: 'T-04', station: 'Kitchen', items: 'Wagyu Burger ×1, Sweet Potato Fries', elapsed: 8, status: 'Pending' },
  { id: '#ORD-1091', table: 'BAR-03', station: 'Bar', items: 'Smoked Old Fashioned ×2, Sparkling Water', elapsed: 6, status: 'In Progress' },
])
const visible = computed(() => tickets.value.filter((ticket) =>
  (station.value === 'All stations' || ticket.station === station.value) &&
  (!search.value || `${ticket.id} ${ticket.table} ${ticket.items}`.toLowerCase().includes(search.value.toLowerCase()))
))

function advance(ticket) {
  ticket.status = ticket.status === 'Pending' ? 'In Progress' : 'Ready'
}
</script>

<template>
  <WaiterLayout>
    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Waiter operations</p><h1 class="mt-1 text-2xl font-bold text-slate-900">Kitchen &amp; Bar Status</h1></div>
      <label class="relative"><Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input v-model="search" type="search" placeholder="Search tickets" class="h-9 rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none" /></label>
    </div>
    <div class="mb-4 flex gap-2">
      <button v-for="item in ['All stations', 'Kitchen', 'Bar']" :key="item" type="button" class="rounded-full px-3 py-1.5 text-[10px] font-semibold" :class="station === item ? 'bg-emerald-950 text-white' : 'bg-slate-100 text-slate-600'" @click="station = item">{{ item }}</button>
    </div>
    <section class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="ticket in visible" :key="ticket.id" class="rounded-xl border border-slate-200 bg-white p-4">
        <div class="flex justify-between gap-3"><div><p class="text-sm font-bold text-emerald-900">{{ ticket.id }}</p><p class="mt-1 text-[10px] text-slate-500">{{ ticket.table }} · {{ ticket.station }}</p></div><span class="rounded-full px-2 py-1 text-[9px] font-semibold" :class="ticket.status === 'Ready' ? 'bg-emerald-50 text-emerald-700' : ticket.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'">{{ ticket.status }}</span></div>
        <p class="my-4 border-y border-slate-100 py-4 text-xs leading-5 text-slate-700">{{ ticket.items }}</p>
        <div class="flex items-center justify-between"><span class="inline-flex items-center gap-1 text-[10px]" :class="ticket.elapsed >= 15 ? 'text-rose-600' : 'text-slate-500'"><Clock3 :size="13" /> {{ ticket.elapsed }} min</span><button v-if="ticket.status !== 'Ready'" type="button" class="inline-flex items-center gap-1 rounded-lg bg-emerald-950 px-3 py-2 text-[10px] font-semibold text-white" @click="advance(ticket)">{{ ticket.status === 'Pending' ? 'Start' : 'Mark ready' }} <Check :size="12" /></button><span v-else class="text-[10px] font-semibold text-emerald-700">Ready for pickup</span></div>
      </article>
    </section>
  </WaiterLayout>
</template>