# RestaurantOS API Documentation

Complete REST API reference between the Vue 3 frontend (`frontend/`) and the Laravel backend (`backend/routes/api.php`).

---

## 1. Base URL & Headers

| Environment | Base URL | Notes |
| --- | --- | --- |
| **Production (Render)** | `https://ros-backend-agkp.onrender.com/api` | Set via `VITE_API_URL` in `frontend/.env` |
| **Local Dev (Vite Proxy)** | `/api` | Proxied by `frontend/vite.config.js` → `http://127.0.0.1:8000/api` |
| **Direct Local Backend** | `http://127.0.0.1:8000/api` | Used by Postman or `VITE_API_URL` override |

### Request Headers

**Public Endpoints**
```http
Accept: application/json
Content-Type: application/json
```

**Protected Endpoints (`auth:sanctum`)**
```http
Accept: application/json
Content-Type: application/json
Authorization: Bearer <access_token>
```

> **Note:** `frontend/src/services/api.js` automatically prepends `VITE_API_URL` (or `/api`), attaches `Authorization: Bearer <token>` from `localStorage`, and clears the session + redirects to `/login` on `401`.

### Seeded Test Accounts (`UserSeeder.php`)

Password for all seeded staff accounts: **`Test@12345`**

| Role | Email | Password | Landing Route |
| --- | --- | --- | --- |
| `admin` | `admin@ros.com` | `Test@12345` | `/admin` |
| `waiter` | `waiter@ros.com` | `Test@12345` | `/waiter` |
| `kitchen` | `kitchen@ros.com` | `Test@12345` | `/kitchen` |
| `cashier` | `cashier@ros.com` | `Test@12345` | `/cashier` |

### Common Error Responses

| Status | Meaning | Example Body |
| --- | --- | --- |
| `401 Unauthorized` | Missing/expired Sanctum token or wrong login | `{ "message": "Unauthenticated." }` |
| `403 Forbidden` | Inactive account or missing permission | `{ "message": "Forbidden. You do not have permission to perform this action." }` |
| `404 Not Found` | Resource ID does not exist | `{ "message": "No query results for model ..." }` |
| `409 Conflict` | Business-rule state conflict | `{ "success": false, "message": "..." }` |
| `422 Unprocessable Entity` | Request validation failed | `{ "message": "...", "errors": { "field": ["..."] } }` |

---

## 2. Auth API (`AuthController`)

### 2.1 Login

- **Endpoint:** `/login` (full URL: `POST {BASE_URL}/login`)
- **Method:** `POST`
- **Auth:** Public (no token required)
- **Description:** Authenticates a staff or admin user and issues a Laravel Sanctum Bearer token (valid for 8 hours).

**Fields (JSON Body):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `email` | string | Yes | Valid email, max 255 chars (case-insensitive) |
| `password` | string | Yes | String, max 255 chars |

**Example Request:**
```json
{
  "email": "admin@ros.com",
  "password": "Test@12345"
}
```

**Success Response (`200 OK`):**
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

**Error Responses:**
- `401 Unauthorized` (invalid email or password):
```json
{
  "success": false,
  "message": "Invalid email or password."
}
```
- `403 Forbidden` (account status is `inactive`):
```json
{
  "success": false,
  "message": "Your account is inactive."
}
```
- `422 Unprocessable Entity` (validation error):
```json
{
  "message": "Email is required.",
  "errors": {
    "email": ["Email is required."]
  }
}
```

---

### 2.2 Register

- **Endpoint:** `/auth/register`
- **Method:** `POST`
- **Auth:** Public (no token required)
- **Description:** Registers a new user account and assigns an existing role.

**Fields (JSON Body):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | string | Yes | Max 255 chars |
| `email` | string | Yes | Valid email, max 255 chars, unique in `users` |
| `password` | string | Yes | Min 8 chars |
| `role` | string | Yes | Must match an existing role name (`admin`, `waiter`, `kitchen`, `cashier`) |

**Example Request:**
```json
{
  "name": "Jane Doe",
  "email": "jane@ros.com",
  "password": "Password@1234",
  "role": "waiter"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Account created successfully.",
  "user": {
    "id": 5,
    "name": "Jane Doe",
    "email": "jane@ros.com",
    "role": "waiter"
  }
}
```

**Error Responses:**
- `422 Unprocessable Entity` (unknown role):
```json
{
  "success": false,
  "message": "Invalid role selected."
}
```
- `422 Unprocessable Entity` (duplicate email / validation failure):
```json
{
  "message": "The email has already been taken.",
  "errors": {
    "email": ["The email has already been taken."]
  }
}
```

