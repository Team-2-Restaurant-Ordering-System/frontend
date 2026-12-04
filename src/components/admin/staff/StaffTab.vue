<script setup>
import { UserPlus } from '@lucide/vue'
import StaffForm from './StaffForm.vue'
import StaffTable from './StaffTable.vue'

defineProps({
  staff: { type: Array, required: true },
  totalStaff: { type: Number, required: true },
  activeStaffCount: { type: Number, required: true },
  roles: { type: Array, required: true },
  search: { type: String, required: true },
  statusFilter: { type: String, required: true },
  showAddForm: { type: Boolean, required: true },
  staffForm: { type: Object, required: true },
  formError: { type: String, default: '' },
})
const emit = defineEmits([
  'update:search', 'update:statusFilter', 'update:staffForm',
  'toggle-add', 'add', 'cancel-add', 'edit', 'status-change', 'delete',
])
</script>

<template>
  <section class="mb-5 grid gap-4 sm:grid-cols-3">
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Total team members</p><p class="mt-2 text-2xl font-bold text-slate-900">{{ totalStaff }}</p></article>
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Active this week</p><p class="mt-2 text-2xl font-bold text-emerald-700">{{ activeStaffCount }}</p></article>
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs font-medium text-slate-500">Roles configured</p><p class="mt-2 text-2xl font-bold text-slate-900">{{ roles.length }}</p></article>
  </section>

  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div><h2 class="font-bold text-slate-900">Team directory</h2><p class="mt-0.5 text-xs text-slate-500">Manage team details and account access.</p></div>
      <button type="button" class="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900" @click="emit('toggle-add')"><UserPlus :size="15" /> Add staff member</button>
    </div>
    <StaffForm v-if="showAddForm" :model-value="staffForm" :roles="roles" :error="formError" @update:model-value="emit('update:staffForm', $event)" @submit="emit('add')" @cancel="emit('cancel-add')" />
    <StaffTable :staff="staff" :total="totalStaff" :search="search" :status-filter="statusFilter" @update:search="emit('update:search', $event)" @update:status-filter="emit('update:statusFilter', $event)" @edit="emit('edit', $event)" @status-change="emit('status-change', $event)" @delete="emit('delete', $event)" />
  </section>
</template>