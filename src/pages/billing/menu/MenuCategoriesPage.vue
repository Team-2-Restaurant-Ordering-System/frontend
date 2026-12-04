<script setup>
import { useRouter } from 'vue-router'
import AdminLayout from '../../../composables/admin/AdminLayout.vue'
import CategoriesPanel from './CategoriesPanel.vue'

const router = useRouter()
const viewItems = (categoryId) =>
  router.push({ path: '/admin/menu-management/items', query: { category: categoryId } })
</script>

<template>
  <AdminLayout section="Menu Management" title="Categories">
    <section class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Menu Categories</h1>
      <p class="mt-1 text-xs text-slate-500">Group dishes so they are easy to find at the pass and the register.</p>
    </section>
    <CategoriesPanel @view-items="viewItems" />
  </AdminLayout>
</template>
