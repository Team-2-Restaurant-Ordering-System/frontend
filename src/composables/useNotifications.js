import { computed, onMounted, ref } from 'vue'
import {
  createAuditLog,
  fetchAuditLogs,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js'
import { formatRelativeTime } from '../utils/servicePeriod.js'
import { useAuth } from './useAuth.js'

function classifyAuditCategory(action = '') {
  const lower = String(action).toLowerCase()
  if (lower.includes('permission') || lower.includes('role')) return 'Permissions'
  if (lower.includes('report')) return 'Reports'
  if (lower.includes('profile')) return 'Profile'
  if (lower.includes('staff') || lower.includes('user')) return 'Staff'
  return 'System'
}

export function useNotifications() {
  const notifications = ref([])
  const auditEvents = ref([])
  const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length)
  const { hasPermission } = useAuth()

  async function loadAll() {
    if (!localStorage.getItem('token')) return
    const requests = [fetchNotifications()]
    const canViewAudit = hasPermission('view_audit_logs')
    if (canViewAudit) {
      requests.push(fetchAuditLogs())
    }

    const [notifRes, auditRes] = await Promise.allSettled(requests)
    if (notifRes.status === 'fulfilled') {
      const list = Array.isArray(notifRes.value?.data)
        ? notifRes.value.data
        : Array.isArray(notifRes.value)
          ? notifRes.value
          : []
      notifications.value = list.map((item) => ({
        id: item.id,
        title: item.title || 'Notification',
        body: item.message || item.body || '',
        time: formatRelativeTime(item.created_at),
        read: Boolean(item.is_read ?? item.read),
        kind: item.type || 'System',
      }))
    }

    if (auditRes && auditRes.status === 'fulfilled') {
      const rawLogs = Array.isArray(auditRes.value?.data)
        ? auditRes.value.data
        : Array.isArray(auditRes.value)
          ? auditRes.value
          : []
      auditEvents.value = rawLogs.map((log) => ({
        id: log.id,
        actor: log.user?.name || 'System',
        action: log.action || 'Action recorded',
        target: log.description || log.action || 'System',
        time: formatRelativeTime(log.created_at),
        category: classifyAuditCategory(log.action),
      }))
    }
  }

  onMounted(loadAll)

  function addNotification(notification) {
    notifications.value.unshift({
      id: Date.now(),
      time: 'Just now',
      read: false,
      ...notification,
    })
  }

  async function addAuditEvent(event) {
    const entry = {
      id: Date.now(),
      time: 'Just now',
      ...event,
    }
    auditEvents.value.unshift(entry)
    try {
      await createAuditLog({
        action: event.action || 'Activity',
        description: event.target ? `${event.action} (${event.target})` : event.action,
      })
    } catch {
      // Non-blocking audit persistence
    }
  }

  async function markAllRead() {
    notifications.value.forEach((item) => {
      item.read = true
    })
    try {
      await markAllNotificationsRead()
    } catch {
      // Best-effort sync
    }
  }

  async function markRead(id) {
    const notification = notifications.value.find((item) => item.id === id)
    if (notification) notification.read = true
    try {
      await markNotificationRead(id)
    } catch {
      // Best-effort sync
    }
  }

  return {
    notifications,
    auditEvents,
    unreadCount,
    loadAll,
    addNotification,
    addAuditEvent,
    markAllRead,
    markRead,
  }
}
