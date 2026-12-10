<script setup>
import { computed, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { useMenuStore } from '../../composables/useMenuStore'
import { Search } from '@lucide/vue'

const menuStore = useMenuStore()
const search = ref('')
const categoryId = ref('all')
const categories = computed(() => [{ id: 'all', name: 'All items' }, ...menuStore.state.categories])
const items = computed(() => menuStore.state.items.filter((item) => {
  const matchesCategory = categoryId.value === 'all' || item.categoryId === categoryId.value
  const matchesSearch = !search.value || `${item.name} ${item.description}`.toLowerCase().includes(search.value.toLowerCase())
  return matchesCategory && matchesSearch
}))
</script>

<template>
  <WaiterLayout>
    <div class="mb-5"><p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Waiter operations</p><h1 class="mt-1 text-2xl font-bold text-slate-900">Menu</h1></div>
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex gap-2 overflow-x-auto"><button v-for="category in categories" :key="category.id" type="button" class="shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold" :class="categoryId === category.id ? 'bg-emerald-950 text-white' : 'bg-slate-100 text-slate-600'" @click="categoryId = category.id">{{ category.name }}</button></div>
      <label class="relative"><Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input v-model="search" type="search" placeholder="Search menu" class="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none sm:w-56" /></label>
    </div>
    <section class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <article v-for="item in items" :key="item.id" class="rounded-xl border border-slate-200 bg-white p-4">
        <div class="flex items-start justify-between gap-3"><div class="min-w-0"><h2 class="truncate text-sm font-bold text-slate-900">{{ item.name }}</h2><p class="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-slate-500">{{ item.description || 'No description' }}</p></div><span class="shrink-0 text-sm font-bold text-slate-900">${{ Number(item.price).toFixed(2) }}</span></div>
        <div class="mt-3 flex items-center justify-between border-t border-slate-100 pt-3"><span class="rounded-full px-2 py-1 text-[9px] font-semibold" :class="item.available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">{{ item.available ? 'Available' : 'Unavailable' }}</span><button type="button" class="text-[10px] font-semibold text-emerald-700" @click="menuStore.toggleAvailability(item.id)">{{ item.available ? 'Mark unavailable' : 'Mark available' }}</button></div>
      </article>
    </section>
  </WaiterLayout>
</template>