<script setup lang="ts">
import Icon from '../ds/Icon.vue'

// compact: the mobile top bar's 14 px wordmark.
withDefaults(defineProps<{ size?: 'sm' | 'md'; compact?: boolean }>(), { size: 'sm' })
</script>

<template>
  <span :class="['brand', `brand--${size}`, { 'brand--compact': compact }]">
    <span class="brand__mark"><Icon name="lock" :size="size === 'md' ? 19 : 18" /></span>
    <span class="brand__wordmark">LockIn</span>
  </span>
</template>

<style scoped>
.brand { display: inline-flex; align-items: center; gap: var(--space-2-5); color: var(--color-text-primary); }
.brand--md { gap: var(--space-3); }
.brand__mark { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: var(--radius-sm); background: var(--color-accent-solid); color: var(--color-text-on-accent); }
.brand--md .brand__mark { width: 32px; height: 32px; }
.brand__wordmark { font-size: 18px; line-height: 24px; font-weight: 600; letter-spacing: -0.005em; }
.brand--compact .brand__wordmark { font-size: 14px; line-height: 20px; letter-spacing: 0; }
</style>
