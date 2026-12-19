<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { CheckCircle2, ChefHat, Save, UserRound } from '@lucide/vue'
import KitchenRoleLayout from './KitchenRoleLayout.vue'
import { useAuth } from '../../composables/useAuth.js'

const storageKey = 'culinaryos.kitchen.profile'
const defaults = {
  fullName: 'Marcus Valdez',
  email: 'marcus.valdez@culinaryos.example',
  phone: '+1 (555) 018-2044',
  station: 'Hot Line / Grill',
  shift: 'Lunch Service',
}

const profile = ref({ ...defaults })
const saved = ref(false)
const loadError = ref('')
const saveError = ref('')
const { fetchUser } = useAuth()

function loadProfile() {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return { ...defaults }
    const stored = JSON.parse(raw)
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
      throw new TypeError('Saved kitchen profile must be an object.')
    }
    return {
      fullName: typeof stored.fullName === 'string' ? stored.fullName : defaults.fullName,
      email: typeof stored.email === 'string' ? stored.email : defaults.email,
      phone: typeof stored.phone === 'string' ? stored.phone : defaults.phone,
      station: typeof stored.station === 'string' ? stored.station : defaults.station,
      shift: typeof stored.shift === 'string' ? stored.shift : defaults.shift,
    }
  } catch (error) {
    console.error('Unable to load kitchen profile:', error)
    loadError.value = 'Your saved profile could not be loaded. Default profile details are shown.'
    return { ...defaults }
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
    window.localStorage.setItem(storageKey, JSON.stringify(profile.value))
    saved.value = true
    window.setTimeout(() => { saved.value = false }, 2500)
  } catch (error) {
    console.error('Unable to save kitchen profile:', error)
    saveError.value = 'Your profile could not be saved in this browser.'
  }
}

onMounted(async () => {
  const localProfile = loadProfile()
  profile.value = localProfile

  try {
    const user = await fetchUser(true)
    if (user) {
      profile.value = {
        ...localProfile,
        fullName: user.name || localProfile.fullName,
        email: user.email || localProfile.email,
        phone: user.phone || localProfile.phone,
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
        <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Kitchen Account</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
        <p class="mt-1 text-xs text-slate-500">Manage the contact and station details for your kitchen account.</p>
      </div>
      <RouterLink to="/kitchen/settings" class="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 no-underline hover:bg-slate-50 sm:self-auto">
        Kitchen settings
      </RouterLink>
    </section>

    <div v-if="saved" class="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800" role="status"><CheckCircle2 :size="15" />Profile saved on this device.</div>
    <div v-if="loadError" class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700" role="alert">{{ loadError }}</div>
    <div v-if="saveError" class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700" role="alert">{{ saveError }}</div>

    <div class="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,.7fr)]">
      <form class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" @submit.prevent="saveProfile">
        <div class="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          <span class="grid size-10 place-items-center rounded-full bg-emerald-100 text-emerald-800"><UserRound :size="19" /></span>
          <div><h2 class="text-sm font-bold text-slate-900">Personal details</h2><p class="mt-1 text-[11px] text-slate-500">Your profile information is private to your account.</p></div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <label class="text-[11px] font-semibold text-slate-700">Full name
            <input v-model="profile.fullName" type="text" required maxlength="80" autocomplete="name" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700">Work email
            <input v-model="profile.email" type="email" required maxlength="120" autocomplete="email" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700">Phone number
            <input v-model="profile.phone" type="tel" maxlength="30" autocomplete="tel" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700">Assigned station
            <input v-model="profile.station" type="text" maxlength="80" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label class="text-[11px] font-semibold text-slate-700 sm:col-span-2">Usual shift
            <input v-model="profile.shift" type="text" maxlength="80" class="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-xs font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
        </div>

        <div class="mt-5 flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" class="inline-flex items-center gap-2 rounded-lg bg-emerald-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Save :size="14" />Save profile</button>
        </div>
      </form>

      <aside class="space-y-4">
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Kitchen role</p>
          <div class="mt-3 flex items-center gap-3">
            <span class="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><ChefHat :size="21" /></span>
            <div><h2 class="text-sm font-bold text-slate-900">Kitchen Manager</h2><p class="mt-1 text-[10px] text-slate-500">CulinaryOS · Kitchen Operations</p></div>
          </div>
          <div class="mt-4 border-t border-slate-100 pt-3 text-[10px] text-slate-500">Account access is managed by your restaurant administrator.</div>
        </section>
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 class="text-xs font-bold text-slate-800">Kitchen workspace</h2>
          <p class="mt-1 text-[10px] leading-5 text-slate-500">Your selected station and shift are profile preferences. Update ticket behavior and display options in Kitchen Settings.</p>
          <RouterLink to="/kitchen/settings" class="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 hover:underline">Open settings <span aria-hidden="true">→</span></RouterLink>
        </section>
      </aside>
    </div>
  </KitchenRoleLayout>
</template>