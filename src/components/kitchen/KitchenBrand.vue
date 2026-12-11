<script setup>
import { RouterLink } from 'vue-router'
import { ChefHat } from '@lucide/vue'

defineProps({
  to: { type: String, required: true },
})
</script>

<template>
  <RouterLink :to="to" class="flex items-center gap-2.5 text-slate-900 no-underline">
    <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-800 text-white shadow-sm">
      <ChefHat :size="18" />
    </span>
    <span class="min-w-0">
      <span class="block truncate text-sm font-bold leading-tight text-slate-900">RestaurantOS</span>
      <span class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Kitchen Portal</span>
    </span>
    <span class="ml-auto rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">v2.4</span>
  </RouterLink>
</template>
