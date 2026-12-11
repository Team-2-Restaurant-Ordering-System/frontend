<script setup>
import { useRouter } from 'vue-router'
import WaiterLayout from './WaiterLayout.vue'
import { LogOut } from '@lucide/vue'
import { useAuth } from '../../composables/useAuth'

const router = useRouter()
const { logout } = useAuth()

async function confirmLogout() {
  await logout()
  router.push('/login')
}
</script>

<template>
  <WaiterLayout title="Logout">
    <section class="mx-auto mt-12 max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm">
      <div class="mx-auto grid size-12 place-items-center rounded-full bg-rose-50 text-rose-600">
        <LogOut :size="21" />
      </div>
      <h1 class="mt-4 text-xl font-bold text-slate-900">Sign out?</h1>
      <p class="mt-2 text-xs leading-5 text-slate-500">
        You will end your current waiter session and return to the sign-in screen.
      </p>
      <div class="mt-6 flex justify-center gap-2.5">
        <button
          type="button"
          class="btn-3d-secondary rounded-lg px-4 py-2 text-xs font-semibold text-slate-700"
          @click="router.push('/waiter')"
        >
          Cancel
        </button>
        <button
          type="button"
          class="btn-3d-danger rounded-lg px-4 py-2 text-xs font-semibold text-white"
          @click="confirmLogout"
        >
          Logout
        </button>
      </div>
    </section>
  </WaiterLayout>
</template>
