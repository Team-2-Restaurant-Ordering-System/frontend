<script setup>
import { ShieldCheck, UserCheck, UserPlus, Users } from '@lucide/vue'
import StaffForm from './StaffForm.vue'
import StaffTable from './StaffTable.vue'

defineProps({
  staff: { type: Array, required: true },
  totalStaff: { type: Number, required: true },
  activeStaffCount: { type: Number, required: true },
  roles: { type: Array, required: true },
  currentUserId: { type: [Number, String], default: null },
  selectedIds: { type: Array, default: () => [] },
  search: { type: String, required: true },
  roleFilter: { type: String, default: 'All roles' },
  hideOtherAdmins: { type: Boolean, default: false },
  statusFilter: { type: String, required: true },
  showAddForm: { type: Boolean, required: true },
  staffForm: { type: Object, required: true },
  formError: { type: String, default: '' },
})

const emit = defineEmits([
  'update:search',
  'update:roleFilter',
  'update:hideOtherAdmins',
  'update:statusFilter',
  'update:selectedIds',
  'update:staffForm',
  'toggle-add',
  'add',
  'cancel-add',
  'edit',
  'status-change',
  'delete',
  'bulk-delete',
])
</script>

<template>
  <section class="mb-6 grid gap-4 sm:grid-cols-3">
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Total Team Members</span>
        <span class="grid size-7 place-items-center rounded-lg bg-slate-100 text-slate-600">
          <Users :size="14" />
        </span>
      </div>
      <p class="mt-2 text-2xl font-bold text-slate-900">{{ totalStaff }}</p>
      <p class="mt-0.5 text-[11px] text-slate-400">Across floor, kitchen &amp; bar</p>
    </article>

    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Active Accounts</span>
        <span class="grid size-7 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
          <UserCheck :size="14" />
        </span>
      </div>
      <p class="mt-2 text-2xl font-bold text-emerald-700">{{ activeStaffCount }}</p>
      <p class="mt-0.5 text-[11px] text-slate-400">Authorized for POS &amp; admin</p>
    </article>

    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Configured Roles</span>
        <span class="grid size-7 place-items-center rounded-lg bg-amber-50 text-amber-700">
          <ShieldCheck :size="14" />
        </span>
      </div>
      <p class="mt-2 text-2xl font-bold text-slate-900">{{ roles.length }}</p>
      <p class="mt-0.5 text-[11px] text-slate-400">Role-based permission groups</p>
    </article>
  </section>

  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
    <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-base font-bold text-slate-900">Team Directory</h2>
        <p class="mt-0.5 text-xs text-slate-500">Manage team details, role assignments, and account access.</p>
      </div>
      <button
        type="button"
        class="btn-3d-primary"
        @click="emit('toggle-add')"
      >
        <UserPlus :size="15" />
        Add Staff Member
      </button>
    </div>

    <StaffForm
      v-if="showAddForm"
      :model-value="staffForm"
      :roles="roles"
      :error="formError"
      @update:model-value="emit('update:staffForm', $event)"
      @submit="emit('add')"
      @cancel="emit('cancel-add')"
    />

    <StaffTable
      :staff="staff"
      :total="totalStaff"
      :roles="roles"
      :current-user-id="currentUserId"
      :selected-ids="selectedIds"
      :search="search"
      :role-filter="roleFilter"
      :hide-other-admins="hideOtherAdmins"
      :status-filter="statusFilter"
      @update:search="emit('update:search', $event)"
      @update:role-filter="emit('update:roleFilter', $event)"
      @update:hide-other-admins="emit('update:hideOtherAdmins', $event)"
      @update:status-filter="emit('update:statusFilter', $event)"
      @update:selected-ids="emit('update:selectedIds', $event)"
      @edit="emit('edit', $event)"
      @status-change="emit('status-change', $event)"
      @delete="emit('delete', $event)"
      @bulk-delete="emit('bulk-delete')"
    />
  </section>
</template>
