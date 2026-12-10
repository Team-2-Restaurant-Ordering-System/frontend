<script setup>
import { ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Save } from '@lucide/vue'

const saved = ref(false)
const profile = ref({
  name: 'Ava Chen',
  email: 'ava.chen@savorytable.com',
  phone: '+1 555 010 2041',
  role: 'Waiter',
  shift: 'Lunch',
})
function saveProfile() {
  saved.value = true
  setTimeout(() => { saved.value = false }, 2000)
}
</script>

<template>
  <WaiterLayout>
    <div v-if="saved" class="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Profile saved</div>
    <div class="mb-5"><p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Account</p><h1 class="mt-1 text-2xl font-bold text-slate-900">My Profile</h1></div>
    <section class="max-w-3xl rounded-xl border border-slate-200 bg-white p-5">
      <div class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-5">
        <div class="grid size-14 place-items-center rounded-full bg-violet-100 text-base font-bold text-violet-700">AC</div>
        <div><p class="text-sm font-bold text-slate-900">{{ profile.name }}</p><p class="mt-0.5 text-xs text-slate-500">{{ profile.role }} · {{ profile.shift }} shift</p></div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="text-xs font-semibold text-slate-700">Full name<input v-model="profile.name" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
        <label class="text-xs font-semibold text-slate-700">Email<input v-model="profile.email" type="email" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
        <label class="text-xs font-semibold text-slate-700">Phone<input v-model="profile.phone" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
        <label class="text-xs font-semibold text-slate-700">Shift<select v-model="profile.shift" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal"><option>Breakfast</option><option>Lunch</option><option>Dinner</option></select></label>
      </div>
      <button type="button" class="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-950 px-4 py-2 text-xs font-semibold text-white" @click="saveProfile"><Save :size="14" /> Save profile</button>
    </section>
  </WaiterLayout>
</template>