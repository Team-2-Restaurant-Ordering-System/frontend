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
  <WaiterLayout section="Account" title="Settings">
    <div v-if="saved" class="fixed bottom-5 right-5 z-50 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">Settings saved</div>

    <div class="mb-6">
      <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">Account</p>
      <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
      <p class="mt-1 text-sm text-slate-500">Customize alerts and floor display preferences.</p>
    </div>

    <section class="max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <h2 class="text-base font-bold text-slate-900">Waiter Preferences</h2>
      <div class="mt-4 divide-y divide-slate-100">
        <label class="flex items-center justify-between py-3.5 text-sm font-medium text-slate-700">
          Notifications
          <input v-model="settings.notifications" type="checkbox" class="size-4 accent-emerald-800" />
        </label>
        <label class="flex items-center justify-between py-3.5 text-sm font-medium text-slate-700">
          Sound alerts
          <input v-model="settings.soundAlerts" type="checkbox" class="size-4 accent-emerald-800" />
        </label>
        <label class="flex items-center justify-between py-3.5 text-sm font-medium text-slate-700">
          Compact table view
          <input v-model="settings.compactView" type="checkbox" class="size-4 accent-emerald-800" />
        </label>
      </div>

      <div class="mt-5 grid gap-4 sm:grid-cols-2">
        <label class="text-xs font-semibold text-slate-700">
          Language
          <select v-model="settings.language" class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-700 focus:bg-white">
            <option>English</option>
            <option>Khmer</option>
          </select>
        </label>
        <label class="text-xs font-semibold text-slate-700">
          Timezone
          <input v-model="settings.timezone" class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-700 focus:bg-white" />
        </label>
      </div>

      <button type="button" class="btn-3d-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white" @click="saveSettings">
        <Save :size="15" /> Save Settings
      </button>
    </section>
  </WaiterLayout>
</template>
