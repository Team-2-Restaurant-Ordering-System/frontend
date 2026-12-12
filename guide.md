# RestaurantOS Frontend Guide & Feature Workflows

This guide explains how the **RestaurantOS** Vue 3 frontend works, how every role and feature connects together, and how the 4-person frontend team can continue integrating the remaining modules with the Laravel backend.

---

## 1. Quick Start & Configuration

### Run Locally
```bash
cd frontend
npm install
npm run dev
```

### Build for Production
```bash
npm --prefix frontend run build
```

### API Base URL (`VITE_API_URL`)
- By default, `src/services/api.js` and `src/services/authService.js` use `import.meta.env?.VITE_API_URL || '/api'`.
- In local development, `vite.config.js` proxies `/api` requests to `http://127.0.0.1:8000`.
- To point to a hosted backend server, create `frontend/.env.local`:
  ```env
  VITE_API_URL=https://your-backend-domain.com/api
  ```

---

## 2. Authentication & Role-Based Routing

Authentication state is managed in `src/composables/useAuth.js` and enforced globally in `src/router/index.js`.

### Seeded Staff Accounts
All seeded accounts share the password **`Test@12345`**:

| Role | Email | Default Landing Route |
| --- | --- | --- |
| **Admin** | `admin@ros.com` | `/admin` |
| **Waiter** | `waiter@ros.com` | `/waiter` |
| **Kitchen** | `kitchen@ros.com` | `/kitchen` |
| **Cashier** | `cashier@ros.com` | `/cashier` |

### Auth Workflow
1. **Login (`/login`)**: `LoginPage.vue` calls `POST /api/login` via `authService.js`, stores the Sanctum Bearer token and user in `localStorage` (`setSession`), fetches `GET /api/user` with `role.permissions` (`fetchUser(true)`), and redirects to `defaultRouteForRole(role)`.
2. **Register (`/register`)**: `RegisterPage.vue` calls `POST /api/auth/register` with `name`, `email`, `role`, and `password` (12–20 characters with uppercase, lowercase, number, and symbol).
3. **Reset Password (`/reset-password`)**: `ResetPasswordPage.vue` calls `POST /api/auth/reset-password`.
4. **Route Protection (`router.beforeEach`)**:
   - **Public routes**: `/login`, `/register`, `/reset-password`, `/home`, `/menu`, `/preview` are always accessible (allowing account switching at `/login`).
   - **Authenticated routes**: Every role is locked to its workspace:
     - `admin`: `/admin` and `/admin/*`
     - `waiter`: `/waiter` and `/waiter/*`
     - `kitchen`: `/kitchen`, `/kitchen/*`, and `/admin/kitchen-bar`
     - `cashier`: `/cashier`, `/cashier/*`, `/admin/billing*`, `/admin/orders*`, `/admin/kitchen-bar`, `/billing`, `/payment/*`, `/receipt/*`
5. **Logout**: Calling `logout()` from `useAuth()` sends `POST /api/logout`, clears `token` and `user` from `localStorage`, and navigates to `/login`.

---

## 3. End-to-End Restaurant Workflow

```
Customer (/home, /menu)
   │  Browses dishes, places order, tracks status (/preview)
   ▼
Waiter (/waiter, /waiter/floor)
   │  Seats guests on tables, opens dining sessions, adds/submits orders
   ▼
Kitchen & Bar (/kitchen, /admin/kitchen-bar)
   │  Receives tickets, marks items done, moves Pending → Preparing → Ready → Bump
   ▼
Waiter / Runner (/waiter/kitchen-status)
   │  Picks up Ready dishes and serves table; marks Bill Requested when guests finish
   ▼
Cashier (/cashier, /admin/billing)
   │  Splits bill (Single / Even / By Item), applies comp/tip, charges payment, settles & prints receipt
   ▼
Admin (/admin, /admin/staff)
   Monitors KPIs, manages menu/tables/staff, configures Roles & Permissions, reviews Audit Logs
```

---

## 4. Feature-by-Feature Guide

