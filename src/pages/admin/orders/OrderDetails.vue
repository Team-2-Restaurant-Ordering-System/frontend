```vue
<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import {fetchOrder,
   cancelOrder, updateOrder, updateOrderStatus,} from '../../../services/order.js'
import {
  ArrowLeft,
  Clock3,
  CookingPot,
  FileText,
  MapPin,
  ReceiptText,
  ShieldCheck,
  UtensilsCrossed,
  UserRound,
  Users,
  WalletCards,
} from '@lucide/vue'

const route = useRoute()
const router = useRouter()


const orderId = computed(() => String(route.params.orderId || ''))

const order = ref(null)
const loading = ref(false)
const errorMessage = ref('')

const cancellationReason = ref('')
const cancelling = ref(false)
const cancelError = ref('')
// Update Order
const editing = ref(false)
const saving = ref(false)
const updateError = ref('')
const updateSuccess = ref('')

const editForm = ref({
  order_type: 'dine_in',
  note: '',
})

// Update Status
const selectedStatus = ref('')
const updatingStatus = ref(false)
const statusError = ref('')
const statusSuccess = ref('')

const items = computed(() => {
  return Array.isArray(order.value?.items)
    ? order.value.items
    : []
})

const payments = computed(() => {
  return Array.isArray(order.value?.payments)
    ? order.value.payments
    : []
})

// Backend response uses snake_case: status_histories
const statusHistories = computed(() => {
  const history = order.value?.status_histories ?? []
  return Array.isArray(history) ? history : []
})

const itemCount = computed(() => {
  return items.value.reduce((total, item) => {
    return total + Number(item.quantity || 0)
  }, 0)
})

const total = computed(() => {
  return Number(order.value?.total_amount || 0)
})

const paidAmount = computed(() => {
  return payments.value
    .filter((payment) => payment.status === 'paid')
    .reduce((sum, payment) => {
      return sum + Number(payment.amount || 0)
    }, 0)
})

const remainingAmount = computed(() => {
  return Math.max(total.value - paidAmount.value, 0)
})

// ==========================================
// FORMAT HELPERS
// ==========================================

const currency = (value) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0))
}

const formatDate = (value) => {
  if (!value) return 'N/A'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'N/A'

  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const formatStatus = (status) => {
  if (!status) return 'Unknown'

  return String(status)
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

const getStatusClass = (status) => {
  const classes = {
    pending: 'bg-amber-100 text-amber-700',
    preparing: 'bg-blue-100 text-blue-700',
    ready: 'bg-emerald-100 text-emerald-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  }

  return classes[String(status || '').toLowerCase()]
    || 'bg-slate-100 text-slate-600'
}

const getPaymentStatusClass = (status) => {
  const classes = {
    pending: 'bg-amber-100 text-amber-700',
    paid: 'bg-emerald-100 text-emerald-700',
    failed: 'bg-red-100 text-red-700',
    refunded: 'bg-purple-100 text-purple-700',
    cancelled: 'bg-slate-100 text-slate-600',
  }

  return classes[String(status || '').toLowerCase()]
    || 'bg-slate-100 text-slate-600'
}

const getItemName = (item) => {
  return (
    item.menu_item?.name ||
    item.menuItem?.name ||
    item.name ||
    'Menu Item'
  )
}

const getItemDescription = (item) => {
  return (
    item.menu_item?.description ||
    item.menuItem?.description ||
    item.description ||
    ''
  )
}

const getItemPrice = (item) => {
  return Number(
    item.unit_price ??
    item.price ??
    item.menu_item?.price ??
    item.menuItem?.price ??
    0
  )
}

const getItemTotal = (item) => {
  if (item.subtotal !== undefined && item.subtotal !== null) {
    return Number(item.subtotal)
  }

  if (item.total !== undefined && item.total !== null) {
    return Number(item.total)
  }

  return getItemPrice(item) * Number(item.quantity || 0)
}

const getHistoryStatus = (history) => {
  return (
    history.new_status ||
    history.to_status ||
    history.status ||
    'Status updated'
  )
}

const getHistoryReason = (history) => {
  return (
    history.cancellation_reason ||
    history.reason ||
    history.notes ||
    history.note ||
    ''
  )
}

const getHistoryUser = (history) => {
  return (
    history.user?.name ||
    history.changed_by?.name ||
    history.changedBy?.name ||
    history.user_name ||
    'System'
  )
}

const getErrorMessage = (error, fallback) => {
  const validationErrors = error?.data?.errors

  if (validationErrors) {
    return Object.values(validationErrors)
      .flat()
      .join(' ')
  }

  return (
    error?.data?.message ||
    error?.message ||
    fallback
  )
}

const loadOrder = async () => {
  if (!orderId.value) {
    errorMessage.value = 'Order ID was not found.'
    return
  }

  loading.value = true
  errorMessage.value = ''
  order.value = null

  try {
    const response = await fetchOrder(orderId.value)

    // Supports API response: { success, data: {...} }
    const orderData =
      response?.data?.data ??
      response?.data ??
      response

    if (!orderData?.id) {
      throw new Error('Order information was not found.')
    }

    order.value = orderData

    editForm.value = {
    order_type: orderData.order_type || 'dine_in',
    note: orderData.note || '',
    }

selectedStatus.value = orderData.status || 'pending'

  } catch (error) {
    console.error('Failed to load order:', error)

    errorMessage.value = getErrorMessage(
      error,
      'Unable to load order details.'
    )

  } finally {
    loading.value = false
  }
}

const handleUpdateOrder = async () => {
  updateError.value = ''
  updateSuccess.value = ''

  if (!order.value?.id) return

  saving.value = true

  try {
    const payload = {
      order_type: editForm.value.order_type,
      note: editForm.value.note.trim() || null,
    }

    await updateOrder(order.value.id, payload)
    await loadOrder()

    editing.value = false
    updateSuccess.value = 'Order updated successfully.'
  } catch (error) {
    console.error('Update order error:', error)

    updateError.value = getErrorMessage(
      error,
      'Unable to update order.'
    )
  } finally {
    saving.value = false
  }
}

const handleUpdateStatus = async () => {
  statusError.value = ''
  statusSuccess.value = ''

  if (!order.value?.id) return

  if (selectedStatus.value === order.value.status) {
    statusError.value = 'Please select a different status.'
    return
  }

  updatingStatus.value = true

  try {
    await updateOrderStatus(
      order.value.id,
      selectedStatus.value
    )

    await loadOrder()

    statusSuccess.value = 'Order status updated successfully.'
  } catch (error) {
    console.error('Update status error:', error)

    statusError.value = getErrorMessage(
      error,
      'Unable to update order status.'
    )
  } finally {
    updatingStatus.value = false
  }
}

const handleCancelOrder = async () => {
  const reason = cancellationReason.value.trim()

  if (!reason) {
    cancelError.value = 'Please enter a cancellation reason.'
    return
  }

  if (payments.value.length > 0) {
    cancelError.value =
      'This order has payment records and cannot be cancelled using this action.'
    return
  }

  if (order.value?.status === 'cancelled') {
    cancelError.value = 'This order is already cancelled.'
    return
  }

  if (order.value?.status === 'completed') {
    cancelError.value = 'Completed orders cannot be cancelled.'
    return
  }

  const confirmed = window.confirm(
    'Are you sure you want to cancel this order?'
  )

  if (!confirmed) return

  cancelling.value = true
  cancelError.value = ''

  try {
    // Requires cancelOrder(id, reason) in services/order.js
    await cancelOrder(orderId.value, reason)

    window.alert('Order cancelled successfully!')

    await router.push('/admin/orders')

  } catch (error) {
    console.error('Cancel order error:', error)

    cancelError.value = getErrorMessage(
      error,
      'Unable to cancel this order.'
    )

  } finally {
    cancelling.value = false
  }
}

onMounted(loadOrder)

watch(orderId, (newId, oldId) => {
  if (newId && newId !== oldId) {
    loadOrder()
  }
})
</script>

<template>
  <AdminLayout>
    <div class="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">

      <!-- HEADER -->
      <div class="mx-auto max-w-7xl">

        <RouterLink
          to="/admin/orders"
          class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-700"
        >
          <ArrowLeft :size="17" />
          Back to Orders
        </RouterLink>

        <div class="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 class="text-2xl font-bold text-slate-900">
              Order Details
            </h1>

            <p class="mt-1 text-sm text-slate-500">
              View order information, payment and status history.
            </p>

            <p
              v-if="order"
              class="mt-2 text-sm font-semibold text-emerald-700"
            >
              {{ order.order_number || `Order #${order.id}` }}
            </p>
          </div>

          <span
            v-if="order"
            class="inline-flex w-fit items-center rounded-full px-3 py-1.5 text-sm font-semibold"
            :class="getStatusClass(order.status)"
          >
            {{ formatStatus(order.status) }}
          </span>
        </div>

        <!-- LOADING -->
        <div
          v-if="loading"
          class="rounded-xl border border-slate-200 bg-white p-10 text-center"
        >
          <div class="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600"></div>

          <p class="mt-4 text-sm text-slate-500">
            Loading order details...
          </p>
        </div>

        <!-- ERROR -->
        <div
          v-else-if="errorMessage"
          class="rounded-xl border border-red-200 bg-red-50 p-5"
        >
          <p class="font-semibold text-red-700">
            Unable to load order
          </p>

          <p class="mt-1 text-sm text-red-600">
            {{ errorMessage }}
          </p>

          <button
            type="button"
            @click="loadOrder"
            class="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>

        <!-- ORDER CONTENT -->
        <div v-else-if="order" class="grid grid-cols-1 gap-6 lg:grid-cols-3">

          <!-- LEFT CONTENT -->
          <div class="space-y-6 lg:col-span-2">

            <!-- CUSTOMER AND ORDER INFORMATION -->
            <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div class="mb-5 flex items-center gap-2">
                <UserRound :size="19" class="text-emerald-700" />

                <h2 class="font-bold text-slate-900">
                  Customer & Order Information
                </h2>
              </div>

              <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Customer
                  </p>

                  <p class="mt-1 font-semibold text-slate-800">
                    {{ order.user?.name || 'Walk-in Customer' }}
                  </p>

                  <p class="mt-1 text-sm text-slate-500">
                    {{ order.user?.email || 'No email available' }}
                  </p>

                  <p class="mt-1 text-sm text-slate-500">
                    {{ order.user?.phone || 'No phone available' }}
                  </p>
                </div>

                <div>
                  <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Order Type
                  </p>

                  <p class="mt-1 font-semibold capitalize text-slate-800">
                    {{ formatStatus(order.order_type) }}
                  </p>

                  <p class="mt-3 text-xs font-medium uppercase tracking-wide text-slate-400">
                    Created At
                  </p>

                  <p class="mt-1 text-sm text-slate-700">
                    {{ formatDate(order.created_at) }}
                  </p>
                </div>

                <div>
  <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
    Table Number
  </p>

  <div class="mt-1 flex items-center gap-2">
    <MapPin :size="16" class="text-slate-400" />

    <span class="font-semibold text-slate-800">
      {{ order.session?.table?.table_number || 'N/A' }}
    </span>
  </div>

  <p class="mt-1 text-xs text-slate-500">
    {{ order.session?.session_code || `Session #${order.session_id || 'N/A'}` }}
  </p>
