<script setup lang="ts">
import { useToastsStore } from '../../stores/toasts'
import Toast from '../ds/Toast.vue'

const toasts = useToastsStore()
</script>

<template>
  <div class="toast-host" aria-live="polite">
    <Toast
      v-for="toast in toasts.items"
      :key="toast.id"
      :tone="toast.tone"
      :title="toast.title"
      :description="toast.description"
      closable
      @close="toasts.dismiss(toast.id)"
    />
  </div>
</template>

<style scoped>
.toast-host { position: fixed; right: var(--space-12); bottom: var(--space-12); z-index: 10; display: flex; flex-direction: column; gap: var(--space-3); }
/* Decision u: on mobile the toasts sit above the tab bar, 16 px from the edges. */
@media (max-width: 1279px) {
  .toast-host { right: var(--space-4); bottom: calc(var(--space-24) + env(safe-area-inset-bottom)); left: var(--space-4); }
  .toast-host :deep(.ds-toast) { width: auto; max-width: none; }
}
</style>
