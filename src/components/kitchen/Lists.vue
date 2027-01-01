<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { AlertCircle, Check, Plus, RefreshCw, Search, Undo2 } from '@lucide/vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import {
  fetchMenuItems,
  createMenuItem,
  updateMenuItemAvailability,
} from '../../services/menuItem.js'
import { fetchCategories } from '../../services/category.js'

const items = ref([])
const categories = ref([])
const searchQuery = ref('')
const activeFilter = ref('All')
const itemName = ref('')
const itemCategory = ref('')
const itemReason = ref('')
const formError = ref('')
const savedNotice = ref('')
const apiError = ref('')
const loading = ref(true)
const submitting = ref(false)
const pendingIds = reactive({})
let noticeTimer = null

const filters = ['All', 'Out of Stock', 'Available']
const unavailableCount = computed(() => items.value.filter((item) => item.status === 'Sold Out').length)
const availableItemNames = computed(() =>
  items.value.filter((item) => item.status === 'Available').map((item) => item.name)
)
const filteredItems = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return items.value.filter((item) => {
    const matchesStatus = activeFilter.value === 'All'
      || (activeFilter.value === 'Out of Stock' ? item.status === 'Sold Out' : item.status === 'Available')
    const matchesSearch = !query || [item.name, item.category, item.reason].some((value) => value.toLowerCase().includes(query))
    return matchesStatus && matchesSearch
  })
})

const mapMenuItem = (item) => ({
  id: item.id,
  name: item.name,
  category: item.category?.name || categories.value.find((category) => category.id === item.category_id)?.name || 'Uncategorized',
  reason: item.description || 'Temporarily unavailable',
  status: item.status === 'unavailable' ? 'Sold Out' : 'Available',
  updatedAt: item.updated_at || new Date().toISOString(),
})

function showSavedNotice(message) {
  savedNotice.value = message
  if (noticeTimer) window.clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => { savedNotice.value = '' }, 2400)
}

async function addItem() {
  formError.value = ''
  apiError.value = ''
  const name = itemName.value.trim()
  if (!name) {
    formError.value = 'Enter or select a menu item name.'
    return
  }

  const existing = items.value.find((item) => item.name.toLowerCase() === name.toLowerCase())
  if (existing) {
    if (existing.status === 'Sold Out') {
      formError.value = `"${existing.name}" is already marked Out of Stock.`
      return
    }
    submitting.value = true
    try {
      await updateMenuItemAvailability(existing.id, 'unavailable')
      existing.status = 'Sold Out'
      existing.updatedAt = new Date().toISOString()
      itemName.value = ''
      itemReason.value = ''
      activeFilter.value = 'All'
      showSavedNotice(`"${existing.name}" marked Out of Stock.`)
    } catch (error) {
      apiError.value = error.message || 'Unable to mark this menu item unavailable.'
    } finally {
      submitting.value = false
    }
    return
  }

  if (!itemCategory.value) {
    formError.value = 'Choose a menu category.'
    return
  }

  submitting.value = true
  try {
    const response = await createMenuItem({
      category_id: itemCategory.value,
      name,
      description: itemReason.value.trim() || 'Temporarily unavailable',
      price: 0,
      status: 'unavailable',
      item_type: 'food',
    })
    items.value.unshift(mapMenuItem(response.data))
    itemName.value = ''
    itemReason.value = ''
    activeFilter.value = 'All'
    showSavedNotice('Out of stock list updated.')
  } catch (error) {
    apiError.value = error.status === 403
      ? 'Choose an existing menu item from the suggestions above to mark it unavailable (creating brand-new menu items requires Menu Manager access).'
      : (error.message || 'Unable to add this menu item.')
  } finally {
    submitting.value = false
  }
}

async function toggleAvailability(item) {
  if (pendingIds[item.id]) return
  const prevStatus = item.status
  const prevUpdatedAt = item.updatedAt
  const nextUnavailable = prevStatus !== 'Sold Out'
  const apiStatus = nextUnavailable ? 'unavailable' : 'available'

  pendingIds[item.id] = true
  apiError.value = ''
  item.status = nextUnavailable ? 'Sold Out' : 'Available'
  item.updatedAt = new Date().toISOString()

  try {
    const res = await updateMenuItemAvailability(item.id, apiStatus)
    if (res?.data?.updated_at) {
      item.updatedAt = res.data.updated_at
    }
    showSavedNotice(`${item.name} marked ${nextUnavailable ? 'Out of Stock' : 'Available'}.`)
  } catch (error) {
    item.status = prevStatus
    item.updatedAt = prevUpdatedAt
    apiError.value = error.message || 'Unable to update menu item availability.'
  } finally {
    delete pendingIds[item.id]
  }
}

