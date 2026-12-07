<script setup lang="ts">
import Icon from '../ds/Icon.vue'

defineProps<{ title: string; selected: boolean; disabled?: boolean }>()
defineEmits<{ select: [] }>()
</script>

<template>
  <button
    type="button"
    :class="['source-row', { 'source-row--selected': selected }]"
    :aria-pressed="selected"
    :disabled="disabled"
    @click="$emit('select')"
  >
    <Icon name="radio" :size="20" />
    <span class="source-row__title">{{ title }}</span>
    <Icon v-if="selected" name="check" :size="20" />
  </button>
</template>

<style scoped>
.source-row { display: flex; align-items: center; gap: var(--space-3); width: 100%; padding: var(--space-3); border: var(--border-thin) solid var(--color-border-default); border-radius: var(--radius-md); background: transparent; color: var(--color-text-secondary); font: inherit; font-size: 16px; line-height: 24px; text-align: left; cursor: pointer; transition: background-color var(--motion-duration-fast) var(--motion-easing-standard); }
.source-row:hover:not(:disabled) { background: var(--color-bg-hover); }
.source-row:focus-visible { outline: var(--border-thick) solid var(--color-focus-ring); outline-offset: 2px; }
.source-row:disabled { cursor: not-allowed; }
.source-row__title { flex: 1; min-width: 0; color: var(--color-text-primary); }
.source-row--selected, .source-row--selected:hover:not(:disabled) { background: var(--color-accent-subtle); border-color: var(--color-accent-border); color: var(--color-accent-text); }
.source-row--selected .source-row__title { color: var(--color-accent-text); }
</style>
