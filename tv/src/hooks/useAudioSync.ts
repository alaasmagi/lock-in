import { useEffect } from 'react'
import { applyPlayback, stopPlayback } from '../audio/audioController'
import { desiredPlayback } from '../audio/playback'
import type { Board } from '../board/boardStore'

/** Plays what the player state says while the board is shown; stops when it closes. */
export function useAudioSync(board: Board, appActive: boolean): void {
  const { url, volume } = desiredPlayback(board, appActive)

  useEffect(() => applyPlayback({ url, volume }), [url, volume])
  useEffect(() => stopPlayback, [])
}
