<script setup>
import { RouterLink } from 'vue-router'
import { ChefHat } from '@lucide/vue'

defineProps({
  to: { type: String, required: true },
})
</script>

<template>
  <RouterLink :to="to" class="kitchen-brand" aria-label="CulinaryOS kitchen portal">
    <span class="kitchen-brand-mark"><ChefHat :size="21" /></span>
    <span class="kitchen-brand-copy">
      <span class="kitchen-brand-name">CulinaryOS <small>v2.4</small></span>
      <span class="kitchen-brand-subtitle">KITCHEN PORTAL</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.kitchen-brand{display:flex;align-items:center;gap:12px;margin-bottom:27px;padding:0 3px;color:#17231d;text-decoration:none}
.kitchen-brand-mark{display:grid;width:44px;height:44px;flex:0 0 auto;place-items:center;border-radius:10px;background:#06291b;color:#fff}
.kitchen-brand-copy{display:grid;gap:3px}
.kitchen-brand-name{color:#17231d;font-size:15px;font-weight:750;letter-spacing:-.3px;white-space:nowrap}
.kitchen-brand-name small{margin-left:4px;border-radius:4px;background:#e6f5eb;padding:2px 4px;color:#217341;font-size:9px;font-weight:700;letter-spacing:0}
.kitchen-brand-subtitle{color:#87918b;font-size:10px;font-weight:600;letter-spacing:.04em}
@media(max-width:700px){.kitchen-brand{justify-content:center;margin-bottom:22px;padding:0}.kitchen-brand-mark{width:38px;height:38px}.kitchen-brand-copy{display:none}}
</style>
