/** Shapes of the backend Web DTOs (`backend/DTO/Web`) as serialized to JSON. */

export type TimerPhase = 'Focus' | 'ShortBreak' | 'LongBreak'

export type TimerStatus = 'Idle' | 'Running' | 'Paused'

export interface TimerDto {
  phase: TimerPhase
  status: TimerStatus
  endsAt: string | null
  remainingMs: number | null
  durationMs: number
  cycleFocusCount: number
  longBreakEvery: number
  activeTodoId: string | null
  concurrencyToken: string
  serverTime: string
}

export interface PlayerDto {
  currentSourceId: string | null
  isPlaying: boolean
  volume: number
  concurrencyToken: string
}

export interface SettingsDto {
  concurrencyToken: string | null
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  longBreakEvery: number
  autoStartBreaks: boolean
  autoStartFocus: boolean
}

export type SettingsValues = Omit<SettingsDto, 'concurrencyToken'>

export interface TodoDto {
  id: string
  concurrencyToken: string | null
  title: string
  notes: string | null
  isDone: boolean
  completedAt: string | null
  sortOrder: number
  estimatedPomodoros: number | null
}

export interface MusicSourceDto {
  id: string
  concurrencyToken: string | null
  title: string
  streamUrl: string
  isActive: boolean
  sortOrder: number
}

export interface StateDto {
  timer: TimerDto
  player: PlayerDto
  settings: SettingsDto
  todos: TodoDto[]
  sources: MusicSourceDto[]
  serverTime: string
}

export interface ProblemDetails {
  status?: number
  title?: string
  detail?: string
}
