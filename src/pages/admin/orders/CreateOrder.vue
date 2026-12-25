
<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import { fetchMenuItems, fetchRestaurantTables, fetchDiningSessions,} from '../../../services/restaurantService.js'
import { createOrder } from '../../../services/order.js'
import {
  Armchair,
  ArrowLeft,
  ChartNoAxesCombined,
  ChefHat,
  CookingPot,
  FileText,
  LayoutDashboard,
  Minus,
  Plus,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Users,
  UtensilsCrossed,
  WalletCards,
} from '@lucide/vue'

const router = useRouter()
const sidebarOpen = ref(false)

const operationLinks = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { label: 'Restaurant Tables', icon: CookingPot, to: '/admin/tables' },
  { label: 'Dining Sessions', icon: Armchair, to: '/admin/sessions' },
  { label: 'Orders', icon: ReceiptText, to: '/admin/orders', active: true },
  { label: 'Kitchen & Bar', icon: UtensilsCrossed, to: '/admin/kitchen-bar' },
  { label: 'Billing & Cashier', icon: WalletCards, to: '/admin/billing' },
]

const managementLinks = [
  { label: 'Menu Management', icon: ChefHat, to: '/admin/menu-management' },
  { label: 'Staff Management', icon: Users },
  { label: 'Roles & Permissions', icon: ShieldCheck },
  { label: 'Reports', icon: ChartNoAxesCombined },
  { label: 'Audit Logs', icon: FileText },
]

const customer = ref('')
const table = ref('')
const notes = ref('')
const selectedItemId = ref('')
const errorMessage = ref('')
const loading = ref(false)
const submitting = ref(false)

const menuItems = ref([])
const restaurantTables = ref([])
const diningSessions = ref([])

const orderItems = ref([])

// Only active dining sessions can be selected.
const activeSessions = computed(() =>
  diningSessions.value.filter((session) => session.status === 'active')
)

// Load data from backend
onMounted(async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const [menuResponse, tableResponse, sessionResponse] =
      await Promise.all([
        fetchMenuItems(),
        fetchRestaurantTables(),
        fetchDiningSessions(),
      ])

    menuItems.value = (menuResponse.data || [])
      .filter((item) => item.status === 'available')
      .map((item) => ({
        id: item.id,
        name: item.name,
        price: Number(item.price),
      }))

    restaurantTables.value = tableResponse.data || []
    diningSessions.value = sessionResponse.data || []

    console.log('MENU ITEMS:', menuItems.value)
    console.log('RESTAURANT TABLES:', restaurantTables.value)
    console.log('DINING SESSIONS:', diningSessions.value)
  } catch (error) {
    console.error('LOAD ORDER DATA ERROR:', error)
    errorMessage.value = error.message || 'Unable to load order data.'
  } finally {
    loading.value = false
  }
})

const subtotal = computed(() =>
  orderItems.value.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )
)

const tax = computed(() => subtotal.value * 0.08)
const total = computed(() => subtotal.value + tax.value)
const currency = (amount) => `$${amount.toFixed(2)}`
function addItem() {
  const menuItem = menuItems.value.find(
    (item) => item.id === selectedItemId.value
  )
  if (!menuItem) return
  const existingItem = orderItems.value.find(
    (item) => item.id === menuItem.id
  )
  if (existingItem) {
    existingItem.quantity += 1
  } else {
    orderItems.value.push({
      ...menuItem,
      quantity: 1,
    })
  }

  selectedItemId.value = ''
  errorMessage.value = ''
}

function changeQuantity(item, amount) {
  item.quantity += amount

  if (item.quantity <= 0) {
    orderItems.value = orderItems.value.filter(
      (entry) => entry.id !== item.id
    )
  }
}

async function submitOrder() {
  errorMessage.value = ''

  if (!table.value) {
    errorMessage.value = 'Please select an active dining session.'
    return
  }

  if (orderItems.value.length === 0) {
    errorMessage.value = 'Add at least one item to the order.'
    return
  }

  submitting.value = true

  try {
    const payload = {
      session_id: Number(table.value),
      order_type: 'dine_in',
      note: notes.value.trim() || null,
    }

    console.log('CREATE ORDER PAYLOAD:', payload)

    const response = await createOrder(payload)
    const createdOrder = response.data

    console.log('ORDER CREATED:', response)

    if (!createdOrder?.id) {
      throw new Error('Order created, but the response does not contain an order ID.')
    }

    router.push(`/admin/orders/${createdOrder.id}`)
  } catch (error) {
    console.error('CREATE ORDER ERROR:', error)
    errorMessage.value = error.message || 'Failed to create order.'
  } finally {
    submitting.value = false
  }
}
</script>


<template>
  <AdminLayout>
      <div class="mx-auto max-w-5xl">
        <header class="mb-8">
          <RouterLink to="/admin/orders" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-800">
            <ArrowLeft :size="16" /> Back to orders
          </RouterLink>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Order management</p>
          <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-900">Create order</h1>
          <p class="mt-2 text-sm text-slate-500">Enter the order details and add menu items.</p>
        </header>

        <form class="grid gap-6 lg:grid-cols-[1fr_360px]" @submit.prevent="submitOrder">
          <div class="space-y-6">
            <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 class="font-bold text-slate-900">Order details</h2>
              <div class="mt-5 grid gap-4 sm:grid-cols-2">
                <label class="text-sm font-medium text-slate-700">
                  Customer name
                  <input v-model="customer" type="text" autocomplete="name" placeholder="Enter customer name" class="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
                </label>
                <label class="text-sm font-medium text-slate-700">
                  Table
                  <select v-model="table" class="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100">
                    <option value="" disabled>Select an active session</option>
                    <option v-for="session in activeSessions":key="session.id":value="session.id">{{ session.table?.table_number || restaurantTables.find(t => t.id === session.table_id)?.table_number }} - {{ session.session_code }}</option>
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
                  <p class="mt-1 text-sm text-slate-500">Choose menu items to add to this order.</p>
                </div>
                <div class="flex gap-2">
                  <select v-model="selectedItemId" aria-label="Select menu item" class="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 sm:w-56">
                    <option v-for="item in menuItems" :key="item.id" :value="item.id">{{ item.name }} · {{ currency(item.price) }}</option>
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
              <div class="flex justify-between text-slate-600"><span>Tax (8%)</span><span>{{ currency(tax) }}</span></div>
            </div>
            <div class="flex justify-between py-5 text-base font-bold text-slate-900"><span>Total</span><span>{{ currency(total) }}</span></div>
            <p v-if="errorMessage" role="alert" class="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ errorMessage }}</p>
            <button type="submit":disabled="loading || submitting"class="w-full rounded-lg bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50">{{ loading ? 'Loading...' : submitting ? 'Creating...' : 'Create order' }}</button>
            <RouterLink to="/admin/orders" class="mt-3 block text-center text-sm font-semibold text-slate-500 hover:text-slate-800">Cancel</RouterLink>
          </aside>
        </form>
      </div>
  </AdminLayout>
</template>