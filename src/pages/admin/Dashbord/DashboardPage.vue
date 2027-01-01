<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import DateButton from "./Date.vue";
import ExportButton from "./Export.vue";
import Neworder from "./Neworder.vue";
import AdminLayout from "../../../layouts/AdminLayout.vue";
import { fetchAdminDashboard } from "../../../services/dashboard.js";
import { fetchOrders, updateOrderStatus } from "../../../services/order.js";
import { formatDuration } from "../../../utils/format.js";
import {
  computeElapsedMinutes,
  extractOrdersList,
  resolveOrderTableLabel,
} from "../../../utils/kitchenOrders.js";
import { getServicePeriodLabel } from "../../../utils/servicePeriod.js";
import {
  Armchair,
  BadgeDollarSign,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MoreHorizontal,
  ReceiptText,
  RefreshCw,
  Search,
  TriangleAlert,
  UtensilsCrossed,
} from "@lucide/vue";

const search = ref("");
const orderFilter = ref("All orders");
const selectedDate = ref("");
const openOrderMenu = ref(null);
const loading = ref(true);
const apiError = ref("");
const currentPage = ref(1);
const pageSize = 8;
const updatingOrderIds = reactive({});
let pollTimer = null;

const kpis = ref({
  total_tables: 0,
  available_tables: 0,
  occupied_tables: 0,
  reserved_tables: 0,
  cleaning_tables: 0,
  active_sessions: 0,
  seated_guests: 0,
  today_orders: 0,
  pending_orders: 0,
  in_kitchen_orders: 0,
  ready_orders: 0,
  today_revenue: 0,
  total_menu_items: 0,
  active_staff: 0,
});
const diningZones = ref([]);
const orders = ref([]);

const zoneColors = ["#1D4D3E", "#D9A726", "#2E6F59", "#B45309", "#4A7C59"];

const statusDisplay = {
  pending: "Pending",
  preparing: "In Kitchen",
  in_kitchen: "In Kitchen",
  in_progress: "In Kitchen",
  ready: "Ready",
  completed: "Settled",
  cancelled: "Cancelled",
};

const nextApiStatusMap = {
  pending: { apiStatus: "preparing", label: "In Kitchen" },
  preparing: { apiStatus: "ready", label: "Ready" },
  in_kitchen: { apiStatus: "ready", label: "Ready" },
  in_progress: { apiStatus: "ready", label: "Ready" },
  ready: { apiStatus: "completed", label: "Settled" },
};

const serviceLabel = computed(() => getServicePeriodLabel());