---

### 2.3 Reset Password

- **Endpoint:** `/auth/reset-password`
- **Method:** `POST`
- **Auth:** Public (no token required)
- **Description:** Updates a user's password by email and revokes all existing Sanctum tokens for that user.

**Fields (JSON Body):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `email` | string | Yes | Valid email belonging to an existing user |
| `password` | string | Yes | Min 8 chars |

**Example Request:**
```json
{
  "email": "waiter@ros.com",
  "password": "NewPassword@123"
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Your password was updated."
}
```

**Error Response (`422 Unprocessable Entity`):**
```json
{
  "message": "The selected email is invalid.",
  "errors": {
    "email": ["The selected email is invalid."]
  }
}
```

---

### 2.4 Get Authenticated User

- **Endpoint:** `/user`
- **Method:** `GET`
- **Auth:** Required (`auth:sanctum` Bearer token)
- **Description:** Returns the currently logged-in user with `role.permissions` loaded for frontend RBAC checks.

**Fields:** None (send `Authorization: Bearer <access_token>` header).

**Example Request:**
```http
GET /api/user
Accept: application/json
Authorization: Bearer 1|laravel_sanctum_token_here...
```

**Success Response (`200 OK`):**
```json
{
  "id": 1,
  "role_id": 1,
  "name": "Administrator",
  "email": "admin@ros.com",
  "phone": null,
  "department": null,
  "status": "active",
  "role": {
    "id": 1,
    "name": "admin",
    "description": null,
    "permissions": [
      { "id": 1, "name": "view_dashboard", "description": null },
      { "id": 2, "name": "manage_users", "description": null }
    ]
  }
}
```

**Error Response (`401 Unauthorized`):**
```json
{
  "message": "Unauthenticated."
}
```

---

### 2.5 Logout

- **Endpoint:** `/logout`
- **Method:** `POST`
- **Auth:** Required (`auth:sanctum` Bearer token)
- **Description:** Revokes the current Sanctum personal access token.

**Fields:** None (send `Authorization: Bearer <access_token>` header).

