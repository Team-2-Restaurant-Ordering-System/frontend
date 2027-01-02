<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowLeft,
  Check,
  ChefHat,
  Clock3,
  Receipt,
  RefreshCw,
  Search,
  UtensilsCrossed,
} from '@lucide/vue'
import { fetchPublicOrder } from '../../services/publicQr.js'

const LAST_ORDER_KEY = 'ros.qr.lastOrder'
const route = useRoute()

const orderNumberInput = ref('')
const order = ref(null)
const loading = ref(false)
const error = ref('')
let pollTimer = null

const stepIndexMap = {
  pending: 0,
  preparing: 1,
  ready: 2,
  completed: 3,
}

const steps = computed(() => {
  const status = String(order.value?.status || 'pending').toLowerCase()
  if (status === 'cancelled') {
    return [
      { label: 'Order Sent', state: 'completed' },
      { label: 'Cancelled', state: 'cancelled' },
    ]
  }

  const activeIdx = stepIndexMap[status] ?? 0
  return [
    { label: 'Order Sent', state: activeIdx > 0 ? 'completed' : 'active' },
    { label: 'Preparing', state: activeIdx > 1 ? 'completed' : activeIdx === 1 ? 'active' : 'pending' },
    { label: 'Plated & Ready', state: activeIdx > 2 ? 'completed' : activeIdx === 2 ? 'active' : 'pending' },
    { label: 'Served', state: activeIdx >= 3 ? 'completed' : 'pending' },
  ]
})

const backMenuLink = computed(() => {
  const qr = order.value?.session?.table?.qr_token
  return qr ? { path: '/home', query: { table: qr } } : { path: '/home' }
})

