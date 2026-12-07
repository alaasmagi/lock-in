<script setup lang="ts">
import { computed } from 'vue'
import { useCommand } from '../../composables/useCommand'
import { useTimerView } from '../../composables/useTimerView'
import { useClockStore } from '../../stores/clock'
import { useConnectionStore } from '../../stores/connection'
import { useTasksStore } from '../../stores/tasks'
import { useTimerStore } from '../../stores/timer'
import {
  cycleSegments,
  heroTone,
  isBreak,
  readoutDetail,
  readoutLabel,
  sessionText,
  taskEyebrow,
} from '../../utils/boardText'
import Badge from '../ds/Badge.vue'
import Button from '../ds/Button.vue'
import RingTimer from '../lockin/RingTimer.vue'

const timerStore = useTimerStore()
const tasks = useTasksStore()
const clock = useClockStore()
const connection = useConnectionStore()
const run = useCommand()
const view = useTimerView()

const timer = computed(() => timerStore.timer!)
const offline = computed(() => connection.status === 'reconnecting')
const tone = computed(() => heroTone(timer.value))
const activeTitle = computed(
  () => tasks.open.find((todo) => todo.id === timer.value.activeTodoId)?.title ?? 'Pick a task to lock in on',
)
const toggle = computed(() =>
  timer.value.status === 'Running'
    ? { label: 'Pause', icon: 'pause' as const }
    : { label: timer.value.status === 'Paused' ? 'Resume' : 'Start', icon: 'play' as const },
)
</script>

<template>
  <section v-if="view" data-theme="dark" :class="['hero', `hero--${tone}`]" aria-label="Timer">
    <span class="hero__glow hero__glow--main" />
    <span class="hero__glow hero__glow--side" />
    <RingTimer :progress="view.progress" :tone="tone">
      <span class="hero__label">{{ readoutLabel(timer) }}</span>
      <span class="hero__clock" role="timer">{{ view.display }}</span>
      <span class="hero__detail">{{ readoutDetail(timer, clock.offsetMs, !offline) }}</span>
    </RingTimer>
    <div class="hero__session">
      <div class="hero__pills">
        <Badge :tone="isBreak(timer.phase) ? 'success' : 'accent'">{{ view.phaseLabel }}</Badge>
        <Badge v-if="offline" tone="warning">Offline</Badge>
        <Badge v-else-if="timer.status === 'Paused'" tone="warning">Paused</Badge>
      </div>
      <span class="hero__eyebrow">{{ taskEyebrow(timer) }}</span>
      <h2 class="hero__task">{{ activeTitle }}</h2>
      <div class="hero__sessions">
        <span v-for="(segment, index) in cycleSegments(timer)" :key="index" :class="['hero__segment', `hero__segment--${segment}`]" />
        <span class="hero__session-text">{{ sessionText(timer) }}</span>
      </div>
      <div class="hero__controls">
        <Button :icon="toggle.icon" :disabled="offline" @click="run(timerStore.toggle)">{{ toggle.label }}</Button>
        <Button variant="secondary" icon="skip-forward" :disabled="offline" @click="run(() => timerStore.command('skip'))">
          Skip
        </Button>
        <Button variant="ghost" icon="rotate-ccw" :disabled="offline" @click="run(() => timerStore.command('reset'))">
          Reset
        </Button>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Figma: Client · Desktop / 02–07, Hero timer. The section uses the design system's dark theme. */
.hero { position: relative; display: flex; align-items: center; gap: var(--space-12); padding: var(--space-10) var(--space-12); overflow: hidden; isolation: isolate; background: var(--color-bg-canvas); border-radius: var(--radius-xl); color: var(--color-text-primary); --hero-color: var(--color-accent-solid); }
.hero--break { --hero-color: var(--color-status-success-solid); }
.hero--paused { --hero-color: var(--color-text-muted); }
.hero__glow { position: absolute; z-index: -1; border-radius: var(--radius-full); pointer-events: none; }
.hero__glow--main { top: -220px; left: -160px; width: 620px; height: 620px; background: color-mix(in srgb, var(--hero-color) 26%, transparent); filter: blur(170px); }
.hero--idle .hero__glow--main { background: color-mix(in srgb, var(--color-accent-solid) 16%, transparent); }
.hero--paused .hero__glow--main { background: color-mix(in srgb, var(--color-status-warning-solid) 14%, transparent); }
.hero__glow--side { top: 40px; left: 900px; width: 520px; height: 520px; background: color-mix(in srgb, var(--color-status-success-solid) 8%, transparent); filter: blur(150px); }
.hero__label { color: var(--hero-color); font-size: 14px; line-height: 17px; font-weight: 600; letter-spacing: 5px; text-transform: uppercase; }
.hero--idle .hero__label { color: var(--color-text-secondary); }
.hero--paused .hero__label { color: var(--color-status-warning-text); }
.hero__clock { font-size: 76px; line-height: 84px; font-weight: 600; letter-spacing: -2px; font-variant-numeric: tabular-nums; }
.hero--idle .hero__clock, .hero--paused .hero__clock { color: var(--color-text-secondary); }
.hero__detail, .hero__session-text { color: var(--color-text-secondary); font-size: 14px; line-height: 17px; }
.hero__session { display: flex; flex: 1; flex-direction: column; gap: 14px; min-width: 0; }
.hero__pills { display: flex; align-items: center; gap: var(--space-2); }
.hero__eyebrow { color: var(--color-text-muted); font-size: 13px; line-height: 16px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; }
.hero__task { font-size: 36px; line-height: 44px; font-weight: 600; letter-spacing: -0.5px; overflow-wrap: anywhere; }
.hero__sessions { display: flex; align-items: center; gap: var(--space-2); }
.hero__segment { width: 48px; height: 6px; border-radius: var(--radius-full); background: color-mix(in srgb, var(--color-text-primary) 14%, transparent); }
.hero__segment--done { background: var(--hero-color); }
.hero__segment--current { background: color-mix(in srgb, var(--hero-color) 45%, transparent); }
.hero__controls { display: flex; align-items: center; gap: var(--space-3); padding-top: var(--space-3); }
</style>
