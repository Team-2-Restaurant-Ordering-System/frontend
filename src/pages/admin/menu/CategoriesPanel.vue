<script setup>
import { onMounted, ref } from 'vue'
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import ConfirmDialog from '../../../components/admin/ConfirmDialog.vue'
import CategoryForm from './CategoryForm.vue'
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../../../services/category.js'
import { fetchMenuItems } from '../../../services/menuItem.js'

const emit = defineEmits(['view-items'])
const categories = ref([])
const items = ref([])
const loading = ref(true)
const error = ref('')

// modal = null | { type: 'add' } | { type: 'edit', category } | { type: 'delete', category }
const modal = ref(null)
const close = () => (modal.value = null)
const countFor = (id) => items.value.filter((item) =>
  (item.category_id ?? item.category?.id ?? item.categoryId) === id,
).length
const responseList = (response) => {
  const payload = response.data
  return Array.isArray(payload) ? payload : payload?.data || []
}

onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    const [categoryResponse, itemResponse] = await Promise.all([
      fetchCategories(),
      fetchMenuItems(),
    ])
    categories.value = responseList(categoryResponse)
    items.value = responseList(itemResponse)
  } catch (err) {
    error.value = err.message || 'Unable to load menu categories.'
  } finally {
    loading.value = false
  }
})

async function addCategory(data) {
  try {
    const response = await createCategory(data)
    const category = response.data?.data ?? response.data
    if (!category?.id) throw new Error('The server did not return the created category.')
    categories.value.push(category)
    close()
  } catch (err) {
    error.value = err.message || 'Unable to add category.'
  }
}

async function editCategory(category, data) {
  try {
    const response = await updateCategory(category.id, data)
    const updated = response.data?.data ?? response.data ?? { ...category, ...data }
    const index = categories.value.findIndex((item) => item.id === category.id)
    if (index !== -1) categories.value[index] = updated
    close()
  } catch (err) {
    error.value = err.message || 'Unable to update category.'
  }
}

async function removeCategory(category) {
  try {
    await deleteCategory(category.id)
    categories.value = categories.value.filter((item) => item.id !== category.id)
    items.value = items.value.filter((item) =>
      (item.category_id ?? item.category?.id ?? item.categoryId) !== category.id,
    )
    close()
  } catch (err) {
    error.value = err.message || 'Unable to delete category.'
  }
}
</script>

<template>
  <div>
    <p v-if="error" role="alert" class="mb-4 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{{ error }}</p>
    <div class="mb-4 flex items-center justify-between">
      <p class="text-xs text-slate-500">{{ categories.length }} categories</p>
      <button
        type="button"
        :disabled="loading"
        class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900"
        @click="modal = { type: 'add' }"
      >
        <Plus :size="15" /> Add category
      </button>
    </div>

    <div v-if="loading" role="status" aria-live="polite" class="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-14 text-sm text-slate-600">
      <span aria-hidden="true" class="size-4 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
      Loading menu categories…
    </div>

    <div v-else-if="!error && categories.length === 0" class="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
      <p class="text-sm font-semibold text-slate-800">No categories yet</p>
      <p class="mt-1 text-xs text-slate-500">Add your first category to start building the menu.</p>
    </div>

    <div v-else-if="!error" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="c in categories"
        :key="c.id"
        class="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md"
      >
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-base font-bold text-slate-900">{{ c.name }}</h3>
          <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            {{ countFor(c.id) }} items
          </span>
        </div>
        <p class="mt-1 min-h-[2.5rem] text-xs text-slate-500">{{ c.description || 'No description' }}</p>

        <div class="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          <button type="button" class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50" @click="emit('view-items', c.id)">
            View items
          </button>
          <button type="button" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50" @click="modal = { type: 'edit', category: c }">
            <Pencil :size="12" /> Edit
          </button>
          <button type="button" class="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50" @click="modal = { type: 'delete', category: c }">
            <Trash2 :size="12" /> Delete
          </button>
        </div>
      </div>
    </div>

    <ModalDialog v-if="modal?.type === 'add'" title="Add category" @close="close">
      <CategoryForm
        :existing-names="categories.map((c) => c.name)"
        @cancel="close"
        @submit="addCategory"
      />
    </ModalDialog>

    <ModalDialog v-if="modal?.type === 'edit'" title="Edit category" @close="close">
      <CategoryForm
        :initial="modal.category"
        :existing-names="categories.filter((c) => c.id !== modal.category.id).map((c) => c.name)"
        @cancel="close"
        @submit="(data) => editCategory(modal.category, data)"
      />
    </ModalDialog>

    <ConfirmDialog
      v-if="modal?.type === 'delete'"
      title="Delete category"
      :message="`Delete &quot;${modal.category.name}&quot;? ${countFor(modal.category.id)} item(s) inside it will also be removed. This cannot be undone.`"
      @cancel="close"
      @confirm="() => removeCategory(modal.category)"
    />
  </div>
</template>
