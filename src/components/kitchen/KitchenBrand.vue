<script setup>
import { RouterLink } from 'vue-router'
import BrandLogo from '../BrandLogo.vue'

defineProps({
  to: { type: String, required: true },
})
</script>

<template>
  <RouterLink :to="to" class="flex min-w-0 flex-1 items-center gap-2 text-[#1D4D3E] no-underline">
    <BrandLogo compact subtitle="Kitchen" />
    <span class="ml-auto shrink-0 rounded-md bg-[#F2C94C]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#1D4D3E]">v2.4</span>
  </RouterLink>
</template>
