<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminLayout from '../../../components/admin/AdminLayout.vue'
import ItemsPanel from './ItemsPanel.vue'

const route = useRoute()
const router = useRouter()

// Category filter lives in the URL (?category=...) so "View items" links work.
const categoryFilter = computed({
  get: () => (typeof route.query.category === 'string' ? route.query.category : 'all'),
  set: (v) => router.replace({ query: v === 'all' ? {} : { category: v } }),
})
</script>

<template>
  <AdminLayout section="Menu Management" title="Menu Items">
    <section class="mb-5">
      <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4D3E]">Menu Management</p>
      <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">Menu Items</h1>
      <p class="mt-1 text-sm text-[#5A6B62]">Add, edit or remove dishes and mark items as sold out.</p>
    </section>
    <ItemsPanel v-model:category-filter="categoryFilter" />
  </AdminLayout>
</template>