function formatUpdatedAt(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Unknown'
    : date.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

async function loadMenuAvailability() {
  loading.value = true
  apiError.value = ''
  try {
    const [categoryResponse, itemResponse] = await Promise.all([
      fetchCategories(),
      fetchMenuItems(),
    ])
    const categoryPayload = categoryResponse.data
    categories.value = Array.isArray(categoryPayload) ? categoryPayload : categoryPayload?.data || []
    itemCategory.value = categories.value[0]?.id ?? ''
    const payload = itemResponse.data
    const menuItems = Array.isArray(payload) ? payload : payload?.data || []
    items.value = menuItems.map(mapMenuItem)
  } catch (error) {
    apiError.value = error.message || 'Unable to load menu items.'
  } finally {
    loading.value = false
  }
}

onMounted(loadMenuAvailability)
</script>

<template>
  <KitchenRoleLayout active-page="lists" page-title="Out of Stock">
    <section class="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Kitchen Operations</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Out of Stock Items</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Mark sold-out menu items unavailable and restore them when back in stock.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 self-start sm:self-auto">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          :disabled="loading"
          @click="loadMenuAvailability"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <RouterLink to="/kitchen" class="inline-flex items-center gap-2 rounded-lg bg-emerald-950 px-3.5 py-2.5 text-xs font-semibold text-white no-underline hover:bg-emerald-900">
          <AlertCircle :size="14" />Open Kitchen Display
        </RouterLink>
      </div>
    </section>

    <div v-if="apiError" class="mb-4 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
      <span>{{ apiError }}</span>
      <button type="button" class="shrink-0 font-semibold underline" :disabled="loading" @click="loadMenuAvailability">Retry</button>
    </div>
    <div v-if="savedNotice" class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800" role="status">{{ savedNotice }}</div>
    <p v-if="loading" role="status" aria-live="polite" class="mb-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-3 text-xs text-slate-600">
      <span aria-hidden="true" class="size-3.5 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
      Loading menu availability…
    </p>

    <section class="mb-5 grid gap-3 sm:grid-cols-3" aria-label="Out of stock summary">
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
        <p class="mt-1 text-[11px] text-slate-500">Adding an item marks it sold out so staff and guests cannot order it until restored.</p>
      </div>
      <form class="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.4fr_auto]" @submit.prevent="addItem">
        <label class="text-[10px] font-semibold text-slate-600">Menu item
          <input v-model="itemName" list="kitchen-available-items" required maxlength="80" placeholder="Select or enter dish (e.g. Margherita Pizza)" class="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          <datalist id="kitchen-available-items">
            <option v-for="dishName in availableItemNames" :key="dishName" :value="dishName" />
          </datalist>
        </label>
        <label class="text-[10px] font-semibold text-slate-600">Category
          <select v-model="itemCategory" required :disabled="loading || categories.length === 0" class="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-700 disabled:opacity-50">
            <option value="" disabled>Select a category</option>
            <option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option>
          </select>
        </label>
        <label class="text-[10px] font-semibold text-slate-600">Reason
          <input v-model="itemReason" maxlength="120" placeholder="Optional reason" class="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
        </label>
        <button type="submit" :disabled="loading || submitting || categories.length === 0" class="inline-flex h-9 items-center justify-center gap-1.5 self-end rounded-md bg-emerald-950 px-3 text-xs font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"><Plus :size="14" />{{ submitting ? 'Saving…' : 'Mark Sold Out' }}</button>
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
          <div class="grid size-9 shrink-0 place-items-center rounded-lg" :class="item.status === 'Sold Out' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700'">
            <AlertCircle v-if="item.status === 'Sold Out'" :size="17" /><Check v-else :size="17" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2"><h3 class="text-xs font-bold text-slate-800">{{ item.name }}</h3><span class="rounded-full px-2 py-0.5 text-[9px] font-semibold" :class="item.status === 'Sold Out' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'">{{ item.status }}</span></div>
            <p class="mt-1 text-[10px] text-slate-500">{{ item.category }} <span class="mx-1 text-slate-300">·</span>{{ item.reason }}</p>
            <p class="mt-1 text-[9px] text-slate-400">Updated {{ formatUpdatedAt(item.updatedAt) }}</p>
          </div>
          <button type="button" :disabled="loading || Boolean(pendingIds[item.id])" class="inline-flex items-center justify-center gap-1.5 self-start rounded-md border px-3 py-2 text-[10px] font-semibold sm:self-auto disabled:opacity-50" :class="item.status === 'Sold Out' ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50' : 'border-rose-200 text-rose-700 hover:bg-rose-50'" @click="toggleAvailability(item)">
            <Undo2 :size="13" />{{ pendingIds[item.id] ? 'Updating…' : (item.status === 'Sold Out' ? 'Mark available' : 'Mark unavailable') }}
          </button>
        </article>
        <p v-if="!loading && !apiError && filteredItems.length === 0" class="px-5 py-12 text-center text-xs text-slate-500">No items match this filter.</p>
      </div>
    </section>
  </KitchenRoleLayout>
</template>
