<script setup>
import { onMounted, ref } from 'vue'
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import { useMenuStore } from '../../../composables/useMenuStore.js'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import ConfirmDialog from '../../../components/admin/ConfirmDialog.vue'
import CategoryForm from './CategoryForm.vue'
import { fetchCategories, addCategories } from '../../../services/category.js'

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
    console.log("Fetch category: ", data)
  })
})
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
        @submit="(d) => { store.addCategory(d); close() }"
      />
    </ModalDialog>

    <ModalDialog v-if="modal?.type === 'edit'" title="Edit category" @close="close">
      <CategoryForm
        :initial="modal.category"
        :existing-names="store.state.categories.filter((c) => c.id !== modal.category.id).map((c) => c.name)"
        @cancel="close"
        @submit="(d) => { store.updateCategory(modal.category.id, d); close() }"
      />
    </ModalDialog>

    <ConfirmDialog
      v-if="modal?.type === 'delete'"
      title="Delete category"
      :message="`Delete &quot;${modal.category.name}&quot;? ${countFor(modal.category.id)} item(s) inside it will also be removed. This cannot be undone.`"
      @cancel="close"
      @confirm="() => { store.deleteCategory(modal.category.id); close() }"
    />
  </div>
</template>
