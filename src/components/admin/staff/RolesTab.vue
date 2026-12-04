<script setup>
import { Check, ShieldCheck, Users, X } from '@lucide/vue'

defineProps({
  roles: { type: Array, required: true },
  permissionNames: { type: Array, required: true },
})
const emit = defineEmits(['toggle-permission'])

function grantedCount(role) {
  return Object.values(role.permissions || {}).filter(Boolean).length
}
</script>

<template>
  <!-- Role Summary Cards -->
  <section class="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    <article
      v-for="role in roles"
      :key="role.name"
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
    >
      <div class="flex items-center justify-between">
        <span class="text-sm font-bold text-slate-900">{{ role.name }}</span>
        <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
          <Users :size="11" />
          {{ role.members }}
        </span>
      </div>
      <p class="mt-1.5 line-clamp-2 text-xs text-slate-500">{{ role.summary }}</p>
      <div class="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
        <span class="text-slate-400">Access Level</span>
        <span class="font-semibold text-slate-700">
          {{ grantedCount(role) }} / {{ permissionNames.length }} permissions
        </span>
      </div>
    </article>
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
