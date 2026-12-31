<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import {
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  UserRound,
  X,
  XCircle,
} from '@lucide/vue'
import {
  addOrderItem,
  cancelOrder,
  fetchOrderById,
  removeOrderItem,
  updateOrderStatus,
} from '../../services/order.js'
import { fetchMenuItems } from '../../services/menuItem.js'
import { resolveOrderStation, resolveOrderTableLabel } from '../../utils/kitchenOrders.js'

const props = defineProps({
  orderId: { type: [Number, String], default: null },
})

const emit = defineEmits(['close', 'updated'])

const order = ref(null)
const menuItems = ref([])
const loading = ref(false)
const saving = ref(false)
const apiError = ref('')

const showAddItem = ref(false)
const selectedMenuItemId = ref('')
const addQuantity = ref(1)
const addNote = ref('')

const showCancelForm = ref(false)
const cancelReason = ref('')

const statusLabels = {
  pending: 'Pending',
  preparing: 'In Kitchen',
  in_kitchen: 'In Kitchen',
  in_progress: 'In Progress',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const statusClasses = {
  pending: 'bg-slate-100 text-slate-700 border-slate-200',
  preparing: 'bg-amber-50 text-amber-700 border-amber-200',
  in_kitchen: 'bg-amber-50 text-amber-700 border-amber-200',
  in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
  ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
}

async function loadOrderDetail() {
  if (!props.orderId) {
    order.value = null
    return
  }
  loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrderById(props.orderId)
    order.value = res?.data || res || null
  } catch (err) {
    apiError.value = err.message || 'Unable to load order details.'
  } finally {
    loading.value = false
  }
}

async function ensureMenuLoaded() {
  if (menuItems.value.length) return
  try {
    const res = await fetchMenuItems({ per_page: 100 })
    const raw = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(res?.data?.data)
        ? res.data.data
        : []
    menuItems.value = raw.filter((item) => item.status !== 'unavailable')
  } catch {
    // Keep non-blocking
  }
}

watch(
  () => props.orderId,
  (id) => {
    showAddItem.value = false
    showCancelForm.value = false
    cancelReason.value = ''
    apiError.value = ''
    if (id) {
      loadOrderDetail()
      ensureMenuLoaded()
    } else {
      order.value = null
    }
  },
  { immediate: true },
)

onMounted(() => {
  if (props.orderId) ensureMenuLoaded()
})

const apiStatus = computed(() => String(order.value?.status || 'pending').toLowerCase())
const isTerminal = computed(() => ['completed', 'cancelled'].includes(apiStatus.value))

const tableLabel = computed(() => (order.value ? resolveOrderTableLabel(order.value) : '—'))
const zoneLabel = computed(() => order.value?.session?.table?.zone || '')
const stationLabel = computed(() => (order.value ? resolveOrderStation(order.value, 'compact') : 'Kitchen'))

const guestName = computed(
  () => order.value?.session?.guest_name || order.value?.user?.name || 'Guest',
)
const guestCount = computed(() => order.value?.session?.guest_count || null)
const placedBy = computed(() => {
  if (!order.value) return ''
  return order.value.user?.name ? `Staff: ${order.value.user.name}` : 'Customer QR Order'
})

const items = computed(() =>
  (order.value?.items || []).map((entry) => ({
    id: entry.id,
    name: entry.menu_item?.name || 'Menu Item',
    quantity: Number(entry.quantity || 1),
    unitPrice: Number(entry.unit_price ?? entry.menu_item?.price ?? 0),
    subtotal: Number(entry.subtotal ?? Number(entry.unit_price ?? 0) * Number(entry.quantity || 1)),
    note: entry.note || '',
    status: entry.status || 'pending',
  })),
)

const totalAmount = computed(() => Number(order.value?.total_amount || 0))
const paidPayments = computed(() =>
  (order.value?.payments || []).filter((p) => String(p.status || '').toLowerCase() === 'paid'),
)
const paidAmount = computed(() =>
  paidPayments.value.reduce((sum, p) => sum + Number(p.amount || 0), 0),
)
const hasPaidPayment = computed(() => paidPayments.value.length > 0)

