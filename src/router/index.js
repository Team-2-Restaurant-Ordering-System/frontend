import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '../pages/home/HomePage.vue'

const routes = [
  { path: '/', name: 'Home', component: HomePage },
  {
    path: '/admin',
    name: 'AdminDashboard',
    component: () => import('../pages/admin/DashboardPage.vue'),
  },
  {
    path: '/preview',
    name: 'Preview',
    component: () => import('../pages/preview/PreviewPage.vue'),
  },

  // ---- Menu management ----
  { path: '/admin/menu-management', redirect: '/admin/menu-management/categories' },
  {
    path: '/admin/menu-management/categories',
    name: 'MenuCategories',
    component: () => import('../pages/admin/menu/MenuCategoriesPage.vue'),
  },
  {
    path: '/admin/menu-management/items',
    name: 'MenuItems',
    component: () => import('../pages/admin/menu/MenuItemsPage.vue'),
  },

  // ---- Billing & payment ----
  {
    path: '/admin/billing',
    name: 'BillingCheckout',
    component: () => import('../pages/admin/billing/BillingCheckoutPage.vue'),
  },
  {
    path: '/admin/billing/payments',
    name: 'PaymentHistory',
    component: () => import('../pages/admin/billing/PaymentHistoryPage.vue'),
  },
  {
    path: '/admin/billing/receipts',
    name: 'ReceiptHistory',
    component: () => import('../pages/admin/billing/ReceiptHistoryPage.vue'),
  },
  {
    path: '/admin/billing/receipts/:id',
    name: 'Receipt',
    component: () => import('../pages/admin/billing/ReceiptPage.vue'),
  },
  {
    path: '/admin/billing/settlements',
    name: 'SettlementHistory',
    component: () => import('../pages/admin/billing/SettlementHistoryPage.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
