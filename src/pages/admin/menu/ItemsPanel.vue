<script setup>
import { computed, onMounted, ref } from 'vue'
import { Pencil, Plus, Search, Trash2, UtensilsCrossed } from '@lucide/vue'
import { formatMoney } from '../../../utils/format.js'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import ConfirmDialog from '../../../components/admin/ConfirmDialog.vue'
import ItemForm from './ItemForm.vue'
import { fetchCategories } from '../../../services/category.js'
import {
  fetchMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../../../services/menuItem.js'

// v-model:category-filter lets the Categories tab jump here with a filter applied.
const categoryFilter = defineModel('categoryFilter', { type: String, default: 'all' })

const categories = ref([])
const items = ref([])
const loading = ref(true)
const search = ref('')
const modal = ref(null) // { type: 'add' | 'edit' | 'delete', item? }
const error = ref('')
const close = () => (modal.value = null)

const catName = (id) => categories.value.find((category) => category.id === id)?.name ?? '—'

const responseList = (response) => {
  const payload = response.data
  return Array.isArray(payload) ? payload : payload?.data || []
}

const mapMenuItem = (item) => ({
  id: item.id,
  categoryId: item.category_id ?? item.category?.id ?? item.categoryId,
  name: item.name,
  price: Number(item.price),
  description: item.description || '',
  imageUrl: item.image ?? item.imageUrl ?? '',
  available: item.status ? item.status === 'available' : item.available ?? true,
  itemType: item.item_type ?? item.itemType ?? 'food',
})

const toPayload = (data) => ({
  category_id: data.categoryId,
  name: data.name,
  description: data.description,
  price: data.price,
  image: data.imageUrl || null,
  item_type: data.itemType || 'food',
  status: data.available ? 'available' : 'unavailable',
})

onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    const [categoryResponse, itemResponse] = await Promise.all([
      fetchCategories(),
      fetchMenuItems(),
    ])
    categories.value = responseList(categoryResponse)
    items.value = responseList(itemResponse).map(mapMenuItem)
  } catch (err) {
    error.value = err.message || 'Unable to load menu items.'
  } finally {
    loading.value = false
  }
})

async function addItem(data) {
  try {
    const response = await createMenuItem(toPayload(data))
    const created = response.data?.data ?? response.data
    if (!created?.id) throw new Error('The server did not return the created menu item.')
    items.value.push(mapMenuItem(created))
    close()
  } catch (err) {
    error.value = err.message || 'Unable to add menu item.'
  }
}

async function editItem(item, data) {
  try {
    const response = await updateMenuItem(item.id, toPayload({ ...data, itemType: item.itemType }))
    const updated = response.data?.data ?? response.data ?? { ...item, ...data }
    const index = items.value.findIndex((entry) => entry.id === item.id)
    if (index !== -1) items.value[index] = mapMenuItem(updated)
    close()
  } catch (err) {
    error.value = err.message || 'Unable to update menu item.'
  }
}

async function removeItem(item) {
  try {
    await deleteMenuItem(item.id)
    items.value = items.value.filter((entry) => entry.id !== item.id)
    close()
  } catch (err) {
    error.value = err.message || 'Unable to delete menu item.'
  }
}

