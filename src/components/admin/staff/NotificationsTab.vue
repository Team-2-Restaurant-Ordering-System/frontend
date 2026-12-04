<script setup>
import { computed, ref } from 'vue'
import { Bell, CheckCheck, CircleCheck } from '@lucide/vue'

const props = defineProps({
  notifications: { type: Array, required: true },
  unreadCount: { type: Number, required: true },
})
const emit = defineEmits(['mark-all-read', 'mark-read'])

const filter = ref('all') // 'all' | 'unread'

const visibleNotifications = computed(() => {
  if (filter.value === 'unread') {
    return props.notifications.filter((n) => !n.read)
  }
  return props.notifications
})
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
    <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-base font-bold text-slate-900">Notifications</h2>
          <span
            v-if="unreadCount"
            class="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700"
          >
            {{ unreadCount }} unread
          </span>
        </div>
        <p class="mt-0.5 text-xs text-slate-500">Updates about staff accounts, roles, and security events.</p>
      </div>

      <div class="flex items-center gap-2">
        <div class="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            class="rounded-md px-2.5 py-1 text-xs font-semibold transition"
            :class="filter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
            @click="filter = 'all'"
          >
            All
          </button>
          <button
            type="button"
            class="rounded-md px-2.5 py-1 text-xs font-semibold transition"
            :class="filter === 'unread' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
            @click="filter = 'unread'"
          >
            Unread
          </button>
        </div>

        <button
          v-if="unreadCount"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
          @click="emit('mark-all-read')"
        >
          <CheckCheck :size="14" />
          Mark all read
        </button>
      </div>
    </div>

    <ul v-if="visibleNotifications.length > 0" class="divide-y divide-slate-100">
      <li
        v-for="notification in visibleNotifications"
        :key="notification.id"
        class="flex items-start gap-3 p-5 transition"
        :class="notification.read ? 'hover:bg-slate-50/60' : 'bg-emerald-50/40'"
      >
        <span
          class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl"
          :class="notification.kind === 'Security' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'"
        >
          <Bell :size="16" />
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h3 class="text-xs font-bold text-slate-900">{{ notification.title }}</h3>
            <span v-if="!notification.read" class="size-2 rounded-full bg-emerald-600"></span>
          </div>
          <p class="mt-1 text-xs text-slate-600">{{ notification.body }}</p>
          <p class="mt-2 text-[11px] text-slate-400">{{ notification.time }} · {{ notification.kind }}</p>
        </div>

        <button
          v-if="!notification.read"
          type="button"
          class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-800"
          @click="emit('mark-read', notification.id)"
        >
          <CircleCheck :size="13" />
          Mark read
        </button>
        <CircleCheck v-else :size="16" class="mt-1 shrink-0 text-emerald-600" aria-label="Read" />
      </li>
    </ul>

    <div v-else class="py-12 text-center text-xs text-slate-400">
      <Bell :size="24" class="mx-auto mb-2 text-slate-300" />
      You're all caught up.
    </div>
  </section>
</template>
