<script setup lang="ts">
import Icon from './Icon.vue'
import { TONE_ICON, type Tone } from './tone'

withDefaults(defineProps<{ tone?: Tone; title?: string }>(), { tone: 'info' })
</script>

<template>
  <div :role="tone === 'danger' ? 'alert' : 'status'" :class="['ds-alert', `ds-tone--${tone}`]">
    <Icon :name="TONE_ICON[tone]" :size="20" />
    <div class="ds-alert__body">
      <span v-if="title" class="ds-alert__title">{{ title }}</span>
      <span class="ds-alert__message"><slot /></span>
    </div>
  </div>
</template>
