<script setup>
import { Edit3, Search, Trash2 } from '@lucide/vue'

defineProps({
  staff: { type: Array, required: true },
  total: { type: Number, required: true },
  roles: { type: Array, default: () => [] },
  currentUserId: { type: [Number, String], default: null },
  search: { type: String, required: true },
  roleFilter: { type: String, default: 'All roles' },
  statusFilter: { type: String, required: true },
})
const emit = defineEmits(['update:search', 'update:roleFilter', 'update:statusFilter', 'edit', 'status-change', 'delete'])
</script>

<template>
  <div>
    <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
      <label class="relative flex-1">
        <Search :size="15" class="absolute left-3 top-2.5 text-slate-400" />
        <input :value="search" type="search" placeholder="Search ID, name, email, role..." class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-600" @input="emit('update:search', $event.target.value)" />
      </label>
      <select :value="roleFilter" aria-label="Filter users by role" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-emerald-600" @change="emit('update:roleFilter', $event.target.value)">
        <option>All roles</option>
        <option v-for="role in roles" :key="role.id || role.name" :value="role.name">{{ role.name }}</option>
      </select>
      <select :value="statusFilter" aria-label="Filter staff by status" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-emerald-600" @change="emit('update:statusFilter', $event.target.value)">
        <option>All staff</option><option>Active</option><option>Inactive</option><option>On leave</option>
      </select>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[760px] text-left text-xs">
        <thead class="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr><th class="px-4 py-3">ID</th><th class="px-5 py-3">Name</th><th class="px-4 py-3">Role</th><th class="px-4 py-3">Department</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Last active</th><th class="px-5 py-3 text-right">Actions</th></tr></thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="member in staff" :key="member.id" class="hover:bg-slate-50/70">
            <td class="px-4 py-3.5 font-mono text-[11px] font-bold text-[#1D4D3E]">#{{ member.id }}</td>
            <td class="px-5 py-3.5"><div class="flex items-center gap-3"><span class="grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-bold" :class="member.color">{{ member.initials }}</span><div><p class="flex items-center gap-1.5 font-semibold text-slate-800"><span>{{ member.name }}</span><span v-if="currentUserId !== null && Number(member.id) === Number(currentUserId)" class="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">You</span></p><p class="mt-0.5 text-[11px] text-slate-500">{{ member.email }}</p></div></div></td>
            <td class="px-4 py-3.5"><span class="rounded-full bg-[#EFEAD8] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#1D4D3E]">{{ member.role }}</span></td><td class="px-4 py-3.5 text-slate-600">{{ member.department }}</td>
            <td class="px-4 py-3.5"><span class="rounded-full px-2.5 py-1 text-[10px] font-semibold" :class="member.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : member.status === 'On leave' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'">{{ member.status }}</span></td>
            <td class="px-4 py-3.5 text-slate-500">{{ member.lastSeen }}</td>
            <td class="px-5 py-3.5">
              <div class="flex justify-end gap-1.5">
                <button type="button" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-800" @click="emit('edit', member)"><Edit3 :size="12" /> Edit</button>
                <button v-if="member.status !== 'On leave'" type="button" :disabled="currentUserId !== null && Number(member.id) === Number(currentUserId)" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:border-amber-300 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40" @click="emit('status-change', member)">{{ member.status === 'Active' ? 'Deactivate' : 'Activate' }}</button>
                <button type="button" :disabled="currentUserId !== null && Number(member.id) === Number(currentUserId)" class="inline-grid size-7 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40" :aria-label="`Delete ${member.name}`" @click="emit('delete', member)"><Trash2 :size="13" /></button>
              </div>
            </td>
          </tr>
          <tr v-if="staff.length === 0"><td colspan="7" class="px-5 py-12 text-center text-slate-500">No user accounts match your search.</td></tr>
        </tbody>
      </table>
    </div>
    <div class="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">Showing {{ staff.length }} of {{ total }} accounts</div>
  </div>
</template>