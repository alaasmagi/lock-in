<script setup lang="ts">
import { computed } from 'vue'
import type { HeroTone } from '../../utils/boardText'

const props = withDefaults(defineProps<{ progress: number; tone: HeroTone; size?: number }>(), { size: 280 })

// Figma: 280 px (desktop) or 236 px (mobile) ring with a 90 % inner radius, and a 16 / 14 px knob with a 4 px
// outside stroke at the end of the elapsed arc.
const STROKE = computed(() => props.size * 0.05)
const RADIUS = computed(() => (props.size - STROKE.value) / 2)
const CIRCUMFERENCE = computed(() => 2 * Math.PI * RADIUS.value)
const KNOB_RADIUS = computed(() => Math.round(props.size / 35))

const dashOffset = computed(() => CIRCUMFERENCE.value * (1 - props.progress))
const knob = computed(() => {
  const angle = 2 * Math.PI * props.progress - Math.PI / 2
  const center = props.size / 2
  return { x: center + RADIUS.value * Math.cos(angle), y: center + RADIUS.value * Math.sin(angle) }
})
</script>

<template>
  <div :class="['ring', `ring--${tone}`]" :style="{ width: `${size}px`, height: `${size}px` }">
    <svg :viewBox="`0 0 ${size} ${size}`" :width="size" :height="size" aria-hidden="true">
      <circle class="ring__track" :cx="size / 2" :cy="size / 2" :r="RADIUS" :stroke-width="STROKE" />
      <template v-if="tone !== 'idle'">
        <circle
          v-for="part in ['glow', 'progress']"
          :key="part"
          :class="`ring__${part}`"
          :cx="size / 2"
          :cy="size / 2"
          :r="RADIUS"
          :stroke-width="STROKE"
          :stroke-dasharray="CIRCUMFERENCE"
          :stroke-dashoffset="dashOffset"
        />
        <circle class="ring__knob" :cx="knob.x" :cy="knob.y" :r="KNOB_RADIUS" stroke-width="4" />
      </template>
    </svg>
    <div class="ring__readout"><slot /></div>
  </div>
</template>

<style scoped>
.ring { position: relative; flex-shrink: 0; --ring-color: var(--color-accent-solid); }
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
