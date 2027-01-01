<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  ChefHat,
  Clock3,
  MapPin,
  RefreshCw,
  UserRound,
  UtensilsCrossed,
} from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useToast } from '../../../composables/useToast'
import { cancelOrder, fetchOrderById, updateOrderStatus } from '../../../services/order.js'
import { formatMoney } from '../../../utils/format.js'
import {
  CANCEL_REASON_PRESETS,
  ORDER_STATUS_OPTIONS,
  ORDER_WORKFLOW_STEPS,
  STATUS_BADGE_CLASSES,
  buildOrderViewModel,
  normalizeOrderStatus,
  statusOptionFor,
} from './orderStatusConfig.js'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const orderId = computed(() => String(route.params.orderId || ''))
const rawOrder = ref(null)
const selectedStatus = ref('pending')
const note = ref('')
const cancelReason = ref('')
const loading = ref(true)
const saving = ref(false)
const apiError = ref('')

const order = computed(() => buildOrderViewModel(rawOrder.value, orderId.value))
const currentMeta = computed(() => statusOptionFor(order.value.statusKey))
const selectedMeta = computed(() => statusOptionFor(selectedStatus.value))
const previewStep = computed(
  () => ORDER_WORKFLOW_STEPS.find((step) => step.api === selectedStatus.value)?.step || 0,
)
const isChanged = computed(() => selectedStatus.value !== order.value.statusKey)

async function loadOrder() {
  if (!orderId.value) return
  loading.value = true
  apiError.value = ''
  try {
    const res = await fetchOrderById(orderId.value)
    const data = res?.data || res
    rawOrder.value = data
    selectedStatus.value = normalizeOrderStatus(data?.status)
  } catch (err) {
    apiError.value = err.message || 'Unable to load order.'
  } finally {
    loading.value = false
  }
}

async function saveStatus() {
  if (saving.value) return
  apiError.value = ''

  if (selectedStatus.value === 'cancelled' && !cancelReason.value.trim()) {
    apiError.value = 'Enter or select a cancellation reason before cancelling this order.'
    return
  }

  saving.value = true
  try {
    if (selectedStatus.value === 'cancelled') {
      await cancelOrder(orderId.value, {
        reason: cancelReason.value.trim(),
        description: note.value.trim() || null,
      })
      toast.show(`Order #${order.value.orderNumber} cancelled`)
    } else {
      await updateOrderStatus(orderId.value, selectedStatus.value, {
        note: note.value.trim() || null,
      })
      toast.show(`Order #${order.value.orderNumber} updated to ${selectedMeta.value.label}`)
    }
    router.push(`/admin/orders/${orderId.value}`)
  } catch (err) {
    apiError.value = err.message || 'Unable to save order status.'
  } finally {
    saving.value = false
  }
}

onMounted(loadOrder)

const inputClass =
  'w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:border-[#1D4D3E] focus:outline-none'
</script>

