<script setup>
import { computed } from 'vue'
import { Save, X } from '@lucide/vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  roles: { type: Array, required: true },
  error: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'save', 'close'])

const assignableRoles = computed(() => props.roles)

function update(field, value) {
  emit('update:modelValue', { ...props.modelValue, [field]: value })
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="edit-staff-title" @click.self="emit('close')">
    <form class="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl" @submit.prevent="emit('save')">
      <div class="mb-5 flex items-start justify-between border-b border-slate-100 pb-4">
        <div><p class="text-[10px] font-semibold uppercase tracking-widest text-emerald-700">User &amp; Team Directory</p><h2 id="edit-staff-title" class="mt-1 text-lg font-bold text-slate-900">Update user account</h2></div>
        <button type="button" class="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close edit form" @click="emit('close')"><X :size="17" /></button>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="text-xs font-semibold text-slate-700">Full name<input :value="modelValue.name" required maxlength="80" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @input="update('name', $event.target.value)" /></label>
        <label class="text-xs font-semibold text-slate-700">Email address<input :value="modelValue.email" type="email" required maxlength="120" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @input="update('email', $event.target.value)" /></label>
        <label class="text-xs font-semibold text-slate-700">Role
          <select :value="modelValue.role" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @change="update('role', $event.target.value)">
            <option v-for="role in assignableRoles" :key="role.id || role.name" :value="role.name">{{ role.name }}</option>
          </select>
        </label>
        <label class="text-xs font-semibold text-slate-700">Department<select :value="modelValue.department" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @change="update('department', $event.target.value)"><option>Floor</option><option>Kitchen</option><option>Bar</option><option>Front of house</option><option>Management</option></select></label>
        <label class="text-xs font-semibold text-slate-700">Status<select :value="modelValue.status" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @change="update('status', $event.target.value)"><option>Active</option><option>Inactive</option></select></label>
        <label class="text-xs font-semibold text-slate-700">New password (optional)<input :value="modelValue.password || ''" type="password" minlength="8" placeholder="Leave blank to keep current" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @input="update('password', $event.target.value)" /></label>
      </div>
      <p v-if="error" role="alert" class="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ error }}</p>
      <div class="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button type="button" class="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50" @click="emit('close')">Cancel</button>
        <button type="submit" class="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"><Save :size="14" /> Save changes</button>
      </div>
    </form>
  </div>
</template>
