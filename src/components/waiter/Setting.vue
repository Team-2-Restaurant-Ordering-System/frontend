<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import WaiterLayout from './WaiterLayout.vue'
import { ZONES } from '../../composables/useTablesAndSessions'
import {
  Armchair,
  Bell,
  CheckCircle2,
  Clock3,
  Globe,
  ReceiptText,
  RefreshCw,
  Save,
  SlidersHorizontal,
} from '@lucide/vue'

const STORAGE_KEY = 'ros.waiter.settings'

const defaults = {
  floorDefaultView: 'cards', // 'cards' | 'list'
  defaultZone: 'All Zones',
  compactView: false,
  highlightCleaningTables: true,
  notifications: true,
  newQrOrderBanner: true,
  refreshIntervalSeconds: 15,
  defaultGuestCount: 2,
  autoOpenOrderDrawer: true,
  expandKitchenNotes: true,
  confirmCloseSession: true,
  language: 'English',
  timeFormat: '12-hour',
  timezone: 'Asia/Bangkok (GMT+7)',
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaults }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ...defaults }
    return {
      floorDefaultView: ['cards', 'list'].includes(parsed.floorDefaultView) ? parsed.floorDefaultView : defaults.floorDefaultView,
      defaultZone: typeof parsed.defaultZone === 'string' && parsed.defaultZone ? parsed.defaultZone : defaults.defaultZone,
      compactView: typeof parsed.compactView === 'boolean' ? parsed.compactView : defaults.compactView,
      highlightCleaningTables: typeof parsed.highlightCleaningTables === 'boolean' ? parsed.highlightCleaningTables : defaults.highlightCleaningTables,
      notifications: typeof parsed.notifications === 'boolean' ? parsed.notifications : defaults.notifications,
      newQrOrderBanner: typeof parsed.newQrOrderBanner === 'boolean' ? parsed.newQrOrderBanner : defaults.newQrOrderBanner,
      refreshIntervalSeconds: [0, 10, 15, 30, 60].includes(Number(parsed.refreshIntervalSeconds))
        ? Number(parsed.refreshIntervalSeconds)
        : defaults.refreshIntervalSeconds,
      defaultGuestCount: Number.isInteger(parsed.defaultGuestCount)
        ? Math.max(1, Math.min(20, parsed.defaultGuestCount))
        : defaults.defaultGuestCount,
      autoOpenOrderDrawer: typeof parsed.autoOpenOrderDrawer === 'boolean' ? parsed.autoOpenOrderDrawer : defaults.autoOpenOrderDrawer,
      expandKitchenNotes: typeof parsed.expandKitchenNotes === 'boolean' ? parsed.expandKitchenNotes : defaults.expandKitchenNotes,
      confirmCloseSession: typeof parsed.confirmCloseSession === 'boolean' ? parsed.confirmCloseSession : defaults.confirmCloseSession,
      language: ['English', 'Khmer'].includes(parsed.language) ? parsed.language : defaults.language,
      timeFormat: ['12-hour', '24-hour'].includes(parsed.timeFormat) ? parsed.timeFormat : defaults.timeFormat,
      timezone: typeof parsed.timezone === 'string' && parsed.timezone ? parsed.timezone : defaults.timezone,
    }
  } catch {
    return { ...defaults }
  }
}

const settings = ref(loadSettings())
const baseline = ref(JSON.stringify(settings.value))
const savedToast = ref(false)
const saveError = ref('')
let toastTimer = null

const hasUnsavedChanges = computed(() => JSON.stringify(settings.value) !== baseline.value)

function saveSettings() {
  saveError.value = ''
  const guests = Number(settings.value.defaultGuestCount)
  if (!Number.isInteger(guests) || guests < 1 || guests > 20) {
    saveError.value = 'Default party size must be a whole number between 1 and 20 guests.'
    return
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
    baseline.value = JSON.stringify(settings.value)
    savedToast.value = true
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      savedToast.value = false
    }, 2500)
  } catch {
    saveError.value = 'Settings could not be saved in this browser.'
  }
}

function resetSettings() {
  settings.value = { ...defaults }
  saveError.value = ''
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  baseline.value = JSON.stringify(settings.value)
  savedToast.value = true
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    savedToast.value = false
  }, 2200)
}

onMounted(() => {
  settings.value = loadSettings()
  baseline.value = JSON.stringify(settings.value)
})

onUnmounted(() => {
  window.clearTimeout(toastTimer)
})
</script>

