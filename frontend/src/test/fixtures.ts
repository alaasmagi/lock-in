import type { MusicSourceDto, PlayerDto, SettingsDto, StateDto, TimerDto, TodoDto } from '../types/api'

export function timerDto(over: Partial<TimerDto> = {}): TimerDto {
  return {
    phase: 'Focus',
    status: 'Idle',
    endsAt: null,
    remainingMs: null,
    durationMs: 25 * 60_000,
    cycleFocusCount: 0,
    longBreakEvery: 4,
    activeTodoId: null,
    concurrencyToken: 'timer-1',
    serverTime: '2026-11-25T12:00:00Z',
    ...over,
  }
}

export function playerDto(over: Partial<PlayerDto> = {}): PlayerDto {
  return { currentSourceId: null, isPlaying: false, volume: 50, concurrencyToken: 'player-1', ...over }
}

export function settingsDto(over: Partial<SettingsDto> = {}): SettingsDto {
  return {
    concurrencyToken: 'settings-1',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakEvery: 4,
    autoStartBreaks: true,
    autoStartFocus: false,
    ...over,
  }
}

export function todoDto(id: string, over: Partial<TodoDto> = {}): TodoDto {
  return {
    id,
    concurrencyToken: `token-${id}`,
    title: `Task ${id}`,
    notes: null,
    isDone: false,
    completedAt: null,
    sortOrder: 0,
    estimatedPomodoros: null,
    ...over,
  }
}

export function sourceDto(id: string, over: Partial<MusicSourceDto> = {}): MusicSourceDto {
  return {
    id,
    concurrencyToken: null,
    title: `Station ${id}`,
    streamUrl: `https://radio.example.com/${id}`,
    isActive: true,
    sortOrder: 0,
    ...over,
  }
}

export function stateDto(over: Partial<StateDto> = {}): StateDto {
  return {
    timer: timerDto(),
    player: playerDto(),
    settings: settingsDto(),
    todos: [todoDto('a'), todoDto('b')],
    sources: [sourceDto('s1')],
    serverTime: '2026-11-25T12:00:00Z',
    ...over,
  }
}
