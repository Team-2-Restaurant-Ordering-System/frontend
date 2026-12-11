<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CheckCircle2, ChevronDown, Clock3, Search, XCircle } from '@lucide/vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'

const history = [
  { id: 1093, table: 4, server: 'Maya', station: 'Hot Line / Grill', items: ['Roasted Chicken Supreme ×2', 'Caesar Salad ×1'], prepMinutes: 12, status: 'Completed', completedAt: new Date(Date.now() - 3 * 60_000).toISOString() },
  { id: 1090, table: 9, server: 'Marcus', station: 'Sauté & Pasta', items: ['Truffle Tagliatelle ×2', 'Burrata Salad ×1'], prepMinutes: 14, status: 'Completed', completedAt: new Date(Date.now() - 18 * 60_000).toISOString() },
  { id: 1089, table: 2, server: 'Elena', station: 'Dessert & Bar', items: ['Espresso ×2', 'Chocolate Tart ×1'], prepMinutes: 8, status: 'Completed', completedAt: new Date(Date.now() - 34 * 60_000).toISOString() },
  { id: 1087, table: 18, server: 'Carlos', station: 'Hot Line / Grill', items: ['Wagyu Burger ×2', 'Fries ×2'], prepMinutes: 17, status: 'Completed', completedAt: new Date(Date.now() - 52 * 60_000).toISOString() },
  { id: 1086, table: 7, server: 'Maya', station: 'Garde Manger', items: ['Seasonal Greens ×1'], prepMinutes: 11, status: 'Completed', completedAt: new Date(Date.now() - 82 * 60_000).toISOString() },
  { id: 1083, table: 15, server: 'Elena', station: 'Sauté & Pasta', items: ['Mushroom Risotto ×2'], prepMinutes: 19, status: 'Cancelled', completedAt: new Date(Date.now() - 110 * 60_000).toISOString() },
  { id: 1081, table: 3, server: 'Marcus', station: 'Hot Line / Grill', items: ['Pan-Seared Salmon ×1'], prepMinutes: 13, status: 'Completed', completedAt: new Date(Date.now() - 26 * 60 * 60_000).toISOString() },
]

const searchQuery = ref('')
const statusFilter = ref('All statuses')
const dateFilter = ref('Today')
const selectedOrder = ref(null)
const statusOptions = ['All statuses', 'Completed', 'Cancelled']
const dateOptions = ['Today', 'All dates']

const filteredHistory = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return history.filter((order) => {
    const matchesStatus = statusFilter.value === 'All statuses' || order.status === statusFilter.value
    const matchesDate = dateFilter.value === 'All dates'
      || new Date(order.completedAt).toDateString() === new Date().toDateString()
    const matchesSearch = !query || [
      String(order.id), String(order.table), order.server, order.station, ...order.items,
    ].some((value) => value.toLowerCase().includes(query))
    return matchesStatus && matchesDate && matchesSearch
  })
})

const completedCount = computed(() => history.filter((order) => order.status === 'Completed').length)
const averagePrepTime = computed(() => {
  const completed = history.filter((order) => order.status === 'Completed')
  if (!completed.length) return '—'
  return `${(completed.reduce((sum, order) => sum + order.prepMinutes, 0) / completed.length).toFixed(1)} min`
})

