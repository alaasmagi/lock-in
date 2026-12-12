import { pauseMusic, playMusic, selectSource, sendTimerCommand, type TimerCommand } from '../api/board'
import { ApiError } from '../api/client'
import type { MusicSourceDto, TimerStatus } from '../api/types'
import { reportError } from '../monitoring'
import { applyPlayer, applyTimer, getBoard } from './boardStore'

const SELECT_COMMANDS: Record<TimerStatus, TimerCommand> = { Idle: 'start', Running: 'pause', Paused: 'resume' }

// One command at a time, so each one is sent with the concurrency token the previous one returned.
let queue: Promise<void> = Promise.resolve()

/** The station before (up) or after (down) the current one in the list order, wrapping around; null if there is no other. */
function nextSource(sources: MusicSourceDto[], currentId: string | null, step: 1 | -1): MusicSourceDto | null {
  if (sources.length === 0) return null
  const index = sources.findIndex((source) => source.id === currentId)
  const next = index === -1 ? (step === 1 ? 0 : sources.length - 1) : (index + step + sources.length) % sources.length
  return next === index ? null : sources[next]
}

async function run(key: string): Promise<void> {
  const { timer, player, sources, connection } = getBoard()
  // Commands are disabled while offline, as in the web client; the timer keeps running from endsAt.
  if (!timer || !player || connection !== 'connected') return

  switch (key) {
    case 'select':
      applyTimer(await sendTimerCommand(SELECT_COMMANDS[timer.status], timer.concurrencyToken))
      return
    case 'right':
      applyTimer(await sendTimerCommand('skip', timer.concurrencyToken))
      return
    case 'up':
    case 'down': {
      const source = nextSource(sources, player.currentSourceId, key === 'up' ? -1 : 1)
      if (source) applyPlayer(await selectSource(source.id, player.concurrencyToken))
      return
    }
    case 'left':
    case 'playPause':
      if (!player.currentSourceId) return
      applyPlayer(await (player.isPlaying ? pauseMusic : playMusic)(player.concurrencyToken))
      return
  }
}

/**
 * Remote keys (spec Section 7, decision 5 in docs/tv-app-decisions.md): OK starts, pauses or resumes; right skips;
 * up/down switch to the previous/next station; left or play-pause toggles the music. A stale token has already reloaded the state; other failures go to GlitchTip.
 */
export function handleRemoteKey(key: string): Promise<void> {
  queue = queue.then(() =>
    run(key).catch((error: unknown) => {
      if (!(error instanceof ApiError && error.isConcurrencyConflict)) reportError(error)
    }),
  )
  return queue
}
