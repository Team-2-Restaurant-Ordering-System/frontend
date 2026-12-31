<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import { fetchOrderById } from '../../../services/order.js'
import { resolveOrderTableLabel } from '../../../utils/kitchenOrders.js'
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  LayoutDashboard,
  MapPin,
  RefreshCw,
  UserRound,
} from '@lucide/vue'

const route = useRoute()
const orderId = computed(() => String(route.params.orderId || ''))
const loading = ref(true)
const apiError = ref('')
const rawOrder = ref(null)

const statusLabels = {
  pending: 'Pending',
  preparing: 'In Kitchen',
  in_kitchen: 'In Kitchen',
  in_progress: 'In Progress',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

async function loadOrder() {
  if (!orderId.value) return
  loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrderById(orderId.value)
    rawOrder.value = res?.data || res
  } catch (err) {
    apiError.value = err.message || 'Unable to load order details.'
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
      status: 'Pending',
      createdAt: '—',
      notes: '',
      items: [],
      totalAmount: 0,
    }
  }
  const created = row.created_at ? new Date(row.created_at) : null
  return {
    orderNumber: row.order_number || `ORD-${row.id}`,
    customer: row.session?.guest_name || row.user?.name || 'Guest',
    table: resolveOrderTableLabel(row),
    status: statusLabels[String(row.status || 'pending').toLowerCase()] || 'Pending',
    createdAt: created && !Number.isNaN(created.getTime())
      ? created.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      : 'Just now',
    notes: row.note || '',
    items: (row.items || []).map((entry) => ({
      name: entry.menu_item?.name || 'Dish',
      detail: entry.note || entry.menu_item?.description || '',
      quantity: Number(entry.quantity || 1),
      price: Number(entry.unit_price ?? entry.menu_item?.price ?? 0),
    })),
    totalAmount: Number(row.total_amount || 0),
  }
})

const subtotal = computed(() => order.value.items.reduce((sum, item) => sum + item.price * item.quantity, 0))
const total = computed(() => (order.value.totalAmount > 0 ? order.value.totalAmount : subtotal.value))
const currency = (amount) => `$${Number(amount || 0).toFixed(2)}`
</script>

<template>
  <AdminLayout>
    <div class="mx-auto max-w-6xl">
      <header class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <RouterLink to="/admin/orders" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
            <ArrowLeft :size="16" /> Back to orders
          </RouterLink>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Order details</p>
          <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">#{{ order.orderNumber }}</h1>
          <p class="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-500"><Clock3 :size="15" /> Placed {{ order.createdAt }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" :disabled="loading" @click="loadOrder">
            <RefreshCw :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
          </button>
          <RouterLink to="/admin" class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <LayoutDashboard :size="16" /> Dashboard
          </RouterLink>
          <span class="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">{{ order.status }}</span>
          <RouterLink :to="`/admin/orders/${orderId}/status`" class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900">Update status <ArrowRight :size="15" /></RouterLink>
        </div>
      </header>

      <div v-if="apiError" role="alert" class="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        {{ apiError }}
      </div>

      <div class="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div class="space-y-6">
          <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div class="flex items-center gap-2">
              <UserRound :size="18" class="text-emerald-800" />
              <h2 class="font-bold text-slate-900">Customer and service</h2>
            </div>
            <div class="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Customer / Staff</p>
                <p class="mt-1 font-semibold text-slate-800">{{ order.customer }}</p>
              </div>
              <div>
                <p class="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-400"><MapPin :size="13" /> Table</p>
                <p class="mt-1 font-semibold text-slate-800">{{ order.table }}</p>
              </div>
            </div>
          </section>

          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div class="border-b border-slate-100 p-5 sm:px-6">
              <h2 class="font-bold text-slate-900">Items ordered</h2>
              <p class="mt-1 text-sm text-slate-500">{{ order.items.reduce((sum, item) => sum + item.quantity, 0) }} item(s)</p>
            </div>
            <div v-if="order.items.length" class="divide-y divide-slate-100 px-5 sm:px-6">
              <div v-for="(item, idx) in order.items" :key="`${item.name}-${idx}`" class="flex items-start justify-between gap-4 py-4">
                <div>
                  <p class="font-semibold text-slate-800">{{ item.name }} <span class="font-normal text-slate-500">× {{ item.quantity }}</span></p>
                  <p v-if="item.detail" class="mt-1 text-sm text-slate-500">{{ item.detail }}</p>
                </div>
                <span class="shrink-0 font-semibold text-slate-800">{{ currency(item.price * item.quantity) }}</span>
              </div>
            </div>
            <p v-else class="px-6 py-8 text-sm text-slate-500">No items recorded on this order.</p>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="font-bold text-slate-900">Kitchen notes</h2>
            <p class="mt-2 text-sm leading-6 text-slate-600">{{ order.notes || 'No special instructions.' }}</p>
          </section>
        </div>

        <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">Payment summary</h2>
          <div class="mt-5 space-y-3 border-b border-slate-100 pb-5 text-sm">
            <div class="flex justify-between text-slate-600"><span>Subtotal</span><span>{{ currency(subtotal) }}</span></div>
          </div>
          <div class="flex justify-between py-5 text-base font-bold text-slate-900"><span>Total</span><span>{{ currency(total) }}</span></div>
          <p class="rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-500">Payment status is managed at checkout.</p>
          <RouterLink to="/admin/orders" class="mt-5 block rounded-lg border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Return to order list</RouterLink>
        </aside>
      </div>
    </div>
  </AdminLayout>
</template>
