<script setup lang="ts">
import Icon from './Icon.vue'
import { TONE_ICON, type Tone } from './tone'

withDefaults(defineProps<{ tone?: Tone; title: string; description?: string; closable?: boolean }>(), {
  tone: 'success',
})
defineEmits<{ close: [] }>()
</script>

<template>
  <div role="status" :class="['ds-toast', `ds-tone--${tone}`]">
    <Icon :name="TONE_ICON[tone]" :size="20" />
    <div class="ds-toast__body">
      <span class="ds-toast__title">{{ title }}</span>
      <span v-if="description" class="ds-toast__description">{{ description }}</span>
    </div>
    <button v-if="closable" type="button" class="ds-toast__close" aria-label="Close" @click="$emit('close')">
      <Icon name="x" :size="16" />
    </button>
  </div>
</template>
