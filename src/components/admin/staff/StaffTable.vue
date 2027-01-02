<script setup>
import { computed, ref } from 'vue'
import { Edit3, Search, Trash2 } from '@lucide/vue'
import { isCoreProtectedEmail, isProtectedStaffAccount } from '../../../data/staffData'

const props = defineProps({
  staff: { type: Array, required: true },
  total: { type: Number, required: true },
  roles: { type: Array, default: () => [] },
  currentUserId: { type: [Number, String], default: null },
  selectedIds: { type: Array, default: () => [] },
  search: { type: String, required: true },
  roleFilter: { type: String, default: 'All roles' },
  hideOtherAdmins: { type: Boolean, default: false },
  statusFilter: { type: String, required: true },
})
const emit = defineEmits([
  'update:search',
  'update:roleFilter',
  'update:hideOtherAdmins',
  'update:statusFilter',
  'update:selectedIds',
  'edit',
  'status-change',
  'delete',
  'bulk-delete',
])

function isProtectedUser(member) {
  return isProtectedStaffAccount(member, props.currentUserId)
}

const selectableIds = computed(() =>
  props.staff.filter((m) => !isProtectedUser(m)).map((m) => m.id),
)

const selectedSet = computed(() => new Set(props.selectedIds))

const allSelected = computed(
  () => selectableIds.value.length > 0 && selectableIds.value.every((id) => selectedSet.value.has(id)),
)

const lastClickedId = ref(null)

function toggleSelectAll(checked) {
  lastClickedId.value = null
  if (!checked) {
    const visibleSet = new Set(selectableIds.value)
    emit(
      'update:selectedIds',
      props.selectedIds.filter((id) => !visibleSet.has(id)),
    )
    return
  }
  const merged = new Set([...props.selectedIds, ...selectableIds.value])
  emit('update:selectedIds', Array.from(merged))
}

function applyRowSelection(member, index, willCheck, shiftKey) {
  if (isProtectedUser(member)) return
  const anchorIdx =
    lastClickedId.value !== null
      ? props.staff.findIndex((m) => m.id === lastClickedId.value)
      : -1

  if (shiftKey && anchorIdx !== -1) {
    const start = Math.min(anchorIdx, index)
    const end = Math.max(anchorIdx, index)
    const rangeIds = props.staff
      .slice(start, end + 1)
      .filter((m) => !isProtectedUser(m))
      .map((m) => m.id)
    const rangeSet = new Set(rangeIds)

    if (willCheck) {
      const merged = new Set([...props.selectedIds, ...rangeIds])
      emit('update:selectedIds', Array.from(merged))
    } else {
      emit(
        'update:selectedIds',
        props.selectedIds.filter((id) => !rangeSet.has(id)),
      )
    }
    return
  }

  lastClickedId.value = member.id
  if (willCheck) {
    if (!selectedSet.value.has(member.id)) {
      emit('update:selectedIds', [...props.selectedIds, member.id])
    }
  } else {
    emit(
      'update:selectedIds',
      props.selectedIds.filter((id) => id !== member.id),
    )
  }
}

function handleRowCheckboxClick(member, index, event) {
  const willCheck = Boolean(event?.target?.checked)
  applyRowSelection(member, index, willCheck, Boolean(event?.shiftKey))
}

function handleRowClick(member, index, event) {
  if (isProtectedUser(member)) return
  if (event?.target?.closest('button, a, input, select, textarea, label')) return
  const willCheck = !selectedSet.value.has(member.id)
  applyRowSelection(member, index, willCheck, Boolean(event?.shiftKey))
}
</script>

