<script setup>
defineProps({
  dialog: { type: Object, required: true },
})
const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <div class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title" @click.self="emit('cancel')">
    <div class="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl">
      <h2 id="confirm-dialog-title" class="text-base font-bold text-slate-900">{{ dialog.title }}</h2>
      <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ dialog.message }}</p>
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50" @click="emit('cancel')">Cancel</button>
        <button type="button" class="rounded-lg px-3.5 py-2 text-xs font-semibold text-white" :class="dialog.tone === 'rose' ? 'bg-rose-600 hover:bg-rose-700' : dialog.tone === 'amber' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-800 hover:bg-emerald-900'" @click="emit('confirm')">{{ dialog.confirmLabel }}</button>
      </div>
    </div>
  </div>
</template>