import type { PlayerDto, TimerDto, TimerPhase } from '../api/types'
import type { ConnectionStatus } from './boardStore'

export type Tone = 'focus' | 'break' | 'paused'
export type CycleSegment = 'done' | 'current' | 'todo'

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

export const isBreak = (phase: TimerPhase) => phase !== 'Focus'

/** Wall-clock time on this TV, e.g. 10:25. */
export const formatTime = (localMs: number) => time.format(localMs)

/** Ring, label and glow colour: frames 03/06/07 focus, 04 break, 05 paused. */
export function tone(timer: TimerDto): Tone {
  if (timer.status === 'Paused') return 'paused'
  return isBreak(timer.phase) ? 'break' : 'focus'
}

export function phaseLabel(timer: TimerDto): string {
  if (timer.status === 'Paused') return 'Paused'
  if (timer.status === 'Idle') return 'Ready'
  return isBreak(timer.phase) ? 'Break' : 'Focus'
}

/** The line under the clock. endsAt is server time, so the offset turns it into this TV's clock. */
export function timerDetail(timer: TimerDto, offsetMs: number, connection: ConnectionStatus): string {
  if (timer.status === 'Paused') return 'press OK to resume'
  if (timer.status === 'Idle') {
    if (isBreak(timer.phase)) return 'focus done'
    // Frame 06 shows "break is over"; with no finished focus in the cycle there was no break before it.
    return timer.cycleFocusCount > 0 ? 'break is over' : `${Math.round(timer.durationMs / 60_000)} min focus`
  }
  if (connection !== 'connected') return 'running on this TV'
  const endsAt = formatTime(Date.parse(timer.endsAt ?? '') - offsetMs)
  return isBreak(timer.phase) ? `focus starts at ${endsAt}` : `ends at ${endsAt}`
}

/** Frame 06 pill; only an idle timer has one. */
export function startPrompt(timer: TimerDto): string | null {
  if (timer.status !== 'Idle') return null
  return isBreak(timer.phase) ? 'Press OK to start break' : 'Press OK to start focus'
}

export function taskEyebrow(timer: TimerDto, hasActiveTask: boolean): string {
  if (isBreak(timer.phase)) return 'After the break'
  if (!hasActiveTask || timer.status === 'Idle') return 'Next up'
  return 'Locked in on'
}

export const BREAK_NOTE = 'Stand up, stretch and look away from the screen.'

export function sessionText(timer: TimerDto): string {
  if (isBreak(timer.phase)) return `${timer.cycleFocusCount} of ${timer.longBreakEvery} sessions done`
  const session = Math.min(timer.cycleFocusCount + 1, timer.longBreakEvery)
  const next = timer.status === 'Idle' ? ' next' : ''
  return `Session ${session} of ${timer.longBreakEvery}${next}`
}

/** One bar per focus session in the cycle; the running or paused focus session is marked current. */
export function cycleSegments(timer: TimerDto): CycleSegment[] {
  const currentIndex = timer.phase === 'Focus' && timer.status !== 'Idle' ? timer.cycleFocusCount : -1
  return Array.from({ length: timer.longBreakEvery }, (_, index) =>
    index < timer.cycleFocusCount ? 'done' : index === currentIndex ? 'current' : 'todo',
  )
}

export function trackTitle(sourceTitle: string | null): string {
  return sourceTitle ?? 'No station'
}

export function trackDetail(player: PlayerDto, hasSource: boolean): string {
  if (!hasSource) return 'Pick one on your phone or computer'
  return player.isPlaying ? `Internet radio · volume ${player.volume}` : 'Paused · press ← to play'
}