async function loadOrder(targetNumber, { silent = false } = {}) {
  const code = String(targetNumber || '').trim()
  if (!code) return
  if (!silent) loading.value = true
  error.value = ''
  try {
    const res = await fetchPublicOrder(code)
    order.value = res.data
    orderNumberInput.value = res.data.order_number
    try {
      sessionStorage.setItem(LAST_ORDER_KEY, res.data.order_number)
    } catch {
      // Ignore storage error
    }
  } catch (err) {
    error.value = err.message || 'Could not find that order number.'
    order.value = null
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  const initialCode =
    (typeof route.query.order === 'string' ? route.query.order : '') ||
    sessionStorage.getItem(LAST_ORDER_KEY) ||
    ''
  if (initialCode) {
    orderNumberInput.value = initialCode
    loadOrder(initialCode)
  }
  pollTimer = window.setInterval(() => {
    if (order.value?.order_number && !['completed', 'cancelled'].includes(order.value.status)) {
      loadOrder(order.value.order_number, { silent: true })
    }
  }, 15000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<template>
  <div class="min-h-screen w-full overflow-x-clip bg-[#EFEAD8] px-4 py-6 font-sans text-[#1D3B30] sm:px-6 sm:py-8">
    <div class="mx-auto w-full max-w-2xl">
      <div class="mb-6 flex items-center justify-between gap-3">
        <router-link
          :to="backMenuLink"
          class="inline-flex items-center gap-2 rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-2 text-xs font-semibold text-[#1D4D3E] shadow-2xs transition hover:bg-white"
        >
          <ArrowLeft :size="15" /> Back to Menu
        </router-link>

        <button
          v-if="order"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full bg-[#F2C94C] px-3.5 py-2 text-xs font-bold text-[#1D4D3E] shadow-2xs transition hover:bg-[#eab92e]"
          @click="loadOrder(order.order_number)"
        >
          <RefreshCw :size="13" /> Refresh Status
        </button>
      </div>

      <form class="mb-6 flex w-full min-w-0 flex-col gap-2 min-[360px]:flex-row" @submit.prevent="loadOrder(orderNumberInput)">
        <div class="relative min-w-0 flex-1">
          <Search :size="16" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5E6E66]" />
          <input
            v-model="orderNumberInput"
            type="text"
            placeholder="Order number (e.g. ORD-...)"
            class="w-full min-w-0 rounded-full border border-[#DFD7C1] bg-[#FAF7EE] py-2.5 pl-10 pr-4 text-base font-medium text-[#1D4D3E] placeholder:text-[#6B7A72] shadow-2xs focus:border-[#1D4D3E] focus:bg-white focus:outline-none sm:py-3 sm:text-xs"
          />
        </div>
        <button
          type="submit"
          :disabled="loading || !orderNumberInput.trim()"
          class="shrink-0 rounded-full bg-[#1D4D3E] px-5 py-2.5 text-sm font-semibold text-[#FAF7EE] transition hover:bg-[#14372C] disabled:opacity-50 sm:py-3 sm:text-xs"
        >
          Track
        </button>
      </form>

      <div v-if="loading" class="rounded-[28px] border border-[#DFD7C1] bg-[#FAF7EE] p-12 text-center text-sm text-[#5A6B62]">
        Checking kitchen status...
      </div>

      <div v-else-if="error" role="alert" class="rounded-[28px] border border-rose-200 bg-rose-50 p-6 text-center text-sm font-semibold text-rose-700">
        {{ error }}
      </div>

      <div v-else-if="!order" class="rounded-[28px] border border-[#DFD7C1] bg-[#FAF7EE] p-12 text-center shadow-2xs">
        <div class="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-[#F2C94C]/35 text-[#1D4D3E]">
          <ChefHat :size="26" />
        </div>
        <h1 class="text-base font-bold text-[#1D4D3E]">Track Your QR Order</h1>
        <p class="mt-1 text-xs text-[#5A6B62]">Place an order from your table QR menu or enter an order number above.</p>
        <router-link to="/home" class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1D4D3E] px-5 py-2.5 text-xs font-semibold text-[#FAF7EE] transition hover:bg-[#14372C]">
          <UtensilsCrossed :size="14" /> Start exploring
        </router-link>
      </div>

      <div v-else class="overflow-hidden rounded-[28px] border border-[#DFD7C1] bg-[#FAF7EE] p-6 shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Live Kitchen Tracker</p>
            <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">#{{ order.order_number }}</h1>
            <p class="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Clock3 :size="13" />
              Table {{ order.session?.table?.table_number || 'Dine-In' }}
              <span v-if="order.session?.guest_name">· {{ order.session.guest_name }}</span>
            </p>
          </div>

          <router-link
            :to="backMenuLink"
            class="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-900"
          >
            <UtensilsCrossed :size="13" /> Add More Items
          </router-link>
        </div>

        <div class="grid grid-cols-2 gap-3 py-6 sm:grid-cols-4">
          <div
            v-for="(step, idx) in steps"
            :key="step.label"
            class="rounded-2xl p-3.5 transition"
            :class="
              step.state === 'completed'
                ? 'bg-[#EAF3EC]'
                : step.state === 'active'
                  ? 'bg-emerald-50 ring-1 ring-emerald-700/25'
                  : step.state === 'cancelled'
                    ? 'bg-rose-50'
                    : 'bg-slate-50 text-slate-400'
            "
          >
            <div class="flex items-center justify-between">
              <span
                class="grid size-6 place-items-center rounded-full text-xs font-bold"
                :class="
                  step.state === 'completed' || step.state === 'active'
                    ? 'bg-emerald-800 text-white'
                    : step.state === 'cancelled'
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                "
              >
                <Check v-if="step.state === 'completed'" :size="13" />
                <span v-else>{{ idx + 1 }}</span>
              </span>
              <span v-if="step.state === 'active'" class="size-2 animate-ping rounded-full bg-emerald-700"></span>
            </div>
            <p class="mt-3 text-xs font-bold text-slate-900">{{ step.label }}</p>
          </div>
        </div>

        <div class="border-t border-slate-200/80 pt-5">
          <div class="mb-3 flex items-center gap-2">
            <Receipt :size="16" class="text-emerald-800" />
            <h2 class="text-sm font-bold text-slate-900">Items Ordered</h2>
          </div>

          <ul class="divide-y divide-slate-100 text-xs">
            <li v-for="entry in order.items || []" :key="entry.id" class="flex items-start justify-between gap-3 py-3">
              <div>
                <p class="font-bold text-slate-900">
                  {{ entry.quantity }}× {{ entry.menu_item?.name || entry.menuItem?.name || 'Menu item' }}
                </p>
                <p v-if="entry.note" class="mt-0.5 text-[11px] text-emerald-700">{{ entry.note }}</p>
              </div>
              <span class="font-bold text-slate-900">${{ Number(entry.subtotal || 0).toFixed(2) }}</span>
            </li>
          </ul>

          <div class="mt-4 flex items-center justify-between rounded-2xl bg-[#EAF3EC] px-4 py-3.5 text-sm font-bold text-slate-900">
            <span>Total</span>
            <span class="text-emerald-900">${{ Number(order.total_amount || 0).toFixed(2) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
