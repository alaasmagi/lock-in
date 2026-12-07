<script setup lang="ts">
import { computed } from 'vue'
import { useCommand } from '../../composables/useCommand'
import { useConnectionStore } from '../../stores/connection'
import { usePlayerStore } from '../../stores/player'
import { useSourcesStore } from '../../stores/sources'
import Icon from '../ds/Icon.vue'
import IconButton from '../ds/IconButton.vue'
import SourceRow from '../lockin/SourceRow.vue'
import VolumeSlider from '../lockin/VolumeSlider.vue'

const player = usePlayerStore()
const sources = useSourcesStore()
const connection = useConnectionStore()
const run = useCommand()

const offline = computed(() => connection.status === 'reconnecting')
const playing = computed(() => Boolean(player.player?.isPlaying && player.currentSource))
// Decision k in docs/web-client-decisions.md: without a station the card says so and play is disabled.
const subtitle = computed(() =>
  !player.currentSource ? 'Pick a station below' : playing.value ? 'On the TV · Internet radio' : 'Paused',
)
const EQUALIZER_BARS = [14, 26, 18, 30, 10]
</script>

<template>
  <section v-if="player.player" class="app-card music">
    <div class="music__now">
      <span class="music__art"><Icon name="radio" :size="32" /></span>
      <div class="music__track">
        <span class="ds-label-sm app-caption">Now playing</span>
        <span class="ds-h3 music__title">{{ player.currentSource?.title ?? 'No station' }}</span>
        <span class="ds-body-sm app-secondary">{{ subtitle }}</span>
      </div>
      <span :class="['music__equalizer', { 'music__equalizer--playing': playing }]" aria-hidden="true">
        <span v-for="(height, index) in EQUALIZER_BARS" :key="index" :style="playing ? { height: `${height}px` } : undefined" />
      </span>
    </div>
    <div class="music__player">
      <IconButton
        variant="secondary"
        :icon="playing ? 'pause' : 'play'"
        :label="playing ? 'Pause music' : 'Play music'"
        :disabled="offline || !player.currentSource"
        @click="run(player.togglePlay)"
      />
      <VolumeSlider :volume="player.player.volume" :disabled="offline" @change="(volume) => run(() => player.setVolume(volume))" />
    </div>
    <span class="ds-label-sm app-caption">Stations</span>
    <div class="music__sources">
      <SourceRow
        v-for="source in sources.sources"
        :key="source.id"
        :title="source.title"
        :selected="source.id === player.player.currentSourceId"
        :disabled="offline"
        @select="run(() => player.selectSource(source.id))"
      />
    </div>
  </section>
</template>

<style scoped>
.music { width: 460px; flex-shrink: 0; }
.music__now { display: flex; align-items: center; gap: var(--space-4); }
.music__art { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 72px; height: 72px; border-radius: var(--radius-lg); background: linear-gradient(135deg, var(--color-accent-solid), var(--violet-700)); color: var(--color-text-on-accent); }
.music__track { display: flex; flex: 1; flex-direction: column; gap: var(--space-0-5); min-width: 0; }
.music__title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.music__equalizer { display: flex; align-items: flex-end; gap: var(--space-1); height: 32px; }
.music__equalizer span { width: 5px; height: 4px; border-radius: var(--radius-full); background: var(--color-text-secondary); }
.music__equalizer--playing span { background: var(--color-accent-solid); }
.music__player { display: flex; align-items: center; gap: var(--space-4); }
.music__sources { display: flex; flex-direction: column; gap: var(--space-2); }
</style>
