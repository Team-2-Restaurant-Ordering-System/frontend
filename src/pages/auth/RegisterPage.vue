<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '../../components/auth/AuthLayout.vue'
import AuthField from '../../components/auth/AuthField.vue'
import { register } from '../../services/authService'
import { PASSWORD_HINT, isStrongPassword } from '../../services/passwordRule'

const router = useRouter()
const email = ref('')
const name = ref('')
const role = ref('Admin')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  if (!isStrongPassword(password.value)) {
    error.value = 'Password does not meet the rules below'
    return
  }
  loading.value = true
  try {
    await register({ email: email.value.trim(), name: name.value.trim(), role: role.value, password: password.value })
    router.push('/login')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout
    badge="Join Us to Build"
    heading="Start your Journey"
    description="Follow these simple steps to set up your account."
    :steps="['Register your account', 'Set up your profile information', 'Verify your identity through passport/ID']"
  >
    <form class="space-y-4" @submit.prevent="submit">
      <h1 class="text-center font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E]">Join Us</h1>
      <p v-if="error" role="alert" class="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ error }}</p>
      <AuthField v-model="email" label="Email" type="email" autocomplete="email" placeholder="name@ros.com" />
      <AuthField v-model="name" label="Full Name" autocomplete="name" placeholder="Juliette Karapetyan" />
      <label class="block text-xs font-bold text-[#1D4D3E]">Role
        <select v-model="role" class="mt-1.5 w-full min-w-0 rounded-xl border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-base font-medium text-[#1D4D3E] shadow-2xs outline-none focus:border-[#1D4D3E] focus:ring-2 focus:ring-[#F2C94C]/55 sm:text-sm">
          <option>Admin</option>
          <option>Cashier</option>
          <option>Waiter</option>
          <option>Kitchen</option>
        </select>
      </label>
      <div>
        <AuthField v-model="password" label="Password" type="password" autocomplete="new-password" />
        <p class="mt-1.5 text-[11px] text-slate-400">{{ PASSWORD_HINT }}</p>
      </div>
      <button type="submit" :disabled="loading" class="btn-3d-primary w-full !py-2.5 !text-sm">
        {{ loading ? 'Please wait…' : 'Continue' }}
      </button>
      <div class="space-y-1 text-center text-xs text-slate-500">
        <p>Already have an account? <router-link to="/login" class="font-semibold text-slate-900">Log in</router-link></p>
        <p>Forgot password? <router-link to="/reset-password" class="font-semibold text-slate-900">Reset password</router-link></p>
      </div>
      <p class="text-center text-[11px] text-slate-400">By signing up I confirm that I carefully have read and agree to the CulinaryOS Privacy Policy and Terms of Service.</p>
    </form>
  </AuthLayout>
</template>
