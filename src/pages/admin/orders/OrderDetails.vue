<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  ChefHat,
  Clock3,
  FileText,
  MapPin,
  Printer,
  ReceiptText,
  RefreshCw,
  UserRound,
  UtensilsCrossed,
  WalletCards,
} from '@lucide/vue'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useAuth } from '../../../composables/useAuth'
import { useToast } from '../../../composables/useToast'
import { fetchOrderById, updateOrderStatus } from '../../../services/order.js'
import { formatMoney } from '../../../utils/format.js'
import {
  NEXT_ACTION_MAP,
  ORDER_WORKFLOW_STEPS,
  STATUS_BADGE_CLASSES,
  buildOrderViewModel,
} from './orderStatusConfig.js'

const route = useRoute()
const { hasAnyPermission } = useAuth()
const toast = useToast()

const orderId = computed(() => String(route.params.orderId || ''))
const loading = ref(true)
const updating = ref(false)
const apiError = ref('')
const rawOrder = ref(null)

const canManageBilling = computed(() => hasAnyPermission('manage_payments'))
const order = computed(() => buildOrderViewModel(rawOrder.value, orderId.value))
const activeStepNum = computed(
  () => ORDER_WORKFLOW_STEPS.find((step) => step.api === order.value.statusKey)?.step || 0,
)
const nextAction = computed(() => NEXT_ACTION_MAP[order.value.statusKey] || null)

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

async function advanceStatus() {
  if (!nextAction.value || updating.value) return
  updating.value = true
  apiError.value = ''
  try {
    await updateOrderStatus(orderId.value, nextAction.value.nextApi, {})
    toast.show(`Order moved to ${nextAction.value.label.replace(/^Mark /, '')}`)
    await loadOrder()
  } catch (err) {
    apiError.value = err.message || 'Unable to update order status.'
  } finally {
    updating.value = false
  }
}

const printTicket = () => window.print()

onMounted(loadOrder)
</script>

