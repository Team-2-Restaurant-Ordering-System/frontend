<script setup>
import { computed, ref, onMounted } from 'vue'
import { Plus, Search } from '@lucide/vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import { useMenuStore } from '../../../composables/useMenuStore'
import { useBillingStore } from '../../../composables/useBillingStore'
import { formatMoney } from '../../../utils/format'

// Adds items from the Menu Management data to a session's check.
const props = defineProps({ sessionId: { type: String, required: true } })
const emit = defineEmits(['close'])

const menu = useMenuStore()
const billing = useBillingStore()
const search = ref('')
const category = ref('all')

// Load menu items and categories from backend
onMounted(async () => {
  const success = await menu.loadMenu()

  if (success) {
    console.log('Menu loaded:', menu.state.items)
    console.log('Categories loaded:', menu.state.categories)
  } else {
    console.error('Failed to load menu:', menu.error.value)
  }
})

const items = computed(() => {
  const q = search.value.trim().toLowerCase()
  return menu.state.items.filter(
    (i) => i.available && (category.value === 'all' || i.categoryId === category.value) && (!q || i.name.toLowerCase().includes(q)),
  )
})

const added = ref({})
function add(item) {
  billing.addLine(props.sessionId, item)
  added.value[item.id] = (added.value[item.id] || 0) + 1
}
</script>

<template>
  <ModalDialog title="Add items to check" @close="emit('close')">
    <div class="mb-3 flex gap-2">
      <div class="relative flex-1">
        <Search :size="14" class="absolute left-3 top-2.5 text-slate-400" />
        <input v-model="search" type="search" placeholder="Search menu..." class="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs focus:border-emerald-700 focus:outline-none" />
      </div>
      <select v-model="category" class="rounded-lg border border-slate-200 bg-slate-50/60 px-2 text-xs focus:border-emerald-700 focus:outline-none" aria-label="Category">
        <option value="all">All</option>
        <option v-for="c in menu.state.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </div>

    <ul class="max-h-80 divide-y divide-slate-100 overflow-y-auto">
      <li v-for="i in items" :key="i.id" class="flex items-center justify-between gap-3 py-2.5">
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-slate-900">{{ i.name }}</p>
          <p class="text-xs text-slate-500">{{ formatMoney(i.price) }}</p>
        </div>
        <button type="button" class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50" @click="add(i)">
          <Plus :size="12" /> Add<span v-if="added[i.id]" class="text-emerald-700">({{ added[i.id] }})</span>
        </button>
      </li>
      <li v-if="items.length === 0" class="py-8 text-center text-xs text-slate-400">No available items found.</li>
    </ul>

    <div class="mt-4 flex justify-end">
      <button type="button" class="btn-3d-primary rounded-lg px-4 py-2 text-xs font-semibold text-white" @click="emit('close')">Done</button>
    </div>
  </ModalDialog>
</template>