### A. Public & Customer Ordering
- **`/home`** (`src/pages/home/HomePage.vue`): Customer-facing digital menu showcase.
- **`/menu`** (`src/pages/menu/MenuPage.vue`): Menu browsing with category filters and cart/ordering flow.
- **`/preview`** (`src/pages/preview/PreviewPage.vue`): Live order tracker preview for customers.
- **`/billing`**, **`/payment/:id`**, **`/receipt/:id`**: Customer/standalone billing, payment, and receipt views.

### B. Admin Portal (`src/components/admin/AdminLayout.vue`)
- **Dashboard (`/admin`)** (`src/pages/admin/Dashbord/DashboardPage.vue`): Service KPIs, revenue/orders overview, and quick operational links.
- **Restaurant Tables (`/admin/tables`)** (`src/pages/admin/TablesPage.vue`): Create/edit tables, zone filtering (`Main Dining`, `Garden Patio`, `Bar`), and status management (`Available`, `Occupied`, `Reserved`, `Cleaning`, `Out of Service`).
- **Dining Sessions (`/admin/sessions`)** (`src/pages/admin/DiningSessionsPage.vue`): Active and closed table sessions, guest count, assigned server, and `SessionDetailsDrawer.vue`.
- **Orders (`/admin/orders*`)**:
  - `OrderManagement.vue` (`/admin/orders`): Filterable order list (`Pending`, `In progress`, `Ready`, `Completed`, `Cancelled`).
  - `CreateOrder.vue` (`/admin/orders/create`): Create a new table/takeaway order.
  - `OrderDetails.vue` (`/admin/orders/:orderId`) & `OrderStatus.vue` (`/admin/orders/:orderId/status`): Line-item details and status updates.
  - `CancellationHistory.vue` (`/admin/orders/cancellations`): Cancelled orders and reasons.
- **Menu Management (`/admin/menu-management/*`)**:
  - `MenuCategoriesPage.vue` (`/admin/menu-management/categories`): Manage menu categories.
  - `MenuItemsPage.vue` (`/admin/menu-management/items`): Manage dishes, prices, descriptions, and availability.
- **Staff & Administration (`/admin/staff`)** (`src/pages/admin/StaffAdministrationPage.vue`):
  - **Staff**: Add, edit, activate/deactivate staff accounts.
  - **Roles & Permissions** (`?tab=roles`): Live permission matrix synced with `GET /api/admin/roles` and `PUT /api/admin/roles/{id}/permissions` via `src/composables/useRoles.js` and `src/services/roleService.js`.
  - **Reports** (`?tab=reports`): Operational and sales summaries.
  - **Audit Logs** (`?tab=audit`): System activity trail.
  - **Notifications** (`?tab=notifications`) & **Profile** (`?tab=profile`).
- **Settings (`/admin/settings`)** (`src/pages/admin/SettingsPage.vue`): Restaurant-wide configuration.

### C. Waiter Portal (`src/components/waiter/WaiterLayout.vue`)
- **Dashboard (`/waiter`)** (`src/components/waiter/Dashboard.vue`): Occupied/available table counts, active guests, active revenue, recent sessions, and floor attention alerts.
- **Floor & Tables (`/waiter/floor`)** (`src/components/waiter/FloorAndTable.vue`): Zone tabs, table cards, seat-table modal, side detail panel, add-item modal, and bill request / pickup actions.
- **Orders (`/waiter/orders`)** (`src/components/waiter/Orders.vue`): Filter and search table orders.
- **Kitchen Status (`/waiter/kitchen-status`)** (`src/components/waiter/KitchenAndStatus.vue`): Station filter (`All stations`, `Kitchen`, `Bar`) and ticket readiness tracking.
- **Menu (`/waiter/menu`)** (`src/components/waiter/Menu.vue`): Quick dish lookup and availability toggle.
- **My Profile (`/waiter/profile`)**, **Settings (`/waiter/settings`)**, and **Logout (`/waiter/logout`)**.

