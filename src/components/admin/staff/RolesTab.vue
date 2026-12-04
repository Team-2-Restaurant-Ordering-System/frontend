<script setup>
import { Check, X } from '@lucide/vue'

defineProps({
  roles: { type: Array, required: true },
  permissionNames: { type: Array, required: true },
})
const emit = defineEmits(['toggle-permission'])
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="border-b border-slate-100 p-5"><h2 class="font-bold text-slate-900">Roles & permissions</h2><p class="mt-1 text-xs text-slate-500">Review role access and toggle permissions for each team role.</p></div>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[820px] text-left text-xs">
        <thead class="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr><th class="px-5 py-3">Role</th><th v-for="permission in permissionNames" :key="permission" class="px-3 py-3 text-center">{{ permission }}</th></tr></thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="role in roles" :key="role.name">
            <td class="px-5 py-4"><p class="font-semibold text-slate-800">{{ role.name }}</p><p class="mt-1 text-[10px] text-slate-500">{{ role.members }} members · {{ role.summary }}</p></td>
            <td v-for="permission in permissionNames" :key="permission" class="px-3 py-4 text-center">
              <button type="button" class="inline-grid size-8 place-items-center rounded-lg transition" :class="role.permissions[permission] ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-50 text-slate-300 hover:bg-slate-100 hover:text-slate-500'" :aria-label="`${role.permissions[permission] ? 'Revoke' : 'Grant'} ${permission} for ${role.name}`" :aria-pressed="role.permissions[permission]" @click="emit('toggle-permission', role, permission)">
                <Check v-if="role.permissions[permission]" :size="16" /><X v-else :size="15" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">Permission changes take effect immediately in this demo and are recorded in the audit log.</p>
  </section>
</template>