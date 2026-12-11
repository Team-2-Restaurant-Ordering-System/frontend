<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import {
  Bell,
  CheckCircle2,
  ChefHat,
  Clock3,
  Printer,
  RefreshCw,
  Save,
} from '@lucide/vue'

const storageKey = 'culinaryos.kitchen.settings'
const stations = ['Hot Line / Grill', 'Sauté & Pasta', 'Garde Manger', 'Dessert & Bar']
const defaults = {
  station: stations[0],
  prepTargetMinutes: 15,
  delayedAlertMinutes: 20,
  soundAlerts: true,
  autoAcceptTickets: false,
  autoPrintTickets: true,
  showCompletedItems: true,
  compactTicketCards: false,
  acceptingOrders: true,
}

const settings = ref({ ...defaults })
const loadError = ref('')
const saveError = ref('')
const saved = ref(false)
let savedTimeout

function loadSettings() {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return { ...defaults }

    const stored = JSON.parse(raw)
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
      throw new TypeError('Saved kitchen settings must be an object.')
    }

    return {
      station: stations.includes(stored.station) ? stored.station : defaults.station,
      prepTargetMinutes: Number.isInteger(stored.prepTargetMinutes) ? stored.prepTargetMinutes : defaults.prepTargetMinutes,
      delayedAlertMinutes: Number.isInteger(stored.delayedAlertMinutes) ? stored.delayedAlertMinutes : defaults.delayedAlertMinutes,
      soundAlerts: typeof stored.soundAlerts === 'boolean' ? stored.soundAlerts : defaults.soundAlerts,
      autoAcceptTickets: typeof stored.autoAcceptTickets === 'boolean' ? stored.autoAcceptTickets : defaults.autoAcceptTickets,
      autoPrintTickets: typeof stored.autoPrintTickets === 'boolean' ? stored.autoPrintTickets : defaults.autoPrintTickets,
      showCompletedItems: typeof stored.showCompletedItems === 'boolean' ? stored.showCompletedItems : defaults.showCompletedItems,
      compactTicketCards: typeof stored.compactTicketCards === 'boolean' ? stored.compactTicketCards : defaults.compactTicketCards,
      acceptingOrders: typeof stored.acceptingOrders === 'boolean' ? stored.acceptingOrders : defaults.acceptingOrders,
    }
  } catch (error) {
    console.error('Unable to load kitchen settings:', error)
    loadError.value = 'Saved settings could not be loaded. Default settings are shown.'
    return { ...defaults }
  }
}

function saveSettings() {
  saveError.value = ''
  saved.value = false

  if (!Number.isInteger(settings.value.prepTargetMinutes)
    || settings.value.prepTargetMinutes < 1
    || settings.value.prepTargetMinutes > 120) {
    saveError.value = 'Prep target must be a whole number between 1 and 120 minutes.'
    return
  }

  if (!Number.isInteger(settings.value.delayedAlertMinutes)
    || settings.value.delayedAlertMinutes <= settings.value.prepTargetMinutes
    || settings.value.delayedAlertMinutes > 240) {
    saveError.value = 'Delay alert must be greater than the prep target and no more than 240 minutes.'
    return
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(settings.value))
    saved.value = true
    window.clearTimeout(savedTimeout)
    savedTimeout = window.setTimeout(() => { saved.value = false }, 2500)
  } catch (error) {
    console.error('Unable to save kitchen settings:', error)
    saveError.value = 'Settings could not be saved in this browser. Check storage permissions and try again.'
  }
}

function resetSettings() {
  settings.value = { ...defaults }
  saveError.value = ''
  saved.value = false
}

onMounted(() => {
  settings.value = loadSettings()
})

onUnmounted(() => {
  window.clearTimeout(savedTimeout)
})
</script>

