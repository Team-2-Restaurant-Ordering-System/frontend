import { computed, ref } from 'vue'

export const ZONES = [
  'Main Dining Room',
  'Patio & Veranda',
  'Bar & High-Tops',
  'Private Dining'
]

export const TABLE_STATUSES = [
  'Available',
  'Occupied',
  'Reserved',
  'Cleaning',
  'Out of Service'
]

export const TABLE_SHAPES = [
  'Square',
  'Round',
  'Booth',
  'High-Top',
  'Banquet'
]

export const SERVERS = [
  'Elena Rostova',
  'Julian Mercer',
  'Sofia Chen',
  'Liam O’Connor',
  'Maya Patel'
]

const tables = ref([
  {
    id: 'tbl-1',
    code: 'T-01',
    name: 'Window Two-Top',
    zone: 'Main Dining Room',
    capacity: 2,
    shape: 'Square',
    status: 'Available',
    qrCode: 'ROS-T01-MAIN',
    notes: 'Near front window, quiet corner'
  },
  {
    id: 'tbl-2',
    code: 'T-02',
    name: 'Center Booth',
    zone: 'Main Dining Room',
    capacity: 4,
    shape: 'Booth',
    status: 'Occupied',
    qrCode: 'ROS-T02-MAIN',
    notes: 'Plush leather booth'
  },
  {
    id: 'tbl-3',
    code: 'T-03',
    name: 'Oak Four-Top',
    zone: 'Main Dining Room',
    capacity: 4,
    shape: 'Square',
    status: 'Reserved',
    qrCode: 'ROS-T03-MAIN',
    notes: 'Reserved for 1:15 PM (VIP)'
  },
  {
    id: 'tbl-4',
    code: 'T-04',
    name: 'Chef View Table',
    zone: 'Main Dining Room',
    capacity: 2,
    shape: 'Round',
    status: 'Occupied',
    qrCode: 'ROS-T04-MAIN',
    notes: 'Direct view of open kitchen pass'
  },
  {
    id: 'tbl-5',
    code: 'T-05',
    name: 'Family Round',
    zone: 'Main Dining Room',
    capacity: 6,
    shape: 'Round',
    status: 'Cleaning',
    qrCode: 'ROS-T05-MAIN',
    notes: 'Bussing in progress'
  },
  {
    id: 'tbl-6',
    code: 'T-08',
    name: 'Grand Banquet',
    zone: 'Main Dining Room',
    capacity: 8,
    shape: 'Banquet',
    status: 'Available',
    qrCode: 'ROS-T08-MAIN',
    notes: 'Expandable for tasting menus'
  },
  {
    id: 'tbl-7',
    code: 'P-01',
    name: 'Garden Pergola',
    zone: 'Patio & Veranda',
    capacity: 4,
    shape: 'Round',
    status: 'Occupied',
    qrCode: 'ROS-P01-PATIO',
    notes: 'Shaded patio seating with heater'
  },
  {
    id: 'tbl-8',
    code: 'P-02',
    name: 'Veranda Corner',
    zone: 'Patio & Veranda',
    capacity: 4,
    shape: 'Square',
    status: 'Available',
    qrCode: 'ROS-P02-PATIO',
    notes: 'Pet-friendly outdoor table'
  },
  {
    id: 'tbl-9',
    code: 'P-03',
    name: 'Courtyard Lounge',
    zone: 'Patio & Veranda',
    capacity: 6,
    shape: 'Booth',
    status: 'Reserved',
    qrCode: 'ROS-P03-PATIO',
    notes: 'Reservation: Alvarez party at 1:30 PM'
  },
  {
    id: 'tbl-10',
    code: 'BAR-01',
    name: 'Bar High-Top A',
    zone: 'Bar & High-Tops',
    capacity: 2,
    shape: 'High-Top',
    status: 'Available',
    qrCode: 'ROS-B01-BAR',
    notes: 'Quick service cocktail seating'
  },
  {
    id: 'tbl-11',
    code: 'BAR-03',
    name: 'Lounge High-Top C',
    zone: 'Bar & High-Tops',
    capacity: 4,
    shape: 'High-Top',
    status: 'Occupied',
    qrCode: 'ROS-B03-BAR',
    notes: 'Near espresso & cocktail bar'
  },
  {
    id: 'tbl-12',
    code: 'PRV-01',
    name: 'The Cellar Room',
    zone: 'Private Dining',
    capacity: 10,
    shape: 'Banquet',
    status: 'Out of Service',
    qrCode: 'ROS-PRV01-VIP',
    notes: 'AV setup maintenance until 5:00 PM'
  }
])