async function toggleAvailability(item) {
  try {
    await updateMenuItem(item.id, {
      status: item.available ? 'unavailable' : 'available',
    })
    item.available = !item.available
  } catch (err) {
    error.value = err.message || 'Unable to update menu item availability.'
  }
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return items.value.filter(
    (i) =>
      (categoryFilter.value === 'all' || i.categoryId === categoryFilter.value) &&
      (!q || i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)),
  )
})
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
    <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div>
        <h2 class="text-base font-bold text-slate-900">Menu Items</h2>
        <p class="text-xs text-slate-500">{{ filtered.length }} item(s) shown</p>
      </div>

      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div class="relative w-full sm:w-56">
          <Search :size="15" class="absolute left-3 top-2.5 text-slate-400" />
          <input
            v-model="search"
            type="search"
            placeholder="Search items..."
            class="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-1.5 pl-9 pr-3 text-xs placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          v-model="categoryFilter"
          aria-label="Filter by category"
          class="rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
        >
          <option value="all">All categories</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <button
          type="button"
          :disabled="loading || categories.length === 0"
          class="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
          @click="modal = { type: 'add' }"
        >
          <Plus :size="15" /> Add item
        </button>
      </div>
    </div>

    <p v-if="error" role="alert" class="border-b border-rose-100 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-600">
      {{ error }}
    </p>
    <p v-if="loading" role="status" aria-live="polite" class="flex items-center gap-2 border-b border-slate-100 px-5 py-3 text-xs text-slate-600">
      <span aria-hidden="true" class="size-3.5 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
      Loading menu items…
    </p>

    <div class="w-full overflow-x-auto">
      <table class="w-full min-w-[720px] text-left text-xs">
        <thead class="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th class="py-3 pl-5 pr-3">Item</th>
            <th class="px-3 py-3">Category</th>
            <th class="px-3 py-3 text-right">Price</th>
            <th class="px-3 py-3">Status</th>
            <th class="py-3 pl-3 pr-5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="i in filtered" :key="i.id" class="transition hover:bg-slate-50/80">
            <td class="py-3 pl-5 pr-3">
              <div class="flex items-center gap-3">
                <img v-if="i.imageUrl" :src="i.imageUrl" alt="" class="size-10 rounded-lg object-cover" />
                <div v-else class="grid size-10 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                  <UtensilsCrossed :size="16" />
                </div>
                <div class="min-w-0">
                  <p class="font-semibold text-slate-900">{{ i.name }}</p>
                  <p v-if="i.description" class="max-w-[260px] truncate text-[11px] text-slate-400">{{ i.description }}</p>
                </div>
              </div>
            </td>
            <td class="whitespace-nowrap px-3 text-slate-600">{{ catName(i.categoryId) }}</td>
            <td class="whitespace-nowrap px-3 text-right font-bold text-slate-900">{{ formatMoney(i.price) }}</td>
            <td class="px-3">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                :class="i.available ? 'border-emerald-200/60 bg-emerald-50 text-emerald-700' : 'border-rose-200/60 bg-rose-50 text-rose-700'"
                title="Click to toggle availability"
                @click="toggleAvailability(i)"
              >
                <span class="size-1.5 rounded-full" :class="i.available ? 'bg-emerald-500' : 'bg-rose-500'"></span>
                {{ i.available ? 'Available' : 'Sold out' }}
              </button>
            </td>
            <td class="whitespace-nowrap py-3 pl-3 pr-5 text-right">
              <button type="button" class="inline-grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" :aria-label="`Edit ${i.name}`" @click="modal = { type: 'edit', item: i }">
                <Pencil :size="14" />
              </button>
              <button type="button" class="inline-grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" :aria-label="`Delete ${i.name}`" @click="modal = { type: 'delete', item: i }">
                <Trash2 :size="14" />
              </button>
            </td>
          </tr>

          <tr v-if="!loading && !error && filtered.length === 0">
            <td colspan="5" class="py-12 text-center text-slate-400">
              <UtensilsCrossed :size="24" class="mx-auto mb-2 text-slate-300" />
              No items found.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ModalDialog v-if="modal?.type === 'add'" title="Add menu item" @close="close">
      <ItemForm
        :categories="categories"
        :default-category-id="categoryFilter !== 'all' ? categoryFilter : ''"
        @cancel="close"
        @submit="addItem"
      />
    </ModalDialog>

    <ModalDialog v-if="modal?.type === 'edit'" title="Edit menu item" @close="close">
      <ItemForm
        :initial="modal.item"
        :categories="categories"
        @cancel="close"
        @submit="(data) => editItem(modal.item, data)"
      />
    </ModalDialog>

    <ConfirmDialog
      v-if="modal?.type === 'delete'"
      title="Delete item"
      :message="`Delete &quot;${modal.item.name}&quot;? This cannot be undone.`"
      @cancel="close"
      @confirm="() => removeItem(modal.item)"
    />
  </section>
</template>
