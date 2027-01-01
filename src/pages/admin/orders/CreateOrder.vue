<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import { fetchDiningSessions } from '../../../services/diningSession.js'
import { fetchMenuItems } from '../../../services/menuItem.js'
import { createOrder } from '../../../services/order.js'
import {
  ArrowLeft,
  Minus,
  Plus,
  Trash2,
} from '@lucide/vue'

const router = useRouter()
const orderType = ref('dine_in')
const sessionId = ref('')
const notes = ref('')
const selectedItemId = ref('')
const errorMessage = ref('')
const loadingOptions = ref(true)
const submitting = ref(false)

const sessions = ref([])
const menuItems = ref([])
const orderItems = ref([])

const availableMenuItems = computed(() =>
  menuItems.value.filter((item) => item.status !== 'unavailable'),
)

async function loadOptions() {
  loadingOptions.value = true
  errorMessage.value = ''
  try {
    const [sessionRes, itemRes] = await Promise.all([
      fetchDiningSessions({ status: 'active' }),
      fetchMenuItems({ per_page: 100 }),
    ])
    sessions.value = Array.isArray(sessionRes?.data)
      ? sessionRes.data
      : Array.isArray(sessionRes)
        ? sessionRes
        : []
    const rawItems = Array.isArray(itemRes?.data)
      ? itemRes.data
      : Array.isArray(itemRes?.data?.data)
        ? itemRes.data.data
        : []
    menuItems.value = rawItems
  } catch (err) {
    errorMessage.value = err.message || 'Unable to load open sessions and menu items.'
  } finally {
    loadingOptions.value = false
  }
}

onMounted(loadOptions)

const subtotal = computed(() =>
  orderItems.value.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0),
)
const total = computed(() => subtotal.value)
const currency = (amount) => `$${Number(amount || 0).toFixed(2)}`

function addItem() {
  const menuItem = availableMenuItems.value.find(
    (item) => String(item.id) === String(selectedItemId.value),
  )
  if (!menuItem) return

  const existingItem = orderItems.value.find((item) => item.id === menuItem.id)
  if (existingItem) existingItem.quantity += 1
  else {
    orderItems.value.push({
      id: menuItem.id,
      name: menuItem.name,
      price: Number(menuItem.price || 0),
      quantity: 1,
    })
  }
  selectedItemId.value = ''
  errorMessage.value = ''
}

function changeQuantity(item, amount) {
  item.quantity += amount
  if (item.quantity <= 0) orderItems.value = orderItems.value.filter((entry) => entry.id !== item.id)
}

