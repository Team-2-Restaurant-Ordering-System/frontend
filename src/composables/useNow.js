import { onBeforeUnmount, ref } from 'vue'

/** Reactive "current time" in ms that refreshes every `ms` milliseconds. */
export function useNow(ms = 30000) {
  const now = ref(Date.now())
  const timer = setInterval(() => (now.value = Date.now()), ms)
  onBeforeUnmount(() => clearInterval(timer))
  return now
}