</div>

                <div>
                  <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Guest Information
                  </p>

                  <div class="mt-1 flex items-center gap-2">
                    <Users :size="16" class="text-slate-400" />

                    <span class="text-sm text-slate-700">
                      {{ order.session?.guest_count ?? 'N/A' }} Guests
                    </span>
                  </div>

                  <p class="mt-1 text-sm text-slate-500">
                    {{ order.session?.guest_name || 'No guest name' }}
                  </p>
                </div>

              </div>
            </section>

            <!-- UPDATE ORDER INFORMATION -->
<section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
  <div class="mb-5 flex items-center justify-between gap-3">
    <h2 class="font-bold text-slate-900">
      Update Order Information
    </h2>

    <button
      v-if="!editing"
      type="button"
      @click="editing = true; updateError = ''; updateSuccess = ''"
      class="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
    >
      Edit Order
    </button>
  </div>

  <div v-if="editing" class="space-y-4">
    <div>
      <label class="mb-2 block text-sm font-medium text-slate-700">
        Order Type
      </label>

      <select
        v-model="editForm.order_type"
        class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      >
        <option value="dine_in">Dine In</option>
        <option value="takeaway">Takeaway</option>
        <option value="delivery">Delivery</option>
      </select>
    </div>

    <div>
      <label class="mb-2 block text-sm font-medium text-slate-700">
        Kitchen Notes
      </label>

      <textarea
        v-model="editForm.note"
        rows="3"
        class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        placeholder="Enter order notes..."
      ></textarea>
    </div>

    <p v-if="updateError" class="text-sm text-red-600">
      {{ updateError }}
    </p>

    <div class="flex gap-2">
      <button
        type="button"
        @click="handleUpdateOrder"
        :disabled="saving"
        class="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {{ saving ? 'Saving...' : 'Save Changes' }}
      </button>

      <button
        type="button"
        @click="editing = false"
        :disabled="saving"
        class="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
      >
        Cancel
      </button>
    </div>
  </div>

  <div v-else>
    <p class="text-sm text-slate-500">
      Order Type:
      <span class="font-semibold text-slate-800">
        {{ formatStatus(order.order_type) }}
      </span>
    </p>

    <p class="mt-2 text-sm text-slate-500">
      Note:
      <span class="text-slate-800">
        {{ order.note || 'No notes' }}
      </span>
    </p>

    <p v-if="updateSuccess" class="mt-3 text-sm text-emerald-700">
      {{ updateSuccess }}
    </p>
  </div>
