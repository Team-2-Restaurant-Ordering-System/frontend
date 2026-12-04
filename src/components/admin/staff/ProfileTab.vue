<script setup>
import { CircleCheck, Clock3, Mail, Save, ShieldCheck } from '@lucide/vue'

const props = defineProps({
  profile: { type: Object, required: true },
  changed: { type: Boolean, required: true },
})
const emit = defineEmits(['update:profile', 'save'])

function update(field, value) {
  emit('update:profile', { ...props.profile, [field]: value })
}
</script>

<template>
  <section class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
    <form class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" @submit.prevent="emit('save')">
      <div class="mb-5 border-b border-slate-100 pb-4"><h2 class="font-bold text-slate-900">Admin profile</h2><p class="mt-1 text-xs text-slate-500">Update your account information and contact details.</p></div>
      <div class="mb-6 flex items-center gap-4"><span class="grid size-14 place-items-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800">MV</span><div><p class="font-semibold text-slate-800">{{ profile.name }}</p><p class="mt-1 text-xs text-slate-500">Administrator account</p></div></div>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="text-xs font-semibold text-slate-700">Full name<input :value="profile.name" required class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @input="update('name', $event.target.value)" /></label>
        <label class="text-xs font-semibold text-slate-700">Job title<input :value="profile.title" required class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @input="update('title', $event.target.value)" /></label>
        <label class="text-xs font-semibold text-slate-700">Email address<input :value="profile.email" type="email" required class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @input="update('email', $event.target.value)" /></label>
        <label class="text-xs font-semibold text-slate-700">Phone number<input :value="profile.phone" type="tel" class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" @input="update('phone', $event.target.value)" /></label>
      </div>
      <div class="mt-6 flex items-center justify-between border-t border-slate-100 pt-4"><p v-if="!changed" class="text-[11px] text-slate-500">Your profile is up to date.</p><p v-else class="text-[11px] text-amber-700">You have unsaved changes.</p><button type="submit" class="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold text-white" :class="changed ? 'bg-emerald-800 hover:bg-emerald-900' : 'bg-slate-400'" :disabled="!changed"><Save :size="14" /> Save changes</button></div>
    </form>
    <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div class="mb-4 grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><ShieldCheck :size="17" /></div><h2 class="text-sm font-bold text-slate-900">Account security</h2><p class="mt-1 text-xs leading-relaxed text-slate-500">Your administrator role has full access to restaurant operations and team settings.</p><div class="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs"><p class="flex items-center gap-2 text-slate-600"><CircleCheck :size="14" class="text-emerald-600" /> Two-step verification enabled</p><p class="flex items-center gap-2 text-slate-600"><Mail :size="14" class="text-slate-400" /> Email verified</p><p class="flex items-center gap-2 text-slate-600"><Clock3 :size="14" class="text-slate-400" /> Last sign in: Today, 9:42 AM</p></div></aside>
  </section>
</template>