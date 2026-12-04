import { reactive, watch } from 'vue';
import { loadJSON, saveJSON, uid } from '../utils/storage';

const KEY = 'ros.menu.v1';

const SEED = {
  categories: [
    { id: 'cat_starters', name: 'Starters', description: 'Small plates to begin' },
    { id: 'cat_mains', name: 'Main Course', description: 'Signature dishes from the grill and pasta line' },
    { id: 'cat_drinks', name: 'Drinks', description: 'Sparkling, cold and crafted' },
    { id: 'cat_desserts', name: 'Desserts', description: 'Something sweet to finish' },
  ],
  items: [
    { id: 'itm_1', categoryId: 'cat_starters', name: 'Heirloom Burrata & Peach Salad', price: 18.5, description: 'Balsamic, basil, toasted pistachio', imageUrl: '', available: true },
    { id: 'itm_2', categoryId: 'cat_starters', name: 'Charcuterie Board', price: 24, description: 'Cured meats, pickles, sourdough', imageUrl: '', available: true },
    { id: 'itm_3', categoryId: 'cat_mains', name: 'Handmade Truffle Tagliatelle', price: 26, description: 'Parmigiano reggiano, black truffle', imageUrl: '', available: true },
    { id: 'itm_4', categoryId: 'cat_mains', name: 'Pan-Seared Halibut', price: 38, description: 'Lemon beurre blanc, seasonal greens', imageUrl: '', available: true },
    { id: 'itm_5', categoryId: 'cat_mains', name: 'Ribeye Steak', price: 66, description: '12oz, bone marrow butter', imageUrl: '', available: true },
    { id: 'itm_6', categoryId: 'cat_mains', name: 'Wagyu Burger', price: 32, description: 'Brioche bun, aged cheddar', imageUrl: '', available: true },
    { id: 'itm_7', categoryId: 'cat_drinks', name: 'Smoked Old Fashioned', price: 15, description: '', imageUrl: '', available: true },
    { id: 'itm_8', categoryId: 'cat_drinks', name: 'Sparkling San Pellegrino (750ml)', price: 6.5, description: 'Served with fresh lime', imageUrl: '', available: true },
    { id: 'itm_9', categoryId: 'cat_desserts', name: 'Tiramisu', price: 11, description: 'Espresso-soaked, mascarpone cream', imageUrl: '', available: false },
  ],
};

// Module-level state => shared by every component that calls useMenuStore().
const state = reactive(loadJSON(KEY, SEED));
watch(state, (v) => saveJSON(KEY, v), { deep: true });

export function useMenuStore() {
  return {
    state, // state.categories, state.items

    addCategory({ name, description }) {
      state.categories.push({ id: uid('cat'), name: name.trim(), description: (description || '').trim() });
    },
    updateCategory(id, { name, description }) {
      const c = state.categories.find((x) => x.id === id);
      if (c) Object.assign(c, { name: name.trim(), description: (description || '').trim() });
    },
    // Deleting a category also removes the items inside it.
    deleteCategory(id) {
      state.categories = state.categories.filter((c) => c.id !== id);
      state.items = state.items.filter((i) => i.categoryId !== id);
    },

    addItem(data) {
      state.items.push({ ...data, id: uid('itm'), price: Number(data.price) });
    },
    updateItem(id, data) {
      const i = state.items.find((x) => x.id === id);
      if (i) Object.assign(i, data, { price: Number(data.price) });
    },
    deleteItem(id) {
      state.items = state.items.filter((i) => i.id !== id);
    },
    toggleAvailability(id) {
      const i = state.items.find((x) => x.id === id);
      if (i) i.available = !i.available;
    },
  };
}
