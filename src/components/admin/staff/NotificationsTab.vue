<script setup>
import { Bell, CheckCheck, CircleCheck } from '@lucide/vue'

defineProps({
  notifications: { type: Array, required: true },
  unreadCount: { type: Number, required: true },
})
const emit = defineEmits(['mark-all-read', 'mark-read'])
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 class="font-bold text-slate-900">Notifications</h2><p class="mt-1 text-xs text-slate-500">Updates about your staff and administration activity.</p></div><button v-if="unreadCount" type="button" class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-900" @click="emit('mark-all-read')"><CheckCheck :size="14" /> Mark all read</button></div>
    <ul class="divide-y divide-slate-100">
      <li v-for="notification in notifications" :key="notification.id" class="flex items-start gap-3 p-5" :class="notification.read ? '' : 'bg-emerald-50/40'">
        <span class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full" :class="notification.kind === 'Security' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'"><Bell :size="16" /></span>
        <div class="min-w-0 flex-1"><div class="flex items-center gap-2"><h3 class="text-xs font-semibold text-slate-800">{{ notification.title }}</h3><span v-if="!notification.read" class="size-1.5 rounded-full bg-emerald-600"></span></div><p class="mt-1 text-xs text-slate-500">{{ notification.body }}</p><p class="mt-2 text-[10px] text-slate-400">{{ notification.time }} · {{ notification.kind }}</p></div>
        <button v-if="!notification.read" type="button" class="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:text-emerald-800" @click="emit('mark-read', notification.id)"><CircleCheck :size="13" class="mr-1 inline" /> Mark read</button>
        <CircleCheck v-else :size="16" class="mt-1 shrink-0 text-emerald-600" aria-label="Read" />
      </li>
    </ul>
    <p v-if="notifications.length === 0" class="p-10 text-center text-xs text-slate-500">You're all caught up.</p>
  </section>
</template>