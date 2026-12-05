<script setup>
import { Hexagon, Plus, Send } from '@lucide/vue'

defineProps({
  badge: { type: String, required: true },
  heading: { type: String, required: true },
  description: { type: String, required: true },
  steps: { type: Array, required: true },
  activeStep: { type: Number, default: 1 },
})
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-white p-4 font-['Plus_Jakarta_Sans',sans-serif]">
    <div class="grid w-full max-w-5xl rounded-3xl bg-white p-3 shadow-[0_10px_60px_rgba(15,23,42,0.1)] md:grid-cols-2">
      <aside class="hidden min-h-[620px] flex-col justify-between rounded-2xl bg-[radial-gradient(circle_at_20%_20%,#2a5a3a,#16301f_70%)] p-8 text-white md:flex">
        <div class="flex items-center gap-2 font-bold"><span class="relative grid place-items-center">
            <Hexagon :size="20" />
            <Plus :size="10" :stroke-width="3" class="absolute" />
          </span>
          CulinaryOS</div>
        <div>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs">{{ badge }} <Send :size="12" class="text-lime-400" /></span>
          <h2 class="mt-3 text-3xl font-bold">{{ heading }}</h2>
          <p class="mt-1 text-sm text-white/75">{{ description }}</p>
          <ol class="mt-6 grid grid-cols-3 gap-2">
            <li
              v-for="(text, i) in steps"
              :key="text"
              class="flex min-h-28 flex-col justify-between gap-4 rounded-xl p-3 text-xs"
              :class="i + 1 === activeStep ? 'bg-white text-slate-900' : 'border border-white/15 bg-white/10 text-white/80'"
            >
              <span class="grid size-5 place-items-center rounded-full" :class="i + 1 === activeStep ? 'bg-[#1a3625] text-white' : 'bg-white/20'">{{ i + 1 }}</span>
              {{ text }}
            </li>
          </ol>
        </div>
      </aside>
      <section class="flex flex-col justify-center px-4 py-8 sm:px-10">
        <div class="mx-auto w-full max-w-sm"><slot /></div>
      </section>
    </div>
  </div>
</template>
