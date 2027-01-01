<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import WaiterLayout from './WaiterLayout.vue'
import {
  Armchair,
  BadgeCheck,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock3,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  Save,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from '@lucide/vue'
import { useAuth } from '../../composables/useAuth'
import { useTablesAndSessions } from '../../composables/useTablesAndSessions'
import { getServicePeriodLabel } from '../../utils/servicePeriod'

const STORAGE_KEY = 'ros.waiter.profile'
const SHIFTS = ['Breakfast', 'Lunch', 'Dinner', 'Late Night']

const router = useRouter()
const { user, roleName, permissions, fetchUser, logout } = useAuth()
const { tables, activeSessions, tableStats, sessionStats, loading: loadingFloor, refresh } = useTablesAndSessions()

function loadSavedPreferences() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return {
      shift: SHIFTS.includes(parsed.shift) ? parsed.shift : localStorage.getItem('ros.waiter.shift') || 'Lunch',
      preferredZone: typeof parsed.preferredZone === 'string' && parsed.preferredZone ? parsed.preferredZone : 'All Zones',
      handoffMode: typeof parsed.handoffMode === 'string' && parsed.handoffMode ? parsed.handoffMode : 'Standard Floor Service',
      serviceNote: typeof parsed.serviceNote === 'string' ? parsed.serviceNote : '',
    }
  } catch {
    return {
      shift: 'Lunch',
      preferredZone: 'All Zones',
      handoffMode: 'Standard Floor Service',
      serviceNote: '',
    }
  }
}

const savedPrefs = loadSavedPreferences()
const savedToast = ref('')
const saveError = ref('')
const profile = ref({
  name: user.value?.name || '',
  email: user.value?.email || '',
  phone: user.value?.phone || '',
  role: roleName.value || 'waiter',
  status: user.value?.status || 'active',
  shift: savedPrefs.shift,
  preferredZone: savedPrefs.preferredZone,
  handoffMode: savedPrefs.handoffMode,
  serviceNote: savedPrefs.serviceNote,
})

const displayRole = computed(() => {
  const r = roleName.value || profile.value.role || 'waiter'
  return r.charAt(0).toUpperCase() + r.slice(1)
})

const initials = computed(() =>
  (profile.value.name || 'W')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'W',
)

const servicePeriod = computed(() => getServicePeriodLabel())

const availableZones = computed(() => {
  const unique = new Set(
    tables.value
      .map((t) => String(t.zone || '').trim())
      .filter(Boolean),
  )
  return ['All Zones', ...unique]
})

const formattedPermissions = computed(() =>
  permissions.value.map((perm) =>
    String(perm)
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' '),
  ),
)

const priorityFloorTables = computed(() =>
  tables.value
    .filter((t) => ['Occupied', 'Cleaning', 'Reserved'].includes(t.status))
    .slice(0, 5),
)

onMounted(async () => {
  refresh()
  const current = await fetchUser(true)
  if (current) {
    profile.value.name = current.name || ''
    profile.value.email = current.email || ''
    profile.value.phone = current.phone || ''
    profile.value.status = current.status || 'active'
    profile.value.role = current.role?.name || profile.value.role
  }
})

function saveProfile() {
  saveError.value = ''
  try {
    localStorage.setItem('ros.waiter.shift', profile.value.shift)
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        shift: profile.value.shift,
        preferredZone: profile.value.preferredZone,
        handoffMode: profile.value.handoffMode,
        serviceNote: profile.value.serviceNote.trim(),
      }),
    )
    savedToast.value = 'Shift profile preferences saved for this device'
    window.setTimeout(() => {
      savedToast.value = ''
    }, 2600)
  } catch {
    saveError.value = 'Unable to save shift preferences in this browser.'
  }
}

async function handleSignOut() {
  await logout()
  router.push('/login')
}
</script>

