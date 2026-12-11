<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { LogIn, ShieldCheck } from '@lucide/vue'
import AuthLayout from '../../components/auth/AuthLayout.vue'
import AuthField from '../../components/auth/AuthField.vue'
import { useAuth } from '../../composables/useAuth'
import { login } from '../../services/authService'

const router = useRouter()
const { setSession, fetchUser, defaultRouteForRole } = useAuth()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

const demoAccounts = [
  { label: 'Admin', email: 'admin@ros.com' },
  { label: 'Waiter', email: 'waiter@ros.com' },
  { label: 'Kitchen', email: 'kitchen@ros.com' },
  { label: 'Cashier', email: 'cashier@ros.com' },
]

function fillDemo(account) {
  email.value = account.email
  password.value = 'Test@12345'
  error.value = ''
}

async function submit() {
  error.value = ''
  loading.value = true
  try {
    const data = await login(email.value.trim(), password.value)
    const token = data.access_token || data.token
    if (!token) {
      throw new Error('Authentication token missing from response.')
    }
    setSession(token, data.user || null)
    const fullUser = await fetchUser(true)
    const role = fullUser?.role?.name || data.user?.role
    router.push(defaultRouteForRole(role))
  } catch (e) {
    error.value = e.message || 'Unable to sign in.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout
    badge="Staff & Admin Portal"
    heading="Welcome back to RestaurantOS"
    description="Sign in with your staff account to manage tables, kitchen tickets, payments, or operations."
    :steps="['Enter your work email', 'Verify your password', 'Open your role workspace']"
  >
    <form class="space-y-4" @submit.prevent="submit">
      <div class="text-center">
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Sign In</h1>
        <p class="mt-1 text-xs text-slate-500">Access your assigned restaurant role dashboard</p>
      </div>

      <p
        v-if="error"
        role="alert"
        class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
      >
        {{ error }}
      </p>

      <AuthField
        v-model="email"
        label="Work Email"
        type="email"
        autocomplete="email"
        placeholder="admin@ros.com"
      />
      <AuthField
        v-model="password"
        label="Password"
        type="password"
        autocomplete="current-password"
        placeholder="••••••••"
      />

      <button
        type="submit"
        :disabled="loading"
        class="btn-3d-primary w-full !py-2.5 !text-sm"
      >
        <LogIn :size="16" />
        <span>{{ loading ? 'Signing in…' : 'Sign In' }}</span>
      </button>

      <!-- Quick Demo Accounts -->
      <div class="rounded-xl border border-slate-200/80 bg-slate-50 p-3">
        <p class="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
          <ShieldCheck :size="13" class="text-emerald-700" />
          Quick Fill Seeded Accounts (Test@12345)
        </p>
        <div class="grid grid-cols-4 gap-1.5">
          <button
            v-for="acc in demoAccounts"
            :key="acc.label"
            type="button"
            class="rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            @click="fillDemo(acc)"
          >
            {{ acc.label }}
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between pt-1 text-xs text-slate-500">
        <router-link to="/register" class="font-semibold text-slate-700 hover:text-emerald-800">
          Create account
        </router-link>
        <router-link to="/reset-password" class="font-semibold text-slate-700 hover:text-emerald-800">
          Forgot password?
        </router-link>
      </div>
    </form>
  </AuthLayout>
</template>
