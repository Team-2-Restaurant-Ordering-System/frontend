<script setup>
import { ArrowLeft, ChefHat, Sparkles, UtensilsCrossed } from '@lucide/vue'
import steakHeroImg from '../../assets/menu/steak.png'
import pastaHeroImg from '../../assets/menu/pasta.png'
import saladHeroImg from '../../assets/menu/salad.png'

defineProps({
  badge: { type: String, required: true },
  heading: { type: String, required: true },
  description: { type: String, required: true },
  steps: { type: Array, required: true },
  activeStep: { type: Number, default: 1 },
})
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-[#EFEAD8] p-4 font-sans text-[#1D3B30] antialiased sm:p-6">
    <div class="grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-[#DFD7C1] bg-[#FAF7EE] p-3 shadow-[0_24px_60px_-20px_rgba(29,77,62,0.18)] md:grid-cols-2">
      <!-- Left Visual Culinary Brand Panel -->
      <aside class="relative hidden min-h-[640px] flex-col justify-between overflow-hidden rounded-[24px] bg-gradient-to-br from-[#13382D] via-[#1D4D3E] to-[#153C30] p-7 text-[#FAF7EE] md:flex">
        <div class="pointer-events-none absolute -right-14 -top-14 size-60 rounded-full bg-[#F2C94C]/12 blur-2xl"></div>
        <div class="pointer-events-none absolute -bottom-16 -left-16 size-56 rounded-full bg-emerald-300/10 blur-3xl"></div>

        <!-- Top Header -->
        <div class="relative z-10 flex items-center justify-between">
          <router-link to="/home" class="flex items-center gap-2.5">
            <div class="grid size-9 place-items-center rounded-xl bg-[#F2C94C] text-[#1D4D3E] shadow-sm">
              <UtensilsCrossed :size="18" />
            </div>
            <div class="leading-tight">
              <span class="block font-display text-base font-extrabold tracking-tight text-white">RestaurantOS</span>
              <span class="block text-[10px] font-semibold uppercase tracking-wider text-[#F2C94C]">Operations Suite</span>
            </div>
          </router-link>

          <span class="rounded-full border border-[#F2C94C]/35 bg-[#F2C94C]/15 px-3 py-1 text-[11px] font-bold text-[#F2C94C]">
            v2.4 Live
          </span>
        </div>

        <!-- Editorial Dish Image Showcase -->
        <div class="relative z-10 my-5 rounded-3xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-md">
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-[#F2C94C] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1D4D3E]">
                <ChefHat :size="11" /> Live Kitchen &amp; Floor
              </span>
              <p class="mt-2 font-display text-base font-bold leading-snug text-white">
                Syncing QR tables, kitchen tickets &amp; billing in real time.
              </p>
              <div class="mt-3 flex items-center gap-2">
                <div class="flex -space-x-2">
                  <img :src="pastaHeroImg" alt="Pasta dish" class="size-8 rounded-full border-2 border-[#1D4D3E] bg-[#FAF7EE] object-contain p-0.5" />
                  <img :src="saladHeroImg" alt="Fresh salad" class="size-8 rounded-full border-2 border-[#1D4D3E] bg-[#FAF7EE] object-contain p-0.5" />
                </div>
                <span class="text-[11px] font-medium text-[#EFEAD8]/80">Table-to-pass service</span>
              </div>
            </div>

            <div class="relative shrink-0">
              <div class="grid size-28 place-items-center rounded-full bg-[#F2C94C] p-2 shadow-lg">
                <img
                  :src="steakHeroImg"
                  alt="Signature chef dish"
                  class="size-24 object-contain drop-shadow-[0_10px_14px_rgba(29,77,62,0.32)]"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Heading & 3-Step Flow -->
        <div class="relative z-10">
          <span class="inline-flex items-center gap-1.5 rounded-full border border-[#F2C94C]/35 bg-[#F2C94C]/15 px-3 py-1 text-xs font-semibold text-[#F2C94C]">
            <Sparkles :size="12" class="text-[#F2C94C]" />
            {{ badge }}
          </span>
          <h2 class="mt-3 font-display text-[28px] font-extrabold leading-[1.15] tracking-tight text-white">{{ heading }}</h2>
          <p class="mt-2 text-xs leading-relaxed text-[#EFEAD8]/80 sm:text-sm">{{ description }}</p>

          <ol class="mt-5 grid grid-cols-3 gap-2.5">
            <li
              v-for="(text, i) in steps"
              :key="text"
              class="flex min-h-24 flex-col justify-between gap-3 rounded-xl p-3 text-xs transition"
              :class="
                i + 1 === activeStep
                  ? 'bg-[#F2C94C] font-semibold text-[#1D4D3E] shadow-sm'
                  : 'border border-white/15 bg-white/10 text-white/85'
              "
            >
              <span
                class="grid size-6 place-items-center rounded-full text-[11px] font-bold"
                :class="i + 1 === activeStep ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'bg-white/20 text-white'"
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
            class="inline-flex items-center gap-1.5 rounded-full border border-[#DFD7C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4D3E] transition hover:bg-[#EFEAD8]"
          >
            <ArrowLeft :size="14" />
            Customer Menu
          </router-link>
          <span class="inline-flex items-center gap-1.5 font-display text-xs font-extrabold text-[#1D4D3E] md:hidden">
            <UtensilsCrossed :size="13" /> RestaurantOS
          </span>
        </div>

        <!-- Mobile Culinary Banner -->
        <div class="mt-4 flex items-center gap-3 rounded-2xl bg-[#1D4D3E] p-3 text-[#FAF7EE] md:hidden">
          <div class="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F2C94C] p-1">
            <img :src="steakHeroImg" alt="RestaurantOS dish" class="size-10 object-contain" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-display text-xs font-bold text-[#F2C94C]">{{ badge }}</p>
            <p class="truncate text-[11px] text-[#EFEAD8]/85">{{ heading }}</p>
          </div>
        </div>

        <div class="mx-auto my-auto w-full max-w-sm py-6">
          <slot />
        </div>

        <p class="text-center text-[11px] font-medium text-[#6B7A72]">
          RestaurantOS · Floor, Kitchen, Cashier &amp; Admin Portal
        </p>
      </section>
    </div>
  </div>
</template>
