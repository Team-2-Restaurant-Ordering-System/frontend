<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Minus,
  Pencil,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  UserRound,
  UtensilsCrossed,
  X,
} from '@lucide/vue'
import { fetchCategories } from '../../services/category.js'
import { fetchMenuItems } from '../../services/menuItem.js'
import {
  fetchPublicOrder,
  fetchPublicTables,
  resolveTableQr,
  submitQrOrder,
} from '../../services/publicQr.js'
import {
  extraOptionsForItem,
  fallbackDishImage,
  resolveCategoryThumb,
  resolveDishImage,
} from '../../utils/menuMedia.js'
import QrCodeMatrix from '../../components/QrCodeMatrix.vue'
import {
  SEEDED_QR_TABLES,
  buildTableScanUrl,
  downloadTableQrPng,
} from '../../utils/qrCode.js'

const LAST_ORDER_KEY = 'ros.qr.lastOrder'
const CART_STORAGE_KEY = 'ros.qr.cart'
const TABLE_STORAGE_KEY = 'ros.qr.tableToken'

const route = useRoute()
const router = useRouter()

// Menu & table state
const categories = ref([])
const menuItems = ref([])
const tables = ref([])
const activeTable = ref(null)
const manualQrInput = ref('')
const loadingMenu = ref(true)
const menuError = ref('')
const qrError = ref('')
const resolvingQr = ref(false)
const publicRouteMissing = ref(false)

// Active view & filters
const activeTab = ref('menu') // 'menu' | 'hub'
const selectedCategory = ref('All')
const searchQuery = ref('')
const showFilters = ref(false)
const availabilityFilter = ref('all') // 'all' | 'available'
const typeFilter = ref('all') // 'all' | 'food' | 'drink'
const favoritesOnly = ref(false)
const favorites = reactive({})

// Modals & drawers
const selectedDish = ref(null)
const detailQty = ref(1)
const showFullDescription = ref(false)
const extraQuantities = reactive({})
const dishNote = ref('')
const cartOpen = ref(false)
const qrModalOpen = ref(false)
const menuGridEl = ref(null)

// Cart & order submission state
function loadSavedCart() {
  try {
    const raw = sessionStorage.getItem(CART_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const cart = ref(loadSavedCart())
const guestName = ref('')
const guestCount = ref(2)
const orderNote = ref('')
const submittingOrder = ref(false)
const orderError = ref('')
const placedOrder = ref(null)
const lastOrderNumber = ref(sessionStorage.getItem(LAST_ORDER_KEY) || '')
const toastMessage = ref('')
let toastTimer = null

const isStaffLoggedIn = computed(() => Boolean(localStorage.getItem('token')))

watch(
  cart,
  (val) => {
    try {
      sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(val))
    } catch {
      // Ignore storage quota issues
    }
  },
  { deep: true }
)

const categoryOptions = computed(() => [
  { id: 'all', name: 'All', thumb: '', isAll: true, count: mappedItems.value.length },
  ...categories.value
    .filter((cat) => (cat.status || 'active') === 'active')
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      thumb: resolveCategoryThumb(cat.name),
      count: mappedItems.value.filter((item) => item.category === cat.name).length,
    })),
])

const mappedItems = computed(() =>
  menuItems.value.map((item) => {
    const catName =
      item.category?.name ||
      categories.value.find((c) => c.id === item.category_id)?.name ||
      'Chef Specials'
    const isAvailable = (item.status || 'available') === 'available'

    return {
      id: item.id,
      name: item.name,
      category: catName,
      categoryId: item.category_id,
      description: item.description || 'Prepared fresh to order in our kitchen with chef-selected seasonal ingredients.',
      price: Number(item.price || 0),
      itemType: item.item_type || 'food',
      typeLabel: item.item_type === 'drink' ? 'Beverage' : 'Kitchen Dish',
      available: isAvailable,
      image: resolveDishImage(item),
      fallbackImage: fallbackDishImage(item),
      hasCustomPhoto: /^(https?:\/\/|\/|data:image\/)/.test(String(item.image || '').trim()),
    }
  })
)

const availableDishesCount = computed(() =>
  mappedItems.value.filter((d) => d.available).length
)

const heroBannerDish = computed(() =>
  mappedItems.value.find((d) => d.available) || {
    name: 'Signature Dish',
    price: 0,
    category: 'Kitchen Special',
    image: resolveCategoryThumb('Main'),
    fallbackImage: resolveCategoryThumb('Main'),
    hasCustomPhoto: false,
  }
)

const currentYear = new Date().getFullYear()

const filteredDishes = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return mappedItems.value.filter((dish) => {
    const matchesCat = selectedCategory.value === 'All' || dish.category === selectedCategory.value
    const matchesAvail = availabilityFilter.value === 'all' || dish.available
    const matchesType = typeFilter.value === 'all' || dish.itemType === typeFilter.value
    const matchesFav = !favoritesOnly.value || Boolean(favorites[dish.id])
    const matchesQuery =
      !q ||
      dish.name.toLowerCase().includes(q) ||
      dish.description.toLowerCase().includes(q) ||
      dish.category.toLowerCase().includes(q)
    return matchesCat && matchesAvail && matchesType && matchesFav && matchesQuery
  })
})

const favoriteCount = computed(() =>
  Object.values(favorites).filter(Boolean).length
)

const cartCount = computed(() =>
  cart.value.reduce((sum, line) => sum + line.quantity, 0)
)

const cartSubtotal = computed(() =>
  cart.value.reduce((sum, line) => sum + line.price * line.quantity, 0)
)

const activeFilterCount = computed(() => {
  let count = 0
  if (availabilityFilter.value !== 'all') count += 1
  if (typeFilter.value !== 'all') count += 1
  if (favoritesOnly.value) count += 1
  return count
})

const currentQrUrl = computed(() => {
  const token = activeTable.value?.qr_token || 'ROS-T01-MAIN'
  return buildTableScanUrl(token)
})

async function downloadCurrentTableQr() {
  if (!activeTable.value) return
  await downloadTableQrPng(activeTable.value, currentQrUrl.value)
  showToast(`Downloaded QR PNG for ${activeTable.value.table_number}`)
}

function onImageError(event, fallbackUrl) {
  if (event?.target && fallbackUrl && event.target.src !== fallbackUrl) {
    event.target.src = fallbackUrl
  }
}

function showToast(msg) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastMessage.value = ''
  }, 2400)
}

function getCartQty(dishId) {
  return cart.value
    .filter((entry) => entry.menuItemId === dishId)
    .reduce((sum, entry) => sum + entry.quantity, 0)
}

const QUICK_KITCHEN_NOTES = ['Less spicy', 'No onions', 'Sauce on side', 'Extra warm']

function toggleQuickNote(tag) {
  const parts = dishNote.value
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean)
  const idx = parts.findIndex((s) => s.toLowerCase() === tag.toLowerCase())
  if (idx >= 0) {
    parts.splice(idx, 1)
  } else {
    parts.push(tag)
  }
  dishNote.value = parts.join(' · ')
}

function openDishDetail(dish) {
  selectedDish.value = dish
  detailQty.value = 1
  showFullDescription.value = false
  dishNote.value = ''
  Object.keys(extraQuantities).forEach((k) => delete extraQuantities[k])
  for (const extra of extraOptionsForItem(dish)) {
    extraQuantities[extra.id] = 0
  }
}

function closeDishDetail() {
  selectedDish.value = null
}

function toggleExtra(extraId) {
  extraQuantities[extraId] = extraQuantities[extraId] ? 0 : 1
}

function adjustDetailQty(delta) {
  detailQty.value = Math.max(1, Math.min(20, detailQty.value + delta))
}

