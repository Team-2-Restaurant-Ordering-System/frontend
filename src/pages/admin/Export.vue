<script setup>
import { Download } from "@lucide/vue";

const props = defineProps({
  orders: {
    type: Array,
    required: true,
  },
  selectedDate: {
    type: String,
    default: "",
  },
});

function exportOrders() {
  const rows = [
    ["Order ID", "Table", "Party", "Items", "Elapsed", "Status", "Total"],
    ...props.orders.map((order) => [
      order.id,
      order.table,
      order.party,
      order.items,
      order.elapsed,
      order.status,
      order.total,
    ]),
  ];
  const csv = rows
    .map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
    )
    .join("\r\n");
  const file = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `orders-${props.selectedDate || "today"}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
    @click="exportOrders"
  >
    <Download :size="14" class="text-slate-500" />
    Export
  </button>
</template>