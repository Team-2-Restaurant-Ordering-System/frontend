# RestaurantOS Frontend-Backend API Documentation

This document defines the complete API contract between the Vue 3 frontend (`frontend/`) and the Laravel 12 backend (`backend/`).

---

## 1. API Base URL

| Environment | Base URL | Configuration |
| --- | --- | --- |
| **Local Development (Vite Proxy)** | `/api` → `http://127.0.0.1:8000/api` | `frontend/vite.config.js` |
| **Direct Local Backend** | `http://127.0.0.1:8000/api` | `VITE_API_URL` in `frontend/.env.local` |
| **Production / Hosted** | `https://your-backend-domain.com/api` | `VITE_API_URL` in hosting env vars |

---

## 2. API Endpoints & HTTP Methods

### Public Endpoints (No Auth Token Required)
| HTTP Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/login` | Authenticate user and issue Sanctum token |
| `POST` | `/api/auth/register` | Register a new staff/user account |
| `POST` | `/api/auth/reset-password` | Reset account password |
| `GET` | `/api/categories` | List menu categories |
| `GET` | `/api/categories/{category}` | Get single category |
| `GET` | `/api/menu-items` | List menu items (Customer QR Menu) |
| `GET` | `/api/menu-items/{menu_item}` | Get single menu item |

### Authenticated Endpoints (`auth:sanctum` Required)
| HTTP Method | Endpoint | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/user` | Token only | Current user + `role.permissions` |
| `POST` | `/api/logout` | Token only | Revoke current access token |
| `GET` | `/api/admin/dashboard` | `view_dashboard` | Dashboard summary & KPIs |
| `GET` | `/api/admin/staff` | `manage_users` | List staff accounts |
| `POST` | `/api/admin/staff` | `manage_users` | Create staff account |
| `PUT` / `PATCH` | `/api/admin/staff/{staff}` | `manage_users` | Update staff account |
| `PATCH` | `/api/admin/staff/{staff}/status` | `manage_users` | Activate / deactivate staff |
| `DELETE` | `/api/admin/staff/{staff}` | `manage_users` | Delete staff account |
| `GET` | `/api/admin/roles` | `manage_roles,manage_permissions` | List roles & permissions |
| `POST` | `/api/admin/roles` | `manage_roles,manage_permissions` | Create role |
| `PUT` / `PATCH` | `/api/admin/roles/{role}` | `manage_roles,manage_permissions` | Update role |
| `PUT` | `/api/admin/roles/{role}/permissions` | `manage_roles,manage_permissions` | Sync role permissions |
| `DELETE` | `/api/admin/roles/{role}` | `manage_roles,manage_permissions` | Delete role |
| `GET` | `/api/admin/notifications` | Token only | List notifications |
| `PATCH` | `/api/admin/notifications/{notification}/read` | Token only | Mark notification read |
| `PATCH` | `/api/admin/notifications/read-all` | Token only | Mark all notifications read |
| `DELETE` | `/api/admin/notifications/{notification}` | Token only | Delete notification |
| `GET` | `/api/admin/audit-logs` | `view_audit_logs` | List audit logs |
| `POST` | `/api/admin/audit-logs` | Token only | Create audit log entry |
| `GET` / `DELETE` | `/api/admin/audit-logs/{audit_log}` | `view_audit_logs` | View / delete audit log |
| `GET/POST/PUT/DELETE` | `/api/restaurant-tables` | `manage_tables,create_orders` | CRUD restaurant tables |
| `GET/POST/PUT/DELETE` | `/api/dining-sessions` | `manage_tables,create_orders` | CRUD dining sessions |
| `POST` | `/api/dining-sessions/{id}/close` | `manage_tables,create_orders` | Close dining session |
| `POST/PUT/PATCH/DELETE` | `/api/categories` | `manage_categories` | Write operations for categories |
| `POST/PUT/PATCH/DELETE` | `/api/menu-items` | `manage_menu` | Write operations for menu items |
| `GET` | `/api/orders` | `view_orders` | List orders |
| `GET` | `/api/orders/{order}` | `view_orders` | Order details |
| `POST` | `/api/orders` | `create_orders` | Create new order |
| `PUT` / `PATCH` | `/api/orders/{order}` | `update_orders` | Update order |
| `PATCH` | `/api/orders/{id}/status` | `update_orders,manage_kitchen` | Update order/kitchen status |
| `DELETE` | `/api/orders/{order}` | `cancel_orders` | Cancel order |
| `GET` | `/api/payments` | `manage_payments` | List payments |
| `POST` | `/api/payments` | `manage_payments` | Create payment |
| `GET` | `/api/payments/{id}` | `manage_payments` | Get payment details |
| `PATCH` | `/api/payments/{id}/status` | `manage_payments` | Update payment status |
| `GET` | `/api/orders/{orderId}/payment` | `manage_payments` | Get payment for an order |

