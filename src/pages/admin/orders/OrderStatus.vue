
<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import {
  ArrowLeft, Check, Clock3, MapPin, UserRound,
} from '@lucide/vue'
import {
  fetchOrder,
  updateOrderStatus,
} from '../../../services/order.js'

const route = useRoute()
const router = useRouter()

const orderId = computed(() => String(route.params.orderId || ''))

const order = ref(null)
const selectedStatus = ref('')
const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// Backend status -> UI label
const statusOptions = [
  {
    value: 'pending',
    name: 'Pending',
    description: 'Order received and waiting to be prepared.',
    marker: '1',
  },
  {
    value: 'preparing',
    name: 'In progress',
    description: 'The kitchen is preparing this order.',
    marker: '2',
  },
  {
    value: 'ready',
    name: 'Ready',
    description: 'The order is ready to serve or collect.',
    marker: '3',
  },
  {
    value: 'completed',
    name: 'Completed',
    description: 'The order has been served and closed.',
    marker: '4',
  },
  {
    value: 'cancelled',
    name: 'Cancelled',
    description: 'The order will not be fulfilled.',
    marker: '×',
  },
]

const statusLabels = {
  pending: 'Pending',
  preparing: 'In progress',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const statusTone = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  preparing: 'bg-blue-50 text-blue-700 ring-blue-200',
  ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const currentStatus = computed(() => order.value?.status || '')

const currentStatusLabel = computed(() =>
  statusLabels[currentStatus.value] || currentStatus.value || 'Unknown'
)

const customer = computed(() =>
  order.value?.session?.guest_name ||
  order.value?.user?.name ||
  'Walk-in Customer'
)

const table = computed(() =>
  order.value?.session?.table?.table_number ||
  order.value?.session?.table?.name ||
  (order.value?.session_id
    ? `Session #${order.value.session_id}`
    : 'Not assigned')
)

const itemCount = computed(() => {
  const items = Array.isArray(order.value?.items)
    ? order.value.items
    : []

  return items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  )
})

const total = computed(() =>
  Number(order.value?.total_amount || 0)
)

const formatDate = (date) => {
  if (!date) return '-'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return '-'

  return parsedDate.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const currency = (amount) =>
  `$${Number(amount || 0).toFixed(2)}`

// Fetch actual order from backend
const loadOrder = async () => {
  if (!orderId.value) {
    errorMessage.value = 'Order ID was not found.'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetchOrder(orderId.value)

    order.value = response?.data?.data ?? response?.data ?? response

    if (!order.value?.id) {
      throw new Error('Order information was not found.')
    }

    selectedStatus.value = order.value.status || 'pending'
  } catch (error) {
    console.error('Failed to load order:', error)

    errorMessage.value =
      error.data?.message ||
      error.message ||
      'Unable to load order information.'
  } finally {
    loading.value = false
  }
}

// Save status to backend
const saveStatus = async () => {
  if (!order.value || !selectedStatus.value || saving.value) return

  if (selectedStatus.value === currentStatus.value) {
    errorMessage.value = 'Please select a different status.'
    return
  }

  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await updateOrderStatus(orderId.value, selectedStatus.value)

    successMessage.value = 'Order status updated successfully.'

    // Navigate back only after the backend confirms success.
    await router.push(`/admin/orders/${orderId.value}`)
  } catch (error) {
    console.error('Failed to update order status:', error)

    errorMessage.value =
      error.data?.message ||
      error.message ||
      'Unable to update order status.'
  } finally {
    saving.value = false
  }
}

onMounted(loadOrder)
</script>

<template>
  <AdminLayout>
    <div class="mx-auto max-w-5xl">
      <header class="mb-8">
        <RouterLink
          :to="`/admin/orders/${orderId}`"
          class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800"
        >
          <ArrowLeft :size="16" /> Back to order details
        </RouterLink>

        <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
          Order management
        </p>

        <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          Update order status
        </h1>

        <p class="mt-2 text-sm text-slate-500">
          Change the progress for
          <span class="font-semibold text-slate-700">
            #{{ order?.order_number || orderId }}
          </span>.
        </p>
      </header>

      <div
        v-if="loading"
        class="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500"
      >
        Loading order information...
      </div>

      <div
        v-else-if="errorMessage && !order"
        class="rounded-xl border border-red-200 bg-white p-6"
      >
        <p class="font-semibold text-red-700">{{ errorMessage }}</p>

        <button
          type="button"
          @click="loadOrder"
          class="mt-4 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </div>

      <div v-else-if="order" class="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div class="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="font-bold text-slate-900">Select a status</h2>
              <p class="mt-1 text-sm text-slate-500">
                Choose the latest progress for this order.
              </p>
            </div>

            <span
              class="w-fit rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset"
              :class="statusTone[currentStatus]"
            >
              Current: {{ currentStatusLabel }}
            </span>
          </div>

          <div class="mt-5 space-y-3">
            <label
              v-for="status in statusOptions"
              :key="status.value"
              class="flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition"
              :class="selectedStatus === status.value
                ? 'border-emerald-700 bg-emerald-50/50 ring-2 ring-emerald-100'
                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'"
            >
              <input
                v-model="selectedStatus"
                class="mt-1 size-4 accent-emerald-800"
                type="radio"
                name="order-status"
                :value="status.value"
              />

              <span
                class="grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold"
                :class="statusTone[status.value]"
              >
                {{ status.marker }}
              </span>

              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-slate-900">
                  {{ status.name }}
                </span>
                <span class="mt-1 block text-sm text-slate-500">
                  {{ status.description }}
                </span>
              </span>

              <Check
                v-if="selectedStatus === status.value"
                :size="18"
                class="mt-1 shrink-0 text-emerald-800"
              />
            </label>
          </div>

          <div
            v-if="errorMessage"
            class="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {{ errorMessage }}
          </div>

          <div
            v-if="successMessage"
            class="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            {{ successMessage }}
          </div>

          <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <RouterLink
              :to="`/admin/orders/${orderId}`"
              class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </RouterLink>

            <button
              type="button"
              :disabled="saving || selectedStatus === currentStatus"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
              @click="saveStatus"
            >
              <Check :size="16" />
              {{ saving ? 'Saving...' : 'Save status' }}
            </button>
          </div>
        </section>

        <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">Order summary</h2>

          <div class="mt-5 space-y-4 border-b border-slate-100 pb-5 text-sm">
            <div class="flex items-start gap-3">
              <UserRound :size="17" class="mt-0.5 text-slate-400" />
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Customer
                </p>
                <p class="mt-1 font-semibold text-slate-800">
                  {{ customer }}
                </p>
              </div>
            </div>

            <div class="flex items-start gap-3">
              <MapPin :size="17" class="mt-0.5 text-slate-400" />
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Table
                </p>
                <p class="mt-1 font-semibold text-slate-800">
                  {{ table }}
                </p>
              </div>
            </div>

            <div class="flex items-start gap-3">
              <Clock3 :size="17" class="mt-0.5 text-slate-400" />
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Placed
                </p>
                <p class="mt-1 font-semibold text-slate-800">
                  {{ formatDate(order.created_at) }}
                </p>
              </div>
            </div>
          </div>

          <div class="flex justify-between pt-5 text-sm text-slate-600">
            <span>{{ itemCount }} items</span>
            <span class="font-bold text-slate-900">
              {{ currency(total) }}
            </span>
          </div>

          <p class="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            Status changes are saved to the backend.
          </p>
        </aside>
      </div>
    </div>
  </AdminLayout>
</template>