### D. Kitchen Portal (`src/components/kitchen/KitchenRoleLayout.vue`)
- **Kitchen Display (KDS) (`/kitchen`)** (`src/components/kitchen/KitchenDisplay.vue`):
  - Station filter tabs (`All Stations`, `Hot Line / Grill`, `Sauté & Pasta`, `Garde Manger`, `Dessert & Bar`).
  - Ticket cards with elapsed timer (`NEW TICKET`, `ON TRACK`, `DELAYED`, `READY AT PASS`), allergy warning banners, per-item completion checkboxes, `Start Preparing` / `Mark as Ready` / `Complete / Bump Order`, and `Recall Last Bumped`.
- **Kitchen Dashboard (`/kitchen/dashboard`)** (`src/components/kitchen/KitchenDashboard.vue`): Active tickets, average prep time, delayed alerts, and station load bars.
- **86 List (`/kitchen/lists`)** (`src/components/kitchen/Lists.vue`): Out-of-stock / unavailable item tracking.
- **Order History (`/kitchen/order-history`)** (`src/components/kitchen/OrderHistory.vue`): Completed and bumped tickets.
- **My Profile (`/kitchen/profile`)** & **Settings (`/kitchen/settings`)**: Terminal station, prep target / delay alert thresholds, sound/print toggles, and display preferences.

### E. Cashier & Billing Portal (`/cashier` & `/admin/billing*`)
- **Billing & Checkout (`/cashier` & `/admin/billing`)** (`src/pages/admin/billing/BillingCheckoutPage.vue`):
  - Left panel (`SessionListPanel.vue`): Filter `Awaiting Payment` vs `Active Dining` or start a new session.
  - Main checkout (`CheckoutPanel.vue`): Adjust quantities, add items (`AddItemModal.vue`), move table, apply comp/discount, split bill (`Single Payer`, `Split Evenly`, `Split by Item`), select tip (`15%`, `18%`, `20%`, `Custom`), choose payment instrument (`Card / Tap`, `Cash`, `QR / Mobile`, `Gift Card`), calculate cash change, **Charge Total**, and **Settle & Close**.
  - Bottom audit table (`SettlementAuditLog.vue`): Recent settled checks.
- **Payment History (`/admin/billing/payments`)**, **Receipt History (`/admin/billing/receipts`)**, **Receipt Detail (`/admin/billing/receipts/:id`)**, and **Settlement History (`/admin/billing/settlements`)**.
- Cashiers also have sidebar access to **Orders (`/admin/orders`)** and **Kitchen & Bar (`/admin/kitchen-bar`)** to verify order status before settling checks.

---

## 5. UI & Code Conventions

- **Design System**: `RestaurantOS` uses `Inter` (`font-sans`), `slate-50` backgrounds, `white` `rounded-2xl` cards with `border-slate-200/80 shadow-sm`, and `emerald-800` primary accents.
- **3D Action Buttons** (defined in `src/style.css`):
  - `.btn-3d-primary` — Emerald primary action buttons
  - `.btn-3d-secondary` — Clean white/slate secondary buttons
  - `.btn-3d-danger` / `.btn-3d-danger-soft` — Destructive / settle / drawer buttons
- **API Client**: Always use `api` from `src/services/api.js` for authenticated requests so `Authorization: Bearer <token>` and `401` handling work automatically.

---

## 6. Next Integration Checklist (4 Teammates)

1. **Teammate 1 (Admin & Staff)**: Add `staffService.js`, `dashboardService.js`, `notificationService.js`, `auditLogService.js` → connect `/api/admin/dashboard`, `/api/admin/staff`, `/api/admin/notifications`, `/api/admin/audit-logs`.
2. **Teammate 2 (Tables, Sessions & Waiter)**: Add `tableService.js`, `sessionService.js` → connect `/api/restaurant-tables` and `/api/dining-sessions` in `useTablesAndSessions.js`.
3. **Teammate 3 (Menu & Kitchen KDS)**: Add `categoryService.js`, `menuItemService.js` → connect `/api/categories`, `/api/menu-items`, and `PATCH /api/orders/{id}/status` in Kitchen pages.
4. **Teammate 4 (Orders & Billing/Cashier)**: Add `orderService.js`, `paymentService.js` → connect `/api/orders` and `/api/payments` across Orders and Billing pages.
