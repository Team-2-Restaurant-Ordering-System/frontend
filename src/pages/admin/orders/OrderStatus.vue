<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import { cancelOrder, fetchOrderById, updateOrderStatus } from '../../../services/order.js'
import { resolveOrderTableLabel } from '../../../utils/kitchenOrders.js'
import {
  ArrowLeft,
  Check,
  Clock3,
  MapPin,
  UserRound,
} from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const orderId = computed(() => String(route.params.orderId || ''))

const rawOrder = ref(null)
const selectedStatus = ref('pending')
const note = ref('')
const cancelReason = ref('')
const loading = ref(true)
const saving = ref(false)
const apiError = ref('')

const statuses = [
  { api: 'pending', name: 'Pending', description: 'Order received and waiting to be prepared.', marker: '1' },
  { api: 'preparing', name: 'In progress', description: 'The kitchen is preparing this order.', marker: '2' },
  { api: 'ready', name: 'Ready', description: 'The order is ready to serve or collect.', marker: '3' },
  { api: 'completed', name: 'Completed', description: 'The order has been served and closed.', marker: '4' },
  { api: 'cancelled', name: 'Cancelled', description: 'The order will not be fulfilled.', marker: '×' },
]

const statusTone = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  preparing: 'bg-blue-50 text-blue-700 ring-blue-200',
  in_kitchen: 'bg-blue-50 text-blue-700 ring-blue-200',
  in_progress: 'bg-blue-50 text-blue-700 ring-blue-200',
  ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
}

async function loadOrder() {
  if (!orderId.value) return
  loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrderById(orderId.value)
    const data = res?.data || res
    rawOrder.value = data
    const s = String(data?.status || 'pending').toLowerCase()
    selectedStatus.value = s === 'in_kitchen' || s === 'in_progress' ? 'preparing' : s
  } catch (err) {
    apiError.value = err.message || 'Unable to load order.'
  } finally {
    loading.value = false
  }
}

onMounted(loadOrder)

const order = computed(() => {
  const row = rawOrder.value
  if (!row) {
    return {
      orderNumber: orderId.value,
      customer: '—',
      table: '—',
      status: 'pending',
      createdAt: '—',
      items: 0,
      total: 0,
    }
  }
  const itemsCount = Array.isArray(row.items)
    ? row.items.reduce((sum, item) => sum + Number(item.quantity || 1), 0)
    : Number(row.items_count || 0)
  const created = row.created_at ? new Date(row.created_at) : null
  return {
    orderNumber: row.order_number || `ORD-${row.id}`,
    customer: row.session?.guest_name || row.user?.name || 'Guest',
    table: resolveOrderTableLabel(row),
    status: String(row.status || 'pending').toLowerCase(),
    createdAt: created && !Number.isNaN(created.getTime())
      ? created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Just now',
    items: itemsCount,
    total: Number(row.total_amount || 0),
  }
})

async function saveStatus() {
  if (saving.value) return
  apiError.value = ''

  if (selectedStatus.value === 'cancelled' && !cancelReason.value.trim()) {
    apiError.value = 'Enter a cancellation reason before cancelling an order.'
    return
  }

  saving.value = true
  try {
    if (selectedStatus.value === 'cancelled') {
      await cancelOrder(orderId.value, {
        reason: cancelReason.value.trim(),
        description: note.value.trim() || null,
      })
    } else {
      await updateOrderStatus(orderId.value, selectedStatus.value, {
        note: note.value.trim() || null,
      })
    }
    router.push(`/admin/orders/${orderId.value}`)
  } catch (err) {
    apiError.value = err.message || 'Unable to save order status.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AdminLayout>
    <div class="mx-auto max-w-5xl">
      <header class="mb-8">
        <RouterLink :to="`/admin/orders/${orderId}`" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
          <ArrowLeft :size="16" /> Back to order details
        </RouterLink>
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Order management</p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Update order status</h1>
        <p class="mt-2 text-sm text-slate-500">Change progress for <span class="font-semibold text-slate-700">#{{ order.orderNumber }}</span>.</p>
      </header>

      <div v-if="apiError" role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        {{ apiError }}
      </div>

      <div class="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div class="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="font-bold text-slate-900">Select a status</h2>
              <p class="mt-1 text-sm text-slate-500">Choose the latest progress for this order.</p>
            </div>
            <span class="w-fit rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset capitalize" :class="statusTone[order.status] || statusTone.pending">Current: {{ order.status }}</span>
          </div>

          <div class="mt-5 space-y-3">
            <label v-for="status in statuses" :key="status.api" class="flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition" :class="selectedStatus === status.api ? 'border-emerald-700 bg-emerald-50/50 ring-2 ring-emerald-100' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'">
              <input v-model="selectedStatus" class="mt-1 size-4 accent-emerald-800" type="radio" name="order-status" :value="status.api" />
              <span class="grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold" :class="statusTone[status.api]">{{ status.marker }}</span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-slate-900">{{ status.name }}</span>
                <span class="mt-1 block text-sm text-slate-500">{{ status.description }}</span>
              </span>
              <Check v-if="selectedStatus === status.api" :size="18" class="mt-1 shrink-0 text-emerald-800" />
            </label>
          </div>

          <label v-if="selectedStatus === 'cancelled'" class="mt-6 block text-sm font-semibold text-slate-700">
            Cancellation reason <span class="text-rose-600">*</span>
            <input v-model="cancelReason" type="text" required placeholder="e.g. Guest changed order" class="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>

          <label class="mt-6 block text-sm font-semibold text-slate-700">
            Update note <span class="font-normal text-slate-400">(optional)</span>
            <textarea v-model="note" rows="3" placeholder="Add a short note for the team" class="mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"></textarea>
          </label>

          <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <RouterLink :to="`/admin/orders/${orderId}`" class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</RouterLink>
            <button type="button" :disabled="saving || loading" class="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60" @click="saveStatus">
              <Check :size="16" /> {{ saving ? 'Saving…' : 'Save status' }}
            </button>
          </div>
        </section>

        <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">Order summary</h2>
          <div class="mt-5 space-y-4 border-b border-slate-100 pb-5 text-sm">
            <div class="flex items-start gap-3"><UserRound :size="17" class="mt-0.5 text-slate-400" /><div><p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Customer / Staff</p><p class="mt-1 font-semibold text-slate-800">{{ order.customer }}</p></div></div>
            <div class="flex items-start gap-3"><MapPin :size="17" class="mt-0.5 text-slate-400" /><div><p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Table</p><p class="mt-1 font-semibold text-slate-800">{{ order.table }}</p></div></div>
            <div class="flex items-start gap-3"><Clock3 :size="17" class="mt-0.5 text-slate-400" /><div><p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Placed</p><p class="mt-1 font-semibold text-slate-800">{{ order.createdAt }}</p></div></div>
          </div>
          <div class="flex justify-between pt-5 text-sm text-slate-600"><span>{{ order.items }} item(s)</span><span class="font-bold text-slate-900">${{ order.total.toFixed(2) }}</span></div>
        </aside>
      </div>
    </div>
  </AdminLayout>
</template>