const activeSessions = ref([
  {
    id: '#SES-2041',
    tableId: 'tbl-2',
    tableCode: 'T-02',
    zone: 'Main Dining Room',
    guestName: 'Carter Party',
    guests: 4,
    server: 'Elena Rostova',
    startedAt: '12:14 PM',
    elapsedMinutes: 44,
    status: 'Dining',
    notes: 'Nut allergy for seat #3. Sparkling water on arrival.',
    orders: [
      {
        id: '#ORD-1094',
        time: '12:19 PM',
        status: 'Served',
        items: [
          { name: 'Pan-Seared Chilean Sea Bass', qty: 2, price: 34.5 },
          { name: 'Prime Ribeye Steak (10oz)', qty: 1, price: 38.0 },
          { name: 'Heirloom Burrata & Peach Salad', qty: 2, price: 18.5 }
        ]
      }
    ]
  },
  {
    id: '#SES-2042',
    tableId: 'tbl-4',
    tableCode: 'T-04',
    zone: 'Main Dining Room',
    guestName: 'Walk-in Party',
    guests: 2,
    server: 'Julian Mercer',
    startedAt: '12:32 PM',
    elapsedMinutes: 26,
    status: 'Ordering',
    notes: 'Celebrating anniversary',
    orders: [
      {
        id: '#ORD-1092',
        time: '12:37 PM',
        status: 'In Kitchen',
        items: [
          { name: 'Handmade Truffle Tagliatelle', qty: 2, price: 26.0 },
          { name: 'Heirloom Burrata & Peach Salad', qty: 1, price: 18.5 }
        ]
      }
    ]
  },
  {
    id: '#SES-2043',
    tableId: 'tbl-7',
    tableCode: 'P-01',
    zone: 'Patio & Veranda',
    guestName: 'Nguyen Party',
    guests: 3,
    server: 'Sofia Chen',
    startedAt: '12:48 PM',
    elapsedMinutes: 10,
    status: 'Ordering',
    notes: 'Prefer dishes brought out together',
    orders: [
      {
        id: '#ORD-1095',
        time: '12:51 PM',
        status: 'Pending',
        items: [
          { name: 'Wood-Fired Margherita Pizza', qty: 2, price: 21.0 },
          { name: 'Smoked Rosemary Old Fashioned', qty: 2, price: 14.0 }
        ]
      }
    ]
  },
  {
    id: '#SES-2040',
    tableId: 'tbl-11',
    tableCode: 'BAR-03',
    zone: 'Bar & High-Tops',
    guestName: 'Walk-in Guest',
    guests: 2,
    server: 'Liam O’Connor',
    startedAt: '12:02 PM',
    elapsedMinutes: 56,
    status: 'Bill Requested',
    notes: 'Split check requested (2 cards)',
    orders: [
      {
        id: '#ORD-1090',
        time: '12:08 PM',
        status: 'Served',
        items: [
          { name: 'Smoked Rosemary Old Fashioned', qty: 2, price: 14.0 },
          { name: 'Artisanal Charcuterie Board', qty: 1, price: 26.0 }
        ]
      }
    ]
  }
])

