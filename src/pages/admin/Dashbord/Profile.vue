<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ChevronDown, CircleUser, LogOut, X } from "@lucide/vue";
import { useAuth } from "../../../composables/useAuth";

const router = useRouter();
const { user, roleName, fetchUser, logout } = useAuth();
const profileOpen = ref(false);

async function handleLogout() {
  closeProfile();
  await logout();
  router.push("/login");
}

const displayName = computed(() => user.value?.name || "Account");
const displayEmail = computed(() => user.value?.email || "");
const displayRole = computed(() => {
  const r = roleName.value || "staff";
  return r.charAt(0).toUpperCase() + r.slice(1);
});
const initials = computed(() =>
  displayName.value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "A",
);

function closeProfile() {
  profileOpen.value = false;
}

onMounted(() => {
  document.addEventListener("click", closeProfile);
  fetchUser();
});

onBeforeUnmount(() => {
  document.removeEventListener("click", closeProfile);
});
</script>

<template>
  <div class="relative">
    <button
      class="flex items-center gap-2.5 rounded-lg p-1 text-left transition hover:bg-slate-100"
      type="button"
      :aria-label="`Open profile details for ${displayName}`"
      :aria-expanded="profileOpen"
      aria-controls="profile-panel"
      @click.stop="profileOpen = !profileOpen"
      @keydown.esc="closeProfile"
    >
      <div class="grid size-8 place-items-center rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-xs font-bold text-white shadow-sm">
        {{ initials }}
      </div>
      <div class="hidden text-left sm:block">
        <p class="text-xs font-bold text-slate-800">{{ displayName }}</p>
        <p class="text-[11px] text-slate-500">{{ displayRole }}</p>
      </div>
      <ChevronDown
        :size="14"
        class="hidden text-slate-400 transition-transform sm:block"
        :class="profileOpen ? 'rotate-180' : ''"
      />
    </button>

    <section
      v-if="profileOpen"
      id="profile-panel"
      class="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
      aria-label="Profile details"
      @click.stop
    >
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-sm font-bold text-white shadow-sm">
            {{ initials }}
          </div>
          <div class="min-w-0">
            <p class="truncate text-sm font-bold text-slate-900">{{ displayName }}</p>
            <p class="mt-0.5 truncate text-xs text-slate-500">{{ displayRole }}</p>
            <p v-if="displayEmail" class="mt-0.5 truncate text-[11px] text-slate-400">{{ displayEmail }}</p>
          </div>
        </div>
        <button
          class="grid size-7 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          type="button"
          aria-label="Close profile details"
          @click="closeProfile"
        >
          <X :size="15" />
        </button>
      </div>
      <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span class="text-xs text-slate-500">Account</span>
        <span class="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
          {{ displayRole }}
        </span>
      </div>
      <div class="mt-3 space-y-1 border-t border-slate-100 pt-2">
        <router-link
          to="/admin/profile"
          class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
          @click="closeProfile"
        >
          <CircleUser :size="15" />
          <span>My Profile</span>
        </router-link>
        <button
          type="button"
          class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
          @click="handleLogout"
        >
          <LogOut :size="15" />
          <span>Logout</span>
        </button>
      </div>
    </section>
  </div>
</template>