async function submitOrder() {
  errorMessage.value = ''
  if (orderType.value === 'dine_in' && !sessionId.value) {
    errorMessage.value = 'Select an active dining session for dine-in orders, or switch to Takeaway.'
    return
  }
  if (orderItems.value.length === 0) {
    errorMessage.value = 'Add at least one item to the order.'
    return
  }

  submitting.value = true
  try {
    const res = await createOrder({
      session_id: orderType.value === 'dine_in' && sessionId.value ? Number(sessionId.value) : null,
      order_type: orderType.value,
      note: notes.value.trim() || null,
      items: orderItems.value.map((entry) => ({
        menu_item_id: entry.id,
        quantity: entry.quantity,
      })),
    })
    const createdId = res?.data?.id || res?.id
    router.push(createdId ? `/admin/orders/${createdId}` : '/admin/orders')
  } catch (err) {
    errorMessage.value = err.message || 'Unable to create order.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AdminLayout>
    <div>
      <header class="mb-8">
        <RouterLink to="/admin/orders" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
          <ArrowLeft :size="16" /> Back to orders
        </RouterLink>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Order management</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Create order</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Select an active table session and add menu items.</p>
      </header>

      <form class="grid gap-6 lg:grid-cols-[1fr_360px]" @submit.prevent="submitOrder">
        <div class="space-y-6">
          <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="font-bold text-slate-900">Order details</h2>
            <div class="mt-5 grid gap-4 sm:grid-cols-2">
              <label class="text-sm font-medium text-slate-700">
                Order type
                <select v-model="orderType" class="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100">
                  <option value="dine_in">Dine-in</option>
                  <option value="takeaway">Takeaway</option>
                  <option value="delivery">Delivery</option>
                </select>
              </label>
              <label v-if="orderType === 'dine_in'" class="text-sm font-medium text-slate-700">
                Active Dining Session
                <select v-model="sessionId" :disabled="loadingOptions" class="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100 disabled:opacity-50">
                  <option value="" disabled>Select open table session</option>
                  <option v-for="s in sessions" :key="s.id" :value="s.id">
                    {{ s.table?.table_number || `Table #${s.table_id}` }} · {{ s.guest_name || s.session_code }} ({{ s.guest_count }} guests)
                  </option>
                </select>
              </label>
            </div>
            <label class="mt-4 block text-sm font-medium text-slate-700">
              Order notes <span class="font-normal text-slate-400">(optional)</span>
              <textarea v-model="notes" rows="3" placeholder="Allergies, special requests, or preparation notes" class="mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"></textarea>
            </label>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 class="font-bold text-slate-900">Order items</h2>
                <p class="mt-1 text-sm text-slate-500">Choose available menu items to add to this order.</p>
              </div>
              <div class="flex gap-2">
                <select v-model="selectedItemId" :disabled="loadingOptions" aria-label="Select menu item" class="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:opacity-50 sm:w-56">
                  <option value="">Select an item</option>
                  <option v-for="item in availableMenuItems" :key="item.id" :value="item.id">{{ item.name }} · {{ currency(item.price) }}</option>
                </select>
                <button type="button" class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-900" @click="addItem"><Plus :size="16" /> Add</button>
              </div>
            </div>

            <div v-if="orderItems.length" class="mt-5 divide-y divide-slate-100">
              <div v-for="item in orderItems" :key="item.id" class="flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                <div class="min-w-0">
                  <p class="truncate font-semibold text-slate-800">{{ item.name }}</p>
                  <p class="mt-1 text-sm text-slate-500">{{ currency(item.price) }} each</p>
                </div>
                <div class="flex shrink-0 items-center gap-3">
                  <div class="flex items-center gap-2 rounded-lg border border-slate-200 p-1">
                    <button type="button" :aria-label="`Decrease ${item.name} quantity`" class="grid size-7 place-items-center rounded text-slate-600 hover:bg-slate-100" @click="changeQuantity(item, -1)"><Minus :size="14" /></button>
                    <span class="w-5 text-center text-sm font-semibold">{{ item.quantity }}</span>
                    <button type="button" :aria-label="`Increase ${item.name} quantity`" class="grid size-7 place-items-center rounded text-slate-600 hover:bg-slate-100" @click="changeQuantity(item, 1)"><Plus :size="14" /></button>
                  </div>
                  <span class="w-16 text-right text-sm font-bold">{{ currency(item.price * item.quantity) }}</span>
                  <button type="button" :aria-label="`Remove ${item.name}`" class="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700" @click="orderItems = orderItems.filter((entry) => entry.id !== item.id)"><Trash2 :size="16" /></button>
                </div>
              </div>
            </div>
            <div v-else class="mt-5 rounded-lg border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">No items added yet.</div>
          </section>
        </div>

        <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">Order summary</h2>
          <div class="mt-5 space-y-3 border-b border-slate-100 pb-5 text-sm">
            <div class="flex justify-between text-slate-600"><span>Items ({{ orderItems.reduce((sum, item) => sum + item.quantity, 0) }})</span><span>{{ currency(subtotal) }}</span></div>
          </div>
          <div class="flex justify-between py-5 text-base font-bold text-slate-900"><span>Total</span><span>{{ currency(total) }}</span></div>
          <p v-if="errorMessage" role="alert" class="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ errorMessage }}</p>
          <button type="submit" :disabled="submitting || loadingOptions" class="w-full rounded-lg bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60">
            {{ submitting ? 'Creating…' : 'Create order' }}
          </button>
          <RouterLink to="/admin/orders" class="mt-3 block text-center text-sm font-semibold text-slate-500 hover:text-slate-800">Cancel</RouterLink>
        </aside>
      </form>
    </div>
  </AdminLayout>
</template>
