<script setup>
import { computed, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Search } from '@lucide/vue'

const search = ref('')
const filter = ref('All')
const orders = ref([
  { id: '#ORD-1094', table: 'T-02', party: 'Carter Party', items: 4, status: 'Ready', time: '12:42 PM', total: 142 },
  { id: '#ORD-1093', table: 'P-01', party: 'Noah Williams', items: 3, status: 'In Progress', time: '12:39 PM', total: 84.5 },
  { id: '#ORD-1092', table: 'T-04', party: 'Walk-in Party', items: 2, status: 'In Kitchen', time: '12:35 PM', total: 68 },
  { id: '#ORD-1091', table: 'BAR-03', party: 'Emma Johnson', items: 5, status: 'Pending', time: '12:21 PM', total: 119 },
])

const visible = computed(() => orders.value.filter((order) => {
  const matchesFilter = filter.value === 'All' || order.status === filter.value
  const query = search.value.toLowerCase()
  const matchesSearch = !query || [order.id, order.table, order.party, order.status].some((value) => value.toLowerCase().includes(query))
  return matchesFilter && matchesSearch
}))

const statusClass = (status) => ({
  Ready: 'bg-emerald-50 text-emerald-700',
  'In Progress': 'bg-blue-50 text-blue-700',
  'In Kitchen': 'bg-amber-50 text-amber-700',
  Pending: 'bg-slate-100 text-slate-600',
}[status])
</script>

<template>
  <WaiterLayout>
    <div class="mb-5">
      <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Waiter operations</p>
      <h1 class="mt-1 text-2xl font-bold text-slate-900">Orders</h1>
    </div>
    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex gap-2 overflow-x-auto">
          <button v-for="item in ['All', 'Pending', 'In Kitchen', 'In Progress', 'Ready']" :key="item" type="button" class="shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold" :class="filter === item ? 'bg-emerald-950 text-white' : 'bg-slate-100 text-slate-600'" @click="filter = item">{{ item }}</button>
        </div>
        <label class="relative">
          <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input v-model="search" type="search" placeholder="Search orders" class="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none sm:w-56" />
        </label>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[700px] text-left text-xs">
          <thead class="bg-slate-50 text-[10px] uppercase text-slate-500">
            <tr><th class="px-4 py-3">Order</th><th class="px-4 py-3">Table / party</th><th class="px-4 py-3">Items</th><th class="px-4 py-3">Time</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Total</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="order in visible" :key="order.id" class="hover:bg-slate-50">
              <td class="px-4 py-3 font-bold text-emerald-900">{{ order.id }}</td>
              <td class="px-4 py-3"><p class="font-semibold">{{ order.table }}</p><p class="mt-0.5 text-slate-500">{{ order.party }}</p></td>
              <td class="px-4 py-3 text-slate-600">{{ order.items }} items</td>
              <td class="px-4 py-3 text-slate-600">{{ order.time }}</td>
              <td class="px-4 py-3"><span class="rounded-full px-2.5 py-1 text-[10px] font-semibold" :class="statusClass(order.status)">{{ order.status }}</span></td>
              <td class="px-4 py-3 text-right font-bold">${{ order.total.toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!visible.length" class="py-12 text-center text-xs text-slate-500">No orders match this view.</p>
    </section>
  </WaiterLayout>
</template>