function formatDateKey(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function mapOrderRow(row) {
  const apiStatus = String(row.status || "pending").toLowerCase();
  const status = statusDisplay[apiStatus] || "Pending";
  const minutes = computeElapsedMinutes(row.created_at);
  const itemsText = Array.isArray(row.items) && row.items.length
    ? row.items
        .map((entry) => `${entry.menu_item?.name || "Dish"} x${entry.quantity}`)
        .join(", ")
    : `${row.items_count || 0} item(s)`;
  const guestCount = row.session?.guest_count;

  return {
    rawId: row.id,
    id: row.order_number ? `#${row.order_number}` : `#ORD-${row.id}`,
    table: resolveOrderTableLabel(row),
    party: guestCount ? `${guestCount} guest${guestCount === 1 ? "" : "s"}` : (row.order_type || "Order"),
    items: itemsText,
    elapsed: formatDuration(minutes),
    minutes,
    apiStatus,
    status,
    rawTotal: Number(row.total_amount || 0),
    total: `$${Number(row.total_amount || 0).toFixed(2)}`,
    dateKey: formatDateKey(row.created_at),
  };
}

async function loadDashboard({ silent = false } = {}) {
  if (!silent) loading.value = true;
  apiError.value = "";
  try {
    const [dashRes, ordersRes] = await Promise.all([
      fetchAdminDashboard(),
      fetchOrders({ per_page: 100 }),
    ]);

    if (dashRes?.kpis) {
      kpis.value = { ...kpis.value, ...dashRes.kpis };
    }
    if (Array.isArray(dashRes?.dining_zones)) {
      diningZones.value = dashRes.dining_zones.map((zone, index) => ({
        name: zone.name || "Main Dining Room",
        details: `${zone.occupied_tables ?? 0} / ${zone.total_tables ?? 0} tables`,
        occupancy: Number(zone.occupancy ?? 0),
        availableLabel: `${zone.available_tables ?? 0} available`,
        color: zoneColors[index % zoneColors.length],
      }));
    } else {
      diningZones.value = [];
    }

    const fetchedOrders = extractOrdersList(ordersRes);
    const sourceOrders = fetchedOrders.length
      ? fetchedOrders
      : Array.isArray(dashRes?.recent_orders)
        ? dashRes.recent_orders
        : [];
    orders.value = sourceOrders.map(mapOrderRow);
  } catch (error) {
    apiError.value = error.message || "Unable to load dashboard metrics from the server.";
  } finally {
    loading.value = false;
  }
}

const dateScopedOrders = computed(() => {
  if (!selectedDate.value) return orders.value;
  return orders.value.filter((order) => order.dateKey === selectedDate.value);
});

const isCustomDateSelected = computed(() => Boolean(selectedDate.value));

const totalOrdersCount = computed(() =>
  isCustomDateSelected.value ? dateScopedOrders.value.length : Number(kpis.value.today_orders || 0),
);

const totalRevenueAmount = computed(() => {
  if (!isCustomDateSelected.value) {
    return Number(kpis.value.today_revenue || 0);
  }
  return dateScopedOrders.value
    .filter((o) => o.apiStatus !== "cancelled")
    .reduce((sum, o) => sum + o.rawTotal, 0);
});

const averageTicketAmount = computed(() => {
  const nonCancelled = dateScopedOrders.value.filter((o) => o.apiStatus !== "cancelled");
  if (!nonCancelled.length) return 0;
  const sum = nonCancelled.reduce((acc, o) => acc + o.rawTotal, 0);
  return sum / nonCancelled.length;
});

const tableOccupancyPercent = computed(() => {
  const total = Number(kpis.value.total_tables || 0);
  if (!total) return 0;
  return Math.round((Number(kpis.value.occupied_tables || 0) / total) * 100);
});

const pipelineStats = computed(() => {
  const pending = Number(kpis.value.pending_orders || 0);
  const inKitchen = Number(kpis.value.in_kitchen_orders || 0);
  const ready = Number(kpis.value.ready_orders || 0);
  const todayKey = formatDateKey(new Date().toISOString());
  const completedToday = orders.value.filter(
    (o) => o.apiStatus === "completed" && (!o.dateKey || o.dateKey === todayKey),
  ).length;
  return {
    activeTotal: pending + inKitchen + ready,
    pending,
    inKitchen,
    ready,
    completedToday,
  };
});

const delayedAlertOrder = computed(() =>
  orders.value.find(
    (o) =>
      o.minutes >= 15 &&
      o.apiStatus !== "completed" &&
      o.apiStatus !== "cancelled",
  ) || null,
);

const visibleOrders = computed(() => {
  const query = search.value.trim().toLowerCase();

  return dateScopedOrders.value.filter((order) => {
    const matchesQuery =
      !query ||
      [order.id, order.table, order.party, order.items, order.status].some(
        (value) => String(value || "").toLowerCase().includes(query),
      );
    const matchesFilter =
      orderFilter.value === "All orders" ||
      (orderFilter.value === "Active" &&
        order.apiStatus !== "completed" &&
        order.apiStatus !== "cancelled") ||
      (orderFilter.value === "Delayed" &&
        order.minutes >= 15 &&
        order.apiStatus !== "completed" &&
        order.apiStatus !== "cancelled");

    return matchesQuery && matchesFilter;
  });
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(visibleOrders.value.length / pageSize)),
);

const paginatedOrders = computed(() => {
  const safePage = Math.min(currentPage.value, totalPages.value);
  const start = (safePage - 1) * pageSize;
  return visibleOrders.value.slice(start, start + pageSize);
});

function closeOrderMenu() {
  openOrderMenu.value = null;
}

function toggleOrderMenu(orderId) {
  openOrderMenu.value = openOrderMenu.value === orderId ? null : orderId;
}

async function advanceOrderStatus(order) {
  const next = nextApiStatusMap[order.apiStatus];
  if (!next || updatingOrderIds[order.rawId]) return;

  const prevApiStatus = order.apiStatus;
  const prevStatus = order.status;

  updatingOrderIds[order.rawId] = true;
  apiError.value = "";
  order.apiStatus = next.apiStatus;
  order.status = next.label;
  closeOrderMenu();

  try {
    await updateOrderStatus(order.rawId, next.apiStatus);
    await loadDashboard({ silent: true });
  } catch (error) {
    order.apiStatus = prevApiStatus;
    order.status = prevStatus;
    apiError.value = error.message || `Unable to update status for ${order.id}.`;
  } finally {
    delete updatingOrderIds[order.rawId];
  }
}

onMounted(() => {
  document.addEventListener("click", closeOrderMenu);
  loadDashboard();
  pollTimer = window.setInterval(() => loadDashboard({ silent: true }), 15000);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", closeOrderMenu);
  if (pollTimer) window.clearInterval(pollTimer);
});

function statusClass(status) {
  return {
    Ready: "bg-rose-50 text-rose-700 border border-rose-200/60",
    "In Kitchen": "bg-emerald-50 text-emerald-700 border border-emerald-200/60",
    Pending: "bg-amber-50 text-amber-700 border border-amber-200/60",
    Settled: "bg-slate-100 text-slate-600 border border-slate-200/60",
    Cancelled: "bg-rose-50 text-rose-700 border border-rose-200/60",
  }[status] || "bg-slate-100 text-slate-600 border border-slate-200/60";
}

function statusDotClass(status) {
  return {
    Ready: "bg-rose-500",
    "In Kitchen": "bg-emerald-500",
    Pending: "bg-amber-500",
    Settled: "bg-slate-400",
    Cancelled: "bg-rose-500",
  }[status] || "bg-slate-400";
}
</script>

<template>
  <AdminLayout>
    <!-- Page Title & Actions Header -->
    <section class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <span>Operations</span>
          <span>·</span>
          <span class="font-semibold text-emerald-700">{{ serviceLabel }}</span>
        </div>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
          Operations Overview
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          :disabled="loading"
          @click="loadDashboard()"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" />
          Refresh
        </button>
        <DateButton v-model="selectedDate" />
        <ExportButton :orders="visibleOrders" :selected-date="selectedDate" />
        <Neworder @created="loadDashboard()" />
      </div>
    </section>

    <div
      v-if="apiError"
      role="alert"
      class="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
    >
      <span>{{ apiError }}</span>
      <button type="button" class="font-semibold underline" @click="loadDashboard()">Retry</button>
    </div>

    <!-- KPI Statistic Cards -->
    <section class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Shift Statistics">
      <div class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span>{{ isCustomDateSelected ? 'Filtered Orders' : "Today's Orders" }}</span>
          <div class="grid size-8 place-items-center rounded-lg bg-slate-50 text-slate-600">
            <ReceiptText :size="16" />
          </div>
        </div>
        <div class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ totalOrdersCount }}</div>
        <div class="mt-1.5 flex items-center justify-between text-xs text-slate-500">
          <span>{{ pipelineStats.activeTotal }} in pipeline</span>
          <span>{{ kpis.total_menu_items }} menu items</span>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span>Active Tables</span>
          <div class="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <Armchair :size="16" />
          </div>
        </div>
        <div class="mt-1.5 flex items-baseline gap-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {{ kpis.occupied_tables }}<span class="text-base font-medium text-slate-400">/{{ kpis.total_tables }}</span>
        </div>
        <div class="mt-1.5 flex items-center justify-between text-xs text-slate-500">
          <span>{{ tableOccupancyPercent }}% Occupancy</span>
          <span class="font-semibold text-slate-700">{{ kpis.seated_guests }} Guests</span>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span>Available Tables</span>
          <div class="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
            <UtensilsCrossed :size="16" />
          </div>
        </div>
        <div class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ kpis.available_tables }}</div>
        <div class="mt-1.5 flex items-center justify-between text-xs text-slate-500">
          <span>{{ kpis.active_sessions }} Open Sessions</span>
          <span class="font-semibold text-amber-700">{{ kpis.reserved_tables }} Reserved</span>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:shadow-md">
        <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span>{{ isCustomDateSelected ? 'Date Revenue' : "Today's Revenue" }}</span>
          <div class="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <BadgeDollarSign :size="16" />
          </div>
        </div>
        <div class="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">${{ totalRevenueAmount.toFixed(2) }}</div>
        <div class="mt-1.5 flex items-center justify-between text-xs text-slate-500">
          <span>Avg ticket ${{ averageTicketAmount.toFixed(2) }}</span>
          <span class="font-semibold text-emerald-600">{{ kpis.active_staff }} Active Staff</span>
        </div>
      </div>
    </section>

    <!-- Floor Occupancy & Order Pipeline -->
    <section class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
      <!-- Dining Zones -->
      <div class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm lg:col-span-7">
        <div class="mb-3 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Dining Zones Occupancy</h2>
            <p class="text-xs text-slate-500">Real-time floor seating distribution</p>
          </div>
          <span class="text-xs text-slate-500">
            Occupied: <strong class="text-slate-800">{{ kpis.occupied_tables }}/{{ kpis.total_tables }}</strong>
          </span>
        </div>

        <div v-if="diningZones.length" class="space-y-3">
          <div v-for="zone in diningZones" :key="zone.name" class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <div class="font-semibold text-slate-800">
                {{ zone.name }}
                <span class="ml-2 font-normal text-slate-400">{{ zone.details }}</span>
              </div>
              <span class="font-bold text-slate-700">{{ zone.occupancy }}%</span>
            </div>
            <div class="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                class="h-full rounded-full transition-all duration-500"
                :style="{
                  width: `${zone.occupancy}%`,
                  backgroundColor: zone.color,
                }"
              ></div>
            </div>
            <div class="flex items-center justify-between text-[11px] text-slate-400">
              <span>{{ zone.availableLabel }}</span>
              <span>{{ zone.details }}</span>
            </div>
          </div>
        </div>
        <p v-else class="py-8 text-center text-xs text-slate-400">
          No dining zones configured yet.
        </p>

        <div class="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-emerald-500"></span>
            {{ kpis.active_sessions }} active dining session(s)
          </span>
          <router-link to="/admin/tables" class="font-semibold text-emerald-700 hover:text-emerald-800">
            Open Table Layout &rarr;
          </router-link>
        </div>
      </div>

      <!-- Order Pipeline -->
      <div class="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm lg:col-span-5">
        <div class="mb-3 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Kitchen & Bar Pipeline</h2>
            <p class="text-xs text-slate-500">Station progress overview</p>
          </div>
          <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
            {{ pipelineStats.activeTotal }} Active
          </span>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <span class="text-[11px] font-medium text-slate-500">Pending Orders</span>
            <p class="mt-1 text-2xl font-bold text-slate-900">{{ String(pipelineStats.pending).padStart(2, "0") }}</p>
            <span class="text-[10px] text-slate-400">Awaiting kitchen start</span>
          </div>
          <div class="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <span class="text-[11px] font-medium text-slate-500">In Kitchen</span>
            <p class="mt-1 text-2xl font-bold text-slate-900">{{ String(pipelineStats.inKitchen).padStart(2, "0") }}</p>
            <span class="text-[10px] text-slate-400">Currently preparing</span>
          </div>
          <div class="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <span class="text-[11px] font-medium text-slate-500">Ready to Pass</span>
            <p class="mt-1 text-2xl font-bold text-rose-600">{{ String(pipelineStats.ready).padStart(2, "0") }}</p>
            <span class="text-[10px] text-slate-400">Ready for runner pickup</span>
          </div>
          <div class="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <span class="text-[11px] font-medium text-slate-500">Completed Today</span>
            <p class="mt-1 text-2xl font-bold text-slate-900">{{ String(pipelineStats.completedToday).padStart(2, "0") }}</p>
            <span class="text-[10px] text-slate-400">Served & settled</span>
          </div>
        </div>

        <div
          v-if="delayedAlertOrder"
          class="mt-4 flex items-center gap-2.5 rounded-lg border border-amber-200/80 bg-amber-50/60 p-3 text-xs text-amber-900"
        >
          <TriangleAlert class="size-4 shrink-0 text-amber-600" />
          <span>
            Order <strong class="font-semibold text-amber-950">{{ delayedAlertOrder.id }}</strong> ({{ delayedAlertOrder.table }}) has been active for {{ delayedAlertOrder.elapsed }}.
          </span>
        </div>
        <div
          v-else
          class="mt-4 flex items-center gap-2.5 rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3 text-xs text-emerald-900"
        >
          <span>All active kitchen & bar orders are on schedule.</span>
        </div>
      </div>
    </section>

    <!-- Orders Table Card -->
    <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <!-- Table Controls Header -->
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 class="text-base font-bold text-slate-900">Active Floor Orders</h2>
          <p class="text-xs text-slate-500">Real-time table orders and prep countdown</p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div class="relative w-full sm:w-60">
            <Search :size="15" class="absolute left-3 top-2.5 text-slate-400" />
            <input
              v-model="search"
              type="search"
              placeholder="Search orders, tables, items..."
              class="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 transition focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div class="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium text-slate-600">
            <button
              v-for="filter in ['All orders', 'Active', 'Delayed']"
              :key="filter"
              type="button"
              class="rounded-md px-3 py-1 transition"
              :class="
                orderFilter === filter
                  ? 'bg-white font-semibold text-slate-900 shadow-sm'
                  : 'hover:text-slate-900'
              "
              @click="orderFilter = filter; currentPage = 1"
            >
              {{ filter }}
            </button>
          </div>
        </div>
      </div>

      <!-- Responsive Table -->
      <div class="w-full overflow-x-auto">
        <table class="w-full min-w-[760px] text-left text-xs">
          <thead class="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="py-3 pl-5 pr-3">Order ID</th>
              <th class="px-3 py-3">Table</th>
              <th class="px-3 py-3">Party</th>
              <th class="px-3 py-3">Ordered Items</th>
              <th class="px-3 py-3">Elapsed</th>
              <th class="px-3 py-3">Status</th>
              <th class="px-3 py-3 text-right">Total</th>
              <th class="py-3 pl-3 pr-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="order in paginatedOrders"
              :key="order.rawId"
              class="transition hover:bg-slate-50/80"
            >
              <td class="whitespace-nowrap py-3.5 pl-5 pr-3 font-semibold text-emerald-800">
                <router-link :to="`/admin/orders/${order.rawId}`" class="hover:underline">
                  {{ order.id }}
                </router-link>
              </td>
              <td class="whitespace-nowrap px-3 font-medium text-slate-800">
                {{ order.table }}
              </td>
              <td class="whitespace-nowrap px-3 text-slate-500">
                {{ order.party }}
              </td>
              <td class="max-w-[280px] truncate px-3 text-slate-700" :title="order.items">
                {{ order.items }}
              </td>
              <td class="whitespace-nowrap px-3 font-medium">
                <span
                  class="inline-flex items-center gap-1"
                  :class="order.minutes >= 15 && order.apiStatus !== 'completed' ? 'font-bold text-rose-600' : 'text-slate-600'"
                >
                  <Clock3 v-if="order.minutes >= 15 && order.apiStatus !== 'completed'" :size="13" />
                  {{ order.elapsed }}
                </span>
              </td>
              <td class="whitespace-nowrap px-3">
                <span
                  class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="statusClass(order.status)"
                >
                  <span class="size-1.5 rounded-full" :class="statusDotClass(order.status)"></span>
                  {{ order.status }}
                </span>
              </td>
              <td class="whitespace-nowrap px-3 text-right font-bold text-slate-900">
                {{ order.total }}
              </td>
              <td class="whitespace-nowrap py-3.5 pl-3 pr-5 text-right">
                <div class="relative inline-block text-left">
                  <button
                    class="inline-grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    type="button"
                    :aria-label="`More options for ${order.id}`"
                    :aria-expanded="openOrderMenu === order.rawId"
                    :aria-controls="`order-actions-${order.rawId}`"
                    @click.stop="toggleOrderMenu(order.rawId)"
                    @keydown.esc="closeOrderMenu"
                  >
                    <MoreHorizontal :size="16" />
                  </button>
                  <div
                    v-if="openOrderMenu === order.rawId"
                    :id="`order-actions-${order.rawId}`"
                    class="absolute right-0 top-full z-30 mt-1 w-48 rounded-lg border border-slate-200 bg-white p-2 text-left shadow-lg"
                    role="menu"
                    :aria-label="`Actions for ${order.id}`"
                    @click.stop
                  >
                    <p class="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {{ order.id }} · {{ order.status }}
                    </p>
                    <button
                      v-if="nextApiStatusMap[order.apiStatus]"
                      class="w-full rounded-md px-2 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                      type="button"
                      role="menuitem"
                      :disabled="Boolean(updatingOrderIds[order.rawId])"
                      @click="advanceOrderStatus(order)"
                    >
                      Move to {{ nextApiStatusMap[order.apiStatus].label }}
                    </button>
                    <router-link
                      :to="`/admin/orders/${order.rawId}`"
                      class="block w-full rounded-md px-2 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      View order details
                    </router-link>
                  </div>
                </div>
              </td>
            </tr>

            <tr v-if="!loading && visibleOrders.length === 0">
              <td colspan="8" class="py-12 text-center text-slate-400">
                <UtensilsCrossed :size="24" class="mx-auto mb-2 text-slate-300" />
                No orders found.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Table Footer Pagination -->
      <div class="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <span>Showing {{ paginatedOrders.length }} of {{ visibleOrders.length }} orders</span>
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="grid size-7 place-items-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            :disabled="currentPage <= 1"
            @click="currentPage -= 1"
          >
            <ChevronLeft :size="14" />
          </button>
          <span class="grid h-7 min-w-7 place-items-center rounded-md bg-emerald-800 px-2 font-bold text-white">
            {{ Math.min(currentPage, totalPages) }}
          </span>
          <button
            type="button"
            class="grid size-7 place-items-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            :disabled="currentPage >= totalPages"
            @click="currentPage += 1"
          >
            <ChevronRight :size="14" />
          </button>
        </div>
      </div>
    </section>
  </AdminLayout>
</template>
