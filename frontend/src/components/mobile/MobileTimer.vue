<script setup lang="ts">
import { computed } from 'vue'
import { useCommand } from '../../composables/useCommand'
import { useConnectionStore } from '../../stores/connection'
import { useTimerStore } from '../../stores/timer'
import Button from '../ds/Button.vue'
import MiniPlayer from './MiniPlayer.vue'
import MobileHero from './MobileHero.vue'

const timer = useTimerStore()
const connection = useConnectionStore()
const run = useCommand()

const offline = computed(() => connection.status === 'reconnecting')
const toggle = computed(() =>
  timer.timer?.status === 'Running'
    ? { label: 'Pause', icon: 'pause' as const }
    : { label: timer.timer?.status === 'Paused' ? 'Resume' : 'Start', icon: 'play' as const },
)
</script>

<template>
  <MobileHero />
  <Button :icon="toggle.icon" full-width :disabled="offline" @click="run(timer.toggle)">{{ toggle.label }}</Button>
  <div class="m-timer__secondary">
    <Button variant="secondary" icon="skip-forward" :disabled="offline" @click="run(() => timer.command('skip'))">Skip</Button>
    <Button variant="secondary" icon="rotate-ccw" :disabled="offline" @click="run(() => timer.command('reset'))">Reset</Button>
  </div>
  <MiniPlayer />
</template>

<style scoped>
.m-timer__secondary { display: flex; gap: var(--space-3); }
.m-timer__secondary > * { flex: 1; }
</style>
