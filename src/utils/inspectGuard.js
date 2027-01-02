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
  if (key === 'f12' || code === 'F12' || event?.keyCode === 123) return true

  // Keyboard context-menu shortcuts (Shift+F10 or ContextMenu key)
  if ((event?.shiftKey && (key === 'f10' || code === 'F10')) || key === 'contextmenu' || code === 'ContextMenu') {
    return true
  }

  // Ctrl+Shift+I / J / C / K (Windows/Linux DevTools) or Cmd+Option+I / J / C / K / U (macOS DevTools)
  const devToolsMod = (event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey)
  if (
    devToolsMod &&
    (key === 'i' || key === 'j' || key === 'c' || key === 'k' || code === 'KeyI' || code === 'KeyJ' || code === 'KeyC' || code === 'KeyK')
  ) {
    return true
  }
  if (event.metaKey && event.altKey && (key === 'u' || code === 'KeyU')) return true

  // Ctrl+U / Cmd+U (View Source) and Ctrl+S / Cmd+S (Save Page As)
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey) {
    if (key === 'u' || code === 'KeyU' || key === 's' || code === 'KeyS') return true
  }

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
    event.stopPropagation()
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

  window.addEventListener('contextmenu', onContextMenu, true)
  document.addEventListener('contextmenu', onContextMenu, true)
  window.addEventListener('keydown', onKeyDown, true)
  document.addEventListener('keydown', onKeyDown, true)
  document.addEventListener('dragstart', onDragStart, true)

  return () => {
    window.removeEventListener('contextmenu', onContextMenu, true)
    document.removeEventListener('contextmenu', onContextMenu, true)
    window.removeEventListener('keydown', onKeyDown, true)
    document.removeEventListener('keydown', onKeyDown, true)
    document.removeEventListener('dragstart', onDragStart, true)
  }
}