</section>

            <!-- ORDER ITEMS -->
            <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div class="mb-5 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                  <UtensilsCrossed :size="19" class="text-emerald-700" />

                  <h2 class="font-bold text-slate-900">
                    Items Ordered
                  </h2>
                </div>

                <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {{ itemCount }} Items
                </span>
              </div>

              <div
                v-if="items.length"
                class="divide-y divide-slate-100"
              >
                <div
                  v-for="(item, index) in items"
                  :key="item.id || index"
                  class="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div class="min-w-0">
                    <p class="font-semibold text-slate-800">
                      {{ getItemName(item) }}
                    </p>

                    <p
                      v-if="getItemDescription(item)"
                      class="mt-1 text-sm text-slate-500"
                    >
                      {{ getItemDescription(item) }}
                    </p>

                    <p class="mt-1 text-xs text-slate-400">
                      {{ currency(getItemPrice(item)) }} ×
                      {{ item.quantity || 0 }}
                    </p>
                  </div>

                  <p class="shrink-0 font-semibold text-slate-800">
                    {{ currency(getItemTotal(item)) }}
                  </p>
                </div>
              </div>

              <div
                v-else
                class="rounded-lg bg-slate-50 p-6 text-center"
              >
                <CookingPot
                  :size="28"
                  class="mx-auto text-slate-300"
                />

                <p class="mt-2 text-sm font-medium text-slate-600">
                  No order items available.
                </p>
              </div>
            </section>

            <!-- KITCHEN NOTES -->
            <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div class="flex items-center gap-2">
                <FileText :size="19" class="text-emerald-700" />

                <h2 class="font-bold text-slate-900">
                  Kitchen Notes
                </h2>
              </div>

              <p class="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                {{ order.note || 'No special instructions for this order.' }}
              </p>
            </section>

            <!-- ORDER STATUS HISTORY -->
            <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div class="flex items-center gap-2">
                <Clock3 :size="19" class="text-emerald-700" />

                <h2 class="font-bold text-slate-900">
                  Order Status History
                </h2>
              </div>

              <div
                v-if="statusHistories.length"
                class="mt-5 space-y-4"
              >
                <div
                  v-for="(history, index) in statusHistories"
                  :key="history.id || index"
                  class="relative border-l-2 border-slate-200 pb-4 pl-5 last:pb-0"
                >
                  <span class="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-emerald-600"></span>

                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="font-semibold text-slate-800">
                      {{ formatStatus(getHistoryStatus(history)) }}
                    </p>

                    <span class="text-xs text-slate-400">
                      {{ formatDate(history.created_at || history.updated_at) }}
                    </span>
                  </div>

                  <p class="mt-1 text-sm text-slate-500">
                    Updated by {{ getHistoryUser(history) }}
                  </p>

                  <p
                    v-if="getHistoryReason(history)"
                    class="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    <strong>Reason:</strong>
                    {{ getHistoryReason(history) }}
                  </p>
                </div>
              </div>

              <div
                v-else
                class="mt-5 rounded-lg bg-slate-50 p-5 text-center"
              >
                <ShieldCheck
                  :size="26"
                  class="mx-auto text-slate-300"
                />

                <p class="mt-2 text-sm text-slate-500">
                  No order status history available.
                </p>
              </div>
            </section>

          </div>

          <!-- RIGHT SIDEBAR -->
          <aside class="space-y-6">

            <!-- PAYMENT SUMMARY -->
            <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="mb-5 flex items-center gap-2">
                <WalletCards :size="19" class="text-emerald-700" />

                <h2 class="font-bold text-slate-900">
                  Payment Summary
                </h2>
              </div>

              <div class="space-y-3">
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">Order Total</span>

                  <span class="font-semibold text-slate-800">
                    {{ currency(total) }}
                  </span>
                </div>

                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">Paid Amount</span>

                  <span class="font-semibold text-emerald-700">
                    {{ currency(paidAmount) }}
                  </span>
                </div>

                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">Remaining</span>

                  <span class="font-semibold text-slate-800">
                    {{ currency(remainingAmount) }}
                  </span>
                </div>

                <div class="border-t border-slate-100 pt-3">
                  <div class="flex justify-between">
                    <span class="font-semibold text-slate-700">
                      Total Amount
                    </span>

                    <span class="text-lg font-bold text-slate-900">
                      {{ currency(total) }}
                    </span>
                  </div>
                </div>
              </div>

              <RouterLink
                to="/admin/billing"
                class="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                <ReceiptText :size="16" />
                Go to Billing
              </RouterLink>
            </section>

            <!-- PAYMENT HISTORY -->
            <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="mb-4 flex items-center gap-2">
                <ReceiptText :size="18" class="text-emerald-700" />

                <h2 class="font-bold text-slate-900">
                  Payment History
                </h2>
              </div>

              <div
                v-if="payments.length"
                class="space-y-3"
              >
                <div
                  v-for="(payment, index) in payments"
                  :key="payment.id || index"
                  class="rounded-lg bg-slate-50 p-3"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-sm font-semibold text-slate-800">
                      Payment #{{ payment.id || index + 1 }}
                    </span>

                    <span
                      class="rounded-full px-2 py-1 text-xs font-semibold"
                      :class="getPaymentStatusClass(payment.status)"
                    >
                      {{ formatStatus(payment.status) }}
                    </span>
                  </div>

                  <p class="mt-2 font-bold text-slate-900">
                    {{ currency(payment.amount) }}
                  </p>

                  <p class="mt-1 text-xs capitalize text-slate-500">
                    Method: {{ formatStatus(payment.payment_method) }}
                  </p>

                  <p class="mt-1 text-xs text-slate-400">
                    {{ formatDate(payment.created_at || payment.paid_at) }}
                  </p>
                </div>
              </div>

              <p
                v-else
                class="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500"
              >
                No payment records available.
              </p>
            </section>

            <!-- UPDATE ORDER STATUS -->
