<script setup>
import { computed, onMounted, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Save } from '@lucide/vue'
import { useAuth } from '../../composables/useAuth'

const { user, roleName, fetchUser } = useAuth()
const saved = ref(false)
const profile = ref({
  name: user.value?.name || '',
  email: user.value?.email || '',
  phone: user.value?.phone || '',
  role: roleName.value || 'waiter',
  shift: localStorage.getItem('ros.waiter.shift') || 'Lunch',
})

const displayRole = computed(() => {
  const r = roleName.value || profile.value.role || 'waiter'
  return r.charAt(0).toUpperCase() + r.slice(1)
})

const initials = computed(() =>
  (profile.value.name || 'W')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join(''),
)

onMounted(async () => {
  const current = await fetchUser(true)
  if (current) {
    profile.value.name = current.name || ''
    profile.value.email = current.email || ''
    profile.value.phone = current.phone || ''
    profile.value.role = current.role?.name || profile.value.role
  }
})

function saveProfile() {
  localStorage.setItem('ros.waiter.shift', profile.value.shift)
  saved.value = true
  setTimeout(() => { saved.value = false }, 2000)
}
</script>

<template>
  <WaiterLayout section="Account" title="My Profile">
    <div v-if="saved" class="fixed bottom-5 right-5 z-50 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">Shift preference saved</div>

    <div class="mb-6">
      <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">Account</p>
      <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
      <p class="mt-1 text-sm text-slate-500">View your waiter account details and shift preference.</p>
    </div>

    <section class="max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div class="mb-6 flex items-center gap-4 border-b border-slate-100 pb-5">
        <div class="grid size-14 place-items-center rounded-full bg-emerald-800 text-base font-bold text-white shadow-sm">{{ initials }}</div>
        <div>
          <p class="text-base font-bold text-slate-900">{{ profile.name || 'Waiter Account' }}</p>
          <p class="mt-0.5 text-xs text-slate-500">{{ displayRole }} • {{ profile.shift }} shift</p>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <label class="text-xs font-semibold text-slate-700">
          Full name
          <input v-model="profile.name" readonly class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-slate-700 outline-none" />
        </label>
        <label class="text-xs font-semibold text-slate-700">
          Email
          <input v-model="profile.email" readonly type="email" class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-slate-700 outline-none" />
        </label>
        <label class="text-xs font-semibold text-slate-700">
          Phone
          <input v-model="profile.phone" readonly placeholder="Not set" class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-slate-700 outline-none" />
        </label>
        <label class="text-xs font-semibold text-slate-700">
          Shift
          <select v-model="profile.shift" class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-700 focus:bg-white">
            <option>Breakfast</option>
            <option>Lunch</option>
            <option>Dinner</option>
          </select>
        </label>
      </div>

      <button type="button" class="btn-3d-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white" @click="saveProfile">
        <Save :size="15" /> Save Shift
      </button>
    </section>
  </WaiterLayout>
</template>
