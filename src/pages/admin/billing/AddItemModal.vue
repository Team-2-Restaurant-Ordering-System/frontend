<script setup>
import { computed, ref } from 'vue'
import { Plus, Search } from '@lucide/vue'
import ModalDialog from '../../../components/admin/ModalDialog.vue'
import { useMenuStore } from '../../../composables/useMenuStore'
import { useBillingStore } from '../../../composables/useBillingStore'
import { formatMoney } from '../../../utils/format'

const props = defineProps({ sessionId: { type: String, required: true } })
const emit = defineEmits(['close'])

const menu = useMenuStore()
const billing = useBillingStore()
const search = ref('')
const category = ref('all')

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
        <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
        <input
          v-model="search"
          type="search"
          placeholder="Search menu..."
          class="w-full rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] py-2 pl-9 pr-3 text-xs font-medium text-[#1D4D3E] focus:border-[#1D4D3E] focus:bg-white focus:outline-none"
        />
      </div>
      <select
        v-model="category"
        class="rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] px-3 text-xs font-semibold text-[#1D4D3E] focus:border-[#1D4D3E] focus:outline-none"
        aria-label="Category"
      >
        <option value="all">All Categories</option>
        <option v-for="c in menu.state.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </div>

    <ul class="max-h-80 divide-y divide-[#EDE7D4] overflow-y-auto">
      <li v-for="i in items" :key="i.id" class="flex items-center justify-between gap-3 py-2.5">
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-[#1D4D3E]">{{ i.name }}</p>
          <p class="text-xs font-medium text-[#5A6B62] tabular-nums">{{ formatMoney(i.price) }}</p>
        </div>
        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] px-3 py-1.5 text-xs font-bold text-[#1D4D3E] transition hover:bg-[#1D4D3E] hover:text-[#FAF7EE]"
          @click="add(i)"
        >
          <Plus :size="12" /> Add
          <span v-if="added[i.id]" class="rounded-full bg-[#F2C94C] px-1.5 text-[10px] font-extrabold text-[#1D4D3E]">
            {{ added[i.id] }}
          </span>
        </button>
      </li>
      <li v-if="items.length === 0" class="py-8 text-center text-xs text-[#6B7A72]">No available items found.</li>
    </ul>

    <div class="mt-4 flex justify-end">
      <button type="button" class="btn-3d-primary !px-5" @click="emit('close')">Done</button>
    </div>
  </ModalDialog>
</template>
