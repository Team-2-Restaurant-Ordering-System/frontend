import QRCode from 'qrcode'

export const SEEDED_QR_TABLES = [
  { id: 1, table_number: 'T-01', name: 'Window Two-Top', zone: 'Main Dining', capacity: 2, qr_token: 'ROS-T01-MAIN', status: 'available' },
  { id: 2, table_number: 'T-02', name: 'Main Dining Center', zone: 'Main Dining', capacity: 4, qr_token: 'ROS-T02-MAIN', status: 'available' },
  { id: 3, table_number: 'T-03', name: 'Corner Booth', zone: 'Main Dining', capacity: 4, qr_token: 'ROS-T03-MAIN', status: 'available' },
  { id: 4, table_number: 'T-04', name: 'Family Table', zone: 'Main Dining', capacity: 6, qr_token: 'ROS-T04-MAIN', status: 'available' },
  { id: 5, table_number: 'T-05', name: 'Chef Counter View', zone: 'Main Dining', capacity: 4, qr_token: 'ROS-T05-MAIN', status: 'available' },
  { id: 6, table_number: 'T-08', name: 'Group Celebration', zone: 'Main Dining', capacity: 8, qr_token: 'ROS-T08-MAIN', status: 'available' },
  { id: 7, table_number: 'P-01', name: 'Garden Terrace 1', zone: 'Outdoor Patio', capacity: 2, qr_token: 'ROS-P01-PATIO', status: 'available' },
  { id: 8, table_number: 'P-02', name: 'Garden Terrace 2', zone: 'Outdoor Patio', capacity: 4, qr_token: 'ROS-P02-PATIO', status: 'available' },
  { id: 9, table_number: 'BAR-01', name: 'Espresso & Aperitif Bar', zone: 'Bar Lounge', capacity: 2, qr_token: 'ROS-B01-BAR', status: 'available' },
  { id: 10, table_number: 'BAR-03', name: 'Window High-Top', zone: 'Bar Lounge', capacity: 2, qr_token: 'ROS-B03-BAR', status: 'available' },
]

export function defaultBaseOrigin() {
  if (typeof window === 'undefined') return 'http://localhost:5173'
  return window.location.origin
}

export function buildTableScanUrl(qrToken, baseOrigin = defaultBaseOrigin()) {
  const token = String(qrToken || '').trim()
  const origin = String(baseOrigin || defaultBaseOrigin()).trim().replace(/\/+$/, '')
  return `${origin}/qr/${encodeURIComponent(token)}`
}

export async function generateQrSvgMarkup(text, size = 200) {
  return QRCode.toString(String(text || ''), {
    type: 'svg',
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#064E3B',
      light: '#FFFFFF',
    },
  })
}

export async function generateTableQrCardPngUrl(table, scanUrl) {
  const qrDataUrl = await QRCode.toDataURL(String(scanUrl), {
    width: 640,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#064E3B',
      light: '#FFFFFF',
    },
  })

  if (typeof document === 'undefined') return qrDataUrl

  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 920
  const ctx = canvas.getContext('2d')
  if (!ctx) return qrDataUrl

  // Crisp sage-white card background matching the RestaurantOS dashboard
  ctx.fillStyle = '#EAF3EC'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Clean white QR stage
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.roundRect(48, 48, 624, 624, 36)
  ctx.fill()

  const img = await new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = qrDataUrl
  })
  ctx.drawImage(img, 72, 72, 576, 576)

  const tableNum = table?.table_number || table?.code || 'Table'
  const tableName = table?.name || table?.zone || 'Dine-In Menu'
  const token = table?.qr_token || table?.qrCode || ''

  ctx.fillStyle = '#0F172A'
  ctx.textAlign = 'center'
  ctx.font = '700 44px system-ui, -apple-system, sans-serif'
  ctx.fillText(`TABLE ${tableNum}`, 360, 748)

  ctx.fillStyle = '#475569'
  ctx.font = '500 24px system-ui, -apple-system, sans-serif'
  ctx.fillText(tableName, 360, 792)

  ctx.fillStyle = '#64748B'
  ctx.font = '600 20px ui-monospace, SFMono-Regular, monospace'
  ctx.fillText(token, 360, 836)

  ctx.fillStyle = '#065F46'
  ctx.font = '600 18px system-ui, -apple-system, sans-serif'
  ctx.fillText('Scan with phone camera to view menu & order', 360, 878)

  return canvas.toDataURL('image/png')
}

export async function downloadTableQrPng(table, scanUrl) {
  const url = await generateTableQrCardPngUrl(table, scanUrl)
  const link = document.createElement('a')
  const slug = String(table?.table_number || table?.code || table?.qr_token || 'table')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
  link.href = url
  link.download = `qr-${slug}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
