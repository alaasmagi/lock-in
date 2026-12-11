<script setup lang="ts">
import { computed } from 'vue'
import { useCommand } from '../../composables/useCommand'
import { usePlayHere } from '../../composables/usePlayHere'
import { useConnectionStore } from '../../stores/connection'
import { usePlayerStore } from '../../stores/player'
import { useSourcesStore } from '../../stores/sources'
import Badge from '../ds/Badge.vue'
import Button from '../ds/Button.vue'
import Icon from '../ds/Icon.vue'
import Switch from '../ds/Switch.vue'
import SourceRow from '../lockin/SourceRow.vue'
import VolumeSlider from '../lockin/VolumeSlider.vue'
import Equalizer from '../lockin/Equalizer.vue'

const player = usePlayerStore()
const sources = useSourcesStore()
const connection = useConnectionStore()
const run = useCommand()
const playHere = usePlayHere()

const offline = computed(() => connection.status === 'reconnecting')
const playing = computed(() => Boolean(player.player?.isPlaying && player.currentSource))
// Decision s: Mobile 04 shows only the playing state; paused and no-station follow the desktop wording.
const subtitle = computed(() => {
  if (!player.currentSource) return 'Pick a station below'
  return `${playing.value ? 'On the TV' : 'Paused'} · volume ${player.player?.volume}`
})
</script>

<template>
  <template v-if="player.player">
    <header class="m-music__header">
      <h1 class="ds-h1">Music</h1>
      <Badge v-if="playing" tone="success">Playing on TV</Badge>
      <Badge v-else-if="player.currentSource">Paused</Badge>
    </header>
    <section data-theme="dark" class="m-music__now" aria-label="Now playing">
      <span class="m-music__glow" />
      <span class="m-music__art"><Icon name="radio" :size="30" /></span>
      <div class="m-music__track">
        <span class="m-music__eyebrow">Now playing</span>
        <span class="m-music__title">{{ player.currentSource?.title ?? 'No station' }}</span>
        <span class="m-music__subtitle">{{ subtitle }}</span>
      </div>
      <Equalizer :playing="playing" size="sm" />
    </section>
    <div class="m-music__sources">
      <SourceRow
        v-for="source in sources.sources"
        :key="source.id"
        :title="source.title"
        :selected="source.id === player.player.currentSourceId"
        :disabled="offline"
        @select="run(() => player.selectSource(source.id))"
      />
    </div>
    <section class="m-music__player" aria-label="Player">
      <Button
        :icon="playing ? 'pause' : 'play'"
        full-width
        :disabled="offline || !player.currentSource"
        @click="run(player.togglePlay)"
      >
        {{ playing ? 'Pause music' : 'Play music' }}
      </Button>
      <VolumeSlider :volume="player.player.volume" :disabled="offline" @change="(volume) => run(() => player.setVolume(volume))" />
      <Switch v-model="playHere" label="Play on this device" />
      <p class="ds-caption app-secondary">
        {{ playHere ? 'Sound plays on this phone too.' : 'Sound plays on the TV. This phone is a remote.' }}
      </p>
    </section>
  </template>
</template>

<style scoped>
/* Figma: Client · Mobile / 04 Music. */
.m-music__header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
.m-music__now { position: relative; display: flex; align-items: center; gap: 14px; padding: var(--space-4); overflow: hidden; isolation: isolate; background: var(--color-bg-canvas); border-radius: var(--radius-xl); color: var(--color-text-primary); }
.m-music__glow { position: absolute; z-index: -1; top: -100px; left: -90px; width: 260px; height: 260px; border-radius: var(--radius-full); background: color-mix(in srgb, var(--color-accent-solid) 26%, transparent); filter: blur(90px); pointer-events: none; }
.m-music__art { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 64px; height: 64px; border-radius: var(--radius-lg); background: linear-gradient(135deg, var(--color-accent-solid), var(--violet-700)); color: var(--color-text-on-accent); }
.m-music__track { display: flex; flex: 1; flex-direction: column; gap: var(--space-0-5); min-width: 0; }
.m-music__eyebrow { color: var(--color-text-muted); font-size: 11px; line-height: 13px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; }
.m-music__title { overflow: hidden; font-size: 20px; line-height: 24px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.m-music__subtitle { color: var(--color-text-secondary); font-size: 13px; line-height: 16px; }
.m-music__sources { display: flex; flex-direction: column; gap: var(--space-2); }
.m-music__player { display: flex; flex-direction: column; gap: var(--space-4); padding: var(--space-4); background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-default); border-radius: var(--radius-lg); }
</style>
