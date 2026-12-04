<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  Armchair,
  ArrowLeft,
  Bell,
  ChartNoAxesCombined,
  ChefHat,
  ChevronDown,
  CookingPot,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Menu,
  Minus,
  Plus,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Users,
  UtensilsCrossed,
  WalletCards,
  X,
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

const menuItems = [
  { id: 'burger', name: 'Wagyu Burger', price: 22.5 },
  { id: 'pasta', name: 'Truffle Tagliatelle', price: 27 },
  { id: 'salad', name: 'Burrata Salad', price: 16.5 },
  { id: 'halibut', name: 'Pan-Seared Halibut', price: 34 },
  { id: 'fries', name: 'Sweet Potato Fries', price: 8.5 },
]

const orderItems = ref([])
const subtotal = computed(() => orderItems.value.reduce((sum, item) => sum + item.price * item.quantity, 0))
const tax = computed(() => subtotal.value * 0.08)
const total = computed(() => subtotal.value + tax.value)
const currency = (amount) => `$${amount.toFixed(2)}`

function addItem() {
  const menuItem = menuItems.find((item) => item.id === selectedItemId.value)
  if (!menuItem) return

  const existingItem = orderItems.value.find((item) => item.id === menuItem.id)
  if (existingItem) existingItem.quantity += 1
  else orderItems.value.push({ ...menuItem, quantity: 1 })
  selectedItemId.value = ''
  errorMessage.value = ''
}

function changeQuantity(item, amount) {
  item.quantity += amount
  if (item.quantity <= 0) orderItems.value = orderItems.value.filter((entry) => entry.id !== item.id)
}

function submitOrder() {
  if (!customer.value.trim() || !table.value) {
    errorMessage.value = 'Enter a customer name and select a table.'
    return
  }
  if (orderItems.value.length === 0) {
    errorMessage.value = 'Add at least one item to the order.'
    return
  }

  const newOrderId = `ORD-${Date.now().toString().slice(-4)}`
  router.push(`/admin/orders/${newOrderId}`)
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
    <!-- Top Header Bar -->
    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div class="flex items-center gap-3">
        <button
          class="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
          type="button"
          :aria-label="sidebarOpen ? 'Close navigation' : 'Open navigation'"
          @click="sidebarOpen = !sidebarOpen"
        >
          <X v-if="sidebarOpen" :size="18" />
          <Menu v-else :size="18" />
        </button>

        <RouterLink to="/admin" class="flex items-center gap-2.5">
          <div class="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white shadow-sm">
            <UtensilsCrossed :size="18" />
          </div>
          <div class="leading-tight">
            <span class="block text-base font-bold tracking-tight text-slate-900">RestaurantOS</span>
            <span class="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Admin Operations</span>
          </div>
        </RouterLink>

        <span class="ml-2 hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 lg:inline-block">
          v2.4 Live
        </span>
      </div>

      <div class="flex items-center gap-3 lg:gap-5">
        <div class="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-medium text-emerald-800 md:flex">
          <span class="relative flex size-2">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex size-2 rounded-full bg-emerald-600"></span>
          </span>
          Lunch Service Active
        </div>

        <RouterLink
          to="/"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <span>Customer View</span>
          <ExternalLink :size="13" />
        </RouterLink>

        <button
          class="relative grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
          type="button"
          aria-label="Notifications"
        >
          <Bell :size="18" />
          <span class="absolute right-2 top-2 size-2 rounded-full bg-rose-500"></span>
        </button>

        <div class="h-6 w-px bg-slate-200"></div>

        <div class="flex items-center gap-2.5">
          <div class="grid size-8 place-items-center rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-xs font-bold text-white shadow-sm">
            MV
          </div>
          <div class="hidden text-left sm:block">
            <p class="text-xs font-bold text-slate-800">Marcus Vance</p>
            <p class="text-[11px] text-slate-500">Head Floor Manager</p>
          </div>
          <ChevronDown :size="14" class="hidden text-slate-400 sm:block" />
        </div>
      </div>
    </header>

    <!-- Mobile Backdrop -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
      @click="sidebarOpen = false"
    ></div>

    <!-- Sidebar Navigation -->
    <aside
      class="fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex h-full flex-col justify-between overflow-y-auto p-4">
        <nav class="space-y-6" aria-label="Admin Navigation">
          <div>
            <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Operations
            </p>
            <div class="space-y-1">
              <component
                :is="item.to ? RouterLink : 'button'"
                v-for="item in operationLinks"
                :key="item.label"
                :to="item.to"
                type="button"
                class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition"
                :class="
                  item.active
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                "
              >
                <component :is="item.icon" :size="18" />
                <span>{{ item.label }}</span>
              </component>
            </div>
          </div>

          <div>
            <p class="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Management
            </p>
            <div class="space-y-1">
              <component
                :is="item.to ? RouterLink : 'button'"
                v-for="item in managementLinks"
                :key="item.label"
                :to="item.to"
                type="button"
                class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                @click="sidebarOpen = false"
              >
                <component :is="item.icon" :size="18" />
                <span class="flex-1 text-left">{{ item.label }}</span>
                <ChevronDown v-if="item.label === 'Menu Management'" :size="14" class="text-slate-400" />
              </component>
            </div>
          </div>
        </nav>

        <div class="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
          <div class="flex items-center justify-between text-slate-500">
            <span>POS Sync</span>
            <span class="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <span class="size-1.5 rounded-full bg-emerald-500"></span> Connected
            </span>
          </div>
          <p class="mt-1 text-[11px] text-slate-400">8/8 Terminals Online</p>
        </div>
      </div>
    </aside>

    <!-- Main Create Order Content -->
    <main class="min-h-screen pt-16 lg:pl-64">
      <div class="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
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
                    <option value="" disabled>Select a table</option>
                    <option>T-02 Main</option><option>T-04 Main</option><option>T-06 Main</option><option>T-08 Main</option>
                    <option>P-01 Patio</option><option>P-04 Patio</option><option>BAR-03 Lounge</option>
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
                    <option value="">Select an item</option>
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
            <button type="submit" class="w-full rounded-lg bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900">Create order</button>
            <RouterLink to="/admin/orders" class="mt-3 block text-center text-sm font-semibold text-slate-500 hover:text-slate-800">Cancel</RouterLink>
          </aside>
        </form>
      </div>
    </main>
  </div>
</template>