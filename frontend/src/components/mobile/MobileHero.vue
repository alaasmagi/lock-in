<script setup lang="ts">
import { computed } from 'vue'
import { useTimerView } from '../../composables/useTimerView'
import { useClockStore } from '../../stores/clock'
import { useConnectionStore } from '../../stores/connection'
import { useTasksStore } from '../../stores/tasks'
import { useTimerStore } from '../../stores/timer'
import { cycleSegments, heroTone, isBreak, readoutDetail, readoutLabel, sessionShortText, taskEyebrow } from '../../utils/boardText'
import Badge from '../ds/Badge.vue'
import RingTimer from '../lockin/RingTimer.vue'

const timerStore = useTimerStore()
const tasks = useTasksStore()
const clock = useClockStore()
const connection = useConnectionStore()
const view = useTimerView()

const timer = computed(() => timerStore.timer!)
const offline = computed(() => connection.status === 'reconnecting')
const tone = computed(() => heroTone(timer.value))
const activeTitle = computed(
  () => tasks.open.find((todo) => todo.id === timer.value.activeTodoId)?.title ?? 'Pick a task to lock in on',
)
</script>

<template>
  <section v-if="view" data-theme="dark" :class="['m-hero', `m-hero--${tone}`]" aria-label="Timer">
    <span class="m-hero__glow m-hero__glow--main" />
    <span class="m-hero__glow m-hero__glow--side" />
    <div class="m-hero__pills">
      <Badge :tone="isBreak(timer.phase) ? 'success' : 'accent'">{{ view.phaseLabel }}</Badge>
      <Badge v-if="offline" tone="warning">Offline</Badge>
      <Badge v-else-if="timer.status === 'Paused'" tone="warning">Paused</Badge>
    </div>
    <RingTimer :progress="view.progress" :tone="tone" :size="236">
      <span class="m-hero__label">{{ readoutLabel(timer) }}</span>
      <span class="m-hero__clock" role="timer">{{ view.display }}</span>
      <span class="m-hero__detail">{{ readoutDetail(timer, clock.offsetMs, !offline) }}</span>
    </RingTimer>
    <div class="m-hero__task">
      <span class="m-hero__eyebrow">{{ taskEyebrow(timer) }}</span>
      <h2 class="m-hero__title">{{ activeTitle }}</h2>
    </div>
    <div class="m-hero__sessions">
      <span v-for="(segment, index) in cycleSegments(timer)" :key="index" :class="['m-hero__segment', `m-hero__segment--${segment}`]" />
      <span class="m-hero__session-text">{{ sessionShortText(timer) }}</span>
    </div>
  </section>
</template>

<style scoped>
/* Figma: Client · Mobile / 02 and 05, Hero timer (portrait). Same dark-theme scope as the desktop hero. */
.m-hero { position: relative; display: flex; flex-direction: column; align-items: center; gap: var(--space-4); padding: var(--space-6) var(--space-5); overflow: hidden; isolation: isolate; background: var(--color-bg-canvas); border-radius: var(--radius-xl); color: var(--color-text-primary); text-align: center; --hero-color: var(--color-accent-solid); }
.m-hero--break { --hero-color: var(--color-status-success-solid); }
.m-hero--paused { --hero-color: var(--color-text-muted); }
.m-hero__glow { position: absolute; z-index: -1; border-radius: var(--radius-full); pointer-events: none; }
.m-hero__glow--main { top: -120px; left: -110px; width: 360px; height: 360px; background: color-mix(in srgb, var(--hero-color) 24%, transparent); filter: blur(110px); }
.m-hero--idle .m-hero__glow--main { background: color-mix(in srgb, var(--color-accent-solid) 16%, transparent); }
.m-hero--paused .m-hero__glow--main { background: color-mix(in srgb, var(--color-status-warning-solid) 14%, transparent); }
.m-hero__glow--side { right: -150px; bottom: -150px; width: 300px; height: 300px; background: color-mix(in srgb, var(--color-status-success-solid) 8%, transparent); filter: blur(100px); }
.m-hero__pills { display: flex; gap: var(--space-2); }
.m-hero__label { color: var(--hero-color); font-size: 12px; line-height: 14px; font-weight: 600; letter-spacing: 4px; text-transform: uppercase; }
.m-hero--idle .m-hero__label { color: var(--color-text-secondary); }
.m-hero--paused .m-hero__label { color: var(--color-status-warning-text); }
.m-hero__clock { font-size: 64px; line-height: 70px; font-weight: 600; letter-spacing: -2px; font-variant-numeric: tabular-nums; }
.m-hero--idle .m-hero__clock, .m-hero--paused .m-hero__clock { color: var(--color-text-secondary); }
.m-hero__detail { color: var(--color-text-secondary); font-size: 13px; line-height: 16px; }
.m-hero__task { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.m-hero__eyebrow { color: var(--color-text-muted); font-size: 11px; line-height: 13px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; }
.m-hero__title { font-size: 20px; line-height: 24px; font-weight: 600; overflow-wrap: anywhere; }
.m-hero__sessions { display: flex; align-items: center; gap: var(--space-1-5); }
.m-hero__segment { width: 36px; height: 5px; border-radius: var(--radius-full); background: color-mix(in srgb, var(--color-text-primary) 14%, transparent); }
.m-hero__segment--done { background: var(--hero-color); }
.m-hero__segment--current { background: color-mix(in srgb, var(--hero-color) 45%, transparent); }
.m-hero__session-text { color: var(--color-text-secondary); font-size: 12px; line-height: 14px; }
</style>
