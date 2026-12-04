<script setup>
import { ref } from 'vue'

// Used for both "Add category" and "Edit category" (pass `initial` to edit).
const props = defineProps({
  initial: { type: Object, default: null },
  existingNames: { type: Array, default: () => [] },
})
const emit = defineEmits(['submit', 'cancel'])

const name = ref(props.initial?.name ?? '')
const description = ref(props.initial?.description ?? '')
const error = ref('')

function submit() {
  const trimmed = name.value.trim()
  if (!trimmed) return (error.value = 'Category name is required.')
  if (props.existingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase()))
    return (error.value = 'A category with this name already exists.')
  emit('submit', { name: trimmed, description: description.value })
}
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="submit">
    <div>
      <label for="cat-name" class="mb-1 block text-xs font-semibold text-slate-700">Category name *</label>
      <input
        id="cat-name"
        v-model="name"
        autofocus
        maxlength="40"
        placeholder="e.g. Main Course"
        class="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
        @input="error = ''"
      />
      <p v-if="error" class="mt-1 text-xs text-rose-600">{{ error }}</p>
    </div>

    <div>
      <label for="cat-desc" class="mb-1 block text-xs font-semibold text-slate-700">Description</label>
      <textarea
        id="cat-desc"
        v-model="description"
        rows="3"
        maxlength="120"
        placeholder="Optional short description"
        class="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
      ></textarea>
    </div>

    <div class="flex justify-end gap-2 pt-1">
      <button type="button" class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50" @click="emit('cancel')">
        Cancel
      </button>
      <button type="submit" class="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900">
        {{ initial ? 'Save changes' : 'Add category' }}
      </button>
    </div>
  </form>
</template>
