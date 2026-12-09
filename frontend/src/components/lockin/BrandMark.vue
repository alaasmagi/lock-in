<script setup lang="ts">
// compact: the mobile top bar's 14 px wordmark. lg: the full LockIn / Logo (Privacy top bar).
withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg'; compact?: boolean }>(), { size: 'sm' })
</script>

<template>
  <span :class="['brand', `brand--${size}`, { 'brand--compact': compact }]">
    <span class="brand__mark" aria-hidden="true" />
    <span class="brand__wordmark">LockIn</span>
  </span>
</template>

<style scoped>
.brand { display: inline-flex; align-items: center; gap: var(--space-2-5); color: var(--color-text-primary); }
.brand--md { gap: var(--space-3); }
/* LockIn / Symbol: the brand SVG as a mask, so it takes the accent in light and dark mode. */
.brand__mark { width: 30px; height: 30px; background: var(--color-accent-solid); mask: url('../../assets/brand/symbol-accent.svg') center / contain no-repeat; }
.brand--md .brand__mark { width: 32px; height: 32px; }
.brand__wordmark { font-size: 18px; line-height: 24px; font-weight: 600; letter-spacing: -0.005em; }
.brand--compact .brand__wordmark { font-size: 14px; line-height: 20px; letter-spacing: 0; }
/* LockIn / Logo scaled to its height: symbol 100, wordmark 78, gap 14. 34 px on desktop, 30 px below 1280 px. */
.brand--lg { --brand-logo: 34px; gap: calc(var(--brand-logo) * 0.14); }
.brand--lg .brand__mark { width: var(--brand-logo); height: var(--brand-logo); }
.brand--lg .brand__wordmark { font-size: calc(var(--brand-logo) * 0.78); line-height: var(--brand-logo); letter-spacing: -0.02em; }
@media (max-width: 1279px) { .brand--lg { --brand-logo: 30px; } }
</style>