<template>
  <div>
    <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
      <label class="relative flex-1">
        <Search :size="15" class="absolute left-3 top-2.5 text-slate-400" />
        <input :value="search" type="search" placeholder="Search ID, name, email, role..." class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-600" @input="emit('update:search', $event.target.value)" />
      </label>
      <label class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
        <input :checked="hideOtherAdmins" type="checkbox" class="size-3.5 accent-emerald-700" @change="emit('update:hideOtherAdmins', $event.target.checked)" />
        <span>Hide other admins</span>
      </label>
      <select :value="roleFilter" aria-label="Filter users by role" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-emerald-600" @change="emit('update:roleFilter', $event.target.value)">
        <option>All roles</option>
        <option value="non_admin">Staff &amp; customers (no other admins)</option>
        <option v-for="role in roles" :key="role.id || role.name" :value="role.name">{{ role.name }}</option>
      </select>
      <select :value="statusFilter" aria-label="Filter staff by status" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-emerald-600" @change="emit('update:statusFilter', $event.target.value)">
        <option>All staff</option><option>Active</option><option>Inactive</option><option>On leave</option>
      </select>
    </div>

    <div v-if="selectedIds.length > 0" class="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 bg-rose-50/70 px-5 py-2.5 text-xs">
      <p class="font-semibold text-rose-900">
        {{ selectedIds.length }} account(s) selected
      </p>
      <div class="flex items-center gap-2">
        <button type="button" class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50" @click="lastClickedId = null; emit('update:selectedIds', [])">
          Clear selection
        </button>
        <button type="button" class="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700" @click="emit('bulk-delete')">
          <Trash2 :size="13" />
          Delete Selected ({{ selectedIds.length }})
        </button>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[780px] text-left text-xs">
        <thead class="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
          <tr>
            <th class="w-10 px-4 py-3 text-center">
              <input
                type="checkbox"
                :checked="allSelected"
                :disabled="selectableIds.length === 0"
                aria-label="Select all users"
                class="size-4 accent-emerald-700"
                @change="toggleSelectAll($event.target.checked)"
              />
            </th>
            <th class="px-3 py-3">ID</th><th class="px-5 py-3">Name</th><th class="px-4 py-3">Role</th><th class="px-4 py-3">Department</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Last active</th><th class="px-5 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="select-none divide-y divide-slate-100">
          <tr
            v-for="(member, rowIndex) in staff"
            :key="member.id"
            :class="[
              selectedSet.has(member.id) ? 'bg-rose-50/40' : 'hover:bg-slate-50/70',
              isProtectedUser(member) ? '' : 'cursor-pointer',
            ]"
            @click="handleRowClick(member, rowIndex, $event)"
          >
            <td class="px-4 py-3.5 text-center">
              <input
                type="checkbox"
                :checked="selectedSet.has(member.id)"
                :disabled="isProtectedUser(member)"
                :aria-label="`Select ${member.name}`"
                class="size-4 accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                @click.stop="handleRowCheckboxClick(member, rowIndex, $event)"
              />
            </td>
            <td class="px-3 py-3.5 font-mono text-[11px] font-bold text-[#1D4D3E]">#{{ member.id }}</td>
            <td class="px-5 py-3.5"><div class="flex items-center gap-3"><span class="grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-bold" :class="member.color">{{ member.initials }}</span><div><p class="flex items-center gap-1.5 font-semibold text-slate-800"><span>{{ member.name }}</span><span v-if="currentUserId !== null && Number(member.id) === Number(currentUserId)" class="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">You</span><span v-else-if="isCoreProtectedEmail(member.email)" class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">Protected</span></p><p class="mt-0.5 text-[11px] text-slate-500">{{ member.email }}</p></div></div></td>
            <td class="px-4 py-3.5"><span class="rounded-full bg-[#EFEAD8] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#1D4D3E]">{{ member.role }}</span></td><td class="px-4 py-3.5 text-slate-600">{{ member.department }}</td>
            <td class="px-4 py-3.5"><span class="rounded-full px-2.5 py-1 text-[10px] font-semibold" :class="member.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : member.status === 'On leave' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'">{{ member.status }}</span></td>
            <td class="px-4 py-3.5 text-slate-500">{{ member.lastSeen }}</td>
            <td class="px-5 py-3.5">
              <div class="flex justify-end gap-1.5">
                <button type="button" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-800" @click="emit('edit', member)"><Edit3 :size="12" /> Edit</button>
                <button v-if="member.status !== 'On leave'" type="button" :disabled="isProtectedUser(member)" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:border-amber-300 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40" @click="emit('status-change', member)">{{ member.status === 'Active' ? 'Deactivate' : 'Activate' }}</button>
                <button type="button" :disabled="isProtectedUser(member)" class="inline-grid size-7 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40" :aria-label="`Delete ${member.name}`" @click="emit('delete', member)"><Trash2 :size="13" /></button>
              </div>
            </td>
          </tr>
          <tr v-if="staff.length === 0"><td colspan="8" class="px-5 py-12 text-center text-slate-500">No user accounts match your search.</td></tr>
        </tbody>
      </table>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
      <span>Showing {{ staff.length }} of {{ total }} accounts</span>
      <span>Tip: Click a row or box, then <strong>Shift + Click</strong> another to select a range.</span>
    </div>
  </div>
</template>