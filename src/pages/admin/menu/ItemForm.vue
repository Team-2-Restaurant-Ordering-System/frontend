<script setup>
import { reactive, ref } from 'vue'

// Used for both "Add item" and "Edit item" (pass `initial` to edit).
const props = defineProps({
  initial: { type: Object, default: null },
  categories: { type: Array, required: true },
  defaultCategoryId: { type: String, default: '' },
})
const emit = defineEmits(['submit', 'cancel'])

const form = reactive({
  name: props.initial?.name ?? '',
  categoryId: props.initial?.categoryId ?? props.defaultCategoryId ?? props.categories[0]?.id ?? '',
  price: props.initial?.price ?? '',
  description: props.initial?.description ?? '',
  imageUrl: props.initial?.imageUrl ?? '',
  available: props.initial?.available ?? true,
})
const errors = ref({})

function submit() {
  const er = {}
  if (!form.name.trim()) er.name = 'Item name is required.'
  if (!form.categoryId) er.categoryId = 'Choose a category.'
  const price = Number(form.price)
  if (form.price === '' || Number.isNaN(price) || price < 0) er.price = 'Enter a valid price (0 or more).'
  errors.value = er
  if (Object.keys(er).length) return

  emit('submit', {
    name: form.name.trim(),
    categoryId: form.categoryId,
    price,
    description: form.description.trim(),
    imageUrl: form.imageUrl.trim(),
    available: form.available,
  })
}

const input = 'w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none'
const label = 'mb-1 block text-xs font-semibold text-slate-700'
</script>

<template>
  <div v-if="categories.length === 0">
    <p class="text-sm text-slate-600">Create a category first, then you can add items to it.</p>
    <div class="mt-4 flex justify-end">
      <button type="button" class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50" @click="emit('cancel')">Close</button>
    </div>
  </div>

  <form v-else class="space-y-4" novalidate @submit.prevent="submit">
    <div>
      <label for="item-name" :class="label">Item name *</label>
      <input id="item-name" v-model="form.name" maxlength="60" autofocus :class="input" />
      <p v-if="errors.name" class="mt-1 text-xs text-rose-600">{{ errors.name }}</p>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div>
        <label for="item-cat" :class="label">Category *</label>
        <select id="item-cat" v-model="form.categoryId" :class="input">
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <p v-if="errors.categoryId" class="mt-1 text-xs text-rose-600">{{ errors.categoryId }}</p>
      </div>
      <div>
        <label for="item-price" :class="label">Price (USD) *</label>
        <input id="item-price" v-model="form.price" type="number" min="0" step="0.01" inputmode="decimal" :class="input" />
        <p v-if="errors.price" class="mt-1 text-xs text-rose-600">{{ errors.price }}</p>
      </div>
    </div>

    <div>
      <label for="item-desc" :class="label">Description</label>
      <textarea id="item-desc" v-model="form.description" rows="3" maxlength="160" :class="[input, 'resize-y']"></textarea>
    </div>

    <div>
      <label for="item-img" :class="label">Image URL</label>
      <input id="item-img" v-model="form.imageUrl" placeholder="https://..." :class="input" />
    </div>

    <label class="flex items-center gap-2 text-xs font-semibold text-slate-700">
      <input v-model="form.available" type="checkbox" class="size-4 accent-emerald-800" />
      Available for ordering
    </label>

    <div class="flex justify-end gap-2 pt-1">
      <button type="button" class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50" @click="emit('cancel')">Cancel</button>
      <button type="submit" class="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900">
        {{ initial ? 'Save changes' : 'Add item' }}
      </button>
    </div>
  </form>
</template>
