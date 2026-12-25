<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import { ArrowLeft, Search, XCircle,} from '@lucide/vue'
import { fetchAllOrders } from '../../../services/order.js'

const search = ref('')
const cancellations = ref([])
const loading = ref(false)
const errorMessage = ref('')

const money = (amount) => `$${Number(amount || 0).toFixed(2)}`

const formatDate = (date) => {
  if (!date) return 'Not provided'
  const parsedDate = new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return 'Not provided'

  return parsedDate.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const normalizeCancellation = (order) => {
  const session = order.session || {}
  const table = session.table || {}

  const reasons = Array.isArray(order.cancellation_reasons)
    ? order.cancellation_reasons
    : []

  return {
    id: order.id,
    orderNumber: order.order_number || `ORD-${order.id}`,

    customer:
      session.guest_name ||
      order.user?.name ||
      'Walk-in Customer',

    table:
      table.table_number ||
      table.name ||
      (order.session_id
        ? `Session #${order.session_id}`
        : 'Not assigned'),

    // Every cancellation reason from backend
    reasons: reasons.map((item) => ({
      id: item.id,
      reason: item.reason || 'Not provided',
      description: item.description || '',
      cancelledBy: item.user?.name || 'Not provided',
      cancelledAt: item.created_at || null,
    })),

    amount: Number(order.total_amount || 0),
  }
}
const loadCancellations = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const allOrders = []
    let page = 1
    let lastPage = 1

    // Load all pages because the API returns 15 records per page.
    do {
      const response = await fetchAllOrders(page)

      const pagination = response?.data?.data
        ? response.data
        : response?.data

      const records = Array.isArray(pagination?.data)
        ? pagination.data
        : Array.isArray(pagination)
          ? pagination
          : []

      allOrders.push(...records)

      lastPage = Number(pagination?.last_page || 1)
      page += 1
    } while (page <= lastPage)

   cancellations.value = allOrders
  .filter(
    (order) =>
      String(order.status).toLowerCase() === 'cancelled'
  )
  .map(normalizeCancellation)

  } catch (error) {
    console.error('Failed to load cancellation history:', error)

    errorMessage.value =
      error.data?.message ||
      error.message ||
      'Unable to load cancellation history.'
  } finally {
    loading.value = false
  }
}

const visibleCancellations = computed(() => {
  const query = search.value.trim().toLowerCase()

  if (!query) return cancellations.value

  return cancellations.value.filter((entry) => {
    const basicFields = [
      entry.orderNumber,
      entry.customer,
      entry.table,
    ]

    const reasonFields = entry.reasons.flatMap((item) => [
      item.reason,
      item.description,
      item.cancelledBy,
    ])

    return [...basicFields, ...reasonFields].some((value) =>
      String(value).toLowerCase().includes(query)
    )
  })
})

onMounted(loadCancellations)
</script>

<template>
  <AdminLayout>
    <div class="mx-auto max-w-6xl">
      <header class="mb-8">
        <RouterLink
          to="/admin/orders"
          class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800" >
          <ArrowLeft :size="16" /> Back to orders
        </RouterLink>

        <div class="flex items-start gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700">
            <XCircle :size="21" />
          </span>

          <div>
            <p class="text-xs font-bold uppercase tracking-[0.18em] text-rose-700">Order records</p>
            <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Cancellation history</h1>
            <p class="mt-2 text-sm text-slate-500"> Review cancelled orders and their available records.</p>
          </div>
        </div>
      </header>

      <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-bold text-slate-900"> Cancelled orders</h2>
            <p class="mt-1 text-sm text-slate-500">{{ visibleCancellations.length }} records</p>
          </div>

          <label class="relative block w-full sm:max-w-sm">
            <Search :size="17" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              v-model="search"
              type="search"
              placeholder="Search order, customer, or note"
              class="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"/>
          </label>
        </div>

        <div v-if="loading"class="p-10 text-center text-sm text-slate-500">Loading cancellation history...</div>
        <div v-else-if="errorMessage"class="p-6">
          <p class="text-sm font-medium text-red-700">{{ errorMessage }}</p>
          <button
            type="button"
            @click="loadCancellations"
            class="mt-4 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900" >
            Try again
          </button>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-sm">
           <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
             <tr>
                <th class="px-5 py-3 font-semibold">Order</th>
                <th class="px-4 py-3 font-semibold">Customer / Table</th>
                <th class="px-4 py-3 font-semibold">Cancellation Reason</th>
                <th class="px-4 py-3 font-semibold">Cancelled By</th>
                <th class="px-4 py-3 font-semibold">Cancelled Date</th>
                <th class="px-5 py-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-100">
      <template v-for="entry in visibleCancellations" :key="entry.id">
        <tr v-for="(reason, index) in entry.reasons":key="reason.id"class="transition hover:bg-slate-50/70">
        <td v-if="index === 0":rowspan="entry.reasons.length"class="whitespace-nowrap px-5 py-4 align-top">
        <RouterLink :to="`/admin/orders/${entry.id}`"class="font-bold text-rose-800 hover:underline">#{{ entry.orderNumber }}</RouterLink>
        </td>

      <td
        v-if="index === 0"
        :rowspan="entry.reasons.length"
        class="px-4 py-4 align-top">
        <p class="font-semibold text-slate-800">{{ entry.customer }}</p>
        <p class="mt-0.5 text-xs text-slate-500">{{ entry.table }}</p>
      </td>

      <td class="px-4 py-4">
        <p class="font-semibold text-slate-800">{{ reason.reason }}</p>
        <p v-if="reason.description"class="mt-1 max-w-xs text-xs text-slate-500">{{ reason.description }}</p>
      </td>
      <td class="whitespace-nowrap px-4 py-4 text-slate-600">{{ reason.cancelledBy }}</td>
      <td class="whitespace-nowrap px-4 py-4 text-slate-600">{{ formatDate(reason.cancelledAt) }}</td>
      <td v-if="index === 0":rowspan="entry.reasons.length"class="whitespace-nowrap px-5 py-4 text-right align-top font-semibold text-slate-800"> {{ money(entry.amount) }}</td>
      </tr>

             <tr v-if="entry.reasons.length === 0" :key="`empty-${entry.id}`">
             <td class="px-5 py-4">
              <RouterLink :to="`/admin/orders/${entry.id}`"class="font-bold text-rose-800 hover:underline"> #{{ entry.orderNumber }}</RouterLink>
            </td>
              <td class="px-4 py-4">{{ entry.customer }} / {{ entry.table }}</td>
              <td class="px-4 py-4 text-slate-500"> No cancellation reason recorded</td>
              <td class="px-4 py-4 text-slate-500">Not provided</td>
              <td class="px-4 py-4 text-slate-500">Not provided</td>
              <td class="px-5 py-4 text-right font-semibold">{{ money(entry.amount) }}</td>
              </tr>
              </template>
              <tr v-if="visibleCancellations.length === 0">
              <td colspan="6" class="px-5 py-14 text-center text-sm text-slate-500">No cancellation records match your search.</td>
            </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </AdminLayout>
</template>
