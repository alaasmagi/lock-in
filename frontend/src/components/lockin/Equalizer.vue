<script setup lang="ts">
// Figma: the now-playing equalizer; bars while playing, a row of dots while paused.
const props = withDefaults(defineProps<{ playing: boolean; size?: 'sm' | 'md' }>(), { size: 'md' })
const BARS = { md: [14, 26, 18, 30, 10], sm: [10, 18, 12, 22, 7] }[props.size]
</script>

<template>
  <span :class="['equalizer', `equalizer--${size}`, { 'equalizer--playing': playing }]" aria-hidden="true">
    <span v-for="(height, index) in BARS" :key="index" :style="playing ? { height: `${height}px` } : undefined" />
  </span>
</template>

<style scoped>
.equalizer { display: flex; align-items: flex-end; gap: var(--space-1); height: 32px; }
.equalizer--sm { gap: 3px; height: 22px; }
.equalizer span { width: 5px; height: 4px; border-radius: var(--radius-full); background: var(--color-text-secondary); }
.equalizer--sm span { width: 4px; }
.equalizer--playing span { background: var(--color-accent-solid); }
</style>