**Example Request:**
```http
POST /api/logout
Accept: application/json
Authorization: Bearer 1|laravel_sanctum_token_here...
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

**Error Response (`401 Unauthorized`):**
```json
{
  "message": "Unauthenticated."
}
```

---

## 3. Admin & Staff API

All endpoints in this section require `Authorization: Bearer <access_token>`.

### 3.1 Admin Dashboard (`DashboardController`)

- **Endpoint:** `/admin/dashboard`
- **Method:** `GET`
- **Permission:** `view_dashboard`
- **Description:** Returns KPI counts, today's revenue, dining zone occupancy, and the 10 latest orders.

**Fields:** None.

**Example Request:**
```http
GET /api/admin/dashboard
Authorization: Bearer <access_token>
```

**Success Response (`200 OK`):**
```json
{
  "kpis": {
    "total_tables": 11,
    "available_tables": 5,
    "occupied_tables": 4,
    "reserved_tables": 1,
    "cleaning_tables": 1,
    "active_sessions": 4,
    "seated_guests": 12,
    "today_orders": 8,
    "pending_orders": 2,
    "in_kitchen_orders": 3,
    "ready_orders": 1,
    "today_revenue": 420.5,
    "total_menu_items": 9,
    "active_staff": 3
  },
  "dining_zones": [
    {
      "name": "Main Dining Room",
      "total_tables": 6,
      "occupied_tables": 2,
      "available_tables": 2,
      "occupancy": 33
    }
  ],
  "recent_orders": []
}
```

**Error Response (`403 Forbidden`):**
```json
{
  "message": "Forbidden. You do not have permission to perform this action."
}
```

---

### 3.2 Staff Management (`StaffController`)

Managed staff roles: `waiter`, `kitchen`, `cashier`, `bar`. All `/admin/staff*` routes require permission **`manage_users`**.

#### A. List Staff
- **Endpoint:** `/admin/staff`
- **Method:** `GET`
- **Description:** Returns a paginated list (15 per page) of staff accounts with their `role`.

**Fields (Query Params):**
| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `search` | string | No | Matches `name`, `email`, `phone`, or `department` |
| `status` | string | No | `active` or `inactive` |
| `page` | integer | No | Page number for pagination |

**Example Request:**
```http
GET /api/admin/staff?search=waiter&status=active&page=1
Authorization: Bearer <access_token>
```

**Success Response (`200 OK`):**
```json
{
  "current_page": 1,
  "data": [
    {
      "id": 2,
      "role_id": 4,
      "name": "Waiter",
      "email": "waiter@ros.com",
      "phone": null,
      "department": null,
      "status": "active",
      "role": { "id": 4, "name": "waiter" }
    }
  ],
  "last_page": 1,
  "per_page": 15,
  "total": 1
}
```

**Error Response (`403 Forbidden`):**
```json
{
  "message": "Forbidden. You do not have permission to perform this action."
}
```

#### B. Create Staff
- **Endpoint:** `/admin/staff`
- **Method:** `POST`
- **Description:** Creates a new staff user with status defaulting to `active`.

**Fields (JSON Body):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `role_id` | integer | Yes | Must belong to `waiter`, `kitchen`, `cashier`, or `bar` role |
| `name` | string | Yes | Max 255 chars |
| `email` | string | Yes | Valid email, max 255 chars, unique in `users` |
| `password` | string | Yes | Min 8 chars |
| `phone` | string | No | Nullable, max 30 chars |
| `department` | string | No | Nullable, max 50 chars |

**Example Request:**
```json
{
  "role_id": 4,
  "name": "Elena Rostova",
  "email": "elena@ros.com",
  "password": "Password@123",
  "phone": "012345678",
  "department": "Floor Service"
}
```

**Success Response (`201 Created`):**
```json
{
  "message": "Staff created successfully.",
  "data": {
    "id": 6,
    "role_id": 4,
    "name": "Elena Rostova",
    "email": "elena@ros.com",
    "phone": "012345678",
    "department": "Floor Service",
    "status": "active",
    "role": { "id": 4, "name": "waiter" }
  }
}
```

**Error Response (`422 Unprocessable Entity`):**
```json
{
  "message": "The selected role id is invalid.",
  "errors": {
    "role_id": ["The selected role id is invalid."]
  }
}
```

#### C. Get Single Staff
- **Endpoint:** `/admin/staff/{staff}`
- **Method:** `GET`
- **Description:** Returns a single staff member by ID (`404` if user is not a staff role).

**Fields (Path):** `staff` (integer, required) — User ID.

**Success Response (`200 OK`):**
```json
{
  "id": 2,
  "role_id": 4,
  "name": "Waiter",
  "email": "waiter@ros.com",
  "phone": null,
  "department": null,
  "status": "active",
  "role": { "id": 4, "name": "waiter" }
}
```

**Error Response (`404 Not Found`):**
```json
{
  "message": "No query results for model [App\\Models\\User]."
}
```

#### D. Update Staff
- **Endpoint:** `/admin/staff/{staff}`
- **Method:** `PUT` or `PATCH`
- **Description:** Updates staff details; omit or leave `password` null to keep existing password.

**Fields (JSON Body — all optional):**
| Field | Type | Rules |
| --- | --- | --- |
| `role_id` | integer | Must be a valid staff role ID (`waiter`, `kitchen`, `cashier`, `bar`) |
| `name` | string | Max 255 chars |
| `email` | string | Valid email, unique except current staff |
| `password` | string | Nullable, min 8 chars if provided |
| `phone` | string | Nullable, max 30 chars |
| `department` | string | Nullable, max 50 chars |
| `status` | string | `active` or `inactive` |

**Example Request:**
```json
{
  "department": "Patio Service",
  "phone": "099887766"
}
```

**Success Response (`200 OK`):**
```json
{
  "message": "Staff updated successfully.",
  "data": {
    "id": 6,
    "name": "Elena Rostova",
    "department": "Patio Service",
    "phone": "099887766",
    "status": "active"
  }
}
```

**Error Response (`422 Unprocessable Entity`):** Validation error JSON.

#### E. Update Staff Status
- **Endpoint:** `/admin/staff/{staff}/status`
- **Method:** `PATCH`
- **Description:** Activates or deactivates a staff member. Setting `inactive` revokes all their Sanctum tokens.

**Fields (JSON Body):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `status` | string | Yes | `active` or `inactive` |

**Example Request:**
```json
{
  "status": "inactive"
}
```

**Success Response (`200 OK`):**
```json
{
  "message": "Staff status updated successfully.",
  "data": {
    "id": 6,
    "status": "inactive"
  }
}
```

**Error Response (`422 Unprocessable Entity`):**
```json
{
  "message": "The selected status is invalid.",
  "errors": {
    "status": ["The selected status is invalid."]
  }
}
```

#### F. Delete Staff
- **Endpoint:** `/admin/staff/{staff}`
- **Method:** `DELETE`
- **Description:** Revokes tokens and deletes the staff member.

**Success Response (`200 OK`):**
```json
{
  "message": "Staff deleted successfully."
}
```

**Error Response (`404 Not Found`):** User ID not found or non-staff user.

---

### 3.3 Roles & Permissions (`RoleController`)

All `/admin/roles*` routes require permission **`manage_roles`** or **`manage_permissions`**.

#### A. List Roles & Permissions
- **Endpoint:** `/admin/roles`
- **Method:** `GET`
- **Description:** Returns all roles (with `permissions` and `users_count`) plus the master list of all permissions.

**Success Response (`200 OK`):**
```json
{
  "roles": [
    {
      "id": 1,
      "name": "admin",
      "description": null,
      "users_count": 1,
      "permissions": [
        { "id": 1, "name": "view_dashboard" }
      ]
    }
  ],
  "permissions": [
    { "id": 1, "name": "view_dashboard", "description": null }
  ]
}
```

#### B. Create Role
- **Endpoint:** `/admin/roles`
- **Method:** `POST`
- **Description:** Creates a role (name stored lowercase) and optionally assigns permissions.

**Fields (JSON Body):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | string | Yes | Max 50 chars, unique in `roles` |
| `description` | string | No | Nullable, max 255 chars |
| `permission_ids` | integer[] | No | Array of valid IDs in `permissions` |

**Example Request:**
```json
{
  "name": "supervisor",
  "description": "Shift floor supervisor",
  "permission_ids": [1, 8, 9]
}
```

**Success Response (`201 Created`):**
```json
{
  "message": "Role created successfully.",
  "data": {
    "id": 5,
    "name": "supervisor",
    "description": "Shift floor supervisor",
    "users_count": 0,
    "permissions": []
  }
}
```

**Error Response (`422 Unprocessable Entity`):** Validation error JSON.

#### C. Get / Update / Delete Role
- **Get Single:** `GET /admin/roles/{role}` → returns the role object with `permissions` and `users_count`.
- **Update:** `PUT` / `PATCH /admin/roles/{role}` — accepts optional `name`, `description`, `permission_ids`. Cannot rename the `admin` role (`422`).
- **Delete:** `DELETE /admin/roles/{role}` — detaches permissions and deletes role. Returns `422` if `admin` role or if role still has users.

#### D. Sync Role Permissions
- **Endpoint:** `/admin/roles/{role}/permissions`
- **Method:** `PUT`
- **Description:** Replaces the role's permission set with the provided `permission_ids`.

**Fields (JSON Body):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `permission_ids` | integer[] | Yes | Array of existing `permissions.id` values |

**Example Request:**
```json
{
  "permission_ids": [1, 2, 5, 8]
}
```

**Success Response (`200 OK`):**
```json
{
  "message": "Role permissions updated successfully.",
  "data": {
    "id": 4,
    "name": "waiter",
    "users_count": 1,
    "permissions": []
  }
}
```

**Error Response (`422 Unprocessable Entity`):**
```json
{
  "message": "The permission ids field is required.",
  "errors": {
    "permission_ids": ["The permission ids field is required."]
  }
}
```

---

### 3.4 Notifications (`NotificationController`)

Requires `auth:sanctum` token. Creating notifications (`POST`) additionally requires the `admin` role.

| Endpoint | Method | Description | Key Fields |
| --- | --- | --- | --- |
| `/admin/notifications` | `GET` | List current user's notifications + `unread_count` | Query: `unread` (`true`/`1`) |
| `/admin/notifications` | `POST` | Create notification (admin only) | Body: `user_id` (req), `type` (req), `title` (req), `message` (req), `order_id`, `dining_session_id`, `data` |
| `/admin/notifications/{notification}` | `GET` | Get a single notification owned by user | Path: `notification` |
| `/admin/notifications/{notification}` | `PUT` / `PATCH` | Set read/unread state | Body: `is_read` (boolean, required) |
| `/admin/notifications/{notification}/read` | `PATCH` | Mark one notification as read | Path: `notification` |
| `/admin/notifications/read-all` | `PATCH` | Mark all unread user notifications as read | None |
| `/admin/notifications/{notification}` | `DELETE` | Delete user's notification | Path: `notification` |

**Example `GET /admin/notifications` Success (`200 OK`):**
```json
{
  "data": [
    {
      "id": 1,
      "user_id": 1,
      "type": "order_placed",
      "title": "New Order",
      "message": "Table T-01 placed order ORD-101.",
      "is_read": false,
      "read_at": null
    }
  ],
  "unread_count": 1
}
```

**Error Response (`403 Forbidden` on `POST` by non-admin):**
```json
{
  "message": "Admin access required."
}
```

---

### 3.5 Audit Logs (`AuditLogController`)

- `POST /admin/audit-logs` requires `auth:sanctum` token.
- `GET` / `DELETE /admin/audit-logs*` require permission **`view_audit_logs`** AND the **`admin`** role.

| Endpoint | Method | Description | Key Fields |
| --- | --- | --- | --- |
| `/admin/audit-logs` | `GET` | Paginated audit logs (20/page) | Query: `search`, `action`, `user_id`, `page` |
| `/admin/audit-logs` | `POST` | Record audit event for current user | Body: `action` (req, max 100), `description` (nullable, max 5000) |
| `/admin/audit-logs/{audit_log}` | `GET` | Get single audit log | Path: `audit_log` |
| `/admin/audit-logs/{audit_log}` | `DELETE` | Delete audit log entry | Path: `audit_log` |

**Example `POST /admin/audit-logs` Request:**
```json
{
  "action": "role_updated",
  "description": "Updated permissions for waiter role"
}
```

**Success Response (`201 Created`):**
```json
{
  "message": "Audit log recorded.",
  "data": {
    "id": 10,
    "user_id": 1,
    "action": "role_updated",
    "description": "Updated permissions for waiter role",
    "ip_address": "127.0.0.1"
  }
}
```

**Error Response (`403 Forbidden`):**
```json
{
  "message": "Admin access required."
}
```

---

## 4. Categories & Menu Items API

### 4.1 Categories (`CategoryController`)

| Endpoint | Method | Auth / Permission | Description |
| --- | --- | --- | --- |
| `/categories` | `GET` | Public | List all categories with `menu_items_count` |
| `/categories/{category}` | `GET` | Public | Get single category with `menu_items` |
| `/categories` | `POST` | `manage_categories` | Create a menu category |
| `/categories/{category}` | `PUT` / `PATCH` | `manage_categories` | Update a menu category |
| `/categories/{category}` | `DELETE` | `manage_categories` | Delete a menu category |

**Fields for `POST /categories` (`PUT`/`PATCH` make fields `sometimes`):**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `name` | string | Yes | Max 100 chars, unique in `categories` |
| `description` | string | No | Nullable |
| `image` | string | No | Nullable, max 255 chars |
| `status` | string | No | `active` or `inactive` |

**Example `POST /categories` Request:**
```json
{
  "name": "Chef Specials",
  "description": "Seasonal signature dishes",
  "status": "active"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Category created successfully",
  "data": {
    "id": 1,
    "name": "Chef Specials",
    "description": "Seasonal signature dishes",
    "status": "active"
  }
}
```

**Error Response (`422 Unprocessable Entity`):** Validation error JSON.

---

### 4.2 Menu Items (`MenuItemController`)

| Endpoint | Method | Auth / Permission | Description |
| --- | --- | --- | --- |
| `/menu-items` | `GET` | Public | List menu items (filterable) with `category` |
| `/menu-items/{menu_item}` | `GET` | Public | Get single menu item with `category` |
| `/menu-items` | `POST` | `manage_menu` | Create a menu item |
| `/menu-items/{menu_item}` | `PUT` / `PATCH` | `manage_menu` | Update a menu item |
| `/menu-items/{id}/availability` | `PATCH` | `manage_menu` or `manage_kitchen` | Toggle item availability (`status`: `available` or `unavailable`) |
| `/menu-items/{menu_item}` | `DELETE` | `manage_menu` | Delete a menu item (`409` if referenced by orders) |

**Query Params for `GET /menu-items`:** `category_id`, `item_type` (e.g. `food`, `drink`), `status` (e.g. `available`).

**Fields for `POST /menu-items`:**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `category_id` | integer | No | Nullable, exists in `categories.id` |
| `name` | string | Yes | Max 200 chars |
| `description` | string | No | Nullable |
| `price` | number | Yes | Numeric, `>= 0`, max `99999999.99` |
| `image` | string | No | Nullable, max 200 chars |
| `item_type` | string | No | Max 20 chars (e.g. `food`, `drink`) |
| `status` | string | No | Max 20 chars (e.g. `available`, `unavailable`) |

**Example `POST /menu-items` Request:**
```json
{
  "category_id": 1,
  "name": "Prime Ribeye Steak (10oz)",
  "description": "Dry-aged USDA Prime Angus",
  "price": 38.00,
  "item_type": "food",
  "status": "available"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Menu item created successfully",
  "data": {
    "id": 1,
    "category_id": 1,
    "name": "Prime Ribeye Steak (10oz)",
    "price": "38.00",
    "item_type": "food",
    "status": "available",
    "category": { "id": 1, "name": "Chef Specials" }
  }
}
```

**Error Response (`409 Conflict` on `DELETE` when item has order history):**
```json
{
  "success": false,
  "message": "Cannot delete a menu item that has order history."
}
```

---

### 4.3 Public Customer QR Table & Order API (`PublicQrController`)

No authentication required (`auth:sanctum` is NOT applied).

| Endpoint | Method | Description |
| --- | --- | --- |
| `/public/tables` | `GET` | List public restaurant table metadata and `qr_token` values |
| `/public/tables/{qrToken}` | `GET` | Resolve a scanned table QR token (`qr_token` or `table_number`) and active session |
| `/public/orders` | `POST` | Place a dine-in order directly from a scanned QR table (`qr_token` + `items`) |
| `/public/orders/{orderNumber}` | `GET` | Track a placed customer QR order's live kitchen status by `order_number` |

**Example `POST /public/orders` Request:**
```json
{
  "qr_token": "ROS-T04-MAIN",
  "guest_name": "Alex",
  "guest_count": 2,
  "note": "No onions please",
  "items": [
    { "menu_item_id": 1, "quantity": 2, "note": "Extra Cheese" }
  ]
}
```

---

## 5. Restaurant Tables & Dining Sessions API

All endpoints in this section require permission **`manage_tables`** or **`create_orders`**.

### 5.1 Restaurant Tables (`RestaurantTableController`)

| Endpoint | Method | Description |
| --- | --- | --- |
| `/restaurant-tables` | `GET` | List all tables with `active_session` |
| `/restaurant-tables` | `POST` | Create a table (auto-generates `qr_token` UUID if omitted) |
| `/restaurant-tables/{restaurant_table}` | `GET` | Get table with `dining_sessions` and `active_session` |
| `/restaurant-tables/{restaurant_table}` | `PUT` / `PATCH` | Update table details/capacity/status |
| `/restaurant-tables/{restaurant_table}` | `DELETE` | Delete table (`409` if it has session history) |

**Fields for `POST /restaurant-tables`:**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `table_number` | string | Yes | Max 20 chars, unique in `restaurant_tables` |
| `name` | string | No | Nullable, max 100 chars |
| `zone` | string | No | Max 80 chars |
| `shape` | string | No | Max 40 chars |
| `qr_token` | string | No | Max 255 chars, unique (auto-UUID if omitted) |
| `capacity` | integer | No | Integer `>= 1` |
| `status` | string | No | `available`, `occupied`, `reserved`, or `maintenance` |
| `notes` | string | No | Nullable |

**Example `POST /restaurant-tables` Request:**
```json
{
  "table_number": "T-12",
  "name": "Corner Four-Top",
  "zone": "Main Dining Room",
  "shape": "Square",
  "capacity": 4,
  "status": "available"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Restaurant table created successfully",
  "data": {
    "id": 12,
    "table_number": "T-12",
    "name": "Corner Four-Top",
    "zone": "Main Dining Room",
    "shape": "Square",
    "qr_token": "8d4a7c2e-...",
    "capacity": 4,
    "status": "available"
  }
}
```

**Error Responses:**
- `422 Unprocessable Entity` (reducing `capacity` below active guest count):
```json
{
  "success": false,
  "message": "Capacity cannot be less than the current guest count."
}
```
- `409 Conflict` (changing status away from `occupied` with active session):
```json
{
  "success": false,
  "message": "Close the active dining session before changing table status."
}
```

---

### 5.2 Dining Sessions (`DiningSessionController`)

- **Read & Close routes** (`GET /dining-sessions`, `GET /dining-sessions/{id}`, `POST /dining-sessions/{id}/close`) allow `manage_tables`, `create_orders`, or `manage_payments` (accessible to Admin, Waiter, and Cashier).
- **Write/Delete routes** (`POST /dining-sessions`, `PUT/PATCH /dining-sessions/{id}`, `DELETE /dining-sessions/{id}`) require `manage_tables` or `create_orders`.

| Endpoint | Method | Description |
| --- | --- | --- |
| `/dining-sessions` | `GET` | List dining sessions (`?status=active\|closed`) with `table`, `orders.items.menuItem`, `orders.payments`, and `payments` |
| `/dining-sessions` | `POST` | Open a new session on an available table (sets table to `occupied`) |
| `/dining-sessions/{dining_session}` | `GET` | Get session with `table`, `orders.items.menuItem`, `orders.payments`, and `payments.user` |
| `/dining-sessions/{dining_session}` | `PUT` / `PATCH` | Update `guest_name`, `guest_count`, `notes` |
| `/dining-sessions/{id}/close` | `POST` | Close an active session (sets session `closed` & table `available`) |
| `/dining-sessions/{dining_session}` | `DELETE` | Delete closed session (`409` if active or has orders/payments) |

**Fields for `POST /dining-sessions`:**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `table_id` | integer | Yes | Must exist in `restaurant_tables.id` and have status `available` |
| `guest_count` | integer | Yes | Integer `>= 1` and `<= table.capacity` |
| `guest_name` | string | No | Nullable, max 120 chars |
| `notes` | string | No | Nullable |

**Example `POST /dining-sessions` Request:**
```json
{
  "table_id": 1,
  "guest_name": "Walk-in Party",
  "guest_count": 2,
  "notes": "Window seat"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Dining session opened successfully",
  "data": {
    "id": 1,
    "table_id": 1,
    "session_code": "DS-9A4K2M8P1Q",
    "guest_name": "Walk-in Party",
    "guest_count": 2,
    "status": "active"
  }
}
```

**Error Responses:**
- `409 Conflict`: `"This table is not available."` / `"This table already has an active session."` / `"Only active sessions can be closed."`
- `422 Unprocessable Entity`: `"Guest count exceeds table capacity."`

---

## 6. Orders & Kitchen API (`OrderController`)

| Endpoint | Method | Permission | Description |
| --- | --- | --- | --- |
| `/orders` | `GET` | `view_orders` | Paginated orders (`?status=`, `?order_type=`, `?session_id=`, `?search=`, `?per_page=`) with `user`, `session.table`, `items.menuItem`, `payments`, `statusHistories`, `cancellationReasons` |
| `/orders/cancellations` | `GET` | `view_orders` | Paginated cancellation history (`?search=`, `?per_page=`) with `order.session.table`, `order.user`, and `user` |
| `/orders` | `POST` | `create_orders` | Create a new order (supports optional `items` array; calculates `total_amount` automatically) |
| `/orders/{order}` | `GET` | `view_orders` | Get order with `user`, `session.table`, `items.menuItem`, `payments.user`, `statusHistories.user`, `cancellationReasons.user` |
| `/orders/{order}` | `PUT` / `PATCH` | `update_orders` | Update `session_id`, `order_type`, `note`, and optionally replace `items` (recalculates `total_amount`) |
| `/orders/{orderId}/items` | `POST` | `update_orders` | Add a menu item to an open order and recalculate `total_amount` |
| `/orders/{orderId}/items/{itemId}` | `DELETE` | `update_orders` | Remove an order item from an unpaid/open order and recalculate `total_amount` |
| `/orders/{id}/status` | `PATCH` | `update_orders` or `manage_kitchen` | Update kitchen/order status (`pending`, `preparing`, `ready`, `completed`, `cancelled`) and record `OrderStatusHistory` |
| `/orders/{id}/cancel` | `POST` | `cancel_orders` or `update_orders` | Cancel an unpaid/incomplete order with a required `reason` and optional `description` |
| `/orders/{order}` | `DELETE` | `cancel_orders` | Delete order (`422` if order already has payments) |

**Fields for `POST /orders`:**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `session_id` | integer | No | Nullable, exists in `dining_sessions.id` (must not be `closed`) |
| `order_type` | string | No | `dine_in` (default), `takeaway`, or `delivery` |
| `note` | string | No | Nullable |
| `items` | array | No | Min 1 item when provided |
| `items.*.menu_item_id` | integer | Yes (with `items`) | Exists in `menu_items.id` (must be `available`) |
| `items.*.quantity` | integer | Yes (with `items`) | `1` to `100` |
| `items.*.note` | string | No | Nullable, max 500 chars |

**Example `POST /orders` Request:**
```json
{
  "session_id": 1,
  "order_type": "dine_in",
  "note": "No peanuts",
  "items": [
    { "menu_item_id": 1, "quantity": 2, "note": "Medium rare" }
  ]
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Order created successfully.",
  "data": {
    "id": 10,
    "session_id": 1,
    "user_id": 2,
    "order_number": "ORD-8X3K9P2M1Q",
    "order_type": "dine_in",
    "status": "pending",
    "total_amount": "76.00",
    "note": "No peanuts",
    "items": []
  }
}
```

**Cancel Order (`POST /api/orders/{id}/cancel`):**
- **Fields:** `reason` (string, required, max 255), `description` (string, optional, max 1000)
- **Example Request:**
```json
{
  "reason": "Customer changed mind",
  "description": "Switched to another dish before preparation"
}
```
- **Error Responses (`422`):** Already cancelled, already completed, or has paid payments.

**Update Order Status (`PATCH /orders/{id}/status`):**
- **Fields:** `status` (`pending`, `preparing`, `ready`, `completed`, `cancelled` — required), `note` (optional), `reason` (optional when cancelling)
- **Example Request:**
```json
{
  "status": "ready"
}
```
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Order status updated successfully.",
  "data": {
    "id": 10,
    "order_number": "ORD-8X3K9P2M1Q",
    "status": "ready"
  }
}
```
- **Error Response (`422 Unprocessable Entity` on `DELETE /orders/{order}` with payments):**
```json
{
  "success": false,
  "message": "Cannot delete an order that has payments."
}
```

