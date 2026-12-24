<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { AlertCircle, Check, Plus, Search, Undo2 } from '@lucide/vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
<<<<<<< Updated upstream
=======
import {
  fetchMenuItems,
  createMenuItem,
  updateMenuItemAvailability,
} from '../../services/menuItem.js'
import { fetchCategories } from '../../services/category.js'
>>>>>>> Stashed changes

const storageKey = 'culinaryos.kitchen.86-list'
const initialItems = [
  { id: 1, name: 'Wild Mushroom Risotto', category: 'Entrées', reason: 'Out of ingredients', status: '86', updatedAt: '2026-12-05T13:40:00' },
  { id: 2, name: 'Pan-Seared Salmon', category: 'Entrées', reason: 'Supplier delivery delay', status: '86', updatedAt: '2026-12-05T13:25:00' },
  { id: 3, name: 'Dark Chocolate Fondant', category: 'Desserts', reason: 'Temporarily unavailable', status: '86', updatedAt: '2026-12-05T12:55:00' },
  { id: 4, name: 'Seasonal Berry Tart', category: 'Desserts', reason: 'Sold out', status: '86', updatedAt: '2026-12-05T12:10:00' },
  { id: 5, name: 'Charred Broccolini', category: 'Sides', reason: 'Restocked', status: 'Available', updatedAt: '2026-12-05T11:45:00' },
]

const items = ref([...initialItems])
const searchQuery = ref('')
const activeFilter = ref('All')
const itemName = ref('')
const itemCategory = ref('Entrées')
const itemReason = ref('')
const formError = ref('')
const storageError = ref('')
const savedNotice = ref('')

const filters = ['All', '86 List', 'Available']
const unavailableCount = computed(() => items.value.filter((item) => item.status === '86').length)
const filteredItems = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return items.value.filter((item) => {
    const matchesStatus = activeFilter.value === 'All'
      || (activeFilter.value === '86 List' ? item.status === '86' : item.status === 'Available')
    const matchesSearch = !query || [item.name, item.category, item.reason].some((value) => value.toLowerCase().includes(query))
    return matchesStatus && matchesSearch
  })
})

function loadItems() {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return [...initialItems]
    const stored = JSON.parse(raw)
    if (!Array.isArray(stored)) throw new TypeError('Saved 86 list must be an array.')
    return stored.filter((item) => item
      && Number.isInteger(item.id)
      && typeof item.name === 'string'
      && typeof item.category === 'string'
      && typeof item.reason === 'string'
      && ['86', 'Available'].includes(item.status)
      && typeof item.updatedAt === 'string')
  } catch (error) {
    console.error('Unable to load kitchen 86 list:', error)
    storageError.value = 'The saved 86 List could not be loaded. Default list is shown.'
    return [...initialItems]
  }
}

function persistItems() {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items.value))
    storageError.value = ''
    savedNotice.value = '86 List updated.'
    window.setTimeout(() => { savedNotice.value = '' }, 2200)
  } catch (error) {
    console.error('Unable to save kitchen 86 list:', error)
    storageError.value = 'Changes could not be saved in this browser.'
  }
}

function addItem() {
  formError.value = ''
  const name = itemName.value.trim()
  if (!name) {
    formError.value = 'Enter a menu item name.'
    return
  }
  if (items.value.some((item) => item.name.toLowerCase() === name.toLowerCase() && item.status === '86')) {
    formError.value = 'This item is already on the 86 List.'
    return
  }
  items.value.unshift({
    id: Date.now(),
    name,
    category: itemCategory.value,
    reason: itemReason.value.trim() || 'Temporarily unavailable',
    status: '86',
    updatedAt: new Date().toISOString(),
  })
  itemName.value = ''
  itemReason.value = ''
  activeFilter.value = 'All'
  persistItems()
}

