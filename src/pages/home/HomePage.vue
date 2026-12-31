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
  Clock3,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Flame,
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
  Star,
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
  { id: 'all', name: 'All', thumb: '', isAll: true },
  ...categories.value
    .filter((cat) => (cat.status || 'active') === 'active')
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      thumb: resolveCategoryThumb(cat.name),
    })),
])

const mappedItems = computed(() =>
  menuItems.value.map((item) => {
    const catName =
      item.category?.name ||
      categories.value.find((c) => c.id === item.category_id)?.name ||
      'Chef Specials'
    const isAvailable = (item.status || 'available') === 'available'
    const ratingMap = [4.9, 4.8, 5.0, 4.7, 4.9, 4.8]
    const rating = ratingMap[(Number(item.id) || 0) % ratingMap.length]
    const prepMinutes = item.item_type === 'drink' ? 5 : 12 + ((Number(item.id) || 1) % 3) * 4
    const kcal =
      item.item_type === 'drink'
        ? 145
        : /salad/i.test(catName)
          ? 280
          : /dessert/i.test(catName)
            ? 340
            : 460 + ((Number(item.id) || 1) % 4) * 45

    return {
      id: item.id,
      name: item.name,
      category: catName,
      categoryId: item.category_id,
      description: item.description || 'Prepared fresh to order in our kitchen with chef-selected seasonal ingredients.',
      price: Number(item.price || 0),
      itemType: item.item_type || 'food',
      available: isAvailable,
      rating: rating.toFixed(1),
      prepTime: `${prepMinutes} min`,
      kcal: `${kcal} kcal`,
      image: resolveDishImage(item),
      fallbackImage: fallbackDishImage(item),
      hasCustomPhoto: /^(https?:\/\/|\/|data:image\/)/.test(String(item.image || '').trim()),
    }
  })
)

const heroBannerDish = computed(() =>
  mappedItems.value.find((d) => d.available) || {
    name: 'Signature Dish',
    image: resolveCategoryThumb('Main'),
    hasCustomPhoto: false,
  }
)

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
</script>

