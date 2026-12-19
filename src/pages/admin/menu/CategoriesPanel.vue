<script setup>
import { onMounted, ref } from 'vue'
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import { useMenuStore } from '../../../composables/useMenuStore.js'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import ConfirmDialog from '../../../components/admin/ConfirmDialog.vue'
import CategoryForm from './CategoryForm.vue'
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../../../services/category.js'

const emit = defineEmits(['view-items'])
const store = useMenuStore()
const categories = ref([])

// modal = null | { type: 'add' } | { type: 'edit', category } | { type: 'delete', category }
const modal = ref(null)
const close = () => (modal.value = null)
const countFor = (id) => store.state.items.filter((i) => i.categoryId === id).length

onMounted(()=>{
  fetchCategories().then((data)=>{
    categories.value = data.data || []
    store.state.categories = categories.value
    console.log("Fetch category: ", data)
  })
})

async function addCategory(data) {
  const response = await createCategory(data)
  const category = response.data
  store.state.categories.push(category)
  categories.value = store.state.categories
  close()
}

async function editCategory(category, data) {
  const response = await updateCategory(category.id, data)
  const updated = response.data || { ...category, ...data }
  const index = store.state.categories.findIndex((item) => item.id === category.id)
  if (index !== -1) store.state.categories[index] = updated
  categories.value = store.state.categories
  close()
}

async function removeCategory(category) {
  await deleteCategory(category.id)
  store.state.categories = store.state.categories.filter((item) => item.id !== category.id)
  categories.value = store.state.categories
  close()
}
</script>

<template>
  <div>
    <div class="mb-4 flex items-center justify-between">
      <p class="text-xs text-slate-500">{{ store.state.categories.length }} categories</p>
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900"
        @click="modal = { type: 'add' }"
      >
        <Plus :size="15" /> Add category
      </button>
    </div>

    <div v-if="store.state.categories.length === 0" class="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
      <p class="text-sm font-semibold text-slate-800">No categories yet</p>
      <p class="mt-1 text-xs text-slate-500">Add your first category to start building the menu.</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
        :existing-names="store.state.categories.map((c) => c.name)"
        @cancel="close"
        @submit="addCategory"
      />
    </ModalDialog>

    <ModalDialog v-if="modal?.type === 'edit'" title="Edit category" @close="close">
      <CategoryForm
        :initial="modal.category"
        :existing-names="store.state.categories.filter((c) => c.id !== modal.category.id).map((c) => c.name)"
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
