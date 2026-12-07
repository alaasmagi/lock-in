<script setup lang="ts">
import { ref, watch } from 'vue'
import Icon from '../ds/Icon.vue'

const props = defineProps<{ volume: number; disabled?: boolean }>()
const emit = defineEmits<{ change: [volume: number] }>()

// Follows the drag locally and sends one command when the knob is released.
const level = ref(props.volume)
watch(
  () => props.volume,
  (volume) => (level.value = volume),
)
</script>

<template>
  <div class="volume">
    <Icon name="volume-2" :size="20" />
    <input
      v-model.number="level"
      class="volume__range"
      type="range"
      min="0"
      max="100"
      step="1"
      aria-label="Volume"
      :disabled="disabled"
      :style="{ '--level': `${level}%` }"
      @change="emit('change', level)"
    />
    <span class="volume__value">{{ level }}</span>
  </div>
</template>

<style scoped>
.volume { display: flex; flex: 1; align-items: center; gap: var(--space-3); min-width: 0; color: var(--color-text-secondary); }
.volume__value { min-width: 3ch; font-size: 14px; line-height: 20px; font-weight: 600; text-align: right; }
.volume__range { flex: 1; min-width: 0; height: 16px; margin: 0; background: transparent; appearance: none; cursor: pointer; }
.volume__range:disabled { cursor: not-allowed; }
.volume__range:focus-visible { outline: var(--border-thick) solid var(--color-focus-ring); outline-offset: 2px; border-radius: var(--radius-full); }
.volume__range::-webkit-slider-runnable-track { height: 6px; border-radius: var(--radius-full); background: linear-gradient(to right, var(--color-accent-solid) var(--level), var(--color-bg-sunken) var(--level)); }
.volume__range::-moz-range-track { height: 6px; border-radius: var(--radius-full); background: linear-gradient(to right, var(--color-accent-solid) var(--level), var(--color-bg-sunken) var(--level)); }
.volume__range::-webkit-slider-thumb { width: 16px; height: 16px; margin-top: -5px; border: var(--border-thick) solid var(--color-accent-solid); border-radius: var(--radius-full); background: var(--color-bg-surface); appearance: none; }
.volume__range::-moz-range-thumb { width: 12px; height: 12px; border: var(--border-thick) solid var(--color-accent-solid); border-radius: var(--radius-full); background: var(--color-bg-surface); }
</style>
