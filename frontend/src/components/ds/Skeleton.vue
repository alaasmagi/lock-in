<script setup lang="ts">
import { computed } from 'vue'

/** Design-system Skeleton: a decorative loading stub. Wrap a group in an element with role="status". */
const props = withDefaults(
  defineProps<{ shape?: 'line' | 'heading' | 'circle' | 'block' | 'button' | 'badge'; width?: number | string; height?: number | string }>(),
  { shape: 'line', width: undefined, height: undefined },
)

const px = (size: number | string | undefined) => (typeof size === 'number' ? `${size}px` : size)
const style = computed(() => ({ width: px(props.width), height: px(props.height) }))
</script>

<template>
  <span aria-hidden="true" :class="['ds-skeleton', `ds-skeleton--${shape}`]" :style="style" />
</template>
