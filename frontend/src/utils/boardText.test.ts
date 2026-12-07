import { describe, expect, it } from 'vitest'
import { timerDto } from '../test/fixtures'
import {
  cycleSegments,
  formatLeft,
  formatToday,
  heroTone,
  openTasksText,
  readoutDetail,
  readoutLabel,
  sessionShortText,
  sessionText,
  taskEyebrow,
} from './boardText'

const running = timerDto({ status: 'Running', endsAt: '2026-11-30T10:25:00Z', cycleFocusCount: 1 })

describe('board text', () => {
  it('labels the readout and tone by status and phase', () => {
    expect([readoutLabel(timerDto()), heroTone(timerDto())]).toEqual(['Ready', 'idle'])
    expect([readoutLabel(running), heroTone(running)]).toEqual(['Focus', 'focus'])
    const onBreak = timerDto({ phase: 'ShortBreak', status: 'Running' })
    expect([readoutLabel(onBreak), heroTone(onBreak)]).toEqual(['Break', 'break'])
    const paused = timerDto({ status: 'Paused', remainingMs: 1000 })
    expect([readoutLabel(paused), heroTone(paused)]).toEqual(['Paused', 'paused'])
  })

  it('shows the end time on this device clock, corrected by the offset', () => {
    // The server is 2 min ahead, so 10:25 server time is 10:23 here (frames use UTC in tests).
    expect(readoutDetail(running, 0, true)).toMatch(/^ends at \d\d:25$/)
    expect(readoutDetail(running, 120_000, true)).toMatch(/^ends at \d\d:23$/)
    expect(readoutDetail({ ...running, phase: 'ShortBreak' }, 0, true)).toMatch(/^focus at \d\d:25$/)
  })

  it('says the timer runs locally while offline', () => {
    expect(readoutDetail(running, 0, false)).toBe('running locally')
  })

  it('shows the phase length when idle and the time left when paused', () => {
    expect(readoutDetail(timerDto(), 0, true)).toBe('25 min focus')
    expect(readoutDetail(timerDto({ phase: 'ShortBreak', durationMs: 300_000 }), 0, true)).toBe('5 min short break')
    expect(readoutDetail(timerDto({ status: 'Paused', remainingMs: 725_000 }), 0, true)).toBe('12 min 5 s left')
  })

  it('formats the time left', () => {
    expect(formatLeft(725_000)).toBe('12 min 5 s left')
    expect(formatLeft(600_000)).toBe('10 min left')
    expect(formatLeft(4_200)).toBe('5 s left')
  })

  it('picks the task eyebrow', () => {
    expect(taskEyebrow(timerDto())).toBe('Locking in on')
    expect(taskEyebrow(running)).toBe('Locked in on')
    expect(taskEyebrow(timerDto({ phase: 'LongBreak' }))).toBe('After the break')
  })

  it('counts sessions in the cycle', () => {
    expect(sessionText(timerDto())).toBe('Session 1 of 4')
    expect(sessionText(running)).toBe('Session 2 of 4')
    expect(sessionText(timerDto({ phase: 'ShortBreak', cycleFocusCount: 2 }))).toBe('2 of 4 sessions done')
    expect(sessionText(timerDto({ phase: 'LongBreak', cycleFocusCount: 4 }))).toBe('4 of 4 sessions done')
  })

  it('has a short session form for mobile', () => {
    expect(sessionShortText(running)).toBe('2 of 4')
    expect(sessionShortText(timerDto({ phase: 'ShortBreak', cycleFocusCount: 2 }))).toBe('2 of 4 done')
  })

  it('marks done, current and remaining cycle segments', () => {
    expect(cycleSegments(timerDto())).toEqual(['todo', 'todo', 'todo', 'todo'])
    expect(cycleSegments(running)).toEqual(['done', 'current', 'todo', 'todo'])
    expect(cycleSegments(timerDto({ phase: 'ShortBreak', status: 'Running', cycleFocusCount: 2 }))).toEqual([
      'done',
      'done',
      'todo',
      'todo',
    ])
    expect(cycleSegments(timerDto({ cycleFocusCount: 1 }))).toEqual(['done', 'todo', 'todo', 'todo'])
  })

  it('formats the date and the open task line', () => {
    expect(formatToday(new Date(2026, 10, 30))).toBe('Monday, 30 November')
    expect(openTasksText(0)).toBe('Add a task, pick some music and press Start.')
    expect(openTasksText(1)).toBe('1 task open')
    expect(openTasksText(4)).toBe('4 tasks open')
  })
})