<template>
  <AdminLayout section="Operations" title="Update Order Status">
    <div class="space-y-4">
      <!-- Top Navigation + Header -->
      <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div class="mb-2 flex flex-wrap items-center gap-3 text-xs font-bold text-[#5A6B62]">
            <RouterLink
              :to="`/admin/orders/${orderId}`"
              class="inline-flex items-center gap-1.5 transition hover:text-[#1D4D3E]"
            >
              <ArrowLeft :size="14" /> Back to Order Details
            </RouterLink>
            <span class="text-[#C8BEA3]">/</span>
            <RouterLink to="/admin/orders" class="transition hover:text-[#1D4D3E]">
              All Orders
            </RouterLink>
          </div>
          <p class="text-[11px] font-bold uppercase tracking-[0.15em] text-[#1D4D3E]">
            Order Workflow · #{{ order.orderNumber }}
          </p>
          <h1 class="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
            Update Order Status
          </h1>
          <p class="mt-1 text-xs text-[#5A6B62]">
            Choose the current preparation stage for <strong class="text-[#1D4D3E]">{{ order.table }}</strong> or record a cancellation reason.
          </p>
        </div>

        <button
          type="button"
          class="btn-3d-secondary w-fit"
          :disabled="loading"
          @click="loadOrder"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh Order
        </button>
      </header>

      <p v-if="apiError" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
        {{ apiError }}
      </p>

      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <!-- LEFT: Status Selection Workflow -->
        <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-sm">
          <!-- Transition Preview Header -->
          <div class="border-b border-[#EDE7D4] bg-[#FAF7EE] px-5 py-4">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 class="text-base font-extrabold text-[#1D4D3E]">Select Order Stage</h2>
                <p class="text-[11px] text-[#5A6B62]">Changes sync immediately to kitchen and waiter dashboards.</p>
              </div>

              <!-- Live Before -> Selected Badge -->
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="rounded-full border px-3 py-1 text-xs font-bold"
                  :class="STATUS_BADGE_CLASSES[order.statusKey] || STATUS_BADGE_CLASSES.pending"
                >
                  {{ currentMeta.label }}
                </span>
                <ArrowRight v-if="isChanged" :size="14" class="text-[#5A6B62]" />
                <span
                  v-if="isChanged"
                  class="rounded-full border px-3 py-1 text-xs font-extrabold"
                  :class="STATUS_BADGE_CLASSES[selectedStatus]"
                >
                  {{ selectedMeta.label }}
                </span>
              </div>
            </div>

            <!-- Live 4-Step Progress Preview Strip -->
            <div class="mt-4 grid grid-cols-4 gap-2">
              <div
                v-for="step in ORDER_WORKFLOW_STEPS"
                :key="step.api"
                class="rounded-xl px-2.5 py-2 text-center transition"
                :class="
                  selectedStatus === 'cancelled'
                    ? 'bg-white/60 text-[#8A948D]'
                    : previewStep >= step.step
                      ? 'bg-[#1D4D3E] text-[#FAF7EE]'
                      : 'bg-white text-[#6B7A72]'
                "
              >
                <p
                  class="text-[10px] font-bold uppercase tracking-wider"
                  :class="previewStep === step.step && selectedStatus !== 'cancelled' ? 'text-[#F2C94C]' : ''"
                >
                  Step {{ step.step }}
                </p>
                <p class="truncate text-xs font-extrabold">{{ step.shortLabel }}</p>
              </div>
            </div>
          </div>

          <!-- Tactile Status Cards -->
          <div class="space-y-4 p-5">
            <div class="grid gap-3">
              <label
                v-for="status in ORDER_STATUS_OPTIONS"
                :key="status.api"
                class="flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 transition"
                :class="
                  selectedStatus === status.api
                    ? status.api === 'cancelled'
                      ? 'border-rose-400 bg-rose-50/70 ring-2 ring-rose-100'
                      : 'border-[#1D4D3E] bg-[#FAF7EE] shadow-2xs ring-2 ring-[#1D4D3E]/15'
                    : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/40 hover:bg-[#FAF7EE]/60'
                "
              >
                <input
                  v-model="selectedStatus"
                  class="size-4 shrink-0 accent-[#1D4D3E]"
                  type="radio"
                  name="order-status"
                  :value="status.api"
                />

                <span
                  class="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold"
                  :class="
                    status.api === 'cancelled'
                      ? selectedStatus === 'cancelled'
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-50 text-rose-700'
                      : selectedStatus === status.api
                        ? 'bg-[#1D4D3E] text-[#F2C94C]'
                        : 'bg-[#EFEAD8] text-[#1D4D3E]'
                  "
                >
                  <Ban v-if="status.api === 'cancelled'" :size="16" />
                  <span v-else>{{ status.step }}</span>
                </span>

                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-center gap-2">
                    <span class="text-sm font-extrabold text-[#1D4D3E]">{{ status.label }}</span>
                    <span
                      v-if="order.statusKey === status.api"
                      class="rounded-full bg-[#EFEAD8] px-2 py-0.5 text-[10px] font-bold text-[#1D4D3E]"
                    >
                      Current
                    </span>
                  </span>
                  <span class="mt-0.5 block text-xs text-[#5A6B62]">{{ status.description }}</span>
                </span>

                <span
                  v-if="selectedStatus === status.api"
                  class="grid size-7 shrink-0 place-items-center rounded-full"
                  :class="status.api === 'cancelled' ? 'bg-rose-600 text-white' : 'bg-[#1D4D3E] text-[#F2C94C]'"
                >
                  <Check :size="14" />
                </span>
              </label>
            </div>

            <!-- Cancellation Reason Box with Quick Presets -->
            <div v-if="selectedStatus === 'cancelled'" class="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
              <div class="flex items-center gap-2 text-rose-800">
                <AlertTriangle :size="16" />
                <p class="text-xs font-extrabold uppercase tracking-wider">Cancellation Reason Required</p>
              </div>
              <div class="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  v-for="preset in CANCEL_REASON_PRESETS"
                  :key="preset"
                  type="button"
                  class="rounded-lg border px-2.5 py-1 text-[11px] font-bold transition"
                  :class="
                    cancelReason === preset
                      ? 'border-rose-700 bg-rose-700 text-white'
                      : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-100'
                  "
                  @click="cancelReason = preset"
                >
                  {{ preset }}
                </button>
              </div>
              <label for="cancel-reason" class="mt-3 block text-xs font-bold text-rose-900">
                Reason shown in cancellation log *
              </label>
              <input
                id="cancel-reason"
                v-model="cancelReason"
                type="text"
                required
                placeholder="Select a quick reason above or type custom details..."
                class="mt-1.5 w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] focus:border-rose-500 focus:outline-none"
              />
            </div>

            <!-- Optional Update Note -->
            <div class="rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] p-4">
              <label for="status-note" class="block text-xs font-extrabold uppercase tracking-wider text-[#1D4D3E]">
                Team Note <span class="font-medium normal-case text-[#5A6B62]">(optional handover remark)</span>
              </label>
              <textarea
                id="status-note"
                v-model="note"
                rows="3"
                placeholder="e.g. Rush table VIP guest, hold dessert until mains cleared..."
                :class="[inputClass, 'mt-2 resize-y']"
              />
            </div>

            <!-- Save Footer -->
            <div class="flex flex-col-reverse gap-2.5 border-t border-[#EDE7D4] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p class="text-xs font-medium text-[#5A6B62]">
                {{ isChanged ? `Updating status to ${selectedMeta.label}` : 'Currently matching active order status' }}
              </p>
              <div class="flex flex-col-reverse gap-2 sm:flex-row">
                <RouterLink :to="`/admin/orders/${orderId}`" class="btn-3d-secondary text-center">
                  Cancel
                </RouterLink>
                <button
                  type="button"
                  :disabled="saving || loading"
                  :class="selectedStatus === 'cancelled' ? 'btn-3d-danger !px-5 !py-2.5' : 'btn-3d-primary !px-5 !py-2.5'"
                  @click="saveStatus"
                >
                  <Check :size="15" :class="selectedStatus === 'cancelled' ? '' : 'text-[#F2C94C]'" />
                  <span>
                    {{
                      saving
                        ? 'Saving…'
                        : selectedStatus === 'cancelled'
                          ? 'Confirm Cancellation'
                          : 'Confirm Status Update'
                    }}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- RIGHT: Sticky Order Summary + Ordered Dishes Preview -->
        <aside class="h-fit space-y-4 lg:sticky lg:top-24">
          <div class="rounded-[24px] border border-[#DFD7C1] bg-[#FAF7EE] p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-[#1D4D3E]">Order Summary</span>
              <span class="rounded-full bg-[#F2C94C]/55 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4D3E]">
                {{ order.table }}
              </span>
            </div>

            <div class="mt-3 space-y-3 rounded-xl border border-[#DFD7C1] bg-white p-4 text-xs">
              <div class="flex items-center gap-3">
                <div class="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EFEAD8] text-[#1D4D3E]">
                  <UserRound :size="15" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[#5A6B62]">Customer / Staff</p>
                  <p class="truncate font-extrabold text-[#1D4D3E]">{{ order.customer }}</p>
                </div>
              </div>

              <div class="flex items-center gap-3">
                <div class="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EFEAD8] text-[#1D4D3E]">
                  <MapPin :size="15" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[#5A6B62]">Table &amp; Channel</p>
                  <p class="truncate font-extrabold text-[#1D4D3E]">{{ order.table }} · {{ order.orderType }}</p>
                </div>
              </div>

              <div class="flex items-center gap-3">
                <div class="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EFEAD8] text-[#1D4D3E]">
                  <ChefHat :size="15" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[#5A6B62]">Station</p>
                  <p class="truncate font-extrabold text-[#1D4D3E]">{{ order.station }}</p>
                </div>
              </div>

              <div class="flex items-center gap-3">
                <div class="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EFEAD8] text-[#1D4D3E]">
                  <Clock3 :size="15" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[#5A6B62]">Placed</p>
                  <p class="truncate font-extrabold text-[#1D4D3E]">{{ order.createdAt }} ({{ order.elapsed }})</p>
                </div>
              </div>
            </div>

            <!-- Dishes Preview List -->
            <div class="mt-4 rounded-xl border border-[#DFD7C1] bg-white p-4">
              <div class="mb-2.5 flex items-center justify-between text-xs">
                <span class="inline-flex items-center gap-1.5 font-extrabold text-[#1D4D3E]">
                  <UtensilsCrossed :size="13" /> Ticket Items ({{ order.itemCount }})
                </span>
                <span class="font-display font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(order.total) }}</span>
              </div>

              <ul v-if="order.items.length" class="divide-y divide-[#EDE7D4] text-xs">
                <li v-for="item in order.items" :key="item.key" class="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <span class="min-w-0 font-semibold text-[#1D4D3E]">
                    <span class="mr-1 font-extrabold text-[#5A6B62]">{{ item.quantity }}×</span>
                    <span>{{ item.name }}</span>
                  </span>
                  <span class="shrink-0 font-bold text-[#1D4D3E] tabular-nums">{{ formatMoney(item.lineTotal) }}</span>
                </li>
              </ul>
              <p v-else class="text-xs text-[#6B7A72]">{{ loading ? 'Loading dishes…' : 'No dish details loaded.' }}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </AdminLayout>
</template>
