<script setup>
import { ref, watch } from 'vue'
import { generateQrSvgMarkup } from '../utils/qrCode.js'

const props = defineProps({
  value: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    default: 192,
  },
  label: {
    type: String,
    default: 'Table QR Code',
  },
})

const svgMarkup = ref('')
const failed = ref(false)

watch(
  [() => props.value, () => props.size],
  async ([text, size]) => {
    const clean = String(text || '').trim()
    if (!clean) {
      svgMarkup.value = ''
      return
    }
    try {
      failed.value = false
      svgMarkup.value = await generateQrSvgMarkup(clean, size)
    } catch {
      failed.value = true
      svgMarkup.value = ''
    }
  },
  { immediate: true }
)
</script>

<template>
  <div
    class="inline-flex items-center justify-center overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.06)]"
    role="img"
    :aria-label="label"
  >
    <div
      v-if="svgMarkup && !failed"
      class="leading-none [&>svg]:block [&>svg]:h-auto [&>svg]:max-w-full"
      :style="{ width: `${size}px`, height: `${size}px` }"
      v-html="svgMarkup"
    />
    <div
      v-else
      class="grid place-items-center text-center text-[11px] font-medium text-slate-500"
      :style="{ width: `${size}px`, height: `${size}px` }"
    >
      Generating QR...
    </div>
  </div>
</template>
