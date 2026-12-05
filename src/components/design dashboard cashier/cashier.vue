<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Banknote,
  Clock3,
  CreditCard,
  Minus,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from '@lucide/vue'
import { useMenuBilling, calcTotals, money, TAX_RATE } from '../../composables/useMenuBilling'

const router = useRouter()
const { state, createBill } = useMenuBilling()
const cat = ref('all')
const search = ref('')
const qtyById = ref({})
const tableNo = ref('')
const discount = ref(0)
const error = ref('')

const menu = computed(() => state.items.filter((item) =>
  item.available &&
  (cat.value === 'all' || item.categoryId === cat.value) &&
  item.name.toLowerCase().includes(search.value.trim().toLowerCase())
))

const lines = computed(() => Object.entries(qtyById.value)
  .map(([id, qty]) => {
    const item = state.items.find((entry) => entry.id === id)
    return item ? { itemId: id, name: item.name, price: item.price, qty } : null
  })
  .filter(Boolean))

const totals = computed(() => calcTotals(lines.value, discount.value))
const itemCount = computed(() => lines.value.reduce((sum, line) => sum + line.qty, 0))
const paidBills = computed(() => state.bills.filter((bill) => bill.status === 'paid'))
const todaySales = computed(() => paidBills.value.reduce((sum, bill) => sum + bill.total, 0))
const orderCount = computed(() => paidBills.value.length)

function change(id, delta) {
  const next = (qtyById.value[id] || 0) + delta
  const copy = { ...qtyById.value }
  if (next <= 0) delete copy[id]
  else copy[id] = next
  qtyById.value = copy
  error.value = ''
}

function clearOrder() {
  qtyById.value = {}
  tableNo.value = ''
  discount.value = 0
  error.value = ''
}

function submit() {
  if (lines.value.length === 0) return (error.value = 'Add at least one item to the order.')
  if (!tableNo.value.trim()) return (error.value = 'Enter a table number or choose Takeaway.')
  const id = createBill({
    tableNo: tableNo.value.trim(),
    lines: lines.value,
    discountPercent: Number(discount.value) || 0,
  })
  router.push(`/payment/${id}`)
}
</script>

