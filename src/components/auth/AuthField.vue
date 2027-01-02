<script setup>
import { ref, useId } from 'vue'
import { Mail, Lock, Eye, EyeOff } from '@lucide/vue'

defineOptions({ inheritAttrs: false })
defineProps({
  label: { type: String, required: true },
  type: { type: String, default: 'text' },
})
const model = defineModel({ type: String })
const id = useId()
const visible = ref(false)
</script>

<template>
  <div>
    <label :for="id" class="block text-xs font-bold text-[#1D4D3E]">{{ label }}</label>
    <div class="mt-1.5 flex min-w-0 items-center gap-2.5 rounded-xl border border-[#DFD7C1] bg-white px-3.5 shadow-2xs transition focus-within:border-[#1D4D3E] focus-within:ring-2 focus-within:ring-[#F2C94C]/55">
      <Mail v-if="type === 'email'" :size="15" class="shrink-0 text-[#5A6B62]" />
      <Lock v-else-if="type === 'password'" :size="15" class="shrink-0 text-[#5A6B62]" />
      <input
        :id="id"
        v-model="model"
        v-bind="$attrs"
        :type="type === 'password' && visible ? 'text' : type"
        required
        class="min-w-0 w-full bg-transparent py-2.5 text-base font-medium text-[#1D4D3E] placeholder:text-[#8A948D] outline-none sm:text-sm"
      />
      <button
        v-if="type === 'password'"
        type="button"
        :aria-label="visible ? 'Hide password' : 'Show password'"
        class="shrink-0 text-[#5A6B62] transition hover:text-[#1D4D3E]"
        @click="visible = !visible"
      >
        <Eye v-if="visible" :size="16" />
        <EyeOff v-else :size="16" />
      </button>
    </div>
  </div>
</template>
