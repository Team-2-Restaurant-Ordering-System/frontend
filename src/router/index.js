import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '../pages/home/HomePage.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: HomePage
  },
  {
    path: '/admin',
    name: 'AdminDashboard',
    component: () => import('../pages/admin/DashboardPage.vue')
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
    path: '/preview',
    name: 'Preview',
    component: () => import('../pages/preview/PreviewPage.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
