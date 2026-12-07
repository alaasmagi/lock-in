import type { TimerDto, TimerPhase, TimerStatus } from '../api/types'

export interface TimerView {
  phase: TimerPhase
  status: TimerStatus
  phaseLabel: string
  remainingMs: number
  /** Elapsed share of the phase, 0 at the start and 1 at the end. */
  progress: number
  /** Remaining time as mm:ss, rounded up so a fresh 25 min phase shows 25:00 and only an ended one 00:00. */
  display: string
}

const PHASE_LABELS: Record<TimerPhase, string> = {
  Focus: 'Focus',
  ShortBreak: 'Short break',
  LongBreak: 'Long break',
}

export function remainingMs(timer: TimerDto, serverNowMs: number): number {
  switch (timer.status) {
    case 'Running':
      return timer.endsAt ? Math.max(0, Date.parse(timer.endsAt) - serverNowMs) : 0
    case 'Paused':
      return timer.remainingMs ?? 0
    case 'Idle':
      return timer.durationMs
  }
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function timerView(timer: TimerDto, serverNowMs: number): TimerView {
  const remaining = remainingMs(timer, serverNowMs)
  const progress = timer.durationMs > 0 ? Math.min(1, Math.max(0, 1 - remaining / timer.durationMs)) : 0
  return {
    phase: timer.phase,
    status: timer.status,
    phaseLabel: PHASE_LABELS[timer.phase],
    remainingMs: remaining,
    progress,
    display: formatClock(remaining),
  }
}
