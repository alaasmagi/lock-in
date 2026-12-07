<script setup lang="ts">
import Icon, { type IconName } from './Icon.vue'

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    icon?: IconName
    fullWidth?: boolean
    loading?: boolean
    type?: 'button' | 'submit'
  }>(),
  { variant: 'primary', type: 'button' },
)
</script>

<template>
  <button
    :type="type"
    :class="['ds-button', `ds-button--${variant}`, { 'ds-button--full': fullWidth, 'ds-button--loading': loading }]"
    :aria-busy="loading || undefined"
    :aria-disabled="loading || undefined"
  >
    <span class="ds-button__content">
      <Icon v-if="icon" :name="icon" :size="18" />
      <slot />
    </span>
    <Icon v-if="loading" name="loader" :size="18" class="ds-button__spinner" />
  </button>
</template>
