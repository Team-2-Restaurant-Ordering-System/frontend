export function extractOrdersList(response) {
  const payload = response?.data
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  return []
}

export function resolveOrderTableLabel(order) {
  const table = order?.session?.table
  if (table) {
    return (
      table.table_number ||
      table.code ||
      table.name ||
      table.number ||
      'Unassigned'
    )
  }
  if (order?.table) return order.table
  if (order?.order_type === 'takeaway') return 'Takeaway'
  if (order?.order_type === 'delivery') return 'Delivery'
  return 'Unassigned'
}

export function resolveOrderStation(order, mode = 'detailed') {
  const items = order?.items || []
  const types = items.map((entry) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    return String(menuItem?.item_type || menuItem?.itemType || '').toLowerCase()
  })
  const names = items.map((entry) => {
    const menuItem = entry.menuItem || entry.menu_item || entry
    return String(menuItem?.name || '').toLowerCase()
  })

  if (mode === 'compact') {
    const hasDrink =
      types.includes('drink') ||
      names.some((n) => /espresso|coffee|tea|juice|drink|cocktail|wine|beer|aperitif/.test(n))
    return hasDrink ? 'Bar' : 'Kitchen'
  }

  if (
    types.includes('drink') ||
    names.some((n) => /espresso|coffee|tea|juice|drink|cocktail|wine|beer|dessert|cake|tiramisu|fondant|tart/.test(n))
  ) {
    return 'Dessert & Bar'
  }
  if (names.some((n) => /salad|crudo|burrata|carpaccio|starter|appetizer|bruschetta/.test(n))) {
    return 'Garde Manger'
  }
  if (names.some((n) => /pasta|gnocchi|tagliatelle|risotto|ragu|spaghetti|noodle/.test(n))) {
    return 'Sauté & Pasta'
  }
  return 'Hot Line / Grill'
}

export function computeElapsedMinutes(fromIso, toIso = null) {
  if (!fromIso) return 0
  const start = new Date(fromIso).getTime()
  const end = toIso ? new Date(toIso).getTime() : Date.now()
  if (Number.isNaN(start) || Number.isNaN(end)) return 0
  return Math.max(0, Math.floor((end - start) / 60000))
}

export function formatElapsedClock(minutes) {
  const safe = Math.max(0, Number(minutes) || 0)
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`
}

export function resolveOrderCompletionAt(order) {
  const history = order?.statusHistories || order?.status_histories || []
  const match = [...history]
    .reverse()
    .find((entry) =>
      ['completed', 'cancelled'].includes(
        String(entry?.new_status || entry?.status || '').toLowerCase()
      )
    )
  return match?.created_at || match?.updated_at || order?.updated_at || order?.created_at || new Date().toISOString()
}
