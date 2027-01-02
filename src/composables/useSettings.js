import { computed, ref, watch } from 'vue'
import { fetchSettings, updateSettings } from '../services/settingsService.js'

export const SETTINGS_STORAGE_KEY = 'ros.restaurant.settings'

export const DEFAULT_SETTINGS = {
  restaurantName: 'Tifto',
  branchCode: 'MAIN-01',
  serviceHours: '10:30 AM – 10:30 PM',
  timezone: 'Asia/Bangkok (GMT+7)',
  currency: 'USD ($)',
  taxRate: 8,
  defaultTipPercent: 18,
  autoPrintKitchenTickets: true,
  autoCleanAfterCheckout: true,
  lowStockAlerts: true,
}

function normalizeSettings(raw = {}) {
  const taxNum = Number(raw.taxRate ?? raw.tax_rate ?? DEFAULT_SETTINGS.taxRate)
  const tipNum = Number(raw.defaultTipPercent ?? raw.default_tip_percent ?? DEFAULT_SETTINGS.defaultTipPercent)

  return {
    restaurantName: String(raw.restaurantName ?? raw.restaurant_name ?? DEFAULT_SETTINGS.restaurantName).trim() || DEFAULT_SETTINGS.restaurantName,
    branchCode: String(raw.branchCode ?? raw.branch_code ?? DEFAULT_SETTINGS.branchCode).trim() || DEFAULT_SETTINGS.branchCode,
    serviceHours: String(raw.serviceHours ?? raw.service_hours ?? DEFAULT_SETTINGS.serviceHours).trim() || DEFAULT_SETTINGS.serviceHours,
    timezone: String(raw.timezone ?? DEFAULT_SETTINGS.timezone).trim() || DEFAULT_SETTINGS.timezone,
    currency: String(raw.currency ?? DEFAULT_SETTINGS.currency).trim() || DEFAULT_SETTINGS.currency,
    taxRate: Number.isFinite(taxNum) ? Math.min(30, Math.max(0, taxNum)) : DEFAULT_SETTINGS.taxRate,
    defaultTipPercent: Number.isFinite(tipNum) ? Math.min(50, Math.max(0, tipNum)) : DEFAULT_SETTINGS.defaultTipPercent,
    autoPrintKitchenTickets: Boolean(
      raw.autoPrintKitchenTickets ?? raw.auto_print_kitchen_tickets ?? DEFAULT_SETTINGS.autoPrintKitchenTickets,
    ),
    autoCleanAfterCheckout: Boolean(
      raw.autoCleanAfterCheckout ?? raw.auto_clean_after_checkout ?? DEFAULT_SETTINGS.autoCleanAfterCheckout,
    ),
    lowStockAlerts: Boolean(
      raw.lowStockAlerts ?? raw.low_stock_alerts ?? DEFAULT_SETTINGS.lowStockAlerts,
    ),
  }
}

function readStoredSettings() {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    return raw ? normalizeSettings(JSON.parse(raw)) : { ...DEFAULT_SETTINGS }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function persistLocally(next) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
}

const settings = ref(readStoredSettings())
const loading = ref(false)
const loaded = ref(false)
const saving = ref(false)
const error = ref('')

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === SETTINGS_STORAGE_KEY && event.newValue) {
      try {
        settings.value = normalizeSettings(JSON.parse(event.newValue))
      } catch {
        // Ignore malformed storage payload
      }
    }
  })

  watch(
    () => settings.value.restaurantName,
    (name) => {
      if (typeof document !== 'undefined' && name) {
        document.title = `${name} — Digital Dining & Operations`
      }
    },
    { immediate: true },
  )
}

export function getCurrentSettings() {
  return settings.value
}

export async function loadSettings(force = false) {
  if (loading.value || (loaded.value && !force)) return settings.value
  loading.value = true
  try {
    const res = await fetchSettings()
    const normalized = normalizeSettings(res?.data || res)
    settings.value = normalized
    persistLocally(normalized)
    loaded.value = true
  } catch {
    // Keep stored/default settings when backend settings endpoint is unavailable
  } finally {
    loading.value = false
  }
  return settings.value
}

export async function saveSettings(draft) {
  const normalized = normalizeSettings(draft)
  saving.value = true
  error.value = ''

  try {
    const res = await updateSettings({
      restaurant_name: normalized.restaurantName,
      branch_code: normalized.branchCode,
      service_hours: normalized.serviceHours,
      timezone: normalized.timezone,
      currency: normalized.currency,
      tax_rate: normalized.taxRate,
      default_tip_percent: normalized.defaultTipPercent,
      auto_print_kitchen_tickets: normalized.autoPrintKitchenTickets,
      auto_clean_after_checkout: normalized.autoCleanAfterCheckout,
      low_stock_alerts: normalized.lowStockAlerts,
    })
    const saved = normalizeSettings(res?.data || normalized)
    settings.value = saved
    persistLocally(saved)
    loaded.value = true
    return { settings: saved }
  } catch (err) {
    // Also persist locally when offline or before backend migration runs so UI updates stay active
    if (err?.status === 404 || err?.status === 501) {
      settings.value = normalized
      persistLocally(normalized)
      return { settings: normalized, localOnly: true }
    }
    error.value = err?.message || 'Unable to save settings.'
    return { error: error.value }
  } finally {
    saving.value = false
  }
}

export function useSettings() {
  const restaurantName = computed(() => settings.value.restaurantName)
  const branchCode = computed(() => settings.value.branchCode)
  const taxRatePercent = computed(() => Number(settings.value.taxRate || 0))
  const taxDecimal = computed(() => Number((taxRatePercent.value / 100).toFixed(4)))
  const defaultTipPercent = computed(() => Number(settings.value.defaultTipPercent || 0))

  return {
    settings,
    restaurantName,
    branchCode,
    taxRatePercent,
    taxDecimal,
    defaultTipPercent,
    loading,
    saving,
    error,
    loadSettings,
    saveSettings,
  }
}
