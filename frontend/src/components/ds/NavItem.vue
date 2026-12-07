<script setup lang="ts">
import Icon, { type IconName } from './Icon.vue'

defineProps<{ icon: IconName; active?: boolean }>()
</script>

<template>
  <a class="ds-nav-item" :aria-current="active ? 'page' : undefined">
    <Icon :name="icon" :size="20" />
    <slot />
  </a>
</template>
