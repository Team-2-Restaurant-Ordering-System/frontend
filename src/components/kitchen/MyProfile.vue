<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CheckCircle2, ChefHat, Save, UserRound } from '@lucide/vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useSettings } from '../../composables/useSettings.js'

const storageKey = 'culinaryos.kitchen.profile'
const emptyDefaults = {
  fullName: '',
  email: '',
  phone: '',
  station: 'Hot Line / Grill',
  shift: 'Service Shift',
}

const profile = ref({ ...emptyDefaults })
const saved = ref(false)
const loadError = ref('')
const saveError = ref('')
const { user, roleName, fetchUser } = useAuth()
const { restaurantName } = useSettings()

const displayRole = computed(() => {
  const r = roleName.value || 'kitchen'
  return r.charAt(0).toUpperCase() + r.slice(1)
})

function loadStationPreferences() {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return {}
    const stored = JSON.parse(raw)
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {}
    return {
      station: typeof stored.station === 'string' && stored.station.trim() ? stored.station : emptyDefaults.station,
      shift: typeof stored.shift === 'string' && stored.shift.trim() ? stored.shift : emptyDefaults.shift,
    }
  } catch {
    return {}
  }
}

function saveProfile() {
  saved.value = false
  saveError.value = ''
  profile.value.fullName = profile.value.fullName.trim()
  profile.value.email = profile.value.email.trim()

  if (!profile.value.fullName || !profile.value.email) {
    saveError.value = 'Enter your name and work email before saving.'
    return
  }

  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({ station: profile.value.station, shift: profile.value.shift }),
    )
    saved.value = true
    window.setTimeout(() => { saved.value = false }, 2500)
  } catch (error) {
    console.error('Unable to save kitchen profile:', error)
    saveError.value = 'Your profile preferences could not be saved in this browser.'
  }
}

onMounted(async () => {
  const prefs = loadStationPreferences()
  profile.value = { ...emptyDefaults, ...prefs }

  try {
    const currentUser = await fetchUser(true) || user.value
    if (currentUser) {
      profile.value = {
        ...profile.value,
        fullName: currentUser.name || '',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
      }
    }
  } catch {
    loadError.value = 'The account profile could not be loaded from the API.'
  }
})
</script>

<template>
  <KitchenRoleLayout active-page="profile" page-title="My Profile">
    <section class="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Kitchen Account</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">My Profile</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Manage the contact and station details for your kitchen account.</p>
      </div>
      <RouterLink to="/kitchen/settings" class="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 no-underline hover:bg-slate-50 sm:self-auto">
        Kitchen settings
      </RouterLink>
    </section>

    <div v-if="saved" class="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800" role="status"><CheckCircle2 :size="15" />Preferences saved on this device.</div>
    <div v-if="loadError" class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700" role="alert">{{ loadError }}</div>
    <div v-if="saveError" class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700" role="alert">{{ saveError }}</div>

    <div class="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,.7fr)]">
      <form class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" @submit.prevent="saveProfile">
        <div class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          <span class="grid size-10 place-items-center rounded-full bg-emerald-100 text-emerald-800"><UserRound :size="19" /></span>
          <div><h2 class="text-sm font-bold text-slate-900">Personal details</h2><p class="mt-1 text-[11px] text-slate-500">Loaded from your signed-in account.</p></div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <label class="text-[11px] font-semibold text-slate-700">Full name
            <input v-model="profile.fullName" type="text" required maxlength="80" autocomplete="name" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700">Work email
            <input v-model="profile.email" type="email" required maxlength="120" autocomplete="email" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700">Phone number
            <input v-model="profile.phone" type="tel" maxlength="30" autocomplete="tel" placeholder="Not set" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700">Assigned station
            <input v-model="profile.station" type="text" maxlength="80" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700 sm:col-span-2">Usual shift
            <input v-model="profile.shift" type="text" maxlength="80" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
        </div>

        <div class="mt-5 flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" class="inline-flex items-center gap-2 rounded-lg bg-emerald-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Save :size="14" />Save preferences</button>
        </div>
      </form>

      <aside class="space-y-4">
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Kitchen role</p>
          <div class="mt-3 flex items-center gap-3">
            <span class="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><ChefHat :size="21" /></span>
            <div><h2 class="text-sm font-bold text-slate-900">{{ displayRole }}</h2><p class="mt-1 text-[10px] text-slate-500">{{ restaurantName }} · Kitchen Operations</p></div>
          </div>
          <div class="mt-4 border-t border-slate-100 pt-3 text-[10px] text-slate-500">Account access is managed by your restaurant administrator.</div>
        </section>
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 class="text-xs font-bold text-slate-800">Kitchen workspace</h2>
          <p class="mt-1 text-[10px] leading-5 text-slate-500">Your selected station and shift are workspace preferences. Update ticket behavior and display options in Kitchen Settings.</p>
          <RouterLink to="/kitchen/settings" class="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 hover:underline">Open settings <span aria-hidden="true">→</span></RouterLink>
        </section>
      </aside>
    </div>
  </KitchenRoleLayout>
</template>
