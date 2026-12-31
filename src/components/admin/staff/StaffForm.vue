<script setup>
import { computed } from 'vue'
import { X } from '@lucide/vue'

const STAFF_ROLE_NAMES = new Set(['waiter', 'kitchen', 'cashier', 'bar'])

const props = defineProps({
  modelValue: { type: Object, required: true },
  roles: { type: Array, required: true },
  error: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const assignableRoles = computed(() => {
  const filtered = props.roles.filter((r) =>
    STAFF_ROLE_NAMES.has(String(r.name || '').toLowerCase()),
  )
  return filtered.length ? filtered : props.roles
})

function update(field, value) {
  emit('update:modelValue', { ...props.modelValue, [field]: value })
}
</script>

<template>
  <form class="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-6" @submit.prevent="emit('submit')">
    <input :value="modelValue.name" aria-label="Staff name" required maxlength="80" placeholder="Full name" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600" @input="update('name', $event.target.value)" />
    <input :value="modelValue.email" aria-label="Staff email" type="email" required maxlength="120" placeholder="Email address" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600" @input="update('email', $event.target.value)" />
    <input :value="modelValue.password" aria-label="Password" type="password" required minlength="8" placeholder="Password (min 8 chars)" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600" @input="update('password', $event.target.value)" />
    <select :value="modelValue.role" aria-label="Staff role" required class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600" @change="update('role', $event.target.value)">
      <option value="" disabled>Select role</option>
      <option v-for="role in assignableRoles" :key="role.id || role.name" :value="role.name">{{ role.name }}</option>
    </select>
    <select :value="modelValue.department" aria-label="Staff department" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600" @change="update('department', $event.target.value)">
      <option>Floor</option>
      <option>Kitchen</option>
      <option>Bar</option>
      <option>Front of house</option>
    </select>
    <div class="flex gap-2">
      <button type="submit" class="flex-1 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900">Add member</button>
      <button type="button" aria-label="Cancel adding staff" class="rounded-lg border border-slate-200 px-3 text-slate-500 hover:bg-white" @click="emit('cancel')"><X :size="16" /></button>
    </div>
    <p v-if="error" role="alert" class="text-xs text-rose-600 sm:col-span-2 lg:col-span-6">{{ error }}</p>
  </form>
</template>
