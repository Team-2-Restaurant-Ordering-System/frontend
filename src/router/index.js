import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '../composables/useAuth'
import HomePage from '../pages/home/HomePage.vue'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/home', name: 'Home', component: HomePage },
  { path: '/scan', redirect: '/home' },
  { path: '/qr-codes', name: 'TableQrCodes', component: () => import('../pages/home/TableQrSheetPage.vue') },
  { path: '/qr/:token', redirect: (to) => ({ path: '/home', query: { table: to.params.token } }) },
  { path: '/register', name: 'Register', component: () => import('../pages/auth/RegisterPage.vue') },
  { path: '/login', name: 'Login', component: () => import('../pages/auth/LoginPage.vue') },
  { path: '/reset-password', name: 'ResetPassword', component: () => import('../pages/auth/ResetPasswordPage.vue') },
  {
    path: '/admin',
    name: 'AdminDashboard',
    component: () => import('../pages/admin/Dashbord/DashboardPage.vue')
  },
  {
    path: '/waiter',
    name: 'WaiterDashboard',
    component: () => import('../components/waiter/Dashboard.vue')
  },
  {
    path: '/waiter/floor',
    name: 'WaiterFloor',
    component: () => import('../components/waiter/FloorAndTable.vue')
  },
  {
    path: '/waiter/orders',
    name: 'WaiterOrders',
    component: () => import('../components/waiter/Orders.vue')
  },
  {
    path: '/waiter/kitchen-status',
    name: 'WaiterKitchenStatus',
    component: () => import('../components/waiter/KitchenAndStatus.vue')
  },
  {
    path: '/waiter/menu',
    name: 'WaiterMenu',
    component: () => import('../components/waiter/Menu.vue')
  },
  {
    path: '/waiter/profile',
    name: 'WaiterProfile',
    component: () => import('../components/waiter/Profile.vue')
  },
  {
    path: '/waiter/settings',
    name: 'WaiterSettings',
    component: () => import('../components/waiter/Setting.vue')
  },
  {
    path: '/waiter/logout',
    name: 'WaiterLogout',
    component: () => import('../components/waiter/Logout.vue')
  },
  {
    path: '/kitchen',
    name: 'KitchenDisplay',
    component: () => import('../components/kitchen/KitchenDisplay.vue')
  },
  {
    path: '/kitchen/dashboard',
    name: 'KitchenDashboard',
    component: () => import('../components/kitchen/KitchenDashboard.vue')
  },
  {
    path: '/kitchen/settings',
    name: 'KitchenSettings',
    component: () => import('../components/kitchen/Settings.vue')
  },
  {
    path: '/kitchen/lists',
    name: 'Kitchen86List',
    component: () => import('../components/kitchen/Lists.vue')
  },
  {
    path: '/kitchen/order-history',
    name: 'KitchenOrderHistory',
    component: () => import('../components/kitchen/OrderHistory.vue')
  },
  {
    path: '/kitchen/profile',
    name: 'KitchenProfile',
    component: () => import('../components/kitchen/MyProfile.vue')
  },
  {
    path: '/admin/tables',
    name: 'RestaurantTables',
    component: () => import('../pages/admin/TablesPage.vue')
  },
  {
    path: '/admin/sessions',
    name: 'DiningSessions',
    component: () => import('../pages/admin/DiningSessionsPage.vue')
  },
  {
    path: '/admin/staff',
    name: 'StaffAdministration',
    component: () => import('../pages/admin/StaffAdministrationPage.vue')
  },
  {
    path: '/admin/settings',
    name: 'AdminSettings',
    component: () => import('../pages/admin/SettingsPage.vue')
  },
  {
    path: '/admin/profile',
    name: 'AdminProfile',
    component: () => import('../pages/admin/AdminProfilePage.vue')
  },
  {
    path: '/preview',
    name: 'Preview',
    component: () => import('../pages/preview/PreviewPage.vue')
  },
  {
    path: '/admin/orders',
    name: 'AdminOrders',
    component: () => import('../pages/admin/orders/OrderManagement.vue')
  },
  {
    path: '/admin/kitchen-bar',
    name: 'AdminKitchenBar',
    component: () => import('../pages/admin/Kitchen&Bar/kitchen&bar.vue')
  },
  {
    path: '/admin/orders/create',
    name: 'AdminOrderCreate',
    component: () => import('../pages/admin/orders/CreateOrder.vue')
  },
  {
    path: '/admin/orders/:orderId',
    name: 'AdminOrderDetails',
    component: () => import('../pages/admin/orders/OrderDetails.vue')
  },
  {
    path: '/admin/orders/:orderId/status',
    name: 'AdminOrderStatus',
    component: () => import('../pages/admin/orders/OrderStatus.vue')
  },
  {
    path: '/admin/orders/cancellations',
    name: 'AdminOrderCancellations',
    component: () => import('../pages/admin/orders/CancellationHistory.vue')
  },

  // ---- Menu management ----
  { path: '/admin/menu-management', redirect: '/admin/menu-management/categories' },
  {
    path: '/admin/menu-management/categories',
    name: 'MenuCategories',
    component: () => import('../pages/admin/menu/MenuCategoriesPage.vue')
  },
  {
    path: '/admin/menu-management/items',
    name: 'MenuItems',
    component: () => import('../pages/admin/menu/MenuItemsPage.vue')
  },

  // ---- Billing & payment ----
  {
    path: '/admin/billing',
    name: 'BillingCheckout',
    component: () => import('../pages/admin/billing/BillingCheckoutPage.vue')
  },
  {
    path: '/admin/billing/payments',
    name: 'PaymentHistory',
    component: () => import('../pages/admin/billing/PaymentHistoryPage.vue')
  },
  {
    path: '/admin/billing/receipts',
    name: 'ReceiptHistory',
    component: () => import('../pages/admin/billing/ReceiptHistoryPage.vue')
  },
  {
    path: '/admin/billing/receipts/:id',
    name: 'Receipt',
    component: () => import('../pages/admin/billing/ReceiptPage.vue')
  },
  {
    path: '/admin/billing/settlements',
    name: 'SettlementHistory',
    component: () => import('../pages/admin/billing/SettlementHistoryPage.vue')
  },
  { path: '/register', name: 'Register', component: () => import('../pages/auth/RegisterPage.vue') },
  // ---- Additional feature routes ----
  { path: '/menu', name: 'Menu', component: () => import('../pages/menu/MenuPage.vue') },
  { path: '/cashier', name: 'Cashier', component: () => import('../pages/admin/billing/BillingCheckoutPage.vue') },
  { path: '/billing', name: 'Billing', component: () => import('../pages/billing/BillingPage.vue') },
  { path: '/payment/:id', name: 'Payment', component: () => import('../pages/payment/PaymentPage.vue') },
  { path: '/receipt/:id', name: 'LegacyReceipt', component: () => import('../pages/receipt/ReceiptPage.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/home' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

function requiredPermissionsForRoute(to) {
  const path = to.path
  if (path === '/admin') return ['view_dashboard']
  if (path.startsWith('/admin/tables') || path.startsWith('/admin/sessions')) {
    return ['manage_tables', 'create_orders']
  }
  if (path.startsWith('/admin/kitchen-bar') || path.startsWith('/kitchen')) {
    return ['manage_kitchen', 'view_orders']
  }
  if (path.startsWith('/admin/orders')) return ['view_orders']
  if (path.startsWith('/admin/menu-management') || path === '/menu') {
    return ['manage_menu', 'manage_categories']
  }
  if (
    path.startsWith('/admin/billing') ||
    path.startsWith('/cashier') ||
    path === '/billing' ||
    path.startsWith('/payment/') ||
    path.startsWith('/receipt/')
  ) {
    return ['manage_payments']
  }
  if (path.startsWith('/admin/staff')) {
    const tab = to.query?.tab
    if (tab === 'roles') return ['manage_roles', 'manage_permissions']
    if (tab === 'reports') return ['view_reports']
    if (tab === 'audit') return ['view_audit_logs']
    if (tab === 'notifications' || tab === 'profile') {
      return ['view_dashboard', 'manage_users', 'view_orders', 'create_orders', 'manage_kitchen', 'manage_payments']
    }
    return ['manage_users']
  }
  if (path.startsWith('/admin/settings')) return ['view_dashboard']
  if (path === '/admin/profile') {
    return ['view_dashboard', 'manage_users', 'view_orders', 'create_orders', 'manage_kitchen', 'manage_payments']
  }
  if (path.startsWith('/waiter')) return ['create_orders', 'view_orders']
  return ['view_dashboard']
}

function isRouteAllowedForRole(to, role, hasAnyPermission) {
  const path = to.path

  if (!role || role === 'customer') {
    return false
  }

  if (role === 'admin') {
    return path === '/admin' || path.startsWith('/admin/')
  }

  if (role === 'waiter') {
    return path === '/waiter' || path.startsWith('/waiter/')
  }

  if (role === 'kitchen') {
    return path === '/kitchen' || path.startsWith('/kitchen/') || path === '/admin/kitchen-bar'
  }

  if (role === 'cashier') {
    return (
      path === '/cashier' ||
      path.startsWith('/cashier/') ||
      path.startsWith('/admin/billing') ||
      path === '/admin/orders' ||
      path.startsWith('/admin/orders/') ||
      path === '/admin/kitchen-bar' ||
      path === '/admin/profile' ||
      path === '/billing' ||
      path.startsWith('/payment/') ||
      path.startsWith('/receipt/')
    )
  }

  // Fallback for any custom role using permissions
  const required = requiredPermissionsForRoute(to)
  return required.length > 0 && hasAnyPermission(...required)
}

router.beforeEach(async (to) => {
  const publicRoutes = ['/login', '/register', '/reset-password', '/home', '/menu', '/preview', '/qr-codes']
  const isPublicPath = publicRoutes.includes(to.path) || to.path.startsWith('/qr/')
  const { isAuthenticated, fetchUser, hasAnyPermission, roleName, defaultRouteForRole } = useAuth()

  if (!isAuthenticated.value) {
    if (isPublicPath) {
      return true
    }
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (isPublicPath) {
    return true
  }

  await fetchUser()

  const role = roleName.value
  const homeRoute = defaultRouteForRole(role)

  if (!isRouteAllowedForRole(to, role, hasAnyPermission)) {
    if (to.path !== homeRoute) {
      return homeRoute
    }
  }

  return true
})

export default router
