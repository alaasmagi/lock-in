import type { TimerDto, TimerPhase } from '../types/api'

export type HeroTone = 'idle' | 'focus' | 'break' | 'paused'
export type CycleSegment = 'done' | 'current' | 'todo'

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const date = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

export const isBreak = (phase: TimerPhase) => phase !== 'Focus'

export function heroTone(timer: TimerDto): HeroTone {
  if (timer.status === 'Paused') return 'paused'
  if (timer.status === 'Idle') return 'idle'
  return isBreak(timer.phase) ? 'break' : 'focus'
}

export function readoutLabel(timer: TimerDto): string {
  if (timer.status === 'Paused') return 'Paused'
  if (timer.status === 'Idle') return 'Ready'
  return isBreak(timer.phase) ? 'Break' : 'Focus'
}

const PHASE_NAMES: Record<TimerPhase, string> = { Focus: 'focus', ShortBreak: 'short break', LongBreak: 'long break' }

/** The line under the clock. endsAt is server time, so the offset turns it into this device's clock. */
export function readoutDetail(timer: TimerDto, offsetMs: number, online: boolean): string {
  if (timer.status === 'Idle') return `${Math.round(timer.durationMs / 60_000)} min ${PHASE_NAMES[timer.phase]}`
  if (timer.status === 'Paused') return formatLeft(timer.remainingMs ?? 0)
  if (!online) return 'running locally'
  const endsAt = time.format(Date.parse(timer.endsAt ?? '') - offsetMs)
  return isBreak(timer.phase) ? `focus at ${endsAt}` : `ends at ${endsAt}`
}

export function formatLeft(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes === 0) return `${seconds} s left`
  return seconds === 0 ? `${minutes} min left` : `${minutes} min ${seconds} s left`
}

export function taskEyebrow(timer: TimerDto): string {
  if (isBreak(timer.phase)) return 'After the break'
  return timer.status === 'Idle' ? 'Locking in on' : 'Locked in on'
}

export function sessionText(timer: TimerDto): string {
  if (isBreak(timer.phase)) return `${timer.cycleFocusCount} of ${timer.longBreakEvery} sessions done`
  return `Session ${Math.min(timer.cycleFocusCount + 1, timer.longBreakEvery)} of ${timer.longBreakEvery}`
}

/** Mobile 02/05 use the short form: "2 of 4" during focus, "2 of 4 done" on a break. */
export function sessionShortText(timer: TimerDto): string {
  if (isBreak(timer.phase)) return `${timer.cycleFocusCount} of ${timer.longBreakEvery} done`
  return `${Math.min(timer.cycleFocusCount + 1, timer.longBreakEvery)} of ${timer.longBreakEvery}`
}

/** One bar per focus session in the cycle; the running or paused focus session is marked current. */
export function cycleSegments(timer: TimerDto): CycleSegment[] {
  const currentIndex = timer.phase === 'Focus' && timer.status !== 'Idle' ? timer.cycleFocusCount : -1
  return Array.from({ length: timer.longBreakEvery }, (_, index) =>
    index < timer.cycleFocusCount ? 'done' : index === currentIndex ? 'current' : 'todo',
  )
}

export function formatToday(now: Date): string {
  const part = (type: Intl.DateTimeFormatPartTypes) => date.formatToParts(now).find((p) => p.type === type)?.value
  return `${part('weekday')}, ${part('day')} ${part('month')}`
}

export function openTasksText(count: number): string {
  if (count === 0) return 'Add a task, pick some music and press Start.'
  return count === 1 ? '1 task open' : `${count} tasks open`
}