<template>
  <div class="min-h-screen bg-[#f6f7f4] text-slate-800">
    <header class="border-b border-slate-200/80 bg-white">
      <div class="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-4 lg:px-8">
        <div class="flex items-center gap-3">
          <div class="grid size-11 place-items-center rounded-2xl bg-emerald-900 text-white shadow-sm"><UtensilsCrossed :size="21" /></div>
          <div>
            <p class="text-[11px] font-bold uppercase tracking-[.2em] text-emerald-800">SavoryTable</p>
            <h1 class="text-lg font-bold tracking-tight text-slate-900">Cashier desk</h1>
          </div>
        </div>
        <div class="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 sm:flex">
          <span class="size-2 rounded-full bg-emerald-500"></span> Register open <span class="text-emerald-700/50">·</span> Shift in progress
        </div>
        <div class="flex items-center gap-3">
          <div class="hidden text-right sm:block"><p class="text-sm font-semibold text-slate-800">Today’s service</p><p class="text-xs text-slate-500">Front desk</p></div>
          <div class="grid size-10 place-items-center rounded-full bg-[#e7eee8] text-sm font-bold text-emerald-900">ST</div>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-[1500px] px-5 py-7 lg:px-8">
      <section class="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <div class="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-emerald-800"><Sparkles :size="14" /> Point of sale</div>
          <h2 class="text-3xl font-bold tracking-tight text-slate-900">Good service starts here.</h2>
          <p class="mt-1 text-sm text-slate-500">Build an order, review the total, and take payment.</p>
        </div>
        <div class="grid grid-cols-2 gap-3 sm:min-w-[360px]">
          <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div class="flex items-center justify-between text-xs font-medium text-slate-500"><span>Sales today</span><Banknote :size="16" class="text-emerald-700" /></div>
            <p class="mt-1 text-xl font-bold text-slate-900">{{ money(todaySales) }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div class="flex items-center justify-between text-xs font-medium text-slate-500"><span>Paid orders</span><ReceiptText :size="16" class="text-emerald-700" /></div>
            <p class="mt-1 text-xl font-bold text-slate-900">{{ orderCount }}</p>
          </div>
        </div>
      </section>

      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section class="min-w-0">
          <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 class="text-lg font-bold text-slate-900">Menu</h3><p class="text-xs text-slate-500">Choose items to add to this order</p></div>
            <label class="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-400 shadow-sm sm:w-64">
              <Search :size="16" /><input v-model="search" class="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400" placeholder="Search dishes..." />
            </label>
          </div>

          <div class="mb-5 flex gap-2 overflow-x-auto pb-1">
            <button @click="cat = 'all'" :class="cat === 'all' ? 'border-emerald-900 bg-emerald-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'" class="shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition">All items</button>
            <button v-for="category in state.categories" :key="category.id" @click="cat = category.id" :class="cat === category.id ? 'border-emerald-900 bg-emerald-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'" class="shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition">{{ category.name }}</button>
          </div>

          <div v-if="menu.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
            <button v-for="item in menu" :key="item.id" @click="change(item.id, 1)" class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
              <div class="mb-3 grid h-28 place-items-center overflow-hidden rounded-xl bg-[#edf1ec]">
                <img v-if="item.image" :src="item.image" :alt="item.name" class="h-full w-full object-cover" />
                <UtensilsCrossed v-else :size="28" class="text-emerald-900/35" />
              </div>
              <p class="line-clamp-1 text-sm font-bold text-slate-800">{{ item.name }}</p>
              <div class="mt-1 flex items-center justify-between gap-2"><span class="text-sm font-bold text-emerald-900">{{ money(item.price) }}</span><span class="grid size-7 place-items-center rounded-lg bg-emerald-50 text-emerald-800 transition group-hover:bg-emerald-900 group-hover:text-white"><Plus :size="15" /></span></div>
              <span v-if="qtyById[item.id]" class="absolute right-5 top-5 grid min-w-6 place-items-center rounded-full bg-emerald-900 px-1.5 py-1 text-[11px] font-bold text-white shadow">{{ qtyById[item.id] }}</span>
            </button>
          </div>
          <div v-else class="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center"><ShoppingBag :size="24" class="mx-auto text-slate-300" /><p class="mt-3 text-sm font-semibold text-slate-700">No menu items found</p><p class="mt-1 text-xs text-slate-500">Try a different search or category.</p></div>
        </section>

        <aside class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-5">
          <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div><h3 class="font-bold text-slate-900">Current order</h3><p class="mt-0.5 text-xs text-slate-500">{{ itemCount }} {{ itemCount === 1 ? 'item' : 'items' }}</p></div>
            <button v-if="lines.length" @click="clearOrder" class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 :size="14" /> Clear</button>
            <span v-else class="grid size-9 place-items-center rounded-xl bg-slate-50 text-slate-400"><ReceiptText :size="17" /></span>
          </div>

          <div class="space-y-4 p-5">
            <label class="block text-xs font-semibold text-slate-600">Table or order type
              <input v-model="tableNo" @input="error = ''" placeholder="Table 04 or Takeaway" class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
            </label>

            <div v-if="lines.length" class="max-h-[300px] space-y-3 overflow-y-auto pr-1">
              <div v-for="line in lines" :key="line.itemId" class="flex items-center gap-3">
                <div class="min-w-0 flex-1"><p class="truncate text-sm font-semibold text-slate-800">{{ line.name }}</p><p class="mt-0.5 text-xs text-slate-500">{{ money(line.price) }} each</p></div>
                <div class="flex items-center gap-2 rounded-lg border border-slate-200 p-1">
                  <button @click="change(line.itemId, -1)" class="grid size-6 place-items-center rounded text-slate-500 hover:bg-slate-100" :aria-label="`Remove one ${line.name}`"><Minus :size="13" /></button>
                  <span class="w-4 text-center text-xs font-bold">{{ line.qty }}</span>
                  <button @click="change(line.itemId, 1)" class="grid size-6 place-items-center rounded text-emerald-800 hover:bg-emerald-50" :aria-label="`Add one ${line.name}`"><Plus :size="13" /></button>
                </div>
                <span class="w-[66px] text-right text-sm font-bold text-slate-800">{{ money(line.price * line.qty) }}</span>
              </div>
            </div>
            <div v-else class="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center"><ShoppingBag :size="21" class="mx-auto text-slate-300" /><p class="mt-2 text-xs font-medium text-slate-500">Your order is empty</p><p class="mt-1 text-[11px] text-slate-400">Select a menu item to get started.</p></div>

            <label class="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600">Discount
              <div class="flex items-center overflow-hidden rounded-lg border border-slate-200"><input v-model.number="discount" type="number" min="0" max="100" class="h-9 w-14 px-2 text-right outline-none" /><span class="border-l border-slate-200 bg-slate-50 px-2.5 py-2 text-slate-500">%</span></div>
            </label>
            <div class="space-y-2 border-t border-slate-100 pt-4 text-xs"><div class="flex justify-between text-slate-500"><span>Subtotal</span><span>{{ money(totals.subtotal) }}</span></div><div class="flex justify-between text-slate-500"><span>Discount</span><span>−{{ money(totals.discount) }}</span></div><div class="flex justify-between text-slate-500"><span>Tax ({{ Math.round(TAX_RATE * 100) }}%)</span><span>{{ money(totals.tax) }}</span></div><div class="flex justify-between border-t border-dashed border-slate-200 pt-3 text-base font-bold text-slate-900"><span>Total due</span><span>{{ money(totals.total) }}</span></div></div>
            <p v-if="error" class="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{{ error }}</p>
            <button @click="submit" class="flex w-full items-center justify-between rounded-xl bg-emerald-900 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"><span class="inline-flex items-center gap-2"><CreditCard :size="17" /> Continue to payment</span><span>{{ money(totals.total) }}</span></button>
            <p class="flex items-center justify-center gap-1.5 text-[11px] text-slate-400"><Clock3 :size="12" /> Payment details are confirmed on the next step</p>
          </div>
        </aside>
      </div>
    </main>
  </div>
</template>
