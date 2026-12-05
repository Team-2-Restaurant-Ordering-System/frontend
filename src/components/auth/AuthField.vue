<script setup>
import { ref, useId } from 'vue'
import { Mail, Eye, EyeOff } from '@lucide/vue'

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
    <label :for="id" class="text-xs font-semibold text-slate-900">{{ label }}</label>
    <div class="mt-1.5 flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 focus-within:ring-2 focus-within:ring-[#1a3625]/30">
      <Mail v-if="type === 'email'" :size="15" class="text-slate-400" />
      <input
        :id="id"
        v-model="model"
        v-bind="$attrs"
        :type="type === 'password' && visible ? 'text' : type"
        required
        class="w-full bg-transparent py-3 text-sm outline-none"
      />
      <button v-if="type === 'password'" type="button" :aria-label="visible ? 'Hide password' : 'Show password'" class="text-slate-400" @click="visible = !visible">
        <Eye v-if="visible" :size="16" />
        <EyeOff v-else :size="16" />
      </button>
    </div>
  </div>
</template>
