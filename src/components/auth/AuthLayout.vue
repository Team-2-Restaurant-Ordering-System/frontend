<script setup>
import { ArrowLeft, Sparkles, UtensilsCrossed } from '@lucide/vue'

defineProps({
  badge: { type: String, required: true },
  heading: { type: String, required: true },
  description: { type: String, required: true },
  steps: { type: Array, required: true },
  activeStep: { type: Number, default: 1 },
})
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-slate-50 p-4 font-sans text-slate-800 antialiased">
    <div class="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-3 shadow-xl shadow-slate-200/60 md:grid-cols-2">
      <!-- Left Brand Panel -->
      <aside class="hidden min-h-[600px] flex-col justify-between rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 p-8 text-white md:flex">
        <div class="flex items-center justify-between">
          <router-link to="/home" class="flex items-center gap-2.5">
            <div class="grid size-9 place-items-center rounded-xl bg-emerald-700 text-white shadow-sm ring-1 ring-white/15">
              <UtensilsCrossed :size="18" />
            </div>
            <div class="leading-tight">
              <span class="block text-base font-bold tracking-tight text-white">RestaurantOS</span>
              <span class="block text-[10px] font-semibold uppercase tracking-wider text-emerald-300">Operations Suite</span>
            </div>
          </router-link>

          <span class="rounded-full border border-emerald-400/25 bg-emerald-800/50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
            v2.4 Live
          </span>
        </div>

        <div>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-emerald-100">
            <Sparkles :size="12" class="text-emerald-300" />
            {{ badge }}
          </span>
          <h2 class="mt-3 text-3xl font-bold tracking-tight text-white">{{ heading }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-emerald-100/75">{{ description }}</p>

          <ol class="mt-6 grid grid-cols-3 gap-2.5">
            <li
              v-for="(text, i) in steps"
              :key="text"
              class="flex min-h-28 flex-col justify-between gap-4 rounded-xl p-3 text-xs transition"
              :class="
                i + 1 === activeStep
                  ? 'bg-white font-medium text-slate-900 shadow-sm'
                  : 'border border-white/15 bg-white/10 text-white/80'
              "
            >
              <span
                class="grid size-6 place-items-center rounded-full text-[11px] font-bold"
                :class="i + 1 === activeStep ? 'bg-emerald-800 text-white' : 'bg-white/20 text-white'"
              >
                {{ i + 1 }}
              </span>
              <span class="leading-snug">{{ text }}</span>
            </li>
          </ol>
        </div>
      </aside>

      <!-- Right Form Panel -->
      <section class="flex flex-col justify-between px-4 py-6 sm:px-10 sm:py-8">
        <div class="flex items-center justify-between">
          <router-link
            to="/home"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-800"
          >
            <ArrowLeft :size="14" />
            Customer Menu
          </router-link>
          <span class="text-xs font-bold text-emerald-800 md:hidden">RestaurantOS</span>
        </div>

        <div class="mx-auto my-auto w-full max-w-sm py-6">
          <slot />
        </div>

        <p class="text-center text-[11px] text-slate-400">
          RestaurantOS · Floor, Kitchen, Cashier &amp; Admin Portal
        </p>
      </section>
    </div>
  </div>
</template>