<<<<<<< Updated upstream
function toggleAvailability(item) {
  item.status = item.status === '86' ? 'Available' : '86'
  item.updatedAt = new Date().toISOString()
  persistItems()
=======
async function toggleAvailability(item) {
  const unavailable = item.status !== '86'
  try {
    await updateMenuItemAvailability(item.id, unavailable ? 'unavailable' : 'available')
    item.status = unavailable ? '86' : 'Available'
    item.updatedAt = new Date().toISOString()
    apiError.value = ''
  } catch (error) {
    apiError.value = error.message || 'Unable to update menu item availability.'
  }
>>>>>>> Stashed changes
}

function formatUpdatedAt(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Unknown'
    : date.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

onMounted(() => { items.value = loadItems() })
</script>

<template>
  <KitchenRoleLayout active-page="lists" page-title="86 List">
    <section class="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Kitchen Operations</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">86 List</h1>
        <p class="mt-1 text-xs text-slate-500">Manage unavailable menu items and restore them when they are back in stock.</p>
      </div>
      <RouterLink to="/kitchen" class="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-950 px-3.5 py-2.5 text-xs font-semibold text-white no-underline hover:bg-emerald-900 sm:self-auto">
        <AlertCircle :size="14" />Open Kitchen Display
      </RouterLink>
    </section>

    <div v-if="storageError" class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">{{ storageError }}</div>
    <div v-if="savedNotice" class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800" role="status">{{ savedNotice }}</div>

    <section class="mb-5 grid gap-3 sm:grid-cols-3" aria-label="86 List summary">
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p class="text-xs font-medium text-slate-500">Unavailable items</p><p class="mt-2 text-2xl font-bold text-rose-600">{{ unavailableCount }}</p>
      </article>
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p class="text-xs font-medium text-slate-500">Available again</p><p class="mt-2 text-2xl font-bold text-emerald-700">{{ items.filter((item) => item.status === 'Available').length }}</p>
      </article>
      <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p class="text-xs font-medium text-slate-500">Items tracked</p><p class="mt-2 text-2xl font-bold text-slate-800">{{ items.length }}</p>
      </article>
    </section>

    <section class="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div class="mb-4">
        <h2 class="text-sm font-bold text-slate-900">Add unavailable item</h2>
        <p class="mt-1 text-[11px] text-slate-500">Adding an item marks it 86 for kitchen staff until it is restored.</p>
      </div>
      <form class="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.4fr_auto]" @submit.prevent="addItem">
        <label class="text-[10px] font-semibold text-slate-600">Menu item
          <input v-model="itemName" required maxlength="80" placeholder="e.g. Pan-seared salmon" class="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
        </label>
        <label class="text-[10px] font-semibold text-slate-600">Category
          <select v-model="itemCategory" class="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-700">
            <option>Entrées</option><option>Appetizers</option><option>Sides</option><option>Desserts</option><option>Beverages</option>
          </select>
        </label>
        <label class="text-[10px] font-semibold text-slate-600">Reason
          <input v-model="itemReason" maxlength="120" placeholder="Optional reason" class="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
        </label>
        <button type="submit" class="inline-flex h-9 items-center justify-center gap-1.5 self-end rounded-md bg-emerald-950 px-3 text-xs font-semibold text-white hover:bg-emerald-900"><Plus :size="14" />Add to 86 List</button>
      </form>
      <p v-if="formError" class="mt-2 text-[11px] text-rose-600" role="alert">{{ formError }}</p>
    </section>

    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div><h2 class="text-sm font-bold text-slate-900">Menu availability</h2><p class="mt-1 text-[11px] text-slate-500">{{ filteredItems.length }} items shown</p></div>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div class="flex gap-1.5">
            <button v-for="filter in filters" :key="filter" type="button" class="rounded-full px-3 py-1.5 text-[10px] font-semibold" :class="activeFilter === filter ? 'bg-emerald-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" @click="activeFilter = filter">{{ filter }}</button>
          </div>
          <label class="relative">
            <Search :size="14" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="searchQuery" type="search" placeholder="Search menu items" class="h-8 w-full rounded-md border border-slate-200 pl-8 pr-3 text-[10px] outline-none focus:border-emerald-700 sm:w-44" />
          </label>
        </div>
      </div>
      <div class="divide-y divide-slate-100">
        <article v-for="item in filteredItems" :key="item.id" class="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <div class="grid size-9 shrink-0 place-items-center rounded-lg" :class="item.status === '86' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700'">
            <AlertCircle v-if="item.status === '86'" :size="17" /><Check v-else :size="17" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2"><h3 class="text-xs font-bold text-slate-800">{{ item.name }}</h3><span class="rounded-full px-2 py-0.5 text-[9px] font-semibold" :class="item.status === '86' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'">{{ item.status }}</span></div>
            <p class="mt-1 text-[10px] text-slate-500">{{ item.category }} <span class="mx-1 text-slate-300">·</span>{{ item.reason }}</p>
            <p class="mt-1 text-[9px] text-slate-400">Updated {{ formatUpdatedAt(item.updatedAt) }}</p>
          </div>
          <button type="button" class="inline-flex items-center justify-center gap-1.5 self-start rounded-md border px-3 py-2 text-[10px] font-semibold sm:self-auto" :class="item.status === '86' ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50' : 'border-rose-200 text-rose-700 hover:bg-rose-50'" @click="toggleAvailability(item)">
            <Undo2 :size="13" />{{ item.status === '86' ? 'Mark available' : 'Mark unavailable' }}
          </button>
        </article>
        <p v-if="filteredItems.length === 0" class="px-5 py-12 text-center text-xs text-slate-500">No items match this filter.</p>
      </div>
    </section>
  </KitchenRoleLayout>
</template>