import type { Board } from '../board/boardStore'
import { currentSource } from '../board/boardView'

export interface Playback {
  /** The stream to play; null stops playback. */
  url: string | null
  /** 0 to 1, as expo-audio expects. */
  volume: number
}

/**
 * What the TV should play: the selected active station while the player state says playing.
 * A removed or deactivated station is no longer in the sources, so it stops. Nothing plays in the background.
 */
export function desiredPlayback(board: Board, appActive: boolean): Playback {
  const source = currentSource(board)
  const playing = appActive && board.player?.isPlaying === true && source !== null
  return { url: playing ? source.streamUrl : null, volume: (board.player?.volume ?? 0) / 100 }
}
