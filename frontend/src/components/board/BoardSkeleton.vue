<script setup lang="ts">
import RingTimer from '../lockin/RingTimer.vue'
import Skeleton from '../ds/Skeleton.vue'

/** Board until GET /api/v1/state has loaded: the cards' geometry with design-system Skeletons in place of the data. */
defineProps<{ view: 'desktop' | 'timer' | 'tasks' | 'music' }>()

const ROWS = 3
</script>

<template>
  <div role="status" aria-busy="true" class="board-skeleton">
    <span class="ds-visually-hidden">Loading your board…</span>

    <template v-if="view === 'desktop'">
      <section data-theme="dark" class="sk-hero">
        <RingTimer :progress="0" tone="idle">
          <Skeleton :width="96" :height="14" />
          <Skeleton shape="heading" :width="180" :height="64" />
          <Skeleton :width="140" :height="14" />
        </RingTimer>
        <div class="sk-hero__session">
          <Skeleton shape="badge" :width="72" />
          <Skeleton :width="120" :height="13" />
          <Skeleton shape="heading" :width="320" :height="36" />
          <div class="sk-row">
            <Skeleton v-for="n in 4" :key="n" :width="48" :height="6" />
            <Skeleton :width="100" :height="14" />
          </div>
          <div class="sk-row sk-hero__controls">
            <Skeleton shape="button" :width="112" />
            <Skeleton shape="button" :width="96" />
            <Skeleton shape="button" :width="96" />
          </div>
        </div>
      </section>
      <div class="sk-content">
        <section class="app-card sk-tasks">
          <header class="sk-row">
            <h2 class="ds-h3">Tasks</h2>
            <Skeleton shape="badge" />
          </header>
          <Skeleton shape="block" :height="44" />
          <div class="sk-list">
            <Skeleton v-for="n in ROWS" :key="n" shape="block" :height="56" />
          </div>
        </section>
        <section class="app-card sk-music">
          <div class="sk-row sk-music__now">
            <Skeleton shape="block" :width="72" :height="72" />
            <div class="sk-text">
              <Skeleton :width="80" :height="10" />
              <Skeleton shape="heading" :width="180" />
              <Skeleton :width="140" />
            </div>
          </div>
          <div class="sk-row sk-music__player">
            <Skeleton shape="circle" :width="44" :height="44" />
            <Skeleton class="sk-grow" />
          </div>
          <span class="ds-label-sm app-caption">Stations</span>
          <div class="sk-list">
            <Skeleton v-for="n in ROWS" :key="n" shape="block" :height="50" />
          </div>
        </section>
      </div>
    </template>

    <template v-else-if="view === 'timer'">
      <section data-theme="dark" class="sk-m-hero">
        <Skeleton shape="badge" :width="72" />
        <RingTimer :progress="0" tone="idle" :size="236">
          <Skeleton :width="80" :height="12" />
          <Skeleton shape="heading" :width="150" :height="56" />
          <Skeleton :width="120" :height="13" />
        </RingTimer>
        <Skeleton :width="100" :height="11" />
        <Skeleton shape="heading" :width="200" :height="24" />
        <div class="sk-row">
          <Skeleton v-for="n in 4" :key="n" :width="36" :height="5" />
          <Skeleton :width="72" :height="12" />
        </div>
      </section>
      <Skeleton shape="button" width="100%" />
      <div class="sk-row sk-m-timer__secondary">
        <Skeleton shape="button" />
        <Skeleton shape="button" />
      </div>
      <Skeleton shape="block" :height="70" />
    </template>

    <template v-else-if="view === 'tasks'">
      <header class="sk-row">
        <h1 class="ds-h1">Tasks</h1>
        <Skeleton shape="badge" />
      </header>
      <Skeleton shape="block" :height="44" />
      <div class="sk-list">
        <Skeleton v-for="n in ROWS" :key="n" shape="block" :height="56" />
      </div>
    </template>

    <template v-else>
      <header class="sk-row">
        <h1 class="ds-h1">Music</h1>
      </header>
      <Skeleton shape="block" :height="96" class="sk-m-music__now" />
      <div class="sk-list">
        <Skeleton v-for="n in ROWS" :key="n" shape="block" :height="50" />
      </div>
      <Skeleton shape="block" :height="160" />
    </template>
  </div>
</template>

<style scoped>
/* Same containers, gaps and sizes as HeroTimer, TasksCard, MusicCard and the mobile tabs. */
.board-skeleton { display: flex; flex-direction: column; gap: inherit; }
.sk-row { display: flex; align-items: center; gap: var(--space-2); }
.sk-list { display: flex; flex-direction: column; gap: var(--space-2); }
.sk-text { display: flex; flex: 1; flex-direction: column; gap: var(--space-2); min-width: 0; }
.sk-hero { display: flex; align-items: center; gap: var(--space-12); padding: var(--space-10) var(--space-12); background: var(--color-bg-canvas); border-radius: var(--radius-xl); }
.sk-hero__session { display: flex; flex: 1; flex-direction: column; gap: 14px; min-width: 0; }
.sk-hero__controls { gap: var(--space-3); padding-top: var(--space-3); }
.sk-content { display: flex; align-items: flex-start; gap: var(--space-6); }
.sk-tasks { flex: 1; min-width: 0; }
.sk-tasks .sk-row { gap: var(--space-3); }
.sk-music { width: 460px; flex-shrink: 0; }
.sk-music__now, .sk-music__player { gap: var(--space-4); }
/* ds-skeleton does not shrink, so a full-width line next to the play button would overflow the card. */
.sk-grow { flex: 1; width: auto; min-width: 0; }
.sk-m-hero { display: flex; flex-direction: column; align-items: center; gap: var(--space-4); padding: var(--space-6) var(--space-5); background: var(--color-bg-canvas); border-radius: var(--radius-xl); }
.sk-m-hero .sk-row { gap: var(--space-1-5); }
.sk-m-timer__secondary { gap: var(--space-3); }
.sk-m-timer__secondary > * { flex: 1; }
.sk-m-music__now { border-radius: var(--radius-xl); }
</style>