const historyList = computed(() =>
  [...(order.value?.status_histories || [])].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at),
  ),
)

function formatDateTime(value) {
  if (!value) return 'Just now'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function formatMoney(amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

async function handleStatusUpdate(nextStatus) {
  if (!order.value || saving.value) return
  saving.value = true
  apiError.value = ''
  try {
    const res = await updateOrderStatus(order.value.id, nextStatus)
    order.value = res?.data || order.value
    emit('updated', order.value)
  } catch (err) {
    apiError.value = err.message || 'Unable to update order status.'
  } finally {
    saving.value = false
  }
}

async function handleAddItem() {
  if (!order.value || !selectedMenuItemId.value || saving.value) return
  saving.value = true
  apiError.value = ''
  try {
    const res = await addOrderItem(order.value.id, {
      menu_item_id: Number(selectedMenuItemId.value),
      quantity: Number(addQuantity.value || 1),
      note: addNote.value.trim() || null,
    })
    order.value = res?.data || order.value
    selectedMenuItemId.value = ''
    addQuantity.value = 1
    addNote.value = ''
    showAddItem.value = false
    emit('updated', order.value)
  } catch (err) {
    apiError.value = err.message || 'Unable to add item to this order.'
  } finally {
    saving.value = false
  }
}

async function handleRemoveItem(itemId) {
  if (!order.value || saving.value) return
  saving.value = true
  apiError.value = ''
  try {
    const res = await removeOrderItem(order.value.id, itemId)
    order.value = res?.data || order.value
    emit('updated', order.value)
  } catch (err) {
    apiError.value = err.message || 'Unable to remove item.'
  } finally {
    saving.value = false
  }
}

async function handleCancelOrder() {
  if (!order.value || saving.value) return
  if (!cancelReason.value.trim()) {
    apiError.value = 'Please enter a cancellation reason.'
    return
  }
  saving.value = true
  apiError.value = ''
  try {
    const res = await cancelOrder(order.value.id, {
      reason: cancelReason.value.trim(),
    })
    order.value = res?.data || order.value
    showCancelForm.value = false
    cancelReason.value = ''
    emit('updated', order.value)
  } catch (err) {
    apiError.value = err.message || 'Unable to cancel this order.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div
    v-if="orderId"
    class="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
    @click.self="emit('close')"
  >
    <aside
      class="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-label="Order Details"
    >
      <!-- Header -->
      <div class="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-lg font-bold tracking-tight text-slate-900">
              #{{ order?.order_number || `ORD-${orderId}` }}
            </h2>
            <span
              v-if="order"
              class="rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              :class="statusClasses[apiStatus] || statusClasses.pending"
            >
              {{ statusLabels[apiStatus] || apiStatus }}
            </span>
          </div>
          <p v-if="order" class="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
            <span>{{ placedBy }}</span>
            <span>•</span>
            <span>{{ formatDateTime(order.created_at) }}</span>
          </p>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="grid size-8 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
            aria-label="Refresh order details"
            :disabled="loading"
            @click="loadOrderDetail"
          >
            <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" />
          </button>
          <button
            type="button"
            class="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close order details"
            @click="emit('close')"
          >
            <X :size="18" />
          </button>
        </div>
      </div>

      <!-- Body -->
      <div class="flex-1 space-y-5 overflow-y-auto p-6">
        <div v-if="apiError" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {{ apiError }}
        </div>

        <p v-if="loading && !order" class="py-12 text-center text-sm text-slate-500">
          Loading order details…
        </p>

        <template v-else-if="order">
          <!-- Customer & Table Card -->
          <section class="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
            <div class="flex items-start gap-2.5">
              <UserRound :size="16" class="mt-0.5 shrink-0 text-emerald-700" />
              <div class="min-w-0">
                <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Customer / Guest</p>
                <p class="mt-0.5 truncate text-sm font-bold text-slate-900">{{ guestName }}</p>
                <p class="mt-0.5 text-xs text-slate-500">
                  {{ guestCount ? `${guestCount} guest${guestCount === 1 ? '' : 's'}` : (order.order_type || 'dine_in') }}
                  <span v-if="order.session?.session_code"> • {{ order.session.session_code }}</span>
                </p>
              </div>
            </div>

            <div class="flex items-start gap-2.5">
              <MapPin :size="16" class="mt-0.5 shrink-0 text-emerald-700" />
              <div class="min-w-0">
                <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Table &amp; Station</p>
                <p class="mt-0.5 truncate text-sm font-bold text-slate-900">{{ tableLabel }}</p>
                <p class="mt-0.5 text-xs text-slate-500">
                  {{ zoneLabel || 'Floor' }} • {{ stationLabel }}
                </p>
              </div>
            </div>
          </section>

          <!-- Customer / Kitchen Notes -->
          <section v-if="order.note || order.session?.notes" class="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-amber-800">Order &amp; Guest Notes</p>
            <p v-if="order.note" class="mt-1 text-xs leading-relaxed text-amber-950">{{ order.note }}</p>
            <p v-if="order.session?.notes" class="mt-1 text-xs text-amber-800">Table note: {{ order.session.notes }}</p>
          </section>

          <!-- Ordered Items -->
          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div class="flex items-center gap-2">
                <ShoppingBag :size="15" class="text-emerald-700" />
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Ordered Items ({{ items.reduce((s, i) => s + i.quantity, 0) }})
                </h3>
              </div>
              <button
                v-if="!isTerminal"
                type="button"
                class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                @click="showAddItem = !showAddItem"
              >
                <Plus :size="13" /> {{ showAddItem ? 'Close' : 'Add item' }}
              </button>
            </div>

            <!-- Add item inline form -->
            <form v-if="showAddItem" class="space-y-2.5 border-b border-slate-100 bg-slate-50/70 p-4" @submit.prevent="handleAddItem">
              <div class="grid gap-2 sm:grid-cols-[1fr_80px]">
                <select v-model="selectedMenuItemId" required class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700">
                  <option value="" disabled>Select menu item</option>
                  <option v-for="dish in menuItems" :key="dish.id" :value="dish.id">
                    {{ dish.name }} ({{ formatMoney(dish.price) }})
                  </option>
                </select>
                <input v-model.number="addQuantity" type="number" min="1" max="100" required class="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-center text-xs outline-none focus:border-emerald-700" />
              </div>
              <div class="flex gap-2">
                <input v-model="addNote" type="text" maxlength="200" placeholder="Optional item note (e.g. extra spicy, no ice)" class="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-emerald-700" />
                <button type="submit" :disabled="saving" class="rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">
                  Add
                </button>
              </div>
            </form>

            <ul v-if="items.length" class="divide-y divide-slate-100">
              <li v-for="item in items" :key="item.id" class="flex items-start justify-between gap-3 px-4 py-3">
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-semibold text-slate-900">
                    <span class="mr-1.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-bold text-emerald-800">{{ item.quantity }}×</span>
                    {{ item.name }}
                  </p>
                  <p v-if="item.note" class="mt-1 text-xs font-medium text-amber-700">Note: {{ item.note }}</p>
                  <p class="mt-0.5 text-[11px] text-slate-400">{{ formatMoney(item.unitPrice) }} each</p>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <span class="text-sm font-bold text-slate-900">{{ formatMoney(item.subtotal) }}</span>
                  <button
                    v-if="!isTerminal && !hasPaidPayment"
                    type="button"
                    class="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    :disabled="saving"
                    aria-label="Remove item"
                    @click="handleRemoveItem(item.id)"
                  >
                    <Trash2 :size="13" />
                  </button>
                </div>
              </li>
            </ul>
            <p v-else class="px-4 py-8 text-center text-xs text-slate-500">No items added to this order yet.</p>

            <!-- Totals Footer -->
            <div class="space-y-1.5 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs">
              <div class="flex justify-between font-bold text-slate-900">
                <span>Order Total</span>
                <span class="text-base">{{ formatMoney(totalAmount) }}</span>
              </div>
              <div class="flex items-center justify-between text-slate-500">
                <span class="inline-flex items-center gap-1"><CreditCard :size="13" /> Payment Status</span>
                <span class="font-semibold" :class="paidAmount >= totalAmount && totalAmount > 0 ? 'text-emerald-700' : 'text-amber-700'">
                  {{ paidAmount >= totalAmount && totalAmount > 0 ? `Paid (${formatMoney(paidAmount)})` : (paidAmount > 0 ? `Partial (${formatMoney(paidAmount)} / ${formatMoney(totalAmount)})` : 'Unpaid') }}
                </span>
              </div>
            </div>
          </section>

          <!-- Cancellation info if cancelled -->
          <section v-if="order.cancellation_reasons?.length" class="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-900">
            <p class="font-bold uppercase tracking-wider text-rose-700">Cancellation Details</p>
            <p class="mt-1 font-semibold">{{ order.cancellation_reasons[0].reason }}</p>
            <p v-if="order.cancellation_reasons[0].description" class="mt-0.5 text-rose-700">{{ order.cancellation_reasons[0].description }}</p>
          </section>

          <!-- Status History -->
          <section v-if="historyList.length" class="rounded-xl border border-slate-200 bg-white p-4">
            <h3 class="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Clock3 :size="14" /> Status Timeline
            </h3>
            <ol class="space-y-2.5 text-xs">
              <li v-for="entry in historyList" :key="entry.id" class="flex items-start justify-between gap-3">
                <div>
                  <span class="font-semibold capitalize text-slate-800">{{ entry.new_status || entry.status }}</span>
                  <span v-if="entry.user?.name" class="text-slate-500"> by {{ entry.user.name }}</span>
                  <p v-if="entry.note" class="text-[11px] text-slate-500">{{ entry.note }}</p>
                </div>
                <span class="shrink-0 text-[11px] text-slate-400">{{ formatDateTime(entry.created_at) }}</span>
              </li>
            </ol>
          </section>

          <!-- Cancel Order collapsible -->
          <form v-if="showCancelForm" class="space-y-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4" @submit.prevent="handleCancelOrder">
            <p class="text-xs font-bold text-rose-800">Cancel this order</p>
            <input
              v-model="cancelReason"
              type="text"
              required
              maxlength="200"
              placeholder="Reason for cancellation (required)"
              class="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500"
            />
            <div class="flex justify-end gap-2">
              <button type="button" class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600" @click="showCancelForm = false">Keep Order</button>
              <button type="submit" :disabled="saving" class="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50">Confirm Cancel</button>
            </div>
          </form>
        </template>
      </div>

      <!-- Footer Actions -->
      <div v-if="order && !isTerminal" class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
        <button
          v-if="!hasPaidPayment"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          :disabled="saving"
          @click="showCancelForm = !showCancelForm"
        >
          <XCircle :size="14" /> Cancel Order
        </button>
        <div class="ml-auto flex flex-wrap gap-2">
          <button
            v-if="apiStatus === 'ready'"
            type="button"
            class="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            :disabled="saving"
            @click="handleStatusUpdate('completed')"
          >
            <CheckCircle2 :size="14" /> Mark Served
          </button>
          <button
            v-else-if="apiStatus === 'pending' || apiStatus === 'preparing'"
            type="button"
            class="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            :disabled="saving"
            @click="handleStatusUpdate('completed')"
          >
            <CheckCircle2 :size="14" /> Complete Order
          </button>
        </div>
      </div>
    </aside>
  </div>
</template>
