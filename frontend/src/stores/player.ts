import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { pauseMusic, playMusic, selectSource as apiSelectSource, setVolume as apiSetVolume } from '../api/board'
import type { PlayerDto } from '../types/api'
import { useSourcesStore } from './sources'

export const usePlayerStore = defineStore('player', () => {
  const player = ref<PlayerDto | null>(null)
  const sources = useSourcesStore()

  const currentSource = computed(() =>
    player.value?.currentSourceId ? (sources.byId.get(player.value.currentSourceId) ?? null) : null,
  )

  function apply(dto: PlayerDto): void {
    player.value = dto
  }

  async function selectSource(sourceId: string): Promise<void> {
    if (!player.value) return
    apply(await apiSelectSource(sourceId, player.value.concurrencyToken))
  }

  async function togglePlay(): Promise<void> {
    if (!player.value) return
    const send = player.value.isPlaying ? pauseMusic : playMusic
    apply(await send(player.value.concurrencyToken))
  }

  async function setVolume(volume: number): Promise<void> {
    if (!player.value) return
    const clamped = Math.min(100, Math.max(0, Math.round(volume)))
    apply(await apiSetVolume(clamped, player.value.concurrencyToken))
  }

  return { player, currentSource, apply, selectSource, togglePlay, setVolume }
})