const sessionHistory = ref([
  {
    id: '#SES-2039',
    tableCode: 'T-08',
    zone: 'Main Dining Room',
    guestName: 'Sterling Corporate Lunch',
    guests: 6,
    server: 'Elena Rostova',
    date: 'Today',
    startedAt: '11:05 AM',
    endedAt: '12:01 PM',
    durationMinutes: 56,
    status: 'Settled',
    paymentMethod: 'Corporate Card',
    subtotal: 512.0,
    tax: 40.96,
    tip: 92.0,
    total: 644.96,
    notes: 'Chef tasting course x6',
    orders: [
      {
        id: '#ORD-1088',
        time: '11:12 AM',
        status: 'Served',
        items: [
          { name: 'Chef Tasting Course', qty: 6, price: 78.0 },
          { name: 'San Pellegrino 750ml', qty: 4, price: 11.0 }
        ]
      }
    ]
  },
  {
    id: '#SES-2038',
    tableCode: 'T-05',
    zone: 'Main Dining Room',
    guestName: 'Bennett Family',
    guests: 5,
    server: 'Maya Patel',
    date: 'Today',
    startedAt: '11:15 AM',
    endedAt: '12:08 PM',
    durationMinutes: 53,
    status: 'Settled',
    paymentMethod: 'Visa •••• 4821',
    subtotal: 168.5,
    tax: 13.48,
    tip: 30.0,
    total: 211.98,
    notes: 'High chair provided',
    orders: [
      {
        id: '#ORD-1086',
        time: '11:22 AM',
        status: 'Served',
        items: [
          { name: 'Wood-Fired Margherita Pizza', qty: 2, price: 21.0 },
          { name: 'Handmade Truffle Tagliatelle', qty: 2, price: 26.0 },
          { name: 'Prime Ribeye Steak (10oz)', qty: 1, price: 38.0 },
          { name: 'Heirloom Burrata & Peach Salad', qty: 2, price: 18.25 }
        ]
      }
    ]
  },
  {
    id: '#SES-2037',
    tableCode: 'P-02',
    zone: 'Patio & Veranda',
    guestName: 'Kim & Park',
    guests: 2,
    server: 'Sofia Chen',
    date: 'Today',
    startedAt: '11:00 AM',
    endedAt: '11:42 AM',
    durationMinutes: 42,
    status: 'Settled',
    paymentMethod: 'Apple Pay',
    subtotal: 71.0,
    tax: 5.68,
    tip: 14.0,
    total: 90.68,
    notes: '',
    orders: [
      {
        id: '#ORD-1084',
        time: '11:06 AM',
        status: 'Served',
        items: [
          { name: 'Pan-Seared Chilean Sea Bass', qty: 1, price: 34.5 },
          { name: 'Heirloom Burrata & Peach Salad', qty: 1, price: 18.5 },
          { name: 'Sparkling Lemonade', qty: 2, price: 9.0 }
        ]
      }
    ]
  },
  {
    id: '#SES-2036',
    tableCode: 'BAR-01',
    zone: 'Bar & High-Tops',
    guestName: 'Walk-in Guest',
    guests: 1,
    server: 'Liam O’Connor',
    date: 'Today',
    startedAt: '10:45 AM',
    endedAt: '10:52 AM',
    durationMinutes: 7,
    status: 'Cancelled',
    paymentMethod: 'N/A',
    subtotal: 0,
    tax: 0,
    tip: 0,
    total: 0,
    notes: 'Guest moved to Patio before ordering',
    orders: []
  },
  {
    id: '#SES-2035',
    tableCode: 'T-01',
    zone: 'Main Dining Room',
    guestName: 'Dr. Rivera',
    guests: 2,
    server: 'Julian Mercer',
    date: 'Yesterday',
    startedAt: '07:45 PM',
    endedAt: '08:55 PM',
    durationMinutes: 70,
    status: 'Settled',
    paymentMethod: 'Mastercard •••• 9012',
    subtotal: 124.0,
    tax: 9.92,
    tip: 24.0,
    total: 157.92,
    notes: 'Quiet corner requested',
    orders: [
      {
        id: '#ORD-1079',
        time: '07:53 PM',
        status: 'Served',
        items: [
          { name: 'Prime Ribeye Steak (10oz)', qty: 2, price: 38.0 },
          { name: 'Smoked Rosemary Old Fashioned', qty: 2, price: 14.0 },
          { name: 'Tiramisu Classico', qty: 2, price: 10.0 }
        ]
      }
    ]
  }
])

