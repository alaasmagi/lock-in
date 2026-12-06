import { describe, expect, it } from 'vitest'
import { formatClock, timerView } from './timerView'
import type { TimerDto } from '../types/api'

const NOW = Date.parse('2026-11-25T12:00:00Z')
const DURATION = 25 * 60_000

function timer(over: Partial<TimerDto>): TimerDto {
  return {
    phase: 'Focus',
    status: 'Idle',
    endsAt: null,
    remainingMs: null,
    durationMs: DURATION,
    cycleFocusCount: 0,
    longBreakEvery: 4,
    activeTodoId: null,
    concurrencyToken: 'c',
    serverTime: '2026-11-25T12:00:00Z',
    ...over,
  }
}

describe('timerView', () => {
  it('Running counts down from endsAt against the server clock', () => {
    const view = timerView(timer({ status: 'Running', endsAt: '2026-11-25T12:18:42Z' }), NOW)

    expect(view.remainingMs).toBe(18 * 60_000 + 42_000)
    expect(view.display).toBe('18:42')
    expect(view.progress).toBeCloseTo(1 - (18 * 60 + 42) / (25 * 60))
  })

  it('Running at or past endsAt shows 00:00 and full progress, and keeps the phase', () => {
    const view = timerView(timer({ status: 'Running', endsAt: '2026-11-25T11:59:59Z' }), NOW)

    expect(view.remainingMs).toBe(0)
    expect(view.display).toBe('00:00')
    expect(view.progress).toBe(1)
    expect(view.phase).toBe('Focus')
    expect(view.status).toBe('Running')
  })

  it('Paused shows remainingMs regardless of the clock', () => {
    const view = timerView(timer({ status: 'Paused', remainingMs: 12 * 60_000 + 5_000 }), NOW + 99_999)

    expect(view.display).toBe('12:05')
    expect(view.progress).toBeCloseTo(1 - 725 / 1500)
  })

  it('Idle shows the full phase length and no progress', () => {
    const view = timerView(timer({ status: 'Idle', phase: 'ShortBreak', durationMs: 5 * 60_000 }), NOW)

    expect(view.display).toBe('05:00')
    expect(view.progress).toBe(0)
    expect(view.phaseLabel).toBe('Short break')
  })

  it('labels the long break', () => {
    expect(timerView(timer({ phase: 'LongBreak' }), NOW).phaseLabel).toBe('Long break')
  })
})

describe('formatClock', () => {
  it('rounds partial seconds up so the last second shows 00:01', () => {
    expect(formatClock(1)).toBe('00:01')
    expect(formatClock(1_000)).toBe('00:01')
    expect(formatClock(1_001)).toBe('00:02')
    expect(formatClock(0)).toBe('00:00')
  })

  it('keeps minutes above 59 for long phases', () => {
    expect(formatClock(120 * 60_000)).toBe('120:00')
  })
})
