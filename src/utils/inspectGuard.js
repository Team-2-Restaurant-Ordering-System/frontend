const PRIVATE_LAN_RE = /^(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/

export function isLocalEnvironment(
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
  isDev = Boolean(import.meta.env?.DEV)
) {
  if (isDev) return true
  const host = String(hostname || '').trim().toLowerCase()
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    PRIVATE_LAN_RE.test(host)
  )
}

export function isBlockedInspectShortcut(event) {
  const key = String(event?.key || '').toLowerCase()
  const code = String(event?.code || '')

  // F12 opens DevTools
  if (key === 'f12' || code === 'F12') return true

  // Ctrl+Shift+I / J / C (Windows/Linux DevTools) or Cmd+Option+I / J / C (macOS DevTools)
  const devToolsMod = (event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey)
  if (devToolsMod && (key === 'i' || key === 'j' || key === 'c')) return true

  // Ctrl+U / Cmd+U / Cmd+Option+U (View Source)
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && key === 'u') return true

  return false
}

export function initInspectGuard({ forceProd = false, hostname } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}

  const local = !forceProd && isLocalEnvironment(hostname ?? window.location.hostname)
  if (local) return () => {}

  const onContextMenu = (event) => {
    const tag = String(event.target?.tagName || '').toLowerCase()
    if (tag === 'input' || tag === 'textarea') return
    event.preventDefault()
  }

  const onKeyDown = (event) => {
    if (isBlockedInspectShortcut(event)) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  const onDragStart = (event) => {
    if (String(event.target?.tagName || '').toLowerCase() === 'img') {
      event.preventDefault()
    }
  }

  document.addEventListener('contextmenu', onContextMenu)
  window.addEventListener('keydown', onKeyDown, true)
  document.addEventListener('dragstart', onDragStart)

  return () => {
    document.removeEventListener('contextmenu', onContextMenu)
    window.removeEventListener('keydown', onKeyDown, true)
    document.removeEventListener('dragstart', onDragStart)
  }
}
