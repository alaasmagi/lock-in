import { pauseMusic, playMusic, sendTimerCommand, setVolume, type TimerCommand } from '../api/board'
import { ApiError } from '../api/client'
import type { TimerStatus } from '../api/types'
import { reportError } from '../monitoring'
import { applyPlayer, applyTimer, getBoard } from './boardStore'

const VOLUME_STEP = 5

const SELECT_COMMANDS: Record<TimerStatus, TimerCommand> = { Idle: 'start', Running: 'pause', Paused: 'resume' }

// One command at a time, so each one is sent with the concurrency token the previous one returned.
let queue: Promise<void> = Promise.resolve()

async function run(key: string): Promise<void> {
  const { timer, player, connection } = getBoard()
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
      const volume = Math.min(100, Math.max(0, player.volume + (key === 'up' ? VOLUME_STEP : -VOLUME_STEP)))
      if (volume !== player.volume) applyPlayer(await setVolume(volume, player.concurrencyToken))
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
 * Remote keys (spec Section 7): OK starts, pauses or resumes; right skips; up/down change the volume by 5;
 * left or play-pause toggles the music. A stale token has already reloaded the state; other failures go to GlitchTip.
 */
export function handleRemoteKey(key: string): Promise<void> {
  queue = queue.then(() =>
    run(key).catch((error: unknown) => {
      if (!(error instanceof ApiError && error.isConcurrencyConflict)) reportError(error)
    }),
  )
  return queue
}
