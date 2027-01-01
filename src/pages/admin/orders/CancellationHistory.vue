<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import { fetchOrderCancellations } from '../../../services/order.js'
import { extractOrdersList, resolveOrderTableLabel } from '../../../utils/kitchenOrders.js'
import { ArrowLeft, RefreshCw, Search, XCircle } from '@lucide/vue'

const search = ref('')
const cancellations = ref([])
const loading = ref(true)
const apiError = ref('')

function mapCancellation(row) {
  const order = row.order || {}
  const dateObj = row.created_at ? new Date(row.created_at) : null
  const cancelledAt = dateObj && !Number.isNaN(dateObj.getTime())
    ? dateObj.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Unknown'

  return {
    rawId: row.id,
    orderId: order.id || row.order_id,
    id: order.order_number || `ORD-${row.order_id || row.id}`,
    customer: order.session?.guest_name || order.user?.name || 'Guest',
    table: resolveOrderTableLabel(order),
    amount: Number(order.total_amount || 0),
    reason: row.description ? `${row.reason} — ${row.description}` : (row.reason || 'No reason provided'),
    cancelledAt,
    cancelledBy: row.user?.name || 'Staff',
  }
}

async function loadCancellations() {
  loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrderCancellations({ per_page: 100 })
    cancellations.value = extractOrdersList(res).map(mapCancellation)
  } catch (err) {
    apiError.value = err.message || 'Unable to load cancellation history.'
  } finally {
    loading.value = false
  }
}

onMounted(loadCancellations)

const visibleCancellations = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return cancellations.value

  return cancellations.value.filter((entry) =>
    [entry.id, entry.customer, entry.table, entry.reason, entry.cancelledBy]
      .some((value) => String(value || '').toLowerCase().includes(query)),
  )
})

const money = (amount) => `$${Number(amount || 0).toFixed(2)}`
</script>

<template>
  <AdminLayout>
    <div>
      <header class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <RouterLink to="/admin/orders" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
            <ArrowLeft :size="16" /> Back to orders
          </RouterLink>
          <div class="flex items-start gap-3">
            <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700"><XCircle :size="21" /></span>
            <div>
              <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-700">Order records</p>
              <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Cancellation history</h1>
              <p class="mt-1 text-sm text-[#5A6B62]">Review cancelled orders, reasons, and staff records.</p>
            </div>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          :disabled="loading"
          @click="loadCancellations"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
      </header>

      <div v-if="apiError" role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
        {{ apiError }}
      </div>

      <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-bold text-slate-900">Cancelled orders</h2>
            <p class="mt-1 text-sm text-slate-500">{{ visibleCancellations.length }} records</p>
          </div>
          <label class="relative block w-full sm:max-w-sm">
            <Search :size="17" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="search" type="search" placeholder="Search order, customer, or reason" class="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th class="px-5 py-3 font-semibold">Order</th>
                <th class="px-4 py-3 font-semibold">Customer / table</th>
                <th class="px-4 py-3 font-semibold">Reason</th>
                <th class="px-4 py-3 font-semibold">Cancelled at</th>
                <th class="px-4 py-3 font-semibold">Cancelled by</th>
                <th class="px-5 py-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="entry in visibleCancellations" :key="entry.rawId" class="hover:bg-slate-50/70">
                <td class="whitespace-nowrap px-5 py-4 font-bold text-rose-800">
                  <RouterLink v-if="entry.orderId" :to="`/admin/orders/${entry.orderId}`" class="hover:underline">
                    #{{ entry.id }}
                  </RouterLink>
                  <span v-else>#{{ entry.id }}</span>
                </td>
                <td class="px-4 py-4">
                  <p class="font-semibold text-slate-800">{{ entry.customer }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">{{ entry.table }}</p>
                </td>
                <td class="px-4 py-4 text-slate-600">{{ entry.reason }}</td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-600">{{ entry.cancelledAt }}</td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-600">{{ entry.cancelledBy }}</td>
                <td class="whitespace-nowrap px-5 py-4 text-right font-semibold text-slate-800">{{ money(entry.amount) }}</td>
              </tr>
              <tr v-if="!loading && visibleCancellations.length === 0">
                <td colspan="6" class="px-5 py-14 text-center text-sm text-slate-500">No cancellation records found.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </AdminLayout>
</template>
