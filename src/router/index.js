import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '../pages/home/HomePage.vue'

const routes = [
  { path: '/', name: 'Home', component: HomePage },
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
  { path: '/cashier', name: 'Cashier', component: () => import('../components/design dashboard cashier/cashier.vue') },
  { path: '/billing', name: 'Billing', component: () => import('../pages/billing/BillingPage.vue') },
  { path: '/payment/:id', name: 'Payment', component: () => import('../pages/payment/PaymentPage.vue') },
  { path: '/receipt/:id', name: 'LegacyReceipt', component: () => import('../pages/receipt/ReceiptPage.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Admin pages need a login first
router.beforeEach((to) => {
  if (to.path.startsWith('/admin') && !localStorage.getItem('token')) {
    return { name: 'Login' }
  }
})
// Every page needs a login, except these
const publicPages = ['Login', 'Register', 'ResetPassword']

router.beforeEach((to) => {
  if (!publicPages.includes(to.name) && !localStorage.getItem('token')) {
    return { name: 'Login' }
  }
})
export default router
