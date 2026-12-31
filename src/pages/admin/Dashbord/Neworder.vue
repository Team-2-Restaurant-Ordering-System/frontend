<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { Plus, Trash2, X } from "@lucide/vue";
import { fetchDiningSessions } from "../../../services/diningSession.js";
import { fetchMenuItems } from "../../../services/menuItem.js";
import { createOrder } from "../../../services/order.js";

const emit = defineEmits(["created"]);

const isOpen = ref(false);
const loadingOptions = ref(false);
const submitting = ref(false);
const errorMessage = ref("");

const sessions = ref([]);
const menuItems = ref([]);

const sessionId = ref("");
const orderType = ref("dine_in");
const note = ref("");
const selectedMenuItemId = ref("");
const lines = ref([]);

const availableMenuItems = computed(() =>
  menuItems.value.filter((item) => item.status !== "unavailable"),
);

const totalAmount = computed(() =>
  lines.value.reduce((sum, line) => sum + Number(line.price || 0) * line.quantity, 0),
);

async function loadOptions() {
  loadingOptions.value = true;
  errorMessage.value = "";
  try {
    const [sessionRes, itemRes] = await Promise.all([
      fetchDiningSessions({ status: "active" }),
      fetchMenuItems({ per_page: 100 }),
    ]);
    const rawSessions = Array.isArray(sessionRes?.data)
      ? sessionRes.data
      : Array.isArray(sessionRes)
        ? sessionRes
        : [];
    sessions.value = rawSessions;

    const rawItems = Array.isArray(itemRes?.data)
      ? itemRes.data
      : Array.isArray(itemRes?.data?.data)
        ? itemRes.data.data
        : [];
    menuItems.value = rawItems;
  } catch (error) {
    errorMessage.value = error.message || "Unable to load active sessions and menu items.";
  } finally {
    loadingOptions.value = false;
  }
}

function openModal() {
  isOpen.value = true;
  sessionId.value = "";
  orderType.value = "dine_in";
  note.value = "";
  selectedMenuItemId.value = "";
  lines.value = [];
  errorMessage.value = "";
  loadOptions();
}

function addLine() {
  const dish = availableMenuItems.value.find(
    (item) => String(item.id) === String(selectedMenuItemId.value),
  );
  if (!dish) return;
  const existing = lines.value.find((line) => line.menu_item_id === dish.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    lines.value.push({
      menu_item_id: dish.id,
      name: dish.name,
      price: Number(dish.price || 0),
      quantity: 1,
    });
  }
  selectedMenuItemId.value = "";
  errorMessage.value = "";
}

function removeLine(menuItemId) {
  lines.value = lines.value.filter((line) => line.menu_item_id !== menuItemId);
}

watch(orderType, (value) => {
  if (value !== "dine_in") {
    sessionId.value = "";
  }
});

async function submitOrder() {
  errorMessage.value = "";
  if (lines.value.length === 0) {
    errorMessage.value = "Add at least one menu item.";
    return;
  }
  if (orderType.value === "dine_in" && !sessionId.value) {
    errorMessage.value = "Select an active dining session for dine-in orders, or choose Takeaway.";
    return;
  }

  submitting.value = true;
  try {
    await createOrder({
      session_id: sessionId.value ? Number(sessionId.value) : null,
      order_type: orderType.value,
      note: note.value.trim() || null,
      items: lines.value.map((line) => ({
        menu_item_id: line.menu_item_id,
        quantity: Number(line.quantity),
      })),
    });
    isOpen.value = false;
    emit("created");
  } catch (error) {
    errorMessage.value = error.message || "Failed to create order.";
  } finally {
    submitting.value = false;
  }
}

onMounted(() => {
  if (localStorage.getItem("token")) {
    loadOptions();
  }
});
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900"
    @click="openModal"
  >
    <Plus :size="15" />
    New Order
  </button>

  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4"
    @click.self="isOpen = false"
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-order-title"
      class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
    >
      <div class="mb-5 flex items-start justify-between">
        <div>
          <h2 id="new-order-title" class="text-lg font-bold text-slate-900">Create new order</h2>
          <p class="mt-1 text-sm text-slate-500">Select an active table session and menu items.</p>
        </div>
        <button
          type="button"
          class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close new order form"
          @click="isOpen = false"
        >
          <X :size="18" />
        </button>
      </div>

      <form class="space-y-4" @submit.prevent="submitOrder">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block text-sm font-medium text-slate-700">
            Order type
            <select
              v-model="orderType"
              class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
            >
              <option value="dine_in">Dine-in</option>
              <option value="takeaway">Takeaway</option>
              <option value="delivery">Delivery</option>
            </select>
          </label>

          <label v-if="orderType === 'dine_in'" class="block text-sm font-medium text-slate-700">
            Dining session
            <select
              v-model="sessionId"
              :disabled="loadingOptions"
              class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 disabled:opacity-50"
            >
              <option value="" disabled>Select open table session</option>
              <option v-for="s in sessions" :key="s.id" :value="s.id">
                {{ s.table?.table_number || `Table #${s.table_id}` }} · {{ s.guest_name || s.session_code }} ({{ s.guest_count }} guests)
              </option>
            </select>
          </label>
        </div>

        <div class="flex items-end gap-2">
          <label class="block flex-1 text-sm font-medium text-slate-700">
            Add dish
            <select
              v-model="selectedMenuItemId"
              :disabled="loadingOptions"
              class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 disabled:opacity-50"
            >
              <option value="" disabled>Choose menu item</option>
              <option v-for="dish in availableMenuItems" :key="dish.id" :value="dish.id">
                {{ dish.name }} (${{ Number(dish.price || 0).toFixed(2) }})
              </option>
            </select>
          </label>
          <button
            type="button"
            class="h-10 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            @click="addLine"
          >
            Add
          </button>
        </div>

        <div v-if="lines.length" class="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div v-for="line in lines" :key="line.menu_item_id" class="flex items-center justify-between gap-2 text-xs">
            <span class="min-w-0 flex-1 truncate font-semibold text-slate-800">{{ line.name }}</span>
            <input
              v-model.number="line.quantity"
              type="number"
              min="1"
              max="100"
              aria-label="Item quantity"
              class="w-16 rounded border border-slate-200 bg-white px-2 py-1 text-center"
            />
            <span class="w-16 text-right font-bold text-slate-700">
              ${{ (line.price * line.quantity).toFixed(2) }}
            </span>
            <button type="button" class="text-rose-500 hover:text-rose-700" aria-label="Remove item" @click="removeLine(line.menu_item_id)">
              <Trash2 :size="14" />
            </button>
          </div>
          <div class="flex justify-between border-t border-slate-200 pt-2 text-xs font-bold text-slate-900">
            <span>Estimated total</span>
            <span>${{ totalAmount.toFixed(2) }}</span>
          </div>
        </div>

        <label class="block text-sm font-medium text-slate-700">
          Kitchen note (optional)
          <textarea
            v-model.trim="note"
            rows="2"
            placeholder="Allergies or preparation note"
            class="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          ></textarea>
        </label>

        <p v-if="errorMessage" role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {{ errorMessage }}
        </p>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            class="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            @click="isOpen = false"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="submitting || loadingOptions"
            class="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            {{ submitting ? 'Creating…' : 'Create order' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>