function scrollToRecommended() {
  if (heroBannerDish.value?.id) {
    openDishDetail(heroBannerDish.value)
    return
  }
  menuGridEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function addCustomizedToCart({ openCheckout = false } = {}) {
  const dish = selectedDish.value
  if (!dish || !dish.available) return

  const qtyToAdd = Math.max(1, detailQty.value)
  const chosenExtras = extraOptionsForItem(dish)
    .filter((opt) => (extraQuantities[opt.id] || 0) > 0)
    .map((opt) => opt.label)

  const noteParts = [...chosenExtras]
  if (dishNote.value.trim()) noteParts.push(dishNote.value.trim())
  const combinedNote = noteParts.join(' · ')
  const lineKey = `${dish.id}-${combinedNote || 'plain'}`

  const existing = cart.value.find((line) => line.key === lineKey)
  if (existing) {
    existing.quantity += qtyToAdd
  } else {
    cart.value.push({
      key: lineKey,
      menuItemId: dish.id,
      name: dish.name,
      price: dish.price,
      quantity: qtyToAdd,
      image: dish.image,
      fallbackImage: dish.fallbackImage,
      note: combinedNote,
    })
  }

  closeDishDetail()
  if (openCheckout) {
    cartOpen.value = true
  } else {
    showToast(`Added ${qtyToAdd}× "${dish.name}" to cart`)
  }
}

function changeCartLineQty(line, delta) {
  line.quantity += delta
  if (line.quantity <= 0) {
    cart.value = cart.value.filter((entry) => entry.key !== line.key)
  }
}

function removeCartLine(line) {
  cart.value = cart.value.filter((entry) => entry.key !== line.key)
}

function isRouteMissingError(err) {
  const msg = String(err?.message || '')
  return Number(err?.status) === 404 && /route\s+/i.test(msg) && /could not be found/i.test(msg)
}

function findSeededTable(token) {
  const normalized = String(token || '').trim().toUpperCase()
  if (!normalized) return null
  const compact = normalized.replace(/[^A-Z0-9]/g, '')
  const list = tables.value.length ? tables.value : SEEDED_QR_TABLES
  return (
    list.find((t) => {
      const qr = String(t.qr_token || '').toUpperCase()
      const num = String(t.table_number || '').toUpperCase()
      return qr === normalized || num === normalized || num.replace(/[^A-Z0-9]/g, '') === compact
    }) || null
  )
}

function applyResolvedTable(tableData, fallbackToken, { updateQuery = true } = {}) {
  const token = tableData?.qr_token || fallbackToken
  activeTable.value = tableData
  manualQrInput.value = token
  try {
    sessionStorage.setItem(TABLE_STORAGE_KEY, token)
  } catch {
    // Ignore storage error
  }
  if (updateQuery && route.query.table !== token) {
    router.replace({ query: { ...route.query, table: token } })
  }
}

function resolveFromSeededFallback(cleanToken, updateQuery) {
  publicRouteMissing.value = true
  if (!tables.value.length) {
    tables.value = SEEDED_QR_TABLES
  }
  const seededMatch = findSeededTable(cleanToken)
  if (seededMatch) {
    applyResolvedTable({ ...seededMatch, previewOnly: true }, cleanToken, { updateQuery })
    return true
  }
  qrError.value = 'Public QR API (/api/public/*) is not deployed on the backend yet. Pick a seeded table below or try ROS-T03-MAIN.'
  return false
}

async function selectTableToken(token, { updateQuery = true } = {}) {
  const cleanToken = String(token || '').trim()
  if (!cleanToken) return false
  qrError.value = ''

  if (publicRouteMissing.value) {
    return resolveFromSeededFallback(cleanToken, updateQuery)
  }

  resolvingQr.value = true
  try {
    const res = await resolveTableQr(cleanToken)
    publicRouteMissing.value = false
    applyResolvedTable(res.data, cleanToken, { updateQuery })
    return true
  } catch (err) {
    if (isRouteMissingError(err)) {
      return resolveFromSeededFallback(cleanToken, updateQuery)
    }
    qrError.value = err.message || 'Unrecognized table QR code.'
    return false
  } finally {
    resolvingQr.value = false
  }
}

async function submitManualQr() {
  const ok = await selectTableToken(manualQrInput.value)
  if (ok) {
    qrModalOpen.value = false
    showToast(`Linked to Table ${activeTable.value?.table_number}`)
  }
}

async function pickQuickTable(token) {
  const ok = await selectTableToken(token)
  if (ok) {
    qrModalOpen.value = false
    showToast(`Linked to Table ${activeTable.value?.table_number}`)
  }
}

async function copyQrUrl() {
  try {
    await navigator.clipboard.writeText(currentQrUrl.value)
    showToast('QR table link copied')
  } catch {
    showToast(currentQrUrl.value)
  }
}

async function placeOrder() {
  orderError.value = ''
  if (!cart.value.length) {
    orderError.value = 'Please add at least one dish to your cart.'
    return
  }
  if (!activeTable.value?.qr_token) {
    qrModalOpen.value = true
    orderError.value = 'Please select or scan your dining table QR code first.'
    return
  }
  if (submittingOrder.value) return

  submittingOrder.value = true
  try {
    const res = await submitQrOrder({
      qr_token: activeTable.value.qr_token,
      guest_name: guestName.value.trim() || null,
      guest_count: Math.max(1, Number(guestCount.value) || 2),
      note: orderNote.value.trim() || null,
      items: cart.value.map((line) => ({
        menu_item_id: line.menuItemId,
        quantity: line.quantity,
        note: line.note || null,
      })),
    })

    const created = res.data
    placedOrder.value = created
    lastOrderNumber.value = created.order_number
    try {
      sessionStorage.setItem(LAST_ORDER_KEY, created.order_number)
    } catch {
      // Ignore storage error
    }

    cart.value = []
    orderNote.value = ''
    cartOpen.value = false
    showToast(`Order ${created.order_number} sent to kitchen`)
  } catch (err) {
    if (isRouteMissingError(err)) {
      publicRouteMissing.value = true
      orderError.value = 'Public QR checkout (/api/public/orders) is not deployed on the API server yet. Push backend/ updates to Render or set VITE_API_URL=/api with local php artisan serve.'
    } else {
      const validationMsg = err?.data?.errors
        ? Object.values(err.data.errors).flat()[0]
        : null
      orderError.value = validationMsg || err.message || 'Could not submit order. Please try again.'
    }
  } finally {
    submittingOrder.value = false
  }
}

async function loadInitialData() {
  loadingMenu.value = true
  menuError.value = ''
  try {
    let tablesRouteMissing = false
    const [catRes, itemRes, tableRes] = await Promise.all([
      fetchCategories(),
      fetchMenuItems(),
      fetchPublicTables().catch((err) => {
        if (isRouteMissingError(err)) {
          tablesRouteMissing = true
          return { data: SEEDED_QR_TABLES }
        }
        return { data: [] }
      }),
    ])

    publicRouteMissing.value = tablesRouteMissing
    categories.value = Array.isArray(catRes.data) ? catRes.data : catRes.data?.data || []
    const itemPayload = itemRes.data
    menuItems.value = Array.isArray(itemPayload) ? itemPayload : itemPayload?.data || []
    tables.value = Array.isArray(tableRes.data) ? tableRes.data : tableRes.data?.data || []

    const queryToken = typeof route.query.table === 'string'
      ? route.query.table
      : typeof route.query.qr === 'string'
        ? route.query.qr
        : ''
    const savedToken = sessionStorage.getItem(TABLE_STORAGE_KEY) || ''
    const preferredToken = queryToken || savedToken || tables.value[0]?.qr_token || ''

    if (preferredToken) {
      await selectTableToken(preferredToken, { updateQuery: Boolean(queryToken) })
    }

    if (lastOrderNumber.value && !placedOrder.value) {
      fetchPublicOrder(lastOrderNumber.value)
        .then((res) => { placedOrder.value = res.data })
        .catch(() => {
          lastOrderNumber.value = ''
          sessionStorage.removeItem(LAST_ORDER_KEY)
        })
    }
  } catch (err) {
    menuError.value = err.message || 'Unable to load menu right now.'
  } finally {
    loadingMenu.value = false
  }
}

watch(
  () => route.query.table || route.query.qr,
  (newToken) => {
    if (typeof newToken === 'string' && newToken && newToken !== activeTable.value?.qr_token) {
      selectTableToken(newToken, { updateQuery: false })
    }
  }
)

onMounted(loadInitialData)

const statusBadgeLabel = (status) => ({
  pending: 'Order Sent',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Served',
  cancelled: 'Cancelled',
}[String(status || 'pending').toLowerCase()] || 'Order Sent')

function openFavoritesView() {
  favoritesOnly.value = true
  activeTab.value = 'menu'
}

function resetAllFilters() {
  selectedCategory.value = 'All'
  searchQuery.value = ''
  availabilityFilter.value = 'all'
  typeFilter.value = 'all'
  favoritesOnly.value = false
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="flex min-h-screen w-full flex-col overflow-x-clip bg-[#EFEAD8] font-sans text-[#1D3B30]">
    <!-- ==================== STICKY FROSTED TOP NAVBAR ==================== -->
    <nav class="sticky top-0 z-30 border-b border-[#DFD7C1] bg-[#EFEAD8]/90 backdrop-blur-xl">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <!-- Brand + Active Table QR Pill -->
        <div class="flex min-w-0 items-center gap-3">
          <button
            type="button"
            class="flex items-center gap-2.5 text-left focus:outline-none"
            @click="activeTab = 'menu'; favoritesOnly = false"
          >
            <div class="grid size-9 shrink-0 place-items-center rounded-xl bg-[#1D4D3E] text-[#F2C94C] shadow-sm">
              <UtensilsCrossed :size="17" />
            </div>
            <div class="hidden sm:block">
              <p class="font-display text-sm font-extrabold tracking-tight text-[#1D4D3E] leading-none">SavoryTable</p>
              <p class="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#5A6B62]">Digital Dining</p>
            </div>
          </button>

          <button
            type="button"
            class="inline-flex max-w-[200px] items-center gap-1.5 rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-3 py-1.5 text-[11px] font-semibold text-[#1D4D3E] transition hover:bg-white sm:max-w-xs"
            @click="qrModalOpen = true"
          >
            <span v-if="resolvingQr" class="size-2.5 shrink-0 animate-spin rounded-full border-2 border-[#1D4D3E] border-t-transparent"></span>
            <span v-else class="relative flex size-2 shrink-0">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F2C94C] opacity-85"></span>
              <span class="relative inline-flex size-2 rounded-full bg-[#1D4D3E]"></span>
            </span>
            <MapPin :size="11" class="shrink-0 text-[#1D4D3E]" />
            <span class="truncate">
              {{ resolvingQr ? 'Linking table...' : activeTable ? `Table ${activeTable.table_number} · ${activeTable.zone}` : 'Select Table QR' }}
            </span>
          </button>
        </div>

        <!-- Desktop Inline Search Pill -->
        <div v-if="activeTab === 'menu'" class="hidden max-w-md flex-1 items-center rounded-full border border-[#DFD7C1] bg-[#FAF7EE] pl-3.5 pr-1.5 shadow-2xs transition focus-within:border-[#1D4D3E] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#F2C94C]/40 md:flex">
          <Search :size="15" class="shrink-0 text-[#5A6B62]" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search fresh dishes, drinks, desserts..."
            class="h-9 w-full bg-transparent px-2.5 text-xs font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Filter dishes"
            class="relative grid size-7 shrink-0 place-items-center rounded-full transition"
            :class="showFilters || activeFilterCount ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'text-[#4E5D55] hover:bg-[#EFEAD8]'"
            @click="showFilters = !showFilters"
          >
            <SlidersHorizontal :size="13" />
          </button>
        </div>

        <!-- Right Quick Actions -->
        <div class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            class="hidden items-center gap-1.5 rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-3.5 py-2 text-xs font-semibold text-[#1D4D3E] transition hover:border-[#1D4D3E]/40 hover:bg-white md:inline-flex"
            @click="router.push(placedOrder ? `/preview?order=${placedOrder.order_number}` : '/preview')"
          >
            <Compass :size="14" />
            <span>{{ placedOrder ? 'Track Order' : 'Orders' }}</span>
          </button>

          <button
            type="button"
            aria-label="Table QR & Notifications"
            class="relative grid size-9 place-items-center rounded-full border border-[#DFD7C1] bg-[#FAF7EE] text-[#1D4D3E] transition hover:border-[#1D4D3E]/40 hover:bg-white"
            @click="qrModalOpen = true"
          >
            <Bell v-if="placedOrder" :size="16" />
            <QrCode v-else :size="16" />
            <span v-if="placedOrder" class="absolute right-2 top-2 size-2 rounded-full bg-[#F2C94C] ring-2 ring-[#FAF7EE]"></span>
          </button>

          <button
            type="button"
            class="hidden items-center gap-2 rounded-full bg-[#1D4D3E] px-4 py-2 text-xs font-semibold text-[#FAF7EE] shadow-sm transition hover:bg-[#14372C] active:scale-95 md:inline-flex"
            @click="cartOpen = true"
          >
            <ShoppingCart :size="14" />
            <span>Cart</span>
            <span v-if="cartCount" class="rounded-full bg-[#F2C94C] px-2 py-0.5 text-[10px] font-bold text-[#1D4D3E] tabular-nums">
              {{ cartCount }} · ${{ cartSubtotal.toFixed(2) }}
            </span>
          </button>

          <router-link
            :to="isStaffLoggedIn ? '/admin' : '/login'"
            class="hidden items-center gap-1 rounded-full px-2.5 py-2 text-xs font-semibold text-[#4E5D55] transition hover:bg-[#FAF7EE] hover:text-[#1D4D3E] lg:inline-flex"
          >
            <ShieldCheck :size="14" />
            <span>{{ isStaffLoggedIn ? 'Portal' : 'Staff' }}</span>
          </router-link>
        </div>
      </div>
    </nav>

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-5 sm:px-6 sm:pt-7">
      <!-- ==================== VIEW 1: MENU BROWSE ==================== -->
      <template v-if="activeTab === 'menu'">
        <!-- Mobile Editorial Headline & Search -->
        <header class="mb-5 md:hidden">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-[#5A6B62]">Table-Side Digital Menu</p>
          <h1 class="mt-1.5 font-display text-[28px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#1D4D3E]">
            The <span class="inline-block rounded-lg bg-[#F2C94C] px-2 py-0.5 text-[#1D4D3E]">#1 Choice</span><br />
            For Fresh Table Dining.
          </h1>

          <div class="mt-4 flex h-11 w-full min-w-0 items-center overflow-hidden rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] pl-3.5 pr-1.5 shadow-2xs">
            <Search :size="16" class="shrink-0 text-[#5A6B62]" />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Search food, drinks, desserts..."
              class="w-0 min-w-0 flex-1 bg-transparent pl-2.5 pr-2 text-xs font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:outline-none"
            />
            <button
              type="button"
              aria-label="Filter dishes"
              class="relative grid size-8 shrink-0 place-items-center rounded-xl transition"
              :class="showFilters || activeFilterCount ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'bg-[#F2C94C]/45 text-[#1D4D3E]'"
              @click="showFilters = !showFilters"
            >
              <SlidersHorizontal :size="15" />
            </button>
          </div>
        </header>

        <!-- Compact Collapsible Micro-Filters -->
        <div v-if="showFilters" class="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] p-3 shadow-2xs">
          <button
            type="button"
            class="rounded-full px-3 py-1.5 text-xs font-semibold transition"
            :class="availabilityFilter === 'all' ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'bg-[#EFEAD8] text-[#1D4D3E] hover:bg-[#E4DEC8]'"
            @click="availabilityFilter = 'all'"
          >
            All Status
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1.5 text-xs font-semibold transition"
            :class="availabilityFilter === 'available' ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'bg-[#EFEAD8] text-[#1D4D3E] hover:bg-[#E4DEC8]'"
            @click="availabilityFilter = 'available'"
          >
            Available Only
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1.5 text-xs font-semibold transition"
            :class="typeFilter === 'food' ? 'bg-[#F2C94C] text-[#1D4D3E] font-bold' : 'bg-[#EFEAD8] text-[#1D4D3E] hover:bg-[#E4DEC8]'"
            @click="typeFilter = typeFilter === 'food' ? 'all' : 'food'"
          >
            Kitchen Dishes
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1.5 text-xs font-semibold transition"
            :class="typeFilter === 'drink' ? 'bg-[#F2C94C] text-[#1D4D3E] font-bold' : 'bg-[#EFEAD8] text-[#1D4D3E] hover:bg-[#E4DEC8]'"
            @click="typeFilter = typeFilter === 'drink' ? 'all' : 'drink'"
          >
            Beverages
          </button>
          <button
            v-if="favoritesOnly"
            type="button"
            class="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
            @click="favoritesOnly = false"
          >
            Saved Only ×
          </button>
        </div>

        <!-- Bento Hero Spotlight (Editorial Cream + Deep Pine Green + Golden Today's Choice Card) -->
        <section v-if="loadingMenu" class="mb-7 grid gap-5 lg:grid-cols-[1.1fr_1.35fr]" aria-label="Loading featured dish">
          <div class="hidden animate-pulse flex-col justify-between rounded-[28px] border border-[#DFD7C1] bg-[#FAF7EE] p-7 lg:flex">
            <div class="space-y-4">
              <div class="h-10 w-4/5 rounded-xl bg-[#E4DEC8]"></div>
              <div class="h-10 w-3/5 rounded-xl bg-[#F2C94C]/55"></div>
              <div class="h-4 w-5/6 rounded-lg bg-[#EAE3CC]"></div>
              <div class="h-10 w-40 rounded-full bg-[#1D4D3E]/25"></div>
            </div>
            <div class="h-16 rounded-2xl bg-[#EFEAD8]"></div>
          </div>
          <div class="animate-pulse overflow-hidden rounded-[28px] bg-[#F2C94C]/70 p-6 sm:p-7">
            <div class="flex items-center justify-between gap-4">
              <div class="flex-1 space-y-3">
                <div class="h-5 w-28 rounded-full bg-[#1D4D3E]/15"></div>
                <div class="h-8 w-3/4 rounded-xl bg-[#1D4D3E]/20"></div>
                <div class="h-9 w-40 rounded-full bg-[#1D4D3E]/25"></div>
              </div>
              <div class="size-28 shrink-0 rounded-3xl bg-[#FAF7EE]/60 sm:size-44"></div>
            </div>
          </div>
        </section>

        <section v-else class="mb-7 grid gap-5 lg:grid-cols-[1.05fr_1.35fr]" aria-label="Featured chef spotlight">
          <!-- Left Editorial Intro & Active Table Session (Desktop Hero) -->
          <div class="hidden flex-col justify-between gap-5 rounded-[28px] border border-[#DFD7C1] bg-[#FAF7EE] p-6 shadow-2xs lg:flex">
            <div>
              <span class="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5A6B62]">Contactless QR Dining</span>
              <h1 class="mt-2 font-display text-[34px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#1D4D3E]">
                The Fresh <span class="inline-block -rotate-1 rounded-xl bg-[#F2C94C] px-2.5 py-0.5 text-[#1D4D3E]">#1 Choice</span><br />
                For Your Table.
              </h1>
              <p class="mt-3 max-w-md text-xs leading-relaxed text-[#5A6B62] sm:text-sm">
                Tap any dish below to customize sides, write kitchen notes, and send straight to our chefs without waiting.
              </p>

              <div class="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  class="inline-flex items-center gap-2 rounded-full bg-[#1D4D3E] px-5 py-2.5 text-xs font-bold text-[#FAF7EE] shadow-sm transition hover:bg-[#14372C] active:scale-95"
                  @click="menuGridEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })"
                >
                  <span>Explore Menu</span>
                  <ArrowRight :size="14" />
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-full border border-[#DFD7C1] bg-white px-4 py-2.5 text-xs font-semibold text-[#1D4D3E] transition hover:border-[#1D4D3E]/40"
                  @click="qrModalOpen = true"
                >
                  <QrCode :size="14" />
                  <span>{{ activeTable ? `Table ${activeTable.table_number}` : 'Select Table QR' }}</span>
                </button>
              </div>
            </div>

            <!-- Bottom Companion Status Strip -->
            <button
              v-if="placedOrder"
              type="button"
              class="flex items-center justify-between gap-3 rounded-2xl border border-[#DFD7C1] bg-[#EFEAD8]/75 p-3.5 text-left transition hover:bg-[#EFEAD8]"
              @click="router.push({ path: '/preview', query: { order: placedOrder.order_number } })"
            >
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wider text-[#1D4D3E]">{{ statusBadgeLabel(placedOrder.status) }}</p>
                <p class="truncate text-xs font-bold text-[#1D3B30]">{{ placedOrder.order_number }}</p>
              </div>
              <ChevronRight :size="16" class="shrink-0 text-[#1D4D3E]" />
            </button>

            <div v-else class="flex items-center justify-between gap-3 rounded-2xl border border-[#DFD7C1] bg-[#EFEAD8]/65 p-3.5">
              <div>
                <p class="text-xs font-bold text-[#1D4D3E]">
                  {{ activeTable ? `Table ${activeTable.table_number} · ${activeTable.zone}` : 'Link your Table QR' }}
                </p>
                <p class="text-[11px] text-[#5A6B62] tabular-nums">
                  {{ cartCount }} item{{ cartCount === 1 ? '' : 's' }} in cart · ${{ cartSubtotal.toFixed(2) }}
                </p>
              </div>
              <button
                type="button"
                class="rounded-full bg-[#1D4D3E] px-3.5 py-2 text-xs font-semibold text-[#FAF7EE] transition hover:bg-[#14372C]"
                @click="cartOpen = true"
              >
                Checkout
              </button>
            </div>
          </div>

          <!-- Right Featured Dish Spotlight Card (Signature Saffron Gold + Deep Pine Green Accents) -->
          <div class="relative overflow-hidden rounded-[28px] bg-[#F2C94C] p-5 text-[#1D4D3E] shadow-[0_18px_40px_-16px_rgba(29,77,62,0.22)] sm:p-7">
            <div class="pointer-events-none absolute -right-10 -top-10 size-52 rounded-full border-[26px] border-[#1D4D3E]/[0.06]"></div>
            <div class="pointer-events-none absolute -bottom-14 -left-10 size-44 rounded-full bg-white/30 blur-2xl"></div>

            <div class="relative z-10 flex h-full items-center justify-between gap-4">
              <div class="flex min-w-0 max-w-[60%] flex-col justify-between">
                <div>
                  <span class="inline-flex items-center gap-1.5 rounded-full bg-[#1D4D3E] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F2C94C]">
                    <Sparkles :size="11" />
                    Today's Choice
                  </span>

                  <h2 class="mt-3 font-display text-xl font-extrabold leading-[1.12] tracking-[-0.025em] text-[#1D4D3E] sm:text-3xl">
                    {{ heroBannerDish.name }}
                  </h2>
                  <p class="mt-1.5 hidden text-xs leading-relaxed text-[#1D4D3E]/80 sm:block sm:text-sm">
                    Chef-recommended highlight from our kitchen — {{ availableDishesCount }} fresh items available today.
                  </p>
                </div>

                <div class="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    class="inline-flex items-center gap-2 rounded-full bg-[#1D4D3E] px-4 py-2 text-xs font-bold text-[#FAF7EE] shadow-md transition hover:bg-[#14372C] active:scale-95 sm:px-5 sm:py-2.5 sm:text-sm"
                    @click="scrollToRecommended"
                  >
                    <span>Order Now</span>
                    <span v-if="heroBannerDish.price" class="rounded-full bg-[#F2C94C] px-2 py-0.5 text-[11px] font-extrabold text-[#1D4D3E] tabular-nums">
                      ${{ Number(heroBannerDish.price).toFixed(2) }}
                    </span>
                    <ArrowRight :size="14" />
                  </button>
                </div>
              </div>

              <div class="relative flex shrink-0 items-center justify-center">
                <div class="pointer-events-none absolute -inset-3 rounded-full bg-white/40 blur-xl"></div>
                <img
                  :src="heroBannerDish.image"
                  :alt="heroBannerDish.name"
                  class="relative h-28 w-28 object-contain drop-shadow-[0_18px_24px_rgba(29,77,62,0.3)] transition duration-500 hover:scale-105 sm:h-48 sm:w-48"
                  :class="heroBannerDish.hasCustomPhoto ? 'rounded-2xl object-cover' : ''"
                  @error="onImageError($event, heroBannerDish.fallbackImage)"
                />
              </div>
            </div>
          </div>
        </section>

        <!-- Mobile Placed Order Strip -->
        <button
          v-if="placedOrder"
          type="button"
          class="mb-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-[#1D4D3E]/25 bg-[#FAF7EE] px-4 py-2.5 text-left transition hover:bg-white lg:hidden"
          @click="router.push({ path: '/preview', query: { order: placedOrder.order_number } })"
        >
          <div class="flex min-w-0 items-center gap-2.5">
            <span class="grid size-8 shrink-0 place-items-center rounded-full bg-[#1D4D3E] text-[#F2C94C]">
              <ChefHat :size="15" />
            </span>
            <div class="min-w-0">
              <p class="truncate text-xs font-bold text-[#1D4D3E]">{{ placedOrder.order_number }} · {{ statusBadgeLabel(placedOrder.status) }}</p>
              <p class="truncate text-[11px] text-[#5A6B62]">Tap to track live kitchen status</p>
            </div>
          </div>
          <ChevronRight :size="16" class="shrink-0 text-[#1D4D3E]" />
        </button>

        <!-- Sleek Category Pill Rail ("What are you craving of?" pill strip style) -->
        <section class="mb-5 w-full max-w-full overflow-hidden" aria-label="Menu categories">
          <div v-if="loadingMenu" class="flex w-full gap-2 overflow-hidden pb-1">
            <div
              v-for="n in 6"
              :key="`cat-skel-${n}`"
              class="h-11 shrink-0 animate-pulse rounded-full border border-[#DFD7C1] bg-[#FAF7EE]/80 px-4"
              :class="n === 1 ? 'w-24 bg-[#1D4D3E]/20' : 'w-32'"
            ></div>
          </div>
          <div v-else class="flex w-full gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              v-for="cat in categoryOptions"
              :key="cat.name"
              type="button"
              class="inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-xs font-semibold transition"
              :class="
                selectedCategory === cat.name
                  ? 'border-[#1D4D3E] bg-[#1D4D3E] text-[#FAF7EE] shadow-sm'
                  : 'border-[#CFC6AC] bg-[#FAF7EE] text-[#1D4D3E] hover:border-[#1D4D3E] hover:bg-white'
              "
              @click="selectedCategory = cat.name; favoritesOnly = false"
            >
              <span
                class="grid size-8 shrink-0 place-items-center rounded-full transition"
                :class="selectedCategory === cat.name ? 'bg-[#F2C94C] text-[#1D4D3E]' : 'bg-[#EFEAD8] text-[#1D4D3E]'"
              >
                <LayoutGrid v-if="cat.isAll" :size="15" />
                <img v-else :src="cat.thumb" :alt="cat.name" class="size-6 object-contain" />
              </span>
              <span class="whitespace-nowrap">{{ cat.name }}</span>
              <span
                class="rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                :class="selectedCategory === cat.name ? 'bg-white/20 text-[#FAF7EE]' : 'bg-[#EFEAD8] text-[#1D4D3E]'"
              >
                {{ cat.count }}
              </span>
            </button>
          </div>
        </section>

        <!-- Section Title Bar -->
        <div ref="menuGridEl" class="mb-4 flex items-center justify-between gap-2">
          <div class="flex items-baseline gap-2.5">
            <h2 class="font-display text-lg font-extrabold tracking-tight text-[#1D4D3E] sm:text-xl">
              {{ favoritesOnly ? 'Saved Favorites' : selectedCategory === 'All' ? 'Explore Menu' : selectedCategory }}
            </h2>
            <span v-if="loadingMenu" class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4D3E]">
              <span class="size-3 animate-spin rounded-full border-2 border-[#1D4D3E] border-t-transparent"></span>
              Syncing dishes...
            </span>
            <span v-else class="rounded-full bg-[#F2C94C]/55 px-2.5 py-0.5 text-[11px] font-bold text-[#1D4D3E] tabular-nums">
              {{ filteredDishes.length }} dish{{ filteredDishes.length === 1 ? '' : 'es' }}
            </span>
          </div>

          <div class="flex items-center gap-2">
            <button
              v-if="favoriteCount"
              type="button"
              class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition"
              :class="favoritesOnly ? 'bg-[#1D4D3E] text-[#FAF7EE]' : 'bg-[#FAF7EE] text-[#1D4D3E] ring-1 ring-[#DFD7C1] hover:bg-white'"
              @click="favoritesOnly = !favoritesOnly"
            >
              <Heart :size="12" :class="favoritesOnly ? 'fill-[#F2C94C] text-[#F2C94C]' : 'fill-[#1D4D3E] text-[#1D4D3E]'" />
              <span>Saved ({{ favoriteCount }})</span>
            </button>

            <button
              v-if="selectedCategory !== 'All' || searchQuery || activeFilterCount"
              type="button"
              class="text-xs font-semibold text-[#1D4D3E] hover:underline"
              @click="resetAllFilters"
            >
              Reset
            </button>
          </div>
        </div>

        <!-- Skeleton Loading Grid / Error / Empty States -->
        <div v-if="loadingMenu" role="status" aria-live="polite" class="space-y-4">
          <div class="flex items-center justify-between rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-2.5 text-xs font-semibold text-[#1D4D3E]">
            <span class="inline-flex items-center gap-2">
              <span class="size-3.5 animate-spin rounded-full border-2 border-[#1D4D3E] border-t-transparent"></span>
              Loading fresh kitchen menu...
            </span>
            <span class="hidden text-[11px] font-medium text-[#5A6B62] sm:inline">Fetching categories &amp; table availability</span>
          </div>

          <div class="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            <div
              v-for="n in 8"
              :key="`dish-skel-${n}`"
              class="flex animate-pulse flex-col rounded-[24px] border border-[#DFD7C1] bg-[#FAF7EE] p-2.5 shadow-2xs sm:p-3"
            >
              <div class="h-34 w-full rounded-[18px] bg-[#EAE3CC] sm:h-44"></div>
              <div class="mt-3 space-y-2 px-1 pb-1">
                <div class="h-4 w-3/4 rounded-md bg-[#E0D8BE]"></div>
                <div class="h-3 w-full rounded-md bg-[#EFEAD8]"></div>
                <div class="h-3 w-2/3 rounded-md bg-[#EFEAD8]"></div>
                <div class="flex items-center justify-between pt-2">
                  <div class="h-5 w-16 rounded-md bg-[#E0D8BE]"></div>
                  <div class="h-8 w-8 rounded-full bg-[#F2C94C]/60 sm:w-16"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="menuError" role="alert" class="mb-6 flex flex-col items-center gap-3 rounded-3xl border border-rose-200 bg-rose-50 p-10 text-center">
          <p class="text-sm font-semibold text-rose-700">{{ menuError }}</p>
          <button type="button" class="rounded-full bg-[#1D4D3E] px-5 py-2 text-xs font-semibold text-[#FAF7EE] hover:bg-[#14372C]" @click="loadInitialData">
            Try Again
          </button>
        </div>

        <div
          v-else-if="filteredDishes.length === 0"
          class="rounded-3xl border border-[#DFD7C1] bg-[#FAF7EE] p-14 text-center shadow-2xs"
        >
          <UtensilsCrossed :size="28" class="mx-auto mb-2 text-[#5A6B62]" />
          <p class="text-sm font-semibold text-[#1D4D3E]">No dishes match your filter</p>
          <button
            type="button"
            class="mt-3 rounded-full bg-[#1D4D3E] px-4 py-2 text-xs font-semibold text-[#FAF7EE] hover:bg-[#14372C]"
            @click="resetAllFilters"
          >
            Show all dishes
          </button>
        </div>

        <!-- Modern Menu Grid (Click Card -> Opens Rich Detail Sheet) -->
        <div v-else class="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          <article
            v-for="dish in filteredDishes"
            :key="dish.id"
            role="button"
            tabindex="0"
            class="group flex min-w-0 cursor-pointer flex-col rounded-[24px] border border-[#E2DAC2] bg-[#FCFBF7] p-2.5 shadow-[0_6px_22px_-8px_rgba(29,77,62,0.1)] transition duration-200 hover:-translate-y-0.5 hover:border-[#1D4D3E]/45 hover:bg-white hover:shadow-[0_14px_28px_-10px_rgba(29,77,62,0.2)] active:scale-[0.99] sm:p-3"
            :class="!dish.available ? 'opacity-70' : ''"
            @click="openDishDetail(dish)"
            @keydown.enter.prevent="openDishDetail(dish)"
          >
            <!-- Food Studio Image Stage -->
            <div class="relative flex h-34 w-full items-center justify-center overflow-hidden rounded-[18px] bg-gradient-to-b from-[#F4F0DF] to-[#E6DFC5] p-2 sm:h-44">
              <div class="pointer-events-none absolute size-24 rounded-full bg-white/75 blur-lg"></div>

              <img
                :src="dish.image"
                :alt="dish.name"
                loading="lazy"
                class="relative z-10 max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                :class="
                  dish.hasCustomPhoto
                    ? 'size-full rounded-xl object-cover'
                    : 'drop-shadow-[0_12px_16px_rgba(29,77,62,0.18)]'
                "
                @error="onImageError($event, dish.fallbackImage)"
              />

              <!-- Top-Left Category / Sold Out Badge -->
              <span
                v-if="!dish.available"
                class="absolute left-2 top-2 z-10 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs"
              >
                Sold Out
              </span>
              <span
                v-else
                class="absolute left-2 top-2 z-10 rounded-full bg-[#FAF7EE]/95 px-2 py-0.5 text-[10px] font-semibold text-[#1D4D3E] ring-1 ring-[#DFD7C1] shadow-2xs backdrop-blur-md"
              >
                {{ dish.category }}
              </span>

              <!-- Top-Right Favorite Heart -->
              <button
                type="button"
                aria-label="Toggle favorite"
                class="absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-full bg-[#FAF7EE]/95 text-[#1D4D3E]/70 shadow-2xs backdrop-blur-md transition hover:scale-110"
                @click.stop="favorites[dish.id] = !favorites[dish.id]"
              >
                <Heart :size="13" :class="favorites[dish.id] ? 'fill-[#1D4D3E] text-[#1D4D3E]' : 'text-[#5A6B62]'" />
              </button>

              <!-- Active Cart Counter -->
              <span
                v-if="dish.available && getCartQty(dish.id) > 0"
                class="absolute bottom-2 left-2 z-10 rounded-full bg-[#F2C94C] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1D4D3E] shadow-sm tabular-nums"
              >
                {{ getCartQty(dish.id) }} in cart
              </span>
            </div>

            <!-- Dish Details -->
            <div class="mt-3 flex min-w-0 flex-1 flex-col justify-between px-1 pb-0.5">
              <div>
                <h3 class="font-display line-clamp-1 text-[13px] font-bold tracking-tight text-[#1D4D3E] sm:text-sm">
                  {{ dish.name }}
                </h3>
                <p class="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#5A6B62]">
                  {{ dish.description }}
                </p>
              </div>

              <div class="mt-3 flex items-center justify-between gap-2">
                <span class="text-sm font-extrabold text-[#1D4D3E] tabular-nums sm:text-base">
                  ${{ dish.price.toFixed(2) }}
                </span>
                <span class="inline-flex size-8 items-center justify-center rounded-full bg-[#1D4D3E] text-[#FAF7EE] shadow-2xs transition group-hover:bg-[#F2C94C] group-hover:text-[#1D4D3E] sm:w-auto sm:gap-1 sm:px-3">
                  <span class="hidden text-[11px] font-bold sm:inline">{{ dish.available ? 'View' : 'Info' }}</span>
                  <ArrowRight :size="13" />
                </span>
              </div>
            </div>
          </article>
        </div>
      </template>

      <!-- ==================== VIEW 2: GUEST TABLE & ORDERS HUB ==================== -->
      <template v-else>
        <div class="mx-auto max-w-xl">
          <header class="mb-6 flex items-center justify-between">
            <h1 class="font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E]">Table &amp; Orders</h1>
            <button
              type="button"
              aria-label="Edit Table QR"
              class="grid size-10 place-items-center rounded-full border border-[#DFD7C1] bg-[#FAF7EE] text-[#1D4D3E] shadow-2xs hover:bg-white"
              @click="qrModalOpen = true"
            >
              <Pencil :size="16" />
            </button>
          </header>

          <div class="mb-7 flex flex-col items-center rounded-[28px] border border-[#DFD7C1] bg-[#FAF7EE] p-6 text-center shadow-2xs">
            <div class="grid size-16 place-items-center rounded-full bg-[#1D4D3E] text-[#F2C94C] shadow-md">
              <QrCode :size="26" />
            </div>
            <h2 class="mt-3 font-display text-xl font-extrabold tracking-tight text-[#1D4D3E]">
              {{ activeTable ? `Table ${activeTable.table_number}` : 'Guest Table' }}
            </h2>
            <p class="mt-0.5 text-xs text-[#5A6B62]">
              {{ activeTable ? `${activeTable.zone} · ${activeTable.qr_token}` : 'Scan a table QR to link your order' }}
            </p>
          </div>

          <div class="space-y-3">
            <button
              type="button"
              class="flex w-full items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-3.5 text-left shadow-2xs transition hover:border-[#1D4D3E]/40 hover:bg-white"
              @click="router.push(placedOrder ? `/preview?order=${placedOrder.order_number}` : '/preview')"
            >
              <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]">
                <ShoppingBag :size="18" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold text-[#1D4D3E]">Your Orders</p>
                <p class="truncate text-xs text-[#5A6B62]">
                  {{ placedOrder ? `Latest: ${placedOrder.order_number} (${statusBadgeLabel(placedOrder.status)})` : 'Track kitchen status & details' }}
                </p>
              </div>
              <ChevronRight :size="16" class="shrink-0 text-[#5A6B62]" />
            </button>

            <button
              type="button"
              class="flex w-full items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-3.5 text-left shadow-2xs transition hover:border-[#1D4D3E]/40 hover:bg-white"
              @click="openFavoritesView"
            >
              <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]">
                <Heart :size="18" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold text-[#1D4D3E]">Saved Dishes</p>
                <p class="truncate text-xs text-[#5A6B62]">
                  {{ favoriteCount }} saved favorite dish(es)
                </p>
              </div>
              <ChevronRight :size="16" class="shrink-0 text-[#5A6B62]" />
            </button>

            <button
              type="button"
              class="flex w-full items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-3.5 text-left shadow-2xs transition hover:border-[#1D4D3E]/40 hover:bg-white"
              @click="qrModalOpen = true"
            >
              <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]">
                <MapPin :size="18" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold text-[#1D4D3E]">Table QR Pass</p>
                <p class="truncate text-xs text-[#5A6B62]">
                  {{ activeTable ? `${activeTable.table_number} · ${activeTable.name || activeTable.zone}` : 'Tap to choose your table' }}
                </p>
              </div>
              <ChevronRight :size="16" class="shrink-0 text-[#5A6B62]" />
            </button>

            <router-link
              :to="isStaffLoggedIn ? '/admin' : '/login'"
              class="flex w-full items-center gap-3.5 rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-3.5 text-left shadow-2xs transition hover:border-[#1D4D3E]/40 hover:bg-white"
            >
              <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F2C94C]/45 text-[#1D4D3E]">
                <ShieldCheck :size="18" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold text-[#1D4D3E]">{{ isStaffLoggedIn ? 'Staff Portal' : 'Staff Sign In' }}</p>
                <p class="truncate text-xs text-[#5A6B62]">Access Admin, Waiter, Kitchen or Cashier tools</p>
              </div>
              <ChevronRight :size="16" class="shrink-0 text-[#5A6B62]" />
            </router-link>
          </div>
        </div>
      </template>
    </main>

    <!-- ==================== PAGE FOOTER ==================== -->
    <footer class="border-t border-[#15392E] bg-[#1D4D3E] pb-24 text-[#EFEAD8] md:pb-0">
      <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div class="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <!-- Brand & Active Table Summary -->
          <div class="sm:col-span-2">
            <div class="flex items-center gap-2.5">
              <div class="grid size-9 place-items-center rounded-xl bg-[#F2C94C] text-[#1D4D3E] shadow-sm">
                <UtensilsCrossed :size="17" />
              </div>
              <div>
                <p class="font-display text-sm font-extrabold tracking-tight text-white">SavoryTable</p>
                <p class="text-[10px] font-semibold uppercase tracking-widest text-[#F2C94C]">Digital Table Ordering</p>
              </div>
            </div>
            <p class="mt-3 max-w-md text-xs leading-relaxed text-[#EFEAD8]/80">
              Browse freshly prepared dishes, customize sauces and kitchen notes, and send orders directly to your dining table pass.
            </p>
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-full border border-[#F2C94C]/40 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                @click="qrModalOpen = true"
              >
                <QrCode :size="13" class="text-[#F2C94C]" />
                <span>{{ activeTable ? `Table ${activeTable.table_number} (${activeTable.zone})` : 'Select Table QR' }}</span>
              </button>
              <span
                v-if="!loadingMenu"
                class="inline-flex items-center gap-1.5 rounded-full bg-[#F2C94C]/15 px-3 py-1.5 text-[11px] font-semibold text-[#F2C94C] tabular-nums"
              >
                <span class="size-1.5 rounded-full bg-[#F2C94C]"></span>
                {{ availableDishesCount }} available items
              </span>
            </div>
          </div>

          <!-- Guest Navigation -->
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#F2C94C]">Guest Dining</p>
            <ul class="mt-3 space-y-2 text-xs font-semibold text-[#EFEAD8]/85">
              <li>
                <button
                  type="button"
                  class="transition hover:text-[#F2C94C]"
                  @click="activeTab = 'menu'; resetAllFilters(); scrollToTop()"
                >
                  Explore Menu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  class="transition hover:text-[#F2C94C]"
                  @click="router.push(placedOrder ? `/preview?order=${placedOrder.order_number}` : '/preview')"
                >
                  Track Kitchen Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  class="transition hover:text-[#F2C94C]"
                  @click="qrModalOpen = true"
                >
                  Switch Table QR Pass
                </button>
              </li>
              <li>
                <router-link to="/qr-codes" class="transition hover:text-[#F2C94C]">
                  Printable Table QR Sheet
                </router-link>
              </li>
            </ul>
          </div>

          <!-- Order & Staff Access -->
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#F2C94C]">Quick Actions</p>
            <ul class="mt-3 space-y-2 text-xs font-semibold text-[#EFEAD8]/85">
              <li>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 transition hover:text-[#F2C94C]"
                  @click="cartOpen = true"
                >
                  <span>My Cart</span>
                  <span v-if="cartCount" class="rounded-full bg-[#F2C94C] px-1.5 py-0.5 text-[10px] font-bold text-[#1D4D3E] tabular-nums">
                    {{ cartCount }}
                  </span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  class="transition hover:text-[#F2C94C]"
                  @click="activeTab = 'hub'; scrollToTop()"
                >
                  Table &amp; Orders Hub
                </button>
              </li>
              <li>
                <router-link :to="isStaffLoggedIn ? '/admin' : '/login'" class="inline-flex items-center gap-1 transition hover:text-[#F2C94C]">
                  <ShieldCheck :size="13" class="text-[#F2C94C]" />
                  <span>{{ isStaffLoggedIn ? 'Staff Operations Portal' : 'Staff Sign In' }}</span>
                </router-link>
              </li>
            </ul>
          </div>
        </div>

        <div class="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-5 text-[11px] text-[#EFEAD8]/75 sm:flex-row sm:items-center">
          <p>&copy; {{ currentYear }} SavoryTable · Contactless QR Dine-In</p>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-full bg-[#F2C94C] px-3.5 py-1 text-[11px] font-bold text-[#1D4D3E] transition hover:bg-[#eab92e]"
            @click="scrollToTop"
          >
            Back to top
          </button>
        </div>
      </div>
    </footer>

    <!-- Mobile Floating Cart Action Bar -->
    <div
      v-if="cartCount > 0 && !cartOpen && !selectedDish"
      class="fixed inset-x-4 bottom-20 z-30 md:hidden"
    >
      <button
        type="button"
        class="flex w-full items-center justify-between rounded-full bg-[#1D4D3E] px-5 py-3 text-xs font-bold text-[#FAF7EE] shadow-[0_12px_28px_rgba(29,77,62,0.38)] transition hover:bg-[#14372C] active:scale-[0.99]"
        @click="cartOpen = true"
      >
        <span class="inline-flex items-center gap-2">
          <ShoppingCart :size="15" class="text-[#F2C94C]" />
          <span>Review Order ({{ cartCount }})</span>
        </span>
        <span class="inline-flex items-center gap-1 tabular-nums">
          ${{ cartSubtotal.toFixed(2) }}
          <ArrowRight :size="14" />
        </span>
      </button>
    </div>

    <!-- Mobile Floating Frosted App Dock -->
    <div
      class="fixed inset-x-3 bottom-2.5 z-40 rounded-full border border-[#DFD7C1] bg-[#FAF7EE]/95 shadow-[0_10px_30px_rgba(29,77,62,0.16)] backdrop-blur-xl md:hidden"
      style="padding-bottom: env(safe-area-inset-bottom, 0px);"
    >
      <nav aria-label="Customer ordering navigation" class="grid grid-cols-5 px-2 py-1.5">
        <button
          type="button"
          class="flex flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold transition"
          :class="activeTab === 'menu' ? 'bg-[#1D4D3E] text-[#FAF7EE] shadow-xs' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
          @click="activeTab = 'menu'; favoritesOnly = false"
        >
          <Home :size="18" :stroke-width="activeTab === 'menu' ? 2.4 : 1.9" />
          <span>Home</span>
        </button>

        <button
          type="button"
          class="flex flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold text-[#5A6B62] transition hover:text-[#1D4D3E]"
          @click="router.push(placedOrder ? `/preview?order=${placedOrder.order_number}` : '/preview')"
        >
          <Compass :size="18" />
          <span>Orders</span>
        </button>

        <button
          type="button"
          class="relative flex flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold transition"
          :class="cartCount > 0 ? 'text-[#1D4D3E]' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
          @click="cartOpen = true"
        >
          <div class="relative">
            <ShoppingCart :size="18" />
            <span
              v-if="cartCount > 0"
              class="absolute -right-2.5 -top-1.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-[#F2C94C] px-1 text-[9px] font-extrabold text-[#1D4D3E] ring-2 ring-[#FAF7EE] tabular-nums"
            >
              {{ cartCount }}
            </span>
          </div>
          <span>Cart</span>
        </button>

        <button
          type="button"
          class="flex flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold text-[#5A6B62] transition hover:text-[#1D4D3E]"
          @click="qrModalOpen = true"
        >
          <QrCode :size="18" />
          <span>Table QR</span>
        </button>

        <button
          type="button"
          class="flex flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold transition"
          :class="activeTab === 'hub' ? 'bg-[#1D4D3E] text-[#FAF7EE] shadow-xs' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
          @click="activeTab = 'hub'"
        >
          <UserRound :size="18" :stroke-width="activeTab === 'hub' ? 2.4 : 1.9" />
          <span>Profile</span>
        </button>
      </nav>
    </div>

    <!-- Dish Details & Customization Sheet Modal -->
    <div
      v-if="selectedDish"
      class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
      @click.self="closeDishDetail"
    >
      <div class="relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] bg-white shadow-2xl sm:rounded-[32px]">
        <!-- Elevated Image Hero Stage -->
        <div class="relative flex h-64 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-b from-[#EAE3CC] via-[#F3EFE2] to-[#E5DEC8] px-6 pb-10 pt-8 sm:h-72">
          <div class="pointer-events-none absolute size-52 rounded-full bg-white/70 blur-xl sm:size-60"></div>

          <button
            type="button"
            aria-label="Back to menu"
            class="absolute left-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-white/95 text-slate-800 shadow-md backdrop-blur-xs transition hover:bg-emerald-50 hover:text-emerald-800"
            @click="closeDishDetail"
          >
            <ArrowLeft :size="17" />
          </button>

          <button
            type="button"
            aria-label="Favorite dish"
            class="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-white/95 text-slate-800 shadow-md backdrop-blur-xs transition hover:bg-emerald-50"
            @click="favorites[selectedDish.id] = !favorites[selectedDish.id]"
          >
            <Heart :size="17" :class="favorites[selectedDish.id] ? 'fill-emerald-700 text-emerald-700' : 'text-slate-600'" />
          </button>

          <img
            :src="selectedDish.image"
            :alt="selectedDish.name"
            class="relative z-10 h-44 w-auto max-w-[260px] object-contain sm:h-52 sm:max-w-[300px]"
            :class="
              selectedDish.hasCustomPhoto
                ? 'h-48 w-full max-w-[280px] rounded-2xl object-cover shadow-lg'
                : 'drop-shadow-[0_18px_28px_rgba(6,78,59,0.22)]'
            "
            @error="onImageError($event, selectedDish.fallbackImage)"
          />

          <span class="absolute bottom-8 left-5 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-emerald-800 shadow-sm">
            <UtensilsCrossed :size="11" />
            {{ selectedDish.category }}
          </span>

          <span
            class="absolute bottom-8 right-5 z-10 rounded-full px-3 py-1 text-[11px] font-bold shadow-sm"
            :class="selectedDish.available ? 'bg-emerald-700 text-white' : 'bg-rose-600 text-white'"
          >
            {{ selectedDish.available ? 'Fresh to Order' : 'Sold Out' }}
          </span>
        </div>

        <!-- Curved Warm Ivory Detail Sheet -->
        <div class="relative z-10 -mt-6 flex-1 space-y-5 overflow-y-auto rounded-t-[32px] bg-[#FAF7EE] px-5 pb-6 pt-3 shadow-[0_-12px_28px_rgba(29,77,62,0.1)]">
          <div class="mx-auto h-1 w-10 rounded-full bg-slate-200"></div>

          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-2xl">
                {{ selectedDish.name }}
              </h2>
              <p class="mt-1 text-lg font-extrabold tracking-tight text-emerald-700 tabular-nums">
                ${{ selectedDish.price.toFixed(2) }}
                <span class="ml-1 text-xs font-medium text-slate-400">per serving</span>
              </p>
            </div>

            <div class="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-slate-50/90 p-1">
              <button
                type="button"
                aria-label="Decrease quantity"
                class="grid size-8 place-items-center rounded-full bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100"
                @click="adjustDetailQty(-1)"
              >
                <Minus :size="13" />
              </button>
              <span class="min-w-[20px] text-center text-sm font-bold text-slate-900 tabular-nums">{{ detailQty }}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                class="grid size-8 place-items-center rounded-full bg-emerald-700 text-white shadow-sm transition hover:bg-emerald-800"
                @click="adjustDetailQty(1)"
              >
                <Plus :size="13" />
              </button>
            </div>
          </div>

          <!-- 3 Truthful Dish Metadata Pills -->
          <div class="grid grid-cols-3 gap-2.5">
            <div class="rounded-2xl border border-emerald-100/90 bg-[#F4F9F6] px-2.5 py-2.5 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Category</p>
              <p class="mt-1 truncate text-xs font-bold text-slate-900">{{ selectedDish.category }}</p>
            </div>
            <div class="rounded-2xl border border-emerald-100/90 bg-[#F4F9F6] px-2.5 py-2.5 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Course</p>
              <p class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-slate-900">
                <Tag :size="12" class="text-emerald-700" /> {{ selectedDish.typeLabel }}
              </p>
            </div>
            <div class="rounded-2xl border border-emerald-100/90 bg-[#F4F9F6] px-2.5 py-2.5 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Table</p>
              <p class="mt-1 truncate text-xs font-bold text-emerald-800">{{ activeTable?.table_number || 'Select QR' }}</p>
            </div>
          </div>

          <!-- About Dish Box -->
          <div class="rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">About Dish</p>
            <p class="mt-1 text-xs leading-relaxed text-slate-600">
              <span :class="!showFullDescription ? 'line-clamp-2 inline' : ''">{{ selectedDish.description }}</span>
              <button
                type="button"
                class="ml-1 font-semibold text-emerald-700 hover:underline"
                @click="showFullDescription = !showFullDescription"
              >
                {{ showFullDescription ? 'Show Less' : 'Read More' }}
              </button>
            </p>
          </div>

          <!-- Interactive Extra Additional Cards -->
          <div>
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold text-slate-900">Add Extra Additional</h3>
              <span class="text-[11px] font-medium text-slate-400">Complimentary</span>
            </div>
            <div class="mt-2.5 space-y-2">
              <button
                v-for="extra in extraOptionsForItem(selectedDish)"
                :key="extra.id"
                type="button"
                class="flex w-full items-center justify-between gap-3 rounded-2xl border p-2.5 text-left transition"
                :class="
                  (extraQuantities[extra.id] || 0) > 0
                    ? 'border-emerald-600 bg-[#EEF7F1]'
                    : 'border-slate-200/80 bg-white hover:border-emerald-300'
                "
                @click="toggleExtra(extra.id)"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <img :src="extra.thumb" alt="" class="size-10 shrink-0 rounded-xl bg-[#EEF5F0] object-contain p-1" />
                  <div class="min-w-0">
                    <p class="truncate text-xs font-bold text-slate-900">{{ extra.label }}</p>
                    <p class="truncate text-[11px] text-slate-500">{{ extra.detail }}</p>
                  </div>
                </div>

                <div class="flex shrink-0 items-center gap-2.5">
                  <span class="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Free</span>
                  <span
                    class="grid size-5 place-items-center rounded-full border transition"
                    :class="
                      (extraQuantities[extra.id] || 0) > 0
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    "
                  >
                    <Check :size="12" />
                  </span>
                </div>
              </button>
            </div>
          </div>

          <!-- Kitchen Notes + 1-Tap Quick Chips -->
          <div>
            <p class="text-sm font-bold text-slate-900">Kitchen Note</p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <button
                v-for="tag in QUICK_KITCHEN_NOTES"
                :key="tag"
                type="button"
                class="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition"
                :class="
                  dishNote.toLowerCase().includes(tag.toLowerCase())
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800'
                "
                @click="toggleQuickNote(tag)"
              >
                + {{ tag }}
              </button>
            </div>
            <input
              v-model="dishNote"
              type="text"
              maxlength="200"
              placeholder="Write kitchen or allergy notes..."
              class="mt-2.5 w-full rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <!-- Sticky Dual Order CTA Footer -->
        <div class="border-t border-slate-100 bg-white px-5 py-4 shadow-[0_-4px_20px_rgba(15,23,42,0.05)]">
          <div class="flex items-center gap-2.5">
            <button
              type="button"
              :disabled="!selectedDish.available"
              class="flex-1 rounded-full border border-emerald-700/30 bg-emerald-50 py-3.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 sm:text-sm"
              @click="addCustomizedToCart({ openCheckout: false })"
            >
              Add to Cart
            </button>

            <button
              type="button"
              :disabled="!selectedDish.available"
              class="flex flex-[1.5] items-center justify-center gap-2.5 rounded-full bg-emerald-800 py-3.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(4,120,87,0.24)] transition hover:bg-emerald-900 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none sm:text-sm"
              @click="addCustomizedToCart({ openCheckout: true })"
            >
              <template v-if="selectedDish.available">
                <span>Order Now</span>
                <span class="h-4 w-px bg-white/35"></span>
                <span class="tabular-nums">${{ (selectedDish.price * detailQty).toFixed(2) }}</span>
              </template>
              <span v-else>Sold Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- My Cart Drawer -->
    <div
      v-if="cartOpen"
      class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-xs sm:justify-end"
      @click.self="cartOpen = false"
    >
      <div class="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] bg-[#EFEAD8] shadow-2xl sm:h-full sm:max-h-none sm:rounded-l-[30px] sm:rounded-tr-none">
        <div class="flex items-center justify-between px-5 py-4">
          <button
            type="button"
            class="grid size-10 place-items-center rounded-full bg-white text-slate-800 shadow-2xs hover:bg-emerald-50 hover:text-emerald-800"
            @click="cartOpen = false"
          >
            <ArrowLeft :size="16" />
          </button>
          <div class="text-center">
            <h2 class="text-base font-bold text-slate-900">My Cart</h2>
            <p class="text-[11px] font-medium text-slate-500">
              {{ activeTable ? `Table ${activeTable.table_number} · ${activeTable.zone}` : 'No Table Selected' }}
            </p>
          </div>
          <button
            type="button"
            class="grid size-10 place-items-center rounded-full bg-white text-slate-800 shadow-2xs hover:bg-emerald-50 hover:text-emerald-800"
            title="Switch table QR"
            @click="qrModalOpen = true"
          >
            <QrCode :size="16" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-5 pb-4">
          <div v-if="!cart.length" class="rounded-[26px] border border-slate-200/70 bg-white py-16 text-center">
            <div class="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-800">
              <ShoppingBag :size="24" />
            </div>
            <p class="text-sm font-bold text-slate-900">Your cart is empty</p>
            <p class="mt-1 text-xs text-slate-500">Add dishes from the menu to place a table order.</p>
            <button
              type="button"
              class="mt-4 rounded-full bg-emerald-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
              @click="cartOpen = false"
            >
              Start exploring
            </button>
          </div>

          <template v-else>
            <div class="space-y-3">
              <div
                v-for="(line, idx) in cart"
                :key="line.key"
                class="flex items-center gap-3 rounded-2xl border border-slate-200/60 bg-white p-3 shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
              >
                <div
                  class="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl p-1"
                  :class="idx % 2 === 0 ? 'bg-[#EAF3EC]' : 'bg-[#F1F5F3]'"
                >
                  <img
                    :src="line.image"
                    :alt="line.name"
                    class="size-full object-contain drop-shadow-xs"
                    @error="onImageError($event, line.fallbackImage)"
                  />
                </div>

                <div class="min-w-0 flex-1">
                  <div class="flex items-start justify-between gap-2">
                    <p class="truncate text-sm font-bold text-slate-900">{{ line.name }}</p>
                    <button
                      type="button"
                      class="shrink-0 text-slate-400 hover:text-rose-600"
                      @click="removeCartLine(line)"
                    >
                      <X :size="15" />
                    </button>
                  </div>
                  <p v-if="line.note" class="mt-0.5 line-clamp-1 text-[11px] font-medium text-emerald-700">{{ line.note }}</p>
                  <p class="mt-0.5 text-xs text-slate-500 tabular-nums">${{ line.price.toFixed(2) }} each</p>

                  <div class="mt-2 flex items-center justify-between">
                    <div class="flex items-center gap-2 rounded-full bg-slate-100 p-0.5">
                      <button
                        type="button"
                        class="grid size-6 place-items-center rounded-full bg-white text-slate-800 shadow-2xs"
                        @click="changeCartLineQty(line, -1)"
                      >
                        <Minus :size="11" />
                      </button>
                      <span class="min-w-[16px] text-center text-xs font-bold tabular-nums">{{ line.quantity }}</span>
                      <button
                        type="button"
                        class="grid size-6 place-items-center rounded-full bg-emerald-800 text-white"
                        @click="changeCartLineQty(line, 1)"
                      >
                        <Plus :size="11" />
                      </button>
                    </div>
                    <span class="text-sm font-extrabold text-slate-900 tabular-nums">
                      ${{ (line.price * line.quantity).toFixed(2) }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              class="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
              @click="cartOpen = false"
            >
              <Plus :size="14" /> Add more items
            </button>

            <div class="mt-4 space-y-3 rounded-2xl border border-slate-200/70 bg-white p-4">
              <div class="grid grid-cols-3 gap-2">
                <label class="col-span-2 block text-[11px] font-semibold text-slate-500">
                  Guest Name (Optional)
                  <input
                    v-model="guestName"
                    type="text"
                    maxlength="80"
                    placeholder="Your name"
                    class="mt-1 w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </label>
                <label class="block text-[11px] font-semibold text-slate-500">
                  Guests
                  <input
                    v-model.number="guestCount"
                    type="number"
                    min="1"
                    :max="activeTable?.capacity || 20"
                    class="mt-1 w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </label>
              </div>
              <label class="block text-[11px] font-semibold text-slate-500">
                Order Note
                <input
                  v-model="orderNote"
                  type="text"
                  maxlength="300"
                  placeholder="Allergies or table requests..."
                  class="mt-1 w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </label>
            </div>
          </template>
        </div>

        <div v-if="cart.length" class="rounded-t-3xl bg-white px-5 py-4 shadow-[0_-4px_20px_rgba(15,23,42,0.05)]">
          <div class="space-y-1.5 text-xs">
            <div class="flex justify-between text-slate-500">
              <span>Sub total</span>
              <span class="font-semibold text-slate-900 tabular-nums">${{ cartSubtotal.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-slate-500">
              <span>Table QR Service Fee</span>
              <span class="font-semibold text-emerald-700">$0.00</span>
            </div>
            <div class="flex justify-between border-t border-slate-200/80 pt-2.5 text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span class="tabular-nums">${{ cartSubtotal.toFixed(2) }}</span>
            </div>
          </div>

          <p v-if="orderError" role="alert" class="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {{ orderError }}
          </p>

          <button
            type="button"
            :disabled="submittingOrder"
            class="mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-800 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
            @click="placeOrder"
          >
            <span v-if="submittingOrder" class="size-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
            <span>{{ submittingOrder ? 'Sending Order...' : 'Place Order' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Table QR Selector Modal -->
    <div
      v-if="qrModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      @click.self="qrModalOpen = false"
    >
      <div class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[#EFEAD8] p-5 shadow-2xl sm:p-6">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="grid size-10 place-items-center rounded-full bg-emerald-800 text-white">
              <QrCode :size="18" />
            </div>
            <div>
              <h2 class="text-base font-bold text-slate-900">Table QR Pass</h2>
              <p class="text-[11px] text-slate-500">Select your table or enter a scanned QR code</p>
            </div>
          </div>
          <button
            type="button"
            class="grid size-8 place-items-center rounded-full bg-white text-slate-500 hover:bg-emerald-50 hover:text-emerald-800"
            @click="qrModalOpen = false"
          >
            <X :size="16" />
          </button>
        </div>

        <form class="mt-4 flex gap-2" @submit.prevent="submitManualQr">
          <input
            v-model="manualQrInput"
            type="text"
            placeholder="Enter QR token (e.g. ROS-T01-MAIN)"
            class="min-w-0 flex-1 rounded-full border border-slate-200/80 bg-white px-4 py-2.5 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
          />
          <button
            type="submit"
            :disabled="resolvingQr || !manualQrInput.trim()"
            class="rounded-full bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            {{ resolvingQr ? '...' : 'Apply' }}
          </button>
        </form>

        <p v-if="qrError" class="mt-2 text-xs font-semibold text-rose-600">{{ qrError }}</p>

        <div
          v-if="publicRouteMissing"
          class="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800"
        >
          <span class="font-bold">Preview QR Mode:</span> The configured API server does not have
          <code class="font-mono">/api/public/tables</code> deployed yet. Push <code class="font-mono">backend/</code> changes to Render or set
          <code class="font-mono">VITE_API_URL=/api</code> with <code class="font-mono">php artisan serve</code> for live checkout.
        </div>

        <div v-if="tables.length" class="mt-4">
          <p class="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Quick Select Table</p>
          <div class="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1">
            <button
              v-for="t in tables"
              :key="t.id"
              type="button"
              class="flex w-full min-w-0 flex-col items-start overflow-hidden rounded-2xl border p-3 text-left transition"
              :class="
                activeTable?.qr_token === t.qr_token
                  ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                  : 'border-slate-200/70 bg-white text-slate-900 hover:border-emerald-200 hover:bg-[#EAF3EC]'
              "
              @click="pickQuickTable(t.qr_token)"
            >
              <div class="flex w-full items-center justify-between gap-1">
                <span class="truncate text-xs font-bold">{{ t.table_number }}</span>
                <span class="shrink-0 text-[10px] opacity-75">{{ t.capacity }} seats</span>
              </div>
              <span class="mt-0.5 w-full truncate text-[11px] opacity-80">{{ t.name || t.zone }}</span>
              <span class="mt-1 w-full truncate font-mono text-[9px] opacity-70">{{ t.qr_token }}</span>
            </button>
          </div>
        </div>

        <div v-if="activeTable" class="mt-4 rounded-2xl border border-slate-200/70 bg-white p-3.5">
          <div class="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
            <QrCodeMatrix
              :value="currentQrUrl"
              :size="120"
              :label="`QR Code for ${activeTable.table_number}`"
            />
            <div class="min-w-0 flex-1 text-center sm:text-left">
              <p class="text-xs font-bold text-slate-900">
                Table {{ activeTable.table_number }} · {{ activeTable.name || activeTable.zone }}
              </p>
              <p class="mt-1 truncate font-mono text-[10px] text-slate-500">{{ currentQrUrl }}</p>
              <div class="mt-2.5 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-800"
                  @click="copyQrUrl"
                >
                  <Copy :size="12" /> Copy Link
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-full bg-emerald-800 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-900"
                  @click="downloadCurrentTableQr"
                >
                  <Download :size="12" /> Download PNG
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200/80 bg-white py-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-emerald-50 hover:text-emerald-800"
          @click="qrModalOpen = false; router.push('/qr-codes')"
        >
          <ExternalLink :size="13" /> Open Printable Table 01 &amp; 02 QR Sheet
        </button>
      </div>
    </div>

    <!-- Clean Emerald Pill Toast -->
    <div v-if="toastMessage" class="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center md:bottom-6">
      <div
        role="status"
        class="flex max-w-full items-center gap-2 rounded-full bg-emerald-900 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(6,78,59,0.24)]"
      >
        <CheckCircle2 :size="15" class="shrink-0 text-emerald-300" />
        <span class="truncate">{{ toastMessage }}</span>
      </div>
    </div>
  </div>
</template>