<section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
  <h2 class="font-bold text-slate-900">
    Update Order Status
  </h2>

  <p class="mt-2 text-sm text-slate-500">
    Current Status:
    <span class="font-semibold text-slate-800">
      {{ formatStatus(order.status) }}
    </span>
  </p>

  <select
    v-model="selectedStatus"
    class="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
    :disabled="updatingStatus || ['cancelled', 'completed'].includes(order.status)"
  >
    <option value="pending">Pending</option>
    <option value="preparing">Preparing</option>
    <option value="ready">Ready</option>
    <option value="completed">Completed</option>
  </select>

  <p v-if="statusError" class="mt-2 text-sm text-red-600">
    {{ statusError }}
  </p>

  <p v-if="statusSuccess" class="mt-2 text-sm text-emerald-700">
    {{ statusSuccess }}
  </p>

  <button
    type="button"
    @click="handleUpdateStatus"
    :disabled="updatingStatus || ['cancelled', 'completed'].includes(order.status)"
    class="mt-3 w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {{ updatingStatus ? 'Updating...' : 'Update Status' }}
  </button>
</section>

            <!-- CANCEL ORDER -->
            <section
              v-if="order.status !== 'cancelled' && order.status !== 'completed'"
              class="rounded-xl border border-red-200 bg-white p-5 shadow-sm"
            >
              <h2 class="font-bold text-red-700">
                Cancel Order
              </h2>

              <p class="mt-2 text-sm leading-5 text-slate-500">
                Enter a reason before cancelling this order.
              </p>

              <textarea
                v-model="cancellationReason"
                rows="3"
                placeholder="Enter cancellation reason..."
                class="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100"
              ></textarea>

              <p
                v-if="cancelError"
                class="mt-2 text-sm text-red-600"
              >
                {{ cancelError }}
              </p>

              <button
                type="button"
                @click="handleCancelOrder"
                :disabled="cancelling || payments.length > 0"
                class="mt-3 w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {{ cancelling ? 'Cancelling...' : 'Cancel Order' }}
              </button>

              <p v-if="payments.length > 0"class="mt-2 text-xs text-red-500"> This order has payment records and cannot be cancelled here.  </p>
            </section>

            <!-- COMPLETED / CANCELLED STATUS -->
            <section
              v-else
              class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 class="font-bold text-slate-800">
                Order Closed
              </h2>

              <p class="mt-2 text-sm text-slate-500">
                This order is {{ formatStatus(order.status).toLowerCase() }}.
              </p>
            </section>

            <!-- BACK TO ORDERS -->
            <RouterLink
              to="/admin/orders"
              class="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft :size="16" />
              Back to Orders
            </RouterLink>

          </aside>
        </div>

      </div>
    </div>
  </AdminLayout>
</template>