<template>
  <AdminLayout section="Operations" :title="`Order #${order.orderNumber}`">
    <div class="space-y-4">
      <!-- Top Breadcrumb + Hero Header -->
      <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <RouterLink
            to="/admin/orders"
            class="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#5A6B62] transition hover:text-[#1D4D3E]"
          >
            <ArrowLeft :size="14" /> Back to Orders
          </RouterLink>
          <p class="text-[11px] font-bold uppercase tracking-[0.15em] text-[#1D4D3E]">
            Order Ticket · {{ order.orderType }} · {{ order.table }}
          </p>
          <div class="mt-1 flex flex-wrap items-center gap-3">
            <h1 class="font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
              #{{ order.orderNumber }}
            </h1>
            <span
              class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold capitalize"
              :class="STATUS_BADGE_CLASSES[order.statusKey] || STATUS_BADGE_CLASSES.pending"
            >
              <span
                class="size-1.5 rounded-full"
                :class="order.statusKey === 'completed' ? 'bg-[#F2C94C]' : 'bg-current'"
              />
              {{ order.statusLabel }}
            </span>
          </div>
          <p class="mt-1.5 inline-flex flex-wrap items-center gap-2 text-xs font-medium text-[#5A6B62]">
            <span class="inline-flex items-center gap-1"><Clock3 :size="13" /> Placed {{ order.createdAt }}</span>
            <span>·</span>
            <span>Elapsed: <strong class="text-[#1D4D3E]">{{ order.elapsed }}</strong></span>
            <span v-if="order.sessionCode">· Session <span class="font-mono font-semibold text-[#1D4D3E]">#{{ order.sessionCode }}</span></span>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="btn-3d-secondary"
            :disabled="loading"
            @click="loadOrder"
          >
            <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
          </button>
          <button type="button" class="btn-3d-secondary" @click="printTicket">
            <Printer :size="14" /> Print Ticket
          </button>
          <RouterLink
            :to="`/admin/orders/${orderId}/status`"
            class="btn-3d-primary"
          >
            Change Status <ArrowRight :size="14" class="text-[#F2C94C]" />
          </RouterLink>
        </div>
      </header>

      <p v-if="apiError" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
        {{ apiError }}
      </p>

      <!-- Live Order Progress Stepper Banner -->
      <section class="rounded-[22px] border border-[#DFD7C1] bg-white p-5 shadow-2xs">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex-1">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Preparation Pipeline</p>

            <div
              v-if="order.statusKey === 'cancelled'"
              class="mt-3 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800"
            >
              <div class="grid size-9 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-700">
                <Ban :size="18" />
              </div>
              <div>
                <p class="text-sm font-extrabold">Order Cancelled</p>
                <p class="text-xs text-rose-700">This ticket is voided and will not proceed to kitchen or billing.</p>
              </div>
            </div>

            <ol v-else class="mt-3 grid gap-2.5 sm:grid-cols-4">
              <li
                v-for="step in ORDER_WORKFLOW_STEPS"
                :key="step.api"
                class="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition"
                :class="
                  activeStepNum > step.step
                    ? 'border-[#1D4D3E]/25 bg-[#FAF7EE]'
                    : activeStepNum === step.step
                      ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#FAF7EE] shadow-2xs'
                      : 'border-[#EDE7D4] bg-[#FAF7EE]/55 text-[#6B7A72]'
                "
              >
                <span
                  class="grid size-7 shrink-0 place-items-center rounded-lg text-xs font-extrabold"
                  :class="
                    activeStepNum > step.step
                      ? 'bg-[#1D4D3E] text-[#F2C94C]'
                      : activeStepNum === step.step
                        ? 'bg-[#F2C94C] text-[#1D4D3E]'
                        : 'bg-[#EDE7D4] text-[#5A6B62]'
                  "
                >
                  <Check v-if="activeStepNum > step.step" :size="13" />
                  <span v-else>{{ step.step }}</span>
                </span>
                <div class="min-w-0">
                  <p
                    class="truncate text-xs font-extrabold"
                    :class="activeStepNum === step.step ? 'text-[#FAF7EE]' : 'text-[#1D4D3E]'"
                  >
                    {{ step.shortLabel }}
                  </p>
                  <p
                    class="truncate text-[10px]"
                    :class="activeStepNum === step.step ? 'text-[#F2C94C]' : 'text-[#5A6B62]'"
                  >
                    {{ activeStepNum > step.step ? 'Done' : activeStepNum === step.step ? 'Current' : 'Upcoming' }}
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <!-- 1-Click Quick Advance Button -->
          <div v-if="nextAction" class="flex shrink-0 flex-col items-stretch gap-1.5 border-t border-[#EDE7D4] pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <span class="text-[10px] font-bold uppercase tracking-wider text-[#5A6B62]">Quick Action</span>
            <button
              type="button"
              class="btn-3d-primary !py-2.5"
              :disabled="updating || loading"
              @click="advanceStatus"
            >
              <Check :size="15" class="text-[#F2C94C]" />
              <span>{{ updating ? 'Updating…' : nextAction.label }}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- 4 Compact Ticket Info Cards -->
      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Order metadata">
        <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
          <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]">
            <MapPin :size="19" />
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Table / Channel</p>
            <p class="mt-0.5 truncate font-display text-lg font-extrabold text-[#1D4D3E]">{{ order.table }}</p>
            <p class="truncate text-[11px] text-[#5A6B62]">{{ order.zone || order.orderType }}</p>
          </div>
        </div>

        <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
          <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/40 text-[#1D4D3E]">
            <UserRound :size="19" />
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Customer / Staff</p>
            <p class="mt-0.5 truncate font-display text-lg font-extrabold text-[#1D4D3E]">{{ order.customer }}</p>
            <p class="truncate text-[11px] text-[#5A6B62]">Ordered at {{ order.createdTime }}</p>
          </div>
        </div>

        <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
          <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]">
            <ChefHat :size="19" />
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Kitchen Station</p>
            <p class="mt-0.5 truncate font-display text-lg font-extrabold text-[#1D4D3E]">{{ order.station }}</p>
            <p class="truncate text-[11px] text-[#5A6B62]">{{ order.itemCount }} item{{ order.itemCount === 1 ? '' : 's' }} queued</p>
          </div>
        </div>

        <div class="flex items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-white p-4 shadow-2xs">
          <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-[#1D4D3E]/10 text-[#1D4D3E]">
            <ReceiptText :size="19" />
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Order Total</p>
            <p class="mt-0.5 font-display text-lg font-extrabold text-[#1D4D3E] tabular-nums">{{ formatMoney(order.total) }}</p>
            <p class="truncate text-[11px] text-[#5A6B62]">{{ order.paymentStatus }}</p>
          </div>
        </div>
      </section>

      <!-- Main 2-Column Workspace -->
      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div class="min-w-0 space-y-5">
          <!-- Ordered Dishes Table -->
          <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE7D4] bg-[#FAF7EE] px-5 py-4">
              <div class="flex items-center gap-2.5">
                <div class="grid size-9 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]">
                  <UtensilsCrossed :size="16" />
                </div>
                <div>
                  <h2 class="text-base font-extrabold text-[#1D4D3E]">Ordered Dishes</h2>
                  <p class="text-[11px] text-[#5A6B62]">{{ order.itemCount }} total unit{{ order.itemCount === 1 ? '' : 's' }} on this ticket</p>
                </div>
              </div>
              <span class="rounded-full border border-[#DFD7C1] bg-white px-3 py-1 text-xs font-bold text-[#1D4D3E]">
                {{ order.items.length }} line{{ order.items.length === 1 ? '' : 's' }}
              </span>
            </div>

            <div v-if="order.items.length" class="overflow-x-auto">
              <table class="w-full text-left">
                <thead>
                  <tr class="text-[10px] font-bold uppercase tracking-wider text-[#1D4D3E]">
                    <th class="w-16 px-5 py-3">Qty</th>
                    <th class="px-4 py-3">Dish &amp; Details</th>
                    <th class="w-24 px-4 py-3 text-right">Unit</th>
                    <th class="w-24 px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#EDE7D4]">
                  <tr v-for="item in order.items" :key="item.key" class="transition hover:bg-[#FAF7EE]/80">
                    <td class="px-5 py-4">
                      <span class="inline-grid size-8 place-items-center rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] text-xs font-extrabold text-[#1D4D3E] tabular-nums">
                        {{ item.quantity }}×
                      </span>
                    </td>
                    <td class="min-w-0 px-4 py-4">
                      <p class="text-sm font-bold text-[#1D4D3E]">{{ item.name }}</p>
                      <p v-if="item.detail" class="mt-0.5 text-xs leading-relaxed text-[#5A6B62]">{{ item.detail }}</p>
                      <span
                        v-if="item.category"
                        class="mt-1.5 inline-block rounded-full bg-[#EFEAD8] px-2.5 py-0.5 text-[10px] font-bold text-[#1D4D3E]"
                      >
                        {{ item.category }}
                      </span>
                    </td>
                    <td class="whitespace-nowrap px-4 py-4 text-right text-xs font-semibold text-[#5A6B62] tabular-nums">
                      {{ formatMoney(item.unitPrice) }}
                    </td>
                    <td class="whitespace-nowrap px-5 py-4 text-right text-sm font-extrabold text-[#1D4D3E] tabular-nums">
                      {{ formatMoney(item.lineTotal) }}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr class="border-t border-[#DFD7C1] bg-[#FAF7EE]">
                    <td colspan="3" class="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-[#5A6B62]">
                      Ticket Subtotal
                    </td>
                    <td class="px-5 py-3 text-right font-display text-base font-extrabold text-[#1D4D3E] tabular-nums">
                      {{ formatMoney(order.subtotal) }}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div v-else class="px-6 py-12 text-center">
              <p class="text-sm font-bold text-[#1D4D3E]">{{ loading ? 'Loading ordered items…' : 'No items recorded on this order' }}</p>
              <p v-if="!loading" class="mt-1 text-xs text-[#5A6B62]">Items attached to this ticket will appear here.</p>
            </div>
          </section>

          <!-- Kitchen Instructions Card -->
          <section class="rounded-[22px] border border-[#DFD7C1] bg-white p-5 shadow-2xs">
            <div class="flex items-center gap-2.5">
              <div class="grid size-9 place-items-center rounded-xl bg-[#F2C94C]/40 text-[#1D4D3E]">
                <FileText :size="16" />
              </div>
              <div>
                <h2 class="text-sm font-extrabold text-[#1D4D3E]">Kitchen Notes &amp; Allergies</h2>
                <p class="text-[11px] text-[#5A6B62]">Preparation remarks visible to kitchen staff</p>
              </div>
            </div>
            <div
              class="mt-3.5 rounded-xl border px-4 py-3 text-xs leading-relaxed"
              :class="order.notes ? 'border-[#F2C94C] bg-[#FAF7EE] font-semibold text-[#1D4D3E]' : 'border-dashed border-[#DFD7C1] bg-[#FAF7EE]/60 text-[#6B7A72]'"
            >
              {{ order.notes || 'No special preparation instructions recorded for this ticket.' }}
            </div>
          </section>

          <!-- Order Activity Timeline (when backend includes status_histories) -->
          <section v-if="order.histories.length" class="rounded-[22px] border border-[#DFD7C1] bg-white p-5 shadow-2xs">
            <h2 class="text-sm font-extrabold text-[#1D4D3E]">Status History</h2>
            <p class="mt-0.5 text-[11px] text-[#5A6B62]">Recorded updates for this order</p>
            <ol class="mt-4 space-y-3 border-l-2 border-[#EDE7D4] pl-4">
              <li v-for="entry in order.histories" :key="entry.id" class="relative">
                <span class="absolute -left-[21px] top-1 size-2.5 rounded-full bg-[#1D4D3E] ring-4 ring-white" />
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-extrabold text-[#1D4D3E]">{{ entry.statusLabel }}</span>
                  <span class="text-[11px] text-[#5A6B62]">{{ entry.at }} · {{ entry.actor }}</span>
                </div>
                <p v-if="entry.note" class="mt-0.5 text-xs text-[#5A6B62]">{{ entry.note }}</p>
              </li>
            </ol>
          </section>
        </div>

        <!-- Right Sticky Summary & Actions -->
        <aside class="h-fit space-y-4 lg:sticky lg:top-24">
          <div class="rounded-[24px] border border-[#DFD7C1] bg-[#FAF7EE] p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-[#1D4D3E]">Ticket Summary</span>
              <span class="rounded-full bg-[#F2C94C]/55 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4D3E]">
                {{ order.table }}
              </span>
            </div>

            <div class="mt-3 rounded-xl border border-[#DFD7C1] bg-white p-4">
              <dl class="space-y-2 text-xs text-[#5A6B62]">
                <div class="flex justify-between">
                  <dt>Items Subtotal</dt>
                  <dd class="font-semibold text-[#1D4D3E] tabular-nums">{{ formatMoney(order.subtotal) }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt>Order Type</dt>
                  <dd class="font-semibold text-[#1D4D3E]">{{ order.orderType }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt>Settlement</dt>
                  <dd class="font-semibold text-[#1D4D3E]">{{ order.paymentStatus }}</dd>
                </div>
              </dl>

              <div class="mt-3.5 flex items-baseline justify-between border-t border-[#EDE7D4] pt-3">
                <span class="text-xs font-bold text-[#1D4D3E]">Order Total</span>
                <span class="font-display text-2xl font-extrabold text-[#1D4D3E] tabular-nums">
                  {{ formatMoney(order.total) }}
                </span>
              </div>
            </div>

            <p class="mt-3 rounded-xl border border-[#EDE7D4] bg-white/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#5A6B62]">
              Taxes, tips, split checks, and final settlement are completed at the cashier register.
            </p>

            <div class="mt-4 space-y-2">
              <RouterLink
                :to="`/admin/orders/${orderId}/status`"
                class="btn-3d-primary flex w-full items-center justify-center gap-2 !py-3 text-sm"
              >
                <span>Update Order Status</span>
                <ArrowRight :size="15" class="text-[#F2C94C]" />
              </RouterLink>

              <RouterLink
                v-if="canManageBilling"
                to="/admin/billing"
                class="btn-3d-secondary flex w-full items-center justify-center gap-2 !py-2.5"
              >
                <WalletCards :size="14" /> Open Billing &amp; Checkout
              </RouterLink>

              <RouterLink
                to="/admin/orders"
                class="flex w-full items-center justify-center rounded-xl px-4 py-2 text-xs font-bold text-[#5A6B62] transition hover:bg-white hover:text-[#1D4D3E]"
              >
                Return to Order List
              </RouterLink>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </AdminLayout>
</template>
