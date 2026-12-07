<script setup lang="ts">
import { computed } from 'vue'
import { useCommand } from '../../composables/useCommand'
import { useConnectionStore } from '../../stores/connection'
import { usePlayerStore } from '../../stores/player'
import Icon from '../ds/Icon.vue'
import IconButton from '../ds/IconButton.vue'
import Equalizer from '../lockin/Equalizer.vue'

const player = usePlayerStore()
const connection = useConnectionStore()
const run = useCommand()

const offline = computed(() => connection.status === 'reconnecting')
const playing = computed(() => Boolean(player.player?.isPlaying && player.currentSource))
// Decision k, mobile form: without a station it points to the Music tab.
const subtitle = computed(() =>
  !player.currentSource ? 'Pick a station in Music' : playing.value ? 'Playing on TV' : 'Paused',
)
</script>

<template>
  <section v-if="player.player" class="mini-player" aria-label="Music">
    <span class="mini-player__art"><Icon name="radio" :size="22" /></span>
    <div class="mini-player__text">
      <span class="mini-player__title">{{ player.currentSource?.title ?? 'No station' }}</span>
      <span class="ds-caption app-secondary">{{ subtitle }}</span>
    </div>
    <Equalizer :playing="playing" size="sm" />
    <IconButton
      variant="secondary"
      :icon="playing ? 'pause' : 'play'"
      :label="playing ? 'Pause music' : 'Play music'"
      :disabled="offline || !player.currentSource"
      @click="run(player.togglePlay)"
    />
  </section>
</template>

<style scoped>
/* Figma: Client · Mobile / 02, Now playing. */
.mini-player { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3); background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-default); border-radius: var(--radius-lg); }
.mini-player__art { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 44px; height: 44px; border-radius: var(--radius-lg); background: linear-gradient(135deg, var(--color-accent-solid), var(--violet-700)); color: var(--color-text-on-accent); }
.mini-player__text { display: flex; flex: 1; flex-direction: column; gap: var(--space-0-5); min-width: 0; }
.mini-player__title { overflow: hidden; font-size: 14px; line-height: 20px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
</style>
