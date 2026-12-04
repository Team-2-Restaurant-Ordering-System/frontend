<script setup>
import { computed, ref } from "vue";
import { Bell, Check, X } from "@lucide/vue";

const isOpen = ref(false);
const notifications = ref([
  {
    id: 1,
    title: "New order received",
    message: "Order #ORD-1096 is waiting for confirmation.",
    time: "2 minutes ago",
    unread: true,
  },
  {
    id: 2,
    title: "Order ready",
    message: "Order #ORD-1094 is ready to be served.",
    time: "10 minutes ago",
    unread: true,
  },
  {
    id: 3,
    title: "Low stock alert",
    message: "Truffle oil is running low in the kitchen.",
    time: "25 minutes ago",
    unread: false,
  },
]);

const unreadCount = computed(
  () => notifications.value.filter((notification) => notification.unread).length,
);

function markAsRead(notification) {
  notification.unread = false;
}

function markAllAsRead() {
  notifications.value.forEach((notification) => {
    notification.unread = false;
  });
}
</script>

<template>
  <div class="relative">
    <button
      class="relative grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100"
      type="button"
      aria-label="Notifications"
      :aria-expanded="isOpen"
      aria-controls="notification-panel"
      @click="isOpen = !isOpen"
    >
      <Bell :size="18" />
      <span
        v-if="unreadCount"
        class="absolute right-2 top-2 size-2 rounded-full bg-rose-500"
        aria-hidden="true"
      ></span>
    </button>

    <section
      v-if="isOpen"
      id="notification-panel"
      class="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
      aria-label="Notifications"
    >
      <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h2 class="text-sm font-bold text-slate-900">Notifications</h2>
          <p class="mt-0.5 text-xs text-slate-500">
            {{ unreadCount ? `${unreadCount} unread` : "You're all caught up" }}
          </p>
        </div>
        <div class="flex items-center gap-1">
          <button
            v-if="unreadCount"
            class="rounded-md px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            type="button"
            @click="markAllAsRead"
          >
            Mark all read
          </button>
          <button
            class="grid size-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            type="button"
            aria-label="Close notifications"
            @click="isOpen = false"
          >
            <X :size="15" />
          </button>
        </div>
      </div>

      <ul v-if="notifications.length" class="max-h-80 divide-y divide-slate-100 overflow-y-auto">
        <li v-for="notification in notifications" :key="notification.id">
          <button
            class="flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
            :class="notification.unread ? 'bg-emerald-50/40' : 'bg-white'"
            type="button"
            :aria-label="`${notification.title}. ${notification.message}${notification.unread ? ', unread' : ''}`"
            @click="markAsRead(notification)"
          >
            <span
              class="mt-1.5 size-2 shrink-0 rounded-full"
              :class="notification.unread ? 'bg-rose-500' : 'bg-transparent'"
              aria-hidden="true"
            ></span>
            <span class="min-w-0 flex-1">
              <span class="flex items-center justify-between gap-2">
                <span class="text-sm font-semibold text-slate-800">{{ notification.title }}</span>
                <Check
                  v-if="!notification.unread"
                  :size="14"
                  class="shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
              </span>
              <span class="mt-0.5 block text-xs leading-5 text-slate-600">
                {{ notification.message }}
              </span>
              <span class="mt-1 block text-[11px] text-slate-400">{{ notification.time }}</span>
            </span>
          </button>
        </li>
      </ul>

      <p v-else class="px-4 py-8 text-center text-sm text-slate-500">
        No notifications yet.
      </p>
    </section>
  </div>
</template>
