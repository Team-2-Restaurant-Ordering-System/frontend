import { reactive, ref } from 'vue'
import { fetchCategories } from '../services/category.js'
import { fetchMenuItems, updateMenuItemAvailability } from '../services/menuItem.js'

const state = reactive({
  categories: [],
  items: [],
})

const loading = ref(false)
const loaded = ref(false)
const error = ref('')

function mapItem(item) {
  return {
    id: item.id,
    categoryId: item.category_id,
    name: item.name,
    price: Number(item.price || 0),
    description: item.description || '',
    imageUrl: item.image_url || item.image || '',
    available: item.status !== 'unavailable',
  }
}

export async function loadMenuStore(force = false) {
  if (loading.value || (loaded.value && !force)) return
  loading.value = true
  error.value = ''
  try {
    const [catRes, itemRes] = await Promise.all([
      fetchCategories(),
      fetchMenuItems({ per_page: 100 }),
    ])
    const catList = Array.isArray(catRes?.data)
      ? catRes.data
      : Array.isArray(catRes?.data?.data)
        ? catRes.data.data
        : Array.isArray(catRes)
          ? catRes
          : []
    const itemList = Array.isArray(itemRes?.data)
      ? itemRes.data
      : Array.isArray(itemRes?.data?.data)
        ? itemRes.data.data
        : Array.isArray(itemRes)
          ? itemRes
          : []

    state.categories = catList.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description || '',
    }))
    state.items = itemList.map(mapItem)
    loaded.value = true
  } catch (err) {
    error.value = err.message || 'Unable to load menu data.'
  } finally {
    loading.value = false
  }
}

export function useMenuStore() {
  if (!loaded.value && !loading.value) {
    loadMenuStore()
  }

  return {
    state,
    loading,
    error,
    refresh: () => loadMenuStore(true),

    addCategory({ name, description }) {
      state.categories.push({ id: `cat_${Date.now()}`, name: name.trim(), description: (description || '').trim() })
    },
    updateCategory(id, { name, description }) {
      const c = state.categories.find((x) => x.id === id)
      if (c) Object.assign(c, { name: name.trim(), description: (description || '').trim() })
    },
    deleteCategory(id) {
      state.categories = state.categories.filter((c) => c.id !== id)
      state.items = state.items.filter((i) => i.categoryId !== id)
    },

    addItem(data) {
      state.items.push({ ...data, id: `itm_${Date.now()}`, price: Number(data.price) })
    },
    updateItem(id, data) {
      const i = state.items.find((x) => x.id === id)
      if (i) Object.assign(i, data, { price: Number(data.price) })
    },
    deleteItem(id) {
      state.items = state.items.filter((i) => i.id !== id)
    },
    async toggleAvailability(id) {
      const i = state.items.find((x) => x.id === id)
      if (!i) return
      const prev = i.available
      i.available = !prev
      try {
        await updateMenuItemAvailability(id, i.available ? 'available' : 'unavailable')
      } catch (err) {
        i.available = prev
        error.value = err.message || 'Unable to update item availability.'
      }
    },
  }
}
