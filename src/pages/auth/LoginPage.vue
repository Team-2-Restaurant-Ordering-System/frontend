<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '../../components/auth/AuthLayout.vue'
import AuthField from '../../components/auth/AuthField.vue'
import { login } from '../../services/authService'

const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    const { token } = await login(email.value.trim(), password.value)
    localStorage.setItem('token', token)
    router.push('/admin')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout
    badge="Welcome Back"
    heading="Log in to CulinaryOS"
    description="Follow these simple steps to start your shift."
    :steps="['Enter your email address', 'Enter your password', 'Open your dashboard']"
  >
    <form class="space-y-4" @submit.prevent="submit">
      <h1 class="text-center text-xl font-bold text-slate-900">Log In</h1>
      <p v-if="error" role="alert" class="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ error }}</p>
      <AuthField v-model="email" label="Email" type="email" autocomplete="email" placeholder="manager@culinaryos.com" />
      <AuthField v-model="password" label="Password" type="password" autocomplete="current-password" />
      <button type="submit" :disabled="loading" class="w-full rounded-xl bg-[#1a3625] py-3 text-sm font-semibold text-white hover:bg-[#244a33] disabled:opacity-50">
        {{ loading ? 'Please wait…' : 'Log In' }}
      </button>
      <div class="space-y-1 text-center text-xs text-slate-500">
        <p>New here? <router-link to="/register" class="font-semibold text-slate-900">Join us</router-link></p>
        <p>Forgot password? <router-link to="/reset-password" class="font-semibold text-slate-900">Reset password</router-link></p>
      </div>
    </form>
  </AuthLayout>
</template>
