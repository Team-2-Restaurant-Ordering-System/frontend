<script setup>
import tiftoLogo from '../assets/brand/tifto-logo.png'

defineProps({
  subtitle: { type: String, default: '' },
  tone: { type: String, default: 'light' }, // 'light' | 'dark'
  compact: { type: Boolean, default: false },
})
</script>

<template>
  <div class="inline-flex min-w-0 items-center gap-2.5">
    <div
      class="flex shrink-0 items-center justify-center overflow-hidden"
      :class="tone === 'dark' ? 'rounded-xl bg-[#FAF7EE] px-2.5 py-1 shadow-xs' : ''"
    >
      <img
        :src="tiftoLogo"
        alt="Tifto"
        class="w-auto select-none object-contain"
        :class="
          tone === 'dark'
            ? (compact ? 'h-5' : 'h-6')
            : (compact ? 'h-7' : 'h-7 sm:h-8')
        "
      />
    </div>
    <span
      v-if="subtitle"
      class="truncate text-[10px] font-bold uppercase tracking-[0.14em]"
      :class="[
        tone === 'dark'
          ? 'text-[#F2C94C]'
          : 'border-l border-[#DFD7C1] pl-2.5 text-[#5A6B62]',
        compact ? 'hidden sm:inline-block' : 'inline-block',
      ]"
    >
      {{ subtitle }}
    </span>
  </div>
</template>
