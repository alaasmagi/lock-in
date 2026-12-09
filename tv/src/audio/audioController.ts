import { createAudioPlayer, type AudioPlayer } from 'expo-audio'
import type { Playback } from './playback'

let player: AudioPlayer | null = null
let playingUrl: string | null = null

/**
 * Makes the one native player match the playback. A stopped stream is released rather than paused,
 * so playing again starts at the live edge of the radio stream instead of an old buffer.
 */
export function applyPlayback(playback: Playback): void {
  if (playback.url !== playingUrl) {
    stopPlayback()
    if (playback.url) {
      player = createAudioPlayer(playback.url)
      playingUrl = playback.url
      player.volume = playback.volume
      player.play()
    }
    return
  }
  if (player) player.volume = playback.volume
}

export function stopPlayback(): void {
  // remove() releases the native player asynchronously; pausing first silences the stream at once.
  player?.pause()
  player?.remove()
  player = null
  playingUrl = null
}
