import { computed, ref } from 'vue'
import { initialAuditEvents, initialNotifications } from '../data/notificationData'

export function useNotifications() {
  const notifications = ref(initialNotifications.map((item) => ({ ...item })))
  const auditEvents = ref(initialAuditEvents.map((item) => ({ ...item })))
  const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length)

  function addNotification(notification) {
    notifications.value.unshift({ id: Date.now(), time: 'Just now', read: false, ...notification })
  }

  function addAuditEvent(event) {
    auditEvents.value.unshift({ id: Date.now(), time: 'Just now', ...event })
  }

  function markAllRead() {
    notifications.value.forEach((item) => { item.read = true })
  }

  function markRead(id) {
    const notification = notifications.value.find((item) => item.id === id)
    if (notification) notification.read = true
  }

  return { notifications, auditEvents, unreadCount, addNotification, addAuditEvent, markAllRead, markRead }
}