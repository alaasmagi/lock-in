<script setup lang="ts">
import Icon, { type IconName } from './Icon.vue'

withDefaults(defineProps<{ icon: IconName; label: string; variant?: 'secondary' | 'ghost' }>(), { variant: 'ghost' })
</script>

<template>
  <button type="button" :aria-label="label" :class="['ds-icon-button', `ds-icon-button--${variant}`]">
    <Icon :name="icon" :size="20" />
  </button>
</template>
