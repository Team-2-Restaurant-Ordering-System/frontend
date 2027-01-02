<script setup>
import { onMounted, ref, watch } from 'vue'
import AdminLayout from '../../layouts/AdminLayout.vue'
import { useSettings } from '../../composables/useSettings'
import {
  Bell,
  Building2,
  CheckCircle2,
  Clock3,
  Printer,
  ReceiptText,
  Save
} from '@lucide/vue'

const {
  settings: liveSettings,
  loading,
  saving,
  error: settingsError,
  loadSettings,
  saveSettings: persistSettings,
} = useSettings()

const savedToast = ref(false)
const toastText = ref('Settings saved successfully')
const localError = ref('')

const settings = ref({ ...liveSettings.value })

watch(
  liveSettings,
  (val) => {
    settings.value = { ...val }
  },
  { deep: true },
)

onMounted(async () => {
  const loaded = await loadSettings(true)
  if (loaded) {
    settings.value = { ...loaded }
  }
})

async function saveSettings() {
  localError.value = ''
  const name = String(settings.value.restaurantName || '').trim()
  if (!name) {
    localError.value = 'Restaurant name cannot be empty.'
    return
  }

  const res = await persistSettings(settings.value)
  if (res.error) {
    localError.value = res.error
    return
  }

  toastText.value = res.localOnly
    ? 'Settings saved locally in this browser'
    : 'Settings saved across portal & receipts'
  savedToast.value = true
  setTimeout(() => {
    savedToast.value = false
  }, 2600)
}
</script>

<template>
  <AdminLayout>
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
        class="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
      >
        <CheckCircle2 :size="15" class="text-emerald-400" />
        {{ toastText }}
      </div>
    </Transition>

    <section class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <span>Account</span>
          <span>·</span>
          <span class="font-semibold text-emerald-700">System Preferences</span>
        </div>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
          Settings
        </h1>
      </div>

      <button
        type="button"
        class="btn-3d-primary self-start sm:self-auto"
        :disabled="saving || loading"
        @click="saveSettings"
      >
        <Save :size="14" />
        {{ saving ? 'Saving...' : 'Save Settings' }}
      </button>
    </section>

    <p v-if="localError || settingsError" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
      {{ localError || settingsError }}
    </p>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Restaurant Info -->
      <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div class="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span class="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <Building2 :size="16" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">Restaurant &amp; Branch</h2>
            <p class="text-xs text-slate-500">General venue and operating hours configuration.</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <label class="text-xs font-semibold text-slate-700">
            Restaurant Name
            <input
              v-model="settings.restaurantName"
              class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
            />
          </label>
          <label class="text-xs font-semibold text-slate-700">
            Branch Code
            <input
              v-model="settings.branchCode"
              class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
            />
          </label>
          <label class="text-xs font-semibold text-slate-700">
            Service Hours
            <div class="relative mt-1.5">
              <Clock3 :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                v-model="settings.serviceHours"
                class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm font-normal outline-none focus:border-emerald-600"
              />
            </div>
          </label>
          <label class="text-xs font-semibold text-slate-700">
            Timezone
            <input
              v-model="settings.timezone"
              class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
            />
          </label>
        </div>
      </section>

      <!-- Billing & Tax Defaults -->
      <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div class="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span class="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
            <ReceiptText :size="16" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">Billing &amp; Tax Defaults</h2>
            <p class="text-xs text-slate-500">Default tax rate, currency, and checkout tip presets.</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <label class="text-xs font-semibold text-slate-700">
            Currency
            <input
              v-model="settings.currency"
              class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
            />
          </label>
          <label class="text-xs font-semibold text-slate-700">
            Tax Rate (%)
            <input
              v-model.number="settings.taxRate"
              type="number"
              min="0"
              max="30"
              class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
            />
          </label>
          <label class="text-xs font-semibold text-slate-700">
            Default Tip (%)
            <input
              v-model.number="settings.defaultTipPercent"
              type="number"
              min="0"
              max="50"
              class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
            />
          </label>
        </div>
      </section>

      <!-- Floor & POS Automation -->
      <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-2">
        <div class="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span class="grid size-8 place-items-center rounded-lg bg-sky-50 text-sky-700">
            <Printer :size="16" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">Floor &amp; Terminal Automation</h2>
            <p class="text-xs text-slate-500">Control kitchen ticket printing, table turnover, and alerts.</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50">
            <input v-model="settings.autoPrintKitchenTickets" type="checkbox" class="mt-0.5 size-4 accent-emerald-700" />
            <div>
              <p class="text-xs font-bold text-slate-900">Auto-print kitchen tickets</p>
              <p class="mt-0.5 text-[11px] text-slate-500">Send new dine-in orders straight to KDS &amp; pass printers.</p>
            </div>
          </label>

          <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50">
            <input v-model="settings.autoCleanAfterCheckout" type="checkbox" class="mt-0.5 size-4 accent-emerald-700" />
            <div>
              <p class="text-xs font-bold text-slate-900">Mark table Cleaning on settle</p>
              <p class="mt-0.5 text-[11px] text-slate-500">Automatically flag tables for bussing when a check is settled.</p>
            </div>
          </label>

          <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50">
            <input v-model="settings.lowStockAlerts" type="checkbox" class="mt-0.5 size-4 accent-emerald-700" />
            <div>
              <p class="flex items-center gap-1 text-xs font-bold text-slate-900">
                <Bell :size="12" class="text-amber-600" />
                Low-stock notifications
              </p>
              <p class="mt-0.5 text-[11px] text-slate-500">Notify floor managers when menu items are marked out of stock.</p>
            </div>
          </label>
        </div>
      </section>
    </div>
  </AdminLayout>
</template>
