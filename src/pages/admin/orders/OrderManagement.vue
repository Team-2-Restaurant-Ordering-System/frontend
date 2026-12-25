
<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import { useAuth } from '../../../composables/useAuth'
import { fetchAllOrders } from '../../../services/order.js'
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  Plus,
  Search,
  XCircle,
} from '@lucide/vue'

const { roleName } = useAuth()

const search = ref('')
const activeFilter = ref('All orders')
const orders = ref([])
const loading = ref(false)
const errorMessage = ref('')

const currentPage = ref(1)
const lastPage = ref(1)
const totalOrders = ref(0)

const filters = [
  'All orders',
  'Pending',
  'In progress',
  'Ready',
  'Completed',
  'Cancelled',
]

// Convert backend status to UI status
const normalizeStatus = (status) => {
  const statuses = {
    pending: 'Pending',
    preparing: 'In progress',
    'in progress': 'In progress',
    ready: 'Ready',
    completed: 'Completed',
    cancelled: 'Cancelled',
  }

  return statuses[String(status || '').toLowerCase()] || status || 'Pending'
}

// Convert backend order data to UI data
const normalizeOrder = (order) => {
  const session = order.session || {}
  const table = session.table || {}

  const items = Array.isArray(order.items) ? order.items : []

  return {
    id: order.id,
    orderNumber: order.order_number || `ORD-${order.id}`,

    table:
      table.table_number ||
      table.name ||
      (order.order_type === 'takeaway'
        ? 'Takeaway'
        : 'Not assigned'),

    customer:
      session.guest_name ||
      order.user?.name ||
      'Walk-in Customer',

    items: items.length,
    total: Number(order.total_amount || 0),
    status: normalizeStatus(order.status),

    createdAt: order.created_at
      ? new Date(order.created_at).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-',
  }
}

// Fetch orders from backend
const loadOrders = async (page = 1) => {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetchAllOrders(page)
    const result = response.data

    // Laravel pagination response
    const pagination = result?.data && Array.isArray(result.data)
      ? result
      : response

    const records = Array.isArray(pagination.data)
      ? pagination.data
      : Array.isArray(result)
        ? result
        : []

    orders.value = records.map(normalizeOrder)

    currentPage.value = pagination.current_page || page
    lastPage.value = pagination.last_page || 1
    totalOrders.value = pagination.total ?? records.length
  } catch (error) {
    console.error('Failed to fetch orders:', error)

    errorMessage.value =
      error.data?.message ||
      error.message ||
      'Unable to load orders. Please try again.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadOrders(1)
})

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase()

  return orders.value.filter((order) => {
    const matchesFilter =
      activeFilter.value === 'All orders' ||
      order.status === activeFilter.value

    const matchesSearch =
      !query ||
      [
        order.orderNumber,
        order.table,
        order.customer,
        order.status,
      ].some((value) =>
        String(value).toLowerCase().includes(query),
      )

    return matchesFilter && matchesSearch
  })
})

const homePath = computed(() =>
  roleName.value === 'cashier' ? '/cashier' : '/admin',
)

const statusClasses = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'In progress': 'bg-sky-50 text-sky-700 ring-sky-200',
  Ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const money = (amount) =>
  `$${Number(amount || 0).toFixed(2)}`

const goToPage = (page) => {
  if (page < 1 || page > lastPage.value || loading.value) return
  loadOrders(page)
}
</script>

