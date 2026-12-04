<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminLayout from '../../../composables/admin/AdminLayout.vue'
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
    <section class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Menu Items</h1>
      <p class="mt-1 text-xs text-slate-500">Add, edit or remove dishes and mark items as sold out.</p>
    </section>
    <ItemsPanel v-model:category-filter="categoryFilter" />
  </AdminLayout>
</template>
