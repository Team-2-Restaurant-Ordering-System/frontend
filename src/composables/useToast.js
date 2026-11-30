import { ref } from 'vue'

// Shared toast message; rendered once by AdminLayout.
const message = ref('')
let timer

export function useToast() {
  return {
    message,
    show(text) {
      message.value = text
      clearTimeout(timer)
      timer = setTimeout(() => (message.value = ''), 2600)
    },
  }
}
