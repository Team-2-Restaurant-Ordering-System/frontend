<script setup>
import ModalDialog from './ModalDialog.vue'

defineProps({
  title: { type: String, default: 'Are you sure?' },
  message: { type: String, required: true },
  confirmLabel: { type: String, default: 'Delete' },
})
const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <ModalDialog :title="title" @close="emit('cancel')">
    <p class="text-sm text-slate-600">{{ message }}</p>
    <div class="mt-5 flex justify-end gap-2">
      <button
        type="button"
        class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        @click="emit('cancel')"
      >
        Cancel
      </button>
      <button
        type="button"
        class="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </button>
    </div>
  </ModalDialog>
</template>