---

## 7. Payments API (`PaymentController`)

All payment routes require permission **`manage_payments`**.

| Endpoint | Method | Description |
| --- | --- | --- |
| `/payments` | `GET` | Paginated payments (`?status=`, `?payment_method=`, `?dining_session_id=`, `?order_id=`, `?search=`, `?per_page=`) with `order.items.menuItem`, `user`, `diningSession.table` |
| `/payments` | `POST` | Create a payment (starts in `pending` status; prevents duplicate pending payments, cancelled orders, and over-payments) |
| `/payments/{id}` | `GET` | Get single payment with `order.items.menuItem`, `user`, `diningSession.table` |
| `/payments/{id}/status` | `PATCH` | Transition a `pending` payment to `paid`, `failed`, or `cancelled` |
| `/orders/{orderId}/payment` | `GET` | List all payments for an order + `summary` (`order_total`, `paid_amount`, `remaining_balance`) |

**Fields for `POST /payments`:**
| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `order_id` | integer | Yes | Must exist in `orders.id` |
| `amount` | number | Yes | Numeric `> 0`, max `99999999.99` |
| `payment_method` | string | Yes | `cash`, `card`, `qr`, or `bank_transfer` |
| `transaction_ref` | string | No | Nullable, max 100 chars, unique in `payments` |
| `notes` | string | No | Nullable |