<template>
  <WaiterLayout section="Account" title="My Profile">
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
        <span>{{ savedToast }}</span>
      </div>
    </Transition>

    <!-- Page Header -->
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Account · Waiter Identity</p>
        <h1 class="mt-1 text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">My Profile</h1>
        <p class="mt-1 text-sm text-[#5A6B62]">Manage your waiter shift focus, zone assignment, and live floor readiness.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <router-link to="/waiter/floor" class="btn-3d-secondary">
          <Armchair :size="14" /> Floor &amp; Tables
        </router-link>
        <router-link to="/waiter/settings" class="btn-3d-primary">
          <Sparkles :size="14" class="text-[#F2C94C]" /> Waiter Settings
        </router-link>
      </div>
    </div>

    <div v-if="saveError" role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
      {{ saveError }}
    </div>

    <div class="space-y-6">
      <!-- Full-Width Hero Profile Banner -->
      <section class="overflow-hidden rounded-[26px] border border-[#DFD7C1] bg-[#FAF7EE] shadow-sm">
        <div class="relative h-28 overflow-hidden bg-gradient-to-r from-[#13382D] via-[#1D4D3E] to-[#27604E] px-6 py-4">
          <div class="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-[#F2C94C]/18 blur-2xl"></div>
          <div class="relative z-10 flex items-center justify-between">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-[#F2C94C]/35 bg-[#F2C94C]/15 px-3 py-1 text-[11px] font-bold text-[#F2C94C]">
              <Sparkles :size="12" /> {{ servicePeriod }}
            </span>
            <span class="hidden rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-[#FAF7EE] sm:inline-flex">
              {{ profile.shift }} Shift · {{ profile.preferredZone }}
            </span>
          </div>
        </div>

        <div class="relative z-10 px-6 pb-6">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div class="-mt-10 grid size-20 shrink-0 place-items-center rounded-2xl border-4 border-[#FAF7EE] bg-[#F2C94C] font-display text-2xl font-extrabold text-[#1D4D3E] shadow-md">
                {{ initials }}
              </div>
              <div class="pt-1 sm:pt-3">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-xl font-extrabold text-[#1D4D3E] sm:text-2xl">{{ profile.name || 'Waiter Account' }}</h2>
                  <span class="inline-flex items-center gap-1 rounded-full bg-[#1D4D3E] px-2.5 py-0.5 text-[11px] font-bold text-[#F2C94C]">
                    <BadgeCheck :size="13" />
                    {{ displayRole }}
                  </span>
                </div>
                <p class="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs font-medium text-[#5A6B62]">
                  <span class="inline-flex items-center gap-1"><Mail :size="12" /> {{ profile.email || 'Not linked' }}</span>
                  <span class="inline-flex items-center gap-1"><MapPin :size="12" /> {{ profile.preferredZone }}</span>
                  <span class="inline-flex items-center gap-1"><Clock3 :size="12" /> {{ profile.shift }} shift</span>
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 lg:pt-2">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-[#DFD7C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4D3E]">
                <span class="size-2 rounded-full bg-[#1D4D3E]"></span>
                {{ profile.status === 'active' ? 'Active Staff Session' : profile.status }}
              </span>
              <span class="inline-flex items-center gap-1.5 rounded-full border border-[#DFD7C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#5A6B62]">
                <ShieldCheck :size="13" class="text-[#1D4D3E]" />
                Synced with staff account
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Live Floor KPI Summary Strip (Full Width) -->
      <section class="grid grid-cols-2 gap-4 xl:grid-cols-4" aria-label="Live floor snapshot">
        <article class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Floor Occupancy</p>
            <span class="grid size-8 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]"><Armchair :size="16" /></span>
          </div>
          <p class="mt-2.5 font-display text-3xl font-extrabold text-[#1D4D3E] tabular-nums">
            {{ loadingFloor ? '—' : tableStats.occupied }}
          </p>
          <p class="mt-1 text-xs text-[#5A6B62]">of {{ tableStats.total }} restaurant tables</p>
        </article>

        <article class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Active Sessions</p>
            <span class="grid size-8 place-items-center rounded-xl bg-[#F2C94C]/40 text-[#1D4D3E]"><Users :size="16" /></span>
          </div>
          <p class="mt-2.5 font-display text-3xl font-extrabold text-[#1D4D3E] tabular-nums">
            {{ loadingFloor ? '—' : activeSessions.length }}
          </p>
          <p class="mt-1 text-xs text-[#5A6B62]">{{ sessionStats.seatedGuests }} guests seated now</p>
        </article>

        <article class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Shift &amp; Section</p>
            <span class="grid size-8 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]"><Clock3 :size="16" /></span>
          </div>
          <p class="mt-2.5 truncate font-display text-2xl font-extrabold text-[#1D4D3E]">{{ profile.shift }}</p>
          <p class="mt-1 truncate text-xs text-[#5A6B62]">{{ profile.preferredZone }}</p>
        </article>

        <article class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">Access Scopes</p>
            <span class="grid size-8 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]"><ShieldCheck :size="16" /></span>
          </div>
          <p class="mt-2.5 font-display text-3xl font-extrabold text-[#1D4D3E] tabular-nums">{{ formattedPermissions.length }}</p>
          <p class="mt-1 text-xs text-[#5A6B62]">Verified {{ displayRole }} permissions</p>
        </article>
      </section>

      <!-- Main Full-Width Two-Column Workspace -->
      <section class="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.9fr)]">
        <!-- Left Column: Account Details & Shift Form -->
        <div class="space-y-6">
          <form class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs sm:p-6" @submit.prevent="saveProfile">
            <div class="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE7D4] pb-4">
              <div class="flex items-center gap-2.5">
                <span class="grid size-9 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]">
                  <UserRound :size="17" />
                </span>
                <div>
                  <h3 class="text-base font-bold text-[#1D4D3E]">Staff Identity &amp; Shift Assignment</h3>
                  <p class="text-xs text-[#5A6B62]">Contact info syncs from your role record; shift preferences save locally.</p>
                </div>
              </div>
              <span class="rounded-full bg-[#EFEAD8] px-3 py-1 text-[11px] font-bold text-[#1D4D3E]">
                ID #{{ user?.id || '—' }}
              </span>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="text-xs font-bold text-[#1D4D3E]">
                Full Name
                <div class="relative mt-1.5">
                  <UserRound :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
                  <input
                    v-model="profile.name"
                    readonly
                    class="w-full rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] py-2.5 pl-9 pr-3.5 text-sm font-medium text-[#1D4D3E] outline-none"
                  />
                </div>
              </label>

              <label class="text-xs font-bold text-[#1D4D3E]">
                Work Email
                <div class="relative mt-1.5">
                  <Mail :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
                  <input
                    v-model="profile.email"
                    readonly
                    type="email"
                    class="w-full rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] py-2.5 pl-9 pr-3.5 text-sm font-medium text-[#1D4D3E] outline-none"
                  />
                </div>
              </label>

              <label class="text-xs font-bold text-[#1D4D3E]">
                Phone Number
                <div class="relative mt-1.5">
                  <Phone :size="14" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
                  <input
                    v-model="profile.phone"
                    readonly
                    placeholder="Not set on staff profile"
                    class="w-full rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] py-2.5 pl-9 pr-3.5 text-sm font-medium text-[#1D4D3E] placeholder:text-[#8A948D] outline-none"
                  />
                </div>
              </label>

              <label class="text-xs font-bold text-[#1D4D3E]">
                Assigned Floor Zone
                <select
                  v-model="profile.preferredZone"
                  class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E] focus:ring-2 focus:ring-[#F2C94C]/50"
                >
                  <option v-for="zone in availableZones" :key="zone" :value="zone">{{ zone }}</option>
                </select>
              </label>
            </div>

            <!-- Visual Shift Selector Pills -->
            <div class="mt-5">
              <p class="text-xs font-bold text-[#1D4D3E]">Preferred Service Shift</p>
              <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  v-for="shiftName in SHIFTS"
                  :key="shiftName"
                  type="button"
                  class="rounded-xl border px-3 py-2.5 text-xs font-bold transition"
                  :class="
                    profile.shift === shiftName
                      ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#F2C94C] shadow-xs'
                      : 'border-[#DFD7C1] bg-[#FAF7EE] text-[#1D4D3E] hover:border-[#1D4D3E]/40 hover:bg-white'
                  "
                  @click="profile.shift = shiftName"
                >
                  {{ shiftName }}
                </button>
              </div>
            </div>

            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <label class="text-xs font-bold text-[#1D4D3E]">
                Pass Handoff Mode
                <select
                  v-model="profile.handoffMode"
                  class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] outline-none focus:border-[#1D4D3E]"
                >
                  <option>Standard Floor Service</option>
                  <option>Runner Priority Handoff</option>
                  <option>Section Solo Coverage</option>
                </select>
              </label>

              <label class="text-xs font-bold text-[#1D4D3E]">
                Personal Shift Note
                <input
                  v-model="profile.serviceNote"
                  type="text"
                  maxlength="120"
                  placeholder="e.g. Covering patio QR tables tonight"
                  class="mt-1.5 w-full rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D4D3E] placeholder:text-[#8A948D] outline-none focus:border-[#1D4D3E]"
                />
              </label>
            </div>

            <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDE7D4] pt-4">
              <p class="text-[11px] text-[#6B7A72]">Need to update name or email? Contact your restaurant admin.</p>
              <button type="submit" class="btn-3d-primary !px-5 !py-2.5">
                <Save :size="15" /> Save Shift Preferences
              </button>
            </div>
          </form>

          <!-- Session & Account Security Card -->
          <section class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs sm:p-6">
            <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div class="flex items-start gap-3">
                <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/40 text-[#1D4D3E]">
                  <KeyRound :size="18" />
                </span>
                <div>
                  <h3 class="text-sm font-bold text-[#1D4D3E]">Account Security &amp; Session</h3>
                  <p class="mt-0.5 text-xs text-[#5A6B62]">
                    Signed in with Sanctum bearer authentication as <strong class="text-[#1D4D3E]">{{ profile.email || displayRole }}</strong>.
                  </p>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                <router-link to="/reset-password" class="btn-3d-secondary">
                  Reset Password
                </router-link>
                <button type="button" class="btn-3d-danger-soft" @click="handleSignOut">
                  <LogOut :size="14" /> Sign Out
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- Right Column: Role Scopes, Priority Floor Tables & Quick Links -->
        <aside class="space-y-6">
          <!-- Granted Permissions -->
          <section class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
            <div class="mb-4 flex items-center justify-between border-b border-[#EDE7D4] pb-3">
              <div class="flex items-center gap-2">
                <span class="grid size-8 place-items-center rounded-xl bg-[#EFEAD8] text-[#1D4D3E]">
                  <ShieldCheck :size="16" />
                </span>
                <div>
                  <h3 class="text-sm font-bold text-[#1D4D3E]">Granted Permissions</h3>
                  <p class="text-[11px] text-[#5A6B62]">Active scopes for {{ displayRole }}</p>
                </div>
              </div>
              <span class="rounded-full bg-[#F2C94C] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4D3E]">
                {{ formattedPermissions.length }}
              </span>
            </div>

            <div v-if="formattedPermissions.length" class="flex flex-wrap gap-2">
              <span
                v-for="label in formattedPermissions"
                :key="label"
                class="inline-flex items-center gap-1.5 rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-3 py-1 text-xs font-semibold text-[#1D4D3E]"
              >
                <span class="size-1.5 rounded-full bg-[#1D4D3E]"></span>
                {{ label }}
              </span>
            </div>
            <p v-else class="text-xs text-[#6B7A72]">Standard waiter floor access loaded for this workspace.</p>
          </section>

          <!-- Live Floor Activity Queue -->
          <section class="rounded-2xl border border-[#DFD7C1] bg-white p-5 shadow-2xs">
            <div class="mb-4 flex items-center justify-between border-b border-[#EDE7D4] pb-3">
              <div class="flex items-center gap-2">
                <span class="grid size-8 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C]">
                  <BellRing :size="15" />
                </span>
                <div>
                  <h3 class="text-sm font-bold text-[#1D4D3E]">Live Floor Watch</h3>
                  <p class="text-[11px] text-[#5A6B62]">Active, reserved &amp; cleaning tables</p>
                </div>
              </div>
              <router-link to="/waiter/floor" class="text-xs font-bold text-[#1D4D3E] hover:underline">
                Open Floor →
              </router-link>
            </div>

            <div v-if="priorityFloorTables.length" class="space-y-2.5">
              <div
                v-for="table in priorityFloorTables"
                :key="table.id"
                class="flex items-center justify-between rounded-xl border border-[#EDE7D4] bg-[#FAF7EE] px-3.5 py-2.5"
              >
                <div>
                  <p class="text-xs font-bold text-[#1D4D3E]">{{ table.code || table.table_number }} · {{ table.zone }}</p>
                  <p class="text-[11px] text-[#5A6B62]">{{ table.capacity }} seats</p>
                </div>
                <span
                  class="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                  :class="
                    table.status === 'Occupied'
                      ? 'bg-[#1D4D3E] text-[#F2C94C]'
                      : table.status === 'Cleaning'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-[#EFEAD8] text-[#1D4D3E]'
                  "
                >
                  {{ table.status }}
                </span>
              </div>
            </div>
            <p v-else class="py-4 text-center text-xs text-[#6B7A72]">All restaurant tables are currently available.</p>
          </section>

          <!-- Quick Navigation Card -->
          <section class="rounded-2xl bg-[#1D4D3E] p-5 text-[#FAF7EE] shadow-sm">
            <h3 class="font-display text-sm font-extrabold text-white">Waiter Service Shortcuts</h3>
            <p class="mt-1 text-xs text-[#EFEAD8]/80">Jump straight to live floor tickets or kitchen pass status.</p>
            <div class="mt-4 grid grid-cols-2 gap-2">
              <router-link
                to="/waiter/orders"
                class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F2C94C] px-3 py-2 text-xs font-bold text-[#1D4D3E] transition hover:bg-[#eab92e]"
              >
                <ReceiptText :size="14" /> Orders
              </router-link>
              <router-link
                to="/waiter/kitchen-status"
                class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <ChefHat :size="14" /> Kitchen Pass
              </router-link>
            </div>
          </section>
        </aside>
      </section>
    </div>
  </WaiterLayout>
</template>
