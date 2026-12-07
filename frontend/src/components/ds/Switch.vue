<script setup lang="ts">
defineProps<{ label: string; disabled?: boolean }>()
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <label :class="['ds-choice', 'ds-switch', { 'ds-choice--disabled': disabled }]">
    <input v-model="model" type="checkbox" role="switch" class="ds-choice__input" :disabled="disabled" />
    <span class="ds-switch__track"><span class="ds-switch__thumb" /></span>
    {{ label }}
  </label>
</template>