**Example `POST /payments` Request:**
```json
{
  "order_id": 10,
  "amount": 45.50,
  "payment_method": "card",
  "transaction_ref": "TXN-2026-0001",
  "notes": "Table T-01 checkout"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Payment created successfully.",
  "data": {
    "id": 1,
    "order_id": 10,
    "dining_session_id": 1,
    "user_id": 4,
    "amount": "45.50",
    "payment_method": "card",
    "status": "pending",
    "transaction_ref": "TXN-2026-0001"
  }
}
```

**Update Payment Status (`PATCH /payments/{id}/status`):**
- **Fields:** `status` (`pending`, `paid`, `failed`, `refunded`, `cancelled` — required), `transaction_ref` (optional, unique), `notes` (optional)
- **Example Request:**
```json
{
  "status": "paid",
  "transaction_ref": "TXN-2026-0001"
}
```
- **Error Response (`422 Unprocessable Entity`):**
```json
{
  "success": false,
  "message": "Only pending payments can change status."
}
```
*(Attempting to transition directly from `pending` to `refunded` returns `422`: `"A pending payment cannot be refunded."`)*

---

## 8. CORS Configuration & Related Guides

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

- **Frontend Fetch & Service Templates:** [API_FETCH_GUIDE.md](file:///d:/etecshool/internship_backend/restaurant_ordering_system/frontend/API_FETCH_GUIDE.md)
- **Frontend Feature Workflows:** [guide.md](file:///d:/etecshool/internship_backend/restaurant_ordering_system/frontend/guide.md)
- **Backend Architecture & Workflows:** [backend/guide.md](file:///d:/etecshool/internship_backend/restaurant_ordering_system/backend/guide.md)
- **Postman Collection:** [RestaurantOS_Postman_Collection.json](file:///d:/etecshool/internship_backend/restaurant_ordering_system/backend/RestaurantOS_Postman_Collection.json)
