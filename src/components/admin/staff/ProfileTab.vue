<script setup>
import { computed, ref } from 'vue'
import {
  BadgeCheck,
  CalendarDays,
  CircleCheck,
  Clock3,
  KeyRound,
  Mail,
  MonitorCheck,
  Phone,
  Save,
  ShieldCheck
} from '@lucide/vue'

const props = defineProps({
  profile: { type: Object, required: true },
  changed: { type: Boolean, required: true },
  saving: { type: Boolean, default: false },
  saved: { type: Boolean, default: false },
  error: { type: String, default: '' },
  onChangePassword: { type: Function, default: null },
})
const emit = defineEmits(['update:profile', 'save'])

const initials = computed(() =>
  String(props.profile?.name || 'A')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'A',
)

const displayRole = computed(() => {
  const r = props.profile?.role || props.profile?.title || 'Administrator'
  return r.charAt(0).toUpperCase() + r.slice(1)
})

const twoFactorEnabled = ref(true)
const emailAlertsEnabled = ref(true)
const passwordSaved = ref(false)
const passwordForm = ref({
  current: '',
  next: '',
  confirm: '',
})
const passwordError = ref('')

const changingPassword = ref(false)

function update(field, value) {
  emit('update:profile', { ...props.profile, [field]: value })
}

