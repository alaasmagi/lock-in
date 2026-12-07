import { playerDto, timerDto } from '../test/fixtures'
import {
  cycleSegments,
  formatTime,
  phaseLabel,
  sessionText,
  startPrompt,
  taskEyebrow,
  timerDetail,
  tone,
  trackDetail,
  trackTitle,
} from './boardText'

const running = (patch = {}) => timerDto({ status: 'Running', endsAt: '2026-12-07T10:25:00Z', ...patch })

// npm test runs with TZ=UTC, so local wall-clock time equals UTC.
describe('boardText', () => {
  it('picks the tone by status and phase', () => {
    expect(tone(running())).toBe('focus')
    expect(tone(timerDto())).toBe('focus')
    expect(tone(running({ phase: 'ShortBreak' }))).toBe('break')
    expect(tone(timerDto({ phase: 'LongBreak' }))).toBe('break')
    expect(tone(timerDto({ status: 'Paused', remainingMs: 1 }))).toBe('paused')
  })

  it('labels the phase', () => {
    expect(phaseLabel(running())).toBe('Focus')
    expect(phaseLabel(running({ phase: 'LongBreak' }))).toBe('Break')
    expect(phaseLabel(timerDto({ status: 'Paused' }))).toBe('Paused')
    expect(phaseLabel(timerDto())).toBe('Ready')
  })

  it('shows when a running phase ends in this TV clock', () => {
    // The server is 60 s ahead of the TV.
    expect(timerDetail(running(), 60_000, 'connected')).toBe('ends at 10:24')
    expect(timerDetail(running({ phase: 'ShortBreak' }), 0, 'connected')).toBe('focus starts at 10:25')
  })

  it('says the timer runs locally while the connection is lost', () => {
    expect(timerDetail(running(), 0, 'reconnecting')).toBe('running on this TV')
  })

  it('describes paused and idle timers', () => {
    expect(timerDetail(timerDto({ status: 'Paused' }), 0, 'connected')).toBe('press OK to resume')
    expect(timerDetail(timerDto({ cycleFocusCount: 2 }), 0, 'connected')).toBe('break is over')
    expect(timerDetail(timerDto({ cycleFocusCount: 0 }), 0, 'connected')).toBe('25 min focus')
    expect(timerDetail(timerDto({ phase: 'ShortBreak' }), 0, 'connected')).toBe('focus done')
  })

  it('prompts only an idle timer to start', () => {
    expect(startPrompt(timerDto())).toBe('Press OK to start focus')
    expect(startPrompt(timerDto({ phase: 'LongBreak' }))).toBe('Press OK to start break')
    expect(startPrompt(running())).toBeNull()
  })

  it('names the task panel', () => {
    expect(taskEyebrow(running(), true)).toBe('Locked in on')
    expect(taskEyebrow(timerDto({ status: 'Paused' }), true)).toBe('Locked in on')
    expect(taskEyebrow(running({ phase: 'ShortBreak' }), true)).toBe('After the break')
    expect(taskEyebrow(timerDto(), true)).toBe('Next up')
    expect(taskEyebrow(running(), false)).toBe('Next up')
  })

  it('counts sessions in the cycle', () => {
    expect(sessionText(running({ cycleFocusCount: 1 }))).toBe('Session 2 of 4')
    expect(sessionText(timerDto({ cycleFocusCount: 2 }))).toBe('Session 3 of 4 next')
    expect(sessionText(running({ phase: 'ShortBreak', cycleFocusCount: 2 }))).toBe('2 of 4 sessions done')
    expect(sessionText(running({ cycleFocusCount: 4 }))).toBe('Session 4 of 4')
  })

  it('marks done, current and upcoming sessions', () => {
    expect(cycleSegments(running({ cycleFocusCount: 1 }))).toEqual(['done', 'current', 'todo', 'todo'])
    expect(cycleSegments(timerDto({ cycleFocusCount: 2 }))).toEqual(['done', 'done', 'todo', 'todo'])
    expect(cycleSegments(running({ phase: 'ShortBreak', cycleFocusCount: 2 }))).toEqual(['done', 'done', 'todo', 'todo'])
  })

  it('describes the music', () => {
    expect(trackTitle('Groove Salad')).toBe('Groove Salad')
    expect(trackTitle(null)).toBe('No station')
    expect(trackDetail(playerDto({ isPlaying: true, volume: 50 }), true)).toBe('Internet radio · volume 50')
    expect(trackDetail(playerDto({ isPlaying: false }), true)).toBe('Paused · press ← to play')
    expect(trackDetail(playerDto({ currentSourceId: null }), false)).toBe('Pick one on your phone or computer')
  })

  it('formats wall-clock time with two digits', () => {
    expect(formatTime(Date.parse('2026-12-07T09:05:00Z'))).toBe('09:05')
  })
})
