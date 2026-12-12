# Frontend API Fetch Guide (`src/services/api.js`)

This document shows how to fetch data from the Laravel backend in Vue 3 using the shared HTTP client in `src/services/api.js`.

---

## 1. How `api.js` Works

`src/services/api.js` automatically:
- Prepends `import.meta.env?.VITE_API_URL || '/api'`
- Adds `Accept: application/json` and `Content-Type: application/json`
- Attaches `Authorization: Bearer <token>` from `localStorage.getItem('token')`
- Redirects to `/login` on `401 Unauthorized` (unless `skipAuthRedirect: true` is passed)
- Throws an `Error` with `err.status` and `err.data` when `!res.ok`

```js
import { api } from '../services/api'

// Available methods:
api.get(path, options)
api.post(path, body, options)
api.put(path, body, options)
api.patch(path, body, options)
api.delete(path, options)
```

### Environment Setup
- **Local dev**: `vite.config.js` proxies `/api` to `http://127.0.0.1:8000`.
- **Hosted backend**: Create `frontend/.env.local`:
  ```env
  VITE_API_URL=https://your-backend-domain.com/api
  ```

---

## 2. Existing Services (Already Implemented)

- **`src/services/authService.js`**
  - `login(email, password)` → `POST /api/login`
  - `register(user)` → `POST /api/auth/register`
  - `resetPassword(email, password)` → `POST /api/auth/reset-password`
- **`src/services/roleService.js`**
  - `getRoles()` → `GET /api/admin/roles`
  - `createRole(payload)` → `POST /api/admin/roles`
  - `updateRole(roleId, payload)` → `PUT /api/admin/roles/${roleId}`
  - `syncPermissions(roleId, permissionIds)` → `PUT /api/admin/roles/${roleId}/permissions`
  - `deleteRole(roleId)` → `DELETE /api/admin/roles/${roleId}`

---

## 3. Service Templates for Each Feature

Create these files inside `frontend/src/services/` as needed.

### A. Admin Dashboard (`dashboardService.js`)
```js
import { api } from './api'

export const dashboardService = {
  getSummary: () => api.get('/admin/dashboard'), // permission: view_dashboard
}
```

### B. Staff Management (`staffService.js`)
```js
import { api } from './api'

export const staffService = {
  getAll: () => api.get('/admin/staff'), // permission: manage_users
  getById: (id) => api.get(`/admin/staff/${id}`),
  create: (payload) => api.post('/admin/staff', payload),
  update: (id, payload) => api.put(`/admin/staff/${id}`, payload),
  updateStatus: (id, status) => api.patch(`/admin/staff/${id}/status`, { status }),
  remove: (id) => api.delete(`/admin/staff/${id}`),
}
```

### C. Notifications (`notificationService.js`)
```js
import { api } from './api'

export const notificationService = {
  getAll: () => api.get('/admin/notifications'),
  markAsRead: (id) => api.patch(`/admin/notifications/${id}/read`, {}),
  markAllAsRead: () => api.patch('/admin/notifications/read-all', {}),
  remove: (id) => api.delete(`/admin/notifications/${id}`),
}
```

### D. Audit Logs (`auditLogService.js`)
```js
import { api } from './api'

export const auditLogService = {
  getAll: () => api.get('/admin/audit-logs'), // permission: view_audit_logs
  getById: (id) => api.get(`/admin/audit-logs/${id}`),
  create: (payload) => api.post('/admin/audit-logs', payload),
  remove: (id) => api.delete(`/admin/audit-logs/${id}`),
}
```

### E. Restaurant Tables (`tableService.js`)
```js
import { api } from './api'

// permission: manage_tables or create_orders
export const tableService = {
  getAll: () => api.get('/restaurant-tables'),
  getById: (id) => api.get(`/restaurant-tables/${id}`),
  create: (payload) => api.post('/restaurant-tables', payload),
  update: (id, payload) => api.put(`/restaurant-tables/${id}`, payload),
  remove: (id) => api.delete(`/restaurant-tables/${id}`),
}
```

### F. Dining Sessions (`sessionService.js`)
```js
import { api } from './api'

// permission: manage_tables or create_orders
export const sessionService = {
  getAll: () => api.get('/dining-sessions'),
  getById: (id) => api.get(`/dining-sessions/${id}`),
  create: (payload) => api.post('/dining-sessions', payload),
  update: (id, payload) => api.put(`/dining-sessions/${id}`, payload),
  close: (id) => api.post(`/dining-sessions/${id}/close`, {}),
  remove: (id) => api.delete(`/dining-sessions/${id}`),
}
```

### G. Categories (`categoryService.js`)
```js
import { api } from './api'

export const categoryService = {
  getAll: () => api.get('/categories'), // public
  getById: (id) => api.get(`/categories/${id}`), // public
  create: (payload) => api.post('/categories', payload), // permission: manage_categories
  update: (id, payload) => api.put(`/categories/${id}`, payload),
  remove: (id) => api.delete(`/categories/${id}`),
}
```

### H. Menu Items (`menuItemService.js`)
```js
import { api } from './api'

export const menuItemService = {
  getAll: () => api.get('/menu-items'), // public
  getById: (id) => api.get(`/menu-items/${id}`), // public
  create: (payload) => api.post('/menu-items', payload), // permission: manage_menu
  update: (id, payload) => api.put(`/menu-items/${id}`, payload),
  remove: (id) => api.delete(`/menu-items/${id}`),
}
```

### I. Orders & Kitchen Status (`orderService.js`)
```js
import { api } from './api'

export const orderService = {
  getAll: () => api.get('/orders'), // permission: view_orders
  getById: (id) => api.get(`/orders/${id}`), // permission: view_orders
  create: (payload) => api.post('/orders', payload), // permission: create_orders
  update: (id, payload) => api.put(`/orders/${id}`, payload), // permission: update_orders
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }), // update_orders or manage_kitchen
  cancel: (id) => api.delete(`/orders/${id}`), // permission: cancel_orders
}
```

### J. Payments (`paymentService.js`)
```js
import { api } from './api'

// permission: manage_payments
export const paymentService = {
  getAll: () => api.get('/payments'),
  getById: (id) => api.get(`/payments/${id}`),
  create: (payload) => api.post('/payments', payload),
  updateStatus: (id, status) => api.patch(`/payments/${id}/status`, { status }),
  getByOrder: (orderId) => api.get(`/orders/${orderId}/payment`),
}
```

---

## 4. Recommended Vue Component / Composable Pattern

```vue
<script setup>
import { onMounted, ref } from 'vue'
import { orderService } from '../../services/orderService'

const orders = ref([])
const loading = ref(false)
const error = ref('')

async function loadOrders() {
  loading.value = true
  error.value = ''
  try {
    const res = await orderService.getAll()
    orders.value = res.data || res.orders || res
  } catch (e) {
    error.value = e.message || 'Failed to load orders.'
  } finally {
    loading.value = false
  }
}

onMounted(loadOrders)
</script>
```

### Checking Permissions in UI
Use `hasPermission` or `hasAnyPermission` from `src/composables/useAuth.js` before showing action buttons:

```js
import { useAuth } from '../composables/useAuth'

const { hasPermission } = useAuth()
const canCreateOrder = hasPermission('create_orders')
```
