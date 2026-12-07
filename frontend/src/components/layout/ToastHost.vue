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
</style>