<template>
  <KitchenRoleLayout active-page="settings" page-title="Settings">
    <section class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">Kitchen Operations</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Kitchen Settings</h1>
        <p class="mt-1 text-sm text-slate-500">Configure your station, ticket timing, and kitchen display preferences.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700" @click="resetSettings">
          <RefreshCw :size="14" /> Reset changes
        </button>
        <button type="button" class="btn-3d-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white" @click="saveSettings">
          <Save :size="14" /> Save settings
        </button>
      </div>
    </section>

    <div v-if="saved" class="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800" role="status">
      <CheckCircle2 :size="16" /> Kitchen settings saved on this device.
    </div>
    <div v-if="loadError" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700" role="alert">{{ loadError }}</div>
    <div v-if="saveError" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700" role="alert">{{ saveError }}</div>

    <div class="grid gap-5 md:grid-cols-2">
      <!-- Kitchen station -->
      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <header class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ChefHat :size="18" /></span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">Kitchen station</h2>
            <p class="mt-0.5 text-xs text-slate-500">Set the default station for this kitchen terminal.</p>
          </div>
        </header>

        <label class="block text-xs font-semibold text-slate-700" for="station">Default station</label>
        <select
          id="station"
          v-model="settings.station"
          class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
        >
          <option v-for="station in stations" :key="station" :value="station">{{ station }}</option>
        </select>

        <label class="mt-5 flex cursor-pointer items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <span>
            <strong class="block text-xs font-semibold text-slate-800">Accept new tickets</strong>
            <small class="mt-0.5 block text-xs text-slate-500">Pause incoming tickets when this kitchen is unavailable.</small>
          </span>
          <input v-model="settings.acceptingOrders" type="checkbox" class="switch-input" />
        </label>
      </section>

      <!-- Ticket timing -->
      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <header class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><Clock3 :size="18" /></span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">Ticket timing</h2>
            <p class="mt-0.5 text-xs text-slate-500">Set prep targets and when tickets are marked delayed.</p>
          </div>
        </header>

        <div class="grid grid-cols-2 gap-4">
          <label class="block text-xs font-semibold text-slate-700" for="prep-target">
            Prep target <span class="font-normal text-slate-400">(minutes)</span>
            <input
              id="prep-target"
              v-model.number="settings.prepTargetMinutes"
              type="number"
              min="1"
              max="120"
              class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <label class="block text-xs font-semibold text-slate-700" for="delay-alert">
            Delay alert <span class="font-normal text-slate-400">(minutes)</span>
            <input
              id="delay-alert"
              v-model.number="settings.delayedAlertMinutes"
              type="number"
              min="2"
              max="240"
              class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </label>
        </div>
        <p class="mt-3 text-xs text-slate-500">The delay alert must be greater than the prep target.</p>
      </section>

      <!-- Ticket handling -->
      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <header class="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700"><Bell :size="18" /></span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">Ticket handling</h2>
            <p class="mt-0.5 text-xs text-slate-500">Choose how incoming kitchen tickets are handled.</p>
          </div>
        </header>

        <div class="divide-y divide-slate-100">
          <label class="flex cursor-pointer items-center justify-between gap-4 py-3">
            <span>
              <strong class="block text-xs font-semibold text-slate-800">Sound alerts</strong>
              <small class="mt-0.5 block text-xs text-slate-500">Play an alert when a new ticket arrives.</small>
            </span>
            <input v-model="settings.soundAlerts" type="checkbox" class="switch-input" />
          </label>
          <label class="flex cursor-pointer items-center justify-between gap-4 py-3">
            <span>
              <strong class="block text-xs font-semibold text-slate-800">Automatically accept tickets</strong>
              <small class="mt-0.5 block text-xs text-slate-500">Start preparing new tickets as soon as they arrive.</small>
            </span>
            <input v-model="settings.autoAcceptTickets" type="checkbox" class="switch-input" />
          </label>
          <label class="flex cursor-pointer items-center justify-between gap-4 pt-3">
            <span>
              <strong class="block text-xs font-semibold text-slate-800">Print incoming tickets</strong>
              <small class="mt-0.5 block text-xs text-slate-500">Send accepted tickets to the configured kitchen printer.</small>
            </span>
            <input v-model="settings.autoPrintTickets" type="checkbox" class="switch-input" />
          </label>
        </div>
      </section>

      <!-- Kitchen display -->
      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <header class="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
          <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Printer :size="18" /></span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">Kitchen display</h2>
            <p class="mt-0.5 text-xs text-slate-500">Adjust how ticket cards appear on this terminal.</p>
          </div>
        </header>

        <div class="divide-y divide-slate-100">
          <label class="flex cursor-pointer items-center justify-between gap-4 py-3">
            <span>
              <strong class="block text-xs font-semibold text-slate-800">Show completed items</strong>
              <small class="mt-0.5 block text-xs text-slate-500">Keep completed dishes visible on active tickets.</small>
            </span>
            <input v-model="settings.showCompletedItems" type="checkbox" class="switch-input" />
          </label>
          <label class="flex cursor-pointer items-center justify-between gap-4 pt-3">
            <span>
              <strong class="block text-xs font-semibold text-slate-800">Compact ticket cards</strong>
              <small class="mt-0.5 block text-xs text-slate-500">Fit more tickets on screen with reduced spacing.</small>
            </span>
            <input v-model="settings.compactTicketCards" type="checkbox" class="switch-input" />
          </label>
        </div>
      </section>
    </div>

    <p class="mt-4 text-xs text-slate-500">Settings are stored locally in this browser. They do not update other kitchen terminals.</p>
  </KitchenRoleLayout>
</template>

<style scoped>
.switch-input {
  position: relative;
  width: 38px;
  height: 22px;
  flex: 0 0 auto;
  appearance: none;
  border: 0;
  border-radius: 99px;
  background: #cbd5e1;
  cursor: pointer;
  transition: background 0.15s ease;
}
.switch-input::after {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
  content: "";
  transition: transform 0.15s ease;
}
.switch-input:checked {
  background: #065f46;
}
.switch-input:checked::after {
  transform: translateX(16px);
}
.switch-input:focus-visible {
  outline: 3px solid rgb(6 95 70 / 0.3);
  outline-offset: 2px;
}
</style>
