<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { UtensilsCrossed, ShieldCheck, ShoppingBag, Receipt, LogIn, LogOut, UserPlus } from '@lucide/vue'

const route = useRoute()
const router = useRouter()

const isAdmin = computed(() => route.path.startsWith('/admin'))
const showHeader = computed(
  () =>
    !isAdmin.value &&
    !route.path.startsWith('/waiter') &&
    !route.path.startsWith('/cashier') &&
    !route.path.startsWith('/kitchen') &&
    !['/login', '/register', '/reset-password', '/home', '/preview', '/qr-codes'].includes(route.path)
)

// Checked again every time the page changes
const isLoggedIn = computed(() => Boolean(route.fullPath && localStorage.getItem('token')))

function logout() {
  localStorage.removeItem('token')
  router.push('/login')
}

const linkClass =
  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:px-3'
const activeClass = '!bg-emerald-50 !text-emerald-800'
</script>

<template>
  <div class="min-h-screen w-full overflow-x-clip bg-slate-50/70 font-sans text-slate-800 antialiased selection:bg-emerald-600 selection:text-white">
    <!-- Clean Public Navigation Header -->
    <header v-if="showHeader" class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md shadow-xs">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <!-- Brand Logo -->
        <router-link to="/home" class="flex items-center gap-2.5 transition hover:opacity-90">
          <div class="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white shadow-xs">
            <UtensilsCrossed :size="19" />
          </div>
          <div>
            <span class="block text-base font-bold tracking-tight text-slate-900 leading-tight">SavoryTable</span>
            <span class="block text-[10px] font-semibold uppercase tracking-widest text-emerald-700">Digital Ordering</span>
          </div>
        </router-link>

        <!-- Current Seating Pill -->
        <div class="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-slate-700 lg:flex">
          <span class="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Table Service · <strong class="text-slate-900">Dine-in</strong></span>
        </div>

        <!-- Navigation Links -->
        <nav class="flex flex-wrap items-center gap-1.5">
          <router-link to="/home" :class="linkClass" :exact-active-class="activeClass">
            <ShoppingBag :size="14" /> <span>Menu</span>
          </router-link>
          <router-link to="/preview" :class="linkClass" :active-class="activeClass">
            <Receipt :size="14" /> <span>Order Tracker</span>
          </router-link>

          <div class="mx-1 h-5 w-px bg-slate-200"></div>

          <template v-if="isLoggedIn">
            <router-link to="/admin" :class="linkClass">
              <ShieldCheck :size="14" /> <span>Staff Portal</span>
            </router-link>
            <button type="button" :class="linkClass" @click="logout">
              <LogOut :size="14" /> <span>Logout</span>
            </button>
          </template>

          <template v-else>
            <router-link to="/login" :class="linkClass">
              <LogIn :size="14" /> <span>Login</span>
            </router-link>
            <router-link to="/register" class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800">
              <UserPlus :size="14" /> <span>Register</span>
            </router-link>
          </template>
        </nav>
      </div>
    </header>

    <main :class="isAdmin ? 'w-full p-0' : 'w-full'">
      <router-view />
    </main>
  </div>
</template>