<template>
  <WaiterLayout section="Account" title="Settings">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="savedToast"
        role="status"
        class="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#1D4D3E] px-4 py-2.5 text-xs font-semibold text-[#FAF7EE] shadow-xl"
      >
        <CheckCircle2 :size="15" class="text-[#F2C94C]" />
        <span>Waiter settings saved</span>
      </div>
    </Transition>

    <!-- Page Header -->
    <section class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Account · Floor Terminal</p>
          <span
            v-if="hasUnsavedChanges"
            class="rounded-full bg-[#F2C94C] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1D4D3E]"
          >
            Unsaved changes
          </span>
        </div>
        <h1 class="mt-1 text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Waiter Settings</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Customize floor layouts, pass alerts, ticket workflow, and regional preferences.</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-3d-secondary" @click="resetSettings">
          <RefreshCw :size="14" /> Reset Defaults
        </button>
        <button type="button" class="btn-3d-primary !px-5" @click="saveSettings">
          <Save :size="14" /> Save Settings
        </button>
      </div>
    </section>

    <div v-if="saveError" role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
      {{ saveError }}
    </div>

    <!-- Full-Width 2x2 Preference Bento Grid -->
    <div class="grid gap-5 lg:grid-cols-2">
      <!-- Card 1: Floor & Table Display -->
      <section class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs sm:p-6">
        <header class="mb-5 flex items-center gap-3 border-b border-[#EDE7D4] pb-4">
          <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]">
            <Armchair :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-[#1D4D3E]">Floor &amp; Table Display</h2>
            <p class="mt-0.5 text-xs text-[#5A6B62]">Control how tables and floor zones load by default.</p>
          </div>
        </header>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <p class="text-xs font-bold text-[#1D4D3E]">Default Floor Layout</p>
            <div class="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] p-1">
              <button
                type="button"
                class="rounded-lg py-2 text-xs font-bold transition"
                :class="settings.floorDefaultView === 'cards' ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
                @click="settings.floorDefaultView = 'cards'"
              >
                Grid Cards
              </button>
              <button
                type="button"
                class="rounded-lg py-2 text-xs font-bold transition"
                :class="settings.floorDefaultView === 'list' ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
                @click="settings.floorDefaultView = 'list'"
              >
                Compact Table
              </button>
            </div>
          </div>

          <label class="block text-xs font-bold text-[#1D4D3E]">
            Default Section Filter
            <select
              v-model="settings.defaultZone"
              class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E]"
            >
              <option>All Zones</option>
              <option v-for="zone in ZONES" :key="zone" :value="zone">{{ zone }}</option>
            </select>
          </label>
        </div>

        <div class="mt-5 divide-y divide-[#EDE7D4] border-t border-[#EDE7D4]">
          <label class="flex cursor-pointer items-center justify-between gap-4 py-3.5">
            <span>
              <strong class="block text-xs font-bold text-[#1D4D3E]">Compact floor cards</strong>
              <small class="mt-0.5 block text-xs text-[#5A6B62]">Show more restaurant tables per row on wide screens.</small>
            </span>
            <input v-model="settings.compactView" type="checkbox" class="switch-input" />
          </label>

          <label class="flex cursor-pointer items-center justify-between gap-4 pt-3.5">
            <span>
              <strong class="block text-xs font-bold text-[#1D4D3E]">Highlight cleaning &amp; reserved tables</strong>
              <small class="mt-0.5 block text-xs text-[#5A6B62]">Emphasize tables needing turn-over attention at the top.</small>
            </span>
            <input v-model="settings.highlightCleaningTables" type="checkbox" class="switch-input" />
          </label>
        </div>
      </section>

      <!-- Card 2: Alerts & Live Polling -->
      <section class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs sm:p-6">
        <header class="mb-5 flex items-center gap-3 border-b border-[#EDE7D4] pb-4">
          <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]">
            <Bell :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-[#1D4D3E]">Alerts &amp; Live Polling</h2>
            <p class="mt-0.5 text-xs text-[#5A6B62]">Tune kitchen pass notifications and refresh frequency.</p>
          </div>
        </header>

        <div class="divide-y divide-[#EDE7D4]">
          <label class="flex cursor-pointer items-center justify-between gap-4 pb-3.5">
            <span>
              <strong class="block text-xs font-bold text-[#1D4D3E]">Kitchen ready notifications</strong>
              <small class="mt-0.5 block text-xs text-[#5A6B62]">Show toast alerts when plated dishes are ready for pickup.</small>
            </span>
            <input v-model="settings.notifications" type="checkbox" class="switch-input" />
          </label>

          <label class="flex cursor-pointer items-center justify-between gap-4 pt-3.5">
            <span>
              <strong class="block text-xs font-bold text-[#1D4D3E]">QR table order callouts</strong>
              <small class="mt-0.5 block text-xs text-[#5A6B62]">Highlight incoming self-service QR orders on your list.</small>
            </span>
            <input v-model="settings.newQrOrderBanner" type="checkbox" class="switch-input" />
          </label>
        </div>

        <div class="mt-4 border-t border-[#EDE7D4] pt-4">
          <label class="block text-xs font-bold text-[#1D4D3E]">
            Live Poll Cadence
            <select
              v-model.number="settings.refreshIntervalSeconds"
              class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E]"
            >
              <option :value="10">Every 10 seconds (Fastest)</option>
              <option :value="15">Every 15 seconds (Recommended)</option>
              <option :value="30">Every 30 seconds</option>
              <option :value="60">Every 60 seconds</option>
              <option :value="0">Manual refresh only</option>
            </select>
          </label>
        </div>
      </section>

      <!-- Card 3: Order & Session Workflow -->
      <section class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs sm:p-6">
        <header class="mb-5 flex items-center gap-3 border-b border-[#EDE7D4] pb-4">
          <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]">
            <ReceiptText :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-[#1D4D3E]">Order &amp; Session Workflow</h2>
            <p class="mt-0.5 text-xs text-[#5A6B62]">Streamline table seating and order detail inspection.</p>
          </div>
        </header>

        <label class="block text-xs font-bold text-[#1D4D3E]" for="default-guests">
          Default Party Size <span class="font-normal text-[#6B7A72]">(1 – 20 guests)</span>
          <input
            id="default-guests"
            v-model.number="settings.defaultGuestCount"
            type="number"
            min="1"
            max="20"
            class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E] focus:ring-2 focus:ring-[#F2C94C]/50"
          />
        </label>

        <div class="mt-4 divide-y divide-[#EDE7D4] border-t border-[#EDE7D4]">
          <label class="flex cursor-pointer items-center justify-between gap-4 py-3.5">
            <span>
              <strong class="block text-xs font-bold text-[#1D4D3E]">Auto-open customer order drawer</strong>
              <small class="mt-0.5 block text-xs text-[#5A6B62]">Open full dish breakdown when selecting a table ticket.</small>
            </span>
            <input v-model="settings.autoOpenOrderDrawer" type="checkbox" class="switch-input" />
          </label>

          <label class="flex cursor-pointer items-center justify-between gap-4 py-3.5">
            <span>
              <strong class="block text-xs font-bold text-[#1D4D3E]">Expand kitchen &amp; allergy notes</strong>
              <small class="mt-0.5 block text-xs text-[#5A6B62]">Keep special item notes visible in compact order summaries.</small>
            </span>
            <input v-model="settings.expandKitchenNotes" type="checkbox" class="switch-input" />
          </label>

          <label class="flex cursor-pointer items-center justify-between gap-4 pt-3.5">
            <span>
              <strong class="block text-xs font-bold text-[#1D4D3E]">Confirm before closing sessions</strong>
              <small class="mt-0.5 block text-xs text-[#5A6B62]">Show a safety confirmation before clearing an active dining table.</small>
            </span>
            <input v-model="settings.confirmCloseSession" type="checkbox" class="switch-input" />
          </label>
        </div>
      </section>

      <!-- Card 4: Language & Regional Formatting -->
      <section class="flex flex-col justify-between rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs sm:p-6">
        <div>
          <header class="mb-5 flex items-center gap-3 border-b border-[#EDE7D4] pb-4">
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]">
              <Globe :size="18" />
            </span>
            <div>
              <h2 class="text-sm font-bold text-[#1D4D3E]">Language &amp; Time Formatting</h2>
              <p class="mt-0.5 text-xs text-[#5A6B62]">Regional display format for ticket timestamps and menus.</p>
            </div>
          </header>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class="text-xs font-bold text-[#1D4D3E]">
              Interface Language
              <select
                v-model="settings.language"
                class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E]"
              >
                <option>English</option>
                <option>Khmer</option>
              </select>
            </label>

            <label class="text-xs font-bold text-[#1D4D3E]">
              Clock Display
              <select
                v-model="settings.timeFormat"
                class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E]"
              >
                <option value="12-hour">12-hour (AM / PM)</option>
                <option value="24-hour">24-hour (00:00)</option>
              </select>
            </label>

            <label class="text-xs font-bold text-[#1D4D3E] sm:col-span-2">
              Terminal Timezone
              <div class="relative mt-1.5">
                <Clock3 :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
                <input
                  v-model="settings.timezone"
                  class="w-full rounded-xl border border-[#DFD7C1] bg-white py-2.5 pl-9 pr-3.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E]"
                />
              </div>
            </label>
          </div>
        </div>

        <div class="mt-6 flex items-center gap-3 rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] p-3.5 text-xs text-[#5A6B62]">
          <SlidersHorizontal :size="16" class="shrink-0 text-[#1D4D3E]" />
          <span>Preferences persist cleanly on this browser terminal between shifts.</span>
        </div>
      </section>
    </div>
  </WaiterLayout>
</template>

<style scoped>
.switch-input {
  position: relative;
  width: 40px;
  height: 22px;
  flex: 0 0 auto;
  appearance: none;
  border: 1px solid #d5ccb1;
  border-radius: 99px;
  background: #ede7d4;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.switch-input::after {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 2px rgb(29 77 62 / 0.22);
  content: "";
  transition: transform 0.15s ease;
}
.switch-input:checked {
  background: #1d4d3e;
  border-color: #15392e;
}
.switch-input:checked::after {
  background: #f2c94c;
  transform: translateX(18px);
}
.switch-input:focus-visible {
  outline: 3px solid rgb(242 201 76 / 0.55);
  outline-offset: 2px;
}
</style>
