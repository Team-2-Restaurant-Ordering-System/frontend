import QRCode from 'qrcode'

export const SEEDED_QR_TABLES = [
  { id: 1, table_number: 'T1', name: 'Window Two-Top', zone: 'Main Dining Room', capacity: 2, qr_token: 'ROS-T01-MAIN', status: 'available' },
  { id: 2, table_number: 'T2', name: 'Center Booth', zone: 'Main Dining Room', capacity: 4, qr_token: 'ROS-T02-MAIN', status: 'available' },
  { id: 3, table_number: 'T3', name: 'Oak Four-Top', zone: 'Main Dining Room', capacity: 4, qr_token: 'ROS-T03-MAIN', status: 'available' },
]

export function normalizeTableLabel(tableOrCode) {
  const raw = typeof tableOrCode === 'string'
    ? tableOrCode
    : (tableOrCode?.table_number || tableOrCode?.code || '')
  const trimmed = String(raw || '').trim().toUpperCase()
  const match = trimmed.match(/^T-?0*([1-9]\d*)$/)
  if (match) return `T${match[1]}`
  return trimmed || 'TABLE'
}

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
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#111827',
      light: '#FFFFFF',
    },
  })
}

export async function generateTableQrCardPngUrl(table, scanUrl) {
  const qrDataUrl = await QRCode.toDataURL(String(scanUrl), {
    width: 640,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#111827',
      light: '#FFFFFF',
    },
  })

  if (typeof document === 'undefined') return qrDataUrl

  const canvas = document.createElement('canvas')
  canvas.width = 760
  canvas.height = 900
  const ctx = canvas.getContext('2d')
  if (!ctx) return qrDataUrl

  // Porcelain plaque surface inspired by tabletop QR stands
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = '#E5E7EB'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(20, 20, 720, 860, 36)
  ctx.stroke()

  const img = await new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = qrDataUrl
  })
  ctx.drawImage(img, 100, 72, 560, 560)

  const tableNum = normalizeTableLabel(table)

  ctx.fillStyle = '#111827'
  ctx.textAlign = 'center'
  ctx.font = '800 58px Georgia, "Times New Roman", serif'
  ctx.fillText(`TABLE ${tableNum}`, 380, 718)

  ctx.fillStyle = '#1D4D3E'
  ctx.font = '700 32px Georgia, "Times New Roman", serif'
  ctx.fillText('SCAN TO ORDER', 380, 782)

  ctx.fillStyle = '#6B7280'
  ctx.font = '500 18px ui-monospace, SFMono-Regular, monospace'
  ctx.fillText(table?.qr_token || table?.qrCode || '', 380, 838)

  return canvas.toDataURL('image/png')
}

export async function downloadTableQrPng(table, scanUrl) {
  const pngUrl = await generateTableQrCardPngUrl(table, scanUrl)
  const link = document.createElement('a')
  const code = normalizeTableLabel(table).replace(/[^a-zA-Z0-9_-]/g, '') || 'table'
  link.href = pngUrl
  link.download = `table-qr-${code}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
