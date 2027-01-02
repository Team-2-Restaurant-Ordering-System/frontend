<script setup>
import { ref } from 'vue'
import { Check, Edit3, Plus, RotateCcw, ShieldCheck, Trash2, Users, X } from '@lucide/vue'

defineProps({
  roles: { type: Array, required: true },
  permissionNames: { type: Array, required: true },
  error: { type: String, default: '' },
})
const emit = defineEmits(['toggle-permission', 'create-role', 'update-role', 'delete-role', 'reset-admins'])

const showEditor = ref(false)
const editingRole = ref(null)
const form = ref({ name: '', description: '' })

function grantedCount(role) {
  return Object.values(role.permissions || {}).filter(Boolean).length
}

function isProtectedRole(role) {
  const n = String(role?.name || '').toLowerCase()
  return n === 'admin' || n === 'customer'
}

function openCreate() {
  editingRole.value = null
  form.value = { name: '', description: '' }
  showEditor.value = true
}

function openEdit(role) {
  editingRole.value = role
  form.value = {
    name: role.name || '',
    description: role.description || '',
  }
  showEditor.value = true
}

function closeEditor() {
  showEditor.value = false
  editingRole.value = null
}

function submitEditor() {
  if (editingRole.value) {
    emit('update-role', {
      id: editingRole.value.id,
      name: form.value.name,
      description: form.value.description,
      onDone: closeEditor,
    })
  } else {
    emit('create-role', {
      name: form.value.name,
      description: form.value.description,
      onDone: closeEditor,
    })
  }
}
</script>

<template>
  <!-- Role Summary Header & Cards -->
  <section class="mb-6">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs font-medium text-slate-500">Create roles, edit descriptions, delete unused custom roles, or toggle capabilities below.</p>
      <button
        type="button"
        class="btn-3d-primary"
        @click="openCreate"
      >
        <Plus :size="15" />
        New Role
      </button>
    </div>

    <p v-if="error" role="alert" class="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
      {{ error }}
    </p>

    <form
      v-if="showEditor"
      class="mb-4 grid gap-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-2xs sm:grid-cols-[180px_1fr_auto]"
      @submit.prevent="submitEditor"
    >
      <label class="text-xs font-semibold text-slate-700">
        Role name
        <input
          v-model="form.name"
          required
          maxlength="50"
          :disabled="editingRole && String(editingRole.name).toLowerCase() === 'admin'"
          placeholder="e.g. manager"
          class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-emerald-600 disabled:bg-slate-50 disabled:text-slate-400"
        />
      </label>
      <label class="text-xs font-semibold text-slate-700">
        Description
        <input
          v-model="form.description"
          maxlength="255"
          placeholder="Brief description of what this role can do"
          class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-emerald-600"
        />
      </label>
      <div class="flex items-end gap-2">
        <button type="submit" class="btn-3d-primary">
          {{ editingRole ? 'Update Role' : 'Create Role' }}
        </button>
        <button
          type="button"
          class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          @click="closeEditor"
        >
          Cancel
        </button>
      </div>
    </form>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <article
        v-for="role in roles"
        :key="role.id || role.name"
        class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-1.5">
            <span class="truncate text-sm font-bold text-slate-900">{{ role.name }}</span>
            <span
              v-if="isProtectedRole(role)"
              class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500"
            >
              System
            </span>
          </div>
          <router-link
            :to="`/admin/staff?role=${encodeURIComponent(role.name)}`"
            class="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100"
            :title="`View all ${role.name} users`"
          >
            <Users :size="11" />
            {{ role.members }}
          </router-link>
        </div>
        <p class="mt-1.5 line-clamp-2 text-xs text-slate-500">{{ role.summary }}</p>
        <div class="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
          <span class="font-semibold text-slate-700">
            {{ grantedCount(role) }} / {{ permissionNames.length }} permissions
          </span>
          <div class="flex items-center gap-1">
            <button
              v-if="String(role.name).toLowerCase() === 'admin' && role.members > 1"
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800 hover:bg-amber-100"
              title="Remove extra test admin accounts and keep only primary admin"
              aria-label="Reset extra admins"
              @click="emit('reset-admins', role)"
            >
              <RotateCcw :size="11" />
              Reset
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-800"
              :aria-label="`Update role ${role.name}`"
              @click="openEdit(role)"
            >
              <Edit3 :size="11" />
              Edit
            </button>
            <button
              type="button"
              :disabled="isProtectedRole(role) || role.members > 0"
              :title="isProtectedRole(role) ? 'System role cannot be deleted' : role.members > 0 ? 'Reassign users before deleting this role' : `Delete ${role.name}`"
              class="inline-grid size-6 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
              :aria-label="`Delete role ${role.name}`"
              @click="emit('delete-role', role)"
            >
              <Trash2 :size="11" />
            </button>
          </div>
        </div>
      </article>
    </div>
  </section>

  <!-- Permission Matrix -->
  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
    <div class="flex items-center justify-between border-b border-slate-100 p-5">
      <div>
        <h2 class="flex items-center gap-2 text-base font-bold text-slate-900">
          <ShieldCheck :size="17" class="text-emerald-700" />
          Permission Matrix
        </h2>
        <p class="mt-0.5 text-xs text-slate-500">Click any cell to grant or revoke a permission for a role.</p>
      </div>
      <span class="hidden rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600 sm:inline-block">
        {{ roles.length }} Roles · {{ permissionNames.length }} Capabilities
      </span>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[820px] text-left text-xs">
        <thead class="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <tr>
            <th class="px-5 py-3.5">Role</th>
            <th v-for="permission in permissionNames" :key="permission" class="px-3 py-3.5 text-center">
              {{ permission }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="role in roles" :key="role.name" class="transition hover:bg-slate-50/70">
            <td class="px-5 py-4">
              <p class="font-bold text-slate-900">{{ role.name }}</p>
              <p class="mt-0.5 text-[11px] text-slate-500">{{ role.members }} members</p>
            </td>
            <td v-for="permission in permissionNames" :key="permission" class="px-3 py-4 text-center">
              <button
                type="button"
                class="inline-grid size-8 place-items-center rounded-lg border transition"
                :class="
                  role.permissions[permission]
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-slate-200/70 bg-slate-50 text-slate-300 hover:bg-slate-100 hover:text-slate-500'
                "
                :aria-label="`${role.permissions[permission] ? 'Revoke' : 'Grant'} ${permission} for ${role.name}`"
                :aria-pressed="role.permissions[permission]"
                @click="emit('toggle-permission', role, permission)"
              >
                <Check v-if="role.permissions[permission]" :size="15" />
                <X v-else :size="14" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-[11px] text-slate-500">
      Permission updates take effect immediately and are recorded in the Audit Log.
    </p>
  </section>
</template>
