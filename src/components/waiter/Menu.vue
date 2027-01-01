<script setup>
import { computed, onMounted, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { RefreshCw, Search } from '@lucide/vue'
import { useMenuStore } from '../../composables/useMenuStore'
import { useAuth } from '../../composables/useAuth'

const menuStore = useMenuStore()
const { hasAnyPermission } = useAuth()
const search = ref('')
const categoryId = ref('all')

const canToggleAvailability = computed(() =>
  hasAnyPermission('manage_menu', 'manage_kitchen'),
)

const categories = computed(() => [{ id: 'all', name: 'All items' }, ...menuStore.state.categories])
const items = computed(() => menuStore.state.items.filter((item) => {
  const matchesCategory = categoryId.value === 'all' || String(item.categoryId) === String(categoryId.value)
  const matchesSearch = !search.value || `${item.name} ${item.description}`.toLowerCase().includes(search.value.toLowerCase())
  return matchesCategory && matchesSearch
}))

onMounted(() => {
  menuStore.refresh()
})
</script>

<template>
  <WaiterLayout section="Operations" title="Menu">
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Waiter Operations</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Menu</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Check live dish prices and kitchen availability.</p>
      </div>
      <button
        type="button"
        class="btn-3d-secondary inline-flex items-center gap-1.5 self-start rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
        :disabled="menuStore.loading.value"
        @click="menuStore.refresh()"
      >
        <RefreshCw :size="14" :class="menuStore.loading.value ? 'animate-spin' : ''" /> Refresh
      </button>
    </div>

    <div v-if="menuStore.error.value" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
      {{ menuStore.error.value }}
    </div>

    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex gap-2 overflow-x-auto">
        <button
          v-for="category in categories"
          :key="category.id"
          type="button"
          class="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
          :class="String(categoryId) === String(category.id) ? 'bg-emerald-800 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
          @click="categoryId = category.id"
        >
          {{ category.name }}
        </button>
      </div>
      <label class="relative">
        <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          v-model="search"
          type="search"
          placeholder="Search menu..."
          class="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-emerald-700 sm:w-60"
        />
      </label>
    </div>

    <p v-if="menuStore.loading.value && !menuStore.state.items.length" class="py-12 text-center text-sm text-slate-500">Loading menu items…</p>

    <section v-else-if="items.length" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <article v-for="item in items" :key="item.id" class="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="truncate text-base font-bold text-slate-900">{{ item.name }}</h2>
            <p class="mt-1 line-clamp-2 min-h-9 text-xs leading-relaxed text-slate-500">{{ item.description || 'No description' }}</p>
          </div>
          <span class="shrink-0 text-base font-bold text-emerald-800">${{ Number(item.price).toFixed(2) }}</span>
        </div>
        <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold" :class="item.available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
            {{ item.available ? 'Available' : 'Unavailable' }}
          </span>
          <button
            v-if="canToggleAvailability"
            type="button"
            class="btn-3d-secondary rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700"
            @click="menuStore.toggleAvailability(item.id)"
          >
            {{ item.available ? 'Mark unavailable' : 'Mark available' }}
          </button>
        </div>
      </article>
    </section>

    <p v-else class="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
      No menu items found.
    </p>
  </WaiterLayout>
</template>