<template>
  <div class="min-h-screen w-full overflow-x-clip bg-[#F6F8F6] pb-24 font-sans text-slate-900">
    <div class="mx-auto w-full max-w-4xl px-4 pt-4 sm:px-6 sm:pt-6">
      <!-- ==================== VIEW 1: MENU BROWSE ==================== -->
      <template v-if="activeTab === 'menu'">
        <!-- Top Header -->
        <header class="mb-3.5 flex w-full min-w-0 items-start justify-between gap-3">
          <div class="min-w-0">
            <h1 class="text-[25px] font-bold leading-[1.14] tracking-tight text-slate-900 sm:text-3xl">
              Order Your Favorite<br />Fresh Dishes!
            </h1>
            <button
              type="button"
              class="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-3 py-1 text-[11px] font-semibold text-emerald-800 shadow-2xs transition hover:bg-emerald-100"
              @click="qrModalOpen = true"
            >
              <span class="relative flex size-2 shrink-0">
                <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex size-2 rounded-full bg-emerald-600"></span>
              </span>
              <MapPin :size="11" class="shrink-0 text-emerald-700" />
              <span class="truncate">
                {{ activeTable ? `Table ${activeTable.table_number} · ${activeTable.zone}` : 'Select QR Table' }}
              </span>
            </button>
          </div>

          <button
            type="button"
            aria-label="Table QR Pass & Notifications"
            class="relative grid size-11 shrink-0 place-items-center rounded-2xl border border-slate-200/80 bg-white text-emerald-700 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-emerald-300 hover:bg-emerald-50 active:scale-95"
            @click="qrModalOpen = true"
          >
            <Bell v-if="placedOrder" :size="19" />
            <QrCode v-else :size="19" />
            <span
              v-if="placedOrder"
              class="absolute right-2.5 top-2.5 size-2 rounded-full bg-emerald-600 ring-2 ring-white"
            ></span>
          </button>
        </header>

        <!-- Single Unified Search Bar + Vertical Divider + Green Filter Sliders -->
        <div class="mb-3.5 flex h-11 w-full min-w-0 items-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white pl-3.5 pr-1.5 shadow-[0_4px_14px_rgba(15,23,42,0.04)] sm:h-12">
          <Search :size="17" class="shrink-0 text-slate-400" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search food, drink, desserts"
            class="w-0 min-w-0 flex-1 bg-transparent pl-2.5 pr-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm"
          />
          <span class="mx-1 h-5 w-px shrink-0 bg-slate-200"></span>
          <button
            type="button"
            aria-label="Filter dishes"
            class="grid size-8 shrink-0 place-items-center rounded-xl transition active:scale-95 sm:size-9"
            :class="showFilters ? 'bg-emerald-700 text-white' : 'text-emerald-700 hover:bg-emerald-50'"
            @click="showFilters = !showFilters"
          >
            <SlidersHorizontal :size="16" />
          </button>
        </div>

        <!-- Optional Compact Filters -->
        <div v-if="showFilters" class="mb-3.5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
          <button
            type="button"
            class="rounded-full px-3 py-1 text-xs font-medium transition"
            :class="availabilityFilter === 'all' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'"
            @click="availabilityFilter = 'all'"
          >
            All Status
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1 text-xs font-medium transition"
            :class="availabilityFilter === 'available' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'"
            @click="availabilityFilter = 'available'"
          >
            Available Only
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1 text-xs font-medium transition"
            :class="typeFilter === 'food' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-600'"
            @click="typeFilter = typeFilter === 'food' ? 'all' : 'food'"
          >
            Food
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1 text-xs font-medium transition"
            :class="typeFilter === 'drink' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-600'"
            @click="typeFilter = typeFilter === 'drink' ? 'all' : 'drink'"
          >
            Drinks
          </button>
          <button
            v-if="favoritesOnly"
            type="button"
            class="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700"
            @click="favoritesOnly = false"
          >
            Saved Only ×
          </button>
        </div>

        <!-- Green Hero Featured Banner -->
        <section
          aria-label="Featured chef special banner"
          class="relative mb-4 overflow-hidden rounded-[24px] bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-950 px-4 py-4 text-white shadow-[0_12px_28px_rgba(6,95,70,0.22)] sm:px-7 sm:py-6"
        >
          <!-- Subtle glass sheen + watermark silhouettes -->
          <div class="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-white/10 blur-2xl"></div>
          <UtensilsCrossed :size="105" class="pointer-events-none -bottom-6 -left-4 absolute rotate-12 text-white/10" />
          <ChefHat :size="82" class="pointer-events-none -top-5 left-1/3 absolute -rotate-12 text-white/10" />

          <div class="relative z-10 flex items-center justify-between gap-2">
            <div class="min-w-0 max-w-[58%] sm:max-w-[56%]">
              <span class="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-50 backdrop-blur-xs">
                Fresh Kitchen · QR Dine-In
              </span>
              <h2 class="mt-2 text-[17px] font-bold leading-snug tracking-tight text-white sm:text-2xl">
                Enjoy Chef Specials<br />Fresh to Table!
              </h2>
              <button
                type="button"
                class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-slate-800 active:scale-95"
                @click="scrollToRecommended"
              >
                <span>Order Now</span>
                <ArrowRight :size="13" />
              </button>
            </div>

            <div class="relative flex shrink-0 items-center justify-center pr-1">
              <div class="pointer-events-none absolute -inset-2 rounded-full bg-white/20 blur-xl"></div>
              <img
                :src="heroBannerDish.image"
                :alt="heroBannerDish.name"
                class="relative h-28 w-28 scale-105 object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.35)] sm:h-36 sm:w-36"
                :class="heroBannerDish.hasCustomPhoto ? 'rounded-2xl object-cover' : ''"
              />
              <div class="absolute -bottom-1.5 -left-3 rounded-2xl bg-white px-2.5 py-1 text-center shadow-lg ring-1 ring-emerald-900/5 whitespace-nowrap">
                <span class="block text-[8px] font-bold uppercase leading-none tracking-wider text-slate-400">Table</span>
                <span class="block text-[11px] font-extrabold leading-tight text-emerald-800 sm:text-xs">
                  {{ activeTable?.table_number || 'QR' }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <!-- Live Placed Order Strip -->
        <button
          v-if="placedOrder"
          type="button"
          class="mb-4 flex w-full min-w-0 items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-[#EAF3EC] px-4 py-2.5 text-left transition hover:bg-[#DCEBE1]"
          @click="router.push({ path: '/preview', query: { order: placedOrder.order_number } })"
        >
          <div class="flex min-w-0 items-center gap-2.5">
            <span class="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-700 text-white">
              <ChefHat :size="15" />
            </span>
            <div class="min-w-0">
              <p class="truncate text-xs font-bold text-slate-900">{{ placedOrder.order_number }} · {{ statusBadgeLabel(placedOrder.status) }}</p>
              <p class="truncate text-[11px] text-emerald-800">Tap to track live kitchen status</p>
            </div>
          </div>
          <ChevronRight :size="16" class="shrink-0 text-emerald-800" />
        </button>

        <!-- Horizontal Rounded Square Category Chips (Full Unclipped Labels) -->
        <section class="mb-4 w-full max-w-full overflow-hidden" aria-label="Menu categories">
          <div class="flex w-full gap-2.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              v-for="cat in categoryOptions"
              :key="cat.name"
              type="button"
              class="flex min-w-[84px] shrink-0 flex-col items-center justify-between gap-1.5 rounded-2xl border px-3 py-2 transition sm:min-w-[96px] sm:py-2.5"
              :class="
                selectedCategory === cat.name
                  ? 'border-emerald-700 bg-emerald-700 text-white shadow-[0_8px_18px_rgba(4,120,87,0.22)]'
                  : 'border-slate-200/80 bg-white text-slate-700 shadow-2xs hover:border-emerald-300 hover:bg-emerald-50/40'
              "
              @click="selectedCategory = cat.name; favoritesOnly = false"
            >
              <div
                class="grid size-10 place-items-center rounded-xl transition sm:size-11"
                :class="selectedCategory === cat.name ? 'bg-white/15 text-white' : 'bg-[#EEF5F0] text-emerald-700'"
              >
                <LayoutGrid v-if="cat.isAll" :size="20" />
                <img
                  v-else
                  :src="cat.thumb"
                  :alt="cat.name"
                  class="size-8 object-contain drop-shadow-xs sm:size-9"
                />
              </div>
              <span class="whitespace-nowrap text-center text-[11px] font-semibold">
                {{ cat.name }}
              </span>
            </button>
          </div>
        </section>

        <!-- Recommended For You Section Heading -->
        <div ref="menuGridEl" class="mb-3 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {{ favoritesOnly ? 'Saved Favorites' : selectedCategory === 'All' ? 'Recommended For You' : selectedCategory }}
            </h2>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 hover:underline"
            @click="selectedCategory = 'All'; searchQuery = ''; availabilityFilter = 'all'; typeFilter = 'all'; favoritesOnly = false"
          >
            See All
          </button>
        </div>

        <!-- Loading / Error States -->
        <div v-if="loadingMenu" role="status" class="mb-6 flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200/70 bg-white p-12 text-sm font-medium text-slate-500">
          <span class="size-4 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent"></span>
          Loading fresh menu...
        </div>

        <div v-else-if="menuError" role="alert" class="mb-6 flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p class="text-sm font-semibold text-rose-700">{{ menuError }}</p>
          <button type="button" class="rounded-full bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800" @click="loadInitialData">
            Try Again
          </button>
        </div>

        <div
          v-else-if="filteredDishes.length === 0"
          class="rounded-2xl border border-slate-200/70 bg-white p-12 text-center shadow-2xs"
        >
          <UtensilsCrossed :size="28" class="mx-auto mb-2 text-slate-400" />
          <p class="text-sm font-semibold text-slate-900">No dishes match your filter</p>
          <button
            type="button"
            class="mt-3 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            @click="selectedCategory = 'All'; searchQuery = ''; availabilityFilter = 'all'; typeFilter = 'all'; favoritesOnly = false"
          >
            Reset filters
          </button>
        </div>

        <!-- Crisp White Dish Cards (Tap Card to Open Detail & Order) -->
        <div v-else class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          <article
            v-for="dish in filteredDishes"
            :key="dish.id"
            role="button"
            tabindex="0"
            class="group flex min-w-0 cursor-pointer flex-col rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_4px_14px_rgba(15,23,42,0.04)] transition hover:border-emerald-300 hover:shadow-[0_10px_24px_rgba(6,95,70,0.10)] active:scale-[0.99] sm:p-3"
            :class="!dish.available ? 'opacity-70' : ''"
            @click="openDishDetail(dish)"
            @keydown.enter.prevent="openDishDetail(dish)"
          >
            <!-- Food Image Stage -->
            <div class="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#F2F8F4] to-[#E2EFE7] p-2 sm:h-40">
              <div class="pointer-events-none absolute size-24 rounded-full bg-white/55 blur-md"></div>

              <img
                :src="dish.image"
                :alt="dish.name"
                class="relative z-10 max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                :class="
                  dish.hasCustomPhoto
                    ? 'size-full rounded-lg object-cover'
                    : 'drop-shadow-[0_12px_16px_rgba(6,78,59,0.18)]'
                "
                @error="onImageError($event, dish.fallbackImage)"
              />

              <!-- Top-Left Floating Status / Rating Badge -->
              <span
                v-if="!dish.available"
                class="absolute left-2 top-2 z-10 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs"
              >
                Sold Out
              </span>
              <span
                v-else
                class="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-800 shadow-2xs backdrop-blur-xs"
              >
                <Star :size="10" class="fill-amber-400 text-amber-400" />
                {{ dish.rating }}
              </span>

              <!-- Top-Right Favorite Heart -->
              <button
                type="button"
                aria-label="Toggle favorite"
                class="absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-full bg-white/95 text-slate-500 shadow-2xs backdrop-blur-xs transition hover:scale-105"
                @click.stop="favorites[dish.id] = !favorites[dish.id]"
              >
                <Heart :size="13" :class="favorites[dish.id] ? 'fill-emerald-700 text-emerald-700' : 'text-slate-500'" />
              </button>

              <!-- Bottom-Left Active Cart Counter -->
              <span
                v-if="dish.available && getCartQty(dish.id) > 0"
                class="absolute bottom-2 left-2 z-10 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
              >
                {{ getCartQty(dish.id) }} in cart
              </span>
            </div>

            <!-- Dish Title + 1-Line Description + Price & Order CTA -->
            <div class="mt-2.5 flex min-w-0 flex-1 flex-col justify-between px-0.5">
              <div>
                <h3 class="line-clamp-1 text-xs font-bold text-slate-900 sm:text-sm">
                  {{ dish.name }}
                </h3>
                <p class="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                  {{ dish.description }}
                </p>
              </div>

              <div class="mt-2.5 flex items-center justify-between gap-2">
                <span class="text-sm font-extrabold text-slate-900 sm:text-base">
                  ${{ dish.price.toFixed(2) }}
                </span>
                <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800 transition group-hover:bg-emerald-700 group-hover:text-white">
                  Order <ArrowRight :size="10" />
                </span>
              </div>
            </div>
          </article>
        </div>
      </template>

      <!-- ==================== VIEW 2: GUEST TABLE & ORDERS HUB ==================== -->
      <template v-else>
        <header class="mb-6 flex items-center justify-between">
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">Table &amp; Orders</h1>
          <button
            type="button"
            aria-label="Edit Table QR"
            class="grid size-10 place-items-center rounded-full border border-slate-200/80 bg-white text-slate-800 shadow-2xs hover:bg-emerald-50 hover:text-emerald-800"
            @click="qrModalOpen = true"
          >
            <Pencil :size="16" />
          </button>
        </header>

        <div class="mb-7 flex flex-col items-center text-center">
          <div class="grid size-16 place-items-center rounded-full bg-emerald-700 text-white shadow-[0_8px_24px_rgba(4,120,87,0.22)]">
            <QrCode :size="26" />
          </div>
          <h2 class="mt-3 text-xl font-bold text-slate-900">
            {{ activeTable ? `Table ${activeTable.table_number}` : 'Guest Table' }}
          </h2>
          <p class="mt-0.5 text-xs text-slate-500">
            {{ activeTable ? `${activeTable.zone} · ${activeTable.qr_token}` : 'Scan a table QR to link your order' }}
          </p>
        </div>

        <div class="space-y-3">
          <button
            type="button"
            class="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 text-left shadow-2xs transition hover:border-emerald-200 hover:bg-emerald-50/30"
            @click="router.push(placedOrder ? `/preview?order=${placedOrder.order_number}` : '/preview')"
          >
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShoppingBag :size="18" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-bold text-slate-900">Your Orders</p>
              <p class="truncate text-xs text-slate-500">
                {{ placedOrder ? `Latest: ${placedOrder.order_number} (${statusBadgeLabel(placedOrder.status)})` : 'Track kitchen status & details' }}
              </p>
            </div>
            <ChevronRight :size="16" class="shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            class="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 text-left shadow-2xs transition hover:border-emerald-200 hover:bg-emerald-50/30"
            @click="openFavoritesView"
          >
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Heart :size="18" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-bold text-slate-900">Saved</p>
              <p class="truncate text-xs text-slate-500">
                {{ favoriteCount }} saved favorite dish(es)
              </p>
            </div>
            <ChevronRight :size="16" class="shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            class="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 text-left shadow-2xs transition hover:border-emerald-200 hover:bg-emerald-50/30"
            @click="qrModalOpen = true"
          >
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <MapPin :size="18" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-bold text-slate-900">Table QR Address</p>
              <p class="truncate text-xs text-slate-500">
                {{ activeTable ? `${activeTable.table_number} · ${activeTable.name || activeTable.zone}` : 'Tap to choose your table' }}
              </p>
            </div>
            <ChevronRight :size="16" class="shrink-0 text-slate-400" />
          </button>

          <router-link
            :to="isStaffLoggedIn ? '/admin' : '/login'"
            class="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 text-left shadow-2xs transition hover:border-emerald-200 hover:bg-emerald-50/30"
          >
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck :size="18" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-bold text-slate-900">{{ isStaffLoggedIn ? 'Staff Portal' : 'Staff Sign In' }}</p>
              <p class="truncate text-xs text-slate-500">Access Admin, Waiter, Kitchen or Cashier tools</p>
            </div>
            <ChevronRight :size="16" class="shrink-0 text-slate-400" />
          </router-link>
        </div>
      </template>
    </div>

    <!-- Clean Bottom App Navigation Bar -->
    <footer
      class="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/85 bg-white/95 shadow-[0_-6px_24px_rgba(15,23,42,0.06)] backdrop-blur-md"
      style="padding-bottom: env(safe-area-inset-bottom, 0px);"
    >
      <nav
        aria-label="Customer ordering navigation"
        class="mx-auto grid max-w-4xl grid-cols-5 px-2 py-1.5"
      >
        <button
          type="button"
          class="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition"
          :class="activeTab === 'menu' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-700'"
          @click="activeTab = 'menu'; favoritesOnly = false"
        >
          <span
            v-if="activeTab === 'menu'"
            class="absolute top-0 h-0.5 w-6 rounded-full bg-emerald-700"
          ></span>
          <Home :size="19" :stroke-width="activeTab === 'menu' ? 2.4 : 1.9" />
          <span>Home</span>
        </button>

        <button
          type="button"
          class="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold text-slate-400 transition hover:text-emerald-700"
          @click="router.push(placedOrder ? `/preview?order=${placedOrder.order_number}` : '/preview')"
        >
          <Compass :size="19" />
          <span>Orders</span>
        </button>

        <button
          type="button"
          class="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition"
          :class="cartCount > 0 ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-700'"
          @click="cartOpen = true"
        >
          <div class="relative">
            <ShoppingCart :size="19" />
            <span
              v-if="cartCount > 0"
              class="absolute -right-2.5 -top-1.5 grid min-w-[16px] h-4 place-items-center rounded-full bg-emerald-700 px-1 text-[9px] font-bold text-white ring-2 ring-white"
            >
              {{ cartCount }}
            </span>
          </div>
          <span>Cart</span>
        </button>

        <button
          type="button"
          class="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold text-slate-400 transition hover:text-emerald-700"
          @click="qrModalOpen = true"
        >
          <QrCode :size="19" />
          <span>Table QR</span>
        </button>

        <button
          type="button"
          class="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition"
          :class="activeTab === 'hub' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-700'"
          @click="activeTab = 'hub'"
        >
          <span
            v-if="activeTab === 'hub'"
            class="absolute top-0 h-0.5 w-6 rounded-full bg-emerald-700"
          ></span>
          <UserRound :size="19" :stroke-width="activeTab === 'hub' ? 2.4 : 1.9" />
          <span>Profile</span>
        </button>
      </nav>
    </footer>

    <!-- Enhanced Dish Details Card Modal -->
    <div
      v-if="selectedDish"
      class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
      @click.self="closeDishDetail"
    >
      <div class="relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] bg-white shadow-2xl sm:rounded-[32px]">
        <!-- Elevated Image Hero Stage -->
        <div class="relative flex h-64 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-b from-[#DDF0E5] via-[#ECF6F0] to-[#E1EFE6] px-6 pb-10 pt-8 sm:h-72">
          <!-- Soft Radial Halo Behind Dish -->
          <div class="pointer-events-none absolute size-52 rounded-full bg-white/65 blur-xl sm:size-60"></div>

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

        <!-- Curved White Detail Sheet -->
        <div class="relative z-10 -mt-6 flex-1 space-y-5 overflow-y-auto rounded-t-[32px] bg-white px-5 pb-6 pt-3 shadow-[0_-12px_28px_rgba(6,78,59,0.08)]">
          <div class="mx-auto h-1 w-10 rounded-full bg-slate-200"></div>

          <!-- Title + Unit Price + Pill Stepper -->
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-xl font-bold leading-snug tracking-tight text-slate-900 sm:text-2xl">
                {{ selectedDish.name }}
              </h2>
              <p class="mt-1 text-lg font-extrabold tracking-tight text-emerald-700">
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
              <span class="min-w-[20px] text-center text-sm font-bold text-slate-900">{{ detailQty }}</span>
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

          <!-- 3-Column Stat Pills -->
          <div class="grid grid-cols-3 gap-2.5">
            <div class="rounded-2xl border border-emerald-100/90 bg-[#F4F9F6] px-2.5 py-2.5 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Rating</p>
              <p class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-slate-900">
                <Star :size="13" class="fill-amber-400 text-amber-400" /> {{ selectedDish.rating }}
              </p>
            </div>
            <div class="rounded-2xl border border-emerald-100/90 bg-[#F4F9F6] px-2.5 py-2.5 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Prep Time</p>
              <p class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-slate-900">
                <Clock3 :size="13" class="text-emerald-700" /> {{ selectedDish.prepTime }}
              </p>
            </div>
            <div class="rounded-2xl border border-emerald-100/90 bg-[#F4F9F6] px-2.5 py-2.5 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Energy</p>
              <p class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-slate-900">
                <Flame :size="13" class="text-emerald-700" /> {{ selectedDish.kcal }}
              </p>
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
              class="flex flex-[1.5] items-center justify-center gap-2.5 rounded-full bg-emerald-700 py-3.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(4,120,87,0.24)] transition hover:bg-emerald-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none sm:text-sm"
              @click="addCustomizedToCart({ openCheckout: true })"
            >
              <template v-if="selectedDish.available">
                <span>Order Now</span>
                <span class="h-4 w-px bg-white/35"></span>
                <span>${{ (selectedDish.price * detailQty).toFixed(2) }}</span>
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
      class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-xs sm:justify-end"
      @click.self="cartOpen = false"
    >
      <div class="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] bg-[#F6F8F6] shadow-2xl sm:h-full sm:max-h-none sm:rounded-l-[30px] sm:rounded-tr-none">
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
                  <p class="mt-0.5 text-xs text-slate-500">${{ line.price.toFixed(2) }} each</p>

                  <div class="mt-2 flex items-center justify-between">
                    <div class="flex items-center gap-2 rounded-full bg-slate-100 p-0.5">
                      <button
                        type="button"
                        class="grid size-6 place-items-center rounded-full bg-white text-slate-800 shadow-2xs"
                        @click="changeCartLineQty(line, -1)"
                      >
                        <Minus :size="11" />
                      </button>
                      <span class="min-w-[16px] text-center text-xs font-bold">{{ line.quantity }}</span>
                      <button
                        type="button"
                        class="grid size-6 place-items-center rounded-full bg-emerald-800 text-white"
                        @click="changeCartLineQty(line, 1)"
                      >
                        <Plus :size="11" />
                      </button>
                    </div>
                    <span class="text-sm font-extrabold text-slate-900">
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
              <span class="font-semibold text-slate-900">${{ cartSubtotal.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-slate-500">
              <span>Table QR Service Fee</span>
              <span class="font-semibold text-emerald-700">$0.00</span>
            </div>
            <div class="flex justify-between border-t border-slate-200/80 pt-2.5 text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span>${{ cartSubtotal.toFixed(2) }}</span>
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
      <div class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[#F6F8F6] p-5 shadow-2xl sm:p-6">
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
    <div v-if="toastMessage" class="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center">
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
