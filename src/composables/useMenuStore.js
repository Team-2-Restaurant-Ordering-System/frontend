
import { reactive, watch } from 'vue'
import { loadJSON, saveJSON, uid } from '../utils/storage'
import {
  fetchAvailableMenuItems,
  fetchCategories,
} from '../services/restaurantService.js'

const KEY = 'ros.menu.v1'

const state = reactive(
  loadJSON(KEY, {
    categories: [],
    items: [],
  })
)

const loading = reactive({ value: false })
const error = reactive({ value: '' })

watch(state, (value) => saveJSON(KEY, value), { deep: true })

let loadingPromise = null

function normalizeCategories(data = []) {
  return data
    .filter((category) => category.status === 'active')
    .map((category) => ({
      id: String(category.id),
      name: category.name,
      description: category.description || '',
      image: category.image || '',
    }))
}

function normalizeMenuItems(data = []) {
  return data
    .filter((item) => item.status === 'available')
    .map((item) => ({
      id: String(item.id),
      categoryId: String(item.category_id),
      name: item.name,
      price: Number(item.price),
      description: item.description || '',
      imageUrl: item.image || '',
      available: true,
      itemType: item.item_type || 'food',
    }))
}

export function useMenuStore() {
  return {
    state,
    loading,
    error,

    async loadMenu() {
      if (loadingPromise) return loadingPromise

      loading.value = true
      error.value = ''

      loadingPromise = (async () => {
        try {
          const [menuResponse, categoryResponse] = await Promise.all([
            fetchAvailableMenuItems(),
            fetchCategories(),
          ])

          if (!menuResponse.success || !categoryResponse.success) {
            throw new Error('Failed to load menu data from server.')
          }

          state.items = normalizeMenuItems(menuResponse.data || [])
          state.categories = normalizeCategories(categoryResponse.data || [])

          return true
        } catch (err) {
          error.value = err.message || 'Unable to load menu data.'
          console.error('Menu API Error:', err)
          return false
        } finally {
          loading.value = false
          loadingPromise = null
        }
      })()

      return loadingPromise
    },

    addCategory({ name, description }) {
      state.categories.push({
        id: uid('cat'),
        name: name.trim(),
        description: (description || '').trim(),
      })
    },

    updateCategory(id, { name, description }) {
      const category = state.categories.find((item) => item.id === id)

      if (category) {
        Object.assign(category, {
          name: name.trim(),
          description: (description || '').trim(),
        })
      }
    },

    deleteCategory(id) {
      state.categories = state.categories.filter(
        (category) => category.id !== id
      )

      state.items = state.items.filter(
        (item) => item.categoryId !== id
      )
    },

    addItem(data) {
      state.items.push({
        ...data,
        id: uid('itm'),
        price: Number(data.price),
      })
    },

    updateItem(id, data) {
      const item = state.items.find((entry) => entry.id === id)

      if (item) {
        Object.assign(item, data, {
          price: Number(data.price),
        })
      }
    },

    deleteItem(id) {
      state.items = state.items.filter((item) => item.id !== id)
    },

    toggleAvailability(id) {
      const item = state.items.find((entry) => entry.id === id)

      if (item) {
        item.available = !item.available
      }
    },
  }
}
