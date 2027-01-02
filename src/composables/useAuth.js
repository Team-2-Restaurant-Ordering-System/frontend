import { computed, ref } from 'vue'
import { api } from '../services/api'

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const token = ref(localStorage.getItem('token') || '')
const user = ref(readStoredUser())
const loadedPermissions = ref(false)

export function defaultRouteForRole(roleName) {
  const role = String(roleName || '').toLowerCase()
  if (role === 'admin') return '/admin'
  if (role === 'waiter') return '/waiter'
  if (role === 'kitchen') return '/kitchen'
  if (role === 'cashier') return '/cashier'
  return '/home'
}

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(token.value))

  const roleName = computed(() => {
    const r = user.value?.role
    if (!r) return ''
    return typeof r === 'string' ? r.toLowerCase() : String(r.name || '').toLowerCase()
  })

  const permissions = computed(() => {
    const r = user.value?.role
    if (r && typeof r === 'object' && Array.isArray(r.permissions)) {
      return r.permissions.map((p) => p.name)
    }
    return []
  })

  const isAdmin = computed(() => roleName.value === 'admin')

  function hasPermission(permission) {
    if (!isAuthenticated.value) return false
    if (isAdmin.value) return true
    return permissions.value.includes(permission)
  }

  function hasAnyPermission(...required) {
    if (!isAuthenticated.value) return false
    if (isAdmin.value) return true
    if (required.length === 0) return true
    return required.some((perm) => permissions.value.includes(perm))
  }

  function setSession(newToken, newUser) {
    token.value = newToken || ''
    user.value = newUser || null
    loadedPermissions.value = Boolean(newUser?.role?.permissions)
    if (token.value) {
      localStorage.setItem('token', token.value)
    } else {
      localStorage.removeItem('token')
    }
    if (user.value) {
      localStorage.setItem('user', JSON.stringify(user.value))
    } else {
      localStorage.removeItem('user')
    }
  }

  async function fetchUser(force = false) {
    if (!token.value) return null
    if (loadedPermissions.value && !force && user.value?.role?.permissions) {
      return user.value
    }
    try {
      const data = await api.get('/user')
      user.value = data
      loadedPermissions.value = true
      localStorage.setItem('user', JSON.stringify(data))
      return data
    } catch {
      return user.value
    }
  }

  async function logout() {
    try {
      if (token.value) {
        await api.post('/logout', {}, { skipAuthRedirect: true })
      }
    } catch {
      // Ignore network errors on logout and clear local session
    } finally {
      setSession('', null)
    }
  }

  return {
    token,
    user,
    roleName,
    permissions,
    isAdmin,
    isAuthenticated,
    hasPermission,
    hasAnyPermission,
    setSession,
    fetchUser,
    logout,
    defaultRouteForRole,
  }
}
