<script setup>
import { useRouter } from 'vue-router'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import CategoriesPanel from './CategoriesPanel.vue'

const router = useRouter()
const viewItems = (categoryId) =>
  router.push({ path: '/admin/menu-management/items', query: { category: categoryId } })
</script>

<template>
  <AdminLayout section="Menu Management" title="Categories">
    <section class="mb-5">
      <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Menu Management</p>
      <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Menu Categories</h1>
      <p class="mt-1 text-sm text-[#5A6B62]">Group dishes so they are easy to find at the pass and the register.</p>
    </section>
    <CategoriesPanel @view-items="viewItems" />
  </AdminLayout>
</template>
