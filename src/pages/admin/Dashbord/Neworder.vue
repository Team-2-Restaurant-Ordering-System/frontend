<script setup>
import { ref } from "vue";
import { Plus, X } from "@lucide/vue";

const emit = defineEmits(["create"]);

const isOpen = ref(false);
const table = ref("");
const guests = ref(2);
const items = ref("");
const total = ref(0);

function submitOrder() {
  emit("create", {
    table: table.value,
    guests: guests.value,
    items: items.value,
    total: total.value,
  });

  table.value = "";
  guests.value = 2;
  items.value = "";
  total.value = 0;
  isOpen.value = false;
}
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900"
    @click="isOpen = true"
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
          <p class="mt-1 text-sm text-slate-500">Add the table and order details.</p>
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
        <label class="block text-sm font-medium text-slate-700">
          Table / area
          <input
            v-model.trim="table"
            type="text"
            required
            placeholder="e.g. T-01 Main"
            class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </label>

        <label class="block text-sm font-medium text-slate-700">
          Guests
          <input
            v-model.number="guests"
            type="number"
            min="1"
            required
            class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </label>

        <label class="block text-sm font-medium text-slate-700">
          Ordered items
          <textarea
            v-model.trim="items"
            required
            rows="3"
            placeholder="e.g. Margherita Pizza x1"
            class="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          ></textarea>
        </label>

        <label class="block text-sm font-medium text-slate-700">
          Total
          <input
            v-model.number="total"
            type="number"
            min="0"
            step="0.01"
            required
            class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </label>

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
            class="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900"
          >
            Create order
          </button>
        </div>
      </form>
    </section>
  </div>
</template>