function formatTime(value) {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
</script>

<template>
  <KitchenRoleLayout active-page="history" page-title="Order History">
    <section class="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Kitchen Operations</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">Order History</h1>
        <p class="mt-1 text-xs text-slate-500">Review recently completed and cancelled kitchen tickets.</p>
      </div>
      <RouterLink to="/kitchen" class="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-950 px-3.5 py-2.5 text-xs font-semibold text-white no-underline hover:bg-emerald-900 sm:self-auto">
        <Clock3 :size="14" />Back to Kitchen Display
      </RouterLink>
    </section>

    <section class="mb-5 grid gap-3 sm:grid-cols-3" aria-label="Order history summary">
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Completed tickets</p><p class="mt-2 text-2xl font-bold text-emerald-700">{{ completedCount }}</p></article>
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Average prep time</p><p class="mt-2 text-2xl font-bold text-slate-800">{{ averagePrepTime }}</p></article>
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Cancelled tickets</p><p class="mt-2 text-2xl font-bold text-rose-600">{{ history.filter((order) => order.status === 'Cancelled').length }}</p></article>
    </section>

    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div><h2 class="text-sm font-bold text-slate-900">Kitchen tickets</h2><p class="mt-1 text-[11px] text-slate-500">{{ filteredHistory.length }} tickets shown</p></div>
        <div class="grid gap-2 sm:flex sm:items-center">
          <label class="relative">
            <Search :size="14" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="searchQuery" type="search" placeholder="Search ticket, table or server" class="h-9 w-full rounded-md border border-slate-200 pl-8 pr-3 text-[10px] outline-none focus:border-emerald-700 sm:w-52" />
          </label>
          <label class="relative">
            <select v-model="dateFilter" class="h-9 w-full appearance-none rounded-md border border-slate-200 bg-white py-0 pl-3 pr-8 text-[10px] text-slate-600 outline-none focus:border-emerald-700">
              <option v-for="option in dateOptions" :key="option">{{ option }}</option>
            </select><ChevronDown :size="13" class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>
          <label class="relative">
            <select v-model="statusFilter" class="h-9 w-full appearance-none rounded-md border border-slate-200 bg-white py-0 pl-3 pr-8 text-[10px] text-slate-600 outline-none focus:border-emerald-700">
              <option v-for="option in statusOptions" :key="option">{{ option }}</option>
            </select><ChevronDown :size="13" class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[720px] border-collapse text-left">
          <thead class="bg-slate-50 text-[9px] uppercase tracking-wide text-slate-400">
            <tr><th class="px-5 py-3 font-semibold">Ticket</th><th class="px-4 py-3 font-semibold">Items</th><th class="px-4 py-3 font-semibold">Station</th><th class="px-4 py-3 font-semibold">Prep time</th><th class="px-4 py-3 font-semibold">Completed</th><th class="px-4 py-3 font-semibold">Status</th><th class="px-4 py-3"></th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-[10px] text-slate-600">
            <tr v-for="order in filteredHistory" :key="order.id" class="hover:bg-slate-50/70">
              <td class="px-5 py-3"><strong class="block text-xs text-slate-800">#{{ order.id }}</strong><small class="mt-1 block text-slate-400">Table {{ order.table }} · {{ order.server }}</small></td>
              <td class="max-w-52 truncate px-4 py-3">{{ order.items.join(', ') }}</td>
              <td class="px-4 py-3">{{ order.station }}</td>
              <td class="px-4 py-3">{{ order.prepMinutes }} min</td>
              <td class="px-4 py-3">{{ formatTime(order.completedAt) }}</td>
              <td class="px-4 py-3"><span class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold" :class="order.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'"><CheckCircle2 v-if="order.status === 'Completed'" :size="11" /><XCircle v-else :size="11" />{{ order.status }}</span></td>
              <td class="px-4 py-3"><button type="button" class="font-semibold text-emerald-800 hover:underline" :aria-expanded="selectedOrder?.id === order.id" @click="selectedOrder = selectedOrder?.id === order.id ? null : order">Details</button></td>
            </tr>
            <tr v-if="filteredHistory.length === 0"><td colspan="7" class="px-5 py-12 text-center text-xs text-slate-500">No tickets match these filters.</td></tr>
          </tbody>
        </table>
      </div>
      <div v-if="selectedOrder" class="border-t border-slate-100 bg-slate-50 px-5 py-4">
        <div class="flex items-start justify-between gap-3">
          <div><h3 class="text-xs font-bold text-slate-800">Ticket #{{ selectedOrder.id }} details</h3><p class="mt-1 text-[10px] text-slate-500">Table {{ selectedOrder.table }} · Server {{ selectedOrder.server }} · {{ selectedOrder.station }}</p></div>
          <button type="button" class="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700" aria-label="Close ticket details" @click="selectedOrder = null"><XCircle :size="16" /></button>
        </div>
        <ul class="mt-3 flex flex-wrap gap-2">
          <li v-for="item in selectedOrder.items" :key="item" class="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] text-slate-600">{{ item }}</li>
        </ul>
      </div>
    </section>
  </KitchenRoleLayout>
</template>