---

## 3. Request Headers

### Public Requests
```http
Accept: application/json
Content-Type: application/json
```

### Protected Requests
```http
Accept: application/json
Content-Type: application/json
Authorization: Bearer <access_token>
```

---

## 4. Request Body Examples

### Login (`POST /api/login`)
```json
{
  "email": "admin@ros.com",
  "password": "Test@12345"
}
```

### Register (`POST /api/auth/register`)
```json
{
  "name": "Jane Doe",
  "email": "jane@ros.com",
  "role": "waiter",
  "password": "Password@1234"
}
```

### Sync Role Permissions (`PUT /api/admin/roles/{role}/permissions`)
```json
{
  "permission_ids": [1, 2, 5, 8]
}
```

### Update Order Status (`PATCH /api/orders/{id}/status`)
```json
{
  "status": "ready"
}
```

### Create Payment (`POST /api/payments`)
```json
{
  "order_id": 1,
  "amount": 45.50,
  "payment_method": "card",
  "status": "paid"
}
```

---

## 5. Response Structure

### Successful Login (`200 OK`)
```json
{
  "success": true,
  "message": "Login successful.",
  "access_token": "1|laravel_sanctum_token_here...",
  "token_type": "Bearer",
  "user": {
    "id": 1,
    "name": "Administrator",
    "email": "admin@ros.com",
    "role": "admin"
  }
}
```

### Authenticated User (`GET /api/user`)
```json
{
  "id": 1,
  "name": "Administrator",
  "email": "admin@ros.com",
  "role_id": 1,
  "role": {
    "id": 1,
    "name": "admin",
    "permissions": [
      { "id": 1, "name": "view_dashboard" },
      { "id": 2, "name": "manage_users" }
    ]
  }
}
```

### Error Response (`401` / `403` / `422`)
```json
{
  "success": false,
  "message": "Invalid email or password."
}
```

Validation errors (`422 Unprocessable Entity`):
```json
{
  "message": "The email field is required.",
  "errors": {
    "email": ["The email field is required."]
  }
}
```

---

## 6. Authentication Token

- **Type**: Laravel Sanctum Personal Access Token (`Bearer`)
- **Expiration**: 8 hours (`now()->addHours(8)` in `AuthController.php`)
- **Frontend Storage**:
  - `localStorage.getItem('token')` — Sanctum Bearer token
  - `localStorage.getItem('user')` — Serialized user & `role.permissions`
- **Auto-Attachment**: Handled by `frontend/src/services/api.js` on every request.
- **Auto-Logout on `401`**: `api.js` clears `token` and `user` from `localStorage` and redirects to `/login`.

---

## 7. HTTP Status Codes

| Status Code | Meaning | Frontend Handling |
| --- | --- | --- |
| `200 OK` | Request succeeded | Parse JSON and update UI state |
| `201 Created` | Resource created | Append item or refresh list |
| `401 Unauthorized` | Missing, expired, or invalid token | Clear `localStorage` and redirect to `/login` |
| `403 Forbidden` | Authenticated, but missing required permission | Display permission error banner |
| `404 Not Found` | Route or record does not exist | Display not-found message |
| `422 Unprocessable Entity` | Validation failed | Show `data.message` / field errors in form |
| `500 Internal Server Error` | Server/database error | Show fallback error alert |

---

## 8. Test Accounts

Seeded by `backend/database/seeders/UserSeeder.php` (password for all accounts: **`Test@12345`**):

| Role | Email | Password | Frontend Route |
| --- | --- | --- | --- |
| **Admin** | `admin@ros.com` | `Test@12345` | `/admin` |
| **Waiter** | `waiter@ros.com` | `Test@12345` | `/waiter` |
| **Kitchen** | `kitchen@ros.com` | `Test@12345` | `/kitchen` |
| **Cashier** | `cashier@ros.com` | `Test@12345` | `/cashier` |

---

## 9. CORS Configuration

Configured in `backend/config/cors.php`:

```php
'paths' => ['api/*', 'sanctum/csrf-cookie'],
'allowed_methods' => ['*'],
'allowed_origins' => array_filter(array_map(
    'trim',
    explode(',', env('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173'))
)),
'allowed_headers' => ['*'],
'supports_credentials' => true,
```

To allow a hosted frontend domain, set `CORS_ALLOWED_ORIGINS` in `backend/.env`:
```env
CORS_ALLOWED_ORIGINS=http://localhost:5173,https://your-frontend-domain.com
```

---

## 10. Related API Documentation

- **Frontend Fetch & Service Templates**: `frontend/API_FETCH_GUIDE.md`
- **Frontend Feature Workflows**: `frontend/guide.md`
- **Backend Architecture & Workflows**: `backend/guide.md`
- **Postman Collection**: `backend/RestaurantOS_Postman_Collection.json`
