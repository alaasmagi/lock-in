<script setup lang="ts">
import { computed } from 'vue'
import { PATHS } from '../../design-system/icons'
import { LOCKIN_PATHS } from '../lockin/lockinIcons'

export type IconName = keyof typeof PATHS | keyof typeof LOCKIN_PATHS

const props = withDefaults(defineProps<{ name: IconName; size?: number; label?: string; filled?: boolean }>(), {
  size: 24,
})

const paths = computed(() => ({ ...PATHS, ...LOCKIN_PATHS })[props.name])
</script>

<template>
  <svg
    :class="['ds-icon', { 'ds-spin': name === 'loader' }]"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="filled ? 'currentColor' : 'none'"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : true"
    v-html="paths"
  />
</template>