let nextTableNum = 13
let nextSessionNum = 2044

export function calculateSessionSubtotal(session) {
  if (!session?.orders) return 0
  return session.orders.reduce((sum, order) => {
    const orderTotal = order.items.reduce((acc, item) => acc + item.price * item.qty, 0)
    return sum + orderTotal
  }, 0)
}

export function useTablesAndSessions() {
  const tableStats = computed(() => {
    const total = tables.value.length
    const available = tables.value.filter((t) => t.status === 'Available').length
    const occupied = tables.value.filter((t) => t.status === 'Occupied').length
    const reserved = tables.value.filter((t) => t.status === 'Reserved').length
    const cleaning = tables.value.filter((t) => t.status === 'Cleaning').length
    const totalSeats = tables.value.reduce((acc, t) => acc + Number(t.capacity || 0), 0)
    return { total, available, occupied, reserved, cleaning, totalSeats }
  })

  const sessionStats = computed(() => {
    const activeCount = activeSessions.value.length
    const seatedGuests = activeSessions.value.reduce((acc, s) => acc + Number(s.guests || 0), 0)
    const avgDuration = activeCount
      ? Math.round(activeSessions.value.reduce((acc, s) => acc + s.elapsedMinutes, 0) / activeCount)
      : 0
    const activeRevenue = activeSessions.value.reduce(
      (acc, s) => acc + calculateSessionSubtotal(s) * 1.08,
      0
    )
    const todaySettledRevenue = sessionHistory.value
      .filter((s) => s.date === 'Today' && s.status === 'Settled')
      .reduce((acc, s) => acc + s.total, 0)

    return { activeCount, seatedGuests, avgDuration, activeRevenue, todaySettledRevenue }
  })

  function getSessionForTable(tableId) {
    return activeSessions.value.find((s) => s.tableId === tableId) || null
  }

  function addTable(payload) {
    const id = `tbl-${nextTableNum++}`
    const code = payload.code.trim().toUpperCase()
    const newTable = {
      id,
      code,
      name: payload.name.trim() || `Table ${code}`,
      zone: payload.zone,
      capacity: Number(payload.capacity),
      shape: payload.shape,
      status: payload.status || 'Available',
      qrCode: `ROS-${code.replace(/[^A-Z0-9]/g, '')}`,
      notes: payload.notes?.trim() || ''
    }
    tables.value.push(newTable)
    return newTable
  }

  function updateTable(id, payload) {
    const idx = tables.value.findIndex((t) => t.id === id)
    if (idx === -1) return null
    const updatedCode = payload.code.trim().toUpperCase()
    tables.value[idx] = {
      ...tables.value[idx],
      code: updatedCode,
      name: payload.name.trim() || `Table ${updatedCode}`,
      zone: payload.zone,
      capacity: Number(payload.capacity),
      shape: payload.shape,
      status: payload.status,
      notes: payload.notes?.trim() || ''
    }

    // Keep linked active session metadata synced if table code or zone changed
    const linkedSession = activeSessions.value.find((s) => s.tableId === id)
    if (linkedSession) {
      linkedSession.tableCode = updatedCode
      linkedSession.zone = payload.zone
    }

    return tables.value[idx]
  }

  function deleteTable(id) {
    tables.value = tables.value.filter((t) => t.id !== id)
  }

  function updateTableStatus(id, status) {
    const table = tables.value.find((t) => t.id === id)
    if (table) {
      table.status = status
    }
  }

  function startSession({ tableId, guestName, guests, server, notes }) {
    const table = tables.value.find((t) => t.id === tableId)
    if (!table) return null

    const now = new Date()
    const startedAt = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const session = {
      id: `#SES-${nextSessionNum++}`,
      tableId: table.id,
      tableCode: table.code,
      zone: table.zone,
      guestName: guestName?.trim() || 'Walk-in Party',
      guests: Number(guests) || 2,
      server: server || SERVERS[0],
      startedAt,
      elapsedMinutes: 1,
      status: 'Ordering',
      notes: notes?.trim() || '',
      orders: []
    }

    activeSessions.value.unshift(session)
    table.status = 'Occupied'
    return session
  }

  function updateSessionStatus(sessionId, status) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    if (session) {
      session.status = status
    }
  }

  function updateSessionDetails(sessionId, { guestName, guests, server, notes }) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    if (!session) return
    if (guestName !== undefined) session.guestName = guestName.trim() || 'Walk-in Party'
    if (guests !== undefined) session.guests = Number(guests)
    if (server !== undefined) session.server = server
    if (notes !== undefined) session.notes = notes.trim()
  }

  function transferSessionTable(sessionId, newTableId) {
    const session = activeSessions.value.find((s) => s.id === sessionId)
    const targetTable = tables.value.find((t) => t.id === newTableId)
    if (!session || !targetTable) return

    const oldTable = tables.value.find((t) => t.id === session.tableId)
    if (oldTable) {
      oldTable.status = 'Cleaning'
    }

    targetTable.status = 'Occupied'
    session.tableId = targetTable.id
    session.tableCode = targetTable.code
    session.zone = targetTable.zone
  }

  function settleSession(sessionId, { paymentMethod = 'Visa •••• 4242', tip = 0, postTableStatus = 'Cleaning' } = {}) {
    const idx = activeSessions.value.findIndex((s) => s.id === sessionId)
    if (idx === -1) return null

    const session = activeSessions.value[idx]
    const subtotal = calculateSessionSubtotal(session)
    const tax = Number((subtotal * 0.08).toFixed(2))
    const tipAmount = Number(tip) || 0
    const total = Number((subtotal + tax + tipAmount).toFixed(2))
    const endedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    const archived = {
      id: session.id,
      tableCode: session.tableCode,
      zone: session.zone,
      guestName: session.guestName,
      guests: session.guests,
      server: session.server,
      date: 'Today',
      startedAt: session.startedAt,
      endedAt,
      durationMinutes: session.elapsedMinutes,
      status: 'Settled',
      paymentMethod,
      subtotal,
      tax,
      tip: tipAmount,
      total,
      notes: session.notes,
      orders: session.orders
    }

    sessionHistory.value.unshift(archived)
    activeSessions.value.splice(idx, 1)

    const table = tables.value.find((t) => t.id === session.tableId)
    if (table) {
      table.status = postTableStatus
    }

    return archived
  }

  function cancelSession(sessionId, reason = 'Cancelled by floor manager') {
    const idx = activeSessions.value.findIndex((s) => s.id === sessionId)
    if (idx === -1) return null

    const session = activeSessions.value[idx]
    const endedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    const archived = {
      id: session.id,
      tableCode: session.tableCode,
      zone: session.zone,
      guestName: session.guestName,
      guests: session.guests,
      server: session.server,
      date: 'Today',
      startedAt: session.startedAt,
      endedAt,
      durationMinutes: session.elapsedMinutes,
      status: 'Cancelled',
      paymentMethod: 'N/A',
      subtotal: 0,
      tax: 0,
      tip: 0,
      total: 0,
      notes: reason || session.notes,
      orders: session.orders
    }

    sessionHistory.value.unshift(archived)
    activeSessions.value.splice(idx, 1)

    const table = tables.value.find((t) => t.id === session.tableId)
    if (table) {
      table.status = 'Available'
    }

    return archived
  }

  return {
    tables,
    activeSessions,
    sessionHistory,
    tableStats,
    sessionStats,
    getSessionForTable,
    addTable,
    updateTable,
    deleteTable,
    updateTableStatus,
    startSession,
    updateSessionStatus,
    updateSessionDetails,
    transferSessionTable,
    settleSession,
    cancelSession
  }
}
