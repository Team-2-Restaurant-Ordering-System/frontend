<script setup>
import AdminLayout from '../../components/admin/AdminLayout.vue'
import ProfileTab from '../../components/admin/staff/ProfileTab.vue'
import { useProfile } from '../../composables/useProfile'
import { useToast } from '../../composables/useToast'

const toast = useToast()
const { profile, profileChanged, saveProfile } = useProfile(() => {
  toast.show('Profile details updated')
})
</script>

<template>
  <AdminLayout section="Account" title="My Profile">
    <div class="space-y-5">
      <header>
        <p class="text-[11px] font-bold uppercase tracking-[0.15em] text-[#1D4D3E]">Account</p>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
          My Profile
        </h1>
        <p class="mt-0.5 text-xs text-[#5A6B62]">
          View your account information, contact details, and password settings.
        </p>
      </header>

      <ProfileTab
        :profile="profile"
        :changed="profileChanged"
        @update:profile="profile = $event"
        @save="saveProfile"
      />
    </div>
  </AdminLayout>
</template>