async function submitPassword() {
  passwordError.value = ''
  passwordSaved.value = false
  if (!passwordForm.value.current || !passwordForm.value.next) {
    passwordError.value = 'Please enter your current and new password.'
    return
  }
  if (passwordForm.value.next.length < 8) {
    passwordError.value = 'New password must be at least 8 characters.'
    return
  }
  if (passwordForm.value.next !== passwordForm.value.confirm) {
    passwordError.value = 'New passwords do not match.'
    return
  }
  changingPassword.value = true
  try {
    if (props.onChangePassword) {
      await props.onChangePassword(passwordForm.value.current, passwordForm.value.next)
    }
    passwordForm.value = { current: '', next: '', confirm: '' }
    passwordSaved.value = true
    setTimeout(() => {
      passwordSaved.value = false
    }, 2500)
  } catch (err) {
    passwordError.value = err.message || 'Unable to update password.'
  } finally {
    changingPassword.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Hero Profile Card -->
    <section class="overflow-hidden rounded-[24px] border border-[#DFD7C1] bg-white shadow-sm">
      <div class="h-20 bg-gradient-to-r from-[#123127] via-[#1D4D3E] to-[#245c4b]"></div>
      <div class="px-6 pb-6">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div class="flex items-start gap-4">
            <div class="-mt-9 relative z-10 grid size-20 shrink-0 place-items-center rounded-2xl border-4 border-white bg-[#1D4D3E] font-display text-2xl font-extrabold text-[#F2C94C] shadow-md">
              {{ initials }}
            </div>
            <div class="pt-3">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-display text-xl font-extrabold text-[#1D4D3E]">{{ profile.name || 'Account' }}</h2>
                <span class="inline-flex items-center gap-1 rounded-full border border-[#DFD7C1] bg-[#F2C94C]/35 px-2.5 py-0.5 text-[11px] font-bold text-[#1D4D3E]">
                  <BadgeCheck :size="13" />
                  {{ displayRole }}
                </span>
              </div>
              <p class="mt-0.5 text-xs text-[#5A6B62]">{{ profile.title || displayRole }} · {{ profile.email }}</p>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 text-xs">
            <span class="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] px-3 py-1.5 font-semibold text-[#1D4D3E]">
              <MonitorCheck :size="13" class="text-[#1D4D3E]" />
              {{ profile.status === 'active' ? 'Active Account' : (profile.status || 'Active') }}
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] px-3 py-1.5 font-semibold text-[#1D4D3E]">
              <CalendarDays :size="13" class="text-[#5A6B62]" />
              Live API Profile
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- Main Two-Column Grid -->
    <section class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <!-- Left: Personal & Contact Form + Password -->
      <div class="space-y-6">
        <form class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6" @submit.prevent="emit('save')">
          <div class="mb-5 border-b border-slate-100 pb-4">
            <h3 class="text-base font-bold text-slate-900">Personal &amp; Contact Information</h3>
            <p class="mt-0.5 text-xs text-slate-500">Keep your staff profile and contact details up to date.</p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class="text-xs font-semibold text-slate-700">
              Full Name
              <input
                :value="profile.name"
                required
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600"
                @input="update('name', $event.target.value)"
              />
            </label>

            <label class="text-xs font-semibold text-slate-700">
              Job Title
              <input
                :value="profile.title"
                required
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600"
                @input="update('title', $event.target.value)"
              />
            </label>

            <label class="text-xs font-semibold text-slate-700">
              Email Address
              <div class="relative mt-1.5">
                <Mail :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  :value="profile.email"
                  type="email"
                  required
                  class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600"
                  @input="update('email', $event.target.value)"
                />
              </div>
            </label>

            <label class="text-xs font-semibold text-slate-700">
              Phone Number
              <div class="relative mt-1.5">
                <Phone :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  :value="profile.phone"
                  type="tel"
                  class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600"
                  @input="update('phone', $event.target.value)"
                />
              </div>
            </label>
          </div>

          <p v-if="error" role="alert" class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {{ error }}
          </p>

          <div class="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <p v-if="saved" class="text-xs font-semibold text-emerald-700">Profile saved to your account.</p>
            <p v-else-if="!changed" class="text-xs text-slate-400">Your profile is up to date.</p>
            <p v-else class="text-xs font-medium text-amber-700">You have unsaved changes.</p>

            <button
              type="submit"
              class="btn-3d-primary"
              :disabled="!changed || saving"
            >
              <Save :size="14" />
              {{ saving ? 'Saving...' : 'Save Profile' }}
            </button>
          </div>
        </form>

        <!-- Change Password Card -->
        <form class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6" @submit.prevent="submitPassword">
          <div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 class="flex items-center gap-2 text-base font-bold text-slate-900">
                <KeyRound :size="16" class="text-emerald-700" />
                Update Password
              </h3>
              <p class="mt-0.5 text-xs text-slate-500">Use a strong password for your {{ displayRole.toLowerCase() }} account.</p>
            </div>
            <span v-if="passwordSaved" class="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              Password updated
            </span>
          </div>

          <p v-if="passwordError" class="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {{ passwordError }}
          </p>

          <div class="grid gap-4 sm:grid-cols-3">
            <label class="text-xs font-semibold text-slate-700">
              Current Password
              <input
                v-model="passwordForm.current"
                type="password"
                placeholder="••••••••"
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
              />
            </label>
            <label class="text-xs font-semibold text-slate-700">
              New Password
              <input
                v-model="passwordForm.next"
                type="password"
                placeholder="••••••••"
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
              />
            </label>
            <label class="text-xs font-semibold text-slate-700">
              Confirm Password
              <input
                v-model="passwordForm.confirm"
                type="password"
                placeholder="••••••••"
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-600"
              />
            </label>
          </div>

          <div class="mt-4 flex justify-end">
            <button
              type="submit"
              class="btn-3d-secondary"
              :disabled="changingPassword"
            >
              {{ changingPassword ? 'Updating...' : 'Change Password' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Right: Account Security & Preferences -->
      <aside class="space-y-5">
        <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div class="mb-3 grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <ShieldCheck :size="18" />
          </div>
          <h3 class="text-sm font-bold text-slate-900">Account Security</h3>
          <p class="mt-1 text-xs leading-relaxed text-slate-500">
            Your {{ displayRole.toLowerCase() }} role determines which floor, kitchen, billing, and management workspaces you can access.
          </p>

          <div class="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs">
            <label class="flex cursor-pointer items-center justify-between">
              <span class="font-medium text-slate-700">Two-step verification</span>
              <input v-model="twoFactorEnabled" type="checkbox" class="size-4 accent-emerald-700" />
            </label>
            <label class="flex cursor-pointer items-center justify-between">
              <span class="font-medium text-slate-700">Security email alerts</span>
              <input v-model="emailAlertsEnabled" type="checkbox" class="size-4 accent-emerald-700" />
            </label>
          </div>

          <div class="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
            <p class="flex items-center gap-2 text-slate-700">
              <CircleCheck :size="14" class="text-emerald-600" />
              Email verified
            </p>
            <p class="flex items-center gap-2 text-slate-500">
              <Clock3 :size="14" class="text-slate-400" />
              Authenticated session active
            </p>
          </div>
        </div>
      </aside>
    </section>
  </div>
</template>
