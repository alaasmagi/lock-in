<script setup lang="ts">
import Icon from './Icon.vue'

defineProps<{ label?: string; disabled?: boolean }>()
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <label :class="['ds-choice', 'ds-checkbox', { 'ds-choice--disabled': disabled }]">
    <input v-model="model" type="checkbox" class="ds-choice__input" :disabled="disabled" />
    <span class="ds-choice__box"><Icon name="check" :size="16" /></span>
    <slot>{{ label }}</slot>
  </label>
</template>
