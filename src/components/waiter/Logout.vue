<script setup>
import { useRouter } from 'vue-router'
import WaiterLayout from './WaiterLayout.vue'
import { LogOut } from '@lucide/vue'

const router = useRouter()
</script>

<template>
  <WaiterLayout>
    <section class="mx-auto mt-12 max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
      <div class="mx-auto grid size-12 place-items-center rounded-full bg-rose-50 text-rose-600"><LogOut :size="21" /></div>
      <h1 class="mt-4 text-xl font-bold text-slate-900">Sign out?</h1>
      <p class="mt-2 text-xs leading-5 text-slate-500">You will leave the waiter portal and return to the customer menu.</p>
      <div class="mt-5 flex justify-center gap-2">
        <button type="button" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700" @click="router.push('/waiter')">Cancel</button>
        <button type="button" class="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white" @click="router.push('/')">Logout</button>
      </div>
    </section>
  </WaiterLayout>
</template>