<template>
  <AdminLayout section="Operations" title="Orders">
    <div>
      <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <RouterLink
            :to="homePath"
            class="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-800"
          >
            <ArrowLeft :size="14" />
            Back to {{ roleName === 'cashier' ? 'Billing & Checkout' : 'dashboard' }}
          </RouterLink>

          <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">
            Restaurant Operations
          </p>
          <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Order Management
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            Review active, ready, and completed restaurant orders.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <RouterLink
            :to="homePath"
            class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700"
          >
            <LayoutDashboard :size="15" />
            {{ roleName === 'cashier' ? 'Checkout' : 'Dashboard' }}
          </RouterLink>

          <RouterLink
            to="/admin/orders/cancellations"
            class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700"
          >
            <XCircle :size="15" /> Cancellations
          </RouterLink>

          <RouterLink
            to="/admin/orders/create"
            class="btn-3d-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus :size="15" /> Create Order
          </RouterLink>
        </div>
      </header>

      <!-- Error message -->
      <div
        v-if="errorMessage"
        class="mb-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
      >
        <span>{{ errorMessage }}</span>
        <button
          type="button"
          class="font-semibold underline"
          @click="loadOrders(currentPage)"
        >
          Retry
        </button>
      </div>

      <!-- Summary -->
      <section class="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Order summary">
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Orders</p>
          <p class="mt-2 text-3xl font-bold text-slate-900">{{ totalOrders }}</p>
        </article>

        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending</p>
          <p class="mt-2 text-3xl font-bold text-amber-600">
            {{ orders.filter((order) => order.status === 'Pending').length }}
          </p>
        </article>

        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">In Progress</p>
          <p class="mt-2 text-3xl font-bold text-sky-600">
            {{ orders.filter((order) => order.status === 'In progress').length }}
          </p>
        </article>

        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Ready to Serve</p>
          <p class="mt-2 text-3xl font-bold text-emerald-700">
            {{ orders.filter((order) => order.status === 'Ready').length }}
          </p>
        </article>
      </section>

      <!-- Orders table -->
      <section class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Orders</h2>
            <p class="mt-0.5 text-xs text-slate-500">
              {{ visibleOrders.length }} orders shown
            </p>
          </div>

          <label class="relative block w-full lg:max-w-xs">
            <Search :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              v-model="search"
              type="search"
              placeholder="Search order, table, or customer..."
              class="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </label>
        </div>

        <div class="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-3">
          <button
            v-for="filter in filters"
            :key="filter"
            type="button"
            class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
            :class="activeFilter === filter
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
            @click="activeFilter = filter"
          >
            {{ filter }}
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-xs">
            <thead class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-3.5">Order</th>
                <th class="px-4 py-3.5">Customer / Table</th>
                <th class="px-4 py-3.5">Items</th>
                <th class="px-4 py-3.5">Time</th>
                <th class="px-4 py-3.5">Status</th>
                <th class="px-4 py-3.5 text-right">Total</th>
                <th class="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-100">
              <tr v-if="loading">
                <td colspan="7" class="px-5 py-14 text-center text-sm text-slate-500">
                  Loading orders from server...
                </td>
              </tr>

              <tr
                v-for="order in visibleOrders"
                v-else
                :key="order.id"
                class="transition hover:bg-slate-50/80"
              >
                <td class="whitespace-nowrap px-5 py-3.5 text-sm font-bold text-emerald-800">
                  #{{ order.orderNumber }}
                </td>

                <td class="px-4 py-3.5">
                  <p class="text-sm font-semibold text-slate-900">{{ order.customer }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">{{ order.table }}</p>
                </td>

                <td class="whitespace-nowrap px-4 py-3.5 text-slate-600">
                  {{ order.items }} items
                </td>

                <td class="whitespace-nowrap px-4 py-3.5 text-slate-600">
                  <span class="inline-flex items-center gap-1.5">
                    <Clock3 :size="14" />{{ order.createdAt }}
                  </span>
                </td>

                <td class="whitespace-nowrap px-4 py-3.5">
                  <span
                    class="rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset"
                    :class="statusClasses[order.status] || 'bg-slate-100 text-slate-600 ring-slate-200'"
                  >
                    {{ order.status }}
                  </span>
                </td>

                <td class="whitespace-nowrap px-4 py-3.5 text-right text-sm font-bold text-slate-900">
                  {{ money(order.total) }}
                </td>

               <td class="whitespace-nowrap px-5 py-3.5 text-right">
              <div class="inline-flex items-center justify-end gap-3">
              <RouterLink :to="`/admin/orders/${order.id}`"class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline">
              View <ArrowRight :size="13" />
              </RouterLink>

              <RouterLink :to="`/admin/orders/${order.id}/edit`"class="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline">
              Edit
              </RouterLink>
            </div>
            </td>
              </tr>

              <tr v-if="!loading && visibleOrders.length === 0">
                <td colspan="7" class="px-5 py-14 text-center">
                  <ClipboardList :size="28" class="mx-auto text-slate-300" />
                  <p class="mt-3 text-sm font-semibold text-slate-700">No orders found</p>
                  <p class="mt-1 text-xs text-slate-500">
                    Try another search or status filter.
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <footer class="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
          <span>
            Showing {{ visibleOrders.length }} of {{ totalOrders }} orders
          </span>

          <div class="inline-flex items-center gap-3">
            <button
              type="button"
              :disabled="currentPage <= 1 || loading"
              class="inline-flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-40"
              @click="goToPage(currentPage - 1)"
            >
              <ArrowLeft :size="13" /> Previous
            </button>

            <span>Page {{ currentPage }} of {{ lastPage }}</span>

            <button
              type="button"
              :disabled="currentPage >= lastPage || loading"
              class="inline-flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-40"
              @click="goToPage(currentPage + 1)"
            >
              Next <ArrowRight :size="13" />
            </button>
          </div>
        </footer>
      </section>
    </div>
  </AdminLayout>
</template>
