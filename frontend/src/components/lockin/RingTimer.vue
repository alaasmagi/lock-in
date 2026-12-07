<script setup lang="ts">
import { computed } from 'vue'
import type { HeroTone } from '../../utils/boardText'

const props = defineProps<{ progress: number; tone: HeroTone }>()

// Figma: 280 px ring, inner radius 90 % (14 px stroke), 16 px knob with a 4 px outside stroke at the end of the elapsed arc.
const SIZE = 280
const STROKE = 14
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const dashOffset = computed(() => CIRCUMFERENCE * (1 - props.progress))
const knob = computed(() => {
  const angle = 2 * Math.PI * props.progress - Math.PI / 2
  return { x: SIZE / 2 + RADIUS * Math.cos(angle), y: SIZE / 2 + RADIUS * Math.sin(angle) }
})
</script>

<template>
  <div :class="['ring', `ring--${tone}`]">
    <svg :viewBox="`0 0 ${SIZE} ${SIZE}`" :width="SIZE" :height="SIZE" aria-hidden="true">
      <circle class="ring__track" :cx="SIZE / 2" :cy="SIZE / 2" :r="RADIUS" :stroke-width="STROKE" />
      <template v-if="tone !== 'idle'">
        <circle
          v-for="part in ['glow', 'progress']"
          :key="part"
          :class="`ring__${part}`"
          :cx="SIZE / 2"
          :cy="SIZE / 2"
          :r="RADIUS"
          :stroke-width="STROKE"
          :stroke-dasharray="CIRCUMFERENCE"
          :stroke-dashoffset="dashOffset"
        />
        <circle class="ring__knob" :cx="knob.x" :cy="knob.y" r="8" stroke-width="4" />
      </template>
    </svg>
    <div class="ring__readout"><slot /></div>
  </div>
</template>

<style scoped>
.ring { position: relative; flex-shrink: 0; width: 280px; height: 280px; --ring-color: var(--color-accent-solid); }
.ring--break { --ring-color: var(--color-status-success-solid); }
.ring--paused { --ring-color: var(--color-text-muted); }
.ring svg { display: block; overflow: visible; }
.ring circle { fill: none; }
.ring__track { stroke: color-mix(in srgb, var(--color-text-primary) 10%, transparent); }
.ring__progress, .ring__glow { stroke: var(--ring-color); transform: rotate(-90deg); transform-origin: center; }
.ring__glow { opacity: 0.5; filter: blur(12px); }
.ring__knob { fill: var(--color-text-primary); stroke: var(--ring-color); }
.ring__readout { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-1); }
</style>
