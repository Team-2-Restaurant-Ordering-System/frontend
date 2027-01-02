import { computed, reactive, ref } from 'vue'
import { fetchCategories } from '../services/category.js'
import { fetchMenuItems } from '../services/menuItem.js'
import { createOrder } from '../services/order.js'
import { createPayment, updatePaymentStatus } from '../services/payment.js'
import { formatMoney } from '../utils/format.js'
import { getCurrentSettings } from './useSettings.js'

export const RESTAURANT_NAME = computed(() => getCurrentSettings().restaurantName)
export const TAX_RATE = computed(() => Number(getCurrentSettings().taxRate || 0) / 100)

export const money = (n) => formatMoney(n)

export function calcTotals(lines, discountPercent = 0) {
  const subtotal = lines.reduce((s, l) => s + Number(l.price || 0) * Number(l.qty || 0), 0)
  const pct = Math.min(Math.max(Number(discountPercent) || 0, 0), 100)
  const discount = subtotal * (pct / 100)
  const ratePct = Number(getCurrentSettings().taxRate || 0)
  const tax = (subtotal - discount) * (ratePct / 100)
  const total = subtotal - discount + tax
  return { subtotal, discount, taxRate: ratePct, tax, total }
}

const state = reactive({
  categories: [],
  items: [],
  bills: [],
  nextBillNo: 1,
})

const loading = ref(false)
const loaded = ref(false)

async function loadMenu(force = false) {
  if (loading.value || (loaded.value && !force)) return
  loading.value = true
  try {
    const [catRes, itemRes] = await Promise.all([
      fetchCategories(),
      fetchMenuItems({ per_page: 100 }),
    ])
    const catList = Array.isArray(catRes?.data) ? catRes.data : Array.isArray(catRes?.data?.data) ? catRes.data.data : []
    const itemList = Array.isArray(itemRes?.data) ? itemRes.data : Array.isArray(itemRes?.data?.data) ? itemRes.data.data : []
    state.categories = catList.map((c) => ({ id: c.id, name: c.name }))
    state.items = itemList.map((i) => ({
      id: i.id,
      categoryId: i.category_id,
      name: i.name,
      price: Number(i.price || 0),
      description: i.description || '',
      imageUrl: i.image_url || i.image || '',
      available: i.status !== 'unavailable',
    }))
    loaded.value = true
  } catch {
    // Keep current loaded state cleanly
  } finally {
    loading.value = false
  }
}

function addCategory({ name }) {
  state.categories.push({ id: `c_${Date.now()}`, name })
}
function updateCategory(id, { name }) {
  const c = state.categories.find((c) => c.id === id)
  if (c) c.name = name
}
function deleteCategory(id) {
  state.categories = state.categories.filter((c) => c.id !== id)
  state.items = state.items.filter((i) => i.categoryId !== id)
}

function addItem(item) {
  state.items.push({ ...item, id: `i_${Date.now()}` })
}
function updateItem(id, item) {
  const i = state.items.find((i) => i.id === id)
  if (i) Object.assign(i, item)
}
function deleteItem(id) {
  state.items = state.items.filter((i) => i.id !== id)
}

function createBill({ tableNo, lines, discountPercent }) {
  const bill = {
    id: `b_${Date.now()}`,
    billNo: state.nextBillNo++,
    tableNo,
    lines,
    discountPercent,
    ...calcTotals(lines, discountPercent),
    status: 'unpaid',
    createdAt: new Date().toISOString(),
  }
  state.bills.unshift(bill)
  return bill.id
}

function getBill(id) {
  return state.bills.find((b) => b.id === id)
}

async function payBill(id, { method, tendered }) {
  const b = getBill(id)
  if (!b) return
  b.status = 'paid'
  b.method = method
  b.tendered = method === 'cash' ? tendered : b.total
  b.change = method === 'cash' ? Math.max(tendered - b.total, 0) : 0
  b.paidAt = new Date().toISOString()

  if (localStorage.getItem('token') && b.lines?.length) {
    try {
      const orderRes = await createOrder({
        order_type: 'takeaway',
        note: `Cashier bill (${b.tableNo})`,
        items: b.lines
          .filter((l) => Number.isInteger(Number(l.itemId)))
          .map((l) => ({ menu_item_id: Number(l.itemId), quantity: Number(l.qty || 1) })),
      })
      const orderId = orderRes?.data?.id
      if (orderId) {
        const payRes = await createPayment({
          order_id: orderId,
          amount: Number((b.subtotal - b.discount).toFixed(2)),
          payment_method: ['cash', 'card', 'qr', 'bank_transfer'].includes(method) ? method : 'cash',
        })
        const payId = payRes?.data?.id
        if (payId) {
          await updatePaymentStatus(payId, { status: 'paid' })
        }
      }
    } catch {
      // Allow local receipt view if quick-bill lacks session permissions
    }
  }
}

function deleteBill(id) {
  state.bills = state.bills.filter((b) => b.id !== id)
}

export function useMenuBilling() {
  if (!loaded.value && !loading.value) {
    loadMenu()
  }

  return {
    state,
    loading,
    refreshMenu: () => loadMenu(true),
    addCategory,
    updateCategory,
    deleteCategory,
    addItem,
    updateItem,
    deleteItem,
    createBill,
    getBill,
    payBill,
    deleteBill,
  }
}
