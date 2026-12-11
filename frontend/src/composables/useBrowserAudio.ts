import { onScopeDispose, watch } from 'vue'
import { applyStream, desiredStream, stopStream } from '../audio/browserAudio'
import { usePlayerStore } from '../stores/player'
import { usePlayHere } from './usePlayHere'

/** Plays the player state in this browser while playing here is on; stops when the scope ends (sign out). */
export function useBrowserAudio(): void {
  const player = usePlayerStore()
  const playHere = usePlayHere()

  watch(() => desiredStream(player.player, player.currentSource, playHere.value), (stream) => applyStream(stream), {
    immediate: true,
  })
  onScopeDispose(stopStream)
}
