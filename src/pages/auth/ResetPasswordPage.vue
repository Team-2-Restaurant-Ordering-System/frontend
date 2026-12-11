<script setup>
import { ref } from 'vue'
import AuthLayout from '../../components/auth/AuthLayout.vue'
import AuthField from '../../components/auth/AuthField.vue'
import { resetPassword } from '../../services/authService'
import { PASSWORD_HINT, isStrongPassword } from '../../services/passwordRule'

const email = ref('')
const password = ref('')
const confirm = ref('')
const error = ref('')
const done = ref(false)
const loading = ref(false)

async function submit() {
  error.value = ''
  done.value = false
  if (!isStrongPassword(password.value)) {
    error.value = 'Password does not meet the rules below'
    return
  }
  if (password.value !== confirm.value) {
    error.value = 'Passwords do not match'
    return
  }
  loading.value = true
  try {
    await resetPassword(email.value.trim(), password.value)
    done.value = true
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout
    badge="Account Recovery"
    heading="Reset your Password"
    description="Follow these simple steps to regain access to your account."
    :steps="['Enter your email address', 'Check your inbox for the reset link', 'Create a new secure password']"
  >
    <form class="space-y-4" @submit.prevent="submit">
      <div class="text-center">
        <h1 class="text-xl font-bold text-slate-900">Reset Password</h1>
        <p class="mt-1 text-xs text-slate-500">Enter your work email and we'll send you a reset link.</p>
      </div>
      <p v-if="error" role="alert" class="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ error }}</p>
      <p v-if="done" role="status" class="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">Your password was updated.</p>
      <AuthField v-model="email" label="Email" type="email" autocomplete="email" placeholder="manager@culinaryos.com" />
      <AuthField v-model="password" label="New Password" type="password" autocomplete="new-password" />
      <div>
        <AuthField v-model="confirm" label="Confirm New Password" type="password" autocomplete="new-password" />
        <p class="mt-1.5 text-[11px] text-slate-500">{{ PASSWORD_HINT }}</p>
      </div>
      <button type="submit" :disabled="loading" class="w-full rounded-xl bg-[#1a3625] py-3 text-sm font-semibold text-white hover:bg-[#244a33] disabled:opacity-50">
        {{ loading ? 'Please wait…' : 'Reset Password' }}
      </button>
      <p class="text-center text-xs text-slate-500">Remember your password? <router-link to="/login" class="font-semibold text-slate-900">Log in</router-link></p>
    </form>
  </AuthLayout>
</template>
