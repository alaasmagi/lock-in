import type { MusicSourceDto, PlayerDto, StateDto, TimerDto, TodoDto } from '../api/types'

export const timerDto = (patch: Partial<TimerDto> = {}): TimerDto => ({
  phase: 'Focus',
  status: 'Idle',
  endsAt: null,
  remainingMs: null,
  durationMs: 1_500_000,
  cycleFocusCount: 0,
  longBreakEvery: 4,
  activeTodoId: null,
  concurrencyToken: 'timer-1',
  serverTime: '2026-12-07T12:00:00Z',
  ...patch,
})

export const playerDto = (patch: Partial<PlayerDto> = {}): PlayerDto => ({
  currentSourceId: 's1',
  isPlaying: false,
  volume: 50,
  concurrencyToken: 'player-1',
  ...patch,
})

export const todoDto = (id: string, sortOrder = 0): TodoDto => ({
  id,
  concurrencyToken: `todo-${id}`,
  title: `Task ${id}`,
  notes: null,
  isDone: false,
  completedAt: null,
  sortOrder,
  estimatedPomodoros: null,
})

export const sourceDto = (id: string): MusicSourceDto => ({
  id,
  concurrencyToken: `source-${id}`,
  title: `Station ${id}`,
  streamUrl: `https://radio.test/${id}`,
  isActive: true,
  sortOrder: 0,
})

export const stateDto = (patch: Partial<StateDto> = {}): StateDto => ({
  timer: timerDto(),
  player: playerDto(),
  settings: {
    concurrencyToken: 'settings-1',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakEvery: 4,
    autoStartBreaks: true,
    autoStartFocus: false,
  },
  todos: [todoDto('t1', 0), todoDto('t2', 1)],
  sources: [sourceDto('s1')],
  serverTime: '2026-12-07T12:00:00Z',
  ...patch,
})
