<script setup>
import { RouterLink } from 'vue-router'
import { ChefHat } from '@lucide/vue'

defineProps({
  to: { type: String, required: true },
})
</script>

<template>
  <RouterLink :to="to" class="flex items-center gap-2.5 text-[#1D4D3E] no-underline">
    <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C] shadow-sm">
      <ChefHat :size="18" />
    </span>
    <span class="min-w-0">
      <span class="block truncate font-display text-sm font-extrabold leading-tight text-[#1D4D3E]">RestaurantOS</span>
      <span class="block text-[10px] font-semibold uppercase tracking-wider text-[#6B7A72]">Kitchen Portal</span>
    </span>
    <span class="ml-auto rounded-md bg-[#F2C94C]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#1D4D3E]">v2.4</span>
  </RouterLink>
</template>
