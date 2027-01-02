export const initialStaff = []

export const CORE_PROTECTED_EMAILS = Object.freeze([
  'admin@ros.com',
  'waiter@ros.com',
  'kitchen@ros.com',
  'cashier@ros.com',
])

export function isCoreProtectedEmail(email) {
  return CORE_PROTECTED_EMAILS.includes(String(email || '').trim().toLowerCase())
}

export function isProtectedStaffAccount(member, currentUserId = null) {
  if (!member) return false
  if (
    currentUserId !== null &&
    currentUserId !== undefined &&
    Number(member.id) === Number(currentUserId)
  ) {
    return true
  }
  return isCoreProtectedEmail(member.email)
}

export function getInitials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'U'
}
