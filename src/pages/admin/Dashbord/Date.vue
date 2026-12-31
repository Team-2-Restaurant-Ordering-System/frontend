<script setup>
import { computed, ref } from "vue";
import { CalendarDays } from "@lucide/vue";

const props = defineProps({
  modelValue: {
    type: String,
    default: "",
  },
});
const emit = defineEmits(["update:modelValue"]);
const datePicker = ref(null);

const dateButtonLabel = computed(() => {
  if (!props.modelValue) {
    const formattedToday = new Date().toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    return `Today, ${formattedToday}`;
  }

  const [year, month, day] = props.modelValue.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  const isToday =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  const formattedDate = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(isToday ? {} : { year: "numeric" }),
  });

  return isToday ? `Today, ${formattedDate}` : formattedDate;
});

function openDatePicker() {
  const input = datePicker.value;
  if (!input) return;

  if (typeof input.showPicker === "function") {
    input.showPicker();
  } else {
    input.click();
  }
}
</script>

<template>
  <div class="relative">
    <button
      type="button"
      class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
      @click="openDatePicker"
    >
      <CalendarDays :size="14" class="text-slate-500" />
      {{ dateButtonLabel }}
    </button>
    <input
      ref="datePicker"
      type="date"
      class="sr-only"
      tabindex="-1"
      aria-label="Choose dashboard date"
      :value="modelValue"
      @change="emit('update:modelValue', $event.target.value)"
    />
  </div>
</template>