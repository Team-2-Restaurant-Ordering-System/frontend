<script setup>
import { ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { Save } from '@lucide/vue'

const saved = ref(false)
const settings = ref({
  notifications: true,
  soundAlerts: true,
  compactView: false,
  language: 'English',
  timezone: 'Asia/Bangkok (GMT+7)',
})
function saveSettings() {
  saved.value = true
  setTimeout(() => { saved.value = false }, 2000)
}
</script>

<template>
  <WaiterLayout>
    <div v-if="saved" class="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Settings saved</div>
    <div class="mb-5"><p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Account</p><h1 class="mt-1 text-2xl font-bold text-slate-900">Settings</h1></div>
    <section class="max-w-2xl rounded-xl border border-slate-200 bg-white p-5">
      <h2 class="text-sm font-bold text-slate-900">Waiter preferences</h2>
      <div class="mt-4 divide-y divide-slate-100">
        <label class="flex items-center justify-between py-3 text-xs font-semibold text-slate-700">Notifications<input v-model="settings.notifications" type="checkbox" class="size-4 accent-emerald-800" /></label>
        <label class="flex items-center justify-between py-3 text-xs font-semibold text-slate-700">Sound alerts<input v-model="settings.soundAlerts" type="checkbox" class="size-4 accent-emerald-800" /></label>
        <label class="flex items-center justify-between py-3 text-xs font-semibold text-slate-700">Compact table view<input v-model="settings.compactView" type="checkbox" class="size-4 accent-emerald-800" /></label>
      </div>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <label class="text-xs font-semibold text-slate-700">Language<select v-model="settings.language" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal"><option>English</option><option>Khmer</option></select></label>
        <label class="text-xs font-semibold text-slate-700">Timezone<input v-model="settings.timezone" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
      </div>
      <button type="button" class="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-950 px-4 py-2 text-xs font-semibold text-white" @click="saveSettings"><Save :size="14" /> Save settings</button>
    </section>
  </WaiterLayout>
</template>